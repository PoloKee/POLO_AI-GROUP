import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronRight, Layers, Shield, Sparkles } from 'lucide-react';
import type { BootstrapData, PageRoute } from '../types/platform';
import { NeuralHeroCanvas } from '../components/NeuralHeroCanvas';

interface HomePageProps {
  data: BootstrapData;
  onNavigate: (route: PageRoute, param?: string) => void;
}

const AUTOMATION_STAGES = [
  {
    step: '01',
    name: 'Customer Request',
    agent: 'Intake Gateway',
    detail: 'Inbound client email, web form, or RFP document arrives with structured validation and consent capture.',
    output: 'Normalized intake payload logged to PostgreSQL CRM (Status: New).',
  },
  {
    step: '02',
    name: 'AI Analysis',
    agent: 'Qualification & Document Agent',
    detail: 'Extracts business problem, industry constraints, software stack, and urgency indicators.',
    output: 'Structured classification JSON + recommended service alignment generated.',
  },
  {
    step: '03',
    name: 'Task Assignment',
    agent: 'Operations Coordinator Agent',
    detail: 'Routes scoping tasks to the right consulting practice, architect, and calendar availability queue.',
    output: 'Lead assigned to Consulting Practice Lead with pre-call discovery brief.',
  },
  {
    step: '04',
    name: 'Processing',
    agent: 'Architecture & Proposal Agent',
    detail: 'Assembles preliminary architecture checklist, integration requirements, and draft proposal structure.',
    output: 'Draft SOW & integration checklist prepared inside Admin Command Center.',
  },
  {
    step: '05',
    name: 'Human Approval',
    agent: 'Authorized Principal Review Gate',
    detail: 'Mandatory human executive review verifies scope, security posture, and commercial terms before release.',
    output: 'Audit-logged staff sign-off recorded (no autonomous commitments).',
  },
  {
    step: '06',
    name: 'Completion',
    agent: 'Client Intelligence Portal Sync',
    detail: 'Approved deliverable published to the client workspace, notification queued, and milestone updated.',
    output: 'Client notified with secure portal access to deliverables and schedule.',
  },
];

