import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  FolderKanban,
  LifeBuoy,
  LogOut,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { PageRoute } from '../types/platform';

interface ClientPortalPageProps {
  onNavigate: (route: PageRoute, param?: string) => void;
}

type PortalTab = 'overview' | 'projects' | 'documents' | 'appointments' | 'support' | 'settings';

interface ClientProject {
  id: number;
  title: string;
  category: string;
  status: string;
  progressPercent: number;
  description: string;
  targetTimeframe: string;
  budgetRange: string;
  milestones: Array<{ id: string; title: string; dueDate: string; status: string; approved: boolean }>;
  comments: Array<{ id: string; author: string; role: string; text: string; createdAt: string }>;
  createdAt: string;
}

interface ClientAppointment {
  id: number;
  appointmentType: string;
  appointmentDate: string;
  timeSlot: string;
  timezone: string;
  status: string;
  notes: string;
  createdAt: string;
}

interface ClientTicket {
  id: number;
  subject: string;
  priority: string;
  status: string;
  description: string;
  messages: Array<{ id: string; senderName: string; senderRole: string; message: string; createdAt: string }>;
  createdAt: string;
  updatedAt: string;
}

interface ClientFile {
  id: number;
  projectId: number | null;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  category: string;
  version: number;
  createdAt: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ClientPortalPage: React.FC<ClientPortalPageProps> = ({ onNavigate }) => {
  const { firebaseUser, dbUser, isStaff, loading, authError, signInWithGoogle, logout, refreshProfile, authFetch } =
    useAuth();

  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [dashLoading, setDashLoading] = useState(false);
  const [dashError, setDashError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [appointments, setAppointments] = useState<ClientAppointment[]>([]);
  const [tickets, setTickets] = useState<ClientTicket[]>([]);
  const [files, setFiles] = useState<ClientFile[]>([]);

  // Project comment state
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({});
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  // Document upload state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadCategory, setUploadCategory] = useState('Requirements & Architecture');
  const [uploadProjectId, setUploadProjectId] = useState<string>('');
  const [uploading, setUploading] = useState(false);

  // Appointment reschedule state
  const [rescheduleId, setRescheduleId] = useState<number | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlot, setRescheduleSlot] = useState('10:00');

  // Support ticket state
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    priority: 'Medium' as 'Low' | 'Medium' | 'High' | 'Critical',
    description: '',
    projectId: '',
  });
  const [ticketReplyDrafts, setTicketReplyDrafts] = useState<Record<number, string>>({});

  // Account settings state
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    companyName: '',
    phone: '',
    mfaEnabled: false,
    emailUpdates: true,
    projectAlerts: true,
    appointmentReminders: true,
  });

  useEffect(() => {
    if (dbUser) {
      setProfileForm({
        fullName: dbUser.fullName || '',
        companyName: dbUser.companyName || '',
        phone: dbUser.phone || '',
        mfaEnabled: Boolean(dbUser.mfaEnabled),
        emailUpdates: dbUser.notificationPrefs?.emailUpdates ?? true,
        projectAlerts: dbUser.notificationPrefs?.projectAlerts ?? true,
        appointmentReminders: dbUser.notificationPrefs?.appointmentReminders ?? true,
      });
    }
  }, [dbUser]);

  const loadDashboard = useCallback(async () => {
    if (!firebaseUser) return;
    setDashLoading(true);
    setDashError(null);
    try {
      const res = await authFetch('/api/client/dashboard');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load client portal.');
      setProjects(data.projects || []);
      setAppointments(data.appointments || []);
      setTickets(data.tickets || []);
      setFiles(data.files || []);
    } catch (err: any) {
      setDashError(err?.message || 'Unable to load client workspace data.');
    } finally {
      setDashLoading(false);
    }
  }, [firebaseUser, authFetch]);

  useEffect(() => {
    if (firebaseUser && dbUser) {
      loadDashboard();
    }
  }, [firebaseUser, dbUser, loadDashboard]);

  const handleAddComment = async (projectId: number) => {
    const text = (commentDrafts[projectId] || '').trim();
    if (!text) return;
    setBusyActionId(`comment-${projectId}`);
    setNotice(null);
    try {
      const res = await authFetch(`/api/client/projects/${projectId}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to post comment.');
      setProjects((prev) => prev.map((p) => (p.id === projectId ? data.project : p)));
      setCommentDrafts((prev) => ({ ...prev, [projectId]: '' }));
      setNotice('Project discussion comment recorded.');
    } catch (err: any) {
      setDashError(err?.message || 'Unable to post comment.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleApproveMilestone = async (projectId: number, milestoneId: string) => {
    setBusyActionId(`ms-${projectId}-${milestoneId}`);
    setNotice(null);
    try {
      const res = await authFetch(`/api/client/projects/${projectId}/approve-milestone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ milestoneId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to approve milestone.');
      setProjects((prev) => prev.map((p) => (p.id === projectId ? data.project : p)));
      setNotice('Milestone approval recorded in the project audit trail.');
    } catch (err: any) {
      setDashError(err?.message || 'Unable to approve milestone.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleUploadFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;
    setUploading(true);
    setDashError(null);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('category', uploadCategory);
      if (uploadProjectId) formData.append('projectId', uploadProjectId);

      const res = await authFetch('/api/client/files', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'File upload failed.');
      setFiles((prev) => [data.file, ...prev]);
      setUploadFile(null);
      setNotice(`Document "${data.file.originalName}" uploaded securely.`);
    } catch (err: any) {
      setDashError(err?.message || 'Unable to upload document.');
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadFile = async (file: ClientFile) => {
    setBusyActionId(`dl-${file.id}`);
    setDashError(null);
    try {
      const res = await authFetch(`/api/client/files/${file.id}/download`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Unable to download document.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = file.originalName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setDashError(err?.message || 'Document download failed.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleUpdateAppointment = async (
    id: number,
    payload: { status?: 'Cancelled' | 'Rescheduled'; appointmentDate?: string; timeSlot?: string },
  ) => {
    setBusyActionId(`appt-${id}`);
    setDashError(null);
    setNotice(null);
    try {
      const res = await authFetch(`/api/client/appointments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to update consultation.');
      setAppointments((prev) => prev.map((a) => (a.id === id ? data.appointment : a)));
      setRescheduleId(null);
      setNotice(payload.status === 'Cancelled' ? 'Consultation cancelled.' : 'Consultation rescheduled.');
    } catch (err: any) {
      setDashError(err?.message || 'Unable to update appointment.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyActionId('new-ticket');
    setDashError(null);
    setNotice(null);
    try {
      const res = await authFetch('/api/client/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: ticketForm.subject,
          priority: ticketForm.priority,
          description: ticketForm.description,
          projectId: ticketForm.projectId ? Number(ticketForm.projectId) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to open support ticket.');
      setTickets((prev) => [data.ticket, ...prev]);
      setTicketForm({ subject: '', priority: 'Medium', description: '', projectId: '' });
      setNotice(`Support Ticket #${data.ticket.id} created.`);
    } catch (err: any) {
      setDashError(err?.message || 'Unable to open support ticket.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleReplyTicket = async (ticketId: number) => {
    const message = (ticketReplyDrafts[ticketId] || '').trim();
    if (!message) return;
    setBusyActionId(`reply-${ticketId}`);
    setDashError(null);
    try {
      const res = await authFetch(`/api/client/tickets/${ticketId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to send reply.');
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? data.ticket : t)));
      setTicketReplyDrafts((prev) => ({ ...prev, [ticketId]: '' }));
    } catch (err: any) {
      setDashError(err?.message || 'Unable to send reply.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyActionId('save-profile');
    setDashError(null);
    setNotice(null);
    try {
      const res = await authFetch('/api/client/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: profileForm.fullName,
          companyName: profileForm.companyName,
          phone: profileForm.phone,
          mfaEnabled: profileForm.mfaEnabled,
          notificationPrefs: {
            emailUpdates: profileForm.emailUpdates,
            projectAlerts: profileForm.projectAlerts,
            appointmentReminders: profileForm.appointmentReminders,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to save settings.');
      await refreshProfile();
      setNotice('Account settings updated successfully.');
    } catch (err: any) {
      setDashError(err?.message || 'Unable to save settings.');
    } finally {
      setBusyActionId(null);
    }
  };

  if (loading) {
    return (
      <section className="py-5" style={{ minHeight: '70vh' }}>
        <div className="container-xxl py-5 text-center">
          <p className="polo-eyebrow mb-2">Client Intelligence Portal</p>
          <h1 className="h3 text-white">Verifying secure session...</h1>
        </div>
      </section>
    );
  }

  if (!firebaseUser || !dbUser) {
    return (
      <section className="py-5" style={{ minHeight: '78vh' }}>
        <div className="container-xxl py-4">
          <div className="row g-5 align-items-center">
            <div className="col-lg-6">
              <div className="polo-eyebrow mb-3">Client Intelligence Portal · Private Access</div>
              <h1 className="display-5 fw-bold text-white mb-4">
                Your Enterprise AI Command Workspace
              </h1>
              <p className="lead mb-4" style={{ color: '#c4cfdf' }}>
                Sign in with your Google identity to access active AI implementation projects, approve milestones,
                exchange technical documentation securely, manage consultations, and track support tickets.
              </p>
              <div className="d-flex flex-column gap-3 mb-4">
                {[
                  ['Per-Client Workspace Isolation', 'Every project, file download, and support ticket is strictly scoped to your verified account identity.'],
                  ['Milestone Approvals & Audit Trail', 'Review deliverables, post technical comments, and record milestone sign-offs directly with your engineering team.'],
                  ['Validated Document Center', 'Upload RFPs, architecture diagrams, and operational spreadsheets with MIME verification and authenticated downloads.'],
                ].map(([title, desc]) => (
                  <div key={title} className="polo-panel p-3">
                    <div className="fw-semibold text-white mb-1">{title}</div>
                    <div className="small" style={{ color: '#9ba8bd' }}>{desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-5 offset-lg-1">
              <div className="polo-gold-frame p-4 p-md-5">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <ShieldCheck size={22} style={{ color: '#D6AD58' }} />
                  <span className="polo-eyebrow">Authenticated Portal Sign-In</span>
                </div>
                <h2 className="h3 text-white fw-bold mb-3">Sign In to Polo Energy Portal</h2>
                <p className="small mb-4" style={{ color: '#9ba8bd', lineHeight: 1.65 }}>
                  Use the same business email you used when scheduling a consultation or submitting an AI project
                  request so your records synchronize automatically.
                </p>

                {authError && (
                  <div className="alert alert-danger py-2 px-3 small mb-3" role="alert">
                    {authError}
                  </div>
                )}

                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="btn btn-polo-gold w-100 py-3 mb-3 d-flex align-items-center justify-content-center gap-2"
                >
                  <ShieldCheck size={18} />
                  <span>Continue with Google Sign-In</span>
                </button>

                <div className="border-top border-secondary-subtle pt-3 mt-3 d-flex flex-column gap-2">
                  <div className="small" style={{ color: '#9ba8bd' }}>
                    New to Polo Energy AI Consulting Group?
                  </div>
                  <div className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('consultation')}
                      className="btn btn-polo-outline btn-sm"
                    >
                      Schedule Consultation
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('build-ai')}
                      className="btn btn-polo-outline btn-sm"
                    >
                      Submit Project Brief
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const activeProjectCount = projects.filter((p) => p.status !== 'Completed').length;
  const upcomingApptCount = appointments.filter((a) => a.status !== 'Cancelled').length;
  const openTicketCount = tickets.filter((t) => t.status !== 'Resolved' && t.status !== 'Closed').length;

  return (
    <section className="py-5" style={{ minHeight: '80vh' }}>
      <div className="container-xxl">
        {/* Workspace Header */}
        <div className="polo-panel p-4 mb-4">
          <div className="row align-items-center g-3">
            <div className="col-lg-7">
              <div className="polo-eyebrow mb-1">
                Client Intelligence Portal · {dbUser.role}
              </div>
              <h1 className="h2 fw-bold text-white mb-1">
                Welcome, {dbUser.fullName || dbUser.email}
              </h1>
              <div className="small" style={{ color: '#9ba8bd' }}>
                {dbUser.email}
                {dbUser.companyName ? ` · ${dbUser.companyName}` : ''}
              </div>
            </div>
            <div className="col-lg-5 d-flex flex-wrap justify-content-lg-end gap-2">
              {isStaff && (
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="btn btn-polo-blue btn-sm d-inline-flex align-items-center gap-1"
                >
                  <ShieldCheck size={15} /> Open Admin Command Center
                </button>
              )}
              <button
                type="button"
                onClick={loadDashboard}
                disabled={dashLoading}
                className="btn btn-polo-outline btn-sm d-inline-flex align-items-center gap-1"
              >
                <RefreshCw size={14} /> Refresh
              </button>
              <button
                type="button"
                onClick={logout}
                className="btn btn-outline-light border-secondary-subtle btn-sm d-inline-flex align-items-center gap-1"
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="d-flex flex-wrap gap-2 mb-4 border-bottom border-secondary-subtle pb-3">
          {(
            [
              ['overview', 'Overview', FolderKanban],
              ['projects', `Projects (${projects.length})`, FolderKanban],
              ['documents', `Document Center (${files.length})`, FileText],
              ['appointments', `Appointments (${appointments.length})`, Calendar],
              ['support', `Support Center (${tickets.length})`, LifeBuoy],
              ['settings', 'Account Settings', Settings],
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

        {dashError && (
          <div className="alert alert-danger py-2 px-3 small mb-4" role="alert">
            {dashError}
          </div>
        )}
        {notice && (
          <div className="alert alert-success py-2 px-3 small mb-4" role="status">
            {notice}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="d-flex flex-column gap-4">
            <div className="row g-3">
              {[
                ['Active Projects', activeProjectCount, 'Implementation tracks'],
                ['Scheduled Consultations', upcomingApptCount, 'Confirmed & pending sessions'],
                ['Stored Documents', files.length, 'Validated workspace files'],
                ['Open Support Tickets', openTicketCount, 'Engineering support queue'],
              ].map(([label, val, sub]) => (
                <div className="col-sm-6 col-lg-3" key={label as string}>
                  <div className="polo-panel p-4 h-100">
                    <div className="small text-uppercase" style={{ color: '#9ba8bd', letterSpacing: '0.08em' }}>
                      {label}
                    </div>
                    <div className="display-6 fw-bold text-white my-2 tabular-nums">{val}</div>
                    <div className="small" style={{ color: '#8f9eb3' }}>{sub}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="row g-4">
              <div className="col-lg-7">
                <div className="polo-panel p-4 h-100">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h2 className="h5 text-white fw-bold mb-0">Active Implementation Roadmap</h2>
                    <button type="button" onClick={() => setActiveTab('projects')} className="btn btn-polo-outline btn-sm">
                      Manage Projects
                    </button>
                  </div>
                  {projects.length === 0 ? (
                    <div className="polo-recessed p-4 text-center">
                      <p className="mb-3" style={{ color: '#c4cfdf' }}>
                        No custom AI projects are currently assigned to {dbUser.email}.
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigate('build-ai')}
                        className="btn btn-polo-gold btn-sm"
                      >
                        Start a Custom AI Project Request
                      </button>
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {projects.slice(0, 3).map((proj) => (
                        <div key={proj.id} className="polo-recessed p-3">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="fw-semibold text-white">{proj.title}</span>
                            <span className="small tabular-nums" style={{ color: '#D6AD58' }}>
                              {proj.status} · {proj.progressPercent}%
                            </span>
                          </div>
                          <div className="progress mb-2" style={{ height: '6px', backgroundColor: '#071426' }}>
                            <div
                              className="progress-bar"
                              style={{ width: `${proj.progressPercent}%`, backgroundColor: '#D6AD58' }}
                            />
                          </div>
                          <div className="small" style={{ color: '#9ba8bd' }}>
                            {proj.category} · Target: {proj.targetTimeframe || 'To be confirmed'}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="col-lg-5">
                <div className="polo-panel p-4 h-100">
                  <h2 className="h5 text-white fw-bold mb-3">Quick Client Actions</h2>
                  <div className="d-flex flex-column gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('consultation')}
                      className="btn btn-polo-gold text-start d-flex justify-content-between align-items-center"
                    >
                      <span>Schedule an AI Strategy Session</span>
                      <Calendar size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('documents')}
                      className="btn btn-polo-outline text-start d-flex justify-content-between align-items-center"
                    >
                      <span>Upload Project Specifications or RFP</span>
                      <Upload size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('support')}
                      className="btn btn-polo-outline text-start d-flex justify-content-between align-items-center"
                    >
                      <span>Open Engineering Support Ticket</span>
                      <LifeBuoy size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('innovation-center')}
                      className="btn btn-polo-outline text-start d-flex justify-content-between align-items-center"
                    >
                      <span>Launch AI Innovation Center</span>
                      <ShieldCheck size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PROJECTS & MILESTONES */}
        {activeTab === 'projects' && (
          <div className="d-flex flex-column gap-4">
            {projects.length === 0 ? (
              <div className="polo-panel p-5 text-center">
                <h2 className="h4 text-white mb-2">No Active Projects Yet</h2>
                <p className="mb-4" style={{ color: '#9ba8bd' }}>
                  Submit your custom AI architecture brief using the Build Your Own AI Solution studio and it will appear
                  here automatically.
                </p>
                <button type="button" onClick={() => onNavigate('build-ai')} className="btn btn-polo-gold">
                  Build Your Own AI Solution
                </button>
              </div>
            ) : (
              projects.map((proj) => (
                <div key={proj.id} className="polo-panel p-4">
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
                    <div>
                      <div className="polo-eyebrow mb-1">
                        {proj.category} · {proj.status}
                      </div>
                      <h2 className="h4 text-white fw-bold mb-1">{proj.title}</h2>
                      <div className="small" style={{ color: '#9ba8bd' }}>
                        Target Timeframe: {proj.targetTimeframe || 'Scoped in discovery'} · Budget Range:{' '}
                        {proj.budgetRange || 'Configurable'}
                      </div>
                    </div>
                    <div className="text-end">
                      <div className="h4 fw-bold mb-0 tabular-nums" style={{ color: '#D6AD58' }}>
                        {proj.progressPercent}%
                      </div>
                      <div className="small" style={{ color: '#9ba8bd' }}>Completion</div>
                    </div>
                  </div>

                  <div className="progress mb-3" style={{ height: '8px', backgroundColor: '#071426' }}>
                    <div
                      className="progress-bar"
                      style={{ width: `${proj.progressPercent}%`, background: 'linear-gradient(90deg, #3478F6, #D6AD58)' }}
                    />
                  </div>

                  <p className="small mb-4" style={{ color: '#c4cfdf', lineHeight: 1.65 }}>
                    {proj.description}
                  </p>

                  <div className="row g-4">
                    {/* Milestones */}
                    <div className="col-lg-6">
                      <h3 className="h6 text-white fw-semibold mb-3">Milestones & Client Sign-Offs</h3>
                      <div className="d-flex flex-column gap-2">
                        {(proj.milestones || []).map((m) => (
                          <div key={m.id} className="polo-recessed p-3 d-flex justify-content-between align-items-center gap-3">
                            <div>
                              <div className="small fw-semibold text-white">{m.title}</div>
                              <div className="small tabular-nums" style={{ color: '#9ba8bd' }}>
                                {m.status} · Target: {m.dueDate}
                              </div>
                            </div>
                            {m.approved ? (
                              <span className="small d-inline-flex align-items-center gap-1" style={{ color: '#7dd3fc' }}>
                                <CheckCircle2 size={15} /> Approved
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={busyActionId === `ms-${proj.id}-${m.id}`}
                                onClick={() => handleApproveMilestone(proj.id, m.id)}
                                className="btn btn-polo-outline btn-sm text-nowrap"
                              >
                                Approve Milestone
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Discussion */}
                    <div className="col-lg-6">
                      <h3 className="h6 text-white fw-semibold mb-3">Project Communication Thread</h3>
                      <div className="polo-recessed p-3 mb-3" style={{ maxHeight: '240px', overflowY: 'auto' }}>
                        {(proj.comments || []).length === 0 ? (
                          <div className="small" style={{ color: '#8f9eb3' }}>
                            No comments posted yet. Send a note to your assigned Polo Energy consulting architect.
                          </div>
                        ) : (
                          <div className="d-flex flex-column gap-2">
                            {proj.comments.map((c) => (
                              <div key={c.id} className="border-bottom border-secondary-subtle pb-2">
                                <div className="d-flex justify-content-between small mb-1">
                                  <span className="fw-semibold text-white">
                                    {c.author} · <span style={{ color: '#D6AD58' }}>{c.role}</span>
                                  </span>
                                  <span className="tabular-nums" style={{ color: '#8f9eb3' }}>
                                    {new Date(c.createdAt).toLocaleDateString()}
                                  </span>
                                </div>
                                <div className="small" style={{ color: '#c4cfdf' }}>{c.text}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="d-flex gap-2">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Post an update or question for your project team..."
                          value={commentDrafts[proj.id] || ''}
                          onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [proj.id]: e.target.value }))}
                        />
                        <button
                          type="button"
                          disabled={busyActionId === `comment-${proj.id}`}
                          onClick={() => handleAddComment(proj.id)}
                          className="btn btn-polo-gold btn-sm d-inline-flex align-items-center gap-1"
                        >
                          <Send size={14} /> Post
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: DOCUMENT CENTER */}
        {activeTab === 'documents' && (
          <div className="row g-4">
            <div className="col-lg-4">
              <form onSubmit={handleUploadFile} className="polo-panel p-4">
                <h2 className="h5 text-white fw-bold mb-2">Secure Document Upload</h2>
                <p className="small mb-3" style={{ color: '#9ba8bd' }}>
                  Accepted formats: PDF, DOC, DOCX, XLS, XLSX, CSV, TXT, PNG, JPG (max 10 MB). Files are stored with
                  strict per-client access verification.
                </p>
                <div className="mb-3">
                  <label className="form-label small text-white">Document Category</label>
                  <select
                    className="form-select form-select-sm"
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value)}
                  >
                    <option value="Requirements & Architecture">Requirements & Architecture</option>
                    <option value="Proposal & Scope">Proposal & Scope</option>
                    <option value="Data Schema & Samples">Data Schema & Samples</option>
                    <option value="Security & Compliance">Security & Compliance</option>
                    <option value="Client Upload">General Client Document</option>
                  </select>
                </div>
                {projects.length > 0 && (
                  <div className="mb-3">
                    <label className="form-label small text-white">Attach to Project (Optional)</label>
                    <select
                      className="form-select form-select-sm"
                      value={uploadProjectId}
                      onChange={(e) => setUploadProjectId(e.target.value)}
                    >
                      <option value="">Account-wide Document</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="mb-3">
                  <label className="form-label small text-white">Select File</label>
                  <input
                    type="file"
                    className="form-control form-control-sm"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg"
                    onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={!uploadFile || uploading}
                  className="btn btn-polo-gold w-100 btn-sm d-flex align-items-center justify-content-center gap-2"
                >
                  <Upload size={15} />
                  <span>{uploading ? 'Uploading...' : 'Upload Document'}</span>
                </button>
              </form>
            </div>

            <div className="col-lg-8">
              <div className="polo-panel p-4">
                <h2 className="h5 text-white fw-bold mb-3">Your Workspace Documents</h2>
                {files.length === 0 ? (
                  <div className="polo-recessed p-4 text-center small" style={{ color: '#9ba8bd' }}>
                    No documents uploaded yet. Upload your project requirements, architecture notes, or reference files.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-dark table-hover align-middle mb-0 small">
                      <thead>
                        <tr style={{ color: '#9ba8bd' }}>
                          <th>File Name</th>
                          <th>Category</th>
                          <th className="tabular-nums">Size</th>
                          <th className="tabular-nums">Uploaded</th>
                          <th className="text-end">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {files.map((f) => (
                          <tr key={f.id}>
                            <td className="text-white fw-semibold">{f.originalName}</td>
                            <td style={{ color: '#c4cfdf' }}>{f.category}</td>
                            <td className="tabular-nums" style={{ color: '#9ba8bd' }}>
                              {formatFileSize(f.sizeBytes)}
                            </td>
                            <td className="tabular-nums" style={{ color: '#9ba8bd' }}>
                              {new Date(f.createdAt).toLocaleDateString()}
                            </td>
                            <td className="text-end">
                              <button
                                type="button"
                                disabled={busyActionId === `dl-${f.id}`}
                                onClick={() => handleDownloadFile(f)}
                                className="btn btn-polo-outline btn-sm d-inline-flex align-items-center gap-1"
                              >
                                <Download size={14} /> Download
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: APPOINTMENTS */}
        {activeTab === 'appointments' && (
          <div className="polo-panel p-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
              <div>
                <h2 className="h5 text-white fw-bold mb-1">Consultation Schedule</h2>
                <div className="small" style={{ color: '#9ba8bd' }}>
                  Manage upcoming executive briefings, architecture sessions, and discovery calls.
                </div>
              </div>
              <button type="button" onClick={() => onNavigate('consultation')} className="btn btn-polo-gold btn-sm">
                Book New Consultation
              </button>
            </div>

            {appointments.length === 0 ? (
              <div className="polo-recessed p-4 text-center small" style={{ color: '#9ba8bd' }}>
                No consultations found for {dbUser.email}. Schedule your first AI consultation online.
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {appointments.map((appt) => (
                  <div key={appt.id} className="polo-recessed p-3">
                    <div className="row align-items-center g-3">
                      <div className="col-md-7">
                        <div className="fw-semibold text-white">{appt.appointmentType}</div>
                        <div className="small tabular-nums" style={{ color: '#D6AD58' }}>
                          {appt.appointmentDate} · {appt.timeSlot} ({appt.timezone}) · Status: {appt.status}
                        </div>
                        {appt.notes && (
                          <div className="small mt-1" style={{ color: '#9ba8bd' }}>
                            Notes: {appt.notes}
                          </div>
                        )}
                      </div>
                      <div className="col-md-5 d-flex flex-wrap justify-content-md-end gap-2">
                        {appt.status !== 'Cancelled' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleId(rescheduleId === appt.id ? null : appt.id);
                                setRescheduleDate(appt.appointmentDate);
                                setRescheduleSlot(appt.timeSlot);
                              }}
                              className="btn btn-polo-outline btn-sm"
                            >
                              Reschedule
                            </button>
                            <button
                              type="button"
                              disabled={busyActionId === `appt-${appt.id}`}
                              onClick={() => handleUpdateAppointment(appt.id, { status: 'Cancelled' })}
                              className="btn btn-outline-danger btn-sm"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {rescheduleId === appt.id && (
                      <div className="row g-2 mt-3 pt-3 border-top border-secondary-subtle align-items-end">
                        <div className="col-sm-4">
                          <label className="form-label small text-white mb-1">New Date</label>
                          <input
                            type="date"
                            className="form-control form-control-sm"
                            value={rescheduleDate}
                            onChange={(e) => setRescheduleDate(e.target.value)}
                          />
                        </div>
                        <div className="col-sm-4">
                          <label className="form-label small text-white mb-1">New Time Slot</label>
                          <select
                            className="form-select form-select-sm"
                            value={rescheduleSlot}
                            onChange={(e) => setRescheduleSlot(e.target.value)}
                          >
                            {['09:00', '10:00', '11:00', '13:30', '14:30', '16:00'].map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                        <div className="col-sm-4">
                          <button
                            type="button"
                            disabled={busyActionId === `appt-${appt.id}`}
                            onClick={() =>
                              handleUpdateAppointment(appt.id, {
                                status: 'Rescheduled',
                                appointmentDate: rescheduleDate,
                                timeSlot: rescheduleSlot,
                              })
                            }
                            className="btn btn-polo-gold btn-sm w-100"
                          >
                            Confirm Reschedule
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: SUPPORT CENTER */}
        {activeTab === 'support' && (
          <div className="row g-4">
            <div className="col-lg-4">
              <form onSubmit={handleCreateTicket} className="polo-panel p-4">
                <h2 className="h5 text-white fw-bold mb-3">Open Support Ticket</h2>
                <div className="mb-3">
                  <label className="form-label small text-white">Subject</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    className="form-control form-control-sm"
                    placeholder="e.g., CRM webhook integration credentials"
                    value={ticketForm.subject}
                    onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small text-white">Priority</label>
                  <select
                    className="form-select form-select-sm"
                    value={ticketForm.priority}
                    onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value as any })}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                {projects.length > 0 && (
                  <div className="mb-3">
                    <label className="form-label small text-white">Related Project (Optional)</label>
                    <select
                      className="form-select form-select-sm"
                      value={ticketForm.projectId}
                      onChange={(e) => setTicketForm({ ...ticketForm, projectId: e.target.value })}
                    >
                      <option value="">General Support</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>{p.title}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="mb-3">
                  <label className="form-label small text-white">Details</label>
                  <textarea
                    required
                    minLength={8}
                    rows={4}
                    className="form-control form-control-sm"
                    placeholder="Describe the technical question, workflow issue, or change request..."
                    value={ticketForm.description}
                    onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
                  />
                </div>
                <button
                  type="submit"
                  disabled={busyActionId === 'new-ticket'}
                  className="btn btn-polo-gold btn-sm w-100"
                >
                  {busyActionId === 'new-ticket' ? 'Submitting...' : 'Submit Support Ticket'}
                </button>
              </form>
            </div>

            <div className="col-lg-8">
              <div className="d-flex flex-column gap-3">
                {tickets.length === 0 ? (
                  <div className="polo-panel p-4 text-center small" style={{ color: '#9ba8bd' }}>
                    You have no support tickets open. Submit a request on the left to reach Polo Energy engineering
                    support.
                  </div>
                ) : (
                  tickets.map((t) => (
                    <div key={t.id} className="polo-panel p-4">
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                        <div>
                          <span className="small tabular-nums me-2" style={{ color: '#D6AD58' }}>
                            #{t.id}
                          </span>
                          <span className="fw-bold text-white">{t.subject}</span>
                        </div>
                        <div className="small" style={{ color: '#9ba8bd' }}>
                          Priority: <strong className="text-white">{t.priority}</strong> · Status:{' '}
                          <strong style={{ color: '#8BC8FF' }}>{t.status}</strong>
                        </div>
                      </div>

                      <div className="polo-recessed p-3 mb-3 d-flex flex-column gap-2">
                        {(t.messages || []).map((m) => (
                          <div key={m.id} className="border-bottom border-secondary-subtle pb-2">
                            <div className="d-flex justify-content-between small mb-1">
                              <span className="fw-semibold text-white">
                                {m.senderName} · <span style={{ color: '#D6AD58' }}>{m.senderRole}</span>
                              </span>
                              <span className="tabular-nums" style={{ color: '#8f9eb3' }}>
                                {new Date(m.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <div className="small" style={{ color: '#c4cfdf' }}>{m.message}</div>
                          </div>
                        ))}
                      </div>

                      <div className="d-flex gap-2">
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          placeholder="Add a reply to this support thread..."
                          value={ticketReplyDrafts[t.id] || ''}
                          onChange={(e) => setTicketReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                        />
                        <button
                          type="button"
                          disabled={busyActionId === `reply-${t.id}`}
                          onClick={() => handleReplyTicket(t.id)}
                          className="btn btn-polo-outline btn-sm"
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: ACCOUNT SETTINGS */}
        {activeTab === 'settings' && (
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <form onSubmit={handleSaveProfile} className="polo-panel p-4 p-md-5">
                <h2 className="h5 text-white fw-bold mb-1">Account & Notification Settings</h2>
                <p className="small mb-4" style={{ color: '#9ba8bd' }}>
                  Signed in via Google Identity ({dbUser.email}). Update your business contact profile and workspace
                  preferences below.
                </p>

                <div className="row g-3 mb-4">
                  <div className="col-md-6">
                    <label className="form-label small text-white">Full Name</label>
                    <input
                      type="text"
                      required
                      className="form-control"
                      value={profileForm.fullName}
                      onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small text-white">Company / Organization</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileForm.companyName}
                      onChange={(e) => setProfileForm({ ...profileForm, companyName: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small text-white">Direct Telephone</label>
                    <input
                      type="tel"
                      className="form-control"
                      placeholder="+1 (404) 555-0100"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small text-white">Assigned Role</label>
                    <input type="text" className="form-control" value={dbUser.role} disabled />
                  </div>
                </div>

                <div className="polo-recessed p-3 mb-4 d-flex flex-column gap-2">
                  <div className="small fw-semibold text-white mb-1">Security & Notification Preferences</div>
                  <div className="form-check">
                    <input
                      id="pref-email"
                      type="checkbox"
                      className="form-check-input"
                      checked={profileForm.emailUpdates}
                      onChange={(e) => setProfileForm({ ...profileForm, emailUpdates: e.target.checked })}
                    />
                    <label htmlFor="pref-email" className="form-check-label small" style={{ color: '#c4cfdf' }}>
                      Receive consulting updates and executive insights
                    </label>
                  </div>
                  <div className="form-check">
                    <input
                      id="pref-project"
                      type="checkbox"
                      className="form-check-input"
                      checked={profileForm.projectAlerts}
                      onChange={(e) => setProfileForm({ ...profileForm, projectAlerts: e.target.checked })}
                    />
                    <label htmlFor="pref-project" className="form-check-label small" style={{ color: '#c4cfdf' }}>
                      Receive project milestone and deliverable notifications
                    </label>
                  </div>
                  <div className="form-check">
                    <input
                      id="pref-appt"
                      type="checkbox"
                      className="form-check-input"
                      checked={profileForm.appointmentReminders}
                      onChange={(e) => setProfileForm({ ...profileForm, appointmentReminders: e.target.checked })}
                    />
                    <label htmlFor="pref-appt" className="form-check-label small" style={{ color: '#c4cfdf' }}>
                      Receive consultation confirmation and reschedule alerts
                    </label>
                  </div>
                  <div className="form-check mt-1">
                    <input
                      id="pref-mfa"
                      type="checkbox"
                      className="form-check-input"
                      checked={profileForm.mfaEnabled}
                      onChange={(e) => setProfileForm({ ...profileForm, mfaEnabled: e.target.checked })}
                    />
                    <label htmlFor="pref-mfa" className="form-check-label small" style={{ color: '#c4cfdf' }}>
                      Flag account for enterprise MFA policy compliance (enforced via Google Identity 2-Step Verification)
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busyActionId === 'save-profile'}
                  className="btn btn-polo-gold"
                >
                  {busyActionId === 'save-profile' ? 'Saving Changes...' : 'Save Account Settings'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
