import React, { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, CheckCircle2, ChevronRight, ExternalLink, MapPin, ShieldAlert } from 'lucide-react';
import type { BootstrapData, PageRoute, ProductItem } from '../types/platform';

interface PublicPagesProps {
  route: PageRoute;
  param?: string;
  data: BootstrapData;
  onNavigate: (route: PageRoute, param?: string) => void;
}

const CORE_VALUES = [
  { name: 'Innovation', detail: 'Relentless engineering rigor applied to modern AI models, agents, and enterprise workflows.' },
  { name: 'Integrity', detail: 'Honest guidance without exaggerated savings claims, fabricated testimonials, or hype.' },
  { name: 'Excellence', detail: 'Production-grade software architecture, visual craftsmanship, and measurable operational reliability.' },
  { name: 'Accountability', detail: 'Clear milestones, human approval checkpoints, and documented ownership from discovery through launch.' },
  { name: 'Security', detail: 'Server-side secret isolation, RBAC, parameterized relational queries, and immutable audit logs.' },
  { name: 'Transparency', detail: 'Open ROI assumptions, clear product release stages, and configurable commercial terms.' },
  { name: 'Client Success', detail: 'Systems tailored to how your teams actually work, supported via our Client Intelligence Portal.' },
  { name: 'Continuous Improvement', detail: 'Ongoing monitoring, model evaluation, and architectural evolution as AI advances.' },
];

