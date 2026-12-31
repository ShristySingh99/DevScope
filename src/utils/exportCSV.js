import Papa from 'papaparse';

export const CSV_COLUMNS = [
  'repository_name',
  'description',
  'primary_language',
  'stars',
  'forks',
  'repository_url',
  'created_date',
  'last_updated_date',
];

function csvText(value) {
  const text = value === null || value === undefined ? '' : String(value);
  // Prevent spreadsheet programs from interpreting user text as a formula.
  if (/^\s*[=+\-@]/.test(text)) return `'${text}`;
  return text;
}

export function buildCsvRows(repositories = []) {
  return repositories.map((repository) => ({
    repository_name: csvText(repository.name),
    description: csvText(repository.description),
    primary_language: csvText(repository.language),
    stars: Number(repository.stargazers_count) || 0,
    forks: Number(repository.forks_count) || 0,
    repository_url: csvText(repository.html_url),
    created_date: repository.created_at || '',
    last_updated_date: repository.updated_at || '',
  }));
}

export function repositoriesToCsv(repositories = []) {
  const rows = buildCsvRows(repositories);
  return Papa.unparse({
    fields: CSV_COLUMNS,
    data: rows.map((row) => CSV_COLUMNS.map((column) => row[column])),
  });
}

function filenamePart(username) {
  return String(username).replace(/[^a-zA-Z0-9-]/g, '-');
}

export function exportRepositoriesCsv(repositories, username) {
  const csv = repositoriesToCsv(repositories);
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `DevScope_${filenamePart(username)}_Repositories.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  return csv;
}
