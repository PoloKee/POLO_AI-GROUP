import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bot,
  Briefcase,
  CheckCircle2,
  Download,
  FileCheck2,
  FileText,
  Layers,
  Lock,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type {
  BlogArticleItem,
  CompanySettings,
  PageRoute,
  PricingPackage,
  ProductItem,
  ServiceItem,
} from '../types/platform';

interface AdminDashboardPageProps {
  onNavigate: (route: PageRoute, param?: string) => void;
  onPublicDataChanged: () => void;
}

type AdminTab = 'overview' | 'leads' | 'ai-tools' | 'operations' | 'cms' | 'team' | 'settings';

const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Consultation Scheduled',
  'Proposal Sent',
  'Negotiating',
  'Converted',
  'Closed Won',
  'Closed Lost',
];

function csvCell(value: unknown): string {
  const raw = String(value ?? '').replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  onNavigate,
  onPublicDataChanged,
}) => {
  const { firebaseUser, dbUser, isStaff, loading, authError, signInWithGoogle, authFetch } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [dataLoading, setDataLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const [overview, setOverview] = useState<{
    metrics: Record<string, number>;
    leads: any[];
    appointments: any[];
    projects: any[];
    tickets: any[];
    proposals: any[];
    users: any[];
    products: ProductItem[];
    pricingPackages: PricingPackage[];
    articles: BlogArticleItem[];
    services: ServiceItem[];
    assessments: any[];
    roiCalculations: any[];
    emailLogs: any[];
    auditLogs: any[];
    settings: CompanySettings | null;
    staffRoles: string[];
  } | null>(null);

  // CRM Filters & Selected Lead
  const [leadSearch, setLeadSearch] = useState('');
  const [leadStatusFilter, setLeadStatusFilter] = useState('All');
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);
  const [leadNoteInput, setLeadNoteInput] = useState('');

  // AI Proposal Assistant State
  const [proposalForm, setProposalForm] = useState({
    leadId: '',
    clientName: '',
    companyName: '',
    selectedServices: ['AI Strategy and Consulting', 'AI Automation Services'],
    scope: '',
    deliverables: 'Discovery architecture blueprint, configured automation pipeline, security governance checklist, and team handover documentation.',
    estimatedTimeline: '6-8 Weeks',
    pricingNotes: 'Configurable pending executive commercial approval',
  });

  // Internal Executive AI Assistant State
  const [execMode, setExecMode] = useState<'knowledge' | 'reporting'>('reporting');
  const [execPrompt, setExecPrompt] = useState(
    'Summarize current lead pipeline priorities, active projects, and recommended immediate follow-ups for leadership.',
  );
  const [execAnswer, setExecAnswer] = useState<string | null>(null);

  // Ticket Reply Drafts
  const [staffReplyDrafts, setStaffReplyDrafts] = useState<Record<number, string>>({});

  // CMS New Product Form
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'Enterprise AI Platform',
    stage: 'Prototype' as 'Concept' | 'Prototype' | 'Pilot Ready' | 'Commercial Release',
    shortDescription: '',
    description: '',
    pricingModel: 'Custom Enterprise Licensing (Configurable)',
  });

  // CMS Pricing Drafts
  const [pricingDrafts, setPricingDrafts] = useState<Record<number, { priceLabel: string; billingInterval: string; available: boolean }>>({});

  // CMS New Article Form
  const [newArticle, setNewArticle] = useState({
    title: '',
    author: 'Polo Energy Editorial Team',
    category: 'Enterprise AI Strategy',
    excerpt: '',
    body: '',
    status: 'Draft' as 'Draft' | 'In Review' | 'Scheduled' | 'Published' | 'Archived',
  });

  // Company Settings Form
  const [settingsForm, setSettingsForm] = useState<{
    mainPhone: string;
    mainPhoneConfirmed: boolean;
    secondaryPhone: string;
    businessEmail: string;
    salesEmail: string;
    supportEmail: string;
    companyDomain: string;
    businessHours: string;
    socialLinks: { linkedin: string; x: string; github: string; youtube: string };
    slotMinutes: number;
    requireAdminApproval: boolean;
    leadershipProfiles: CompanySettings['leadershipProfiles'];
  } | null>(null);

  const loadOverview = useCallback(async () => {
    if (!firebaseUser || !isStaff) return;
    setDataLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/admin/overview');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load administrative overview.');
      setOverview(data);

      if (data.pricingPackages) {
        const nextDrafts: Record<number, { priceLabel: string; billingInterval: string; available: boolean }> = {};
        for (const p of data.pricingPackages) {
          nextDrafts[p.id] = {
            priceLabel: p.priceLabel,
            billingInterval: p.billingInterval,
            available: Boolean(p.available),
          };
        }
        setPricingDrafts(nextDrafts);
      }

      if (data.settings) {
        const s: CompanySettings = data.settings;
        setSettingsForm({
          mainPhone: s.mainPhone || '',
          mainPhoneConfirmed: Boolean(s.mainPhoneConfirmed),
          secondaryPhone: s.secondaryPhone || '',
          businessEmail: s.businessEmail || '',
          salesEmail: s.salesEmail || '',
          supportEmail: s.supportEmail || '',
          companyDomain: s.companyDomain || '',
          businessHours: s.businessHours || '',
          socialLinks: s.socialLinks || { linkedin: '', x: '', github: '', youtube: '' },
          slotMinutes: s.bookingConfig?.slotMinutes ?? 45,
          requireAdminApproval: s.bookingConfig?.requireAdminApproval ?? false,
          leadershipProfiles: s.leadershipProfiles || [],
        });
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to fetch Administrative Command Center data.');
    } finally {
      setDataLoading(false);
    }
  }, [firebaseUser, isStaff, authFetch]);

  useEffect(() => {
    if (firebaseUser && isStaff) {
      loadOverview();
    }
  }, [firebaseUser, isStaff, loadOverview]);

  const filteredLeads = useMemo(() => {
    if (!overview?.leads) return [];
    const q = leadSearch.trim().toLowerCase();
    return overview.leads.filter((l) => {
      if (leadStatusFilter !== 'All' && l.status !== leadStatusFilter) return false;
      if (!q) return true;
      return (
        String(l.fullName || '').toLowerCase().includes(q) ||
        String(l.companyName || '').toLowerCase().includes(q) ||
        String(l.email || '').toLowerCase().includes(q) ||
        String(l.industry || '').toLowerCase().includes(q) ||
        String(l.serviceOfInterest || '').toLowerCase().includes(q)
      );
    });
  }, [overview?.leads, leadSearch, leadStatusFilter]);

  const selectedLead = useMemo(
    () => (overview?.leads || []).find((l) => l.id === selectedLeadId) || filteredLeads[0] || null,
    [overview?.leads, selectedLeadId, filteredLeads],
  );

  // Actions
  const exportLeadsCsv = () => {
    const headers = ['ID', 'Date', 'Source', 'Full Name', 'Company', 'Email', 'Phone', 'Industry', 'Service', 'Status', 'Priority'];
    const rows = filteredLeads.map((l) => [
      l.id,
      new Date(l.createdAt).toISOString(),
      l.source,
      l.fullName,
      l.companyName,
      l.email,
      l.phone,
      l.industry,
      l.serviceOfInterest,
      l.status,
      l.priority,
    ]);
    const csv = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `polo-energy-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const updateLead = async (id: number, payload: Record<string, any>) => {
    setBusyKey(`lead-${id}`);
    setError(null);
    setNotice(null);
    try {
      const res = await authFetch(`/api/admin/leads/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update lead.');
      setOverview((prev) =>
        prev ? { ...prev, leads: prev.leads.map((l) => (l.id === id ? data.lead : l)) } : prev,
      );
      if (payload.addNote) setLeadNoteInput('');
      setNotice('Lead record updated and audit-logged.');
    } catch (err: any) {
      setError(err?.message || 'Lead update failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const runAiQualifyLead = async (id: number) => {
    setBusyKey(`qualify-${id}`);
    setError(null);
    setNotice(null);
    try {
      const res = await authFetch(`/api/admin/leads/${id}/qualify`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI Lead Qualification failed.');
      setOverview((prev) =>
        prev ? { ...prev, leads: prev.leads.map((l) => (l.id === id ? data.lead : l)) } : prev,
      );
      setNotice('AI Lead Qualification completed. Human staff verification required before outreach.');
    } catch (err: any) {
      setError(err?.message || 'AI Lead Qualification failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleGenerateProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey('gen-proposal');
    setError(null);
    setNotice(null);
    try {
      const res = await authFetch('/api/admin/proposals/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: proposalForm.leadId ? Number(proposalForm.leadId) : null,
          clientName: proposalForm.clientName,
          companyName: proposalForm.companyName,
          selectedServices: proposalForm.selectedServices,
          scope: proposalForm.scope,
          deliverables: proposalForm.deliverables,
          estimatedTimeline: proposalForm.estimatedTimeline,
          pricingNotes: proposalForm.pricingNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Proposal generation failed.');
      setOverview((prev) => (prev ? { ...prev, proposals: [data.proposal, ...prev.proposals] } : prev));
      setNotice(`Proposal Draft #${data.proposal.id} generated with status "Pending Human Review".`);
    } catch (err: any) {
      setError(err?.message || 'Proposal generation failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const updateProposalStatus = async (id: number, status: string) => {
    setBusyKey(`prop-${id}`);
    setError(null);
    try {
      const res = await authFetch(`/api/admin/proposals/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update proposal status.');
      setOverview((prev) =>
        prev ? { ...prev, proposals: prev.proposals.map((p) => (p.id === id ? data.proposal : p)) } : prev,
      );
      setNotice(`Proposal #${id} marked "${status}".`);
    } catch (err: any) {
      setError(err?.message || 'Proposal update failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const runExecAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey('exec-ai');
    setError(null);
    try {
      const res = await authFetch('/api/admin/ai/executive-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: execMode, prompt: execPrompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Internal AI Assistant failed.');
      setExecAnswer(data.answer);
    } catch (err: any) {
      setError(err?.message || 'Internal AI Assistant failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const updateProject = async (id: number, payload: { status?: string; progressPercent?: number }) => {
    setBusyKey(`proj-${id}`);
    try {
      const res = await authFetch(`/api/admin/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update project.');
      setOverview((prev) =>
        prev ? { ...prev, projects: prev.projects.map((p) => (p.id === id ? data.project : p)) } : prev,
      );
      setNotice('Project updated.');
    } catch (err: any) {
      setError(err?.message || 'Project update failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const updateTicketStatus = async (id: number, status: string) => {
    setBusyKey(`ticket-${id}`);
    try {
      const res = await authFetch(`/api/admin/tickets/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update ticket.');
      setOverview((prev) =>
        prev ? { ...prev, tickets: prev.tickets.map((t) => (t.id === id ? data.ticket : t)) } : prev,
      );
    } catch (err: any) {
      setError(err?.message || 'Ticket update failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const replyToTicketAsStaff = async (id: number) => {
    const message = (staffReplyDrafts[id] || '').trim();
    if (!message) return;
    setBusyKey(`treply-${id}`);
    try {
      const res = await authFetch(`/api/client/tickets/${id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to send reply.');
      setOverview((prev) =>
        prev ? { ...prev, tickets: prev.tickets.map((t) => (t.id === id ? data.ticket : t)) } : prev,
      );
      setStaffReplyDrafts((prev) => ({ ...prev, [id]: '' }));
      setNotice(`Reply recorded on Ticket #${id}.`);
    } catch (err: any) {
      setError(err?.message || 'Reply failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const updateAppointmentStatus = async (id: number, status: 'Confirmed' | 'Cancelled') => {
    setBusyKey(`appt-${id}`);
    try {
      const res = await authFetch(`/api/client/appointments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update appointment.');
      setOverview((prev) =>
        prev ? { ...prev, appointments: prev.appointments.map((a) => (a.id === id ? data.appointment : a)) } : prev,
      );
    } catch (err: any) {
      setError(err?.message || 'Appointment update failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey('create-product');
    setError(null);
    try {
      const res = await authFetch('/api/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProduct),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to create product.');
      setOverview((prev) => (prev ? { ...prev, products: [...prev.products, data.product] } : prev));
      setNewProduct({
        name: '',
        category: 'Enterprise AI Platform',
        stage: 'Prototype',
        shortDescription: '',
        description: '',
        pricingModel: 'Custom Enterprise Licensing (Configurable)',
      });
      onPublicDataChanged();
      setNotice(`Product "${data.product.name}" published to catalog.`);
    } catch (err: any) {
      setError(err?.message || 'Product creation failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const updateProductStage = async (id: number, stage: string, published: boolean) => {
    setBusyKey(`prod-${id}`);
    try {
      const res = await authFetch(`/api/admin/products/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage, published }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update product.');
      setOverview((prev) =>
        prev ? { ...prev, products: prev.products.map((p) => (p.id === id ? data.product : p)) } : prev,
      );
      onPublicDataChanged();
      setNotice('Product stage updated.');
    } catch (err: any) {
      setError(err?.message || 'Product update failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const savePricingPackage = async (id: number) => {
    const draft = pricingDrafts[id];
    if (!draft) return;
    setBusyKey(`price-${id}`);
    try {
      const res = await authFetch(`/api/admin/pricing/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update pricing.');
      setOverview((prev) =>
        prev
          ? { ...prev, pricingPackages: prev.pricingPackages.map((p) => (p.id === id ? data.pricingPackage : p)) }
          : prev,
      );
      onPublicDataChanged();
      setNotice('Pricing package updated.');
    } catch (err: any) {
      setError(err?.message || 'Pricing update failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyKey('create-article');
    try {
      const res = await authFetch('/api/admin/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newArticle),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to save article.');
      setOverview((prev) => (prev ? { ...prev, articles: [data.article, ...prev.articles] } : prev));
      setNewArticle({
        title: '',
        author: 'Polo Energy Editorial Team',
        category: 'Enterprise AI Strategy',
        excerpt: '',
        body: '',
        status: 'Draft',
      });
      onPublicDataChanged();
      setNotice(`Article "${data.article.title}" saved.`);
    } catch (err: any) {
      setError(err?.message || 'Article save failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const updateArticleStatus = async (id: number, status: string) => {
    setBusyKey(`art-${id}`);
    try {
      const res = await authFetch(`/api/admin/articles/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update article status.');
      setOverview((prev) =>
        prev ? { ...prev, articles: prev.articles.map((a) => (a.id === id ? data.article : a)) } : prev,
      );
      onPublicDataChanged();
      setNotice('Article status updated.');
    } catch (err: any) {
      setError(err?.message || 'Article update failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const updateUserRole = async (id: number, role: string, status: string) => {
    setBusyKey(`role-${id}`);
    setError(null);
    try {
      const res = await authFetch(`/api/admin/users/${id}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update user role.');
      setOverview((prev) => (prev ? { ...prev, users: prev.users.map((u) => (u.id === id ? data.user : u)) } : prev));
      setNotice(`Updated account role to ${role}.`);
    } catch (err: any) {
      setError(err?.message || 'Role assignment failed.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm || !overview?.settings) return;
    setBusyKey('save-settings');
    setError(null);
    setNotice(null);
    try {
      const res = await authFetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mainPhone: settingsForm.mainPhone,
          mainPhoneConfirmed: settingsForm.mainPhoneConfirmed,
          secondaryPhone: settingsForm.secondaryPhone,
          businessEmail: settingsForm.businessEmail,
          salesEmail: settingsForm.salesEmail,
          supportEmail: settingsForm.supportEmail,
          companyDomain: settingsForm.companyDomain,
          businessHours: settingsForm.businessHours,
          socialLinks: settingsForm.socialLinks,
          bookingConfig: {
            ...(overview.settings.bookingConfig || {
              workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
              availableSlots: ['09:00', '10:00', '11:00', '13:30', '14:30', '16:00'],
              unavailableDates: [],
            }),
            slotMinutes: settingsForm.slotMinutes,
            requireAdminApproval: settingsForm.requireAdminApproval,
          },
          leadershipProfiles: settingsForm.leadershipProfiles,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to save company settings.');
      setOverview((prev) => (prev ? { ...prev, settings: data.settings } : prev));
      onPublicDataChanged();
      setNotice('Company settings saved and synchronized across the public website.');
    } catch (err: any) {
      setError(err?.message || 'Unable to save settings.');
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) {
    return (
      <section className="py-5" style={{ minHeight: '70vh' }}>
        <div className="container-xxl py-5 text-center">
          <div className="polo-eyebrow mb-2">Administrative Command Center</div>
          <h1 className="h3 text-white">Verifying staff authorization...</h1>
        </div>
      </section>
    );
  }

  if (!firebaseUser || !dbUser) {
    return (
      <section className="py-5" style={{ minHeight: '76vh' }}>
        <div className="container-xxl py-5">
          <div className="row justify-content-center">
            <div className="col-lg-6">
              <div className="polo-gold-frame p-4 p-md-5 text-center">
                <Lock size={30} className="mb-3" style={{ color: '#D6AD58' }} />
                <div className="polo-eyebrow mb-2">Protected Staff Route · RBAC Enforced</div>
                <h1 className="h3 text-white fw-bold mb-3">Administrative Command Center</h1>
                <p className="small mb-4" style={{ color: '#9ba8bd', lineHeight: 1.65 }}>
                  Sign in with an authorized Polo Energy AI Consulting Group staff account. The designated Super
                  Administrator identity is provisioned automatically upon Google Sign-In.
                </p>
                {authError && (
                  <div className="alert alert-danger py-2 px-3 small mb-3" role="alert">
                    {authError}
                  </div>
                )}
                <button type="button" onClick={signInWithGoogle} className="btn btn-polo-gold px-4 py-2">
                  Sign In with Google
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!isStaff) {
    return (
      <section className="py-5" style={{ minHeight: '76vh' }}>
        <div className="container-xxl py-5">
          <div className="row justify-content-center">
            <div className="col-lg-6">
              <div className="polo-panel p-4 p-md-5 text-center">
                <ShieldAlert size={32} className="mb-3" style={{ color: '#f59e0b' }} />
                <div className="polo-eyebrow mb-2">Role Restriction · {dbUser.role}</div>
                <h1 className="h3 text-white fw-bold mb-3">Staff Authorization Required</h1>
                <p className="small mb-4" style={{ color: '#9ba8bd' }}>
                  You are signed in as <strong className="text-white">{dbUser.email}</strong> with the Client role.
                  Only authorized Polo Energy staff roles can access the Administrative Command Center.
                </p>
                <div className="d-flex justify-content-center gap-2">
                  <button type="button" onClick={() => onNavigate('client-portal')} className="btn btn-polo-gold btn-sm">
                    Open Client Portal
                  </button>
                  <button type="button" onClick={() => onNavigate('home')} className="btn btn-polo-outline btn-sm">
                    Return to Homepage
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-5" style={{ minHeight: '85vh' }}>
      <div className="container-xxl">
        {/* Top Command Header */}
        <div className="polo-panel p-4 mb-4">
          <div className="row align-items-center g-3">
            <div className="col-lg-8">
              <div className="polo-eyebrow mb-1">
                Polo Energy Administrative Command Center · {dbUser.role}
              </div>
              <h1 className="h2 fw-bold text-white mb-1">Executive Operations & AI Governance</h1>
              <div className="small" style={{ color: '#9ba8bd' }}>
                Authenticated Staff: {dbUser.email} · 3455 Peachtree Road NE, Atlanta, GA 30326
              </div>
            </div>
            <div className="col-lg-4 d-flex flex-wrap justify-content-lg-end gap-2">
              <button
                type="button"
                disabled={dataLoading}
                onClick={loadOverview}
                className="btn btn-polo-outline btn-sm d-inline-flex align-items-center gap-1"
              >
                <RefreshCw size={14} /> Refresh Data
              </button>
              <button
                type="button"
                onClick={() => onNavigate('client-portal')}
                className="btn btn-polo-outline btn-sm"
              >
                Client Portal View
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="d-flex flex-wrap gap-2 mb-4 border-bottom border-secondary-subtle pb-3">
          {(
            [
              ['overview', 'Executive Overview', BarChart3],
              ['leads', `CRM & Leads (${overview?.leads?.length || 0})`, Users],
              ['ai-tools', 'AI Assistants & Proposals', Bot],
              ['operations', 'Projects · Tickets · Bookings', Briefcase],
              ['cms', 'Products · Pricing · Insights', Layers],
              ['team', 'Team & RBAC', ShieldCheck],
              ['settings', 'Settings & Audit Logs', Settings],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`btn btn-sm d-inline-flex align-items-center gap-2 ${
                activeTab === id ? 'btn-polo-gold' : 'btn-polo-outline'
              }`}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {error && (
          <div className="alert alert-danger py-2 px-3 small mb-4" role="alert">
            {error}
          </div>
        )}
        {notice && (
          <div className="alert alert-success py-2 px-3 small mb-4" role="status">
            {notice}
          </div>
        )}

        {!overview ? (
          <div className="polo-panel p-5 text-center small" style={{ color: '#9ba8bd' }}>
            Loading executive command center telemetry...
          </div>
        ) : (
          <>
            {/* TAB 1: EXECUTIVE OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="d-flex flex-column gap-4">
                <div className="row g-3">
                  {[
                    ['Total Leads', overview.metrics.totalLeads, `${overview.metrics.newInquiries} New inquiries`],
                    ['Consultations', overview.metrics.consultationBookings, 'Active scheduled bookings'],
                    ['Active Projects', overview.metrics.activeProjects, 'Client delivery tracks'],
                    ['Pending Proposals', overview.metrics.pendingProposals, 'Awaiting human sign-off'],
                    ['Open Support Tickets', overview.metrics.openSupportTickets, 'Client support queue'],
                    ['AI Assessments', overview.metrics.assessmentsCompleted, 'Readiness blueprints run'],
                    ['Product Inquiries', overview.metrics.productInquiries, 'Platform interest leads'],
                    ['Newsletter Subscribers', overview.metrics.newsletterCount, 'Executive insights list'],
                  ].map(([label, value, sub]) => (
                    <div className="col-sm-6 col-lg-3" key={label as string}>
                      <div className="polo-panel p-4 h-100">
                        <div className="small text-uppercase" style={{ color: '#9ba8bd', letterSpacing: '0.07em' }}>
                          {label}
                        </div>
                        <div className="display-6 fw-bold text-white my-2 tabular-nums">{value}</div>
                        <div className="small" style={{ color: '#8f9eb3' }}>{sub}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="row g-4">
                  {/* Platform Readiness & Governance Checklist */}
                  <div className="col-lg-6">
                    <div className="polo-gold-frame p-4 h-100">
                      <div className="polo-eyebrow mb-2">Launch Governance · Honest Readiness Status</div>
                      <h2 className="h5 text-white fw-bold mb-3">Platform Readiness Checklist</h2>
                      <div className="d-flex flex-column gap-2 small">
                        {[
                          {
                            done: true,
                            label: 'PostgreSQL Persistence, CRM, Booking, Client Portal & Audit Logs',
                            note: 'Live and operational across all 18 relational tables.',
                          },
                          {
                            done: true,
                            label: 'Google Sign-In Authentication & 8-Role Staff RBAC',
                            note: 'Server-verified tokens with per-client workspace isolation.',
                          },
                          {
                            done: true,
                            label: 'Server-Side AI Concierge, Innovation Center & Staff Assistants',
                            note: 'Human review gates enforced for proposals and qualifications.',
                          },
                          {
                            done: Boolean(overview.settings?.mainPhoneConfirmed && overview.settings?.mainPhone),
                            label: 'Official Business Telephone & Click-to-Call',
                            note: overview.settings?.mainPhoneConfirmed
                              ? `Confirmed: ${overview.settings.mainPhone}`
                              : 'Pending owner verification in Settings tab before public activation.',
                          },
                          {
                            done: Boolean(overview.settings?.businessEmail),
                            label: 'Official Business Email, Domain & Outbound SMTP Relay',
                            note: overview.settings?.businessEmail
                              ? `Configured: ${overview.settings.businessEmail} (outbound SMTP credentials set in server env)`
                              : 'Configure official emails in Settings and SMTP credentials in environment variables.',
                          },
                          {
                            done: false,
                            label: 'Payment Processing (Stripe) & Counsel Legal Review',
                            note: 'Intentionally inactive until owner commercial authorization and legal counsel review of draft templates.',
                          },
                        ].map((item) => (
                          <div key={item.label} className="polo-recessed p-3 d-flex gap-3 align-items-start">
                            <CheckCircle2
                              size={18}
                              className="flex-shrink-0 mt-1"
                              style={{ color: item.done ? '#4ade80' : '#D6AD58' }}
                            />
                            <div>
                              <div className="fw-semibold text-white">{item.label}</div>
                              <div style={{ color: '#9ba8bd' }}>{item.note}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Recent Assessments & ROI Runs */}
                  <div className="col-lg-6">
                    <div className="polo-panel p-4 h-100">
                      <h2 className="h5 text-white fw-bold mb-3">Recent AI Readiness Assessments</h2>
                      {overview.assessments.length === 0 ? (
                        <div className="polo-recessed p-3 small mb-4" style={{ color: '#9ba8bd' }}>
                          No AI Business Transformation Blueprint assessments recorded yet.
                        </div>
                      ) : (
                        <div className="d-flex flex-column gap-2 mb-4">
                          {overview.assessments.slice(0, 4).map((a) => (
                            <div key={a.id} className="polo-recessed p-3 d-flex justify-content-between align-items-center">
                              <div>
                                <div className="small fw-semibold text-white">
                                  {a.companyName} · {a.industry}
                                </div>
                                <div className="small" style={{ color: '#9ba8bd' }}>
                                  {a.contactName} ({a.contactEmail})
                                </div>
                              </div>
                              <div className="text-end">
                                <div className="fw-bold tabular-nums" style={{ color: '#D6AD58' }}>
                                  {a.readinessScore}/100
                                </div>
                                <div className="small" style={{ color: '#8f9eb3' }}>Readiness</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <h3 className="h6 text-white fw-semibold mb-2">Recent AI ROI Calculator Runs</h3>
                      {overview.roiCalculations.length === 0 ? (
                        <div className="polo-recessed p-3 small" style={{ color: '#9ba8bd' }}>
                          No ROI calculations saved yet.
                        </div>
                      ) : (
                        <div className="d-flex flex-column gap-2">
                          {overview.roiCalculations.slice(0, 3).map((r) => (
                            <div key={r.id} className="polo-recessed p-3 d-flex justify-content-between small">
                              <span className="text-white">
                                {r.companyName || 'Anonymous Visitor'} · {r.hoursPerWeek} hrs/wk
                              </span>
                              <span className="tabular-nums" style={{ color: '#8BC8FF' }}>
                                ~{r.estimatedMonthlyHoursSaved} hrs/mo · ${Number(r.estimatedAnnualOpportunity).toLocaleString()}/yr est.
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: CRM & LEADS */}
            {activeTab === 'leads' && (
              <div className="row g-4">
                <div className="col-lg-7">
                  <div className="polo-panel p-4">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                      <h2 className="h5 text-white fw-bold mb-0">Lead Pipeline CRM</h2>
                      <button
                        type="button"
                        onClick={exportLeadsCsv}
                        className="btn btn-polo-outline btn-sm d-inline-flex align-items-center gap-1"
                      >
                        <Download size={14} /> Export CSV
                      </button>
                    </div>

                    <div className="row g-2 mb-3">
                      <div className="col-md-7">
                        <input
                          type="search"
                          className="form-control form-control-sm"
                          placeholder="Search by name, company, email, industry..."
                          value={leadSearch}
                          onChange={(e) => setLeadSearch(e.target.value)}
                        />
                      </div>
                      <div className="col-md-5">
                        <select
                          className="form-select form-select-sm"
                          value={leadStatusFilter}
                          onChange={(e) => setLeadStatusFilter(e.target.value)}
                        >
                          <option value="All">All Statuses</option>
                          {LEAD_STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {filteredLeads.length === 0 ? (
                      <div className="polo-recessed p-4 text-center small" style={{ color: '#9ba8bd' }}>
                        No leads match your current filter.
                      </div>
                    ) : (
                      <div className="table-responsive">
                        <table className="table table-dark table-hover align-middle small mb-0">
                          <thead>
                            <tr style={{ color: '#9ba8bd' }}>
                              <th>Contact</th>
                              <th>Source</th>
                              <th>Status</th>
                              <th className="tabular-nums">Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredLeads.map((l) => (
                              <tr
                                key={l.id}
                                onClick={() => setSelectedLeadId(l.id)}
                                style={{
                                  cursor: 'pointer',
                                  backgroundColor: selectedLead?.id === l.id ? 'rgba(214,173,88,0.12)' : undefined,
                                }}
                              >
                                <td>
                                  <div className="fw-semibold text-white">{l.fullName}</div>
                                  <div style={{ color: '#9ba8bd' }}>
                                    {l.companyName || l.email}
                                  </div>
                                </td>
                                <td style={{ color: '#c4cfdf' }}>{l.source}</td>
                                <td style={{ color: '#D6AD58' }}>{l.status}</td>
                                <td className="tabular-nums" style={{ color: '#8f9eb3' }}>
                                  {new Date(l.createdAt).toLocaleDateString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                {/* Selected Lead Inspector */}
                <div className="col-lg-5">
                  {selectedLead ? (
                    <div className="polo-panel p-4">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                        <div>
                          <div className="polo-eyebrow mb-1">
                            Lead #{selectedLead.id} · {selectedLead.source}
                          </div>
                          <h3 className="h5 text-white fw-bold mb-0">{selectedLead.fullName}</h3>
                          <div className="small" style={{ color: '#9ba8bd' }}>
                            {selectedLead.companyName || 'Individual Inquiry'} · {selectedLead.email}
                            {selectedLead.phone ? ` · ${selectedLead.phone}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busyKey === `qualify-${selectedLead.id}`}
                          onClick={() => runAiQualifyLead(selectedLead.id)}
                          className="btn btn-polo-blue btn-sm d-inline-flex align-items-center gap-1 text-nowrap"
                        >
                          <Sparkles size={14} />
                          {busyKey === `qualify-${selectedLead.id}` ? 'Qualifying...' : 'AI Qualify'}
                        </button>
                      </div>

                      <div className="row g-2 mb-3">
                        <div className="col-6">
                          <label className="form-label small text-white mb-1">Status</label>
                          <select
                            className="form-select form-select-sm"
                            value={selectedLead.status}
                            onChange={(e) => updateLead(selectedLead.id, { status: e.target.value })}
                          >
                            {LEAD_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                        <div className="col-6">
                          <label className="form-label small text-white mb-1">Priority</label>
                          <select
                            className="form-select form-select-sm"
                            value={selectedLead.priority || 'Medium'}
                            onChange={(e) => updateLead(selectedLead.id, { priority: e.target.value })}
                          >
                            {['Low', 'Medium', 'High', 'Urgent'].map((p) => (
                              <option key={p} value={p}>{p}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="polo-recessed p-3 mb-3 small">
                        <div className="text-white fw-semibold mb-1">Inquiry Brief</div>
                        <div style={{ color: '#c4cfdf' }}>
                          {selectedLead.description || 'No description provided.'}
                        </div>
                        <div className="mt-2" style={{ color: '#9ba8bd' }}>
                          Industry: {selectedLead.industry || 'Not specified'} · Service:{' '}
                          {selectedLead.serviceOfInterest || 'General'} · Budget: {selectedLead.budgetRange || 'TBD'}
                        </div>
                      </div>

                      {selectedLead.aiQualification && (
                        <div className="polo-gold-frame p-3 mb-3 small">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="fw-semibold" style={{ color: '#D6AD58' }}>
                              AI Qualification Assist (Human Review Required)
                            </span>
                            <span className="fw-bold text-white tabular-nums">
                              {selectedLead.aiQualification.urgencyScore}/100 · {selectedLead.aiQualification.fitLevel} Fit
                            </span>
                          </div>
                          <div className="mb-2" style={{ color: '#e4ebf5' }}>
                            {selectedLead.aiQualification.summary}
                          </div>
                          <div style={{ color: '#9ba8bd' }}>
                            Next Step: {selectedLead.aiQualification.suggestedNextStep}
                          </div>
                        </div>
                      )}

                      {/* Notes */}
                      <div className="mb-3">
                        <div className="small fw-semibold text-white mb-2">Internal Staff Notes</div>
                        <div className="d-flex flex-column gap-2 mb-2" style={{ maxHeight: '160px', overflowY: 'auto' }}>
                          {(selectedLead.notes || []).length === 0 ? (
                            <div className="small" style={{ color: '#8f9eb3' }}>No staff notes yet.</div>
                          ) : (
                            selectedLead.notes.map((n: any) => (
                              <div key={n.id} className="polo-recessed p-2 small">
                                <div className="d-flex justify-content-between" style={{ color: '#9ba8bd' }}>
                                  <span>{n.author}</span>
                                  <span className="tabular-nums">{new Date(n.createdAt).toLocaleDateString()}</span>
                                </div>
                                <div className="text-white mt-1">{n.text}</div>
                              </div>
                            ))
                          )}
                        </div>
                        <div className="d-flex gap-2">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Add internal CRM note..."
                            value={leadNoteInput}
                            onChange={(e) => setLeadNoteInput(e.target.value)}
                          />
                          <button
                            type="button"
                            disabled={!leadNoteInput.trim() || busyKey === `lead-${selectedLead.id}`}
                            onClick={() => updateLead(selectedLead.id, { addNote: leadNoteInput.trim() })}
                            className="btn btn-polo-gold btn-sm"
                          >
                            Save
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setProposalForm((prev) => ({
                            ...prev,
                            leadId: String(selectedLead.id),
                            clientName: selectedLead.fullName,
                            companyName: selectedLead.companyName || selectedLead.fullName,
                            scope: selectedLead.description || prev.scope,
                          }));
                          setActiveTab('ai-tools');
                        }}
                        className="btn btn-polo-outline btn-sm w-100"
                      >
                        Draft Proposal for This Lead
                      </button>
                    </div>
                  ) : (
                    <div className="polo-panel p-4 text-center small" style={{ color: '#9ba8bd' }}>
                      Select a lead to view details, add notes, or run AI Lead Qualification.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: AI ASSISTANTS & PROPOSALS */}
            {activeTab === 'ai-tools' && (
              <div className="row g-4">
                {/* AI Proposal Assistant */}
                <div className="col-lg-6">
                  <form onSubmit={handleGenerateProposal} className="polo-panel p-4 mb-4">
                    <div className="polo-eyebrow mb-1">Human Review Enforced · Draft Only</div>
                    <h2 className="h5 text-white fw-bold mb-2">AI Proposal Assistant</h2>
                    <p className="small mb-3" style={{ color: '#9ba8bd' }}>
                      Generates structured enterprise consulting proposal drafts saved as "Pending Human Review".
                      AI never sends proposals or makes binding commercial commitments autonomously.
                    </p>
                    <div className="row g-2 mb-3">
                      <div className="col-md-6">
                        <label className="form-label small text-white">Client Name</label>
                        <input
                          type="text"
                          required
                          className="form-control form-control-sm"
                          value={proposalForm.clientName}
                          onChange={(e) => setProposalForm({ ...proposalForm, clientName: e.target.value })}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small text-white">Company Name</label>
                        <input
                          type="text"
                          required
                          className="form-control form-control-sm"
                          value={proposalForm.companyName}
                          onChange={(e) => setProposalForm({ ...proposalForm, companyName: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="mb-3">
                      <label className="form-label small text-white">Scope & Business Objectives</label>
                      <textarea
                        required
                        minLength={10}
                        rows={3}
                        className="form-control form-control-sm"
                        placeholder="Describe client operational bottlenecks, systems to integrate, and governance needs..."
                        value={proposalForm.scope}
                        onChange={(e) => setProposalForm({ ...proposalForm, scope: e.target.value })}
                      />
                    </div>

                    <div className="row g-2 mb-3">
                      <div className="col-md-6">
                        <label className="form-label small text-white">Estimated Timeline</label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={proposalForm.estimatedTimeline}
                          onChange={(e) => setProposalForm({ ...proposalForm, estimatedTimeline: e.target.value })}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label small text-white">Commercial / Pricing Note</label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={proposalForm.pricingNotes}
                          onChange={(e) => setProposalForm({ ...proposalForm, pricingNotes: e.target.value })}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={busyKey === 'gen-proposal'}
                      className="btn btn-polo-gold btn-sm w-100 d-flex align-items-center justify-content-center gap-2"
                    >
                      <FileCheck2 size={15} />
                      <span>{busyKey === 'gen-proposal' ? 'Generating Draft...' : 'Generate Proposal Draft'}</span>
                    </button>
                  </form>

                  {/* Stored Proposals Queue */}
                  <div className="polo-panel p-4">
                    <h3 className="h6 text-white fw-bold mb-3">Proposal Review Queue ({overview.proposals.length})</h3>
                    {overview.proposals.length === 0 ? (
                      <div className="small" style={{ color: '#9ba8bd' }}>No proposal drafts generated yet.</div>
                    ) : (
                      <div className="d-flex flex-column gap-3">
                        {overview.proposals.map((p) => (
                          <div key={p.id} className="polo-recessed p-3">
                            <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                              <div className="fw-semibold text-white small">
                                #{p.id} · {p.companyName} ({p.clientName})
                              </div>
                              <select
                                className="form-select form-select-sm w-auto"
                                value={p.status}
                                onChange={(e) => updateProposalStatus(p.id, e.target.value)}
                              >
                                {['Draft', 'Pending Human Review', 'Approved', 'Sent', 'Accepted'].map((st) => (
                                  <option key={st} value={st}>{st}</option>
                                ))}
                              </select>
                            </div>
                            <pre
                              className="small mb-0 p-2 rounded"
                              style={{
                                backgroundColor: '#071426',
                                color: '#d8dfea',
                                whiteSpace: 'pre-wrap',
                                maxHeight: '220px',
                                overflowY: 'auto',
                                fontFamily: 'inherit',
                              }}
                            >
                              {p.draftContent}
                            </pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Internal AI Knowledge & Reporting Assistant */}
                <div className="col-lg-6">
                  <div className="polo-panel p-4 h-100">
                    <div className="polo-eyebrow mb-1">Internal Staff AI · Read-Only Operational Context</div>
                    <h2 className="h5 text-white fw-bold mb-2">Executive Knowledge & Reporting Assistant</h2>
                    <p className="small mb-3" style={{ color: '#9ba8bd' }}>
                      Query internal service playbooks or synthesize real-time pipeline and operations briefs using
                      current platform records.
                    </p>

                    <div className="d-flex gap-2 mb-3">
                      <button
                        type="button"
                        onClick={() => setExecMode('reporting')}
                        className={`btn btn-sm ${execMode === 'reporting' ? 'btn-polo-blue' : 'btn-polo-outline'}`}
                      >
                        Executive Reporting Mode
                      </button>
                      <button
                        type="button"
                        onClick={() => setExecMode('knowledge')}
                        className={`btn btn-sm ${execMode === 'knowledge' ? 'btn-polo-blue' : 'btn-polo-outline'}`}
                      >
                        Internal Knowledge Mode
                      </button>
                    </div>

                    <form onSubmit={runExecAssistant} className="mb-3">
                      <textarea
                        rows={4}
                        required
                        className="form-control form-control-sm mb-2"
                        value={execPrompt}
                        onChange={(e) => setExecPrompt(e.target.value)}
                      />
                      <button
                        type="submit"
                        disabled={busyKey === 'exec-ai'}
                        className="btn btn-polo-gold btn-sm d-inline-flex align-items-center gap-2"
                      >
                        <Sparkles size={15} />
                        <span>{busyKey === 'exec-ai' ? 'Analyzing...' : 'Run Executive Assistant'}</span>
                      </button>
                    </form>

                    {execAnswer && (
                      <div className="polo-recessed p-3">
                        <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
                          Assistant Response ({execMode})
                        </div>
                        <div className="small" style={{ color: '#e4ebf5', whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
                          {execAnswer}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: OPERATIONS (PROJECTS, TICKETS, APPOINTMENTS) */}
            {activeTab === 'operations' && (
              <div className="d-flex flex-column gap-4">
                {/* Projects */}
                <div className="polo-panel p-4">
                  <h2 className="h5 text-white fw-bold mb-3">Client Projects ({overview.projects.length})</h2>
                  {overview.projects.length === 0 ? (
                    <div className="small" style={{ color: '#9ba8bd' }}>No projects recorded yet.</div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {overview.projects.map((p) => (
                        <div key={p.id} className="polo-recessed p-3">
                          <div className="row align-items-center g-3">
                            <div className="col-md-5">
                              <div className="fw-semibold text-white">{p.title}</div>
                              <div className="small" style={{ color: '#9ba8bd' }}>
                                {p.clientEmail} · {p.category}
                              </div>
                            </div>
                            <div className="col-md-3">
                              <select
                                className="form-select form-select-sm"
                                value={p.status}
                                onChange={(e) => updateProject(p.id, { status: e.target.value })}
                              >
                                {['Discovery', 'Architecture', 'In Development', 'User Acceptance', 'Deployed', 'Completed'].map(
                                  (st) => (
                                    <option key={st} value={st}>{st}</option>
                                  ),
                                )}
                              </select>
                            </div>
                            <div className="col-md-4 d-flex align-items-center gap-2">
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                className="form-range"
                                value={p.progressPercent}
                                onChange={(e) => updateProject(p.id, { progressPercent: Number(e.target.value) })}
                              />
                              <span className="small fw-semibold tabular-nums text-white">{p.progressPercent}%</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Appointments & Support Tickets */}
                <div className="row g-4">
                  <div className="col-lg-6">
                    <div className="polo-panel p-4 h-100">
                      <h2 className="h5 text-white fw-bold mb-3">
                        Consultation Bookings ({overview.appointments.length})
                      </h2>
                      {overview.appointments.length === 0 ? (
                        <div className="small" style={{ color: '#9ba8bd' }}>No consultations booked yet.</div>
                      ) : (
                        <div className="d-flex flex-column gap-2">
                          {overview.appointments.map((a) => (
                            <div key={a.id} className="polo-recessed p-3 d-flex justify-content-between align-items-center gap-2">
                              <div>
                                <div className="small fw-semibold text-white">
                                  {a.clientName} · {a.appointmentType}
                                </div>
                                <div className="small tabular-nums" style={{ color: '#D6AD58' }}>
                                  {a.appointmentDate} at {a.timeSlot} · {a.status}
                                </div>
                              </div>
                              <div className="d-flex gap-1">
                                {a.status !== 'Confirmed' && (
                                  <button
                                    type="button"
                                    onClick={() => updateAppointmentStatus(a.id, 'Confirmed')}
                                    className="btn btn-polo-outline btn-sm"
                                  >
                                    Confirm
                                  </button>
                                )}
                                {a.status !== 'Cancelled' && (
                                  <button
                                    type="button"
                                    onClick={() => updateAppointmentStatus(a.id, 'Cancelled')}
                                    className="btn btn-outline-danger btn-sm"
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="col-lg-6">
                    <div className="polo-panel p-4 h-100">
                      <h2 className="h5 text-white fw-bold mb-3">
                        Support Tickets ({overview.tickets.length})
                      </h2>
                      {overview.tickets.length === 0 ? (
                        <div className="small" style={{ color: '#9ba8bd' }}>No support tickets open.</div>
                      ) : (
                        <div className="d-flex flex-column gap-3">
                          {overview.tickets.map((t) => (
                            <div key={t.id} className="polo-recessed p-3">
                              <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                                <div className="small fw-semibold text-white">
                                  #{t.id} · {t.subject} ({t.priority})
                                </div>
                                <select
                                  className="form-select form-select-sm w-auto"
                                  value={t.status}
                                  onChange={(e) => updateTicketStatus(t.id, e.target.value)}
                                >
                                  {['Open', 'In Progress', 'Awaiting Client', 'Resolved', 'Closed'].map((st) => (
                                    <option key={st} value={st}>{st}</option>
                                  ))}
                                </select>
                              </div>
                              <div className="small mb-2" style={{ color: '#9ba8bd' }}>
                                Client: {t.clientEmail} · {t.description}
                              </div>
                              <div className="d-flex gap-2">
                                <input
                                  type="text"
                                  className="form-control form-control-sm"
                                  placeholder="Post staff support reply..."
                                  value={staffReplyDrafts[t.id] || ''}
                                  onChange={(e) =>
                                    setStaffReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                                  }
                                />
                                <button
                                  type="button"
                                  onClick={() => replyToTicketAsStaff(t.id)}
                                  className="btn btn-polo-gold btn-sm"
                                >
                                  Send
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: CMS (PRODUCTS, PRICING, INSIGHTS) */}
            {activeTab === 'cms' && (
              <div className="d-flex flex-column gap-4">
                {/* Pricing Packages */}
                <div className="polo-panel p-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-center mb-3">
                    <div>
                      <h2 className="h5 text-white fw-bold mb-1">Configurable Pricing Packages</h2>
                      <div className="small" style={{ color: '#9ba8bd' }}>
                        All packages remain configurable pending owner commercial approval. Online payment collection
                        (Stripe) stays disabled until explicitly authorized.
                      </div>
                    </div>
                  </div>
                  <div className="row g-3">
                    {overview.pricingPackages.map((pkg) => {
                      const d = pricingDrafts[pkg.id] || {
                        priceLabel: pkg.priceLabel,
                        billingInterval: pkg.billingInterval,
                        available: pkg.available,
                      };
                      return (
                        <div className="col-md-6 col-lg-4" key={pkg.id}>
                          <div className="polo-recessed p-3 h-100 d-flex flex-column gap-2">
                            <div className="fw-semibold text-white">{pkg.name}</div>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={d.priceLabel}
                              onChange={(e) =>
                                setPricingDrafts((prev) => ({
                                  ...prev,
                                  [pkg.id]: { ...d, priceLabel: e.target.value },
                                }))
                              }
                            />
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={d.billingInterval}
                              onChange={(e) =>
                                setPricingDrafts((prev) => ({
                                  ...prev,
                                  [pkg.id]: { ...d, billingInterval: e.target.value },
                                }))
                              }
                            />
                            <div className="form-check">
                              <input
                                id={`pkg-avail-${pkg.id}`}
                                type="checkbox"
                                className="form-check-input"
                                checked={d.available}
                                onChange={(e) =>
                                  setPricingDrafts((prev) => ({
                                    ...prev,
                                    [pkg.id]: { ...d, available: e.target.checked },
                                  }))
                                }
                              />
                              <label htmlFor={`pkg-avail-${pkg.id}`} className="form-check-label small" style={{ color: '#c4cfdf' }}>
                                Visible on Public Pricing Page
                              </label>
                            </div>
                            <button
                              type="button"
                              disabled={busyKey === `price-${pkg.id}`}
                              onClick={() => savePricingPackage(pkg.id)}
                              className="btn btn-polo-outline btn-sm mt-auto"
                            >
                              Save Package
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Products Catalog Manager */}
                <div className="row g-4">
                  <div className="col-lg-5">
                    <form onSubmit={handleCreateProduct} className="polo-panel p-4 h-100">
                      <h2 className="h5 text-white fw-bold mb-3">Add AI Product / Platform</h2>
                      <div className="mb-2">
                        <label className="form-label small text-white">Product Name</label>
                        <input
                          type="text"
                          required
                          className="form-control form-control-sm"
                          value={newProduct.name}
                          onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                        />
                      </div>
                      <div className="row g-2 mb-2">
                        <div className="col-6">
                          <label className="form-label small text-white">Category</label>
                          <input
                            type="text"
                            required
                            className="form-control form-control-sm"
                            value={newProduct.category}
                            onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                          />
                        </div>
                        <div className="col-6">
                          <label className="form-label small text-white">Release Stage</label>
                          <select
                            className="form-select form-select-sm"
                            value={newProduct.stage}
                            onChange={(e) => setNewProduct({ ...newProduct, stage: e.target.value as any })}
                          >
                            <option value="Concept">Concept</option>
                            <option value="Prototype">Prototype</option>
                            <option value="Pilot Ready">Pilot Ready</option>
                            <option value="Commercial Release">Commercial Release</option>
                          </select>
                        </div>
                      </div>
                      <div className="mb-2">
                        <label className="form-label small text-white">Short Summary</label>
                        <input
                          type="text"
                          required
                          className="form-control form-control-sm"
                          value={newProduct.shortDescription}
                          onChange={(e) => setNewProduct({ ...newProduct, shortDescription: e.target.value })}
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label small text-white">Technical Overview</label>
                        <textarea
                          required
                          rows={3}
                          className="form-control form-control-sm"
                          value={newProduct.description}
                          onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                        />
                      </div>
                      <button type="submit" disabled={busyKey === 'create-product'} className="btn btn-polo-gold btn-sm w-100">
                        Add Product to Catalog
                      </button>
                    </form>
                  </div>

                  <div className="col-lg-7">
                    <div className="polo-panel p-4 h-100">
                      <h2 className="h5 text-white fw-bold mb-3">Published & Staged Products</h2>
                      <div className="d-flex flex-column gap-2">
                        {overview.products.map((prod) => (
                          <div key={prod.id} className="polo-recessed p-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                            <div>
                              <div className="fw-semibold text-white small">{prod.name}</div>
                              <div className="small" style={{ color: '#9ba8bd' }}>{prod.category}</div>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              <select
                                className="form-select form-select-sm"
                                value={prod.stage}
                                onChange={(e) => updateProductStage(prod.id, e.target.value, prod.published)}
                              >
                                {['Concept', 'Prototype', 'Pilot Ready', 'Commercial Release'].map((st) => (
                                  <option key={st} value={st}>{st}</option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => updateProductStage(prod.id, prod.stage, !prod.published)}
                                className="btn btn-polo-outline btn-sm text-nowrap"
                              >
                                {prod.published ? 'Published' : 'Hidden'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Insights / Blog CMS */}
                <div className="row g-4">
                  <div className="col-lg-5">
                    <form onSubmit={handleCreateArticle} className="polo-panel p-4 h-100">
                      <h2 className="h5 text-white fw-bold mb-3">Publish Insight / Article</h2>
                      <div className="mb-2">
                        <label className="form-label small text-white">Article Title</label>
                        <input
                          type="text"
                          required
                          minLength={4}
                          className="form-control form-control-sm"
                          value={newArticle.title}
                          onChange={(e) => setNewArticle({ ...newArticle, title: e.target.value })}
                        />
                      </div>
                      <div className="row g-2 mb-2">
                        <div className="col-6">
                          <label className="form-label small text-white">Category</label>
                          <input
                            type="text"
                            required
                            className="form-control form-control-sm"
                            value={newArticle.category}
                            onChange={(e) => setNewArticle({ ...newArticle, category: e.target.value })}
                          />
                        </div>
                        <div className="col-6">
                          <label className="form-label small text-white">Status</label>
                          <select
                            className="form-select form-select-sm"
                            value={newArticle.status}
                            onChange={(e) => setNewArticle({ ...newArticle, status: e.target.value as any })}
                          >
                            {['Draft', 'In Review', 'Scheduled', 'Published', 'Archived'].map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="mb-2">
                        <label className="form-label small text-white">Executive Excerpt</label>
                        <input
                          type="text"
                          required
                          minLength={10}
                          className="form-control form-control-sm"
                          value={newArticle.excerpt}
                          onChange={(e) => setNewArticle({ ...newArticle, excerpt: e.target.value })}
                        />
                      </div>
                      <div className="mb-3">
                        <label className="form-label small text-white">Article Body</label>
                        <textarea
                          required
                          minLength={30}
                          rows={4}
                          className="form-control form-control-sm"
                          value={newArticle.body}
                          onChange={(e) => setNewArticle({ ...newArticle, body: e.target.value })}
                        />
                      </div>
                      <button type="submit" disabled={busyKey === 'create-article'} className="btn btn-polo-gold btn-sm w-100">
                        Save Article
                      </button>
                    </form>
                  </div>

                  <div className="col-lg-7">
                    <div className="polo-panel p-4 h-100">
                      <h2 className="h5 text-white fw-bold mb-3">Insights Editorial Queue</h2>
                      <div className="d-flex flex-column gap-2">
                        {overview.articles.map((art) => (
                          <div key={art.id} className="polo-recessed p-3 d-flex justify-content-between align-items-center gap-2">
                            <div>
                              <div className="fw-semibold text-white small">{art.title}</div>
                              <div className="small" style={{ color: '#9ba8bd' }}>
                                {art.category} · {art.author}
                              </div>
                            </div>
                            <select
                              className="form-select form-select-sm w-auto"
                              value={art.status}
                              onChange={(e) => updateArticleStatus(art.id, e.target.value)}
                            >
                              {['Draft', 'In Review', 'Scheduled', 'Published', 'Archived'].map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: TEAM & RBAC */}
            {activeTab === 'team' && (
              <div className="polo-panel p-4">
                <div className="mb-3">
                  <h2 className="h5 text-white fw-bold mb-1">Users & Role-Based Access Control (RBAC)</h2>
                  <p className="small mb-0" style={{ color: '#9ba8bd' }}>
                    8 Staff Roles supported (Super Administrator, Administrator, Executive, Consultant, Sales Manager,
                    Support Specialist, Project Manager, Content Manager) plus Client role. Only Super Administrators
                    and Administrators may change role assignments.
                  </p>
                </div>

                <div className="table-responsive">
                  <table className="table table-dark table-hover align-middle small mb-0">
                    <thead>
                      <tr style={{ color: '#9ba8bd' }}>
                        <th>User</th>
                        <th>Email</th>
                        <th>Company</th>
                        <th>Role</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.users.map((u) => (
                        <tr key={u.id}>
                          <td className="text-white fw-semibold">{u.fullName || 'Unset'}</td>
                          <td style={{ color: '#c4cfdf' }}>{u.email}</td>
                          <td style={{ color: '#9ba8bd' }}>{u.companyName || '—'}</td>
                          <td>
                            <select
                              className="form-select form-select-sm"
                              value={u.role}
                              disabled={
                                (dbUser.role !== 'Super Administrator' && dbUser.role !== 'Administrator') ||
                                busyKey === `role-${u.id}`
                              }
                              onChange={(e) => updateUserRole(u.id, e.target.value, u.status)}
                            >
                              {[...(overview.staffRoles || []), 'Client'].map((r) => (
                                <option key={r} value={r}>{r}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm"
                              value={u.status}
                              disabled={
                                (dbUser.role !== 'Super Administrator' && dbUser.role !== 'Administrator') ||
                                busyKey === `role-${u.id}`
                              }
                              onChange={(e) => updateUserRole(u.id, u.role, e.target.value)}
                            >
                              <option value="active">active</option>
                              <option value="pending">pending</option>
                              <option value="suspended">suspended</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 7: SETTINGS, PHONE VERIFICATION & AUDIT LOGS */}
            {activeTab === 'settings' && settingsForm && (
              <div className="d-flex flex-column gap-4">
                <form onSubmit={handleSaveSettings} className="polo-panel p-4">
                  <div className="polo-eyebrow mb-1">Company Configuration · Source of Truth</div>
                  <h2 className="h5 text-white fw-bold mb-3">
                    Contact Verification, Business Settings & Leadership Profiles
                  </h2>

                  {/* Flagged Phone Verification Box */}
                  <div className="polo-gold-frame p-3 mb-4">
                    <div className="small fw-bold mb-1" style={{ color: '#D6AD58' }}>
                      Telephone Verification Required Before Public Click-to-Call
                    </div>
                    <div className="small mb-3" style={{ color: '#c4cfdf' }}>
                      Reference sequence flagged during onboarding:{' '}
                      <span className="tabular-nums text-white">
                        {overview.settings?.mainPhoneUnverified || 'Pending owner entry'}
                      </span>
                      . Enter your confirmed official business telephone below and check the confirmation box to
                      activate public click-to-call across the website.
                    </div>
                    <div className="row g-3 align-items-center">
                      <div className="col-md-5">
                        <label className="form-label small text-white">Confirmed Main Telephone</label>
                        <input
                          type="tel"
                          className="form-control form-control-sm"
                          placeholder="+1 (404) 000-0000"
                          value={settingsForm.mainPhone}
                          onChange={(e) => setSettingsForm({ ...settingsForm, mainPhone: e.target.value })}
                        />
                      </div>
                      <div className="col-md-7 pt-md-4">
                        <div className="form-check">
                          <input
                            id="confirm-phone-toggle"
                            type="checkbox"
                            className="form-check-input"
                            checked={settingsForm.mainPhoneConfirmed}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, mainPhoneConfirmed: e.target.checked })
                            }
                          />
                          <label htmlFor="confirm-phone-toggle" className="form-check-label small text-white">
                            I confirm this official business telephone number for public display and click-to-call
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="row g-3 mb-4">
                    <div className="col-md-4">
                      <label className="form-label small text-white">Business Email</label>
                      <input
                        type="email"
                        className="form-control form-control-sm"
                        placeholder="contact@yourdomain.com"
                        value={settingsForm.businessEmail}
                        onChange={(e) => setSettingsForm({ ...settingsForm, businessEmail: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small text-white">Sales / Advisory Email</label>
                      <input
                        type="email"
                        className="form-control form-control-sm"
                        placeholder="advisory@yourdomain.com"
                        value={settingsForm.salesEmail}
                        onChange={(e) => setSettingsForm({ ...settingsForm, salesEmail: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small text-white">Support Email</label>
                      <input
                        type="email"
                        className="form-control form-control-sm"
                        placeholder="support@yourdomain.com"
                        value={settingsForm.supportEmail}
                        onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small text-white">Official Domain</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="poloenergyai.com"
                        value={settingsForm.companyDomain}
                        onChange={(e) => setSettingsForm({ ...settingsForm, companyDomain: e.target.value })}
                      />
                    </div>
                    <div className="col-md-5">
                      <label className="form-label small text-white">Business Hours</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={settingsForm.businessHours}
                        onChange={(e) => setSettingsForm({ ...settingsForm, businessHours: e.target.value })}
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label small text-white">Booking Slot (Minutes)</label>
                      <input
                        type="number"
                        min={15}
                        max={180}
                        className="form-control form-control-sm"
                        value={settingsForm.slotMinutes}
                        onChange={(e) => setSettingsForm({ ...settingsForm, slotMinutes: Number(e.target.value) })}
                      />
                    </div>
                  </div>

                  {/* Configurable Leadership Profiles */}
                  <div className="mb-4">
                    <h3 className="h6 text-white fw-semibold mb-2">
                      Executive Leadership Profiles (Displayed on About Us)
                    </h3>
                    <div className="row g-3">
                      {settingsForm.leadershipProfiles.map((prof, idx) => (
                        <div className="col-md-4" key={prof.id}>
                          <div className="polo-recessed p-3 d-flex flex-column gap-2">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Executive Name"
                              value={prof.name}
                              onChange={(e) => {
                                const next = [...settingsForm.leadershipProfiles];
                                next[idx] = { ...prof, name: e.target.value };
                                setSettingsForm({ ...settingsForm, leadershipProfiles: next });
                              }}
                            />
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Executive Title"
                              value={prof.title}
                              onChange={(e) => {
                                const next = [...settingsForm.leadershipProfiles];
                                next[idx] = { ...prof, title: e.target.value };
                                setSettingsForm({ ...settingsForm, leadershipProfiles: next });
                              }}
                            />
                            <textarea
                              rows={2}
                              className="form-control form-control-sm"
                              placeholder="Verified Executive Biography"
                              value={prof.bio}
                              onChange={(e) => {
                                const next = [...settingsForm.leadershipProfiles];
                                next[idx] = { ...prof, bio: e.target.value };
                                setSettingsForm({ ...settingsForm, leadershipProfiles: next });
                              }}
                            />
                            <div className="form-check">
                              <input
                                id={`leader-cfg-${prof.id}`}
                                type="checkbox"
                                className="form-check-input"
                                checked={prof.configured}
                                onChange={(e) => {
                                  const next = [...settingsForm.leadershipProfiles];
                                  next[idx] = { ...prof, configured: e.target.checked };
                                  setSettingsForm({ ...settingsForm, leadershipProfiles: next });
                                }}
                              />
                              <label htmlFor={`leader-cfg-${prof.id}`} className="form-check-label small" style={{ color: '#c4cfdf' }}>
                                Approved for public About Us display
                              </label>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button type="submit" disabled={busyKey === 'save-settings'} className="btn btn-polo-gold">
                    {busyKey === 'save-settings' ? 'Saving Settings...' : 'Save Company Settings'}
                  </button>
                </form>

                {/* Notification Logs & Security Audit Logs */}
                <div className="row g-4">
                  <div className="col-lg-6">
                    <div className="polo-panel p-4 h-100">
                      <h2 className="h6 text-white fw-bold mb-3 d-flex align-items-center gap-2">
                        <FileText size={16} style={{ color: '#D6AD58' }} />
                        Email Notification Logs ({overview.emailLogs.length})
                      </h2>
                      <div className="table-responsive" style={{ maxHeight: '300px' }}>
                        <table className="table table-dark table-sm align-middle small mb-0">
                          <thead>
                            <tr style={{ color: '#9ba8bd' }}>
                              <th>Event</th>
                              <th>Recipient</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {overview.emailLogs.map((log) => (
                              <tr key={log.id}>
                                <td className="text-white">{log.eventType}</td>
                                <td style={{ color: '#c4cfdf' }}>{log.recipientEmail}</td>
                                <td style={{ color: '#8BC8FF' }}>{log.status}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  <div className="col-lg-6">
                    <div className="polo-panel p-4 h-100">
                      <h2 className="h6 text-white fw-bold mb-3 d-flex align-items-center gap-2">
                        <ShieldCheck size={16} style={{ color: '#D6AD58' }} />
                        Security Audit Logs ({overview.auditLogs.length})
                      </h2>
                      <div className="table-responsive" style={{ maxHeight: '300px' }}>
                        <table className="table table-dark table-sm align-middle small mb-0">
                          <thead>
                            <tr style={{ color: '#9ba8bd' }}>
                              <th>Actor</th>
                              <th>Action</th>
                              <th className="tabular-nums">Time</th>
                            </tr>
                          </thead>
                          <tbody>
                            {overview.auditLogs.map((a) => (
                              <tr key={a.id}>
                                <td className="text-white">{a.actorEmail}</td>
                                <td style={{ color: '#D6AD58' }}>
                                  {a.action} ({a.resourceType})
                                </td>
                                <td className="tabular-nums" style={{ color: '#8f9eb3' }}>
                                  {new Date(a.createdAt).toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
