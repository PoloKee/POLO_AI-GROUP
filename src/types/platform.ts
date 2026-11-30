export type PageRoute =
  | 'home'
  | 'about'
  | 'services'
  | 'service-detail'
  | 'industries'
  | 'industry-detail'
  | 'products'
  | 'innovation-center'
  | 'build-ai'
  | 'case-studies'
  | 'insights'
  | 'pricing'
  | 'contact'
  | 'consultation'
  | 'client-portal'
  | 'admin'
  | 'legal';

export interface CompanySettings {
  id: number;
  configKey: string;
  companyName: string;
  tagline: string;
  address: string;
  mainPhoneUnverified: string;
  mainPhone: string;
  mainPhoneConfirmed: boolean;
  secondaryPhone: string;
  businessEmail: string;
  salesEmail: string;
  supportEmail: string;
  companyDomain: string;
  businessHours: string;
  socialLinks: { linkedin: string; x: string; github: string; youtube: string };
  bookingConfig: {
    slotMinutes: number;
    requireAdminApproval: boolean;
    workingDays: string[];
    availableSlots: string[];
    unavailableDates: string[];
  };
  integrationsConfig: {
    smtpConfigured: boolean;
    stripeAuthorized: boolean;
    googleAnalyticsId: string;
    googleSearchConsoleVerified: boolean;
    trackingConsentEnabled: boolean;
    calendarSyncEnabled: boolean;
  };
  leadershipProfiles: Array<{
    id: string;
    name: string;
    title: string;
    focus: string;
    bio: string;
    configured: boolean;
  }>;
}

export interface ServiceItem {
  id: number;
  slug: string;
  numberLabel: string;
  title: string;
  shortDescription: string;
  overview: string;
  problemsAddressed: string[];
  features: string[];
  benefits: string[];
  implementationProcess: Array<{ phase: string; title: string; detail: string }>;
  technologies: string[];
  applications: string[];
  faqs: Array<{ q: string; a: string }>;
  published: boolean;
  sortOrder: number;
}

export interface ProductItem {
  id: number;
  slug: string;
  name: string;
  category: string;
  stage: string;
  shortDescription: string;
  description: string;
  imageUrl: string;
  features: string[];
  benefits: string[];
  targetCustomers: string[];
  technicalSpecs: Array<{ label: string; value: string }>;
  pricingModel: string;
  integrations: string[];
  documentation: string;
  faqs: Array<{ q: string; a: string }>;
  published: boolean;
  purchaseEnabled: boolean;
}

export interface PricingPackage {
  id: number;
  slug: string;
  name: string;
  targetAudience: string;
  description: string;
  priceLabel: string;
  billingInterval: string;
  includedServices: string[];
  optionalFeatures: string[];
  available: boolean;
  requiresConsultation: boolean;
  sortOrder: number;
}

export interface CaseStudyItem {
  id: number;
  slug: string;
  title: string;
  clientDesignation: string;
  isDemonstrationScenario: boolean;
  industry: string;
  challenge: string;
  proposedSolution: string;
  implementationApproach: string;
  technologies: string[];
  duration: string;
  outcomes: string[];
  relatedServices: string[];
}

export interface BlogArticleItem {
  id: number;
  slug: string;
  title: string;
  author: string;
  category: string;
  tags: string[];
  excerpt: string;
  body: string;
  featuredImage: string;
  seoTitle: string;
  seoDescription: string;
  status: string;
  publishedAt: string | null;
}

export interface IndustryItem {
  slug: string;
  name: string;
  regulated: boolean;
  summary: string;
  challenges: string[];
  opportunities: string[];
  recommendedSolutions: string[];
  workflows: string[];
  implementationConsiderations: string[];
  securityRequirements: string;
}

export interface SpecializedAgentItem {
  id: string;
  name: string;
  role: string;
  summary: string;
  capabilities: string[];
  samplePrompt: string;
  integrations: string[];
}

export interface SampleDocItem {
  id: string;
  title: string;
  category: string;
  label: string;
  content: string;
}

export interface BootstrapData {
  settings: CompanySettings | null;
  services: ServiceItem[];
  products: ProductItem[];
  pricingPackages: PricingPackage[];
  caseStudies: CaseStudyItem[];
  articles: BlogArticleItem[];
  industries: IndustryItem[];
  specializedAgents: SpecializedAgentItem[];
  sampleDocuments: SampleDocItem[];
  legalTemplates: Record<string, { title: string; updated: string; sections: Array<{ heading: string; body: string }> }>;
}
