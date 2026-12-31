import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  FileDown,
  FileSpreadsheet,
  RefreshCw,
  Share2,
} from 'lucide-react';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import ProfileOverview from '../components/ProfileOverview';
import StatCard from '../components/StatCard';
import RepoList from '../components/RepoList';
import LanguageChart from '../components/LanguageChart';
import EmptyState from '../components/EmptyState';
import SearchBar from '../components/SearchBar';
import Toast from '../components/Toast';
import useGithubProfile from '../hooks/useGithubProfile';
import {
  buildLanguageDistribution,
  getLatestRepository,
  getTopRepositories,
  sumRepositoryMetrics,
} from '../utils/analytics';
import { formatDate, formatNumber } from '../utils/format';
import { getErrorContent, getShortErrorMessage } from '../utils/errors';
import { copyText, getShareUrl } from '../utils/share';

export default function Dashboard() {
  const { username = '' } = useParams();
  const navigate = useNavigate();
  const { data, loading, refreshing, error, progress, refresh, retry } = useGithubProfile(username);
  const chartRef = useRef(null);
  const [notice, setNotice] = useState(null);
  const [exporting, setExporting] = useState(null);
  const [shareFallback, setShareFallback] = useState('');
  const closeNotice = useCallback(() => setNotice(null), []);

  useEffect(() => {
    document.title = data?.profile?.login
      ? `DevScope — @${data.profile.login}`
      : `DevScope — @${username || 'profile'}`;
  }, [data, username]);

  if (loading && !data) return <Loader username={username} progress={progress} />;

  if (!data) {
    const content = getErrorContent(error, username);
    const analyze = (nextUsername) => navigate(`/analyze/${encodeURIComponent(nextUsername)}`);
    return (
      <div className="dashboard-error-page">
        <ErrorMessage
          title={content.title}
          message={content.message}
          onRetry={content.retryable ? retry : undefined}
          retryLabel={error?.code === 'RATE_LIMIT' ? 'Check again' : 'Try again'}
        />
        <div className="error-search">
          <h2>Try another public username</h2>
          <SearchBar initialValue={username} onAnalyze={analyze} compact />
        </div>
      </div>
    );
  }

  const { profile, repos, languages, fetchedAt } = data;
  const distribution = buildLanguageDistribution(languages);
  const totals = sumRepositoryMetrics(repos);
  const latestRepository = getLatestRepository(repos);
  const mostStarredRepository = getTopRepositories(repos, 1)[0] || null;
  const canExport = data.repositoriesComplete && !data.repositoryError;
  const canExportCsv = canExport && repos.length > 0;

  const analyze = (nextUsername) => navigate(`/analyze/${encodeURIComponent(nextUsername)}`);

  const handleShare = async () => {
    const url = getShareUrl(profile.login);
    const copied = await copyText(url);
    if (copied) {
      setShareFallback('');
      setNotice({ type: 'success', message: 'Share link copied to your clipboard.' });
    } else {
      setShareFallback(url);
      setNotice({ type: 'error', message: 'Clipboard access was blocked. Select the link below to copy it.' });
    }
  };

  const handleCopyUsername = async () => {
    const copied = await copyText(profile.login);
    setNotice(copied
      ? { type: 'success', message: 'GitHub username copied.' }
      : { type: 'error', message: 'Could not access the clipboard. Select the username instead.' });
  };

  const handleRefresh = () => {
    if (!refreshing) refresh();
  };

  const handlePdf = async () => {
    if (!canExport || exporting) return;
    setExporting('pdf');
    setNotice(null);
    try {
      const { exportProfilePdf } = await import('../utils/exportPDF');
      const chartImage = chartRef.current?.toBase64Image?.() || null;
      await exportProfilePdf({
        profile,
        repos,
        languages,
        fetchedAt,
        chartImage,
      });
      setNotice({ type: 'success', message: 'PDF report downloaded.' });
    } catch {
      setNotice({ type: 'error', message: 'The PDF could not be generated. Try again or download the CSV.' });
    } finally {
      setExporting(null);
    }
  };

  const handleCsv = async () => {
    if (!canExportCsv || exporting) return;
    setExporting('csv');
    setNotice(null);
    try {
      const { exportRepositoriesCsv } = await import('../utils/exportCSV');
      exportRepositoriesCsv(repos, profile.login);
      setNotice({ type: 'success', message: 'Repository CSV downloaded.' });
    } catch {
      setNotice({ type: 'error', message: 'The CSV could not be generated. Try again.' });
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-topline">
        <Link to="/" className="back-link"><ArrowLeft size={15} aria-hidden="true" /> New search</Link>
        <span className="mono-label">ANALYSIS / @{profile.login}</span>
      </div>

      {(error || data.repositoryError) && (
        <div className="dashboard-error-banner" role="alert">
          <div>
            <strong>{error ? getErrorContent(error, profile.login).title : 'Repository data is incomplete'}</strong>
            <p>{error ? getErrorContent(error, profile.login).message : getShortErrorMessage(data.repositoryError)}</p>
          </div>
          <button type="button" className="button button-secondary" onClick={error ? retry : refresh} disabled={refreshing}>
            <RefreshCw size={15} aria-hidden="true" /> {refreshing ? 'Refreshing…' : 'Refresh data'}
          </button>
        </div>
      )}

      {shareFallback && (
        <div className="share-fallback" role="alert">
          <label htmlFor="share-link">Copy this analysis link</label>
          <div>
            <input id="share-link" className="text-input" readOnly value={shareFallback} onFocus={(event) => event.target.select()} onClick={(event) => event.target.select()} />
            <button type="button" className="button button-secondary" onClick={() => document.getElementById('share-link')?.select()}>Select link</button>
          </div>
        </div>
      )}

      <ProfileOverview profile={profile} onCopyUsername={handleCopyUsername} />

      <div className="dashboard-actions" aria-label="Profile actions">
        <div className="action-group">
          <button type="button" className="button button-secondary" onClick={handleShare}>
            <Share2 size={16} aria-hidden="true" /> Share profile
          </button>
          <button type="button" className="button button-secondary" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw size={16} className={refreshing ? 'spin' : ''} aria-hidden="true" />
            {refreshing ? 'Refreshing…' : 'Refresh data'}
          </button>
        </div>
        <div className="action-group export-group">
          <button
            type="button"
            className="button button-primary"
            onClick={handlePdf}
            disabled={!canExport || Boolean(exporting)}
            title={!canExport ? 'Complete repository data is required for the PDF report.' : undefined}
          >
            <FileDown size={16} aria-hidden="true" /> {exporting === 'pdf' ? 'Building PDF…' : 'Download PDF'}
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={handleCsv}
            disabled={!canExportCsv || Boolean(exporting)}
            title={!canExportCsv ? 'A complete repository list with at least one repository is required for CSV.' : undefined}
          >
            <FileSpreadsheet size={16} aria-hidden="true" /> {exporting === 'csv' ? 'Preparing CSV…' : 'Download CSV'}
          </button>
        </div>
      </div>
      {!canExport && <p className="export-note">Exports are paused until the complete repository list is available. Refresh to try again.</p>}

      <section className="metrics-section" aria-labelledby="metrics-heading">
        <div className="section-heading-row">
          <div>
            <p className="mono-label">ACCOUNT METRICS</p>
            <h2 id="metrics-heading">At a glance</h2>
          </div>
          <span className="fetched-at">Fetched {formatDate(fetchedAt, { withTime: true })}</span>
        </div>
        <dl className="stats-ledger">
          <StatCard label="Public repositories" value={formatNumber(profile.public_repos)} note="GitHub profile count" />
          <StatCard
            label="Total stars"
            value={data.repositoriesComplete ? formatNumber(totals.stars) : '—'}
            note={data.repositoriesComplete ? 'All public repo pages' : 'Repository list incomplete'}
          />
          <StatCard
            label="Total forks"
            value={data.repositoriesComplete ? formatNumber(totals.forks) : '—'}
            note={data.repositoriesComplete ? 'Includes forked repos' : 'Repository list incomplete'}
          />
          <StatCard label="Followers" value={formatNumber(profile.followers)} note="Public followers" />
          <StatCard label="Following" value={formatNumber(profile.following)} note="Public following" />
        </dl>
        <p className="calculation-note">
          {data.repositoriesComplete
            ? 'Stars and forks use every fetched repository page and include forked repositories.'
            : 'Star and fork totals are hidden until every repository page can be read.'}
        </p>

        <dl className="profile-insights">
          <div><dt>Account created</dt><dd>{formatDate(profile.created_at)}</dd></div>
          <div>
            <dt>Most recently updated</dt>
            <dd>{latestRepository ? <a href={latestRepository.html_url} target="_blank" rel="noreferrer">{latestRepository.name}</a> : 'No public repositories'}</dd>
          </div>
          <div>
            <dt>Most-starred repository</dt>
            <dd>{mostStarredRepository ? <a href={mostStarredRepository.html_url} target="_blank" rel="noreferrer">{mostStarredRepository.name}</a> : 'No public repositories'}</dd>
          </div>
        </dl>
      </section>

      <div className="dashboard-grid">
        <RepoList repositories={repos} repositoryError={data.repositoryError} />
        <aside className="dashboard-aside">
          <section className="language-panel" aria-labelledby="language-heading">
            <div className="section-heading-row">
              <div>
                <p className="mono-label">LANGUAGE BYTES</p>
                <h2 id="language-heading">Language mix</h2>
              </div>
            </div>
            {data.repositoriesComplete ? (
              <LanguageChart distribution={distribution} chartRef={chartRef} />
            ) : (
              <EmptyState
                title="Language mix unavailable"
                message="The repository list must be read completely before language bytes can be aggregated. Refresh to try again."
              />
            )}
          </section>
          <section className="data-notes">
            <p className="mono-label">RECORD NOTES</p>
            <h2>About this record</h2>
            <dl>
              <div><dt>Source</dt><dd>GitHub REST API</dd></div>
              <div><dt>Scope</dt><dd>Public repositories, including forks</dd></div>
              <div><dt>Retrieved</dt><dd>{formatDate(fetchedAt, { withTime: true })}</dd></div>
            </dl>
            <Link to="/about" className="text-link">Read the full method <span aria-hidden="true">→</span></Link>
          </section>
        </aside>
      </div>
      <Toast notice={notice} onClose={closeNotice} />
    </div>
  );
}
