import { useEffect, useId, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { normalizeUsername, validateUsername } from '../utils/validation';

export default function SearchBar({ initialValue = '', onAnalyze, autoFocus = false, compact = false }) {
  const inputId = useId();
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  const analyze = async (username) => {
    const normalized = normalizeUsername(username);
    const validationError = validateUsername(normalized);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await Promise.resolve(onAnalyze(normalized));
    } catch {
      setError('The profile could not be opened. Check the address and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    void analyze(value);
  };

  const handleDemo = () => {
    setValue('octocat');
    void analyze('octocat');
  };

  return (
    <div className={compact ? 'search-bar search-bar-compact' : 'search-bar'}>
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor={inputId} className="field-label">GitHub username</label>
        <div className="search-controls">
          <input
            id={inputId}
            className="text-input username-input"
            type="text"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. octocat"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck="false"
            autoFocus={autoFocus}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-error` : `${inputId}-hint`}
          />
          <button type="submit" className="button button-primary search-submit" disabled={submitting}>
            {submitting ? 'Opening profile…' : 'Analyze profile'}
            {!submitting && <ArrowRight size={17} aria-hidden="true" />}
          </button>
        </div>
        <div className="search-meta" id={`${inputId}-hint`}>
          <span>Public profiles only. No password or token.</span>
          <button type="button" className="text-button" onClick={handleDemo} disabled={submitting}>
            try it out
          </button>
        </div>
        {error && <p className="form-error" id={`${inputId}-error`} role="alert">{error}</p>}
      </form>
    </div>
  );
}
