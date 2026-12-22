import { useEffect, useState } from 'react';
import { ExternalLink, FileText, MapPin, RefreshCw, Users } from 'lucide-react';
import { GITHUB_PROFILE_URL, GITHUB_USERNAME } from '../data/projects';
import { fetchGitHubProfile } from '../services/githubService';
import { isSafeHttpUrl } from '../firebase/services';
import { PublicProfileDoc } from '../firebase/types';
import { GitHubUser } from '../types/os';

interface AboutMeAppProps {
  publishedProfile?: PublicProfileDoc | null;
  onOpenProjects: () => void;
}

export function AboutMeApp({ publishedProfile, onOpenProjects }: AboutMeAppProps) {
  const [profile, setProfile] = useState<GitHubUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    const result = await fetchGitHubProfile(GITHUB_USERNAME);
    setLoading(false);
    if (result.error || !result.data) {
      setError(result.error ?? 'Failed to load GitHub profile.');
      return;
    }
    setProfile(result.data);
  };

  useEffect(() => {
    void load();
  }, []);

  const displayName = publishedProfile?.name || profile?.name || GITHUB_USERNAME;
  const avatarUrl =
    (publishedProfile?.avatarUrl && isSafeHttpUrl(publishedProfile.avatarUrl)
      ? publishedProfile.avatarUrl
      : undefined) || profile?.avatar_url;
  const bio = publishedProfile?.bio || profile?.bio;
  const githubUrl =
    (publishedProfile?.githubProfileUrl && isSafeHttpUrl(publishedProfile.githubProfileUrl)
      ? publishedProfile.githubProfileUrl
      : undefined) || GITHUB_PROFILE_URL;
  const skills = publishedProfile?.skills ?? [];
  const technologies = publishedProfile?.technologies ?? [];
  const socialLinks = (publishedProfile?.socialLinks ?? []).filter((s) => isSafeHttpUrl(s.url));
  const resumeUrl =
    publishedProfile?.resumeUrl && isSafeHttpUrl(publishedProfile.resumeUrl)
      ? publishedProfile.resumeUrl
      : undefined;

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[var(--lima-window-bg)] p-4 text-xs text-[var(--lima-text)]">
      <div className="rounded-[4px] border border-[var(--lima-divider)] bg-white p-4">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="h-16 w-16 shrink-0 rounded-[6px] border border-[var(--lima-divider)] object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[6px] border border-[var(--lima-divider)] bg-[var(--lima-accent-soft)] font-display text-lg font-bold text-[var(--lima-accent)]">
                KR
              </div>
            )}
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-bold text-[var(--lima-text)]">
                {displayName}
              </h2>
              <div className="font-mono text-[11px] text-[var(--lima-text-muted)]">
                @{profile?.login || GITHUB_USERNAME}
              </div>
              {profile?.location && (
                <div className="mt-1 flex items-center gap-1 text-[11px] text-[var(--lima-text-muted)]">
                  <MapPin className="h-3 w-3" />
                  <span>{profile.location}</span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            aria-label="Refresh profile"
            className="lima-btn flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {loading && !publishedProfile && (
          <p className="py-4 text-xs text-[var(--lima-text-muted)]">
            Loading public profile from GitHub...
          </p>
        )}

        {error && !publishedProfile && (
          <div className="rounded-[3px] border border-[#e2b4b0] bg-[#fdf0ef] p-3 text-xs text-[#8f2419] mb-4">
            {error}
          </div>
        )}

        {bio ? (
          <p className="mb-4 whitespace-pre-line text-sm leading-relaxed text-[var(--lima-text)]">
            {bio}
          </p>
        ) : (
          !loading && (
            <p className="mb-4 text-xs italic text-[var(--lima-text-muted)]">
              No public bio provided yet.
            </p>
          )
        )}

        {skills.length > 0 && (
          <div className="mb-3">
            <div className="mb-1 text-[11px] font-semibold text-[var(--lima-text-muted)]">Skills</div>
            <p className="text-xs text-[var(--lima-text)]">{skills.join(' · ')}</p>
          </div>
        )}

        {technologies.length > 0 && (
          <div className="mb-4">
            <div className="mb-1 text-[11px] font-semibold text-[var(--lima-text-muted)]">
              Technologies
            </div>
            <p className="text-xs text-[var(--lima-text)]">{technologies.join(' · ')}</p>
          </div>
        )}

        {profile && (
          <>
            <div className="flex flex-wrap items-center gap-4 border-y border-[#efefef] py-3 text-xs">
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[var(--lima-text-muted)]" />
                <span className="font-mono tabular-nums font-semibold">{profile.followers}</span>
                <span className="text-[var(--lima-text-muted)]">followers</span>
                <span className="text-[var(--lima-text-muted)]">·</span>
                <span className="font-mono tabular-nums font-semibold">{profile.following}</span>
                <span className="text-[var(--lima-text-muted)]">following</span>
              </div>
              <div>
                <span className="font-mono tabular-nums font-semibold">{profile.public_repos}</span>{' '}
                <span className="text-[var(--lima-text-muted)]">public repositories</span>
              </div>
            </div>

            <dl className="mt-3 space-y-1 text-[11px]">
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--lima-text-muted)]">Member since</dt>
                <dd className="font-mono tabular-nums">
                  {new Date(profile.created_at).toLocaleDateString()}
                </dd>
              </div>
              {profile.blog && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--lima-text-muted)]">Website</dt>
                  <dd className="truncate font-mono">{profile.blog}</dd>
                </div>
              )}
            </dl>
          </>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="lima-btn-primary inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-medium"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open GitHub Profile</span>
          </a>
          {resumeUrl && (
            <a
              href={resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="lima-btn inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-medium"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Resume</span>
            </a>
          )}
          {socialLinks.map((link, i) => (
            <a
              key={i}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="lima-btn inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-medium"
            >
              <ExternalLink className="h-3 w-3" />
              <span>{link.label}</span>
            </a>
          ))}
          <button
            type="button"
            onClick={onOpenProjects}
            className="lima-btn rounded-[3px] px-3 py-1.5 text-xs font-medium"
          >
            Browse My Projects
          </button>
        </div>
      </div>

      <p className="mt-3 text-[11px] text-[var(--lima-text-muted)]">
        Public portfolio profile and live GitHub API data. Private contact fields are never exposed here.
      </p>
    </div>
  );
}
