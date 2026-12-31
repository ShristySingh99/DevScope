import { formatDate } from './format';

export function getErrorContent(error, username = '') {
  const code = error?.code || 'API_ERROR';

  switch (code) {
    case 'VALIDATION':
      return {
        title: 'Check the username',
        message: error?.message || 'Enter a valid GitHub username.',
        retryable: false,
      };
    case 'USER_NOT_FOUND':
      return {
        title: 'GitHub user not found',
        message: `We couldn’t find a public GitHub profile for ${username ? `@${username}` : 'that username'}. Check the spelling or try another username.`,
        retryable: false,
      };
    case 'RATE_LIMIT': {
      const reset = error.resetAt ? formatDate(error.resetAt, { withTime: true }) : null;
      return {
        title: 'GitHub’s request limit is reached',
        message: `GitHub limits unauthenticated requests. ${reset ? `The limit resets around ${reset}.` : 'Please wait a little before trying again.'} Your username is still here.`,
        retryable: true,
      };
    }
    case 'NETWORK':
      return {
        title: 'GitHub could not be reached',
        message: 'Check your internet connection and try again. Your entered username has been kept.',
        retryable: true,
      };
    case 'TIMEOUT':
      return {
        title: 'The request took too long',
        message: 'GitHub did not respond in time. Try again, or check your connection.',
        retryable: true,
      };
    case 'SERVER_ERROR':
      return {
        title: 'GitHub is having a temporary problem',
        message: 'The public API returned a server error. Try again in a moment.',
        retryable: true,
      };
    case 'ABORTED':
      return {
        title: 'The request was cancelled',
        message: 'Start the analysis again when you are ready.',
        retryable: true,
      };
    default:
      return {
        title: 'GitHub could not complete this request',
        message: error?.message || 'Something went wrong while reading the public profile. Try again.',
        retryable: true,
      };
  }
}

export function getShortErrorMessage(error) {
  const content = getErrorContent(error);
  if (error?.code === 'RATE_LIMIT') {
    const reset = error.resetAt ? ` It resets around ${formatDate(error.resetAt, { withTime: true })}.` : '';
    return `GitHub’s request limit stopped this fetch.${reset} Refresh when the limit resets.`;
  }
  if (error?.code === 'NETWORK') return 'The network connection was interrupted. Refresh to try again.';
  return content.message;
}
