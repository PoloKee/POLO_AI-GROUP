import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { and, desc, eq, ne, or } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';

import { db } from './src/db/index.ts';
import {
  aiAssessments,
  aiRoiCalculations,
  appointments,
  auditLogs,
  blogArticles,
  caseStudies,
  companySettings,
  emailNotificationLogs,
  leads,
  newsletterSubscribers,
  pricingPackages,
  products,
  projectFiles,
  projects,
  proposals,
  services,
  supportTickets,
  users,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { isStaffRole, STAFF_ROLES } from './src/db/users.ts';
import { AuthRequest, optionalAuth, requireAuth, requireStaff } from './src/middleware/auth.ts';
import {
  runAgentDemo,
  runDocumentIntelligence,
  runInternalExecutiveAssistant,
  runLeadQualification,
  runOpportunityScanner,
  runProposalDraft,
  runTransformationBlueprint,
  runWebsiteConcierge,
} from './src/server/gemini.ts';
import { recordEmailNotification } from './src/server/email.ts';
import { recordAuditLog } from './src/server/audit.ts';
import { INDUSTRIES, LEGAL_TEMPLATES, SAMPLE_DOCUMENTS, SPECIALIZED_AGENTS } from './src/data/catalogData.ts';

const PORT = 3000;
const app = express();
app.set('trust proxy', 1);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Security headers compatible with iframe preview (never set X-Frame-Options: DENY)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Rate limiters
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});

const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 45,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI rate limit reached. Please try again in a few minutes.' },
});

app.use('/api', apiLimiter);

// Secure file upload storage confined strictly inside ./uploads
const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/json',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).replace(/[^a-zA-Z0-9.]/g, '').slice(0, 12);
      cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Allowed: PDF, DOCX, XLSX, TXT, CSV, JSON, PNG, JPG, WEBP.'));
    }
  },
});

// Lazy seed middleware for API endpoints (zero eager startup probe)
app.use('/api', async (_req, _res, next) => {
  try {
    await ensureSeeded();
  } catch (error) {
    console.error('Lazy seed check error:', error);
  }
  next();
});

// ==================== SEO ROUTES ====================
app.get('/robots.txt', (_req, res) => {
  const baseUrl = (process.env.APP_URL || '').replace(/\/$/, '');
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /api/\n${baseUrl ? `Sitemap: ${baseUrl}/sitemap.xml\n` : ''}`,
  );
});

app.get('/sitemap.xml', (_req, res) => {
  const baseUrl = (process.env.APP_URL || 'https://poloenergyai.example').replace(/\/$/, '');
  const paths = [
    '/',
    '/about',
    '/services',
    '/industries',
    '/products',
    '/innovation-center',
    '/build-ai',
    '/case-studies',
    '/insights',
    '/pricing',
    '/contact',
    '/consultation',
  ];
  const urls = paths
    .map((p) => `<url><loc>${baseUrl}${p}</loc><changefreq>weekly</changefreq></url>`)
    .join('');
  res
    .type('application/xml')
    .send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
});

// ==================== PUBLIC CATALOG & CONFIG ROUTES ====================
app.get('/api/bootstrap', async (_req, res) => {
  try {
    const [settingsRows, serviceRows, productRows, pricingRows, caseStudyRows, articleRows] = await Promise.all([
      db.select().from(companySettings).where(eq(companySettings.configKey, 'primary')).limit(1),
      db.select().from(services).where(eq(services.published, true)).orderBy(services.sortOrder),
      db.select().from(products).where(eq(products.published, true)).orderBy(products.id),
      db.select().from(pricingPackages).where(eq(pricingPackages.available, true)).orderBy(pricingPackages.sortOrder),
      db.select().from(caseStudies).where(eq(caseStudies.published, true)).orderBy(caseStudies.id),
      db.select().from(blogArticles).where(eq(blogArticles.status, 'Published')).orderBy(desc(blogArticles.publishedAt)),
    ]);

    res.json({
      settings: settingsRows[0] || null,
      services: serviceRows,
      products: productRows,
      pricingPackages: pricingRows,
      caseStudies: caseStudyRows,
      articles: articleRows,
      industries: INDUSTRIES,
      specializedAgents: SPECIALIZED_AGENTS,
      sampleDocuments: SAMPLE_DOCUMENTS,
      legalTemplates: LEGAL_TEMPLATES,
    });
  } catch (error) {
    console.error('Bootstrap query failed:', error);
    res.status(500).json({ error: 'Unable to load platform catalog right now.' });
  }
});

// ==================== PUBLIC LEAD, CONTACT, PROJECT, NEWSLETTER & ROI ROUTES ====================
const contactSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  companyName: z.string().trim().max(150).optional().default(''),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).optional().default(''),
  industry: z.string().trim().max(100).optional().default(''),
  serviceOfInterest: z.string().trim().max(160).optional().default('General Consulting'),
  budgetRange: z.string().trim().max(80).optional().default(''),
  description: z.string().trim().min(5).max(3000),
  preferredContactMethod: z.string().trim().max(40).optional().default('Email'),
  preferredDate: z.string().trim().max(30).optional().default(''),
  preferredTime: z.string().trim().max(30).optional().default(''),
  source: z.string().trim().max(40).optional().default('contact'),
  consentGiven: z.boolean().optional().default(true),
});

app.post('/api/leads/contact', async (req, res) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all required fields accurately.', details: parsed.error.flatten() });
    }
    const d = parsed.data;
    const inserted = await db
      .insert(leads)
      .values({
        source: d.source,
        fullName: d.fullName,
        companyName: d.companyName,
        email: d.email.toLowerCase(),
        phone: d.phone,
        industry: d.industry,
        serviceOfInterest: d.serviceOfInterest,
        budgetRange: d.budgetRange,
        description: d.description,
        preferredContactMethod: d.preferredContactMethod,
        preferredDate: d.preferredDate,
        preferredTime: d.preferredTime,
        status: 'New',
        priority: 'Medium',
      })
      .returning();

    const created = inserted[0];
    await recordEmailNotification({
      eventType: 'new_contact_inquiry',
      recipientEmail: d.email,
      subject: `Inquiry Received — ${d.serviceOfInterest || 'Polo Energy AI Consulting Group'}`,
      bodyPreview: `Thank you ${d.fullName}. Your inquiry regarding ${d.serviceOfInterest} has been recorded under reference #${created.id}.`,
    });

    res.status(201).json({ id: created.id, message: 'Your inquiry has been received and logged in our consulting CRM.' });
  } catch (error) {
    console.error('Contact submission error:', error);
    res.status(500).json({ error: 'Unable to save your inquiry. Please try again.' });
  }
});

