import { useEffect } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

const sections = [
  ['overview', 'Overview'],
  ['workflow', 'How it works'],
  ['data', 'Data and calculations'],
  ['features', 'What you can do'],
  ['boundaries', 'Limits and privacy'],
  ['developer', 'Developed by'],
  ['implementation', 'Implementation'],
];

export default function About() {
  useEffect(() => {
    document.title = 'About & documentation — DevScope';
  }, []);

  return (
    <div className="about-page">
      <header className="about-header">
        <p className="mono-label">DEVSCOPE / DOCUMENTATION</p>
        <h1>About DevScope</h1>
        <p>
          A practical guide to reading public GitHub profiles, understanding the numbers,
          and knowing where the data ends.
        </p>
      </header>

      <div className="about-layout">
        <nav className="about-toc" aria-label="On this page">
          <p className="mono-label">ON THIS PAGE</p>
          {sections.map(([id, title], index) => (
            <a href={`#${id}`} key={id}><span>{String(index + 1).padStart(2, '0')}</span>{title}</a>
          ))}
        </nav>

        <article className="about-content">
          <section id="overview">
            <p className="mono-label">01 / OVERVIEW</p>
            <h2>A reader for public work</h2>
            <p>
              DevScope turns a public GitHub profile into a clear overview of repositories,
              stars, forks, and programming language mix. It is built by the BackSpaces
              Developer Community to make public work easier to inspect and share.
            </p>
            <Link to="/" className="text-link">Analyze a public profile <span aria-hidden="true">→</span></Link>
          </section>

          <section id="workflow">
            <p className="mono-label">02 / WORKFLOW</p>
            <h2>From username to report</h2>
            <ol className="docs-steps">
              <li><strong>Enter a public username.</strong> Input is checked before a request is made.</li>
              <li><strong>Load the public record.</strong> Repository pages are followed, then language bytes are read with a bounded number of requests.</li>
              <li><strong>Explore or share.</strong> Filter the repository list, download a report, or share the analysis link.</li>
            </ol>
          </section>

          <section id="data">
            <p className="mono-label">03 / DATA AND CALCULATIONS</p>
            <h2>Totals you can trace</h2>
            <dl className="about-definitions">
              <div><dt>Source</dt><dd>Profile and repository fields come from the <a href="https://docs.github.com/en/rest" target="_blank" rel="noreferrer">GitHub REST API <ExternalLink size={13} aria-hidden="true" /></a>.</dd></div>
              <div><dt>Repositories</dt><dd>All available repository pages are fetched before account-wide totals are calculated.</dd></div>
              <div><dt>Stars + forks</dt><dd>Summed from stargazers_count and forks_count. Forked repositories are included.</dd></div>
              <div><dt>Language mix</dt><dd>Language byte counts are summed and converted to percentages. Forks are included.</dd></div>
              <div><dt>Missing fields</dt><dd>Shown as “Not provided” or “—”; missing values are never invented.</dd></div>
            </dl>
          </section>

          <section id="features">
            <p className="mono-label">04 / FEATURES</p>
            <h2>Keep context with the numbers</h2>
            <ul className="docs-list">
              <li><strong>Profile overview:</strong> avatar, bio, location, company, followers, and account age.</li>
              <li><strong>Repository analytics:</strong> complete star and fork totals, a repository ledger, and language bytes.</li>
              <li><strong>Portable reports:</strong> a branded A4 PDF and a CSV of repository fields.</li>
              <li><strong>Shareable analysis:</strong> a direct link that opens the same profile analysis without an account.</li>
            </ul>
          </section>

          <section id="boundaries">
            <p className="mono-label">05 / LIMITS AND PRIVACY</p>
            <h2>Public data, with boundaries</h2>
            <ul className="docs-list">
              <li>Unauthenticated GitHub requests are rate-limited. Interrupted language reads are labeled partial, and totals are only marked complete when repository pagination succeeds.</li>
              <li>No account, password, personal access token, or private repository access is required.</li>
              <li>A contribution calendar is not inferred from selected repositories.</li>
              <li>Stars and followers describe activity. They do not measure developer skill or quality.</li>
              <li>This version does not provide saved dashboards, profile comparisons, or AI recommendations.</li>
            </ul>
            <a href="https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api" target="_blank" rel="noreferrer" className="text-link">
              GitHub rate-limit documentation <ExternalLink size={14} aria-hidden="true" />
            </a>
          </section>

          <section id="developer">
            <p className="mono-label">06 / DEVELOPED BY</p>
            <h2>Shristy Singh</h2>
            <p>Developer of DevScope.</p>
            <a href="https://github.com/ShristySingh99" target="_blank" rel="noreferrer" className="text-link">
              GitHub profile <ExternalLink size={14} aria-hidden="true" />
            </a>
          </section>

          <section id="implementation">
            <p className="mono-label">07 / IMPLEMENTATION</p>
            <h2>Built to stay lightweight</h2>
            <p>
              DevScope uses React, Vite, Chart.js, jsPDF, and Papa Parse. The app has no
              backend or database; data is retrieved when you analyze or refresh, with a
              short-lived session cache for repeated views.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
