import { describe, expect, it } from 'vitest';
import { exportProfilePdf } from './exportPDF';

describe('PDF report generation', () => {
  it('creates a readable multi-page A4 report with long repository content', async () => {
    const profile = {
      login: 'octocat',
      name: 'The Octocat',
      bio: 'A public profile biography used to verify text wrapping.',
      avatar_url: null,
      html_url: 'https://github.com/octocat',
      public_repos: 7,
      followers: 180,
      following: 9,
      created_at: '2011-01-25T18:44:36Z',
    };
    const repos = Array.from({ length: 7 }, (_, index) => ({
      id: index + 1,
      name: `repository-with-a-long-name-${index + 1}`,
      description: 'A long description with commas, "quotes", and enough text to exercise safe wrapping across report pages.',
      language: index % 2 ? 'Python' : 'JavaScript',
      stargazers_count: 20 - index,
      forks_count: index,
      html_url: `https://github.com/octocat/repository-with-a-long-name-${index + 1}`,
      created_at: '2025-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      owner: { login: 'octocat' },
    }));

    const doc = await exportProfilePdf({
      profile,
      repos,
      languages: {
        byLanguage: { JavaScript: 700, Python: 300 },
        repositoriesRead: 7,
        repositoriesTotal: 7,
        failures: 0,
        unread: 0,
        complete: true,
      },
      fetchedAt: '2026-12-29T08:00:00Z',
      chartImage: null,
      download: false,
    });

    expect(doc.getNumberOfPages()).toBeGreaterThan(1);
    expect(doc.output('arraybuffer').byteLength).toBeGreaterThan(1000);
  });
});
