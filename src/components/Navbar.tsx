import React, { useState } from 'react';
import { ChevronDown, Menu, ShieldCheck, UserCircle2, X } from 'lucide-react';
import type { PageRoute } from '../types/platform';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute, param?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentRoute, onNavigate }) => {
  const { dbUser, isStaff } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'solutions' | 'company' | null>(null);

  const go = (route: PageRoute, param?: string) => {
    onNavigate(route, param);
    setMobileOpen(false);
    setOpenDropdown(null);
  };

  return (
    <header className="polo-navbar sticky-top" style={{ zIndex: 1030 }}>
      <nav className="navbar navbar-expand-xl py-3" aria-label="Primary Navigation">
        <div className="container-xxl d-flex align-items-center justify-content-between gap-3">
          {/* Zone 1: Clean single-line brand wordmark */}
          <button
            type="button"
            onClick={() => go('home')}
            className="btn p-0 border-0 bg-transparent text-start d-flex align-items-center gap-2 text-decoration-none flex-shrink-0"
            aria-label="Polo Energy AI Consulting Group Home"
          >
            <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <polygon points="18,2 33,10 33,26 18,34 3,26 3,10" stroke="#D6AD58" strokeWidth="2" fill="#071426" />
              <polygon points="18,8 27,13 27,23 18,28 9,23 9,13" stroke="#3478F6" strokeWidth="1.5" fill="rgba(52,120,246,0.16)" />
              <circle cx="18" cy="18" r="3.5" fill="#F2D49A" />
            </svg>
            <span className="fw-bold text-white text-nowrap" style={{ fontSize: '1.08rem', letterSpacing: '0.03em' }}>
              POLO ENERGY <span style={{ color: '#D6AD58' }}>AI</span>
            </span>
          </button>

          {/* Mobile Toggle */}
          <button
            type="button"
            className="btn btn-outline-light d-xl-none border-secondary-subtle p-2"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          {/* Zone 2: Primary Desktop Navigation */}
          <div className="d-none d-xl-flex align-items-center gap-1">
            <button
              type="button"
              onClick={() => go('home')}
              className={`btn btn-link text-decoration-none polo-nav-link ${currentRoute === 'home' ? 'active' : ''}`}
            >
              Home
            </button>

            {/* Solutions Dropdown */}
            <div
              className="position-relative"
              onMouseLeave={() => setOpenDropdown((d) => (d === 'solutions' ? null : d))}
            >
              <button
                type="button"
                onClick={() => setOpenDropdown((d) => (d === 'solutions' ? null : 'solutions'))}
                className={`btn btn-link text-decoration-none polo-nav-link d-inline-flex align-items-center gap-1 ${
                  ['services', 'service-detail', 'industries', 'industry-detail', 'products', 'build-ai'].includes(currentRoute)
                    ? 'active'
                    : ''
                }`}
                aria-expanded={openDropdown === 'solutions'}
              >
                AI Solutions <ChevronDown size={14} />
              </button>
              {openDropdown === 'solutions' && (
                <div className="dropdown-menu show position-absolute start-0 mt-1" style={{ minWidth: '250px' }}>
                  <button type="button" className="dropdown-item" onClick={() => go('services')}>
                    AI Services Catalog (12)
                  </button>
                  <button type="button" className="dropdown-item" onClick={() => go('industries')}>
                    Industry Solutions (20)
                  </button>
                  <button type="button" className="dropdown-item" onClick={() => go('products')}>
                    AI Products & Platforms
                  </button>
                  <button type="button" className="dropdown-item" onClick={() => go('build-ai')}>
                    Build Your Own AI Solution
                  </button>
                  <div className="dropdown-divider border-secondary-subtle" />
                  <button type="button" className="dropdown-item" onClick={() => go('pricing')}>
                    Pricing & Packages
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => go('innovation-center')}
              className={`btn btn-link text-decoration-none polo-nav-link ${
                currentRoute === 'innovation-center' ? 'active' : ''
              }`}
            >
              Innovation Center
            </button>

            {/* Company & Resources Dropdown */}
            <div
              className="position-relative"
              onMouseLeave={() => setOpenDropdown((d) => (d === 'company' ? null : d))}
            >
              <button
                type="button"
                onClick={() => setOpenDropdown((d) => (d === 'company' ? null : 'company'))}
                className={`btn btn-link text-decoration-none polo-nav-link d-inline-flex align-items-center gap-1 ${
                  ['about', 'case-studies', 'insights', 'contact'].includes(currentRoute) ? 'active' : ''
                }`}
                aria-expanded={openDropdown === 'company'}
              >
                Company <ChevronDown size={14} />
              </button>
              {openDropdown === 'company' && (
                <div className="dropdown-menu show position-absolute start-0 mt-1" style={{ minWidth: '230px' }}>
                  <button type="button" className="dropdown-item" onClick={() => go('about')}>
                    About Polo Energy
                  </button>
                  <button type="button" className="dropdown-item" onClick={() => go('case-studies')}>
                    Case Studies & Scenarios
                  </button>
                  <button type="button" className="dropdown-item" onClick={() => go('insights')}>
                    Insights & Knowledge Center
                  </button>
                  <button type="button" className="dropdown-item" onClick={() => go('contact')}>
                    Contact & Atlanta HQ
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => go('pricing')}
              className={`btn btn-link text-decoration-none polo-nav-link ${currentRoute === 'pricing' ? 'active' : ''}`}
            >
              Pricing
            </button>

            <button
              type="button"
              onClick={() => go('contact')}
              className={`btn btn-link text-decoration-none polo-nav-link ${currentRoute === 'contact' ? 'active' : ''}`}
            >
              Contact
            </button>
          </div>

          {/* Zone 3: Actions */}
          <div className="d-none d-xl-flex align-items-center gap-2 flex-shrink-0">
            {isStaff && (
              <button
                type="button"
                onClick={() => go('admin')}
                className={`btn btn-sm d-inline-flex align-items-center gap-1 text-nowrap ${
                  currentRoute === 'admin' ? 'btn-polo-blue' : 'btn-polo-outline'
                }`}
                style={{ padding: '0.48rem 0.9rem', fontSize: '0.84rem' }}
              >
                <ShieldCheck size={15} /> Admin
              </button>
            )}
            <button
              type="button"
              onClick={() => go('client-portal')}
              className="btn btn-link text-decoration-none polo-nav-link d-inline-flex align-items-center gap-1"
            >
              <UserCircle2 size={16} />
              {dbUser ? 'Portal' : 'Client Login'}
            </button>
            <button
              type="button"
              onClick={() => go('consultation')}
              className="btn btn-polo-gold"
              style={{ padding: '0.52rem 1.05rem', fontSize: '0.86rem' }}
            >
              Schedule Consultation
            </button>
          </div>
        </div>
      </nav>

      {/* Responsive Tablet & Mobile Drawer */}
      {mobileOpen && (
        <div className="d-xl-none border-top border-secondary-subtle px-4 py-4" style={{ backgroundColor: '#071426' }}>
          <div className="row g-2">
            {[
              ['home', 'Home'],
              ['about', 'About Us'],
              ['services', 'Services (12)'],
              ['industries', 'Industries (20)'],
              ['products', 'Products'],
              ['innovation-center', 'AI Innovation Center'],
              ['build-ai', 'Build Your Own AI'],
              ['case-studies', 'Case Studies'],
              ['insights', 'Insights & Blog'],
              ['pricing', 'Pricing'],
              ['contact', 'Contact'],
              ['consultation', 'Schedule Consultation'],
              ['client-portal', dbUser ? 'Client Portal' : 'Client Login'],
              ...(isStaff ? [['admin', 'Admin Command Center']] : []),
            ].map(([route, label]) => (
              <div className="col-6 col-sm-4" key={route}>
                <button
                  type="button"
                  onClick={() => go(route as PageRoute)}
                  className={`btn w-100 text-start py-2 px-3 rounded-2 ${
                    currentRoute === route ? 'btn-polo-gold' : 'btn-outline-light border-secondary-subtle'
                  }`}
                  style={{ fontSize: '0.88rem' }}
                >
                  {label}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
