import React, { useState } from 'react';
import { Bot, Calculator, ClipboardCheck, Cpu, FileSearch, Network, Play, Sparkles } from 'lucide-react';
import type { BootstrapData, PageRoute } from '../types/platform';

interface InnovationCenterProps {
  data: BootstrapData;
  onNavigate: (route: PageRoute, param?: string) => void;
}

type LabTab = 'command' | 'agents' | 'documents' | 'assessment' | 'roi' | 'architect';

const COMMAND_WORKFLOW = [
  { agent: 'Intake Triage Agent', phase: 'Customer Request -> AI Analysis', detail: 'Validates payload, identifies industry compliance constraints, and extracts core operational goals.' },
  { agent: 'Document Intelligence Agent', phase: 'Data Extraction & Context', detail: 'Parses attached requirements, extracts structured technical dependencies, and flags ambiguities.' },
  { agent: 'Operations Coordinator Agent', phase: 'Task Assignment & Routing', detail: 'Matches tasks to Consulting Architects, Automation Engineers, and Security Governance reviewers.' },
  { agent: 'Architecture Synthesis Agent', phase: 'Processing & Draft Assembly', detail: 'Prepares technical integration checklist, relational data blueprint, and timeline range.' },
  { agent: 'Authorized Principal Reviewer', phase: 'Human Approval Gate', detail: 'Mandatory human verification ensures accuracy, security posture, and commercial compliance.' },
  { agent: 'Client Portal Delivery Sync', phase: 'Completion & Audit Log', detail: 'Publishes verified deliverables to Client Intelligence Portal and records immutable audit entry.' },
];