const projectRequestSchema = z.object({
  clientName: z.string().trim().min(2).max(120),
  companyName: z.string().trim().min(1).max(160),
  clientEmail: z.string().trim().email().max(160),
  clientPhone: z.string().trim().max(40).optional().default(''),
  industry: z.string().trim().max(100).optional().default(''),
  category: z.string().trim().min(2).max(100),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(4000),
  businessProblem: z.string().trim().max(2500).optional().default(''),
  desiredFunctionality: z.string().trim().max(2500).optional().default(''),
  currentSoftware: z.string().trim().max(600).optional().default(''),
  requiredIntegrations: z.string().trim().max(600).optional().default(''),
  expectedUsers: z.string().trim().max(120).optional().default(''),
  preferredPlatform: z.string().trim().max(120).optional().default(''),
  budgetRange: z.string().trim().max(100).optional().default(''),
  targetTimeframe: z.string().trim().max(100).optional().default(''),
});

app.post('/api/projects/request', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = projectRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all required custom project fields.', details: parsed.error.flatten() });
    }
    const d = parsed.data;
    const normalizedEmail = d.clientEmail.toLowerCase();

    const [createdProject] = await db
      .insert(projects)
      .values({
        clientUserId: req.dbUser?.id ?? null,
        clientName: d.clientName,
        clientEmail: normalizedEmail,
        clientPhone: d.clientPhone,
        companyName: d.companyName,
        industry: d.industry,
        title: d.title,
        category: d.category,
        description: d.description,
        businessProblem: d.businessProblem,
        desiredFunctionality: d.desiredFunctionality,
        currentSoftware: d.currentSoftware,
        requiredIntegrations: d.requiredIntegrations,
        expectedUsers: d.expectedUsers,
        preferredPlatform: d.preferredPlatform,
        budgetRange: d.budgetRange,
        targetTimeframe: d.targetTimeframe,
        status: 'Proposal Pending',
        progressPercent: 10,
        assignedTeam: ['Chief AI Architect', 'Full-Stack Architecture Lead'],
        milestones: [
          { id: 'ms-1', title: 'Requirements & Technical Scoping', status: 'In Progress', dueDate: 'Week 1', approvalRequested: false, approved: false },
          { id: 'ms-2', title: 'Architecture & Security Sign-Off', status: 'Upcoming', dueDate: 'Week 2', approvalRequested: true, approved: false },
          { id: 'ms-3', title: 'Core Build & Integration Validation', status: 'Upcoming', dueDate: 'Phase 2', approvalRequested: false, approved: false },
        ],
      })
      .returning();

    await db.insert(leads).values({
      source: 'project_studio',
      fullName: d.clientName,
      companyName: d.companyName,
      email: normalizedEmail,
      phone: d.clientPhone,
      industry: d.industry,
      serviceOfInterest: `Custom AI Project: ${d.category}`,
      budgetRange: d.budgetRange,
      description: `${d.title}\n\n${d.description}\n\nProblem: ${d.businessProblem}\nIntegrations: ${d.requiredIntegrations}`,
      status: 'New',
      priority: 'High',
    });

    await recordEmailNotification({
      eventType: 'new_project_request',
      recipientEmail: normalizedEmail,
      subject: `Custom AI Project Inquiry Logged — ${d.title}`,
      bodyPreview: `Your Custom AI Solutions Studio request (${d.category}) has been recorded under Project #${createdProject.id}.`,
    });

    res.status(201).json({
      projectId: createdProject.id,
      message: 'Your custom AI project specification has been logged. Sign in with the same email in the Client Portal to track milestones and share documents.',
    });
  } catch (error) {
    console.error('Project request failed:', error);
    res.status(500).json({ error: 'Unable to submit project request.' });
  }
});

// Consultation Scheduling (Double-booking prevention)
app.get('/api/appointments/availability', async (req, res) => {
  try {
    const dateStr = String(req.query.date || '').trim();
    const [settingsRow] = await db.select().from(companySettings).where(eq(companySettings.configKey, 'primary')).limit(1);
    const config = settingsRow?.bookingConfig || {
      slotMinutes: 45,
      requireAdminApproval: false,
      workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      availableSlots: ['09:00', '10:00', '11:00', '13:30', '14:30', '16:00'],
      unavailableDates: [],
    };

    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return res.json({ date: dateStr, config, bookedSlots: [], availableSlots: config.availableSlots, isUnavailableDate: false });
    }

    const isUnavailableDate = config.unavailableDates.includes(dateStr);
    const existing = await db
      .select({ timeSlot: appointments.timeSlot })
      .from(appointments)
      .where(and(eq(appointments.appointmentDate, dateStr), ne(appointments.status, 'Cancelled')));

    const bookedSlots = existing.map((e) => e.timeSlot);
    const availableSlots = isUnavailableDate ? [] : config.availableSlots.filter((s) => !bookedSlots.includes(s));

    res.json({ date: dateStr, config, bookedSlots, availableSlots, isUnavailableDate });
  } catch (error) {
    console.error('Availability lookup failed:', error);
    res.status(500).json({ error: 'Unable to check consultation availability.' });
  }
});

const appointmentSchema = z.object({
  clientName: z.string().trim().min(2).max(120),
  clientEmail: z.string().trim().email().max(160),
  clientPhone: z.string().trim().max(40).optional().default(''),
  companyName: z.string().trim().max(160).optional().default(''),
  appointmentType: z.string().trim().min(3).max(100),
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().regex(/^\d{2}:\d{2}$/),
  timezone: z.string().trim().min(2).max(80).default('America/New_York'),
  notes: z.string().trim().max(1500).optional().default(''),
});

