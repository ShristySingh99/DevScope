import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandMark from './BrandMark';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-shell">
        <div className="footer-brand">
          <div className="footer-brand-line">
            <BrandMark size={24} />
            <strong>DevScope</strong>
          </div>
          <p>A public profile reader by BackSpaces Developer Community.</p>
        </div>
        <nav className="footer-nav" aria-label="Footer navigation">
          <Link to="/">Home</Link>
          <Link to="/about">About &amp; method</Link>
          <a href="https://github.com/BackSpaces" target="_blank" rel="noreferrer">
            BackSpaces on GitHub <ExternalLink size={13} aria-hidden="true" />
          </a>
          <a href="https://docs.github.com/en/rest" target="_blank" rel="noreferrer">
            GitHub API docs <ExternalLink size={13} aria-hidden="true" />
          </a>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>Public data only. No account required.</span>
        <span>Build clearly. Analyze responsibly.</span>
      </div>
      <p className="footer-credit">By BackSpaces</p>
    </footer>
  );
}
