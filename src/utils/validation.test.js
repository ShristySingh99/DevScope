import { describe, expect, it } from 'vitest';
import { normalizeUsername, validateUsername } from './validation';

describe('username validation', () => {
  it('trims whitespace and accepts an optional @ prefix', () => {
    expect(normalizeUsername('  @octocat  ')).toBe('octocat');
    expect(validateUsername('  @octocat  ')).toBeNull();
  });

  it.each(['', '   ', '@'])('rejects empty input %j', (value) => {
    expect(validateUsername(value)).toBe('Enter a GitHub username.');
  });

  it.each(['bad_user', 'bad user', '-octocat', 'octocat-', 'octo--cat'])(
    'rejects invalid username %s',
    (value) => expect(validateUsername(value)).not.toBeNull(),
  );

  it('accepts letters, numbers, and single hyphens', () => {
    expect(validateUsername('Back-Spaces-2026')).toBeNull();
  });

  it('rejects names longer than GitHub’s limit', () => {
    expect(validateUsername('a'.repeat(40))).not.toBeNull();
  });
});