app.post('/api/appointments', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = appointmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please select a valid date, time slot, and contact details.' });
    }
    const d = parsed.data;

    // Prevent double booking
    const conflict = await db
      .select({ id: appointments.id })
      .from(appointments)
      .where(
        and(
          eq(appointments.appointmentDate, d.appointmentDate),
          eq(appointments.timeSlot, d.timeSlot),
          ne(appointments.status, 'Cancelled'),
        ),
      )
      .limit(1);

    if (conflict.length > 0) {
      return res.status(409).json({ error: 'That time slot was just reserved. Please select another available time.' });
    }

    const [settingsRow] = await db.select().from(companySettings).where(eq(companySettings.configKey, 'primary')).limit(1);
    const initialStatus = settingsRow?.bookingConfig?.requireAdminApproval ? 'Pending Approval' : 'Confirmed';

    const [leadRow] = await db
      .insert(leads)
      .values({
        source: 'consultation',
        fullName: d.clientName,
        companyName: d.companyName,
        email: d.clientEmail.toLowerCase(),
        phone: d.clientPhone,
        serviceOfInterest: d.appointmentType,
        description: d.notes || `Scheduled ${d.appointmentType} for ${d.appointmentDate} at ${d.timeSlot} (${d.timezone}).`,
        preferredDate: d.appointmentDate,
        preferredTime: d.timeSlot,
        status: 'Consultation Scheduled',
        priority: 'High',
      })
      .returning();

    const [created] = await db
      .insert(appointments)
      .values({
        userId: req.dbUser?.id ?? null,
        leadId: leadRow.id,
        clientName: d.clientName,
        clientEmail: d.clientEmail.toLowerCase(),
        clientPhone: d.clientPhone,
        companyName: d.companyName,
        appointmentType: d.appointmentType,
        appointmentDate: d.appointmentDate,
        timeSlot: d.timeSlot,
        timezone: d.timezone,
        status: initialStatus,
        notes: d.notes,
      })
      .returning();

    await recordEmailNotification({
      eventType: initialStatus === 'Confirmed' ? 'booking_confirmation' : 'consultation_booking',
      recipientEmail: d.clientEmail,
      subject: `${d.appointmentType} — ${d.appointmentDate} at ${d.timeSlot}`,
      bodyPreview: `Consultation #${created.id} (${initialStatus}) for ${d.clientName} on ${d.appointmentDate} at ${d.timeSlot} (${d.timezone}).`,
    });

    res.status(201).json({ appointment: created });
  } catch (error) {
    console.error('Appointment creation failed:', error);
    res.status(500).json({ error: 'Unable to schedule consultation.' });
  }
});

// Newsletter subscription
app.post('/api/newsletter', async (req, res) => {
  try {
    const emailParsed = z.object({ email: z.string().trim().email().max(160), consentGiven: z.boolean().default(true) }).safeParse(req.body);
    if (!emailParsed.success) {
      return res.status(400).json({ error: 'Please enter a valid business email address.' });
    }
    const email = emailParsed.data.email.toLowerCase();
    await db
      .insert(newsletterSubscribers)
      .values({ email, consentGiven: emailParsed.data.consentGiven, status: 'active' })
      .onConflictDoUpdate({ target: newsletterSubscribers.email, set: { status: 'active' } });

    await recordEmailNotification({
      eventType: 'newsletter_subscription',
      recipientEmail: email,
      subject: 'Welcome to Polo Energy AI Insights',
      bodyPreview: `Subscribed ${email} to Polo Energy AI Consulting Group executive insights.`,
    });

    res.status(201).json({ message: 'Subscribed to Polo Energy AI executive insights.' });
  } catch (error) {
    console.error('Newsletter signup failed:', error);
    res.status(500).json({ error: 'Unable to complete subscription.' });
  }
});

// AI ROI Calculator persistence
const roiSchema = z.object({
  companyName: z.string().trim().max(140).optional().default(''),
  contactEmail: z.string().trim().max(160).optional().default(''),
  hoursPerWeek: z.number().min(1).max(10000),
  hourlyCost: z.number().min(10).max(1000),
  monthlyTasks: z.number().min(1).max(1000000),
  automationPotentialPct: z.number().min(5).max(90),
});

app.post('/api/roi-calculator', async (req, res) => {
  try {
    const parsed = roiSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter valid numeric parameters.' });
    }
    const d = parsed.data;
    const monthlyHoursCurrent = d.hoursPerWeek * 4.33;
    const estimatedMonthlyHoursSaved = Math.round(monthlyHoursCurrent * (d.automationPotentialPct / 100));
    const estimatedAnnualOpportunity = Math.round(estimatedMonthlyHoursSaved * 12 * d.hourlyCost);
    const assumptions = [
      `Monthly repetitive workload modeled at 4.33 weeks/month (${Math.round(monthlyHoursCurrent)} hrs/month baseline).`,
      `Automation capture rate applied at ${d.automationPotentialPct}%, leaving ${100 - d.automationPotentialPct}% for human oversight and exceptions.`,
      `Labor valuation modeled at $${d.hourlyCost}/hr fully loaded rate across ${d.monthlyTasks.toLocaleString()} monthly tasks.`,
      'Illustrative planning estimate only — not a guarantee of savings or financial commitment.',
    ];

    const [saved] = await db
      .insert(aiRoiCalculations)
      .values({
        companyName: d.companyName,
        contactEmail: d.contactEmail,
        hoursPerWeek: Math.round(d.hoursPerWeek),
        hourlyCost: Math.round(d.hourlyCost),
        monthlyTasks: Math.round(d.monthlyTasks),
        automationPotentialPct: Math.round(d.automationPotentialPct),
        estimatedMonthlyHoursSaved,
        estimatedAnnualOpportunity,
        assumptions,
      })
      .returning();

    res.status(201).json({ calculation: saved });
  } catch (error) {
    console.error('ROI calculation save failed:', error);
    res.status(500).json({ error: 'Unable to save ROI calculation.' });
  }
});

