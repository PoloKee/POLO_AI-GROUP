import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// 1. Users & Role-Based Access Control
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    fullName: text('full_name').default('').notNull(),
    companyName: text('company_name').default('').notNull(),
    phone: text('phone').default('').notNull(),
    role: text('role').default('Client').notNull(),
    status: text('status').default('active').notNull(),
    notificationPrefs: jsonb('notification_prefs')
      .$type<{ emailUpdates: boolean; projectAlerts: boolean; appointmentReminders: boolean }>()
      .default({ emailUpdates: true, projectAlerts: true, appointmentReminders: true })
      .notNull(),
    mfaEnabled: boolean('mfa_enabled').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('users_email_idx').on(table.email), index('users_role_idx').on(table.role)],
);

// 2. Company Configuration & Settings (no fabricated contacts)
export const companySettings = pgTable('company_settings', {
  id: serial('id').primaryKey(),
  configKey: text('config_key').notNull().unique(),
  companyName: text('company_name').default('Polo Energy AI Consulting Group').notNull(),
  tagline: text('tagline').default('Intelligence. Innovation. Transformation.').notNull(),
  address: text('address')
    .default('3455 Peachtree Road Northeast, Atlanta, Georgia 30326, United States')
    .notNull(),
  mainPhoneUnverified: text('main_phone_unverified')
    .default('Pending Owner Verification (dictated sequence preserved offline for review)')
    .notNull(),
  mainPhone: text('main_phone').default('').notNull(),
  mainPhoneConfirmed: boolean('main_phone_confirmed').default(false).notNull(),
  secondaryPhone: text('secondary_phone').default('').notNull(),
  businessEmail: text('business_email').default('').notNull(),
  salesEmail: text('sales_email').default('').notNull(),
  supportEmail: text('support_email').default('').notNull(),
  companyDomain: text('company_domain').default('').notNull(),
  businessHours: text('business_hours').default('Monday – Friday, 9:00 AM – 6:00 PM EST (Configurable)').notNull(),
  socialLinks: jsonb('social_links')
    .$type<{ linkedin: string; x: string; github: string; youtube: string }>()
    .default({ linkedin: '', x: '', github: '', youtube: '' })
    .notNull(),
  bookingConfig: jsonb('booking_config')
    .$type<{
      slotMinutes: number;
      requireAdminApproval: boolean;
      workingDays: string[];
      availableSlots: string[];
      unavailableDates: string[];
    }>()
    .default({
      slotMinutes: 45,
      requireAdminApproval: false,
      workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      availableSlots: ['09:00', '10:00', '11:00', '13:30', '14:30', '16:00'],
      unavailableDates: [],
    })
    .notNull(),
  integrationsConfig: jsonb('integrations_config')
    .$type<{
      smtpConfigured: boolean;
      stripeAuthorized: boolean;
      googleAnalyticsId: string;
      googleSearchConsoleVerified: boolean;
      trackingConsentEnabled: boolean;
      calendarSyncEnabled: boolean;
    }>()
    .default({
      smtpConfigured: false,
      stripeAuthorized: false,
      googleAnalyticsId: '',
      googleSearchConsoleVerified: false,
      trackingConsentEnabled: true,
      calendarSyncEnabled: false,
    })
    .notNull(),
  leadershipProfiles: jsonb('leadership_profiles')
    .$type<Array<{ id: string; name: string; title: string; focus: string; bio: string; configured: boolean }>>()
    .default([])
    .notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 3. Leads & CRM Records
export const leads = pgTable(
  'leads',
  {
    id: serial('id').primaryKey(),
    source: text('source').default('contact').notNull(),
    fullName: text('full_name').notNull(),
    companyName: text('company_name').default('').notNull(),
    email: text('email').notNull(),
    phone: text('phone').default('').notNull(),
    industry: text('industry').default('').notNull(),
    serviceOfInterest: text('service_of_interest').default('').notNull(),
    budgetRange: text('budget_range').default('').notNull(),
    status: text('status').default('New').notNull(),
    priority: text('priority').default('Medium').notNull(),
    assignedToUserId: integer('assigned_to_user_id').references(() => users.id, { onDelete: 'set null' }),
    description: text('description').default('').notNull(),
    preferredContactMethod: text('preferred_contact_method').default('Email').notNull(),
    preferredDate: text('preferred_date').default('').notNull(),
    preferredTime: text('preferred_time').default('').notNull(),
    aiQualification: jsonb('ai_qualification').$type<{
      serviceCategory?: string;
      complexity?: string;
      urgency?: string;
      potentialFit?: string;
      summary?: string;
      recommendedNextAction?: string;
      reviewedByStaff?: boolean;
    } | null>(),
    notes: jsonb('notes')
      .$type<Array<{ id: string; author: string; text: string; createdAt: string }>>()
      .default([])
      .notNull(),
    followUpDate: text('follow_up_date').default('').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('leads_status_idx').on(table.status), index('leads_email_idx').on(table.email)],
);

// 4. Consultation Appointments
export const appointments = pgTable(
  'appointments',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    leadId: integer('lead_id').references(() => leads.id, { onDelete: 'set null' }),
    clientName: text('client_name').notNull(),
    clientEmail: text('client_email').notNull(),
    clientPhone: text('client_phone').default('').notNull(),
    companyName: text('company_name').default('').notNull(),
    appointmentType: text('appointment_type').notNull(),
    appointmentDate: text('appointment_date').notNull(), // YYYY-MM-DD
    timeSlot: text('time_slot').notNull(), // HH:mm
    timezone: text('timezone').default('America/New_York').notNull(),
    status: text('status').default('Confirmed').notNull(),
    notes: text('notes').default('').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('appointments_date_slot_idx').on(table.appointmentDate, table.timeSlot)],
);

// 5. AI Services Catalog (12 enterprise services)
export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  numberLabel: text('number_label').notNull(),
  title: text('title').notNull(),
  shortDescription: text('short_description').notNull(),
  overview: text('overview').notNull(),
  problemsAddressed: jsonb('problems_addressed').$type<string[]>().default([]).notNull(),
  features: jsonb('features').$type<string[]>().default([]).notNull(),
  benefits: jsonb('benefits').$type<string[]>().default([]).notNull(),
  implementationProcess: jsonb('implementation_process')
    .$type<Array<{ phase: string; title: string; detail: string }>>()
    .default([])
    .notNull(),
  technologies: jsonb('technologies').$type<string[]>().default([]).notNull(),
  applications: jsonb('applications').$type<string[]>().default([]).notNull(),
  faqs: jsonb('faqs').$type<Array<{ q: string; a: string }>>().default([]).notNull(),
  published: boolean('published').default(true).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
});

