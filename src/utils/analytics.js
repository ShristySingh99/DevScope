import { LANGUAGE_CHART_LIMIT } from '../constants/config';

export function sumRepositoryMetrics(repositories = []) {
  return repositories.reduce(
    (totals, repository) => ({
      stars: totals.stars + (Number(repository.stargazers_count) || 0),
      forks: totals.forks + (Number(repository.forks_count) || 0),
    }),
    { stars: 0, forks: 0 },
  );
}

export function getLanguageOptions(repositories = []) {
  return [...new Set(repositories.map((repository) => repository.language).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
}

export function filterAndSortRepositories(
  repositories = [],
  { query = '', language = 'all', sort = 'updated' } = {},
) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = repositories.filter((repository) => {
    const matchesQuery = !normalizedQuery
      || String(repository.name || '').toLocaleLowerCase().includes(normalizedQuery);
    const matchesLanguage = language === 'all' || repository.language === language;
    return matchesQuery && matchesLanguage;
  });

  return [...filtered].sort((a, b) => {
    if (sort === 'stars') {
      const starDifference = (b.stargazers_count || 0) - (a.stargazers_count || 0);
      if (starDifference !== 0) return starDifference;
    }
    if (sort === 'name') return String(a.name).localeCompare(String(b.name));

    const dateDifference = new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
    if (dateDifference !== 0 && Number.isFinite(dateDifference)) return dateDifference;
    return String(a.name).localeCompare(String(b.name));
  });
}

export function getTopRepositories(repositories = [], limit = 5) {
  return [...repositories]
    .sort((a, b) => {
      const starDifference = (b.stargazers_count || 0) - (a.stargazers_count || 0);
      if (starDifference !== 0) return starDifference;
      return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
    })
    .slice(0, limit);
}

export function getLatestRepository(repositories = []) {
  return [...repositories].sort(
    (a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0),
  )[0] || null;
}

export function createEmptyLanguageResult(repositoriesTotal = 0) {
  return {
    byLanguage: {},
    repositoriesRead: 0,
    repositoriesTotal,
    failures: 0,
    unread: repositoriesTotal,
    rateLimited: false,
    complete: repositoriesTotal === 0,
  };
}

export function buildLanguageDistribution(languageData = createEmptyLanguageResult()) {
  const entries = Object.entries(languageData.byLanguage || {})
    .filter(([, bytes]) => Number(bytes) > 0)
    .map(([name, bytes]) => ({ name, bytes: Number(bytes) }))
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));

  const totalBytes = entries.reduce((total, entry) => total + entry.bytes, 0);
  const items = entries.map((entry) => ({
    ...entry,
    percent: totalBytes > 0 ? (entry.bytes / totalBytes) * 100 : 0,
  }));

  let chartItems = items;
  if (items.length > LANGUAGE_CHART_LIMIT) {
    const visible = items.slice(0, LANGUAGE_CHART_LIMIT);
    const remaining = items.slice(LANGUAGE_CHART_LIMIT);
    chartItems = [
      ...visible,
      {
        name: 'Other',
        bytes: remaining.reduce((total, item) => total + item.bytes, 0),
        percent: remaining.reduce((total, item) => total + item.percent, 0),
      },
    ];
  }

  const repositoriesRead = languageData.repositoriesRead || 0;
  const repositoriesTotal = languageData.repositoriesTotal || 0;
  const failures = languageData.failures || 0;
  const unread = languageData.unread ?? Math.max(0, repositoriesTotal - repositoriesRead - failures);

  return {
    items,
    chartItems,
    totalBytes,
    repositoriesRead,
    repositoriesTotal,
    failures,
    unread,
    rateLimited: Boolean(languageData.rateLimited),
    rateLimitResetAt: languageData.rateLimitResetAt || null,
    complete: Boolean(languageData.complete) && repositoriesRead === repositoriesTotal,
    partial: !languageData.complete || repositoriesRead < repositoriesTotal || failures > 0,
  };
}