// ==================== PUBLIC AI INNOVATION CENTER & CONCIERGE ROUTES ====================
app.post('/api/ai/concierge', aiLimiter, async (req, res) => {
  try {
    const schema = z.object({
      messages: z
        .array(z.object({ role: z.enum(['user', 'model']), text: z.string().trim().min(1).max(2000) }))
        .min(1)
        .max(20),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter a valid message.' });
    }
    const reply = await runWebsiteConcierge(parsed.data.messages);
    res.json({ reply });
  } catch (error: any) {
    console.error('Concierge error:', error);
    res.status(500).json({ error: error?.message || 'AI Concierge is temporarily unavailable.' });
  }
});

app.post('/api/ai/opportunity-scanner', aiLimiter, async (req, res) => {
  try {
    const parsed = z
      .object({
        industry: z.string().trim().min(2).max(120),
        challenge: z.string().trim().min(8).max(2000),
        companySize: z.string().trim().max(80).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please select an industry and describe your business challenge.' });
    }
    const result = await runOpportunityScanner(parsed.data);
    res.json({ result });
  } catch (error: any) {
    console.error('Opportunity scanner error:', error);
    res.status(500).json({ error: error?.message || 'Unable to generate AI opportunity analysis right now.' });
  }
});

const assessmentSchema = z.object({
  companyName: z.string().trim().min(2).max(160),
  industry: z.string().trim().min(2).max(120),
  businessSize: z.string().trim().min(2).max(80),
  currentTechnology: z.string().trim().max(800).optional().default(''),
  operationalChallenges: z.string().trim().min(10).max(2000),
  existingAutomation: z.string().trim().max(400).optional().default('Minimal'),
  aiExperience: z.string().trim().max(400).optional().default('Exploratory'),
  desiredOutcomes: z.string().trim().max(1000).optional().default(''),
  budgetRange: z.string().trim().max(100).optional().default(''),
  contactName: z.string().trim().min(2).max(120),
  contactEmail: z.string().trim().email().max(160),
  contactPhone: z.string().trim().max(40).optional().default(''),
});

app.post('/api/ai/assessment', aiLimiter, async (req, res) => {
  try {
    const parsed = assessmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all required assessment fields.' });
    }
    const d = parsed.data;
    const aiResult = await runTransformationBlueprint(d);

    const [leadRow] = await db
      .insert(leads)
      .values({
        source: 'assessment',
        fullName: d.contactName,
        companyName: d.companyName,
        email: d.contactEmail.toLowerCase(),
        phone: d.contactPhone,
        industry: d.industry,
        serviceOfInterest: (aiResult.recommendedServices || []).slice(0, 2).join(', ') || 'AI Strategy and Consulting',
        budgetRange: d.budgetRange,
        description: `AI Readiness Score: ${aiResult.readinessScore}/100. Challenges: ${d.operationalChallenges}`,
        status: 'New',
        priority: 'High',
      })
      .returning();

    const [saved] = await db
      .insert(aiAssessments)
      .values({
        leadId: leadRow.id,
        companyName: d.companyName,
        industry: d.industry,
        businessSize: d.businessSize,
        currentTechnology: d.currentTechnology,
        operationalChallenges: d.operationalChallenges,
        existingAutomation: d.existingAutomation,
        aiExperience: d.aiExperience,
        desiredOutcomes: d.desiredOutcomes,
        budgetRange: d.budgetRange,
        contactName: d.contactName,
        contactEmail: d.contactEmail.toLowerCase(),
        contactPhone: d.contactPhone,
        readinessScore: Math.max(0, Math.min(100, Number(aiResult.readinessScore) || 65)),
        scoringBreakdown: aiResult.scoringBreakdown || [],
        blueprintResult: {
          executiveSummary: aiResult.executiveSummary || '',
          priorityOpportunities: aiResult.priorityOpportunities || [],
          recommendedServices: aiResult.recommendedServices || [],
          architectureConsiderations: aiResult.architectureConsiderations || [],
          nextSteps: aiResult.nextSteps || [],
          disclaimer:
            aiResult.disclaimer ||
            'Automated preliminary guidance only. Schedule a consultation with Polo Energy AI Consulting Group for a formal enterprise architecture audit.',
        },
      })
      .returning();

    await recordEmailNotification({
      eventType: 'new_ai_assessment',
      recipientEmail: d.contactEmail,
      subject: `Preliminary AI Transformation Blueprint — ${d.companyName}`,
      bodyPreview: `Preliminary Readiness Score: ${saved.readinessScore}/100 recorded for ${d.companyName}.`,
    });

    res.status(201).json({ assessment: saved });
  } catch (error: any) {
    console.error('Assessment generation error:', error);
    res.status(500).json({ error: error?.message || 'Unable to generate AI Transformation Blueprint right now.' });
  }
});

app.post('/api/ai/agent-demo', aiLimiter, async (req, res) => {
  try {
    const parsed = z
      .object({
        agentId: z.string().trim().min(2).max(80),
        scenario: z.string().trim().min(8).max(1500),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please select an agent and enter a business scenario.' });
    }
    const agent = SPECIALIZED_AGENTS.find((a) => a.id === parsed.data.agentId) || SPECIALIZED_AGENTS[0];
    const demo = await runAgentDemo({
      agentName: agent.name,
      agentRole: agent.role,
      scenario: parsed.data.scenario,
    });
    res.json({ agent, demo });
  } catch (error: any) {
    console.error('Agent demo error:', error);
    res.status(500).json({ error: error?.message || 'Unable to run AI agent demonstration.' });
  }
});

app.post('/api/ai/document-intelligence', aiLimiter, async (req, res) => {
  try {
    const parsed = z
      .object({
        documentTitle: z.string().trim().min(2).max(200),
        documentText: z.string().trim().min(20).max(15000),
        query: z.string().trim().max(500).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please select a sample document or provide demonstration text (min 20 chars).' });
    }
    const result = await runDocumentIntelligence(parsed.data);
    res.json({ result });
  } catch (error: any) {
    console.error('Document intelligence error:', error);
    res.status(500).json({ error: error?.message || 'Unable to analyze demonstration document.' });
  }
});

// ==================== AUTH & CLIENT PORTAL ROUTES ====================
app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  res.json({
    user: req.dbUser,
    isStaff: req.dbUser ? isStaffRole(req.dbUser.role) : false,
  });
});

app.patch('/api/client/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        fullName: z.string().trim().min(1).max(120).optional(),
        companyName: z.string().trim().max(150).optional(),
        phone: z.string().trim().max(40).optional(),
        mfaEnabled: z.boolean().optional(),
        notificationPrefs: z
          .object({
            emailUpdates: z.boolean(),
            projectAlerts: z.boolean(),
            appointmentReminders: z.boolean(),
          })
          .optional(),
      })
      .safeParse(req.body);

    if (!parsed.success || !req.dbUser) {
      return res.status(400).json({ error: 'Invalid profile update data.' });
    }

    const [updated] = await db
      .update(users)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(users.id, req.dbUser.id))
      .returning();

    res.json({ user: updated });
  } catch (error) {
    console.error('Profile update failed:', error);
    res.status(500).json({ error: 'Unable to update profile settings.' });
  }
});

app.get('/api/client/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.dbUser!;
    const email = user.email.toLowerCase();

    const [clientProjects, clientAppointments, clientTickets, clientFiles] = await Promise.all([
      db
        .select()
        .from(projects)
        .where(or(eq(projects.clientUserId, user.id), eq(projects.clientEmail, email)))
        .orderBy(desc(projects.createdAt)),
      db
        .select()
        .from(appointments)
        .where(or(eq(appointments.userId, user.id), eq(appointments.clientEmail, email)))
        .orderBy(desc(appointments.createdAt)),
      db
        .select()
        .from(supportTickets)
        .where(eq(supportTickets.userId, user.id))
        .orderBy(desc(supportTickets.updatedAt)),
      db
        .select()
        .from(projectFiles)
        .where(or(eq(projectFiles.uploadedByUserId, user.id), eq(projectFiles.ownerEmail, email)))
        .orderBy(desc(projectFiles.createdAt)),
    ]);

    res.json({
      projects: clientProjects,
      appointments: clientAppointments,
      tickets: clientTickets,
      files: clientFiles,
    });
  } catch (error) {
    console.error('Client dashboard fetch failed:', error);
    res.status(500).json({ error: 'Unable to load your client dashboard.' });
  }
});

