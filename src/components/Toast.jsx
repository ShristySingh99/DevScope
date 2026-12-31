import { useEffect } from 'react';
import { CheckCircle2, X, XCircle } from 'lucide-react';

export default function Toast({ notice, onClose }) {
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [notice, onClose]);

  if (!notice) return null;
  const isError = notice.type === 'error';

  return (
    <div className={`toast ${isError ? 'toast-error' : 'toast-success'}`} role={isError ? 'alert' : 'status'}>
      {isError ? <XCircle size={18} aria-hidden="true" /> : <CheckCircle2 size={18} aria-hidden="true" />}
      <span>{notice.message}</span>
      <button type="button" className="icon-button toast-close" onClick={onClose} aria-label="Dismiss notification">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
