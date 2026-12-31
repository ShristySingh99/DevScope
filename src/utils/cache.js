import {
  ANALYSIS_CACHE_MAX_BYTES,
  ANALYSIS_CACHE_PREFIX,
  ANALYSIS_CACHE_TTL_MS,
} from '../constants/config';

function storageAvailable() {
  return typeof sessionStorage !== 'undefined';
}

export function readAnalysisCache(username, { now = Date.now(), ttl = ANALYSIS_CACHE_TTL_MS } = {}) {
  if (!storageAvailable()) return null;

  try {
    const raw = sessionStorage.getItem(`${ANALYSIS_CACHE_PREFIX}${username.toLowerCase()}`);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!entry || !Number.isFinite(entry.savedAt) || now - entry.savedAt > ttl) return null;
    const data = entry.data;
    if (!data?.profile || !Array.isArray(data?.repos) || data.repositoriesComplete === false) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function writeAnalysisCache(username, data) {
  if (!storageAvailable() || data.repositoriesComplete === false) return false;

  try {
    const raw = JSON.stringify({ savedAt: Date.now(), data });
    if (raw.length > ANALYSIS_CACHE_MAX_BYTES) return false;
    sessionStorage.setItem(`${ANALYSIS_CACHE_PREFIX}${username.toLowerCase()}`, raw);
    return true;
  } catch {
    // Storage can be unavailable in private browsing or when its quota is full.
    return false;
  }
}

export function clearAnalysisCache(username) {
  if (!storageAvailable()) return;
  try {
    sessionStorage.removeItem(`${ANALYSIS_CACHE_PREFIX}${username.toLowerCase()}`);
  } catch {
    // Cache cleanup is best-effort; analysis still works without storage.
  }
}