// Client adds comment or approves milestone on THEIR OWN project
app.post('/api/client/projects/:id/comment', requireAuth, async (req: AuthRequest, res) => {
  try {
    const projectId = Number(req.params.id);
    const parsed = z.object({ text: z.string().trim().min(1).max(2000) }).safeParse(req.body);
    if (!projectId || !parsed.success) return res.status(400).json({ error: 'Invalid comment.' });

    const user = req.dbUser!;
    const [proj] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!proj) return res.status(404).json({ error: 'Project not found.' });

    const ownsProject = proj.clientUserId === user.id || proj.clientEmail.toLowerCase() === user.email.toLowerCase();
    if (!ownsProject && !isStaffRole(user.role)) {
      return res.status(403).json({ error: 'You are not authorized to access this project.' });
    }

    const updatedComments = [
      ...(proj.comments || []),
      {
        id: crypto.randomUUID(),
        author: user.fullName || user.email,
        role: user.role,
        text: parsed.data.text,
        createdAt: new Date().toISOString(),
      },
    ];

    const [updated] = await db
      .update(projects)
      .set({ comments: updatedComments, updatedAt: new Date() })
      .where(eq(projects.id, projectId))
      .returning();

    res.json({ project: updated });
  } catch (error) {
    console.error('Project comment failed:', error);
    res.status(500).json({ error: 'Unable to post project comment.' });
  }
});

app.post('/api/client/projects/:id/approve-milestone', requireAuth, async (req: AuthRequest, res) => {
  try {
    const projectId = Number(req.params.id);
    const milestoneId = String(req.body?.milestoneId || '');
    const user = req.dbUser!;

    const [proj] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!proj) return res.status(404).json({ error: 'Project not found.' });

    const ownsProject = proj.clientUserId === user.id || proj.clientEmail.toLowerCase() === user.email.toLowerCase();
    if (!ownsProject && !isStaffRole(user.role)) {
      return res.status(403).json({ error: 'Unauthorized.' });
    }

    const updatedMilestones = (proj.milestones || []).map((m) =>
      m.id === milestoneId ? { ...m, approved: true, status: 'Approved' } : m,
    );

    const [updated] = await db
      .update(projects)
      .set({ milestones: updatedMilestones, updatedAt: new Date() })
      .where(eq(projects.id, projectId))
      .returning();

    await recordAuditLog({
      actorUid: user.uid,
      actorEmail: user.email,
      action: 'milestone_approved',
      resourceType: 'project',
      resourceId: projectId,
      metadata: { milestoneId },
    });

    res.json({ project: updated });
  } catch (error) {
    console.error('Milestone approval failed:', error);
    res.status(500).json({ error: 'Unable to approve milestone.' });
  }
});

// Client reschedules or cancels own appointment
app.patch('/api/client/appointments/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const user = req.dbUser!;
    const [appt] = await db.select().from(appointments).where(eq(appointments.id, id)).limit(1);
    if (!appt) return res.status(404).json({ error: 'Appointment not found.' });

    const ownsAppt = appt.userId === user.id || appt.clientEmail.toLowerCase() === user.email.toLowerCase();
    if (!ownsAppt && !isStaffRole(user.role)) {
      return res.status(403).json({ error: 'Unauthorized.' });
    }

    const parsed = z
      .object({
        status: z.enum(['Cancelled', 'Rescheduled', 'Confirmed']).optional(),
        appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        timeSlot: z.string().regex(/^\d{2}:\d{2}$/).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid appointment update.' });

    const [updated] = await db
      .update(appointments)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(appointments.id, id))
      .returning();

    if (parsed.data.status === 'Cancelled') {
      await recordEmailNotification({
        eventType: 'booking_cancellation',
        recipientEmail: appt.clientEmail,
        subject: `Consultation Cancelled — ${appt.appointmentDate}`,
        bodyPreview: `Appointment #${id} has been cancelled.`,
      });
    }

    res.json({ appointment: updated });
  } catch (error) {
    console.error('Appointment update failed:', error);
    res.status(500).json({ error: 'Unable to update appointment.' });
  }
});

// Client Document Center Upload & Download (strict path confinement + ownership check)
app.post('/api/client/files', requireAuth, upload.single('file'), async (req: AuthRequest, res) => {
  try {
    const user = req.dbUser!;
    if (!req.file) return res.status(400).json({ error: 'Please select a valid file to upload.' });

    const projectId = req.body.projectId ? Number(req.body.projectId) : null;
    if (projectId) {
      const [proj] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
      if (!proj) return res.status(404).json({ error: 'Referenced project not found.' });
      const ownsProject = proj.clientUserId === user.id || proj.clientEmail.toLowerCase() === user.email.toLowerCase();
      if (!ownsProject && !isStaffRole(user.role)) {
        return res.status(403).json({ error: 'Not authorized to upload files to this project.' });
      }
    }

    const [savedFile] = await db
      .insert(projectFiles)
      .values({
        projectId,
        uploadedByUserId: user.id,
        ownerEmail: user.email.toLowerCase(),
        originalName: req.file.originalname.slice(0, 180),
        storedName: req.file.filename,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        category: String(req.body.category || 'Client Upload').slice(0, 60),
        version: 1,
        accessLevel: 'client',
      })
      .returning();

    res.status(201).json({ file: savedFile });
  } catch (error: any) {
    console.error('File upload failed:', error);
    res.status(400).json({ error: error?.message || 'File upload failed.' });
  }
});

app.get('/api/client/files/:id/download', requireAuth, async (req: AuthRequest, res) => {
  try {
    const fileId = Number(req.params.id);
    const user = req.dbUser!;
    const [fileRecord] = await db.select().from(projectFiles).where(eq(projectFiles.id, fileId)).limit(1);
    if (!fileRecord) return res.status(404).json({ error: 'Document not found.' });

    const ownsFile =
      fileRecord.uploadedByUserId === user.id || fileRecord.ownerEmail.toLowerCase() === user.email.toLowerCase();
    if (!ownsFile && !isStaffRole(user.role)) {
      return res.status(403).json({ error: 'Unauthorized access to document.' });
    }

    const resolvedPath = path.resolve(UPLOAD_DIR, path.basename(fileRecord.storedName));
    if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      return res.status(404).json({ error: 'Stored file not found on disk.' });
    }

    res.download(resolvedPath, fileRecord.originalName);
  } catch (error) {
    console.error('File download failed:', error);
    res.status(500).json({ error: 'Unable to download document.' });
  }
});