export const InnovationCenterPage: React.FC<InnovationCenterProps> = ({ data, onNavigate }) => {
  const [activeTab, setActiveTab] = useState<LabTab>('command');

  // 1. Command Center interactive step
  const [cmdStep, setCmdStep] = useState(0);
  const [cmdRunning, setCmdRunning] = useState(false);

  // 2. Agent Lab state
  const [selectedAgentId, setSelectedAgentId] = useState(data.specializedAgents[0]?.id || 'research-agent');
  const currentAgent = data.specializedAgents.find((a) => a.id === selectedAgentId) || data.specializedAgents[0];
  const [agentScenario, setAgentScenario] = useState(currentAgent?.samplePrompt || '');
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentResult, setAgentResult] = useState<any | null>(null);

  // 3. Document Intelligence state
  const [selectedDocId, setSelectedDocId] = useState(data.sampleDocuments[0]?.id || 'sample-rfp');
  const currentDoc = data.sampleDocuments.find((d) => d.id === selectedDocId) || data.sampleDocuments[0];
  const [docText, setDocText] = useState(currentDoc?.content || '');
  const [docQuery, setDocQuery] = useState('Extract key financial obligations, timelines, and top operational risks.');
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docResult, setDocResult] = useState<any | null>(null);

  // 4. AI Readiness Assessment & Transformation Blueprint state
  const [assessForm, setAssessForm] = useState({
    companyName: '',
    industry: 'Professional Services',
    businessSize: '25-100 employees',
    currentTechnology: 'CRM, Cloud Email, Spreadsheets, Accounting Software',
    operationalChallenges: '',
    existingAutomation: 'Basic email templates and manual spreadsheets',
    aiExperience: 'Exploratory — evaluating structured business implementation',
    desiredOutcomes: 'Reduce manual administrative hours, speed up client delivery, improve data visibility',
    budgetRange: '$25,000 - $75,000',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
  });
  const [assessLoading, setAssessLoading] = useState(false);
  const [assessError, setAssessError] = useState<string | null>(null);
  const [savedAssessment, setSavedAssessment] = useState<any | null>(null);

  // 5. AI ROI Calculator state
  const [roiInput, setRoiInput] = useState({
    companyName: '',
    contactEmail: '',
    hoursPerWeek: 45,
    hourlyCost: 55,
    monthlyTasks: 600,
    automationPotentialPct: 50,
  });
  const [roiSavedId, setRoiSavedId] = useState<number | null>(null);
  const [roiSaving, setRoiSaving] = useState(false);

  // 6. AI Integration Architect / Solution Explorer state
  const [archIndustry, setArchIndustry] = useState('Healthcare');
  const [archStack, setArchStack] = useState('Salesforce CRM, QuickBooks, Microsoft 365, internal PostgreSQL database');
  const [archChallenge, setArchChallenge] = useState('We want to connect AI document extraction and automated client updates directly into our CRM and billing software without breaking security policies.');
  const [archLoading, setArchLoading] = useState(false);
  const [archResult, setArchResult] = useState<any | null>(null);
  const [archError, setArchError] = useState<string | null>(null);

  const monthlyHoursBaseline = Math.round(roiInput.hoursPerWeek * 4.33);
  const monthlyHoursSaved = Math.round(monthlyHoursBaseline * (roiInput.automationPotentialPct / 100));
  const monthlyOpportunity = monthlyHoursSaved * roiInput.hourlyCost;
  const annualOpportunity = monthlyOpportunity * 12;

  const runCommandSequence = () => {
    setCmdRunning(true);
    setCmdStep(0);
    COMMAND_WORKFLOW.forEach((_, idx) => {
      window.setTimeout(() => {
        setCmdStep(idx);
        if (idx === COMMAND_WORKFLOW.length - 1) setCmdRunning(false);
      }, idx * 650);
    });
  };

  const handleRunAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setAgentError(null);
    setAgentLoading(true);
    try {
      const res = await fetch('/api/ai/agent-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: selectedAgentId, scenario: agentScenario }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Agent execution failed.');
      setAgentResult(json.demo);
    } catch (err: any) {
      setAgentError(err?.message || 'Unable to run AI agent demo.');
    } finally {
      setAgentLoading(false);
    }
  };

  const handleRunDocIntel = async (e: React.FormEvent) => {
    e.preventDefault();
    setDocError(null);
    setDocLoading(true);
    try {
      const res = await fetch('/api/ai/document-intelligence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentTitle: currentDoc?.title || 'Demonstration Document',
          documentText: docText,
          query: docQuery,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Document analysis failed.');
      setDocResult(json.result);
    } catch (err: any) {
      setDocError(err?.message || 'Unable to analyze document.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleSubmitAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssessError(null);
    setAssessLoading(true);
    try {
      const res = await fetch('/api/ai/assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(assessForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Assessment generation failed.');
      setSavedAssessment(json.assessment);
    } catch (err: any) {
      setAssessError(err?.message || 'Unable to complete AI Readiness Assessment.');
    } finally {
      setAssessLoading(false);
    }
  };

  const handleSaveRoi = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoiSaving(true);
    try {
      const res = await fetch('/api/roi-calculator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roiInput),
      });
      const json = await res.json();
      if (res.ok && json.calculation?.id) {
        setRoiSavedId(json.calculation.id);
      }
    } finally {
      setRoiSaving(false);
    }
  };

  const handleRunArchitect = async (e: React.FormEvent) => {
    e.preventDefault();
    setArchError(null);
    setArchLoading(true);
    try {
      const res = await fetch('/api/ai/opportunity-scanner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          industry: archIndustry,
          challenge: `Current Software Stack: ${archStack}. Integration & Solution Goal: ${archChallenge}`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to generate integration plan.');
      setArchResult(json.result);
    } catch (err: any) {
      setArchError(err?.message || 'Integration architect unavailable.');
    } finally {
      setArchLoading(false);
    }
  };

  return (
    <div className="polo-section-navy py-5">
      <div className="container-xxl">
        {/* Header */}
        <div className="row align-items-end g-4 mb-4 pb-4 border-bottom border-secondary-subtle">
          <div className="col-lg-8">
            <div className="small fw-semibold mb-2" style={{ color: '#D6AD58', letterSpacing: '0.1em' }}>
              POLO ENERGY AI INNOVATION CENTER
            </div>
            <h1 className="h1 fw-bold mb-2">Interactive Enterprise AI Laboratories</h1>
            <p className="mb-0" style={{ color: '#b8c5d9', maxWidth: '72ch' }}>
              Experience real server-side AI workflows, test all 8 specialized enterprise agents, analyze demonstration
              documents, generate a persisted AI Business Transformation Blueprint, and model transparent automation ROI.
            </p>
          </div>
          <div className="col-lg-4 text-lg-end">
            <button type="button" onClick={() => onNavigate('build-ai')} className="btn btn-polo-gold">
              Build Your Own AI Solution
            </button>
          </div>
        </div>

        {/* Interactive Lab Tabs */}
        <div className="d-flex flex-wrap gap-2 mb-4" role="tablist" aria-label="AI Innovation Center Modules">
          {[
            { id: 'command', label: 'AI Command Center', icon: Cpu },
            { id: 'agents', label: 'AI Agent Lab (8)', icon: Bot },
            { id: 'documents', label: 'Document Intelligence', icon: FileSearch },
            { id: 'assessment', label: 'AI Readiness Blueprint', icon: ClipboardCheck },
            { id: 'roi', label: 'AI ROI Calculator', icon: Calculator },
            { id: 'architect', label: 'Integration Architect', icon: Network },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id as LabTab)}
                className={`btn d-inline-flex align-items-center gap-2 ${
                  active ? 'btn-polo-blue' : 'btn-outline-light border-secondary-subtle'
                }`}
                style={{ fontSize: '0.88rem' }}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: AI COMMAND CENTER & AUTOMATION WORKFLOW */}
        {activeTab === 'command' && (
          <div className="polo-gold-frame p-4 p-lg-5">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
              <div>
                <h2 className="h3 fw-bold mb-1">Polo Energy AI Command Center</h2>
                <p className="small mb-0" style={{ color: '#9ba8bd' }}>
                  Interactive multi-agent coordination demonstration: Customer Request → AI Analysis → Task Assignment →
                  Processing → Human Approval → Completion.
                </p>
              </div>
              <button
                type="button"
                disabled={cmdRunning}
                onClick={runCommandSequence}
                className="btn btn-polo-gold d-inline-flex align-items-center gap-2"
              >
                <Play size={16} />
                <span>{cmdRunning ? 'Orchestrating Agents...' : 'Run Coordinated Workflow'}</span>
              </button>
            </div>

            <div className="row g-3">
              {COMMAND_WORKFLOW.map((item, idx) => {
                const isActive = idx === cmdStep;
                const isDone = idx < cmdStep;
                return (
                  <div className="col-md-6 col-lg-4" key={item.agent}>
                    <button
                      type="button"
                      onClick={() => setCmdStep(idx)}
                      className="w-100 h-100 text-start p-4 rounded-3 border"
                      style={{
                        backgroundColor: isActive ? 'rgba(52, 120, 246, 0.16)' : 'rgba(10, 16, 28, 0.85)',
                        borderColor: isActive
                          ? '#3478F6'
                          : isDone
                            ? 'rgba(214, 173, 88, 0.5)'
                            : 'rgba(216, 223, 234, 0.12)',
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="font-mono-tabular small" style={{ color: '#F2D49A' }}>
                          Step 0{idx + 1}
                        </span>
                        <span className="small" style={{ color: isActive ? '#8BC8FF' : isDone ? '#D6AD58' : '#7c8aa3' }}>
                          {isActive ? 'Active' : isDone ? 'Completed' : 'Queued'}
                        </span>
                      </div>
                      <div className="fw-bold text-white mb-1">{item.agent}</div>
                      <div className="small mb-2" style={{ color: '#8BC8FF', fontSize: '0.8rem' }}>
                        {item.phase}
                      </div>
                      <p className="small mb-0" style={{ color: '#b5c2d6', lineHeight: 1.55 }}>
                        {item.detail}
                      </p>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: AI AGENT LABORATORY (ALL 8 SPECIALIZED AGENTS) */}
        {activeTab === 'agents' && (
          <div className="row g-4">
            <div className="col-lg-4">
              <div className="polo-bevel-panel p-3">
                <div className="small fw-semibold px-2 py-2" style={{ color: '#D6AD58' }}>
                  Select Specialized Enterprise Agent
                </div>
                <div className="d-flex flex-column gap-2">
                  {data.specializedAgents.map((ag) => (
                    <button
                      key={ag.id}
                      type="button"
                      onClick={() => {
                        setSelectedAgentId(ag.id);
                        setAgentScenario(ag.samplePrompt);
                        setAgentResult(null);
                      }}
                      className={`btn text-start p-3 rounded-3 border ${
                        selectedAgentId === ag.id ? 'border-warning' : 'border-secondary-subtle'
                      }`}
                      style={{
                        backgroundColor: selectedAgentId === ag.id ? 'rgba(214, 173, 88, 0.12)' : '#0b1322',
                      }}
                    >
                      <div className="fw-semibold text-white small">{ag.name}</div>
                      <div style={{ fontSize: '0.78rem', color: '#9ba8bd' }}>{ag.role}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="col-lg-8">
              <div className="polo-gold-frame p-4">
                <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
                  <div>
                    <h2 className="h4 fw-bold text-white mb-1">{currentAgent.name}</h2>
                    <div className="small" style={{ color: '#8BC8FF' }}>
                      {currentAgent.role}
                    </div>
                  </div>
                  <div className="small" style={{ color: '#9ba8bd' }}>
                    Integrates with: {currentAgent.integrations.join(' · ')}
                  </div>
                </div>
                <p className="small mb-3" style={{ color: '#c4cfdf' }}>
                  {currentAgent.summary}
                </p>

                <form onSubmit={handleRunAgent} className="mb-4">
                  <label htmlFor="agent-scenario-input" className="form-label">
                    Test Business Scenario (Live Server-Side AI Execution)
                  </label>
                  <textarea
                    id="agent-scenario-input"
                    rows={3}
                    className="form-control mb-3"
                    value={agentScenario}
                    onChange={(e) => setAgentScenario(e.target.value)}
                    required
                  />
                  <button type="submit" disabled={agentLoading} className="btn btn-polo-gold d-inline-flex align-items-center gap-2">
                    <Sparkles size={16} />
                    <span>{agentLoading ? 'Executing Agent...' : `Run ${currentAgent.name}`}</span>
                  </button>
                </form>

                {agentError && <div className="alert alert-danger small">{agentError}</div>}

                {agentResult && (
                  <div className="polo-recessed p-4">
                    <div className="fw-semibold text-white mb-2">Executive Synthesis</div>
                    <p className="small mb-3" style={{ color: '#d8dfea' }}>
                      {agentResult.summary}
                    </p>
                    <div className="fw-semibold text-white small mb-2">Coordinated Execution Steps</div>
                    <div className="d-flex flex-column gap-2 mb-3">
                      {(agentResult.workflowSteps || []).map((st: any, idx: number) => (
                        <div key={idx} className="p-3 rounded-2 border border-secondary-subtle" style={{ backgroundColor: '#0c1526' }}>
                          <div className="fw-semibold small" style={{ color: '#F2D49A' }}>
                            {st.step}: {st.action}
                          </div>
                          <div className="small mt-1" style={{ color: '#b8c5d9' }}>
                            {st.output}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="p-3 rounded-2 border border-secondary-subtle mb-3" style={{ backgroundColor: '#071426' }}>
                      <div className="small fw-semibold text-white mb-1">Structured Deliverable Preview</div>
                      <div className="small" style={{ color: '#c8d3e4', whiteSpace: 'pre-wrap' }}>
                        {agentResult.structuredDeliverable}
                      </div>
                    </div>
                    <div className="small" style={{ color: '#8BC8FF' }}>
                      Human Governance Gate: {agentResult.humanApprovalGate}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: AI DOCUMENT INTELLIGENCE LAB */}
        {activeTab === 'documents' && (
          <div className="polo-gold-frame p-4 p-lg-5">
            <div className="row g-4">
              <div className="col-lg-6">
                <h2 className="h4 fw-bold text-white mb-1">AI Document Intelligence Laboratory</h2>
                <p className="small mb-3" style={{ color: '#9ba8bd' }}>
                  Demonstrating document classification, structured data extraction, summarization, information retrieval,
                  and executive action reporting using clearly labeled demonstration samples.
                </p>

                <div className="d-flex flex-wrap gap-2 mb-3">
                  {data.sampleDocuments.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setSelectedDocId(doc.id);
                        setDocText(doc.content);
                        setDocResult(null);
                      }}
                      className={`btn btn-sm ${
                        selectedDocId === doc.id ? 'btn-polo-blue' : 'btn-outline-light border-secondary-subtle'
                      }`}
                    >
                      {doc.title}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleRunDocIntel} className="d-flex flex-column gap-3">
                  <div>
                    <label htmlFor="doc-text" className="form-label">
                      Demonstration Document Text (Sample Data — Avoid Confidential PHI/PCI Here)
                    </label>
                    <textarea
                      id="doc-text"
                      rows={10}
                      className="form-control font-mono-tabular small"
                      value={docText}
                      onChange={(e) => setDocText(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="doc-query" className="form-label">
                      Information Retrieval Question
                    </label>
                    <input
                      id="doc-query"
                      type="text"
                      className="form-control"
                      value={docQuery}
                      onChange={(e) => setDocQuery(e.target.value)}
                    />
                  </div>
                  <button type="submit" disabled={docLoading} className="btn btn-polo-gold align-self-start">
                    {docLoading ? 'Extracting Intelligence...' : 'Analyze Demonstration Document'}
                  </button>
                  {docError && <div className="alert alert-danger small mb-0">{docError}</div>}
                </form>
              </div>

              <div className="col-lg-6">
                {docResult ? (
                  <div className="polo-recessed p-4 h-100">
                    <div className="small fw-semibold mb-1" style={{ color: '#D6AD58' }}>
                      Classification: {docResult.classification}
                    </div>
                    <div className="small mb-3" style={{ color: '#8f9eb3' }}>
                      {docResult.confidenceNote}
                    </div>

                    <h3 className="h6 fw-bold text-white mb-2">Executive Summary</h3>
                    <p className="small mb-4" style={{ color: '#d8dfea' }}>
                      {docResult.executiveSummary}
                    </p>

                    <h3 className="h6 fw-bold text-white mb-2">Structured Extracted Fields</h3>
                    <div className="table-responsive mb-4">
                      <table className="table table-sm mb-0">
                        <thead>
                          <tr>
                            <th>Field</th>
                            <th>Extracted Value</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(docResult.extractedFields || []).map((f: any, idx: number) => (
                            <tr key={idx}>
                              <td className="small fw-semibold text-white">{f.field}</td>
                              <td className="small">{f.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <h3 className="h6 fw-bold text-white mb-2">Retrieval Answer</h3>
                    <p className="small mb-3" style={{ color: '#8BC8FF' }}>
                      {docResult.retrievalAnswer}
                    </p>

                    <h3 className="h6 fw-bold text-white mb-2">Generated Action Report</h3>
                    <ul className="small ps-3 mb-0" style={{ color: '#c4cfdf' }}>
                      {(docResult.actionReport || []).map((item: string, idx: number) => (
                        <li key={idx} className="mb-1">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="polo-recessed p-5 h-100 d-flex flex-column justify-content-center text-center">
                    <FileSearch size={36} className="mx-auto mb-3" style={{ color: '#D6AD58' }} />
                    <h3 className="h5 fw-bold text-white mb-2">Ready to Extract Structured Intelligence</h3>
                    <p className="small mb-0" style={{ color: '#9ba8bd' }}>
                      Select a sample RFP, commercial lease, or operations digest on the left and click Analyze to view
                      live classification, structured field tables, and retrieval answers.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: AI BUSINESS TRANSFORMATION BLUEPRINT & READINESS SCORE */}
        {activeTab === 'assessment' && (
          <div className="polo-gold-frame p-4 p-lg-5">
            <div className="mb-4">
              <div className="small fw-semibold mb-1" style={{ color: '#D6AD58' }}>
                Signature Polo Energy Experience · Saved to Consulting CRM
              </div>
              <h2 className="h3 fw-bold text-white mb-2">AI Business Transformation Blueprint &amp; Readiness Score</h2>
              <p className="small mb-0" style={{ color: '#b5c2d6' }}>
                Complete the assessment below to receive a transparent 4-criterion Enterprise AI Readiness Score and a
                structured preliminary blueprint. Automated preliminary guidance is distinct from a formal human
                consulting audit.
              </p>
            </div>

            {!savedAssessment ? (
              <form onSubmit={handleSubmitAssessment} className="row g-3">
                <div className="col-md-4">
                  <label className="form-label">Company Name *</label>
                  <input
                    className="form-control"
                    required
                    value={assessForm.companyName}
                    onChange={(e) => setAssessForm({ ...assessForm, companyName: e.target.value })}
                    placeholder="Organization name"
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Industry *</label>
                  <select
                    className="form-select"
                    value={assessForm.industry}
                    onChange={(e) => setAssessForm({ ...assessForm, industry: e.target.value })}
                  >
                    {data.industries.map((ind) => (
                      <option key={ind.slug} value={ind.name}>
                        {ind.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Business Size *</label>
                  <select
                    className="form-select"
                    value={assessForm.businessSize}
                    onChange={(e) => setAssessForm({ ...assessForm, businessSize: e.target.value })}
                  >
                    {['1-10 employees', '11-24 employees', '25-100 employees', '101-500 employees', '500+ enterprise'].map(
                      (s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ),
                    )}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label">Current Technology &amp; Software Stack</label>
                  <input
                    className="form-control"
                    value={assessForm.currentTechnology}
                    onChange={(e) => setAssessForm({ ...assessForm, currentTechnology: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Existing Automation Maturity</label>
                  <input
                    className="form-control"
                    value={assessForm.existingAutomation}
                    onChange={(e) => setAssessForm({ ...assessForm, existingAutomation: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Biggest Operational Challenges *</label>
                  <textarea
                    rows={3}
                    required
                    className="form-control"
                    value={assessForm.operationalChallenges}
                    onChange={(e) => setAssessForm({ ...assessForm, operationalChallenges: e.target.value })}
                    placeholder="Describe repetitive workflows, document bottlenecks, customer response delays, or reporting gaps..."
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">AI Experience Level</label>
                  <select
                    className="form-select"
                    value={assessForm.aiExperience}
                    onChange={(e) => setAssessForm({ ...assessForm, aiExperience: e.target.value })}
                  >
                    {[
                      'Exploratory — evaluating structured business implementation',
                      'Individual staff using ad-hoc tools without governance',
                      'Initial pilot completed, ready to scale',
                      'Production AI systems deployed, seeking optimization',
                    ].map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Desired Business Outcomes</label>
                  <input
                    className="form-control"
                    value={assessForm.desiredOutcomes}
                    onChange={(e) => setAssessForm({ ...assessForm, desiredOutcomes: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Approximate Implementation Budget</label>
                  <select
                    className="form-select"
                    value={assessForm.budgetRange}
                    onChange={(e) => setAssessForm({ ...assessForm, budgetRange: e.target.value })}
                  >
                    {['Under $25,000', '$25,000 - $75,000', '$75,000 - $200,000', '$200,000+ Enterprise Program', 'To Be Determined'].map(
                      (b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ),
                    )}
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label">Contact Full Name *</label>
                  <input
                    className="form-control"
                    required
                    value={assessForm.contactName}
                    onChange={(e) => setAssessForm({ ...assessForm, contactName: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Business Email *</label>
                  <input
                    type="email"
                    className="form-control"
                    required
                    value={assessForm.contactEmail}
                    onChange={(e) => setAssessForm({ ...assessForm, contactEmail: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Telephone (Optional)</label>
                  <input
                    className="form-control"
                    value={assessForm.contactPhone}
                    onChange={(e) => setAssessForm({ ...assessForm, contactPhone: e.target.value })}
                  />
                </div>
                {assessError && (
                  <div className="col-12">
                    <div className="alert alert-danger small mb-0">{assessError}</div>
                  </div>
                )}
                <div className="col-12 pt-2">
                  <button type="submit" disabled={assessLoading} className="btn btn-polo-gold">
                    {assessLoading ? 'Generating Blueprint & Saving Assessment...' : 'Generate AI Transformation Blueprint'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="polo-recessed p-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 pb-3 mb-4 border-bottom border-secondary-subtle">
                  <div>
                    <div className="small" style={{ color: '#D6AD58' }}>
                      Preliminary Blueprint #{savedAssessment.id} · {savedAssessment.companyName}
                    </div>
                    <h3 className="h4 fw-bold text-white mb-0">
                      Enterprise AI Readiness Score:{' '}
                      <span className="font-mono-tabular polo-text-gold">{savedAssessment.readinessScore} / 100</span>
                    </h3>
                  </div>
                  <div className="d-flex gap-2">
                    <button type="button" onClick={() => onNavigate('consultation')} className="btn btn-polo-gold btn-sm">
                      Schedule Formal Audit Call
                    </button>
                    <button
                      type="button"
                      onClick={() => setSavedAssessment(null)}
                      className="btn btn-polo-outline btn-sm"
                    >
                      Run Another Assessment
                    </button>
                  </div>
                </div>

                <p className="mb-4" style={{ color: '#d8dfea', lineHeight: 1.65 }}>
                  {savedAssessment.blueprintResult?.executiveSummary}
                </p>

                <div className="row g-3 mb-4">
                  {(savedAssessment.scoringBreakdown || []).map((crit: any, idx: number) => (
                    <div className="col-md-6 col-lg-3" key={idx}>
                      <div className="polo-bevel-panel p-3 h-100">
                        <div className="font-mono-tabular fw-bold fs-5" style={{ color: '#8BC8FF' }}>
                          {crit.score} / {crit.maxScore}
                        </div>
                        <div className="fw-semibold text-white small mt-1">{crit.criterion}</div>
                        <div className="small mt-1" style={{ color: '#9ba8bd', fontSize: '0.8rem' }}>
                          {crit.rationale}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <h4 className="h6 fw-bold text-white mb-3">Priority AI Transformation Opportunities</h4>
                <div className="row g-3 mb-4">
                  {(savedAssessment.blueprintResult?.priorityOpportunities || []).map((opp: any, idx: number) => (
                    <div className="col-md-4" key={idx}>
                      <div className="polo-bevel-panel p-3 h-100">
                        <div className="fw-semibold text-white small mb-1">{opp.title}</div>
                        <div className="small mb-2" style={{ color: '#F2D49A', fontSize: '0.78rem' }}>
                          {opp.impact} · {opp.timeline}
                        </div>
                        <p className="small mb-0" style={{ color: '#b8c5d9' }}>
                          {opp.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="alert alert-secondary small mb-0" style={{ backgroundColor: '#0c1628', borderColor: 'rgba(214,173,88,0.28)', color: '#c8d3e4' }}>
                  <strong>Disclosure:</strong> {savedAssessment.blueprintResult?.disclaimer}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: AI ROI INTELLIGENCE CALCULATOR */}
        {activeTab === 'roi' && (
          <div className="polo-gold-frame p-4 p-lg-5">
            <div className="row g-5">
              <div className="col-lg-6">
                <h2 className="h3 fw-bold text-white mb-2">AI ROI Intelligence Calculator</h2>
                <p className="small mb-4" style={{ color: '#b5c2d6' }}>
                  Model illustrative time reclamation and labor opportunity using conservative operational parameters.
                  Every assumption is shown transparently; outputs are planning estimates and never guaranteed financial
                  savings.
                </p>

                <form onSubmit={handleSaveRoi} className="d-flex flex-column gap-3">
                  <div>
                    <div className="d-flex justify-content-between small mb-1">
                      <label htmlFor="roi-hours">Team Hours / Week on Repetitive Tasks</label>
                      <span className="font-mono-tabular fw-bold text-white">{roiInput.hoursPerWeek} hrs/wk</span>
                    </div>
                    <input
                      id="roi-hours"
                      type="range"
                      min={5}
                      max={400}
                      step={5}
                      className="form-range"
                      value={roiInput.hoursPerWeek}
                      onChange={(e) => setRoiInput({ ...roiInput, hoursPerWeek: Number(e.target.value) })}
                    />
                  </div>

                  <div>
                    <div className="d-flex justify-content-between small mb-1">
                      <label htmlFor="roi-cost">Average Fully Loaded Hourly Labor Cost</label>
                      <span className="font-mono-tabular fw-bold text-white">${roiInput.hourlyCost}/hr</span>
                    </div>
                    <input
                      id="roi-cost"
                      type="range"
                      min={20}
                      max={250}
                      step={5}
                      className="form-range"
                      value={roiInput.hourlyCost}
                      onChange={(e) => setRoiInput({ ...roiInput, hourlyCost: Number(e.target.value) })}
                    />
                  </div>

                  <div>
                    <div className="d-flex justify-content-between small mb-1">
                      <label htmlFor="roi-tasks">Repetitive Tasks Performed Monthly</label>
                      <span className="font-mono-tabular fw-bold text-white">
                        {roiInput.monthlyTasks.toLocaleString()} tasks/mo
                      </span>
                    </div>
                    <input
                      id="roi-tasks"
                      type="range"
                      min={50}
                      max={10000}
                      step={50}
                      className="form-range"
                      value={roiInput.monthlyTasks}
                      onChange={(e) => setRoiInput({ ...roiInput, monthlyTasks: Number(e.target.value) })}
                    />
                  </div>

                  <div>
                    <div className="d-flex justify-content-between small mb-1">
                      <label htmlFor="roi-pct">Conservative Automation Potential</label>
                      <span className="font-mono-tabular fw-bold" style={{ color: '#F2D49A' }}>
                        {roiInput.automationPotentialPct}%
                      </span>
                    </div>
                    <input
                      id="roi-pct"
                      type="range"
                      min={15}
                      max={80}
                      step={5}
                      className="form-range"
                      value={roiInput.automationPotentialPct}
                      onChange={(e) => setRoiInput({ ...roiInput, automationPotentialPct: Number(e.target.value) })}
                    />
                  </div>

                  <div className="row g-2 pt-2">
                    <div className="col-sm-6">
                      <input
                        className="form-control form-control-sm"
                        placeholder="Company Name (Optional to save)"
                        value={roiInput.companyName}
                        onChange={(e) => setRoiInput({ ...roiInput, companyName: e.target.value })}
                      />
                    </div>
                    <div className="col-sm-6">
                      <input
                        type="email"
                        className="form-control form-control-sm"
                        placeholder="Business Email (Optional)"
                        value={roiInput.contactEmail}
                        onChange={(e) => setRoiInput({ ...roiInput, contactEmail: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="d-flex flex-wrap align-items-center gap-3 pt-2">
                    <button type="submit" disabled={roiSaving} className="btn btn-polo-blue">
                      {roiSaving ? 'Saving Scenario...' : 'Save ROI Scenario to Review'}
                    </button>
                    {roiSavedId && (
                      <span className="small text-success">Saved to Polo Energy records (Ref #{roiSavedId}).</span>
                    )}
                  </div>
                </form>
              </div>

              <div className="col-lg-6">
                <div className="polo-recessed p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="small fw-semibold mb-3" style={{ color: '#D6AD58' }}>
                      Illustrative Opportunity Summary
                    </div>
                    <div className="row g-3 mb-4">
                      <div className="col-sm-6">
                        <div className="polo-bevel-panel p-3">
                          <div className="small" style={{ color: '#9ba8bd' }}>
                            Est. Monthly Time Reclaimed
                          </div>
                          <div className="font-mono-tabular fw-bold fs-3 text-white mt-1">
                            {monthlyHoursSaved.toLocaleString()} hrs
                          </div>
                        </div>
                      </div>
                      <div className="col-sm-6">
                        <div className="polo-bevel-panel p-3">
                          <div className="small" style={{ color: '#9ba8bd' }}>
                            Est. Monthly Capacity Value
                          </div>
                          <div className="font-mono-tabular fw-bold fs-3" style={{ color: '#8BC8FF' }}>
                            ${monthlyOpportunity.toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div className="col-12">
                        <div className="polo-bevel-panel p-4">
                          <div className="small" style={{ color: '#9ba8bd' }}>
                            Illustrative Annual Operational Opportunity
                          </div>
                          <div className="font-mono-tabular fw-bold display-6 polo-text-gold mt-1">
                            ${annualOpportunity.toLocaleString()} / yr
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="small fw-semibold text-white mb-2">Transparent Calculation Assumptions</div>
                    <ul className="small ps-3 mb-3" style={{ color: '#b5c2d6', lineHeight: 1.6 }}>
                      <li>
                        Baseline repetitive workload: {roiInput.hoursPerWeek} hrs/wk × 4.33 weeks ={' '}
                        {monthlyHoursBaseline.toLocaleString()} hrs/month.
                      </li>
                      <li>
                        Automation capture modeled at {roiInput.automationPotentialPct}%, preserving{' '}
                        {100 - roiInput.automationPotentialPct}% for human review, governance, and complex exceptions.
                      </li>
                      <li>
                        Valuation reflects capacity reallocation at ${roiInput.hourlyCost}/hr across{' '}
                        {roiInput.monthlyTasks.toLocaleString()} monthly tasks and excludes software implementation fees.
                      </li>
                    </ul>
                  </div>

                  <div className="pt-3 border-top border-secondary-subtle small" style={{ color: '#8f9eb3' }}>
                    <strong>Non-Guarantee Notice:</strong> These figures are educational planning estimates only and do
                    not represent guaranteed savings or financial promises.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: AI INTEGRATION ARCHITECT & SOLUTION EXPLORER */}
        {activeTab === 'architect' && (
          <div className="polo-gold-frame p-4 p-lg-5">
            <div className="row g-4">
              <div className="col-lg-5">
                <h2 className="h4 fw-bold text-white mb-2">AI Integration Architect &amp; Solution Explorer</h2>
                <p className="small mb-4" style={{ color: '#b5c2d6' }}>
                  Describe your existing CRM, ERP, accounting, or cloud tools along with your operational objective to
                  explore how Polo Energy connects AI cleanly into your infrastructure.
                </p>
                <form onSubmit={handleRunArchitect} className="d-flex flex-column gap-3">
                  <div>
                    <label className="form-label">Industry</label>
                    <select className="form-select" value={archIndustry} onChange={(e) => setArchIndustry(e.target.value)}>
                      {data.industries.map((ind) => (
                        <option key={ind.slug} value={ind.name}>
                          {ind.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Current Software &amp; Infrastructure</label>
                    <input
                      className="form-control"
                      value={archStack}
                      onChange={(e) => setArchStack(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">Integration &amp; Transformation Goal</label>
                    <textarea
                      rows={4}
                      className="form-control"
                      value={archChallenge}
                      onChange={(e) => setArchChallenge(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" disabled={archLoading} className="btn btn-polo-gold align-self-start">
                    {archLoading ? 'Mapping Integrations...' : 'Generate Integration Architecture'}
                  </button>
                  {archError && <div className="alert alert-danger small mb-0">{archError}</div>}
                </form>
              </div>

              <div className="col-lg-7">
                {archResult ? (
                  <div className="polo-recessed p-4">
                    <h3 className="h5 fw-bold text-white mb-2">{archResult.headline}</h3>
                    <p className="small mb-3" style={{ color: '#c8d3e4' }}>
                      {archResult.summary}
                    </p>
                    <div className="d-flex flex-column gap-2 mb-3">
                      {(archResult.potentialSolutions || []).map((s: any, i: number) => (
                        <div key={i} className="polo-bevel-panel p-3">
                          <div className="fw-semibold text-white small">{s.title}</div>
                          <div className="small mt-1" style={{ color: '#b5c2d6' }}>
                            {s.mechanism}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="small fw-semibold text-white mb-1">Recommended Next Steps</div>
                    <ul className="small ps-3 mb-0" style={{ color: '#8BC8FF' }}>
                      {(archResult.recommendedNextSteps || []).map((n: string, idx: number) => (
                        <li key={idx}>{n}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="polo-recessed p-5 h-100 d-flex flex-column justify-content-center text-center">
                    <Network size={36} className="mx-auto mb-3" style={{ color: '#8BC8FF' }} />
                    <h3 className="h5 fw-bold text-white mb-2">Connect AI to Your Existing Stack</h3>
                    <p className="small mb-0" style={{ color: '#9ba8bd' }}>
                      Enter your CRM, ERP, accounting, or database systems on the left to generate a structured
                      integration blueprint and recommended Polo Energy services.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
