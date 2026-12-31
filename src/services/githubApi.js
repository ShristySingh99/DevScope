import {
  GITHUB_API_BASE,
  LANGUAGE_CONCURRENCY,
  MAX_REPO_PAGES,
  REPO_PAGE_SIZE,
  REQUEST_TIMEOUT_MS,
} from '../constants/config';
import { createEmptyLanguageResult } from '../utils/analytics';

export class ApiError extends Error {
  constructor(message, code = 'API_ERROR', { status = 0, resetAt = null, cause = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.resetAt = resetAt;
    this.cause = cause;
  }
}

function userNotFound(username) {
  return new ApiError(`No public GitHub user was found for ${username}.`, 'USER_NOT_FOUND', {
    status: 404,
  });
}

function responseError(response, payload) {
  const message = payload?.message || `GitHub returned an unexpected response (${response.status}).`;
  const remaining = response.headers.get('x-ratelimit-remaining');
  const reset = response.headers.get('x-ratelimit-reset');
  const resetAt = reset && Number.isFinite(Number(reset))
    ? new Date(Number(reset) * 1000)
    : null;
  const isRateLimit = response.status === 429
    || (response.status === 403 && (remaining === '0' || /rate limit/i.test(message)));

  if (isRateLimit) {
    return new ApiError(
      'GitHub’s unauthenticated request limit has been reached.',
      'RATE_LIMIT',
      { status: response.status, resetAt },
    );
  }
  if (response.status === 404) {
    return new ApiError(message, 'NOT_FOUND', { status: response.status });
  }
  if (response.status >= 500) {
    return new ApiError('GitHub is having a temporary problem.', 'SERVER_ERROR', {
      status: response.status,
    });
  }
  return new ApiError(message, 'API_ERROR', { status: response.status });
}

async function request(path, { signal, timeout = REQUEST_TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  let timedOut = false;
  const abortFromCaller = () => controller.abort();

  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', abortFromCaller, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeout);

  try {
    const response = await fetch(`${GITHUB_API_BASE}${path}`, {
      signal: controller.signal,
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
    const text = await response.text();
    let payload = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }

    if (!response.ok) throw responseError(response, payload);
    return { data: payload, response };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) {
      if (timedOut) {
        throw new ApiError('GitHub took too long to respond. Try again.', 'TIMEOUT');
      }
      throw new ApiError('The request was cancelled.', 'ABORTED', { cause: error });
    }
    if (error instanceof TypeError) {
      throw new ApiError(
        'The app could not reach GitHub. Check your connection and try again.',
        'NETWORK',
        { cause: error },
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abortFromCaller);
  }
}

export async function getUser(username, { signal } = {}) {
  try {
    const { data } = await request(`/users/${encodeURIComponent(username)}`, { signal });
    return data;
  } catch (error) {
    if (error.code === 'NOT_FOUND') throw userNotFound(username);
    throw error;
  }
}

export async function getRepositories(username, { signal, onProgress } = {}) {
  const repos = [];
  let page = 1;

  while (page <= MAX_REPO_PAGES) {
    try {
      const query = new URLSearchParams({
        per_page: String(REPO_PAGE_SIZE),
        page: String(page),
        sort: 'updated',
        direction: 'desc',
        type: 'owner',
      });
      const { data } = await request(`/users/${encodeURIComponent(username)}/repos?${query}`, {
        signal,
      });
      if (!Array.isArray(data)) {
        throw new ApiError('GitHub returned an unexpected repository list.', 'API_ERROR');
      }

      repos.push(...data);
      onProgress?.({ stage: 'repositories', page, current: repos.length });

      if (data.length < REPO_PAGE_SIZE) return { repos, complete: true, error: null };
      page += 1;
    } catch (error) {
      if (error.code === 'ABORTED') throw error;
      if (error.code === 'NOT_FOUND' && page === 1) throw userNotFound(username);
      return { repos, complete: false, error };
    }
  }

  return {
    repos,
    complete: false,
    error: new ApiError('The repository list is too large to read safely.', 'API_ERROR'),
  };
}

export async function getLanguagesForRepositories(repositories = [], { signal, onProgress } = {}) {
  const byLanguage = {};
  let nextIndex = 0;
  let settled = 0;
  let repositoriesRead = 0;
  let failures = 0;
  let rateLimited = false;
  let rateLimitResetAt = null;
  let stopped = false;

  const reportProgress = () => {
    onProgress?.({
      stage: 'languages',
      current: settled,
      total: repositories.length,
      repositoriesRead,
      failures,
      rateLimited,
    });
  };

  async function worker() {
    while (!stopped) {
      const index = nextIndex;
      if (index >= repositories.length) return;
      nextIndex += 1;
      const repository = repositories[index];
      const owner = repository.owner?.login || repository.full_name?.split('/')[0];

      try {
        if (!owner || !repository.name) throw new ApiError('Repository owner is missing.', 'API_ERROR');
        const { data } = await request(
          `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repository.name)}/languages`,
          { signal },
        );
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          Object.entries(data).forEach(([language, bytes]) => {
            const amount = Number(bytes);
            if (Number.isFinite(amount) && amount > 0) {
              byLanguage[language] = (byLanguage[language] || 0) + amount;
            }
          });
        }
        repositoriesRead += 1;
      } catch (error) {
        if (error.code === 'ABORTED') throw error;
        if (error.code === 'RATE_LIMIT') {
          rateLimited = true;
          rateLimitResetAt = error.resetAt || rateLimitResetAt;
          stopped = true;
        } else {
          failures += 1;
        }
      } finally {
        settled += 1;
        reportProgress();
      }
    }
  }

  const workerCount = Math.min(LANGUAGE_CONCURRENCY, repositories.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  const unread = Math.max(0, repositories.length - repositoriesRead - failures);
  return {
    byLanguage,
    repositoriesRead,
    repositoriesTotal: repositories.length,
    failures,
    unread,
    rateLimited,
    rateLimitResetAt,
    complete: repositoriesRead === repositories.length && !rateLimited,
  };
}

export async function fetchProfileAnalysis(username, { signal, onProgress } = {}) {
  const profile = await getUser(username, { signal });
  const repositoryResult = await getRepositories(username, { signal, onProgress });
  const fetchedAt = new Date().toISOString();

  if (!repositoryResult.complete) {
    return {
      profile,
      repos: repositoryResult.repos,
      languages: createEmptyLanguageResult(repositoryResult.repos.length),
      repositoriesComplete: false,
      repositoryError: repositoryResult.error,
      fetchedAt,
    };
  }

  const languages = await getLanguagesForRepositories(repositoryResult.repos, {
    signal,
    onProgress,
  });

  return {
    profile,
    repos: repositoryResult.repos,
    languages,
    repositoriesComplete: true,
    repositoryError: null,
    fetchedAt,
  };
}
