import { useEffect, useId, useMemo, useState } from 'react';
import { ExternalLink, Star, GitFork } from 'lucide-react';
import { REPOS_PER_VIEW } from '../constants/config';
import {
  filterAndSortRepositories,
  getLanguageOptions,
} from '../utils/analytics';
import { formatDate, formatNumber } from '../utils/format';
import { getShortErrorMessage } from '../utils/errors';
import EmptyState from './EmptyState';

function RepoRow({ repository }) {
  return (
    <li className="repo-row">
      <div className="repo-primary">
        <div className="repo-name-line">
          <a href={repository.html_url} target="_blank" rel="noreferrer" className="repo-name">
            {repository.name}
          </a>
          <a
            href={repository.html_url}
            target="_blank"
            rel="noreferrer"
            className="icon-button repo-external"
            aria-label={`Open ${repository.name} on GitHub`}
          >
            <ExternalLink size={15} aria-hidden="true" />
          </a>
        </div>
        <p className="repo-description">{repository.description || 'No description provided.'}</p>
        <div className="repo-mobile-meta">
          <span>{repository.language || 'Language not detected'}</span>
          <span>Updated {formatDate(repository.updated_at)}</span>
        </div>
      </div>
      <div className="repo-language">{repository.language || '—'}</div>
      <div className="repo-numbers">
        <span title="Stars"><Star size={14} aria-hidden="true" />{formatNumber(repository.stargazers_count)}</span>
        <span title="Forks"><GitFork size={14} aria-hidden="true" />{formatNumber(repository.forks_count)}</span>
      </div>
      <div className="repo-updated">Updated<br /><span>{formatDate(repository.updated_at)}</span></div>
    </li>
  );
}

export default function RepoList({ repositories, repositoryError }) {
  const searchId = useId();
  const languageId = useId();
  const sortId = useId();
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('all');
  const [sort, setSort] = useState('updated');
  const [visibleCount, setVisibleCount] = useState(REPOS_PER_VIEW);

  const languageOptions = useMemo(() => getLanguageOptions(repositories), [repositories]);
  const filtered = useMemo(
    () => filterAndSortRepositories(repositories, { query, language, sort }),
    [repositories, query, language, sort],
  );

  useEffect(() => setVisibleCount(REPOS_PER_VIEW), [query, language, sort]);

  const visible = filtered.slice(0, visibleCount);
  const clearFilters = () => {
    setQuery('');
    setLanguage('all');
    setSort('updated');
  };

  return (
    <section className="repo-section" aria-labelledby="repo-heading">
      <div className="section-heading-row">
        <div>
          <p className="mono-label">REPOSITORY LEDGER</p>
          <h2 id="repo-heading">Public repositories</h2>
        </div>
        <span className="result-count">{filtered.length} {filtered.length === 1 ? 'repo' : 'repos'}</span>
      </div>

      {repositoryError && (
        <p className="inline-warning" role="alert">
          Repository data is incomplete: {getShortErrorMessage(repositoryError)}
        </p>
      )}

      {repositories.length > 0 && (
        <div className="repo-controls">
          <div className="control-field control-search">
            <label htmlFor={searchId}>Find a repository</label>
            <input
              id={searchId}
              className="text-input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name"
            />
          </div>
          <div className="control-field">
            <label htmlFor={languageId}>Language</label>
            <select id={languageId} value={language} onChange={(event) => setLanguage(event.target.value)}>
              <option value="all">All languages</option>
              {languageOptions.map((option) => <option value={option} key={option}>{option}</option>)}
            </select>
          </div>
          <div className="control-field">
            <label htmlFor={sortId}>Sort by</label>
            <select id={sortId} value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="updated">Recently updated</option>
              <option value="stars">Most stars</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </div>
      )}

      {repositories.length === 0 ? (
        <EmptyState
          title={repositoryError ? 'Repository list unavailable' : 'No public repositories yet'}
          message={repositoryError
            ? getShortErrorMessage(repositoryError)
            : 'This profile is readable, but GitHub has not listed any public repositories for it.'}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No repositories match"
          message="Try a different name or language filter."
          action={<button type="button" className="button button-secondary" onClick={clearFilters}>Clear filters</button>}
        />
      ) : (
        <>
          <div className="repo-table-header" aria-hidden="true">
            <span>Repository</span><span>Language</span><span>Stars / forks</span><span>Last update</span>
          </div>
          <ul className="repo-list">
            {visible.map((repository) => <RepoRow repository={repository} key={repository.id} />)}
          </ul>
          <div className="repo-list-footer">
            <span>Showing {visible.length} of {filtered.length} matching repositories</span>
            {visibleCount < filtered.length && (
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setVisibleCount((count) => count + REPOS_PER_VIEW)}
              >
                Load more repositories
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