export const PublicPages: React.FC<PublicPagesProps> = ({ route, param, data, onNavigate }) => {
  // Shared Inquiry Form State
  const [contactForm, setContactForm] = useState({
    fullName: '',
    companyName: '',
    email: '',
    phone: '',
    industry: 'Professional Services',
    serviceOfInterest: 'AI Strategy and Consulting',
    description: '',
    preferredContactMethod: 'Email',
    preferredDate: '',
    preferredTime: '',
    consentGiven: true,
  });
  const [contactBusy, setContactBusy] = useState(false);
  const [contactMsg, setContactMsg] = useState<string | null>(null);
  const [contactErr, setContactErr] = useState<string | null>(null);

  // Build Your Own AI Solution Form State
  const [projectForm, setProjectForm] = useState({
    clientName: '',
    companyName: '',
    clientEmail: '',
    clientPhone: '',
    industry: 'Professional Services',
    category: 'AI Web Application',
    title: '',
    description: '',
    businessProblem: '',
    desiredFunctionality: '',
    currentSoftware: '',
    requiredIntegrations: '',
    expectedUsers: '25-100 internal users',
    preferredPlatform: 'Web Application (Desktop & Mobile Responsive)',
    budgetRange: '$50,000 - $150,000',
    targetTimeframe: '8-12 Weeks',
  });
  const [projectBusy, setProjectBusy] = useState(false);
  const [projectSuccess, setProjectSuccess] = useState<string | null>(null);
  const [projectErr, setProjectErr] = useState<string | null>(null);

  // Consultation Booking State
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const [bookDate, setBookDate] = useState(tomorrow);
  const [availableSlots, setAvailableSlots] = useState<string[]>(['09:00', '10:00', '11:00', '13:30', '14:30', '16:00']);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [bookForm, setBookForm] = useState({
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    companyName: '',
    appointmentType: 'AI Discovery Consultation',
    timezone: 'America/New_York',
    notes: '',
  });
  const [bookBusy, setBookBusy] = useState(false);
  const [bookReceipt, setBookReceipt] = useState<any | null>(null);
  const [bookErr, setBookErr] = useState<string | null>(null);

  // Insights & Product Filters
  const [insightCategory, setInsightCategory] = useState('All');
  const [activeArticleSlug, setActiveArticleSlug] = useState<string | null>(null);
  const [productCategory, setProductCategory] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);

  useEffect(() => {
    if (route === 'consultation' || route === 'contact') {
      fetch(`/api/appointments/availability?date=${encodeURIComponent(bookDate)}`)
        .then((r) => r.json())
        .then((json) => {
          if (Array.isArray(json.availableSlots)) {
            setAvailableSlots(json.availableSlots);
            setBookedSlots(json.bookedSlots || []);
            setSelectedSlot((prev) => (json.availableSlots.includes(prev) ? prev : json.availableSlots[0] || ''));
          }
        })
        .catch(() => {});
    }
  }, [route, bookDate]);

  const submitContact = async (e: React.FormEvent, overrideService?: string, source = 'contact') => {
    e.preventDefault();
    setContactErr(null);
    setContactMsg(null);
    setContactBusy(true);
    try {
      const res = await fetch('/api/leads/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...contactForm,
          serviceOfInterest: overrideService || contactForm.serviceOfInterest,
          source,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Submission failed.');
      setContactMsg(json.message);
      setContactForm((f) => ({ ...f, description: '' }));
    } catch (err: any) {
      setContactErr(err?.message || 'Unable to submit inquiry.');
    } finally {
      setContactBusy(false);
    }
  };

  const submitProjectRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setProjectErr(null);
    setProjectSuccess(null);
    setProjectBusy(true);
    try {
      const res = await fetch('/api/projects/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(projectForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Project submission failed.');
      setProjectSuccess(`${json.message} (Project Reference #${json.projectId})`);
    } catch (err: any) {
      setProjectErr(err?.message || 'Unable to submit custom AI project.');
    } finally {
      setProjectBusy(false);
    }
  };

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) {
      setBookErr('Please select an available time slot.');
      return;
    }
    setBookErr(null);
    setBookBusy(true);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...bookForm,
          appointmentDate: bookDate,
          timeSlot: selectedSlot,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to reserve slot.');
      setBookReceipt(json.appointment);
      setBookedSlots((prev) => [...prev, selectedSlot]);
      setAvailableSlots((prev) => prev.filter((s) => s !== selectedSlot));
    } catch (err: any) {
      setBookErr(err?.message || 'Booking failed.');
    } finally {
      setBookBusy(false);
    }
  };

  // ==================== ABOUT US ====================
  if (route === 'about') {
    const profiles = data.settings?.leadershipProfiles || [];
    return (
      <div className="polo-section-navy py-5">
        <div className="container-xxl">
          <div className="row align-items-center g-5 mb-5">
            <div className="col-lg-6">
              <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
                ABOUT POLO ENERGY AI CONSULTING GROUP
              </div>
              <h1 className="h1 fw-bold mb-3">Engineering Enterprise Intelligence With Discipline</h1>
              <p className="mb-3" style={{ color: '#c8d3e4', lineHeight: 1.7 }}>
                Polo Energy AI Consulting Group is an artificial intelligence consulting and enterprise software
                engineering firm headquartered at 3455 Peachtree Road Northeast in Atlanta, Georgia.
              </p>
              <p className="mb-0" style={{ color: '#9ba8bd', lineHeight: 1.7 }}>
                We were founded on a straightforward conviction: businesses do not need another superficial AI demo—they
                need intelligent agents, resilient workflow automation, custom AI applications, and secure integrations
                built on real enterprise architecture.
              </p>
            </div>
            <div className="col-lg-6">
              <img
                src="/src/assets/images/atlanta_hq_buckhead_1796018098663.jpg"
                alt="3455 Peachtree Road NE Atlanta Headquarters"
                referrerPolicy="no-referrer"
                className="w-100 rounded-4 border border-secondary-subtle object-fit-cover"
                style={{ height: '340px' }}
              />
            </div>
          </div>

          <div className="row g-4 mb-5">
            <div className="col-md-6">
              <div className="polo-gold-frame p-4 h-100">
                <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
                  Our Mission
                </div>
                <p className="fs-5 text-white mb-0" style={{ lineHeight: 1.55 }}>
                  To empower businesses through intelligent technology, strategic AI implementation, custom software
                  engineering, and advanced automation solutions.
                </p>
              </div>
            </div>
            <div className="col-md-6">
              <div className="polo-bevel-panel p-4 h-100">
                <div className="small fw-semibold mb-2" style={{ color: '#8BC8FF' }}>
                  Our Vision
                </div>
                <p className="fs-5 text-white mb-0" style={{ lineHeight: 1.55 }}>
                  To become a leading AI consulting and technology organization recognized for helping businesses
                  operate more intelligently, efficiently, and competitively.
                </p>
              </div>
            </div>
          </div>

          <h2 className="h3 fw-bold mb-4">Core Values</h2>
          <div className="row g-3 mb-5">
            {CORE_VALUES.map((val) => (
              <div className="col-sm-6 col-lg-3" key={val.name}>
                <div className="polo-bevel-panel p-3 h-100">
                  <div className="fw-bold text-white mb-1">{val.name}</div>
                  <div className="small" style={{ color: '#a8b5c9', lineHeight: 1.55 }}>
                    {val.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="row g-4 mb-5">
            <div className="col-lg-4">
              <div className="polo-recessed p-4 h-100">
                <h3 className="h5 fw-bold text-white mb-2">Our Philosophy</h3>
                <p className="small mb-0" style={{ color: '#b5c2d6', lineHeight: 1.65 }}>
                  AI must serve measurable operational outcomes under human authority. We design deterministic
                  guardrails around probabilistic models so leadership retains full governance.
                </p>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="polo-recessed p-4 h-100">
                <h3 className="h5 fw-bold text-white mb-2">Technology Approach</h3>
                <p className="small mb-0" style={{ color: '#b5c2d6', lineHeight: 1.65 }}>
                  Modular TypeScript backends, normalized PostgreSQL relational schemas, secure API gateways, and
                  model-agnostic AI orchestration designed for long-term maintainability.
                </p>
              </div>
            </div>
            <div className="col-lg-4">
              <div className="polo-recessed p-4 h-100">
                <h3 className="h5 fw-bold text-white mb-2">Careers &amp; Strategic Partnerships</h3>
                <p className="small mb-3" style={{ color: '#b5c2d6', lineHeight: 1.65 }}>
                  We welcome inquiries from senior AI engineers, enterprise architects, and technology partners aligned
                  with high-integrity client delivery.
                </p>
                <button type="button" onClick={() => onNavigate('contact')} className="btn btn-sm btn-polo-outline">
                  Connect With Our Team
                </button>
              </div>
            </div>
          </div>

          <div className="mb-3 d-flex justify-content-between align-items-end flex-wrap gap-2">
            <div>
              <h2 className="h3 fw-bold mb-1">Leadership</h2>
              <p className="small mb-0" style={{ color: '#9ba8bd' }}>
                Configurable executive profiles managed in the Administrative Control Center. No biographies or
                credentials are fabricated.
              </p>
            </div>
          </div>
          <div className="row g-4">
            {profiles.map((p) => (
              <div className="col-md-4" key={p.id}>
                <div className="polo-bevel-panel p-4 h-100">
                  <div className="small fw-semibold mb-1" style={{ color: '#D6AD58' }}>
                    {p.title}
                  </div>
                  <h3 className="h5 fw-bold text-white mb-2">{p.name}</h3>
                  <div className="small mb-2" style={{ color: '#8BC8FF' }}>
                    {p.focus}
                  </div>
                  <p className="small mb-0" style={{ color: '#9ba8bd' }}>
                    {p.bio}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== SERVICES CATALOG ====================
  if (route === 'services') {
    return (
      <div className="polo-section-navy py-5">
        <div className="container-xxl">
          <div className="mb-5">
            <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
              ENTERPRISE AI SERVICES CATALOG
            </div>
            <h1 className="h1 fw-bold mb-2">12 Specialized AI Consulting &amp; Engineering Practices</h1>
            <p style={{ color: '#b8c5d9', maxWidth: '70ch' }}>
              Select any service below to explore addressed business challenges, architectural capabilities,
              implementation phases, technologies, FAQs, and consultation options.
            </p>
          </div>

          <div className="row g-4">
            {data.services.map((svc) => (
              <div className="col-md-6 col-lg-4" key={svc.slug}>
                <div className="polo-bevel-panel polo-bevel-interactive p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="font-mono-tabular small mb-2" style={{ color: '#D6AD58' }}>
                      {svc.numberLabel}.
                    </div>
                    <h2 className="h5 fw-bold text-white mb-2">{svc.title}</h2>
                    <p className="small mb-3" style={{ color: '#b5c2d6', lineHeight: 1.6 }}>
                      {svc.shortDescription}
                    </p>
                    <ul className="small ps-3 mb-4" style={{ color: '#9ba8bd' }}>
                      {svc.features.slice(0, 3).map((f) => (
                        <li key={f} className="mb-1">
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('service-detail', svc.slug)}
                    className="btn btn-polo-outline btn-sm d-inline-flex align-items-center justify-content-center gap-1"
                  >
                    <span>View Dedicated Service Blueprint</span>
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== INDIVIDUAL SERVICE DETAIL PAGE ====================
  if (route === 'service-detail') {
    const svc = data.services.find((s) => s.slug === param) || data.services[0];
    if (!svc) return null;
    const related = data.services.filter((s) => s.slug !== svc.slug).slice(0, 3);

    return (
      <div className="polo-section-navy py-5">
        <div className="container-xxl">
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="btn btn-link p-0 text-decoration-none d-inline-flex align-items-center gap-1 small mb-4"
            style={{ color: '#8BC8FF' }}
          >
            <ArrowLeft size={15} /> Back to All 12 AI Services
          </button>

          <div className="row g-5">
            <div className="col-lg-8">
              <div className="font-mono-tabular small mb-2" style={{ color: '#D6AD58' }}>
                Service {svc.numberLabel} · Polo Energy AI Consulting Group
              </div>
              <h1 className="h1 fw-bold mb-3">{svc.title}</h1>
              <p className="lead mb-4" style={{ color: '#d0dae8', lineHeight: 1.65 }}>
                {svc.overview}
              </p>

              <div className="row g-4 mb-4">
                <div className="col-md-6">
                  <div className="polo-bevel-panel p-4 h-100">
                    <h2 className="h6 fw-bold text-white mb-3">Business Problems Addressed</h2>
                    <ul className="small ps-3 mb-0" style={{ color: '#c4cfdf', lineHeight: 1.65 }}>
                      {svc.problemsAddressed.map((p) => (
                        <li key={p} className="mb-2">
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="polo-bevel-panel p-4 h-100">
                    <h2 className="h6 fw-bold text-white mb-3">Expected Business Benefits</h2>
                    <ul className="small ps-3 mb-0" style={{ color: '#c4cfdf', lineHeight: 1.65 }}>
                      {svc.benefits.map((b) => (
                        <li key={b} className="mb-2">
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="polo-recessed p-4 mb-4">
                <h2 className="h5 fw-bold text-white mb-3">Core Capabilities &amp; Deliverables</h2>
                <div className="row g-2">
                  {svc.features.map((f) => (
                    <div className="col-md-6 d-flex align-items-start gap-2 small" key={f}>
                      <CheckCircle2 size={15} className="flex-shrink-0 mt-1" style={{ color: '#D6AD58' }} />
                      <span style={{ color: '#d8dfea' }}>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <h2 className="h5 fw-bold text-white mb-3">Typical Implementation Process</h2>
              <div className="row g-3 mb-4">
                {svc.implementationProcess.map((step) => (
                  <div className="col-sm-6" key={step.phase}>
                    <div className="polo-bevel-panel p-3 h-100">
                      <div className="font-mono-tabular small" style={{ color: '#8BC8FF' }}>
                        {step.phase}
                      </div>
                      <div className="fw-semibold text-white small mt-1">{step.title}</div>
                      <div className="small mt-1" style={{ color: '#a8b5c9' }}>
                        {step.detail}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="row g-4 mb-4">
                <div className="col-md-6">
                  <h3 className="h6 fw-bold text-white mb-2">Technologies Utilized</h3>
                  <div className="small" style={{ color: '#b8c5d9' }}>
                    {svc.technologies.join(' · ')}
                  </div>
                </div>
                <div className="col-md-6">
                  <h3 className="h6 fw-bold text-white mb-2">Potential Applications</h3>
                  <ul className="small ps-3 mb-0" style={{ color: '#b8c5d9' }}>
                    {svc.applications.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {svc.faqs.length > 0 && (
                <div className="mb-4">
                  <h3 className="h6 fw-bold text-white mb-3">Service FAQs</h3>
                  {svc.faqs.map((faq) => (
                    <div key={faq.q} className="polo-recessed p-3 mb-2">
                      <div className="fw-semibold text-white small mb-1">{faq.q}</div>
                      <div className="small" style={{ color: '#b5c2d6' }}>
                        {faq.a}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-4 border-top border-secondary-subtle">
                <h3 className="h6 fw-bold text-white mb-3">Related Services</h3>
                <div className="row g-3">
                  {related.map((r) => (
                    <div className="col-md-4" key={r.slug}>
                      <button
                        type="button"
                        onClick={() => onNavigate('service-detail', r.slug)}
                        className="polo-bevel-panel p-3 w-100 text-start border-0"
                      >
                        <div className="small fw-semibold text-white">{r.title}</div>
                        <div className="small mt-1" style={{ color: '#8BC8FF', fontSize: '0.78rem' }}>
                          Explore →
                        </div>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="col-lg-4">
              <div className="polo-gold-frame p-4 sticky-lg-top" style={{ top: '96px' }}>
                <h2 className="h5 fw-bold text-white mb-2">Request Consultation for {svc.title}</h2>
                <p className="small mb-3" style={{ color: '#a8b5c9' }}>
                  Submit your project context directly to our consulting CRM or book a live calendar slot.
                </p>
                <form onSubmit={(e) => submitContact(e, svc.title, 'service_detail')} className="d-flex flex-column gap-3">
                  <input
                    className="form-control"
                    required
                    placeholder="Full Name *"
                    value={contactForm.fullName}
                    onChange={(e) => setContactForm({ ...contactForm, fullName: e.target.value })}
                  />
                  <input
                    className="form-control"
                    placeholder="Company Name"
                    value={contactForm.companyName}
                    onChange={(e) => setContactForm({ ...contactForm, companyName: e.target.value })}
                  />
                  <input
                    type="email"
                    className="form-control"
                    required
                    placeholder="Business Email *"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  />
                  <textarea
                    rows={4}
                    className="form-control"
                    required
                    placeholder={`Describe your goals for ${svc.title}...`}
                    value={contactForm.description}
                    onChange={(e) => setContactForm({ ...contactForm, description: e.target.value })}
                  />
                  <button type="submit" disabled={contactBusy} className="btn btn-polo-gold">
                    {contactBusy ? 'Submitting...' : 'Submit Service Inquiry'}
                  </button>
                  <button type="button" onClick={() => onNavigate('consultation')} className="btn btn-polo-outline btn-sm">
                    Or Book Directly on Calendar
                  </button>
                  {contactMsg && <div className="alert alert-success small py-2 mb-0">{contactMsg}</div>}
                  {contactErr && <div className="alert alert-danger small py-2 mb-0">{contactErr}</div>}
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== INDUSTRIES CATALOG (20 SECTORS) ====================
  if (route === 'industries') {
    return (
      <div className="polo-section-navy py-5">
        <div className="container-xxl">
          <div className="mb-5">
            <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
              INDUSTRY SOLUTIONS · 20 VERTICAL BLUEPRINTS
            </div>
            <h1 className="h1 fw-bold mb-2">Sector-Specific Enterprise AI Architecture</h1>
            <p style={{ color: '#b8c5d9', maxWidth: '72ch' }}>
              Every industry carries distinct workflows, data formats, and regulatory responsibilities. Select any of
              our 20 target sectors to examine tailored opportunities, workflows, and security guardrails.
            </p>
          </div>
          <div className="row g-3">
            {data.industries.map((ind, idx) => (
              <div className="col-md-6 col-lg-3" key={ind.slug}>
                <button
                  type="button"
                  onClick={() => onNavigate('industry-detail', ind.slug)}
                  className="polo-bevel-panel polo-bevel-interactive p-4 w-100 h-100 text-start border-0 d-flex flex-column justify-content-between"
                >
                  <div>
                    <div className="font-mono-tabular small mb-2" style={{ color: '#8BC8FF' }}>
                      {String(idx + 1).padStart(2, '0')} · {ind.regulated ? 'Regulated Sector' : 'Commercial Sector'}
                    </div>
                    <h2 className="h6 fw-bold text-white mb-2">{ind.name}</h2>
                    <p className="small mb-3" style={{ color: '#9ba8bd', fontSize: '0.82rem', lineHeight: 1.55 }}>
                      {ind.summary}
                    </p>
                  </div>
                  <span className="small fw-semibold" style={{ color: '#F2D49A' }}>
                    Explore Sector Blueprint →
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== INDIVIDUAL INDUSTRY DETAIL ====================
  if (route === 'industry-detail') {
    const ind = data.industries.find((i) => i.slug === param) || data.industries[0];
    return (
      <div className="polo-section-navy py-5">
        <div className="container-xxl">
          <button
            type="button"
            onClick={() => onNavigate('industries')}
            className="btn btn-link p-0 text-decoration-none d-inline-flex align-items-center gap-1 small mb-4"
            style={{ color: '#8BC8FF' }}
          >
            <ArrowLeft size={15} /> Back to All 20 Industries
          </button>

          <div className="polo-gold-frame p-4 p-lg-5 mb-4">
            <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
              INDUSTRY ARCHITECTURE · {ind.regulated ? 'REGULATED SECTOR' : 'ENTERPRISE SECTOR'}
            </div>
            <h1 className="h1 fw-bold mb-3">AI Transformation for {ind.name}</h1>
            <p className="lead mb-0" style={{ color: '#d0dae8', maxWidth: '75ch' }}>
              {ind.summary}
            </p>
          </div>

          {ind.regulated && (
            <div
              className="p-4 rounded-3 mb-4 d-flex gap-3 align-items-start"
              style={{ backgroundColor: 'rgba(214, 173, 88, 0.1)', border: '1px solid rgba(214, 173, 88, 0.35)' }}
            >
              <ShieldAlert size={22} className="flex-shrink-0 mt-1" style={{ color: '#F2D49A' }} />
              <div className="small" style={{ color: '#e6ecf5', lineHeight: 1.65 }}>
                {ind.securityRequirements}
              </div>
            </div>
          )}

          <div className="row g-4 mb-4">
            <div className="col-md-6">
              <div className="polo-bevel-panel p-4 h-100">
                <h2 className="h5 fw-bold text-white mb-3">Industry Challenges</h2>
                <ul className="small ps-3 mb-0" style={{ color: '#c4cfdf', lineHeight: 1.65 }}>
                  {ind.challenges.map((c) => (
                    <li key={c} className="mb-2">
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="col-md-6">
              <div className="polo-bevel-panel p-4 h-100">
                <h2 className="h5 fw-bold text-white mb-3">High-Value AI Opportunities</h2>
                <ul className="small ps-3 mb-0" style={{ color: '#c4cfdf', lineHeight: 1.65 }}>
                  {ind.opportunities.map((o) => (
                    <li key={o} className="mb-2">
                      {o}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="row g-4 mb-4">
            <div className="col-lg-6">
              <div className="polo-recessed p-4 h-100">
                <h3 className="h6 fw-bold text-white mb-3">Illustrative AI Workflows</h3>
                {ind.workflows.map((w) => (
                  <div key={w} className="p-3 rounded-2 border border-secondary-subtle mb-2 small" style={{ color: '#8BC8FF' }}>
                    {w}
                  </div>
                ))}
              </div>
            </div>
            <div className="col-lg-6">
              <div className="polo-recessed p-4 h-100">
                <h3 className="h6 fw-bold text-white mb-3">Implementation &amp; Security Considerations</h3>
                <ul className="small ps-3 mb-3" style={{ color: '#c4cfdf' }}>
                  {ind.implementationConsiderations.map((ic) => (
                    <li key={ic} className="mb-2">
                      {ic}
                    </li>
                  ))}
                </ul>
                {!ind.regulated && (
                  <div className="small" style={{ color: '#9ba8bd' }}>
                    Security Posture: {ind.securityRequirements}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="polo-bevel-panel p-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <div className="fw-bold text-white">Recommended Polo Energy Services for {ind.name}</div>
              <div className="small mt-1" style={{ color: '#F2D49A' }}>
                {ind.recommendedSolutions.join(' · ')}
              </div>
            </div>
            <div className="d-flex gap-2">
              <button type="button" onClick={() => onNavigate('consultation')} className="btn btn-polo-gold">
                Schedule Industry Consultation
              </button>
              <button type="button" onClick={() => onNavigate('innovation-center')} className="btn btn-polo-outline">
                Run AI Readiness Assessment
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== PRODUCTS CATALOG ====================
  if (route === 'products') {
    const categories = ['All', ...Array.from(new Set(data.products.map((p) => p.category)))];
    const filtered = productCategory === 'All' ? data.products : data.products.filter((p) => p.category === productCategory);

    return (
      <div className="polo-section-navy py-5">
        <div className="container-xxl">
          <div className="mb-4">
            <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
              PROPRIETARY AI PLATFORMS &amp; REUSABLE ACCELERATORS
            </div>
            <h1 className="h1 fw-bold mb-2">Polo Energy AI Products</h1>
            <p style={{ color: '#b8c5d9', maxWidth: '72ch' }}>
              Every solution below is transparently labeled by its current release stage (Concept, Prototype, Pilot
              Ready, or Commercial Release) and managed directly in our backend catalog.
            </p>
          </div>

          <div className="d-flex flex-wrap gap-2 mb-4">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setProductCategory(cat)}
                className={`btn btn-sm ${productCategory === cat ? 'btn-polo-blue' : 'btn-outline-light border-secondary-subtle'}`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="row g-4">
            {filtered.map((prod) => (
              <div className="col-lg-6" key={prod.slug}>
                <div className="polo-bevel-panel overflow-hidden h-100 d-flex flex-column">
                  {prod.imageUrl && (
                    <img
                      src={prod.imageUrl}
                      alt={prod.name}
                      referrerPolicy="no-referrer"
                      className="w-100 object-fit-cover"
                      style={{ height: '220px' }}
                    />
                  )}
                  <div className="p-4 flex-grow-1 d-flex flex-column justify-content-between">
                    <div>
                      <div className="small mb-2" style={{ color: '#F2D49A' }}>
                        {prod.category} · Stage: {prod.stage}
                      </div>
                      <h2 className="h4 fw-bold text-white mb-2">{prod.name}</h2>
                      <p className="small mb-3" style={{ color: '#c4cfdf', lineHeight: 1.65 }}>
                        {prod.shortDescription}
                      </p>
                      <div className="small mb-3" style={{ color: '#8BC8FF' }}>
                        Pricing Model: {prod.pricingModel}
                      </div>
                    </div>
                    <div className="d-flex flex-wrap gap-2 pt-3 border-top border-secondary-subtle">
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(prod)}
                        className="btn btn-polo-gold btn-sm"
                      >
                        Inspect Specs &amp; Request Demo
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('innovation-center')}
                        className="btn btn-polo-outline btn-sm"
                      >
                        Experience Live Labs
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Product Specification & Demo Inquiry Modal */}
          {selectedProduct && (
            <div
              className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
              style={{ backgroundColor: 'rgba(4, 8, 16, 0.85)', zIndex: 1055 }}
              role="dialog"
              aria-modal="true"
            >
              <div className="polo-gold-frame p-4 p-lg-5 overflow-auto" style={{ maxWidth: '860px', maxHeight: '90vh', width: '100%' }}>
                <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
                  <div>
                    <div className="small" style={{ color: '#F2D49A' }}>
                      {selectedProduct.category} · Release Stage: {selectedProduct.stage}
                    </div>
                    <h2 className="h3 fw-bold text-white mb-0">{selectedProduct.name}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    className="btn btn-sm btn-outline-light"
                  >
                    Close
                  </button>
                </div>

                <p className="small mb-4" style={{ color: '#d0dae8', lineHeight: 1.65 }}>
                  {selectedProduct.description}
                </p>

                <div className="row g-3 mb-4">
                  <div className="col-md-6">
                    <div className="polo-recessed p-3 h-100">
                      <div className="fw-semibold text-white small mb-2">Features &amp; Capabilities</div>
                      <ul className="small ps-3 mb-0" style={{ color: '#b8c5d9' }}>
                        {selectedProduct.features.map((f) => (
                          <li key={f} className="mb-1">
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="polo-recessed p-3 h-100">
                      <div className="fw-semibold text-white small mb-2">Technical Specifications</div>
                      {selectedProduct.technicalSpecs.map((spec) => (
                        <div key={spec.label} className="small mb-2">
                          <span className="text-white fw-semibold">{spec.label}: </span>
                          <span style={{ color: '#9ba8bd' }}>{spec.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="polo-recessed p-3 mb-4 small" style={{ color: '#c4cfdf' }}>
                  <strong className="text-white">Documentation &amp; Integrations:</strong> {selectedProduct.documentation}{' '}
                  ({selectedProduct.integrations.join(', ')})
                </div>

                <h3 className="h6 fw-bold text-white mb-3">Request a Private Demonstration for {selectedProduct.name}</h3>
                <form
                  onSubmit={(e) => submitContact(e, `Product Demo: ${selectedProduct.name}`, 'product_inquiry')}
                  className="row g-2"
                >
                  <div className="col-md-4">
                    <input
                      className="form-control form-control-sm"
                      required
                      placeholder="Your Name *"
                      value={contactForm.fullName}
                      onChange={(e) => setContactForm({ ...contactForm, fullName: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <input
                      className="form-control form-control-sm"
                      placeholder="Company"
                      value={contactForm.companyName}
                      onChange={(e) => setContactForm({ ...contactForm, companyName: e.target.value })}
                    />
                  </div>
                  <div className="col-md-4">
                    <input
                      type="email"
                      className="form-control form-control-sm"
                      required
                      placeholder="Business Email *"
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    />
                  </div>
                  <div className="col-12">
                    <textarea
                      rows={2}
                      className="form-control form-control-sm"
                      required
                      placeholder="Tell us about your use case or deployment environment..."
                      value={contactForm.description}
                      onChange={(e) => setContactForm({ ...contactForm, description: e.target.value })}
                    />
                  </div>
                  <div className="col-12 d-flex align-items-center gap-3 pt-1">
                    <button type="submit" disabled={contactBusy} className="btn btn-polo-gold btn-sm">
                      {contactBusy ? 'Submitting...' : 'Submit Demo Request'}
                    </button>
                    {contactMsg && <span className="small text-success">{contactMsg}</span>}
                    {contactErr && <span className="small text-danger">{contactErr}</span>}
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== BUILD YOUR OWN AI SOLUTION (CUSTOM AI SOLUTIONS STUDIO) ====================
  if (route === 'build-ai') {
    const categories = [
      'AI Website',
      'AI Web Application',
      'Windows Desktop Application',
      'Android Application',
      'iOS Application',
      'AI Agent',
      'Automation Platform',
      'Enterprise Software',
      'Custom AI Integration',
      'Other',
    ];

    return (
      <div className="polo-section-navy py-5">
        <div className="container-xxl">
          <div className="polo-gold-frame p-4 p-lg-5">
            <div className="mb-4">
              <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
                CUSTOM AI SOLUTIONS STUDIO
              </div>
              <h1 className="h1 fw-bold mb-2">Build Your Own AI Solution</h1>
              <p className="mb-0" style={{ color: '#b8c5d9', maxWidth: '72ch' }}>
                Submit your architectural requirements below. Your project inquiry is persisted directly to our
                PostgreSQL database, logged in our consulting CRM, and linked to your Client Intelligence Portal account.
              </p>
            </div>

            {projectSuccess ? (
              <div className="polo-recessed p-4">
                <h2 className="h4 fw-bold text-white mb-2">Custom AI Project Specification Received</h2>
                <p className="mb-4" style={{ color: '#c8d3e4' }}>
                  {projectSuccess}
                </p>
                <div className="d-flex flex-wrap gap-2">
                  <button type="button" onClick={() => onNavigate('client-portal')} className="btn btn-polo-gold">
                    Open Client Intelligence Portal
                  </button>
                  <button type="button" onClick={() => setProjectSuccess(null)} className="btn btn-polo-outline">
                    Submit Another Project
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submitProjectRequest} className="row g-3">
                <div className="col-md-4">
                  <label className="form-label">Full Name *</label>
                  <input
                    className="form-control"
                    required
                    value={projectForm.clientName}
                    onChange={(e) => setProjectForm({ ...projectForm, clientName: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Company Name *</label>
                  <input
                    className="form-control"
                    required
                    value={projectForm.companyName}
                    onChange={(e) => setProjectForm({ ...projectForm, companyName: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Business Email *</label>
                  <input
                    type="email"
                    className="form-control"
                    required
                    value={projectForm.clientEmail}
                    onChange={(e) => setProjectForm({ ...projectForm, clientEmail: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Telephone</label>
                  <input
                    className="form-control"
                    value={projectForm.clientPhone}
                    onChange={(e) => setProjectForm({ ...projectForm, clientPhone: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Industry</label>
                  <select
                    className="form-select"
                    value={projectForm.industry}
                    onChange={(e) => setProjectForm({ ...projectForm, industry: e.target.value })}
                  >
                    {data.industries.map((ind) => (
                      <option key={ind.slug} value={ind.name}>
                        {ind.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Project Category *</label>
                  <select
                    className="form-select"
                    value={projectForm.category}
                    onChange={(e) => setProjectForm({ ...projectForm, category: e.target.value })}
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label">Project Title *</label>
                  <input
                    className="form-control"
                    required
                    placeholder="e.g., Enterprise Document Verification & Client Portal Platform"
                    value={projectForm.title}
                    onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Project Description *</label>
                  <textarea
                    rows={4}
                    className="form-control"
                    required
                    value={projectForm.description}
                    onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Business Problem Being Solved</label>
                  <textarea
                    rows={4}
                    className="form-control"
                    value={projectForm.businessProblem}
                    onChange={(e) => setProjectForm({ ...projectForm, businessProblem: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Desired Functionality &amp; Workflows</label>
                  <textarea
                    rows={3}
                    className="form-control"
                    value={projectForm.desiredFunctionality}
                    onChange={(e) => setProjectForm({ ...projectForm, desiredFunctionality: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Current Software &amp; Required Integrations</label>
                  <textarea
                    rows={3}
                    className="form-control"
                    placeholder="CRM, ERP, QuickBooks, PostgreSQL, Microsoft 365, REST APIs..."
                    value={projectForm.requiredIntegrations}
                    onChange={(e) => setProjectForm({ ...projectForm, requiredIntegrations: e.target.value })}
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Expected Users</label>
                  <input
                    className="form-control"
                    value={projectForm.expectedUsers}
                    onChange={(e) => setProjectForm({ ...projectForm, expectedUsers: e.target.value })}
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Preferred Platform</label>
                  <input
                    className="form-control"
                    value={projectForm.preferredPlatform}
                    onChange={(e) => setProjectForm({ ...projectForm, preferredPlatform: e.target.value })}
                  />
                </div>
                <div className="col-md-3">
                  <label className="form-label">Target Budget Range</label>
                  <select
                    className="form-select"
                    value={projectForm.budgetRange}
                    onChange={(e) => setProjectForm({ ...projectForm, budgetRange: e.target.value })}
                  >
                    {['Under $25,000', '$25,000 - $50,000', '$50,000 - $150,000', '$150,000 - $350,000', '$350,000+ Enterprise', 'To Be Scoped'].map(
                      (b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ),
                    )}
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label">Desired Timeframe</label>
                  <input
                    className="form-control"
                    value={projectForm.targetTimeframe}
                    onChange={(e) => setProjectForm({ ...projectForm, targetTimeframe: e.target.value })}
                  />
                </div>
                {projectErr && (
                  <div className="col-12">
                    <div className="alert alert-danger small mb-0">{projectErr}</div>
                  </div>
                )}
                <div className="col-12 pt-2">
                  <button type="submit" disabled={projectBusy} className="btn btn-polo-gold">
                    {projectBusy ? 'Logging Project Specification...' : 'Submit Custom AI Project Request'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== CASE STUDIES ====================
  if (route === 'case-studies') {
    return (
      <div className="polo-section-navy py-5">
        <div className="container-xxl">
          <div className="mb-5">
            <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
              ARCHITECTURAL CASE STUDIES &amp; SCENARIO LIBRARY
            </div>
            <h1 className="h1 fw-bold mb-2">Demonstration Scenarios &amp; Implementation Blueprints</h1>
            <p style={{ color: '#b8c5d9', maxWidth: '75ch' }}>
              In accordance with Polo Energy AI Consulting Group&apos;s integrity standards, every scenario below is
              transparently labeled as a Demonstration Scenario until completed client engagements receive formal
              authorization for publication.
            </p>
          </div>

          <div className="d-flex flex-column gap-4">
            {data.caseStudies.map((cs) => (
              <div className="polo-gold-frame p-4 p-lg-5" key={cs.slug}>
                <div className="small fw-semibold mb-2" style={{ color: '#8BC8FF' }}>
                  {cs.industry} · {cs.isDemonstrationScenario ? 'Demonstration Scenario (Illustrative)' : 'Authorized Client Study'} · {cs.duration}
                </div>
                <h2 className="h3 fw-bold text-white mb-1">{cs.title}</h2>
                <div className="small mb-4" style={{ color: '#F2D49A' }}>
                  {cs.clientDesignation}
                </div>
                <div className="row g-4">
                  <div className="col-lg-6">
                    <h3 className="h6 fw-bold text-white mb-2">Business Challenge</h3>
                    <p className="small mb-3" style={{ color: '#c4cfdf', lineHeight: 1.65 }}>
                      {cs.challenge}
                    </p>
                    <h3 className="h6 fw-bold text-white mb-2">Proposed AI Architecture</h3>
                    <p className="small mb-0" style={{ color: '#c4cfdf', lineHeight: 1.65 }}>
                      {cs.proposedSolution}
                    </p>
                  </div>
                  <div className="col-lg-6">
                    <div className="polo-recessed p-4 h-100">
                      <h3 className="h6 fw-bold text-white mb-2">Implementation Approach</h3>
                      <p className="small mb-3" style={{ color: '#8BC8FF' }}>
                        {cs.implementationApproach}
                      </p>
                      <h3 className="h6 fw-bold text-white mb-2">Target Operational Outcomes</h3>
                      <ul className="small ps-3 mb-3" style={{ color: '#d8dfea' }}>
                        {cs.outcomes.map((o) => (
                          <li key={o} className="mb-1">
                            {o}
                          </li>
                        ))}
                      </ul>
                      <div className="small" style={{ color: '#9ba8bd' }}>
                        Technologies: {cs.technologies.join(' · ')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== INSIGHTS, BLOG & KNOWLEDGE CENTER ====================
  if (route === 'insights') {
    const categories = ['All', ...Array.from(new Set(data.articles.map((a) => a.category)))];
    const filtered = insightCategory === 'All' ? data.articles : data.articles.filter((a) => a.category === insightCategory);
    const activeArticle = activeArticleSlug ? data.articles.find((a) => a.slug === activeArticleSlug) : null;

    if (activeArticle) {
      return (
        <div className="polo-section-navy py-5">
          <div className="container-xxl" style={{ maxWidth: '920px' }}>
            <button
              type="button"
              onClick={() => setActiveArticleSlug(null)}
              className="btn btn-link p-0 text-decoration-none d-inline-flex align-items-center gap-1 small mb-4"
              style={{ color: '#8BC8FF' }}
            >
              <ArrowLeft size={15} /> Back to Insights &amp; Knowledge Center
            </button>
            <article className="polo-gold-frame p-4 p-lg-5">
              <div className="small mb-2" style={{ color: '#D6AD58' }}>
                {activeArticle.category} · {activeArticle.author}
              </div>
              <h1 className="h2 fw-bold text-white mb-3">{activeArticle.title}</h1>
              {activeArticle.featuredImage && (
                <img
                  src={activeArticle.featuredImage}
                  alt={activeArticle.title}
                  referrerPolicy="no-referrer"
                  className="w-100 rounded-3 mb-4 object-fit-cover"
                  style={{ height: '300px' }}
                />
              )}
              <div style={{ color: '#d0dae8', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{activeArticle.body}</div>
              <div className="pt-4 mt-4 border-top border-secondary-subtle d-flex flex-wrap justify-content-between align-items-center gap-3">
                <div className="small" style={{ color: '#9ba8bd' }}>
                  Topics: {(activeArticle.tags || []).join(' · ')}
                </div>
                <button type="button" onClick={() => onNavigate('consultation')} className="btn btn-polo-gold btn-sm">
                  Discuss With Our Architects
                </button>
              </div>
            </article>
          </div>
        </div>
      );
    }

    return (
      <div className="polo-section-navy py-5">
        <div className="container-xxl">
          <div className="mb-4">
            <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
              INSIGHTS, BLOG &amp; KNOWLEDGE CENTER
            </div>
            <h1 className="h1 fw-bold mb-2">Enterprise AI Strategy &amp; Engineering Briefings</h1>
            <p style={{ color: '#b8c5d9', maxWidth: '72ch' }}>
              Practical architecture guidance on enterprise AI operations, multi-agent systems, workflow automation,
              security governance, and ROI modeling.
            </p>
          </div>

          <div className="d-flex flex-wrap gap-2 mb-4">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setInsightCategory(cat)}
                className={`btn btn-sm ${insightCategory === cat ? 'btn-polo-blue' : 'btn-outline-light border-secondary-subtle'}`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="row g-4">
            {filtered.map((art) => (
              <div className="col-md-6" key={art.slug}>
                <div className="polo-bevel-panel overflow-hidden h-100 d-flex flex-column">
                  {art.featuredImage && (
                    <img
                      src={art.featuredImage}
                      alt={art.title}
                      referrerPolicy="no-referrer"
                      className="w-100 object-fit-cover"
                      style={{ height: '210px' }}
                    />
                  )}
                  <div className="p-4 flex-grow-1 d-flex flex-column justify-content-between">
                    <div>
                      <div className="small mb-2" style={{ color: '#8BC8FF' }}>
                        {art.category} · {art.author}
                      </div>
                      <h2 className="h5 fw-bold text-white mb-2">{art.title}</h2>
                      <p className="small mb-3" style={{ color: '#b5c2d6', lineHeight: 1.65 }}>
                        {art.excerpt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveArticleSlug(art.slug)}
                      className="btn btn-polo-outline btn-sm align-self-start"
                    >
                      Read Briefing →
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== PRICING & CONFIGURABLE CONSULTING PACKAGES ====================
  if (route === 'pricing') {
    return (
      <div className="polo-section-navy py-5">
        <div className="container-xxl">
          <div className="mb-5">
            <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
              CONFIGURABLE CONSULTING &amp; ENGINEERING PACKAGES
            </div>
            <h1 className="h1 fw-bold mb-2">Transparent Engagement Structures</h1>
            <p style={{ color: '#b8c5d9', maxWidth: '75ch' }}>
              All consulting packages are dynamically loaded from our database and configurable by Polo Energy
              administrators. Final commercial rates are approved by business leadership and scoped via formal proposal.
            </p>
          </div>

          <div className="row g-4 mb-5">
            {data.pricingPackages.map((pkg) => (
              <div className="col-md-6 col-lg-4" key={pkg.slug}>
                <div className="polo-bevel-panel p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="small mb-1" style={{ color: '#8BC8FF' }}>
                      {pkg.targetAudience}
                    </div>
                    <h2 className="h4 fw-bold text-white mb-2">{pkg.name}</h2>
                    <div className="polo-recessed px-3 py-2 mb-3">
                      <div className="fw-semibold small" style={{ color: '#F2D49A' }}>
                        {pkg.priceLabel}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#9ba8bd' }}>{pkg.billingInterval}</div>
                    </div>
                    <p className="small mb-3" style={{ color: '#c4cfdf', lineHeight: 1.6 }}>
                      {pkg.description}
                    </p>
                    <div className="small fw-semibold text-white mb-2">Included Deliverables</div>
                    <ul className="small ps-3 mb-3" style={{ color: '#b5c2d6' }}>
                      {pkg.includedServices.map((s) => (
                        <li key={s} className="mb-1">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-3 border-top border-secondary-subtle d-flex gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('consultation')}
                      className="btn btn-polo-gold btn-sm flex-grow-1"
                    >
                      Request Consultation
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('contact')}
                      className="btn btn-polo-outline btn-sm"
                    >
                      Custom Quote
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="polo-recessed p-4 small" style={{ color: '#a8b5c9' }}>
            <strong className="text-white">Payment &amp; Billing Governance:</strong> Optional online deposit and
            retainer payment layers (Stripe-ready) remain intentionally inactive until explicitly configured and
            authorized by the business owner. Polo Energy never collects or stores raw payment card numbers.
          </div>
        </div>
      </div>
    );
  }

  // ==================== CONSULTATION BOOKING ENGINE ====================
  if (route === 'consultation') {
    const appointmentTypes = [
      'AI Discovery Consultation',
      'AI Strategy Consultation',
      'AI Automation Consultation',
      'Custom Development Consultation',
      'Enterprise AI Consultation',
      'Technical Consultation',
    ];

    return (
      <div className="polo-section-navy py-5">
        <div className="container-xxl">
          <div className="polo-gold-frame p-4 p-lg-5">
            <div className="row g-5">
              <div className="col-lg-5">
                <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
                  CONSULTATION BOOKING SYSTEM
                </div>
                <h1 className="h2 fw-bold text-white mb-3">Schedule Your Executive AI Consultation</h1>
                <p className="small mb-4" style={{ color: '#c4cfdf', lineHeight: 1.65 }}>
                  Real-time slot availability connected directly to our PostgreSQL scheduling engine with automatic
                  double-booking prevention.
                </p>

                <div className="polo-recessed p-4 mb-3">
                  <div className="d-flex align-items-center gap-2 text-white fw-semibold mb-2">
                    <Calendar size={17} style={{ color: '#D6AD58' }} />
                    <span>Select Consultation Date</span>
                  </div>
                  <input
                    type="date"
                    min={tomorrow}
                    className="form-control mb-3"
                    value={bookDate}
                    onChange={(e) => setBookDate(e.target.value)}
                    aria-label="Consultation date"
                  />

                  <div className="small fw-semibold text-white mb-2">
                    Available Time Slots ({bookForm.timezone.replace('_', ' ')})
                  </div>
                  {availableSlots.length === 0 ? (
                    <div className="small text-warning">No slots remaining on this date. Please select another day.</div>
                  ) : (
                    <div className="d-flex flex-wrap gap-2">
                      {availableSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={`btn btn-sm font-mono-tabular ${
                            selectedSlot === slot ? 'btn-polo-gold' : 'btn-outline-light border-secondary-subtle'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                  {bookedSlots.length > 0 && (
                    <div className="small mt-3" style={{ color: '#8f9eb3' }}>
                      Reserved slots excluded automatically: {bookedSlots.join(', ')}
                    </div>
                  )}
                </div>

                <div className="small" style={{ color: '#9ba8bd' }}>
                  Meetings can be conducted virtually or at our Atlanta headquarters (3455 Peachtree Road Northeast,
                  Atlanta, GA 30326).
                </div>
              </div>

              <div className="col-lg-7">
                {bookReceipt ? (
                  <div className="polo-recessed p-4">
                    <div className="small fw-semibold mb-1" style={{ color: '#D6AD58' }}>
                      Consultation Confirmed · Reference #{bookReceipt.id}
                    </div>
                    <h2 className="h4 fw-bold text-white mb-3">{bookReceipt.appointmentType}</h2>
                    <div className="row g-2 small mb-4" style={{ color: '#d0dae8' }}>
                      <div className="col-sm-6">
                        <strong>Date:</strong> {bookReceipt.appointmentDate}
                      </div>
                      <div className="col-sm-6">
                        <strong>Time:</strong> {bookReceipt.timeSlot} ({bookReceipt.timezone})
                      </div>
                      <div className="col-sm-6">
                        <strong>Status:</strong> {bookReceipt.status}
                      </div>
                      <div className="col-sm-6">
                        <strong>Attendee:</strong> {bookReceipt.clientName}
                      </div>
                    </div>
                    <p className="small mb-4" style={{ color: '#9ba8bd' }}>
                      Your appointment is recorded in PostgreSQL and visible in your Client Intelligence Portal when you
                      sign in with {bookReceipt.clientEmail}.
                    </p>
                    <div className="d-flex flex-wrap gap-2">
                      <button type="button" onClick={() => onNavigate('client-portal')} className="btn btn-polo-gold">
                        Manage in Client Portal
                      </button>
                      <button type="button" onClick={() => setBookReceipt(null)} className="btn btn-polo-outline">
                        Book Another Session
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={submitBooking} className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Appointment Type *</label>
                      <select
                        className="form-select"
                        value={bookForm.appointmentType}
                        onChange={(e) => setBookForm({ ...bookForm, appointmentType: e.target.value })}
                      >
                        {appointmentTypes.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Time Zone *</label>
                      <select
                        className="form-select"
                        value={bookForm.timezone}
                        onChange={(e) => setBookForm({ ...bookForm, timezone: e.target.value })}
                      >
                        {[
                          'America/New_York',
                          'America/Chicago',
                          'America/Denver',
                          'America/Los_Angeles',
                          'Europe/London',
                          'UTC',
                        ].map((tz) => (
                          <option key={tz} value={tz}>
                            {tz}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Full Name *</label>
                      <input
                        className="form-control"
                        required
                        value={bookForm.clientName}
                        onChange={(e) => setBookForm({ ...bookForm, clientName: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Business Email *</label>
                      <input
                        type="email"
                        className="form-control"
                        required
                        value={bookForm.clientEmail}
                        onChange={(e) => setBookForm({ ...bookForm, clientEmail: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Company Name</label>
                      <input
                        className="form-control"
                        value={bookForm.companyName}
                        onChange={(e) => setBookForm({ ...bookForm, companyName: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Telephone (Optional)</label>
                      <input
                        className="form-control"
                        value={bookForm.clientPhone}
                        onChange={(e) => setBookForm({ ...bookForm, clientPhone: e.target.value })}
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label">Agenda / Discussion Notes</label>
                      <textarea
                        rows={3}
                        className="form-control"
                        value={bookForm.notes}
                        onChange={(e) => setBookForm({ ...bookForm, notes: e.target.value })}
                        placeholder="Share key objectives, current systems, or target timelines..."
                      />
                    </div>
                    {bookErr && (
                      <div className="col-12">
                        <div className="alert alert-danger small mb-0">{bookErr}</div>
                      </div>
                    )}
                    <div className="col-12 pt-2">
                      <button type="submit" disabled={bookBusy || !selectedSlot} className="btn btn-polo-gold">
                        {bookBusy
                          ? 'Reserving Slot...'
                          : `Confirm ${bookDate} at ${selectedSlot || 'Select Slot'}`}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== LEGAL TEMPLATES VIEWER ====================
  if (route === 'legal') {
    const docKey = param && data.legalTemplates[param] ? param : 'privacy';
    const doc = data.legalTemplates[docKey];
    return (
      <div className="polo-section-navy py-5">
        <div className="container-xxl" style={{ maxWidth: '920px' }}>
          <div className="d-flex flex-wrap gap-2 mb-4">
            {Object.entries(data.legalTemplates).map(([key, val]) => (
              <button
                key={key}
                type="button"
                onClick={() => onNavigate('legal', key)}
                className={`btn btn-sm ${docKey === key ? 'btn-polo-blue' : 'btn-outline-light border-secondary-subtle'}`}
              >
                {val.title.split('(')[0].trim()}
              </button>
            ))}
          </div>
          <div className="polo-gold-frame p-4 p-lg-5">
            <div className="small fw-semibold mb-2" style={{ color: '#F2D49A' }}>
              {doc.updated}
            </div>
            <h1 className="h2 fw-bold text-white mb-4">{doc.title}</h1>
            <div className="d-flex flex-column gap-4">
              {doc.sections.map((sec) => (
                <div key={sec.heading}>
                  <h2 className="h5 fw-bold text-white mb-2">{sec.heading}</h2>
                  <p className="small mb-0" style={{ color: '#c4cfdf', lineHeight: 1.75 }}>
                    {sec.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== CONTACT & ATLANTA HQ ====================
  const s = data.settings;
  return (
    <div className="polo-section-navy py-5">
      <div className="container-xxl">
        <div className="row g-5">
          <div className="col-lg-5">
            <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
              CONTACT &amp; ATLANTA HEADQUARTERS
            </div>
            <h1 className="h2 fw-bold text-white mb-3">Connect With Polo Energy AI Consulting Group</h1>
            <p className="small mb-4" style={{ color: '#c4cfdf', lineHeight: 1.65 }}>
              Reach our consulting architects to scope AI strategy, intelligent agents, custom software, or enterprise
              automation across Atlanta, the United States, and international markets.
            </p>

            <div className="polo-bevel-panel overflow-hidden mb-4">
              <img
                src="/src/assets/images/atlanta_hq_buckhead_1796018098663.jpg"
                alt="3455 Peachtree Road Northeast Atlanta Headquarters"
                referrerPolicy="no-referrer"
                className="w-100 object-fit-cover"
                style={{ height: '190px' }}
              />
              <div className="p-4">
                <div className="d-flex align-items-start gap-2 mb-3">
                  <MapPin size={18} className="flex-shrink-0 mt-1" style={{ color: '#D6AD58' }} />
                  <div>
                    <div className="fw-bold text-white">Polo Energy AI Consulting Group</div>
                    <div className="small" style={{ color: '#c8d3e4' }}>
                      3455 Peachtree Road Northeast
                      <br />
                      Atlanta, Georgia 30326, United States
                    </div>
                  </div>
                </div>

                <a
                  href="https://www.google.com/maps/search/?api=1&query=3455+Peachtree+Road+Northeast+Atlanta+Georgia+30326"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-polo-outline btn-sm d-inline-flex align-items-center gap-2 mb-3"
                >
                  <span>Open Headquarters in Google Maps</span>
                  <ExternalLink size={14} />
                </a>

                <div className="pt-3 border-top border-secondary-subtle small d-flex flex-column gap-2">
                  <div>
                    <strong className="text-white">Telephone: </strong>
                    {s?.mainPhoneConfirmed && s.mainPhone ? (
                      <a href={`tel:${s.mainPhone.replace(/[^+\d]/g, '')}`}>{s.mainPhone}</a>
                    ) : (
                      <span style={{ color: '#9ba8bd' }}>
                        Awaiting owner confirmation in Company Settings before public click-to-call activation.
                      </span>
                    )}
                  </div>
                  <div>
                    <strong className="text-white">Business Email: </strong>
                    {s?.businessEmail ? (
                      <a href={`mailto:${s.businessEmail}`}>{s.businessEmail}</a>
                    ) : (
                      <span style={{ color: '#9ba8bd' }}>Configurable in Admin Settings (none fabricated).</span>
                    )}
                  </div>
                  <div>
                    <strong className="text-white">Business Hours: </strong>
                    <span style={{ color: '#c4cfdf' }}>{s?.businessHours || 'Monday – Friday, 9:00 AM – 6:00 PM EST'}</span>
                  </div>
                </div>
              </div>
            </div>

            <button type="button" onClick={() => onNavigate('consultation')} className="btn btn-polo-blue w-100">
              Schedule a Direct Consultation Slot →
            </button>
          </div>

          <div className="col-lg-7">
            <div className="polo-gold-frame p-4 p-lg-5">
              <h2 className="h4 fw-bold text-white mb-2">Send an Enterprise Inquiry</h2>
              <p className="small mb-4" style={{ color: '#a8b5c9' }}>
                Every inquiry is saved directly to our PostgreSQL CRM with timestamped acknowledgment logging.
              </p>

              <form onSubmit={(e) => submitContact(e, undefined, 'contact')} className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Full Name *</label>
                  <input
                    className="form-control"
                    required
                    value={contactForm.fullName}
                    onChange={(e) => setContactForm({ ...contactForm, fullName: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Company Name</label>
                  <input
                    className="form-control"
                    value={contactForm.companyName}
                    onChange={(e) => setContactForm({ ...contactForm, companyName: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Business Email *</label>
                  <input
                    type="email"
                    className="form-control"
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Telephone</label>
                  <input
                    className="form-control"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Industry</label>
                  <select
                    className="form-select"
                    value={contactForm.industry}
                    onChange={(e) => setContactForm({ ...contactForm, industry: e.target.value })}
                  >
                    {data.industries.map((ind) => (
                      <option key={ind.slug} value={ind.name}>
                        {ind.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label">Service of Interest</label>
                  <select
                    className="form-select"
                    value={contactForm.serviceOfInterest}
                    onChange={(e) => setContactForm({ ...contactForm, serviceOfInterest: e.target.value })}
                  >
                    {data.services.map((svc) => (
                      <option key={svc.slug} value={svc.title}>
                        {svc.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Preferred Contact Method</label>
                  <select
                    className="form-select"
                    value={contactForm.preferredContactMethod}
                    onChange={(e) => setContactForm({ ...contactForm, preferredContactMethod: e.target.value })}
                  >
                    <option value="Email">Email</option>
                    <option value="Phone">Telephone</option>
                    <option value="Video Call">Video Consultation</option>
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Preferred Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={contactForm.preferredDate}
                    onChange={(e) => setContactForm({ ...contactForm, preferredDate: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Preferred Time</label>
                  <input
                    type="time"
                    className="form-control"
                    value={contactForm.preferredTime}
                    onChange={(e) => setContactForm({ ...contactForm, preferredTime: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Project Description &amp; Comments *</label>
                  <textarea
                    rows={4}
                    required
                    className="form-control"
                    value={contactForm.description}
                    onChange={(e) => setContactForm({ ...contactForm, description: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <div className="form-check small">
                    <input
                      id="contact-consent"
                      type="checkbox"
                      className="form-check-input"
                      checked={contactForm.consentGiven}
                      onChange={(e) => setContactForm({ ...contactForm, consentGiven: e.target.checked })}
                      required
                    />
                    <label htmlFor="contact-consent" className="form-check-label" style={{ color: '#a8b5c9' }}>
                      I consent to Polo Energy AI Consulting Group storing and reviewing my inquiry to respond to my
                      request.
                    </label>
                  </div>
                </div>
                {contactMsg && (
                  <div className="col-12">
                    <div className="alert alert-success small mb-0">{contactMsg}</div>
                  </div>
                )}
                {contactErr && (
                  <div className="col-12">
                    <div className="alert alert-danger small mb-0">{contactErr}</div>
                  </div>
                )}
                <div className="col-12 pt-1">
                  <button type="submit" disabled={contactBusy} className="btn btn-polo-gold">
                    {contactBusy ? 'Submitting Inquiry...' : 'Submit Inquiry to Polo Energy'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
