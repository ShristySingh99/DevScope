import { useEffect, useState } from 'react';
import { Building2, Copy, ExternalLink, MapPin } from 'lucide-react';
import { displayText, formatDate } from '../utils/format';

function Avatar({ profile }) {
  const [failed, setFailed] = useState(false);
  const name = profile.name || profile.login;

  useEffect(() => setFailed(false), [profile.avatar_url]);

  if (!profile.avatar_url || failed) {
    const initials = String(name)
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    return <div className="avatar avatar-fallback" aria-label={`${name} avatar unavailable`}>{initials}</div>;
  }

  return (
    <img
      className="avatar"
      src={profile.avatar_url}
      alt={`${name} GitHub avatar`}
      onError={() => setFailed(true)}
      referrerPolicy="no-referrer"
    />
  );
}

export default function ProfileOverview({ profile, onCopyUsername }) {
  const name = profile.name || profile.login;

  return (
    <section className="profile-overview" aria-labelledby="profile-name">
      <div className="profile-identity">
        <Avatar profile={profile} />
        <div className="profile-copy">
          <p className="mono-label">PUBLIC GITHUB PROFILE</p>
          <h1 id="profile-name">{name}</h1>
          <div className="profile-username-row">
            <span className="profile-username">@{profile.login}</span>
            <button type="button" className="text-button copy-username" onClick={onCopyUsername}>
              <Copy size={14} aria-hidden="true" /> Copy username
            </button>
          </div>
          <p className="profile-bio">{displayText(profile.bio, 'No public bio provided.')}</p>
          <div className="profile-meta">
            {profile.location && <span><MapPin size={15} aria-hidden="true" />{profile.location}</span>}
            {profile.company && <span><Building2 size={15} aria-hidden="true" />{profile.company}</span>}
            <span>Joined {formatDate(profile.created_at)}</span>
          </div>
        </div>
      </div>
      <div className="profile-side">
        <a className="button button-secondary" href={profile.html_url} target="_blank" rel="noreferrer">
          View GitHub profile <ExternalLink size={16} aria-hidden="true" />
        </a>
        <p className="profile-side-note">Opens the original public profile on GitHub.</p>
      </div>
    </section>
  );
}