// 6. Products Catalog (clearly labeled stage: Concept / Prototype / Pilot Ready / Commercial Release)
export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  stage: text('stage').default('Prototype').notNull(),
  shortDescription: text('short_description').notNull(),
  description: text('description').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  features: jsonb('features').$type<string[]>().default([]).notNull(),
  benefits: jsonb('benefits').$type<string[]>().default([]).notNull(),
  targetCustomers: jsonb('target_customers').$type<string[]>().default([]).notNull(),
  technicalSpecs: jsonb('technical_specs').$type<Array<{ label: string; value: string }>>().default([]).notNull(),
  pricingModel: text('pricing_model').default('Custom Enterprise Licensing (Configurable)').notNull(),
  integrations: jsonb('integrations').$type<string[]>().default([]).notNull(),
  documentation: text('documentation').default('').notNull(),
  faqs: jsonb('faqs').$type<Array<{ q: string; a: string }>>().default([]).notNull(),
  published: boolean('published').default(true).notNull(),
  purchaseEnabled: boolean('purchase_enabled').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 7. Configurable Pricing & Consulting Packages
export const pricingPackages = pgTable('pricing_packages', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  targetAudience: text('target_audience').notNull(),
  description: text('description').notNull(),
  priceLabel: text('price_label').default('Configurable — Pending Final Approval').notNull(),
  billingInterval: text('billing_interval').default('Per Engagement').notNull(),
  includedServices: jsonb('included_services').$type<string[]>().default([]).notNull(),
  optionalFeatures: jsonb('optional_features').$type<string[]>().default([]).notNull(),
  available: boolean('available').default(true).notNull(),
  requiresConsultation: boolean('requires_consultation').default(true).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
});

