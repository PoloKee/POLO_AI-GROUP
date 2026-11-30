import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  blogArticles,
  caseStudies,
  companySettings,
  pricingPackages,
  products,
  services,
} from './schema.ts';
import {
  INITIAL_BLOG_ARTICLES,
  INITIAL_CASE_STUDIES,
  INITIAL_PRICING_PACKAGES,
  INITIAL_PRODUCTS,
  INITIAL_SERVICES,
} from '../data/catalogData.ts';

let seedPromise: Promise<void> | null = null;

async function runSeed() {
  // 1. Company Settings (default configurable profile — zero fabricated contacts)
  const settingsCount = await db.select({ value: count() }).from(companySettings);
  if ((settingsCount[0]?.value ?? 0) === 0) {
    await db
      .insert(companySettings)
      .values({
        configKey: 'primary',
        companyName: 'Polo Energy AI Consulting Group',
        tagline: 'Intelligence. Innovation. Transformation.',
        address: '3455 Peachtree Road Northeast, Atlanta, Georgia 30326, United States',
        mainPhoneUnverified:
          'Owner-supplied telephone sequence preserved for verification prior to public activation (contained more digits than a standard US number).',
        mainPhone: '',
        mainPhoneConfirmed: false,
        secondaryPhone: '',
        businessEmail: '',
        salesEmail: '',
        supportEmail: '',
        companyDomain: '',
        businessHours: 'Monday – Friday, 9:00 AM – 6:00 PM EST (Configurable)',
        leadershipProfiles: [
          {
            id: 'exec-founder',
            name: 'Founder & Managing Principal',
            title: 'Chief Executive Officer',
            focus: 'Enterprise AI Strategy, Client Partnerships & Organizational Transformation',
            bio: 'Profile awaiting business-owner biography and credentials in the Administrative Control Center.',
            configured: false,
          },
          {
            id: 'exec-cto',
            name: 'AI Architecture & Engineering Leadership',
            title: 'Chief AI Architect & CTO Practice',
            focus: 'Multi-Agent Systems, Custom AI Software, Cloud & Enterprise Security',
            bio: 'Profile awaiting verified leadership details in the Administrative Control Center.',
            configured: false,
          },
          {
            id: 'exec-delivery',
            name: 'Enterprise Delivery & Client Success',
            title: 'Head of AI Automation & Delivery',
            focus: 'Workflow Automation, ERP/CRM Integrations & Client Intelligence Portal Operations',
            bio: 'Profile awaiting verified leadership details in the Administrative Control Center.',
            configured: false,
          },
        ],
      })
      .onConflictDoNothing();
  }

  // 2. Services (12 complete services)
  const servicesCount = await db.select({ value: count() }).from(services);
  if ((servicesCount[0]?.value ?? 0) === 0) {
    await db.insert(services).values(INITIAL_SERVICES).onConflictDoNothing();
  }

  // 3. Products (clearly staged)
  const productsCount = await db.select({ value: count() }).from(products);
  if ((productsCount[0]?.value ?? 0) === 0) {
    await db.insert(products).values(INITIAL_PRODUCTS).onConflictDoNothing();
  }

  // 4. Configurable Pricing Packages
  const pricingCount = await db.select({ value: count() }).from(pricingPackages);
  if ((pricingCount[0]?.value ?? 0) === 0) {
    await db.insert(pricingPackages).values(INITIAL_PRICING_PACKAGES).onConflictDoNothing();
  }

  // 5. Case Studies (clearly labeled Demonstration Scenarios)
  const caseStudiesCount = await db.select({ value: count() }).from(caseStudies);
  if ((caseStudiesCount[0]?.value ?? 0) === 0) {
    await db.insert(caseStudies).values(INITIAL_CASE_STUDIES).onConflictDoNothing();
  }

  // 6. Insights / Blog Articles
  const articlesCount = await db.select({ value: count() }).from(blogArticles);
  if ((articlesCount[0]?.value ?? 0) === 0) {
    await db.insert(blogArticles).values(INITIAL_BLOG_ARTICLES).onConflictDoNothing();
  }
}

export function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      console.error('Database seed failed:', err);
      throw err;
    });
  }
  return seedPromise;
}
