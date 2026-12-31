import { describe, expect, it } from 'vitest';
import Papa from 'papaparse';
import { CSV_COLUMNS, buildCsvRows, repositoriesToCsv } from './exportCSV';

describe('repository CSV export', () => {
  it('includes every required column and preserves special characters', () => {
    const csv = repositoriesToCsv([{
      name: 'repo,one',
      description: 'A "quoted" description\nwith a line break',
      language: 'JavaScript',
      stargazers_count: 3,
      forks_count: 1,
      html_url: 'https://github.com/owner/repo,one',
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-02-01T00:00:00Z',
    }]);
    const parsed = Papa.parse(csv, { header: true });
    expect(parsed.data[0]).toEqual({
      repository_name: 'repo,one',
      description: 'A "quoted" description\nwith a line break',
      primary_language: 'JavaScript',
      stars: '3',
      forks: '1',
      repository_url: 'https://github.com/owner/repo,one',
      created_date: '2026-01-01T00:00:00Z',
      last_updated_date: '2026-02-01T00:00:00Z',
    });
    expect(Object.keys(parsed.data[0])).toEqual(CSV_COLUMNS);
  });

  it('uses empty cells for missing optional values and zero for missing counts', () => {
    const [row] = buildCsvRows([{ name: 'empty' }]);
    expect(row.description).toBe('');
    expect(row.primary_language).toBe('');
    expect(row.stars).toBe(0);
    expect(row.forks).toBe(0);
  });

  it('neutralizes spreadsheet formulas in user-provided text', () => {
    const [row] = buildCsvRows([{ name: 'safe', description: '=HYPERLINK("bad")' }]);
    expect(row.description).toBe('\'=HYPERLINK("bad")');
  });
});
