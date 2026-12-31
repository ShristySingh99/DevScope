export function normalizeUsername(value = '') {
  return String(value).trim().replace(/^@/, '');
}

export function validateUsername(value) {
  const username = normalizeUsername(value);

  if (!username) return 'Enter a GitHub username.';
  if (username.length > 39) return 'GitHub usernames can be up to 39 characters.';
  if (!/^[a-zA-Z0-9-]+$/.test(username)) {
    return 'Use only letters, numbers, or single hyphens.';
  }
  if (username.startsWith('-') || username.endsWith('-')) {
    return 'A username cannot start or end with a hyphen.';
  }
  if (username.includes('--')) return 'Use single hyphens, not consecutive hyphens.';

  return null;
}

export function isValidUsername(value) {
  return validateUsername(value) === null;
}