// 8. Client Projects & Custom AI Development Requests
export const projects = pgTable(
  'projects',
  {
    id: serial('id').primaryKey(),
    clientUserId: integer('client_user_id').references(() => users.id, { onDelete: 'set null' }),
    clientName: text('client_name').notNull(),
    clientEmail: text('client_email').notNull(),
    clientPhone: text('client_phone').default('').notNull(),
    companyName: text('company_name').default('').notNull(),
    industry: text('industry').default('').notNull(),
    title: text('title').notNull(),
    category: text('category').notNull(),
    description: text('description').notNull(),
    businessProblem: text('business_problem').default('').notNull(),
    desiredFunctionality: text('desired_functionality').default('').notNull(),
    currentSoftware: text('current_software').default('').notNull(),
    requiredIntegrations: text('required_integrations').default('').notNull(),
    expectedUsers: text('expected_users').default('').notNull(),
    preferredPlatform: text('preferred_platform').default('').notNull(),
    budgetRange: text('budget_range').default('').notNull(),
    targetTimeframe: text('target_timeframe').default('').notNull(),
    status: text('status').default('Discovery').notNull(),
    progressPercent: integer('progress_percent').default(10).notNull(),
    assignedTeam: jsonb('assigned_team').$type<string[]>().default(['AI Architecture Lead']).notNull(),
    milestones: jsonb('milestones')
      .$type<Array<{ id: string; title: string; status: string; dueDate: string; approvalRequested: boolean; approved: boolean }>>()
      .default([])
      .notNull(),
    deliverables: jsonb('deliverables').$type<Array<{ id: string; title: string; status: string; updatedAt: string }>>().default([]).notNull(),
    comments: jsonb('comments')
      .$type<Array<{ id: string; author: string; role: string; text: string; createdAt: string }>>()
      .default([])
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('projects_client_email_idx').on(table.clientEmail)],
);

