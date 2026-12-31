# DevScope

**DevScope — GitHub Profile Analyzer** is a no-login, client-only web app for the
BackSpaces Developer Community. Enter a public GitHub username to inspect profile
metrics, repositories, language bytes, a branded PDF report, a CSV export, and a
shareable analysis link.

## What is included in version 1

- Branded responsive landing page and GitHub username search
- Direct analysis routes: `/analyze/:username`
- Public profile overview with avatar fallback and missing-field handling
- Public repository, star, fork, follower, and following metrics
- Complete repository pagination before account-wide totals are calculated
- Repository name search, language filter, sorting, and load-more pagination
- Theme-aware language doughnut chart with an accessible text breakdown
- Branded A4 PDF report and UTF-8 CSV export
- Share-link and copy-username actions with clipboard fallback
- Dark/light theme persisted in `localStorage`
- Refresh, short-lived session cache, loading skeletons, empty states, and
  plain-language error states
- About/method page and a helpful 404 page

Authentication, databases, private repository analysis, profile comparison,
contribution heatmaps, saved reports, AI recommendations, and payments are
intentionally out of scope for this version.

## Local setup

### Requirements

- Node.js **20 or newer** (Node 18+ also works with the pinned Vite version, but
  Node 20 is recommended)
- npm **10 or newer**
- A modern browser with JavaScript enabled

No environment variables, API token, database, or backend service are needed.

### Install and run

From the folder containing this README:

```bash
npm ci
npm run dev
```

If you do not have a lockfile-based install workflow, use `npm install` instead.
Open the local address printed by Vite, normally:

```text
http://localhost:5173
```

To choose another port:

```bash
npm run dev -- --port 5174
```

Try the included `octocat` example, or enter another **public** GitHub username.
The app calls `api.github.com` directly from the browser.

### Verify the production build

```bash
npm test
npm run build
npm run preview
```

`npm test` runs the utility and mocked GitHub API tests. `npm run build` creates
the static production site in `dist/`. `npm run preview` serves that build at
`http://localhost:4173` by default.

## Data and calculation rules

- **Public data only.** No GitHub password or personal access token is requested
  or stored.
- **Repository totals.** DevScope follows every repository page using
  `per_page=100` before summing `stargazers_count` and `forks_count`. Forked
  repositories are included.
- **Language distribution.** DevScope reads each repository’s `/languages`
  endpoint, sums byte counts by language, and then calculates percentages.
  Forked repositories are included. Percentages describe code bytes, not lines
  of code or developer skill.
- **Rate limits.** Unauthenticated GitHub requests are limited. Language reads
  use bounded concurrency. If the limit is reached, successful data is retained
  and the chart is labeled partial with the number of repositories read and the
  reset time when GitHub provides it. Star/fork totals are hidden if the
  repository list itself is incomplete.
- **Missing values.** Optional profile fields are omitted when appropriate;
  repository descriptions and languages use explicit neutral placeholders.
- **Freshness.** The dashboard shows the retrieval time. Refresh bypasses the
  session cache and requests updated public data.
- **Contribution activity.** A complete GitHub contribution calendar is not
  inferred from selected repository commits.

## CSV and PDF behavior

CSV columns are:

```text
repository_name, description, primary_language, stars, forks,
repository_url, created_date, last_updated_date
```

Papa Parse handles commas, quotes, and line breaks. Text cells that could be
interpreted as spreadsheet formulas are prefixed with an apostrophe. The file is
UTF-8 with a BOM for spreadsheet compatibility.

The PDF is generated in the browser with jsPDF. It uses A4 pages, consistent
margins, wrapped long text, repository links, a language visualization, top five
repositories by stars, retrieval timestamps, and page numbers. If an avatar or
chart image cannot be read, the report uses a fallback rather than failing the
whole export.

## Project structure

```text
public/                 favicon and robots.txt
src/components/         reusable UI and state components
src/constants/          API, cache, and pagination configuration
src/context/            theme provider
src/hooks/              GitHub profile data hook
src/pages/              Home, Dashboard, About, and NotFound
src/services/           GitHub REST API service and typed errors
src/utils/              analytics, validation, cache, sharing, and exports
src/App.jsx             routes and application shell
src/index.css           design tokens and responsive styles
vercel.json             SPA rewrite configuration for a later static deploy
```

The small token-based CSS system intentionally replaces a component framework
for this MVP. It keeps the client-only project small while preserving a
deliberate type, color, spacing, and radius scale.

## Troubleshooting

- **Project repository link:** the footer currently links to the verified
  `github.com/BackSpaces` organization page. Add the DevScope repository URL in
  `src/components/Footer.jsx` after BackSpaces creates that repository; the
  proposed URL did not exist during implementation.
- **GitHub request limit reached:** wait for the reset time shown in the app.
  The limit is based on the public IP making unauthenticated requests, not on a
  DevScope account.
- **Partial language chart:** refresh after the rate-limit window. The rest of
  the dashboard remains usable.
- **Clipboard blocked:** use the selectable share link shown after a failed
  copy. Clipboard APIs generally require localhost or HTTPS.
- **Direct route works in development but not after a static deploy:** the
  host must rewrite unknown routes to `index.html`. The included `vercel.json`
  contains that rewrite for the later Vercel deployment step.
- **Port already in use:** pass a different port with
  `npm run dev -- --port 5174`.

## Deployment

The production output is a static `dist/` directory and `vercel.json` is included
for SPA routing. The Vercel deployment walkthrough is intentionally left as the
next step after you verify the project locally. When a public domain is configured,
replace the relative `og:image` path in `index.html` with its absolute HTTPS URL so
social preview scrapers can resolve it.
