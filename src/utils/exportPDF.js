import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { APP_NAME, ORGANIZATION } from '../constants/config';
import {
  buildLanguageDistribution,
  getTopRepositories,
  sumRepositoryMetrics,
} from './analytics';
import { formatBytes, formatDate, formatNumber } from './format';

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 16;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const CONTENT_BOTTOM = PAGE_HEIGHT - 24;
const INK = [17, 24, 32];
const MUTED = [82, 94, 108];
const ACCENT = [36, 84, 198];
const LINE = [211, 216, 224];

function safeText(value, fallback = '') {
  return String(value ?? fallback)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function filenamePart(username) {
  return safeText(username).replace(/[^a-zA-Z0-9-]/g, '-');
}

function setFont(doc, size = 9, style = 'normal', color = INK) {
  doc.setFont('helvetica', style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

function addReportPage(doc, username) {
  doc.addPage();
  setFont(doc, 9, 'bold', INK);
  doc.text(APP_NAME, MARGIN, 16);
  setFont(doc, 8, 'normal', MUTED);
  doc.text(`@${username}`, PAGE_WIDTH - MARGIN, 16, { align: 'right' });
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, 21, PAGE_WIDTH - MARGIN, 21);
  return 30;
}

function ensureSpace(doc, state, required) {
  if (state.y + required > CONTENT_BOTTOM) state.y = addReportPage(doc, state.username);
}

function writeWrapped(doc, text, x, state, width, options = {}) {
  const {
    size = 9,
    style = 'normal',
    color = INK,
    lineHeight = size * 0.48,
    url = null,
    continuationX = MARGIN,
  } = options;
  setFont(doc, size, style, color);
  const lines = doc.splitTextToSize(safeText(text), width);
  let currentX = x;

  lines.forEach((line) => {
    if (state.y + lineHeight > CONTENT_BOTTOM) {
      state.y = addReportPage(doc, state.username);
      currentX = continuationX;
    }
    setFont(doc, size, style, color);
    if (url) doc.textWithLink(line, currentX, state.y, { url });
    else doc.text(line, currentX, state.y);
    state.y += lineHeight;
  });
  return state.y;
}

async function loadAvatar(url) {
  if (!url || typeof fetch === 'undefined' || typeof FileReader === 'undefined') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function drawFirstHeader(doc, state) {
  setFont(doc, 20, 'bold', INK);
  doc.text(APP_NAME, MARGIN, 21);
  setFont(doc, 8, 'normal', MUTED);
  doc.text(safeText(ORGANIZATION).toUpperCase(), PAGE_WIDTH - MARGIN, 17, { align: 'right' });
  doc.setDrawColor(...ACCENT);
  doc.setLineWidth(1);
  doc.line(MARGIN, 27, PAGE_WIDTH - MARGIN, 27);
  setFont(doc, 18, 'bold', INK);
  doc.text('GitHub profile report', MARGIN, 41);
  setFont(doc, 11, 'normal', ACCENT);
  doc.text(`@${state.username}`, MARGIN, 50);
  state.y = 59;
}

function drawProfile(doc, state, profile, avatar) {
  const top = state.y;
  let avatarDrawn = false;
  if (avatar) {
    try {
      const format = avatar.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      doc.addImage(avatar, format, MARGIN, top, 24, 24);
      avatarDrawn = true;
    } catch {
      avatarDrawn = false;
    }
  }
  if (!avatarDrawn) {
    doc.setFillColor(...INK);
    doc.rect(MARGIN, top, 24, 24, 'F');
    setFont(doc, 12, 'bold', [255, 255, 255]);
    const initials = safeText(profile.name || profile.login).slice(0, 2).toUpperCase();
    doc.text(initials, MARGIN + 12, top + 14, { align: 'center' });
  }

  setFont(doc, 10, 'bold', INK);
  doc.text(`@${profile.login}`, MARGIN + 30, top + 8);
  const profileUrl = profile.html_url || `https://github.com/${profile.login}`;
  writeWrapped(doc, profileUrl, MARGIN + 30, state, CONTENT_WIDTH - 30, {
    size: 8,
    color: ACCENT,
    url: profileUrl,
    lineHeight: 4,
  });
  state.y = Math.max(top + 30, state.y) + 3;

  state.y = writeWrapped(doc, profile.name || profile.login, MARGIN, state, CONTENT_WIDTH, {
    size: 14,
    style: 'bold',
    lineHeight: 6.5,
  });
  state.y = writeWrapped(doc, profile.bio || 'No public bio provided.', MARGIN, state, CONTENT_WIDTH, {
    size: 9,
    color: MUTED,
    lineHeight: 4.5,
  });

  const details = [
    profile.location ? `Location: ${profile.location}` : null,
    profile.company ? `Company: ${profile.company}` : null,
    `Joined GitHub: ${formatDate(profile.created_at, { locale: 'en-US' })}`,
  ].filter(Boolean).join('  ·  ');
  state.y = writeWrapped(doc, details, MARGIN, state, CONTENT_WIDTH, {
    size: 8,
    color: MUTED,
    lineHeight: 4.2,
  });
  state.y += 6;
}

function drawStats(doc, state, profile, repos) {
  ensureSpace(doc, state, 38);
  const totals = sumRepositoryMetrics(repos);
  autoTable(doc, {
    startY: state.y,
    head: [['Public repos', 'Total stars', 'Total forks', 'Followers', 'Following']],
    body: [[
      formatNumber(profile.public_repos, 'en-US'),
      formatNumber(totals.stars, 'en-US'),
      formatNumber(totals.forks, 'en-US'),
      formatNumber(profile.followers, 'en-US'),
      formatNumber(profile.following, 'en-US'),
    ]],
    theme: 'grid',
    tableWidth: CONTENT_WIDTH,
    margin: { left: MARGIN, right: MARGIN, bottom: 24 },
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 3,
      textColor: INK,
      lineColor: LINE,
      lineWidth: 0.2,
      halign: 'center',
    },
    headStyles: { fillColor: INK, textColor: [255, 255, 255], fontStyle: 'bold' },
  });
  state.y = doc.lastAutoTable.finalY + 4;
  state.y = writeWrapped(
    doc,
    'Stars and forks are summed across the complete public repository list, including forked repositories.',
    MARGIN,
    state,
    CONTENT_WIDTH,
    { size: 7.5, color: MUTED, lineHeight: 3.8 },
  );
  state.y += 6;
}

function drawLanguageBars(doc, state, distribution) {
  distribution.chartItems.forEach((item) => {
    ensureSpace(doc, state, 12);
    setFont(doc, 8, 'bold', INK);
    doc.text(safeText(item.name), MARGIN, state.y);
    setFont(doc, 8, 'normal', MUTED);
    doc.text(`${item.percent.toFixed(1)}% · ${formatBytes(item.bytes)}`, PAGE_WIDTH - MARGIN, state.y, { align: 'right' });
    const barY = state.y + 2;
    doc.setFillColor(...LINE);
    doc.rect(MARGIN, barY, CONTENT_WIDTH, 3, 'F');
    doc.setFillColor(...ACCENT);
    doc.rect(MARGIN, barY, CONTENT_WIDTH * (item.percent / 100), 3, 'F');
    state.y += 11;
  });
}

function drawLanguage(doc, state, distribution, chartImage) {
  ensureSpace(doc, state, 92);
  setFont(doc, 12, 'bold', INK);
  doc.text('Language mix', MARGIN, state.y);
  state.y += 7;

  if (distribution.items.length === 0) {
    state.y = writeWrapped(doc, 'No language byte data is available for this profile.', MARGIN, state, CONTENT_WIDTH, {
      size: 9,
      color: MUTED,
    });
  } else if (chartImage) {
    const startY = state.y;
    try {
      doc.addImage(chartImage, 'PNG', MARGIN, startY, 42, 42);
    } catch {
      drawLanguageBars(doc, state, distribution);
      return;
    }
    let legendY = startY + 5;
    distribution.chartItems.forEach((item) => {
      setFont(doc, 8, 'normal', INK);
      doc.text(`${safeText(item.name)}  ${item.percent.toFixed(1)}%`, MARGIN + 50, legendY);
      legendY += 6;
    });
    state.y = Math.max(startY + 46, legendY) + 3;
  } else {
    drawLanguageBars(doc, state, distribution);
  }

  if (distribution.partial) {
    state.y = writeWrapped(
      doc,
      `Partial language data: ${distribution.repositoriesRead} of ${distribution.repositoriesTotal} repositories were read. ${distribution.unread} were not read; ${distribution.failures} failed.`,
      MARGIN,
      state,
      CONTENT_WIDTH,
      { size: 7.5, color: MUTED, lineHeight: 3.8 },
    );
  } else {
    state.y = writeWrapped(
      doc,
      'Byte counts are aggregated across all public repositories, including forks. Percentages describe code bytes, not skill.',
      MARGIN,
      state,
      CONTENT_WIDTH,
      { size: 7.5, color: MUTED, lineHeight: 3.8 },
    );
  }
  state.y += 7;
}

function drawRepositories(doc, state, repos) {
  ensureSpace(doc, state, 28);
  setFont(doc, 12, 'bold', INK);
  doc.text('Top repositories', MARGIN, state.y);
  state.y += 6;
  state.y = writeWrapped(doc, 'Ranked by stars, with ties broken by the most recent update.', MARGIN, state, CONTENT_WIDTH, {
    size: 8,
    color: MUTED,
    lineHeight: 4,
  });
  state.y += 3;

  const topRepositories = getTopRepositories(repos, 5);
  if (topRepositories.length === 0) {
    state.y = writeWrapped(doc, 'No public repositories were available.', MARGIN, state, CONTENT_WIDTH, {
      size: 9,
      color: MUTED,
    });
    return;
  }

  topRepositories.forEach((repository, index) => {
    ensureSpace(doc, state, 30);
    state.y = writeWrapped(doc, `${index + 1}. ${repository.name}`, MARGIN, state, CONTENT_WIDTH, {
      size: 10,
      style: 'bold',
      lineHeight: 5,
    });
    state.y = writeWrapped(
      doc,
      `${formatNumber(repository.stargazers_count, 'en-US')} stars  ·  ${formatNumber(repository.forks_count, 'en-US')} forks`,
      MARGIN,
      state,
      CONTENT_WIDTH,
      { size: 8, color: MUTED, lineHeight: 4 },
    );
    state.y = writeWrapped(doc, repository.description || 'No description provided.', MARGIN, state, CONTENT_WIDTH, {
      size: 8,
      lineHeight: 4,
    });
    state.y = writeWrapped(
      doc,
      `${repository.language || 'Language not detected'}  ·  Created ${formatDate(repository.created_at, { locale: 'en-US' })}  ·  Updated ${formatDate(repository.updated_at, { locale: 'en-US' })}`,
      MARGIN,
      state,
      CONTENT_WIDTH,
      { size: 7.5, color: MUTED, lineHeight: 3.8 },
    );
    const repositoryUrl = repository.html_url
      || `https://github.com/${repository.owner?.login || state.username}/${repository.name}`;
    state.y = writeWrapped(doc, repositoryUrl, MARGIN, state, CONTENT_WIDTH, {
      size: 7,
      color: ACCENT,
      url: repositoryUrl,
      lineHeight: 3.5,
    });
    state.y += 3;
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, state.y, PAGE_WIDTH - MARGIN, state.y);
    state.y += 5;
  });
}

function drawFooters(doc, fetchedAt) {
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, 281, PAGE_WIDTH - MARGIN, 281);
    setFont(doc, 7, 'normal', MUTED);
    doc.text(`Data retrieved ${formatDate(fetchedAt, { withTime: true, locale: 'en-US' })}`, MARGIN, 288);
    doc.text(`${page} / ${pages}`, PAGE_WIDTH - MARGIN, 288, { align: 'right' });
  }
}

export async function exportProfilePdf({ profile, repos, languages, fetchedAt, chartImage, download = true }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const state = { y: 0, username: profile.login };
  const distribution = buildLanguageDistribution(languages);
  const avatar = await loadAvatar(profile.avatar_url);

  drawFirstHeader(doc, state);
  drawProfile(doc, state, profile, avatar);
  drawStats(doc, state, profile, repos);
  drawLanguage(doc, state, distribution, chartImage);
  drawRepositories(doc, state, repos);

  state.y += 3;
  writeWrapped(
    doc,
    `Report generated ${formatDate(new Date(), { withTime: true, locale: 'en-US' })}. Data reflects GitHub’s public response at retrieval time; missing fields are not inferred.`,
    MARGIN,
    state,
    CONTENT_WIDTH,
    { size: 7.5, color: MUTED, lineHeight: 3.8 },
  );
  drawFooters(doc, fetchedAt);
  if (download) doc.save(`DevScope_${filenamePart(profile.login)}_Report.pdf`);
  return doc;
}