// Client Support Center Tickets
app.post('/api/client/tickets', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.dbUser!;
    const parsed = z
      .object({
        subject: z.string().trim().min(3).max(180),
        priority: z.enum(['Low', 'Medium', 'High', 'Critical']).default('Medium'),
        description: z.string().trim().min(8).max(3000),
        projectId: z.number().int().positive().nullable().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please enter a valid support ticket subject and description.' });

    const [created] = await db
      .insert(supportTickets)
      .values({
        userId: user.id,
        projectId: parsed.data.projectId ?? null,
        clientEmail: user.email.toLowerCase(),
        subject: parsed.data.subject,
        priority: parsed.data.priority,
        status: 'Open',
        description: parsed.data.description,
        messages: [
          {
            id: crypto.randomUUID(),
            senderName: user.fullName || user.email,
            senderRole: 'Client',
            message: parsed.data.description,
            createdAt: new Date().toISOString(),
          },
        ],
      })
      .returning();

    await recordEmailNotification({
      eventType: 'support_ticket_creation',
      recipientEmail: user.email,
      subject: `Support Ticket #${created.id}: ${created.subject}`,
      bodyPreview: `Priority: ${created.priority}. Your support request has been queued for our engineering support team.`,
    });

    res.status(201).json({ ticket: created });
  } catch (error) {
    console.error('Ticket creation failed:', error);
    res.status(500).json({ error: 'Unable to create support ticket.' });
  }
});

app.post('/api/client/tickets/:id/reply', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const user = req.dbUser!;
    const parsed = z.object({ message: z.string().trim().min(1).max(2500) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please enter a message.' });

    const [ticket] = await db.select().from(supportTickets).where(eq(supportTickets.id, id)).limit(1);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });

    if (ticket.userId !== user.id && !isStaffRole(user.role)) {
      return res.status(403).json({ error: 'Unauthorized.' });
    }

    const updatedMessages = [
      ...(ticket.messages || []),
      {
        id: crypto.randomUUID(),
        senderName: user.fullName || user.email,
        senderRole: user.role,
        message: parsed.data.message,
        createdAt: new Date().toISOString(),
      },
    ];

    const [updated] = await db
      .update(supportTickets)
      .set({
        messages: updatedMessages,
        status: isStaffRole(user.role) ? 'Awaiting Client' : 'Open',
        updatedAt: new Date(),
      })
      .where(eq(supportTickets.id, id))
      .returning();

    await recordEmailNotification({
      eventType: 'support_ticket_response',
      recipientEmail: ticket.clientEmail,
      subject: `Update on Support Ticket #${ticket.id}: ${ticket.subject}`,
      bodyPreview: parsed.data.message.slice(0, 240),
    });

    res.json({ ticket: updated });
  } catch (error) {
    console.error('Ticket reply failed:', error);
    res.status(500).json({ error: 'Unable to post ticket response.' });
  }
});

// ==================== PROTECTED ADMIN COMMAND CENTER ROUTES ====================
app.get('/api/admin/overview', requireAuth, requireStaff, async (_req: AuthRequest, res) => {
  try {
    const [
      allLeads,
      allAppointments,
      allProjects,
      allTickets,
      allProposals,
      allUsers,
      allProducts,
      allPricing,
      allArticles,
      allCaseStudies,
      allAssessments,
      allRoiCalcs,
      allEmails,
      allAudits,
      settingsRows,
      allServices,
      subscribers,
    ] = await Promise.all([
      db.select().from(leads).orderBy(desc(leads.createdAt)),
      db.select().from(appointments).orderBy(desc(appointments.createdAt)),
      db.select().from(projects).orderBy(desc(projects.createdAt)),
      db.select().from(supportTickets).orderBy(desc(supportTickets.updatedAt)),
      db.select().from(proposals).orderBy(desc(proposals.createdAt)),
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(products).orderBy(products.id),
      db.select().from(pricingPackages).orderBy(pricingPackages.sortOrder),
      db.select().from(blogArticles).orderBy(desc(blogArticles.updatedAt)),
      db.select().from(caseStudies).orderBy(desc(caseStudies.createdAt)),
      db.select().from(aiAssessments).orderBy(desc(aiAssessments.createdAt)).limit(50),
      db.select().from(aiRoiCalculations).orderBy(desc(aiRoiCalculations.createdAt)).limit(50),
      db.select().from(emailNotificationLogs).orderBy(desc(emailNotificationLogs.createdAt)).limit(50),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(50),
      db.select().from(companySettings).where(eq(companySettings.configKey, 'primary')).limit(1),
      db.select().from(services).orderBy(services.sortOrder),
      db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt)),
    ]);

    res.json({
      metrics: {
        totalLeads: allLeads.length,
        newInquiries: allLeads.filter((l) => l.status === 'New').length,
        consultationBookings: allAppointments.filter((a) => a.status !== 'Cancelled').length,
        activeClients: allUsers.filter((u) => u.role === 'Client').length,
        activeProjects: allProjects.filter((p) => p.status !== 'Completed').length,
        pendingProposals: allProposals.filter((p) => p.status === 'Pending Human Review' || p.status === 'Draft').length,
        openSupportTickets: allTickets.filter((t) => t.status !== 'Closed' && t.status !== 'Resolved').length,
        productInquiries: allLeads.filter((l) => l.source === 'product_inquiry').length,
        assessmentsCompleted: allAssessments.length,
        newsletterCount: subscribers.length,
      },
      leads: allLeads,
      appointments: allAppointments,
      projects: allProjects,
      tickets: allTickets,
      proposals: allProposals,
      users: allUsers,
      products: allProducts,
      pricingPackages: allPricing,
      articles: allArticles,
      caseStudies: allCaseStudies,
      services: allServices,
      assessments: allAssessments,
      roiCalculations: allRoiCalcs,
      emailLogs: allEmails,
      auditLogs: allAudits,
      settings: settingsRows[0] || null,
      staffRoles: STAFF_ROLES,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load administrative dashboard data.' });
  }
});

// Admin Lead Management
app.patch('/api/admin/leads/:id', requireAuth, requireStaff, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        status: z.string().trim().max(40).optional(),
        priority: z.string().trim().max(20).optional(),
        assignedToUserId: z.number().int().positive().nullable().optional(),
        followUpDate: z.string().trim().max(30).optional(),
        addNote: z.string().trim().max(2000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid lead update payload.' });

    const [existing] = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'Lead not found.' });

    const notes = [...(existing.notes || [])];
    if (parsed.data.addNote) {
      notes.push({
        id: crypto.randomUUID(),
        author: req.dbUser!.fullName || req.dbUser!.email,
        text: parsed.data.addNote,
        createdAt: new Date().toISOString(),
      });
    }

    const { addNote: _ignored, ...fields } = parsed.data;
    const [updated] = await db
      .update(leads)
      .set({ ...fields, notes, updatedAt: new Date() })
      .where(eq(leads.id, id))
      .returning();

    await recordAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      action: 'lead_updated',
      resourceType: 'lead',
      resourceId: id,
      metadata: { status: updated.status },
    });

    res.json({ lead: updated });
  } catch (error) {
    console.error('Admin lead update failed:', error);
    res.status(500).json({ error: 'Unable to update lead.' });
  }
});

