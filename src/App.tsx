import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ConciergeWidget } from './components/ConciergeWidget';
import { HomePage } from './pages/HomePage';
import { InnovationCenterPage } from './pages/InnovationCenterPage';
import { PublicPages } from './pages/PublicPages';
import { ClientPortalPage } from './pages/ClientPortalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import type { BootstrapData, PageRoute } from './types/platform';

const VALID_ROUTES: PageRoute[] = [
  'home',
  'about',
  'services',
  'service-detail',
  'industries',
  'industry-detail',
  'products',
  'innovation-center',
  'build-ai',
  'case-studies',
  'insights',
  'pricing',
  'contact',
  'consultation',
  'client-portal',
  'admin',
  'legal',
];

function parseHashLocation(): { route: PageRoute; param?: string } {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (!hash) return { route: 'home' };
  const [rawRoute, ...rest] = hash.split('/');
  const route = VALID_ROUTES.includes(rawRoute as PageRoute) ? (rawRoute as PageRoute) : 'home';
  const param = rest.length > 0 ? decodeURIComponent(rest.join('/')) : undefined;
  return { route, param };
}

function PlatformShell() {
  const initial = parseHashLocation();
  const [route, setRoute] = useState<PageRoute>(initial.route);
  const [param, setParam] = useState<string | undefined>(initial.param);

  const [bootstrapData, setBootstrapData] = useState<BootstrapData | null>(null);
  const [bootLoading, setBootLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);
  const [consentDismissed, setConsentDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem('polo_privacy_ack') === '1';
    } catch {
      return false;
    }
  });

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load platform catalog.');
      setBootstrapData(data);
      setBootError(null);
    } catch (err: any) {
      console.error('Bootstrap load error:', err);
      setBootError(err?.message || 'Unable to connect to the Polo Energy platform.');
    } finally {
      setBootLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashLocation();
      setRoute(parsed.route);
      setParam(parsed.param);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: PageRoute, nextParam?: string) => {
    setRoute(nextRoute);
    setParam(nextParam);
    const nextHash = nextParam ? `#/${nextRoute}/${encodeURIComponent(nextParam)}` : `#/${nextRoute}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const acknowledgePrivacy = () => {
    setConsentDismissed(true);
    try {
      window.sessionStorage.setItem('polo_privacy_ack', '1');
    } catch {
      // Ignore storage restrictions
    }
  };

  return (
    <div className="min-vh-100 d-flex flex-column" style={{ backgroundColor: '#080B12', color: '#E8EEF7' }}>
      <Navbar currentRoute={route} onNavigate={navigate} />

      <main className="flex-grow-1">
        {bootLoading ? (
          <div className="container-xxl py-5 text-center" style={{ minHeight: '72vh' }}>
            <div className="py-5">
              <div className="polo-eyebrow mb-2">Polo Energy AI Consulting Group</div>
              <h1 className="h4 text-white fw-semibold">Initializing Enterprise AI Platform...</h1>
            </div>
          </div>
        ) : bootError || !bootstrapData ? (
          <div className="container-xxl py-5" style={{ minHeight: '72vh' }}>
            <div className="polo-panel p-5 text-center mx-auto" style={{ maxWidth: '640px' }}>
              <div className="polo-eyebrow mb-2">Connection Notice</div>
              <h1 className="h4 text-white fw-bold mb-3">Platform Service Temporarily Unavailable</h1>
              <p className="small mb-4" style={{ color: '#9ba8bd' }}>
                {bootError || 'Unable to load Polo Energy catalog data.'}
              </p>
              <button type="button" onClick={loadBootstrap} className="btn btn-polo-gold btn-sm">
                Retry Connection
              </button>
            </div>
          </div>
        ) : route === 'home' ? (
          <HomePage data={bootstrapData} onNavigate={navigate} />
        ) : route === 'innovation-center' ? (
          <InnovationCenterPage data={bootstrapData} onNavigate={navigate} />
        ) : route === 'client-portal' ? (
          <ClientPortalPage onNavigate={navigate} />
        ) : route === 'admin' ? (
          <AdminDashboardPage onNavigate={navigate} onPublicDataChanged={loadBootstrap} />
        ) : (
          <PublicPages route={route} param={param} data={bootstrapData} onNavigate={navigate} />
        )}
      </main>

      <Footer settings={bootstrapData?.settings || null} onNavigate={navigate} />

      <ConciergeWidget onNavigate={navigate} />

      {!consentDismissed && (
        <div
          className="position-fixed bottom-0 start-0 m-3 p-3 polo-panel shadow-lg"
          style={{ zIndex: 1035, maxWidth: '420px', fontSize: '0.82rem' }}
          role="dialog"
          aria-label="Privacy and cookie notice"
        >
          <div className="d-flex flex-column gap-2">
            <div style={{ color: '#c4cfdf', lineHeight: 1.5 }}>
              We use essential session storage for secure authentication and portal state. Review our{' '}
              <button
                type="button"
                onClick={() => navigate('legal', 'privacy')}
                className="btn btn-link p-0 align-baseline text-decoration-underline"
                style={{ fontSize: 'inherit', color: '#F2D49A' }}
              >
                Privacy Policy
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={() => navigate('legal', 'cookies')}
                className="btn btn-link p-0 align-baseline text-decoration-underline"
                style={{ fontSize: 'inherit', color: '#F2D49A' }}
              >
                Cookie Policy
              </button>
              .
            </div>
            <div className="d-flex gap-2">
              <button type="button" onClick={acknowledgePrivacy} className="btn btn-polo-gold btn-sm py-1 px-3">
                Accept Essential
              </button>
              <button type="button" onClick={acknowledgePrivacy} className="btn btn-polo-outline btn-sm py-1 px-3">
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PlatformShell />
    </AuthProvider>
  );
}
