import { describe, expect, it } from 'vitest';
import {
  buildLanguageDistribution,
  filterAndSortRepositories,
  getTopRepositories,
  sumRepositoryMetrics,
} from './analytics';

const repositories = [
  { id: 1, name: 'alpha', language: 'JavaScript', stargazers_count: 4, forks_count: 2, updated_at: '2026-01-01' },
  { id: 2, name: 'beta', language: 'Python', stargazers_count: 10, forks_count: 1, updated_at: '2026-03-01' },
  { id: 3, name: 'gamma', language: null, stargazers_count: 2, forks_count: 5, updated_at: '2026-02-01' },
];

describe('repository analytics', () => {
  it('aggregates stars and forks across the complete list', () => {
    expect(sumRepositoryMetrics(repositories)).toEqual({ stars: 16, forks: 8 });
  });

  it('filters by name and primary language', () => {
    expect(filterAndSortRepositories(repositories, { query: 'ALP' }).map((repo) => repo.name)).toEqual(['alpha']);
    expect(filterAndSortRepositories(repositories, { language: 'Python' }).map((repo) => repo.name)).toEqual(['beta']);
  });

  it('sorts by stars and recently updated dates', () => {
    expect(filterAndSortRepositories(repositories, { sort: 'stars' }).map((repo) => repo.name)).toEqual(['beta', 'alpha', 'gamma']);
    expect(filterAndSortRepositories(repositories, { sort: 'updated' }).map((repo) => repo.name)).toEqual(['beta', 'gamma', 'alpha']);
  });

  it('ranks top repositories by stars', () => {
    expect(getTopRepositories(repositories, 2).map((repo) => repo.name)).toEqual(['beta', 'alpha']);
  });
});

describe('language distribution', () => {
  it('calculates percentages from aggregated bytes', () => {
    const result = buildLanguageDistribution({
      byLanguage: { JavaScript: 75, Python: 25 },
      repositoriesRead: 2,
      repositoriesTotal: 2,
      failures: 0,
      unread: 0,
      complete: true,
    });
    expect(result.totalBytes).toBe(100);
    expect(result.items.map((item) => item.percent)).toEqual([75, 25]);
    expect(result.partial).toBe(false);
  });

  it('groups languages beyond the chart limit as Other', () => {
    const result = buildLanguageDistribution({
      byLanguage: { A: 50, B: 20, C: 10, D: 8, E: 6, F: 4, G: 2 },
      repositoriesRead: 7,
      repositoriesTotal: 7,
      complete: true,
    });
    expect(result.chartItems).toHaveLength(6);
    expect(result.chartItems.at(-1).name).toBe('Other');
    expect(result.chartItems.at(-1).bytes).toBe(6);
  });

  it('marks rate-limited or failed reads as partial', () => {
    const result = buildLanguageDistribution({
      byLanguage: { JavaScript: 10 },
      repositoriesRead: 1,
      repositoriesTotal: 3,
      failures: 0,
      unread: 2,
      rateLimited: true,
      complete: false,
    });
    expect(result.partial).toBe(true);
    expect(result.unread).toBe(2);
  });
});
