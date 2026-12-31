import { AlertCircle, ArrowLeft, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ErrorMessage({ title, message, onRetry, retryLabel = 'Try again', children }) {
  return (
    <section className="error-state" role="alert">
      <div className="error-state-icon"><AlertCircle size={24} aria-hidden="true" /></div>
      <div className="error-state-copy">
        <p className="mono-label">REQUEST INTERRUPTED</p>
        <h1>{title}</h1>
        <p>{message}</p>
        {children}
        <div className="state-actions">
          {onRetry && (
            <button type="button" className="button button-primary" onClick={onRetry}>
              <RotateCcw size={16} aria-hidden="true" /> {retryLabel}
            </button>
          )}
          <Link to="/" className="button button-secondary">
            <ArrowLeft size={16} aria-hidden="true" /> Back to search
          </Link>
        </div>
      </div>
    </section>
  );
}