// 9. Document Center / Project Files
export const projectFiles = pgTable('project_files', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  uploadedByUserId: integer('uploaded_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  ownerEmail: text('owner_email').notNull(),
  originalName: text('original_name').notNull(),
  storedName: text('stored_name').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  category: text('category').default('Deliverable').notNull(),
  version: integer('version').default(1).notNull(),
  accessLevel: text('access_level').default('client').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 10. Client Support Center Tickets
export const supportTickets = pgTable(
  'support_tickets',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
    projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
    clientEmail: text('client_email').notNull(),
    subject: text('subject').notNull(),
    priority: text('priority').default('Medium').notNull(),
    status: text('status').default('Open').notNull(),
    description: text('description').notNull(),
    messages: jsonb('messages')
      .$type<Array<{ id: string; senderName: string; senderRole: string; message: string; createdAt: string }>>()
      .default([])
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('tickets_user_idx').on(table.userId)],
);

// 11. Proposals (AI-Assisted Drafts with Mandatory Human Review)
export const proposals = pgTable('proposals', {
  id: serial('id').primaryKey(),
  leadId: integer('lead_id').references(() => leads.id, { onDelete: 'set null' }),
  clientName: text('client_name').notNull(),
  companyName: text('company_name').notNull(),
  selectedServices: jsonb('selected_services').$type<string[]>().default([]).notNull(),
  scope: text('scope').notNull(),
  deliverables: text('deliverables').default('').notNull(),
  estimatedTimeline: text('estimated_timeline').default('').notNull(),
  pricingNotes: text('pricing_notes').default('').notNull(),
  draftContent: text('draft_content').notNull(),
  status: text('status').default('Pending Human Review').notNull(),
  reviewedBy: text('reviewed_by').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 12. Insights / Blog Articles
export const blogArticles = pgTable('blog_articles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  author: text('author').default('Polo Energy Editorial Team').notNull(),
  category: text('category').notNull(),
  tags: jsonb('tags').$type<string[]>().default([]).notNull(),
  excerpt: text('excerpt').notNull(),
  body: text('body').notNull(),
  featuredImage: text('featured_image').default('').notNull(),
  seoTitle: text('seo_title').default('').notNull(),
  seoDescription: text('seo_description').default('').notNull(),
  status: text('status').default('Published').notNull(),
  publishedAt: timestamp('published_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 13. Case Studies (Clearly labeled Demonstration Scenarios until authorized client results exist)
export const caseStudies = pgTable('case_studies', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  clientDesignation: text('client_designation').notNull(),
  isDemonstrationScenario: boolean('is_demonstration_scenario').default(true).notNull(),
  industry: text('industry').notNull(),
  challenge: text('challenge').notNull(),
  proposedSolution: text('proposed_solution').notNull(),
  implementationApproach: text('implementation_approach').notNull(),
  technologies: jsonb('technologies').$type<string[]>().default([]).notNull(),
  duration: text('duration').notNull(),
  outcomes: jsonb('outcomes').$type<string[]>().default([]).notNull(),
  relatedServices: jsonb('related_services').$type<string[]>().default([]).notNull(),
  published: boolean('published').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 14. AI Readiness Assessments & Transformation Blueprints
export const aiAssessments = pgTable('ai_assessments', {
  id: serial('id').primaryKey(),
  leadId: integer('lead_id').references(() => leads.id, { onDelete: 'set null' }),
  companyName: text('company_name').notNull(),
  industry: text('industry').notNull(),
  businessSize: text('business_size').notNull(),
  currentTechnology: text('current_technology').default('').notNull(),
  operationalChallenges: text('operational_challenges').notNull(),
  existingAutomation: text('existing_automation').default('').notNull(),
  aiExperience: text('ai_experience').default('').notNull(),
  desiredOutcomes: text('desired_outcomes').default('').notNull(),
  budgetRange: text('budget_range').default('').notNull(),
  contactName: text('contact_name').notNull(),
  contactEmail: text('contact_email').notNull(),
  contactPhone: text('contact_phone').default('').notNull(),
  readinessScore: integer('readiness_score').notNull(),
  scoringBreakdown: jsonb('scoring_breakdown')
    .$type<Array<{ criterion: string; score: number; maxScore: number; rationale: string }>>()
    .default([])
    .notNull(),
  blueprintResult: jsonb('blueprint_result')
    .$type<{
      executiveSummary: string;
      priorityOpportunities: Array<{ title: string; impact: string; timeline: string; description: string }>;
      recommendedServices: string[];
      architectureConsiderations: string[];
      nextSteps: string[];
      disclaimer: string;
    }>()
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 15. AI ROI Calculator Results
export const aiRoiCalculations = pgTable('ai_roi_calculations', {
  id: serial('id').primaryKey(),
  companyName: text('company_name').default('').notNull(),
  contactEmail: text('contact_email').default('').notNull(),
  hoursPerWeek: integer('hours_per_week').notNull(),
  hourlyCost: integer('hourly_cost').notNull(),
  monthlyTasks: integer('monthly_tasks').notNull(),
  automationPotentialPct: integer('automation_potential_pct').notNull(),
  estimatedMonthlyHoursSaved: integer('estimated_monthly_hours_saved').notNull(),
  estimatedAnnualOpportunity: integer('estimated_annual_opportunity').notNull(),
  assumptions: jsonb('assumptions').$type<string[]>().default([]).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 16. Newsletter Subscribers
export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  consentGiven: boolean('consent_given').default(true).notNull(),
  status: text('status').default('active').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 17. Email Notification Event Queue / Logs
export const emailNotificationLogs = pgTable('email_notification_logs', {
  id: serial('id').primaryKey(),
  eventType: text('event_type').notNull(),
  recipientEmail: text('recipient_email').notNull(),
  subject: text('subject').notNull(),
  bodyPreview: text('body_preview').notNull(),
  deliveryStatus: text('delivery_status').default('Queued — SMTP Credentials Pending').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 18. Security & Administrative Audit Logs
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid').default('system').notNull(),
  actorEmail: text('actor_email').default('system').notNull(),
  action: text('action').notNull(),
  resourceType: text('resource_type').notNull(),
  resourceId: text('resource_id').default('').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  assignedLeads: many(leads),
  appointments: many(appointments),
  projects: many(projects),
  tickets: many(supportTickets),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  assignee: one(users, { fields: [leads.assignedToUserId], references: [users.id] }),
  appointments: many(appointments),
  proposals: many(proposals),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  client: one(users, { fields: [projects.clientUserId], references: [users.id] }),
  files: many(projectFiles),
  tickets: many(supportTickets),
}));
