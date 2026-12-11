import { Link } from 'react-router-dom';
import { PawIcon, PawTrailDivider } from './Icons';

export default function Footer() {
  return (
    <footer className="footer">
      <PawTrailDivider variant="dark" />
      <div className="container footer-inner">
        <div>
          <div className="footer-brand">
            <PawIcon size={20} />
            <span>Forever Home</span>
          </div>
          <p className="footer-tagline">Every pet deserves a forever home.</p>
        </div>

        <div className="footer-links">
          <Link to="/">Home</Link>
          <Link to="/animals">Explore Pets</Link>
          <Link to="/quiz">Find Your Match</Link>
          <Link to="/register">Join Us</Link>
          <a href="mailto:hello@foreverhome.com">Contact Us</a>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ display: 'inline-flex', gap: '0.65rem', alignItems: 'center' }}>
            <a href="mailto:hello@foreverhome.com" aria-label="Email Forever Home">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </a>
            <Link to="/animals" aria-label="Browse Forever Home Pets">
              <PawIcon size={18} />
            </Link>
          </div>
          <p className="footer-tagline">Made with love in India</p>
        </div>
      </div>
    </footer>
  );
}
