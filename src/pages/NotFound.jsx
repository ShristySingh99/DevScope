import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  useEffect(() => {
    document.title = 'Page not found — DevScope';
  }, []);

  return (
    <section className="not-found">
      <p className="mono-label">404 / NOT FOUND</p>
      <h1>That route isn’t<br />in the record.</h1>
      <p>The address may be mistyped, or the page may not be part of this version of DevScope.</p>
      <div className="state-actions">
        <Link to="/" className="button button-primary"><ArrowLeft size={16} aria-hidden="true" /> Return to search</Link>
        <Link to="/about" className="button button-secondary">About &amp; method</Link>
      </div>
    </section>
  );
}