// Admin AI Lead Qualification
app.post('/api/admin/leads/:id/qualify', requireAuth, requireStaff, aiLimiter, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const [lead] = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
    if (!lead) return res.status(404).json({ error: 'Lead not found.' });

    const qualification = await runLeadQualification({
      fullName: lead.fullName,
      companyName: lead.companyName,
      industry: lead.industry,
      serviceOfInterest: lead.serviceOfInterest,
      budgetRange: lead.budgetRange,
      description: lead.description,
    });

    const [updated] = await db
      .update(leads)
      .set({
        aiQualification: { ...qualification, reviewedByStaff: false },
        updatedAt: new Date(),
      })
      .where(eq(leads.id, id))
      .returning();

    res.json({ lead: updated });
  } catch (error: any) {
    console.error('AI lead qualification failed:', error);
    res.status(500).json({ error: error?.message || 'Unable to run AI Lead Qualification.' });
  }
});

// Admin AI Proposal Assistant
app.post('/api/admin/proposals/generate', requireAuth, requireStaff, aiLimiter, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        leadId: z.number().int().positive().nullable().optional(),
        clientName: z.string().trim().min(2).max(120),
        companyName: z.string().trim().min(2).max(160),
        selectedServices: z.array(z.string().trim().min(2)).min(1),
        scope: z.string().trim().min(10).max(3000),
        deliverables: z.string().trim().max(2000).optional().default(''),
        estimatedTimeline: z.string().trim().max(120).optional().default('6-8 Weeks'),
        pricingNotes: z.string().trim().max(500).optional().default('Configurable pending executive commercial review'),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please provide client details, services, and scope.' });

    const draftContent = await runProposalDraft(parsed.data);
    const [created] = await db
      .insert(proposals)
      .values({
        leadId: parsed.data.leadId ?? null,
        clientName: parsed.data.clientName,
        companyName: parsed.data.companyName,
        selectedServices: parsed.data.selectedServices,
        scope: parsed.data.scope,
        deliverables: parsed.data.deliverables,
        estimatedTimeline: parsed.data.estimatedTimeline,
        pricingNotes: parsed.data.pricingNotes,
        draftContent,
        status: 'Pending Human Review',
      })
      .returning();

    await recordAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      action: 'proposal_draft_generated',
      resourceType: 'proposal',
      resourceId: created.id,
    });

    res.status(201).json({ proposal: created });
  } catch (error: any) {
    console.error('Proposal draft generation failed:', error);
    res.status(500).json({ error: error?.message || 'Unable to generate proposal draft.' });
  }
});

app.patch('/api/admin/proposals/:id', requireAuth, requireStaff, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        status: z.enum(['Draft', 'Pending Human Review', 'Approved', 'Sent', 'Accepted']),
        draftContent: z.string().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid proposal update.' });

    const [updated] = await db
      .update(proposals)
      .set({
        ...parsed.data,
        reviewedBy: req.dbUser!.email,
        updatedAt: new Date(),
      })
      .where(eq(proposals.id, id))
      .returning();

    res.json({ proposal: updated });
  } catch (error) {
    console.error('Proposal update failed:', error);
    res.status(500).json({ error: 'Unable to update proposal.' });
  }
});

// Admin Internal AI Knowledge & Reporting Assistant
app.post('/api/admin/ai/executive-assistant', requireAuth, requireStaff, aiLimiter, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        mode: z.enum(['knowledge', 'reporting']),
        prompt: z.string().trim().min(4).max(2000),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please enter a prompt.' });

    const [allLeads, allProjects, allTickets, allProducts, allServices] = await Promise.all([
      db.select().from(leads).limit(30),
      db.select().from(projects).limit(20),
      db.select().from(supportTickets).limit(20),
      db.select().from(products).limit(20),
      db.select().from(services).limit(20),
    ]);

    const snapshot = JSON.stringify({
      leadSummary: { total: allLeads.length, byStatus: allLeads.reduce<Record<string, number>>((acc, l) => ({ ...acc, [l.status]: (acc[l.status] || 0) + 1 }), {}) },
      projectSummary: { total: allProjects.length, titles: allProjects.map((p) => `${p.title} (${p.status}, ${p.progressPercent}%)`) },
      ticketSummary: { total: allTickets.length, open: allTickets.filter((t) => t.status === 'Open').length },
      products: allProducts.map((p) => `${p.name} [${p.stage}] — ${p.category}`),
      services: allServices.map((s) => `${s.numberLabel}. ${s.title}`),
    });

    const answer = await runInternalExecutiveAssistant({
      mode: parsed.data.mode,
      prompt: parsed.data.prompt,
      contextSnapshot: snapshot,
      userRole: req.dbUser!.role,
    });

    res.json({ answer });
  } catch (error: any) {
    console.error('Executive assistant error:', error);
    res.status(500).json({ error: error?.message || 'Unable to execute internal AI assistant.' });
  }
});

