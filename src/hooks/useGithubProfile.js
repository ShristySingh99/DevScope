import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, fetchProfileAnalysis } from '../services/githubApi';
import { readAnalysisCache, writeAnalysisCache } from '../utils/cache';
import { normalizeUsername, validateUsername } from '../utils/validation';

export default function useGithubProfile(username) {
  const normalizedUsername = normalizeUsername(username);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(null);
  const dataRef = useRef(null);
  const requestId = useRef(0);
  const abortRef = useRef(null);

  const load = useCallback(async (force = false) => {
    const id = ++requestId.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const validationError = validateUsername(normalizedUsername);
    if (validationError) {
      dataRef.current = null;
      setData(null);
      setLoading(false);
      setRefreshing(false);
      setProgress(null);
      setError(new ApiError(validationError, 'VALIDATION'));
      return;
    }

    const cached = force ? null : readAnalysisCache(normalizedUsername);
    if (cached) {
      dataRef.current = cached;
      setData(cached);
      setError(null);
      setLoading(false);
      setRefreshing(false);
      setProgress(null);
      abortRef.current = null;
      return;
    }

    const hasData = Boolean(dataRef.current);
    setError(null);
    setProgress(null);
    if (hasData) {
      setLoading(false);
      setRefreshing(force);
    } else {
      setLoading(true);
      setRefreshing(false);
    }

    try {
      const result = await fetchProfileAnalysis(normalizedUsername, {
        signal: controller.signal,
        onProgress: (nextProgress) => {
          if (id === requestId.current) setProgress(nextProgress);
        },
      });
      if (id !== requestId.current) return;

      dataRef.current = result;
      setData(result);
      writeAnalysisCache(normalizedUsername, result);
      setError(null);
      setLoading(false);
      setRefreshing(false);
      setProgress(null);
    } catch (requestError) {
      if (id !== requestId.current || requestError.code === 'ABORTED') return;
      const normalizedError = requestError instanceof ApiError
        ? requestError
        : new ApiError('An unexpected error occurred while reading GitHub.', 'API_ERROR', {
          cause: requestError,
        });
      setError(normalizedError);
      setLoading(false);
      setRefreshing(false);
      setProgress(null);
    } finally {
      if (id === requestId.current) abortRef.current = null;
    }
  }, [normalizedUsername]);

  useEffect(() => {
    // A route change must never show the previous user's record.
    dataRef.current = null;
    setData(null);
    setError(null);
    setProgress(null);
    load(false);

    return () => {
      requestId.current += 1;
      abortRef.current?.abort();
    };
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);
  const retry = useCallback(() => load(false), [load]);

  return { data, loading, refreshing, error, progress, refresh, retry };
}
