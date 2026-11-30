import React from 'react';
import type { CompanySettings, PageRoute } from '../types/platform';

interface FooterProps {
  settings: CompanySettings | null;
  onNavigate: (route: PageRoute, param?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ settings, onNavigate }) => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-top border-secondary-subtle pt-5 pb-4" style={{ backgroundColor: '#05080f' }}>
      <div className="container-xxl">
        <div className="row g-4 pb-5 border-bottom border-secondary-subtle">
          {/* Brand Summary */}
          <div className="col-lg-3">
            <div className="fw-bold text-white fs-5 mb-2" style={{ letterSpacing: '0.03em' }}>
              POLO ENERGY <span style={{ color: '#D6AD58' }}>AI</span>
            </div>
            <p className="small mb-3" style={{ color: '#9ba8bd', lineHeight: 1.65 }}>
              Polo Energy AI Consulting Group. Intelligence. Innovation. Transformation. Engineering complete AI-powered
              business operations, intelligent agents, custom software, and enterprise automation.
            </p>
            <address className="small mb-2" style={{ color: '#c4cfdf', fontStyle: 'normal', lineHeight: 1.6 }}>
              <strong className="text-white d-block mb-1">Headquarters</strong>
              3455 Peachtree Road Northeast
              <br />
              Atlanta, Georgia 30326
              <br />
              United States
            </address>
            {settings?.mainPhoneConfirmed && settings.mainPhone ? (
              <div className="small text-white">
                Tel:{' '}
                <a href={`tel:${settings.mainPhone.replace(/[^+\d]/g, '')}`} className="text-decoration-none">
                  {settings.mainPhone}
                </a>
              </div>
            ) : (
              <div className="small" style={{ color: '#8f9eb3' }}>
                Telephone & direct email activate once confirmed in Company Settings.
              </div>
            )}
            {settings?.businessEmail && (
              <div className="small mt-1">
                Email:{' '}
                <a href={`mailto:${settings.businessEmail}`} className="text-decoration-none">
                  {settings.businessEmail}
                </a>
              </div>
            )}
          </div>

          {/* Column 1: Company */}
          <div className="col-6 col-md-4 col-lg">
            <h3 className="h6 text-white fw-semibold mb-3">Company</h3>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              {[
                ['about', 'About Us'],
                ['about', 'Our Mission'],
                ['about', 'Leadership'],
                ['about', 'Careers'],
                ['contact', 'Contact'],
              ].map(([route, label]) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => onNavigate(route as PageRoute)}
                    className="btn btn-link p-0 text-decoration-none small"
                    style={{ color: '#a8b5c9' }}
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Services */}
          <div className="col-6 col-md-4 col-lg">
            <h3 className="h6 text-white fw-semibold mb-3">Services</h3>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              {[
                ['ai-strategy-and-consulting', 'AI Consulting'],
                ['ai-agent-development', 'AI Agent Development'],
                ['business-process-automation', 'Business Automation'],
                ['custom-ai-software-development', 'Custom AI Development'],
                ['enterprise-ai-solutions', 'Enterprise AI'],
              ].map(([slug, label]) => (
                <li key={slug}>
                  <button
                    type="button"
                    onClick={() => onNavigate('service-detail', slug)}
                    className="btn btn-link p-0 text-decoration-none small"
                    style={{ color: '#a8b5c9' }}
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Solutions */}
          <div className="col-6 col-md-4 col-lg">
            <h3 className="h6 text-white fw-semibold mb-3">Solutions</h3>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              {[
                ['healthcare', 'Healthcare'],
                ['financial-services', 'Finance'],
                ['real-estate', 'Real Estate'],
                ['manufacturing', 'Manufacturing'],
                ['professional-services', 'Professional Services'],
              ].map(([slug, label]) => (
                <li key={slug}>
                  <button
                    type="button"
                    onClick={() => onNavigate('industry-detail', slug)}
                    className="btn btn-link p-0 text-decoration-none small"
                    style={{ color: '#a8b5c9' }}
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Resources */}
          <div className="col-6 col-md-4 col-lg">
            <h3 className="h6 text-white fw-semibold mb-3">Resources</h3>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              {[
                ['insights', 'Insights'],
                ['case-studies', 'Case Studies'],
                ['innovation-center', 'AI Innovation Center'],
                ['products', 'AI Products'],
                ['build-ai', 'Build Your Own AI'],
              ].map(([route, label]) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => onNavigate(route as PageRoute)}
                    className="btn btn-link p-0 text-decoration-none small"
                    style={{ color: '#a8b5c9' }}
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 5: Connect */}
          <div className="col-6 col-md-4 col-lg">
            <h3 className="h6 text-white fw-semibold mb-3">Connect</h3>
            <ul className="list-unstyled d-flex flex-column gap-2 small">
              {[
                ['consultation', 'Schedule Consultation'],
                ['innovation-center', 'Request AI Assessment'],
                ['client-portal', 'Client Login'],
                ['pricing', 'Consulting Packages'],
                ['contact', 'Contact Us'],
              ].map(([route, label]) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => onNavigate(route as PageRoute)}
                    className="btn btn-link p-0 text-decoration-none small"
                    style={{ color: '#a8b5c9' }}
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 pt-4 small" style={{ color: '#8a99b0' }}>
          <div>© {year} Polo Energy AI Consulting Group. All rights reserved. Atlanta, Georgia.</div>
          <div className="d-flex flex-wrap gap-3">
            {[
              ['privacy', 'Privacy Policy'],
              ['terms', 'Terms of Service'],
              ['cookies', 'Cookie Policy'],
              ['aiDisclosure', 'AI Usage Disclosure'],
              ['dataRetention', 'Data Retention'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onNavigate('legal', key)}
                className="btn btn-link p-0 text-decoration-none small"
                style={{ color: '#8a99b0' }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};
