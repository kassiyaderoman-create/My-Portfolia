import { GITHUB_USERNAME } from '../data/projects';
import { GitHubRepo, GitHubUser, ProjectItem } from '../types/os';

export interface GitHubFetchResult<T> {
  data: T | null;
  error: string | null;
  rateLimited?: boolean;
  resetAt?: string;
  fromCache?: boolean;
}

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const REPOS_CACHE_KEY = 'lima_gh_repos_cache_v1';
const PROFILE_CACHE_KEY = 'lima_gh_profile_cache_v1';

interface CacheEnvelope<T> {
  username: string;
  savedAt: number;
  data: T;
}

function readCache<T>(key: string, username: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (
      parsed.username.toLowerCase() !== username.toLowerCase() ||
      Date.now() - parsed.savedAt > CACHE_TTL_MS
    ) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, username: string, data: T): void {
  try {
    const envelope: CacheEnvelope<T> = { username, savedAt: Date.now(), data };
    window.localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota errors
  }
}

function parseRateLimitError(res: Response): GitHubFetchResult<never> {
  const remaining = res.headers.get('X-RateLimit-Remaining');
  const resetHeader = res.headers.get('X-RateLimit-Reset');
  const resetAt = resetHeader
    ? new Date(Number(resetHeader) * 1000).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : undefined;

  if (res.status === 429 || (res.status === 403 && remaining === '0')) {
    return {
      data: null,
      rateLimited: true,
      resetAt,
      error: resetAt
        ? `GitHub API rate limit reached. Try again after ${resetAt}.`
        : 'GitHub API rate limit reached. Please try again later.',
    };
  }
  return {
    data: null,
    error: `GitHub API responded with status ${res.status}.`,
  };
}

export async function fetchGitHubProfile(
  username: string = GITHUB_USERNAME,
  forceRefresh = false,
): Promise<GitHubFetchResult<GitHubUser>> {
  if (!forceRefresh) {
    const cached = readCache<GitHubUser>(PROFILE_CACHE_KEY, username);
    if (cached) return { data: cached, error: null, fromCache: true };
  }
  try {
    const res = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) {
      return parseRateLimitError(res);
    }
    const data = (await res.json()) as GitHubUser;
    writeCache(PROFILE_CACHE_KEY, username, data);
    return { data, error: null, fromCache: false };
  } catch {
    const stale = readCache<GitHubUser>(PROFILE_CACHE_KEY, username);
    if (stale) return { data: stale, error: null, fromCache: true };
    return {
      data: null,
      error: 'Unable to reach GitHub. Check your internet connection and try again.',
    };
  }
}

/**
 * Paginated fetch of all public GitHub repositories (up to 500 repos / 5 pages)
 * with 5-minute client caching and graceful rate-limit handling.
 */
export async function fetchGitHubRepos(
  username: string = GITHUB_USERNAME,
  forceRefresh = false,
): Promise<GitHubFetchResult<GitHubRepo[]>> {
  if (!forceRefresh) {
    const cached = readCache<GitHubRepo[]>(REPOS_CACHE_KEY, username);
    if (cached) return { data: cached, error: null, fromCache: true };
  }

  const collected: GitHubRepo[] = [];
  const perPage = 100;
  const maxPages = 5;

  try {
    for (let page = 1; page <= maxPages; page += 1) {
      const res = await fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=${perPage}&page=${page}&sort=updated`,
        {
          headers: { Accept: 'application/vnd.github+json' },
        },
      );
      if (!res.ok) {
        if (collected.length > 0) {
          writeCache(REPOS_CACHE_KEY, username, collected);
          return { data: collected, error: null, fromCache: false };
        }
        return parseRateLimitError(res);
      }
      const chunk = (await res.json()) as GitHubRepo[];
      if (!Array.isArray(chunk)) {
        return { data: null, error: 'Unexpected response format from GitHub API.' };
      }
      collected.push(...chunk);
      if (chunk.length < perPage) break;
    }

    writeCache(REPOS_CACHE_KEY, username, collected);
    return { data: collected, error: null, fromCache: false };
  } catch {
    if (collected.length > 0) {
      return { data: collected, error: null, fromCache: false };
    }
    return {
      data: null,
      error: 'Unable to load repositories from GitHub. Check your connection and try again.',
    };
  }
}

export function normalizeUrlForCompare(url?: string | null): string {
  if (!url) return '';
  return url.trim().toLowerCase().replace(/\/+$/, '');
}

export function isRepoAlreadyInProjects(repo: GitHubRepo, existing: ProjectItem[]): boolean {
  const repoUrl = normalizeUrlForCompare(repo.html_url);
  const repoName = repo.name.trim().toLowerCase();
  return existing.some((item) => {
    if (item.githubRepoId && item.githubRepoId === repo.id) return true;
    if (repoUrl && normalizeUrlForCompare(item.repoUrl) === repoUrl) return true;
    if (item.title.trim().toLowerCase() === repoName) return true;
    return false;
  });
}

export function detectRepoUpdate(
  repo: GitHubRepo,
  existing: {
    githubStars?: number | null;
    githubLanguage?: string | null;
    repoUrl?: string;
  },
): boolean {
  if ((existing.githubStars ?? null) !== repo.stargazers_count) return true;
  if ((existing.githubLanguage ?? null) !== repo.language) return true;
  if (!existing.repoUrl && repo.html_url) return true;
  return false;
}

export function mapGitHubRepoToProject(repo: GitHubRepo): ProjectItem {
  const tags: string[] = [];
  if (repo.language) tags.push(repo.language);
  if (Array.isArray(repo.topics)) {
    for (const topic of repo.topics) {
      if (topic && !tags.includes(topic)) tags.push(topic);
    }
  }

  const homepage = repo.homepage?.trim();
  const safeHomepage =
    homepage && /^https?:\/\//i.test(homepage)
      ? homepage
      : homepage && !homepage.includes(' ')
        ? `https://${homepage}`
        : undefined;

  return {
    id: `gh-${repo.id}`,
    title: repo.name,
    category: 'GitHub Repository',
    status: repo.archived ? 'Archived' : 'Active',
    year: repo.updated_at ? new Date(repo.updated_at).getFullYear().toString() : '',
    summary: repo.description?.trim() ?? '',
    notes: '',
    tags,
    liveUrl: safeHomepage,
    repoUrl: repo.html_url,
    githubRepoId: repo.id,
    githubLanguage: repo.language,
    githubStars: repo.stargazers_count,
    source: 'github',
    updatedAt: repo.updated_at,
  };
}
