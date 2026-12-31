import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Github } from 'lucide-react';
import SearchBar from '../components/SearchBar';

export default function Home() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'DevScope — Understand your GitHub journey';
  }, []);

  const analyze = (username) => navigate(`/analyze/${encodeURIComponent(username)}`);

  return (
    <section className="home-hero" id="analyze">
      <div className="hero-copy">
        <p className="hero-kicker"><span className="status-dot" aria-hidden="true" /> BackSpaces / developer analytics</p>
        <h1>Understand your<br /><span className="hero-underlined">GitHub journey.</span></h1>
        <p className="hero-description">
          Turn a public GitHub profile into repository totals, language mix, and a report
          you can share. No login. No private data.
        </p>
        <SearchBar onAnalyze={analyze} autoFocus />
        <div className="hero-source-note">
          <Github size={16} aria-hidden="true" />
          <span>Reads only public GitHub REST data.</span>
          <Link to="/about">How it works</Link>
        </div>
      </div>
    </section>
  );
}
