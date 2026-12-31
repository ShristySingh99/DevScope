# DevScope — Project Draft and Implementation Notes

> Drafted from `DevScope_Project_Requirements_BackSpaces.pdf` before implementation.
> The AI Slop Avoidance Checklist was used only as a reference for decisions to
> avoid, not as a design template. Authentication and database requirements are
> intentionally removed, as are comparison and contribution-calendar features.

## 1. Version 1 scope

A client-only React + Vite application for public GitHub profiles. A visitor
enters a username, DevScope retrieves public REST API data, calculates transparent
metrics, and presents a dashboard with charts, PDF/CSV exports, and a shareable
`/analyze/:username` link. There is no backend, login, database, token input, or
private-data access.

Pages: Home, Dashboard, About, and NotFound. Compare and contribution heatmap
remain documented future enhancements, not decorative navigation items.

## 2. Design decisions

- **Type:** self-hosted IBM Plex Sans for reading and IBM Plex Mono for usernames,
  numbers, and record labels. Latin subsets only; no CDN dependency.
- **Color:** flat light/dark surfaces with one restrained blue action accent.
  Depth comes from hairline borders rather than glow, gradients, or glass.
- **Layout:** an asymmetric editorial landing page and a dense dashboard ledger.
  The language panel moves before repositories on small screens instead of merely
  stacking every desktop region.
- **Copy:** outcome-labeled actions, explicit data limits, and a “profile, not a
  scorecard” note. No invented testimonials, fake metrics, or filler feature cards.

## 3. Calculation rules

- Stars and forks are summed across the complete public repository list, following
  every page with `per_page=100`. Forked repositories are included.
- Language percentages use aggregated byte counts from each readable repository’s
  `/languages` endpoint. Forked repositories are included.
- Repository totals are hidden if the repository list is incomplete. Language
  data can be partial when GitHub’s unauthenticated rate limit stops reads; the
  chart states how many repositories were read and shows the reset time when
  supplied by GitHub.
- Missing values are never invented. Dates and retrieval time use consistent
  human-readable formatting.

## 4. Architecture

```text
src/
  components/  Navbar, Footer, SearchBar, ProfileOverview, StatCard,
               RepoList, LanguageChart, Loader, ErrorMessage, EmptyState, Toast
  pages/       Home, Dashboard, About, NotFound
  services/    githubApi.js — the only network boundary
  utils/       analytics.js, validation.js, format.js, cache.js, share.js,
               errors.js, exportCSV.js, exportPDF.js
  hooks/       useGithubProfile.js
  context/     ThemeContext.jsx
  constants/   config.js
  App.jsx, main.jsx, index.css
public/        favicon.svg, robots.txt
```

`githubApi.js` throws typed errors for not-found, rate-limit, network, timeout,
server, and cancellation cases. `analytics.js` contains pure calculations.
A short-lived `sessionStorage` cache avoids repeated requests without adding a
database. Route changes abort superseded requests and never show the previous
user’s record.

## 5. Edge cases covered

Empty/whitespace input and invalid usernames; missing profiles; exhausted rate
limits with reset time; network failures and timeouts; server errors; partial
repository pages; zero repositories; missing descriptions/languages; filtered
empty results; long repository lists; partial language reads; clipboard denial;
avatar/chart image failure; long PDF content and multiple pages; CSV commas,
quotes, newlines, and spreadsheet-formula text; persisted theme choice.

## 6. Verification and local use

```bash
npm ci
npm test
npm run build
npm run dev
```

The production build is static in `dist/`. `vercel.json` includes the SPA rewrite
needed for direct analysis routes; the Vercel deployment walkthrough is a separate
next step after local verification. See `README.md` for complete setup and rules.
