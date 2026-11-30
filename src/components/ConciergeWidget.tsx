import React, { useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import type { PageRoute } from '../types/platform';

interface ConciergeWidgetProps {
  onNavigate: (route: PageRoute, param?: string) => void;
}

export const ConciergeWidget: React.FC<ConciergeWidgetProps> = ({ onNavigate }) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'model'; text: string }>>([
    {
      role: 'model',
      text: 'Welcome to Polo Energy AI Consulting Group. I am our AI Website Concierge. Ask about our 12 enterprise AI services, industry workflows, consulting packages, or how to start an AI Readiness Assessment.',
    },
  ]);

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || loading) return;
    setError(null);
    const updated = [...messages, { role: 'user' as const, text: content }];
    setMessages(updated);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: updated }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Concierge request failed.');
      setMessages([...updated, { role: 'model', text: data.reply }]);
    } catch (err: any) {
      setError(err?.message || 'Unable to reach AI Concierge right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="position-fixed bottom-0 end-0 p-3 p-md-4" style={{ zIndex: 1040 }}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn btn-polo-gold d-flex align-items-center gap-2 shadow-lg"
          aria-label="Open Polo Energy AI Website Concierge"
        >
          <MessageSquare size={18} />
          <span>AI Concierge</span>
        </button>
      ) : (
        <div
          className="polo-gold-frame d-flex flex-column shadow-lg"
          style={{ width: 'min(400px, calc(100vw - 2rem))', height: '540px' }}
          role="dialog"
          aria-label="Polo Energy AI Website Concierge"
        >
          <div className="d-flex align-items-center justify-content-between px-3 py-3 border-bottom border-secondary-subtle">
            <div>
              <div className="fw-semibold text-white small">Polo Energy AI Concierge</div>
              <div style={{ fontSize: '0.73rem', color: '#9ba8bd' }}>
                AI-powered guidance · Human consultation recommended for binding quotes
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn btn-sm btn-outline-light border-0 p-1"
              aria-label="Close AI Concierge"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-grow-1 overflow-auto p-3 d-flex flex-column gap-3">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-3 small ${
                  m.role === 'user' ? 'ms-auto text-white' : 'me-auto'
                }`}
                style={{
                  maxWidth: '88%',
                  backgroundColor: m.role === 'user' ? '#2563eb' : '#0d1729',
                  border: m.role === 'user' ? 'none' : '1px solid rgba(214,173,88,0.22)',
                  color: m.role === 'user' ? '#ffffff' : '#dce4f0',
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.55,
                }}
              >
                {m.text}
              </div>
            ))}
            {loading && (
              <div className="small" style={{ color: '#8bc8ff' }}>
                Analyzing your question...
              </div>
            )}
            {error && <div className="alert alert-danger py-2 px-3 small mb-0">{error}</div>}
          </div>

          <div className="px-3 pb-2 d-flex flex-wrap gap-1">
            {[
              'Which services fit automation?',
              'Explain AI Agent Development',
              'How do I book a consultation?',
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="btn btn-sm text-start border border-secondary-subtle"
                style={{ fontSize: '0.73rem', color: '#c4cfdf', backgroundColor: '#0a1220' }}
              >
                {q}
              </button>
            ))}
          </div>

          <div className="p-3 border-top border-secondary-subtle">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="d-flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about services, agents, or assessments..."
                className="form-control form-control-sm"
                aria-label="Message Polo Energy AI Concierge"
              />
              <button type="submit" disabled={loading} className="btn btn-polo-gold btn-sm px-3" aria-label="Send">
                <Send size={15} />
              </button>
            </form>
            <div className="d-flex justify-content-between mt-2" style={{ fontSize: '0.74rem' }}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onNavigate('consultation');
                }}
                className="btn btn-link p-0 text-decoration-none"
                style={{ fontSize: '0.74rem', color: '#f2d49a' }}
              >
                Schedule Human Consultation
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onNavigate('innovation-center');
                }}
                className="btn btn-link p-0 text-decoration-none"
                style={{ fontSize: '0.74rem', color: '#8bc8ff' }}
              >
                Open AI Assessment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