// Admin Product CRUD
app.post('/api/admin/products', requireAuth, requireStaff, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(160),
        category: z.string().trim().min(2).max(100),
        stage: z.enum(['Concept', 'Prototype', 'Pilot Ready', 'Commercial Release']).default('Prototype'),
        shortDescription: z.string().trim().min(5).max(400),
        description: z.string().trim().min(10).max(3000),
        pricingModel: z.string().trim().max(160).default('Custom Enterprise Licensing (Configurable)'),
        features: z.array(z.string()).default([]),
        published: z.boolean().default(true),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please complete required product fields.' });

    const slug = `${parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    const [created] = await db
      .insert(products)
      .values({
        ...parsed.data,
        slug,
        imageUrl: '/src/assets/images/product_agent_orchestrator_1796018099032.jpg',
      })
      .returning();

    res.status(201).json({ product: created });
  } catch (error) {
    console.error('Product create failed:', error);
    res.status(500).json({ error: 'Unable to create product.' });
  }
});

app.patch('/api/admin/products/:id', requireAuth, requireStaff, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(160).optional(),
        stage: z.enum(['Concept', 'Prototype', 'Pilot Ready', 'Commercial Release']).optional(),
        pricingModel: z.string().trim().max(160).optional(),
        published: z.boolean().optional(),
        purchaseEnabled: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid product update.' });

    const [updated] = await db
      .update(products)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();

    res.json({ product: updated });
  } catch (error) {
    console.error('Product update failed:', error);
    res.status(500).json({ error: 'Unable to update product.' });
  }
});

// Admin Pricing Package Management
app.patch('/api/admin/pricing/:id', requireAuth, requireStaff, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        name: z.string().trim().min(2).max(160).optional(),
        description: z.string().trim().min(5).max(1000).optional(),
        priceLabel: z.string().trim().min(2).max(160).optional(),
        billingInterval: z.string().trim().min(2).max(100).optional(),
        available: z.boolean().optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid pricing package update.' });

    const [updated] = await db.update(pricingPackages).set(parsed.data).where(eq(pricingPackages.id, id)).returning();
    res.json({ pricingPackage: updated });
  } catch (error) {
    console.error('Pricing update failed:', error);
    res.status(500).json({ error: 'Unable to update pricing package.' });
  }
});

// Admin Blog / Insights Editor
app.post('/api/admin/articles', requireAuth, requireStaff, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        title: z.string().trim().min(4).max(200),
        author: z.string().trim().max(120).default('Polo Energy Editorial Team'),
        category: z.string().trim().min(2).max(80),
        excerpt: z.string().trim().min(10).max(500),
        body: z.string().trim().min(30).max(20000),
        status: z.enum(['Draft', 'In Review', 'Scheduled', 'Published', 'Archived']).default('Draft'),
        seoTitle: z.string().trim().max(200).optional().default(''),
        seoDescription: z.string().trim().max(300).optional().default(''),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please complete article title, category, excerpt, and body.' });

    const slug = `${parsed.data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)}-${Date.now().toString().slice(-4)}`;
    const [created] = await db
      .insert(blogArticles)
      .values({
        ...parsed.data,
        slug,
        featuredImage: '/src/assets/images/hero_enterprise_ai_1796018098789.jpg',
        publishedAt: parsed.data.status === 'Published' ? new Date() : null,
      })
      .returning();

    res.status(201).json({ article: created });
  } catch (error) {
    console.error('Article create failed:', error);
    res.status(500).json({ error: 'Unable to save article.' });
  }
});

app.patch('/api/admin/articles/:id', requireAuth, requireStaff, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        status: z.enum(['Draft', 'In Review', 'Scheduled', 'Published', 'Archived']).optional(),
        title: z.string().trim().min(4).max(200).optional(),
        body: z.string().trim().min(20).max(20000).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid article update.' });

    const [updated] = await db
      .update(blogArticles)
      .set({
        ...parsed.data,
        publishedAt: parsed.data.status === 'Published' ? new Date() : undefined,
        updatedAt: new Date(),
      })
      .where(eq(blogArticles.id, id))
      .returning();

    res.json({ article: updated });
  } catch (error) {
    console.error('Article update failed:', error);
    res.status(500).json({ error: 'Unable to update article.' });
  }
});

// Admin Project Status & Progress Management
app.patch('/api/admin/projects/:id', requireAuth, requireStaff, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({
        status: z.string().trim().max(60).optional(),
        progressPercent: z.number().int().min(0).max(100).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid project update.' });

    const [updated] = await db
      .update(projects)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();

    res.json({ project: updated });
  } catch (error) {
    console.error('Project update failed:', error);
    res.status(500).json({ error: 'Unable to update project.' });
  }
});

// Admin Support Ticket Status Management
app.patch('/api/admin/tickets/:id', requireAuth, requireStaff, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = z
      .object({ status: z.enum(['Open', 'In Progress', 'Awaiting Client', 'Resolved', 'Closed']) })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid ticket status.' });

    const [updated] = await db
      .update(supportTickets)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(supportTickets.id, id))
      .returning();

    res.json({ ticket: updated });
  } catch (error) {
    console.error('Ticket status update failed:', error);
    res.status(500).json({ error: 'Unable to update ticket status.' });
  }
});

// Admin Team Role Management (Super Administrator / Administrator only)
app.patch('/api/admin/users/:id/role', requireAuth, requireStaff, async (req: AuthRequest, res) => {
  try {
    if (req.dbUser!.role !== 'Super Administrator' && req.dbUser!.role !== 'Administrator') {
      return res.status(403).json({ error: 'Only Administrators can modify user roles.' });
    }
    const id = Number(req.params.id);
    const parsed = z
      .object({
        role: z.enum([...STAFF_ROLES, 'Client'] as [string, ...string[]]),
        status: z.enum(['active', 'pending', 'suspended']).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid role assignment.' });

    const [updated] = await db
      .update(users)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();

    await recordAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      action: 'user_role_updated',
      resourceType: 'user',
      resourceId: id,
      metadata: parsed.data,
    });

    res.json({ user: updated });
  } catch (error) {
    console.error('Role update failed:', error);
    res.status(500).json({ error: 'Unable to update user role.' });
  }
});

// Admin Company Settings & Contact Verification Interface
app.patch('/api/admin/settings', requireAuth, requireStaff, async (req: AuthRequest, res) => {
  try {
    const parsed = z
      .object({
        mainPhone: z.string().trim().max(40).optional(),
        mainPhoneConfirmed: z.boolean().optional(),
        secondaryPhone: z.string().trim().max(40).optional(),
        businessEmail: z.string().trim().max(160).optional(),
        salesEmail: z.string().trim().max(160).optional(),
        supportEmail: z.string().trim().max(160).optional(),
        companyDomain: z.string().trim().max(160).optional(),
        businessHours: z.string().trim().max(200).optional(),
        socialLinks: z
          .object({ linkedin: z.string().max(240), x: z.string().max(240), github: z.string().max(240), youtube: z.string().max(240) })
          .optional(),
        bookingConfig: z
          .object({
            slotMinutes: z.number().int().min(15).max(180),
            requireAdminApproval: z.boolean(),
            workingDays: z.array(z.string()),
            availableSlots: z.array(z.string()),
            unavailableDates: z.array(z.string()),
          })
          .optional(),
        leadershipProfiles: z
          .array(
            z.object({
              id: z.string(),
              name: z.string().max(120),
              title: z.string().max(120),
              focus: z.string().max(240),
              bio: z.string().max(1500),
              configured: z.boolean(),
            }),
          )
          .optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid company settings payload.' });

    const [updated] = await db
      .update(companySettings)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(companySettings.configKey, 'primary'))
      .returning();

    await recordAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      action: 'company_settings_updated',
      resourceType: 'company_settings',
      resourceId: 'primary',
    });

    res.json({ settings: updated });
  } catch (error) {
    console.error('Settings update failed:', error);
    res.status(500).json({ error: 'Unable to save company settings.' });
  }
});

// ==================== VITE / STATIC FRONTEND SERVING ====================
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Polo Energy AI Consulting Group platform running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
