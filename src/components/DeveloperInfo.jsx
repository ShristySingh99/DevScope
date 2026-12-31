import { useEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';

const GITHUB_URL = 'https://github.com/ShristySingh99';

export default function DeveloperInfo() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const dialogId = 'developer-info-dialog';

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div className="developer-info" ref={containerRef}>
      {open && (
        <div className="developer-info-dialog" id={dialogId} role="dialog" aria-label="Developer information" onClick={() => setOpen(false)}>
          <p>developed by <strong>Shristy Singh</strong></p>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
            GitHub profile
          </a>
        </div>
      )}
      <button
        type="button"
        className="developer-info-button"
        aria-label="Developer information"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        onClick={() => setOpen((currentlyOpen) => !currentlyOpen)}
      >
        <Info size={19} aria-hidden="true" />
      </button>
    </div>
  );
}
