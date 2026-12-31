import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { NAV_LINKS, PHONE_DISPLAY, PHONE_RAW, waUrl } from '../data/siteData';
import { useAuth } from '../context/AuthContext';

export default function Header() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className={`site-header${open ? ' is-open' : ''}`} id="top">
      {/* Top utility strip */}
      <div className="util-bar">
        <div className="wrap util-inner">
          <span>Est. 2015 · Sodala, Jaipur, Rajasthan</span>
          <div className="util-right">
            <a href={`tel:+${PHONE_RAW}`}>{PHONE_DISPLAY}</a>
            <span className="util-sep" aria-hidden="true">|</span>
            <span>Mon–Fri: 6:00 AM – 7:00 PM</span>
          </div>
        </div>
      </div>

      {/* Main institutional identity band */}
      <div className="brand-bar">
        <div className="wrap brand-inner">
          <Link className="brand" to="/" onClick={() => setOpen(false)}>
            <img
              src="/img/logo.webp"
              alt="National Institute of Hatha Yoga seal"
              width="58"
              height="56"
            />
            <div className="brand-text">
              <span className="brand-name">National Institute of Hatha Yoga</span>
              <span className="brand-sub">
                Universe Yoga · Sodala, Jaipur, Rajasthan 302019
              </span>
            </div>
          </Link>

          <div className="brand-meta">
            <div className="rating-chip">
              <strong>4.9 / 5</strong>
              <span>61 Google Reviews</span>
            </div>
            <a
              className="btn btn-saffron brand-cta"
              href={waUrl('Namaste, I would like to know more about NIHY Jaipur.')}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp Enquiry
            </a>
          </div>

          <button
            className="menu-btn"
            type="button"
            aria-expanded={open}
            aria-controls="primary-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            <svg
              className="icon-bars"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="square"
            >
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
            <svg
              className="icon-close"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="square"
            >
              <line x1="5" y1="5" x2="19" y2="19" />
              <line x1="19" y1="5" x2="5" y2="19" />
            </svg>
          </button>
        </div>
      </div>

      {/* Primary navy navigation bar */}
      <nav id="primary-nav" className="site-nav" aria-label="Primary">
        <div className="wrap nav-inner">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
          <div className="nav-portal-links">
            {user ? (
              user.role === 'admin' ? (
                <NavLink to="/admin" onClick={() => setOpen(false)}>
                  Admin Panel
                </NavLink>
              ) : (
                <NavLink to="/portal" onClick={() => setOpen(false)}>
                  My Certificates
                </NavLink>
              )
            ) : (
              <>
                <NavLink to="/login" onClick={() => setOpen(false)}>
                  Login
                </NavLink>
                <NavLink to="/signup" onClick={() => setOpen(false)}>
                  Sign Up
                </NavLink>
              </>
            )}
          </div>
          <a
            className="nav-mobile-cta"
            href={waUrl('Namaste, I would like to know more about NIHY Jaipur.')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
          >
            WhatsApp Enquiry
          </a>
        </div>
      </nav>
    </header>
  );
}