const HOME_FAQS = [
  {
    q: 'How is Polo Energy AI Consulting Group different from a standard chatbot agency?',
    a: 'We engineer full-stack enterprise AI operations: single-agent and multi-agent systems, custom AI web and internal software, deep CRM/ERP integrations, security governance, and client portals backed by production relational databases.',
  },
  {
    q: 'Do you serve businesses outside of Atlanta, Georgia?',
    a: 'Yes. Our headquarters is located at 3455 Peachtree Road Northeast in Buckhead, Atlanta, and we serve enterprise and mid-market organizations across the United States and internationally.',
  },
  {
    q: 'Are the AI Readiness Assessment and ROI Calculator binding consulting audits?',
    a: 'No. Both tools provide transparent, automated preliminary guidance to help executive teams frame opportunities. Formal architectural audits, security reviews, and commercial pricing are established through direct consultation.',
  },
  {
    q: 'How do you protect proprietary company data when building AI systems?',
    a: 'We enforce server-side API key isolation, parameterized relational queries, strict role-based access control (RBAC), audit logging, and human approval checkpoints so AI never independently authorizes payments or modifies critical records.',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ data, onNavigate }) => {
  const [scannerIndustry, setScannerIndustry] = useState('Professional Services');
  const [scannerChallenge, setScannerChallenge] = useState(
    'Our team spends over 40 hours per week manually reviewing client intake documents, preparing proposals, and updating CRM spreadsheets.',
  );
  const [scannerLoading, setScannerLoading] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [scannerResult, setScannerResult] = useState<any | null>(null);

  const [activeStage, setActiveStage] = useState(0);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState<string | null>(null);
  const [newsletterErr, setNewsletterErr] = useState<string | null>(null);

  const runScanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setScannerError(null);
    setScannerLoading(true);
    try {
      const res = await fetch('/api/ai/opportunity-scanner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ industry: scannerIndustry, challenge: scannerChallenge }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to generate opportunity scan.');
      setScannerResult(json.result);
    } catch (err: any) {
      setScannerError(err?.message || 'Unable to analyze challenge right now.');
    } finally {
      setScannerLoading(false);
    }
  };

  const submitNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterErr(null);
    setNewsletterMsg(null);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail, consentGiven: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Subscription failed.');
      setNewsletterMsg(json.message);
      setNewsletterEmail('');
    } catch (err: any) {
      setNewsletterErr(err?.message || 'Unable to subscribe.');
    }
  };

  return (
    <div>
      {/* 1. CINEMATIC 3D HERO SECTION */}
      <section className="polo-section-navy polo-bg-grid border-bottom border-secondary-subtle py-5">
        <div className="container-xxl py-lg-5">
          <div className="row align-items-center g-5">
            <div className="col-lg-7">
              <div className="small fw-semibold mb-3" style={{ color: '#D6AD58', letterSpacing: '0.12em' }}>
                POLO ENERGY AI CONSULTING GROUP · ATLANTA, GEORGIA
              </div>
              <h1
                className="fw-bold text-white mb-4"
                style={{ fontSize: 'clamp(2.35rem, 4.3vw, 3.85rem)', lineHeight: 1.08, letterSpacing: '-0.02em' }}
              >
                The Future of Business Is{' '}
                <span className="polo-text-gold">Intelligent.</span>
              </h1>
              <p className="lead mb-4" style={{ color: '#c8d3e4', maxWidth: '60ch', lineHeight: 1.65 }}>
                Polo Energy AI Consulting Group helps businesses harness artificial intelligence to automate operations,
                develop intelligent software, improve decision-making, and create extraordinary competitive advantages.
              </p>
              <p className="small mb-4" style={{ color: '#9ba8bd' }}>
                We Don&apos;t Just Introduce Businesses to AI. We Engineer Their AI-Powered Future.
              </p>

              <div className="d-flex flex-wrap align-items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="btn btn-polo-gold d-inline-flex align-items-center gap-2"
                >
                  <span>Explore Our AI Solutions</span>
                  <ArrowRight size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('consultation')}
                  className="btn btn-polo-blue"
                >
                  Schedule a Consultation
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('innovation-center')}
                  className="btn btn-polo-outline"
                >
                  Request Your AI Assessment
                </button>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="polo-gold-frame overflow-hidden position-relative" style={{ height: '460px' }}>
                <NeuralHeroCanvas />
                <div
                  className="position-absolute bottom-0 start-0 end-0 px-4 py-3 d-flex justify-content-between align-items-center"
                  style={{
                    background: 'linear-gradient(180deg, transparent 0%, rgba(7,20,38,0.92) 45%)',
                  }}
                >
                  <div className="small text-white fw-semibold">Intelligence. Innovation. Transformation.</div>
                  <button
                    type="button"
                    onClick={() => onNavigate('innovation-center')}
                    className="btn btn-link p-0 text-decoration-none small"
                    style={{ color: '#F2D49A' }}
                  >
                    Enter Innovation Center →
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Grounded Platform Scope Strip (below hero split) */}
          <div className="row g-3 mt-5 pt-3 border-top border-secondary-subtle">
            {[
              { metric: '12', label: 'Enterprise AI Practice Areas', sub: 'Strategy to Managed AI Ops' },
              { metric: '20', label: 'Industry Solution Blueprints', sub: 'Regulated & Commercial Sectors' },
              { metric: '8', label: 'Specialized AI Agent Labs', sub: 'Interactive Innovation Center' },
              { metric: 'Atlanta', label: 'Buckhead Headquarters', sub: '3455 Peachtree Road NE · US & Global' },
            ].map((item) => (
              <div className="col-6 col-lg-3" key={item.label}>
                <div className="polo-bevel-panel p-3 h-100">
                  <div className="font-mono-tabular fw-bold fs-3 polo-text-gold">{item.metric}</div>
                  <div className="text-white fw-semibold small mt-1">{item.label}</div>
                  <div className="small mt-1" style={{ color: '#8f9eb3', fontSize: '0.78rem' }}>
                    {item.sub}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. PROMINENT INTERACTIVE SECTION: WHAT COULD AI DO FOR YOUR BUSINESS? */}
      <section className="py-5 border-bottom border-secondary-subtle" style={{ backgroundColor: '#090e18' }}>
        <div className="container-xxl py-4">
          <div className="polo-gold-frame p-4 p-lg-5">
            <div className="row g-5 align-items-start">
              <div className="col-lg-5">
                <div className="small fw-semibold mb-2" style={{ color: '#8BC8FF' }}>
                  AI Business Opportunity Scanner
                </div>
                <h2 className="h2 fw-bold mb-3">What Could AI Do For Your Business?</h2>
                <p className="mb-4" style={{ color: '#b8c5d9', lineHeight: 1.65 }}>
                  Select your industry and describe an operational bottleneck. Our live AI Architect generates a
                  structured preliminary opportunity assessment mapping real Polo Energy workflows and next steps.
                </p>

                <form onSubmit={runScanner} className="d-flex flex-column gap-3">
                  <div>
                    <label htmlFor="home-scanner-industry" className="form-label">
                      Industry Sector
                    </label>
                    <select
                      id="home-scanner-industry"
                      className="form-select"
                      value={scannerIndustry}
                      onChange={(e) => setScannerIndustry(e.target.value)}
                    >
                      {data.industries.map((ind) => (
                        <option key={ind.slug} value={ind.name}>
                          {ind.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="home-scanner-challenge" className="form-label">
                      Primary Business Challenge or Manual Bottleneck
                    </label>
                    <textarea
                      id="home-scanner-challenge"
                      rows={4}
                      className="form-control"
                      value={scannerChallenge}
                      onChange={(e) => setScannerChallenge(e.target.value)}
                      required
                    />
                  </div>

                  <div className="d-flex flex-wrap gap-2">
                    <button type="submit" disabled={scannerLoading} className="btn btn-polo-gold d-inline-flex align-items-center gap-2">
                      <Sparkles size={16} />
                      <span>{scannerLoading ? 'Analyzing Opportunity...' : 'Generate Preliminary Assessment'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('innovation-center')}
                      className="btn btn-polo-outline"
                    >
                      Full Transformation Blueprint
                    </button>
                  </div>
                  {scannerError && <div className="alert alert-danger py-2 small mb-0">{scannerError}</div>}
                </form>
              </div>

              <div className="col-lg-7">
                {scannerResult ? (
                  <div className="polo-recessed p-4">
                    <div className="small fw-semibold mb-1" style={{ color: '#D6AD58' }}>
                      Preliminary AI Opportunity Assessment · {scannerIndustry}
                    </div>
                    <h3 className="h4 fw-bold text-white mb-2">{scannerResult.headline}</h3>
                    <p className="small mb-4" style={{ color: '#c8d3e4', lineHeight: 1.65 }}>
                      {scannerResult.summary}
                    </p>

                    <div className="row g-3 mb-4">
                      {(scannerResult.potentialSolutions || []).map((sol: any, idx: number) => (
                        <div className="col-md-6" key={idx}>
                          <div className="polo-bevel-panel p-3 h-100">
                            <div className="fw-semibold text-white small mb-1">{sol.title}</div>
                            <div className="small mb-2" style={{ color: '#9fb0c8', fontSize: '0.82rem' }}>
                              {sol.mechanism}
                            </div>
                            <div className="small" style={{ color: '#8BC8FF', fontSize: '0.8rem' }}>
                              Outcome: {sol.expectedOperationalBenefit}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="row g-3 mb-3">
                      <div className="col-md-6">
                        <div className="small fw-semibold text-white mb-2">Recommended Polo Energy Services</div>
                        <ul className="small ps-3 mb-0" style={{ color: '#c8d3e4' }}>
                          {(scannerResult.recommendedServices || []).map((s: string, i: number) => (
                            <li key={i} className="mb-1">
                              {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="col-md-6">
                        <div className="small fw-semibold text-white mb-2">Implementation Considerations</div>
                        <ul className="small ps-3 mb-0" style={{ color: '#c8d3e4' }}>
                          {(scannerResult.implementationConsiderations || []).map((c: string, i: number) => (
                            <li key={i} className="mb-1">
                              {c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="pt-3 border-top border-secondary-subtle d-flex flex-wrap justify-content-between align-items-center gap-2">
                      <span style={{ fontSize: '0.76rem', color: '#8f9eb3' }}>
                        {scannerResult.disclaimer ||
                          'Automated preliminary guidance only. Schedule a formal consultation for verified architecture and commercial scoping.'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('consultation')}
                        className="btn btn-sm btn-polo-blue"
                      >
                        Discuss With an Architect
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="polo-recessed p-4 h-100 d-flex flex-column justify-content-between">
                    <div>
                      <img
                        src="/src/assets/images/innovation_command_center_1796018098488.jpg"
                        alt="Polo Energy AI Innovation Command Center"
                        referrerPolicy="no-referrer"
                        className="w-100 rounded-3 mb-4 object-fit-cover"
                        style={{ height: '240px' }}
                      />
                      <h3 className="h5 fw-bold text-white mb-2">Experience Enterprise AI Before You Commit</h3>
                      <p className="small mb-3" style={{ color: '#b8c5d9', lineHeight: 1.65 }}>
                        Run the live Opportunity Scanner on the left, or step directly inside the Polo Energy AI
                        Innovation Center to test our 8 Specialized Agents, AI Document Intelligence Lab, Enterprise
                        Readiness Blueprint, and ROI Intelligence Calculator.
                      </p>
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('innovation-center')}
                        className="btn btn-polo-blue btn-sm"
                      >
                        Launch Innovation Center
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('build-ai')}
                        className="btn btn-polo-outline btn-sm"
                      >
                        Scope a Custom AI Application
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. COMPANY INTRODUCTION & ATLANTA HEADQUARTERS */}
      <section className="py-5 border-bottom border-secondary-subtle">
        <div className="container-xxl py-4">
          <div className="row g-5 align-items-center">
            <div className="col-lg-6">
              <div className="rounded-4 overflow-hidden border border-secondary-subtle">
                <img
                  src="/src/assets/images/atlanta_hq_buckhead_1796018098663.jpg"
                  alt="Polo Energy AI Consulting Group Headquarters on Peachtree Road in Atlanta, Georgia"
                  referrerPolicy="no-referrer"
                  className="w-100 object-fit-cover"
                  style={{ height: '380px' }}
                />
              </div>
            </div>
            <div className="col-lg-6">
              <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
                From AI Strategy to Full-Scale Implementation
              </div>
              <h2 className="h2 fw-bold mb-3">
                Headquartered in Buckhead, Atlanta. Engineered for National &amp; Global Enterprise Scale.
              </h2>
              <p className="mb-3" style={{ color: '#c4cfdf', lineHeight: 1.7 }}>
                Located at 3455 Peachtree Road Northeast in Atlanta, Georgia, Polo Energy AI Consulting Group unites
                executive AI strategists, principal software architects, multi-agent engineers, and security specialists
                to deliver complete operational transformation.
              </p>
              <p className="mb-4" style={{ color: '#9ba8bd', lineHeight: 1.7 }}>
                Every system we build is anchored on real full-stack engineering: structured relational databases,
                role-based security boundaries, human-in-the-loop approval gates, and transparent business economics.
              </p>
              <div className="row g-3 mb-4">
                {[
                  'Your Vision. Our Intelligence. Your Competitive Advantage.',
                  'Single-agent and coordinated multi-agent operations.',
                  'Zero black-box hype: transparent ROI assumptions and human governance.',
                  'Unified Client Intelligence Portal for deliverables and support.',
                ].map((line) => (
                  <div className="col-sm-6 d-flex align-items-start gap-2 small" key={line}>
                    <CheckCircle2 size={16} className="flex-shrink-0 mt-1" style={{ color: '#D6AD58' }} />
                    <span style={{ color: '#d8dfea' }}>{line}</span>
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => onNavigate('about')} className="btn btn-polo-outline">
                Explore Company &amp; Mission
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CORE AI SERVICES SHOWCASE */}
      <section className="py-5 border-bottom border-secondary-subtle" style={{ backgroundColor: '#07101f' }}>
        <div className="container-xxl py-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-5">
            <div>
              <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
                Complete 12-Practice Enterprise Catalog
              </div>
              <h2 className="h2 fw-bold mb-0">Core AI Consulting &amp; Engineering Services</h2>
            </div>
            <button type="button" onClick={() => onNavigate('services')} className="btn btn-polo-outline">
              View All 12 Services
            </button>
          </div>

          <div className="row g-4">
            {data.services.slice(0, 6).map((service, idx) => (
              <div className={idx < 2 ? 'col-lg-6' : 'col-md-6 col-lg-3'} key={service.slug}>
                <div className="polo-bevel-panel polo-bevel-interactive p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="font-mono-tabular small mb-2" style={{ color: '#D6AD58' }}>
                      {service.numberLabel}.
                    </div>
                    <h3 className="h5 fw-bold text-white mb-2">{service.title}</h3>
                    <p className="small mb-3" style={{ color: '#b5c2d6', lineHeight: 1.6 }}>
                      {service.shortDescription}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('service-detail', service.slug)}
                    className="btn btn-link p-0 text-decoration-none d-inline-flex align-items-center gap-1 small fw-semibold"
                    style={{ color: '#8BC8FF' }}
                  >
                    <span>Explore Service Blueprint</span>
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. LIVE INTERACTIVE 6-STAGE AI AUTOMATION WORKFLOW DEMONSTRATION */}
      <section className="py-5 border-bottom border-secondary-subtle">
        <div className="container-xxl py-4">
          <div className="row g-5 align-items-center">
            <div className="col-lg-5">
              <div className="small fw-semibold mb-2" style={{ color: '#8BC8FF' }}>
                Polo Energy AI Command Center Preview
              </div>
              <h2 className="h2 fw-bold mb-3">Inspect How Multi-Agent Automation Operates</h2>
              <p className="mb-4" style={{ color: '#b8c5d9', lineHeight: 1.65 }}>
                Click any stage in the pipeline to inspect how Polo Energy orchestrates specialized agents while
                enforcing deterministic validation and mandatory human approval before completion.
              </p>
              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('innovation-center')}
                  className="btn btn-polo-gold"
                >
                  Open Live AI Command Center
                </button>
                <button type="button" onClick={() => onNavigate('build-ai')} className="btn btn-polo-outline">
                  Build Your Own AI Solution
                </button>
              </div>
            </div>

            <div className="col-lg-7">
              <div className="polo-bevel-panel p-4">
                <div className="d-flex flex-wrap gap-2 mb-4">
                  {AUTOMATION_STAGES.map((stage, idx) => (
                    <button
                      key={stage.step}
                      type="button"
                      onClick={() => setActiveStage(idx)}
                      className={`btn btn-sm ${activeStage === idx ? 'btn-polo-blue' : 'btn-outline-light border-secondary-subtle'}`}
                      style={{ fontSize: '0.82rem' }}
                    >
                      {stage.step}. {stage.name}
                    </button>
                  ))}
                </div>

                <div className="polo-recessed p-4">
                  <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                    <div className="fw-bold text-white fs-5">
                      Stage {AUTOMATION_STAGES[activeStage].step}: {AUTOMATION_STAGES[activeStage].name}
                    </div>
                    <span className="font-mono-tabular small" style={{ color: '#F2D49A' }}>
                      {AUTOMATION_STAGES[activeStage].agent}
                    </span>
                  </div>
                  <p className="mb-3" style={{ color: '#c4cfdf', lineHeight: 1.65 }}>
                    {AUTOMATION_STAGES[activeStage].detail}
                  </p>
                  <div className="pt-3 border-top border-secondary-subtle small">
                    <span className="fw-semibold" style={{ color: '#8BC8FF' }}>
                      Verified System Output:{' '}
                    </span>
                    <span style={{ color: '#d8dfea' }}>{AUTOMATION_STAGES[activeStage].output}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. INDUSTRY SOLUTIONS + IMPLEMENTATION METHODOLOGY */}
      <section className="py-5 border-bottom border-secondary-subtle" style={{ backgroundColor: '#090e18' }}>
        <div className="container-xxl py-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-4">
            <div>
              <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
                20 Dedicated Industry Architectures
              </div>
              <h2 className="h2 fw-bold mb-0">Engineered for Regulated &amp; High-Growth Sectors</h2>
            </div>
            <button type="button" onClick={() => onNavigate('industries')} className="btn btn-polo-outline">
              Explore All 20 Industries
            </button>
          </div>

          <div className="row g-3 mb-5">
            {data.industries.slice(0, 8).map((ind) => (
              <div className="col-sm-6 col-lg-3" key={ind.slug}>
                <button
                  type="button"
                  onClick={() => onNavigate('industry-detail', ind.slug)}
                  className="polo-bevel-panel polo-bevel-interactive p-3 w-100 h-100 text-start border-0"
                >
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="fw-semibold text-white">{ind.name}</span>
                    <ChevronRight size={15} style={{ color: '#D6AD58' }} />
                  </div>
                  <div className="small" style={{ color: '#9ba8bd', fontSize: '0.8rem' }}>
                    {ind.regulated ? 'Regulated Compliance Architecture' : 'Operational AI Architecture'}
                  </div>
                </button>
              </div>
            ))}
          </div>

          {/* 4-Phase Methodology */}
          <div className="pt-4 border-top border-secondary-subtle">
            <h3 className="h4 fw-bold text-white mb-4">Our 4-Phase Enterprise Implementation Methodology</h3>
            <div className="row g-4">
              {[
                {
                  num: '01',
                  title: 'Executive Discovery & Readiness Audit',
                  body: 'Workflow bottleneck analysis, data/security boundary mapping, and conservative ROI modeling.',
                },
                {
                  num: '02',
                  title: 'Solution & Governance Architecture',
                  body: 'Relational schema design, model & tool selection, RBAC permission boundaries, and approval checkpoints.',
                },
                {
                  num: '03',
                  title: 'Full-Stack Engineering & Integration',
                  body: 'Production TypeScript/PostgreSQL builds, API connectors into existing CRM/ERP systems, and agent evaluation.',
                },
                {
                  num: '04',
                  title: 'Deployment, Enablement & Managed Ops',
                  body: 'Controlled rollout, team training workshops, Client Intelligence Portal tracking, and ongoing optimization.',
                },
              ].map((m) => (
                <div className="col-md-6 col-lg-3" key={m.num}>
                  <div className="polo-recessed p-4 h-100">
                    <div className="font-mono-tabular fw-bold mb-2" style={{ color: '#8BC8FF' }}>
                      Phase {m.num}
                    </div>
                    <h4 className="h6 fw-bold text-white mb-2">{m.title}</h4>
                    <p className="small mb-0" style={{ color: '#a8b5c9', lineHeight: 1.6 }}>
                      {m.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. FEATURED CASE STUDIES (DEMONSTRATION SCENARIOS) & TECHNOLOGY ECOSYSTEM */}
      <section className="py-5 border-bottom border-secondary-subtle">
        <div className="container-xxl py-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-4">
            <div>
              <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
                Architectural Proof &amp; Demonstration Scenarios
              </div>
              <h2 className="h2 fw-bold mb-1">Featured Implementation Scenarios</h2>
              <p className="small mb-0" style={{ color: '#9ba8bd' }}>
                Clearly labeled architectural demonstration scenarios. Authorized client results are published only with
                verified written client consent.
              </p>
            </div>
            <button type="button" onClick={() => onNavigate('case-studies')} className="btn btn-polo-outline">
              View Scenario Library
            </button>
          </div>

          <div className="row g-4 mb-5">
            {data.caseStudies.slice(0, 3).map((cs) => (
              <div className="col-lg-4" key={cs.slug}>
                <div className="polo-bevel-panel p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="small mb-2" style={{ color: '#8BC8FF' }}>
                      {cs.industry} · {cs.isDemonstrationScenario ? 'Demonstration Scenario' : 'Authorized Client Study'}
                    </div>
                    <h3 className="h5 fw-bold text-white mb-2">{cs.title}</h3>
                    <p className="small mb-3" style={{ color: '#b5c2d6', lineHeight: 1.6 }}>
                      {cs.proposedSolution}
                    </p>
                  </div>
                  <div className="pt-3 border-top border-secondary-subtle d-flex justify-content-between align-items-center small">
                    <span style={{ color: '#9ba8bd' }}>{cs.duration}</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('case-studies')}
                      className="btn btn-link p-0 text-decoration-none small"
                      style={{ color: '#F2D49A' }}
                    >
                      Inspect Architecture →
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Technology Ecosystem */}
          <div className="polo-recessed p-4">
            <div className="row align-items-center g-3">
              <div className="col-lg-4">
                <div className="d-flex align-items-center gap-2 text-white fw-semibold mb-1">
                  <Layers size={18} style={{ color: '#D6AD58' }} />
                  <span>Production Technology Ecosystem</span>
                </div>
                <div className="small" style={{ color: '#9ba8bd' }}>
                  Open, maintainable enterprise stacks—no brittle no-code lock-in.
                </div>
              </div>
              <div className="col-lg-8 d-flex flex-wrap gap-4 small fw-medium" style={{ color: '#d8dfea' }}>
                {[
                  'Gemini Enterprise Models',
                  'PostgreSQL & Drizzle ORM',
                  'TypeScript & Node.js',
                  'Bootstrap 5.3 & React',
                  'Firebase Enterprise Auth & RBAC',
                  'Secure REST & Webhook APIs',
                ].map((tech) => (
                  <span key={tech} className="d-inline-flex align-items-center gap-2">
                    <Shield size={14} style={{ color: '#3478F6' }} />
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FREQUENTLY ASKED QUESTIONS & NEWSLETTER / CONSULTATION CTA */}
      <section className="py-5" style={{ backgroundColor: '#07101f' }}>
        <div className="container-xxl py-4">
          <div className="row g-5">
            <div className="col-lg-7">
              <div className="small fw-semibold mb-2" style={{ color: '#D6AD58' }}>
                Executive Questions
              </div>
              <h2 className="h3 fw-bold mb-4">Frequently Asked Questions</h2>
              <div className="accordion" id="homeFaqAccordion">
                {HOME_FAQS.map((item, idx) => (
                  <div className="accordion-item" key={item.q}>
                    <h3 className="accordion-header">
                      <button
                        type="button"
                        className={`accordion-button ${openFaq === idx ? '' : 'collapsed'}`}
                        onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                        aria-expanded={openFaq === idx}
                      >
                        {item.q}
                      </button>
                    </h3>
                    {openFaq === idx && <div className="accordion-body small">{item.a}</div>}
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-5 d-flex flex-column gap-4">
              <div className="polo-gold-frame p-4">
                <h3 className="h4 fw-bold text-white mb-2">Ready to Engineer Your AI-Powered Future?</h3>
                <p className="small mb-4" style={{ color: '#c4cfdf', lineHeight: 1.65 }}>
                  Book a structured executive consultation with our Atlanta consulting team or launch a custom AI
                  project scope directly in our solutions studio.
                </p>
                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('consultation')}
                    className="btn btn-polo-gold"
                  >
                    Schedule a Consultation
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('build-ai')}
                    className="btn btn-polo-outline"
                  >
                    Build Your Own AI
                  </button>
                </div>
              </div>

              <div className="polo-bevel-panel p-4">
                <h3 className="h5 fw-bold text-white mb-2">Executive AI Briefings Newsletter</h3>
                <p className="small mb-3" style={{ color: '#9ba8bd' }}>
                  Receive practical architectural insights on multi-agent systems, workflow automation, and AI governance.
                </p>
                <form onSubmit={submitNewsletter} className="d-flex gap-2">
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Enter business email"
                    className="form-control"
                    aria-label="Business email for newsletter"
                  />
                  <button type="submit" className="btn btn-polo-blue">
                    Subscribe
                  </button>
                </form>
                {newsletterMsg && <div className="small mt-2 text-success">{newsletterMsg}</div>}
                {newsletterErr && <div className="small mt-2 text-danger">{newsletterErr}</div>}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
