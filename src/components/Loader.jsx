export function progressMessage(progress) {
  if (!progress) return 'Contacting GitHub’s public API…';
  if (progress.stage === 'repositories') {
    return `Reading repository pages · ${progress.current} repositories found so far`;
  }
  if (progress.stage === 'languages') {
    return `Reading language data · ${progress.current} of ${progress.total} repositories`;
  }
  return 'Preparing the profile record…';
}

export default function Loader({ username, progress }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <div className="loader-title">
        <span className="spinner" aria-hidden="true" />
        <div>
          <p className="mono-label">PROFILE RECORD / {username}</p>
          <h1>Reading the public record</h1>
        </div>
      </div>
      <p className="loader-progress">{progressMessage(progress)}</p>
      <div className="skeleton-profile" aria-hidden="true">
        <div className="skeleton skeleton-avatar" />
        <div className="skeleton-lines">
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line short" />
        </div>
      </div>
      <div className="skeleton-stats" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => <div className="skeleton skeleton-stat" key={index} />)}
      </div>
      <div className="skeleton-content" aria-hidden="true">
        <div className="skeleton skeleton-panel" />
        <div className="skeleton skeleton-panel" />
      </div>
    </div>
  );
}
