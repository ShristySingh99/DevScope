import { useMemo } from 'react';
import { ArcElement, Chart as ChartJS, Tooltip } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { useTheme } from '../context/ThemeContext';
import { formatBytes, formatDate, formatNumber } from '../utils/format';
import EmptyState from './EmptyState';

ChartJS.register(ArcElement, Tooltip);

const palettes = {
  light: ['#2454c6', '#0f766e', '#a16207', '#a13d68', '#6d28d9', '#64748b'],
  dark: ['#9db7ff', '#5eead4', '#f6c96b', '#f49ac1', '#c4b5fd', '#cbd5e1'],
};

function emptyMessage(distribution) {
  if (distribution.repositoriesTotal === 0) {
    return 'This profile has no public repositories to measure.';
  }
  if (distribution.rateLimited) {
    const reset = distribution.rateLimitResetAt
      ? ` The limit resets around ${formatDate(distribution.rateLimitResetAt, { withTime: true })}.`
      : '';
    return `GitHub’s request limit stopped language reads after ${distribution.repositoriesRead} of ${distribution.repositoriesTotal} repositories.${reset}`;
  }
  if (distribution.unread > 0) {
    return `${distribution.unread} repositories could not be read for language data. Refresh to try again.`;
  }
  if (distribution.failures > 0) {
    return `${distribution.failures} repositories could not be read for language data.`;
  }
  return 'GitHub did not return language bytes for these repositories.';
}

export default function LanguageChart({ distribution, chartRef }) {
  const { theme } = useTheme();
  const colors = palettes[theme];
  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const data = useMemo(() => ({
    labels: distribution.chartItems.map((item) => item.name),
    datasets: [{
      data: distribution.chartItems.map((item) => item.bytes),
      backgroundColor: distribution.chartItems.map((_, index) => colors[index % colors.length]),
      borderColor: theme === 'dark' ? '#111820' : '#f5f4ef',
      borderWidth: 2,
      hoverOffset: 4,
    }],
  }), [distribution.chartItems, colors, theme]);

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    animation: reducedMotion ? false : { duration: 200 },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label(context) {
            const item = distribution.chartItems[context.dataIndex];
            return `${item.name}: ${formatBytes(item.bytes)} (${item.percent.toFixed(1)}%)`;
          },
        },
      },
    },
  }), [distribution.chartItems, reducedMotion]);

  if (distribution.items.length === 0) {
    return (
      <div className="language-empty">
        {distribution.partial && (
          <p className="inline-warning" role="status">Language data is incomplete.</p>
        )}
        <EmptyState title="No language mix to show" message={emptyMessage(distribution)} />
      </div>
    );
  }

  const ariaLabel = `Language distribution: ${distribution.chartItems
    .map((item) => `${item.name} ${item.percent.toFixed(1)} percent`)
    .join(', ')}`;

  return (
    <div className="language-chart">
      {distribution.partial && (
        <p className="inline-warning" role="status">
          Partial language data: {distribution.repositoriesRead} of {distribution.repositoriesTotal}
          {' '}repositories read.{distribution.unread > 0 ? ` ${distribution.unread} not read.` : ''}
          {distribution.failures > 0 ? ` ${distribution.failures} failed.` : ''}
          {distribution.rateLimitResetAt
            ? ` Limit resets around ${formatDate(distribution.rateLimitResetAt, { withTime: true })}.`
            : ''}
        </p>
      )}
      <div className="language-chart-wrap" role="img" aria-label={ariaLabel}>
        <Doughnut ref={chartRef} data={data} options={options} aria-label={ariaLabel} />
      </div>
      <ul className="language-legend">
        {distribution.chartItems.map((item, index) => (
          <li key={item.name}>
            <span className="legend-swatch" style={{ backgroundColor: colors[index % colors.length] }} aria-hidden="true" />
            <span>{item.name}</span>
            <span className="mono">{item.percent.toFixed(1)}%</span>
          </li>
        ))}
      </ul>
      {distribution.items.length > distribution.chartItems.length && (
        <p className="chart-footnote">Top five languages shown; the rest are grouped as Other.</p>
      )}
      <details className="method-details">
        <summary>How language mix is calculated</summary>
        <p>
          GitHub’s language endpoint returns byte counts. DevScope adds those bytes across the
          public repositories it could read, then calculates each language’s share. Forked
          repositories are included. Percentages describe code bytes, not lines of code or skill.
        </p>
        <ul className="language-detail-list">
          {distribution.items.map((item) => (
            <li key={item.name}>
              <span>{item.name}</span>
              <span className="mono">{formatBytes(item.bytes)} · {formatNumber(item.percent.toFixed(1))}%</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
