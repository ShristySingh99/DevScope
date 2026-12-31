export function formatNumber(value, locale) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return new Intl.NumberFormat(locale).format(number);
}

export function formatDate(value, { withTime = false, locale } = {}) {
  if (!value) return 'Not provided';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not provided';

  return new Intl.DateTimeFormat(
    locale,
    withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' },
  ).format(date);
}

export function formatBytes(value, locale) {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const unitIndex = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const amount = bytes / 1024 ** unitIndex;
  const digits = unitIndex === 0 || amount >= 100 ? 0 : 1;

  return `${new Intl.NumberFormat(locale, {
    maximumFractionDigits: digits,
  }).format(amount)} ${units[unitIndex]}`;
}

export function displayText(value, fallback = 'Not provided') {
  if (value === null || value === undefined || String(value).trim() === '') {
    return fallback;
  }
  return String(value);
}
