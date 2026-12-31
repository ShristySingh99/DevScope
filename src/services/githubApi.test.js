import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLanguagesForRepositories, getRepositories, getUser } from './githubApi';

function jsonResponse(body, { status = 200, headers = {} } = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('GitHub API errors', () => {
  it('maps a missing profile to USER_NOT_FOUND', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ message: 'Not Found' }, { status: 404 })));
    await expect(getUser('missing-user')).rejects.toMatchObject({ code: 'USER_NOT_FOUND', status: 404 });
  });

  it('maps an exhausted rate limit to RATE_LIMIT with reset time', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(
      { message: 'API rate limit exceeded' },
      { status: 403, headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1893456000' } },
    )));
    await expect(getUser('octocat')).rejects.toMatchObject({ code: 'RATE_LIMIT', status: 403 });
  });

  it('maps a network failure without losing the error category', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(getUser('octocat')).rejects.toMatchObject({ code: 'NETWORK' });
  });
});

describe('repository pagination', () => {
  it('follows pages until a short page is returned', async () => {
    const firstPage = Array.from({ length: 100 }, (_, index) => ({ id: index, name: `repo-${index}` }));
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse(firstPage))
      .mockResolvedValueOnce(jsonResponse([{ id: 100, name: 'last' }]));
    vi.stubGlobal('fetch', fetchMock);

    const result = await getRepositories('octocat');
    expect(result.complete).toBe(true);
    expect(result.repos).toHaveLength(101);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toContain('page=2');
  });

  it('returns partial repository data with the original error', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(jsonResponse(Array.from({ length: 100 }, (_, index) => ({ id: index }))))
      .mockResolvedValueOnce(jsonResponse({ message: 'Server unavailable' }, { status: 500 })));
    const result = await getRepositories('octocat');
    expect(result.complete).toBe(false);
    expect(result.repos).toHaveLength(100);
    expect(result.error).toMatchObject({ code: 'SERVER_ERROR' });
  });
});

describe('language reads', () => {
  it('keeps successful language data when another request hits the rate limit', async () => {
    const repositories = [
      { name: 'one', owner: { login: 'octocat' } },
      { name: 'two', owner: { login: 'octocat' } },
      { name: 'three', owner: { login: 'octocat' } },
    ];
    vi.stubGlobal('fetch', vi.fn((url) => {
      if (url.includes('/two/')) {
        return Promise.resolve(jsonResponse({ message: 'rate limit exceeded' }, {
          status: 403,
          headers: { 'x-ratelimit-remaining': '0' },
        }));
      }
      return Promise.resolve(jsonResponse({ JavaScript: 100 }));
    }));

    const result = await getLanguagesForRepositories(repositories);
    expect(result.byLanguage.JavaScript).toBe(200);
    expect(result.rateLimited).toBe(true);
    expect(result.complete).toBe(false);
    expect(result.repositoriesRead).toBe(2);
  });
});
