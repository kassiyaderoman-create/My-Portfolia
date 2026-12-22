import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  History,
  RefreshCw,
  Search,
  Star,
} from 'lucide-react';
import { GITHUB_PROFILE_URL, GITHUB_USERNAME } from '../../data/projects';
import {
  detectRepoUpdate,
  fetchGitHubRepos,
  mapGitHubRepoToProject,
  normalizeUrlForCompare,
} from '../../services/githubService';
import { recordGitHubSyncLog, upsertProjectAdmin } from '../../firebase/services';
import { FirestoreProject, GitHubSyncLogDoc } from '../../firebase/types';
import { GitHubRepo } from '../../types/os';

interface GitHubSectionProps {
  projects: FirestoreProject[];
  syncLogs: GitHubSyncLogDoc[];
  onRefresh: () => Promise<void>;
}

function findMatchingProject(
  repo: GitHubRepo,
  projects: FirestoreProject[],
): FirestoreProject | undefined {
  const repoUrl = normalizeUrlForCompare(repo.html_url);
  const nameLower = repo.name.trim().toLowerCase();
  return projects.find((p) => {
    if (p.githubRepoId && p.githubRepoId === repo.id) return true;
    if (repoUrl && normalizeUrlForCompare(p.repoUrl) === repoUrl) return true;
    if (p.title.trim().toLowerCase() === nameLower) return true;
    return false;
  });
}

export function GitHubSection({ projects, syncLogs, onRefresh }: GitHubSectionProps) {
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [importVisibility, setImportVisibility] = useState<'draft' | 'published'>('draft');
  const [working, setWorking] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadRepos = async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    const res = await fetchGitHubRepos(GITHUB_USERNAME, forceRefresh);
    setLoading(false);
    if (res.error || !res.data) {
      setError(res.error ?? 'Failed to fetch repositories from GitHub.');
      if (forceRefresh) {
        try {
          await recordGitHubSyncLog({
            username: GITHUB_USERNAME,
            fetchedCount: 0,
            importedCount: 0,
            updatedCount: 0,
            skippedCount: 0,
            status: res.rateLimited ? 'rate_limited' : 'error',
            message: res.error ?? 'Fetch failed.',
          });
          await onRefresh();
        } catch {
          // Non-fatal log error
        }
      }
      return;
    }
    setRepos(res.data);
    setFromCache(Boolean(res.fromCache));
  };

  useEffect(() => {
    void loadRepos(false);
  }, []);

  const filteredRepos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return repos;
    return repos.filter((r) =>
      `${r.name} ${r.description ?? ''} ${r.language ?? ''}`.toLowerCase().includes(q),
    );
  }, [repos, searchQuery]);

  const updatesDetectedCount = useMemo(() => {
    let count = 0;
    for (const repo of repos) {
      const match = findMatchingProject(repo, projects);
      if (match && detectRepoUpdate(repo, match)) count += 1;
    }
    return count;
  }, [repos, projects]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleImportSelected = async () => {
    if (selectedIds.size === 0) return;
    setWorking(true);
    setStatusMsg(null);
    let imported = 0;
    let skipped = 0;
    const baseOrder = projects.reduce((m, p) => Math.max(m, p.order), -1) + 1;

    try {
      for (const repo of repos) {
        if (!selectedIds.has(repo.id)) continue;
        if (findMatchingProject(repo, projects)) {
          skipped += 1;
          continue;
        }
        const mapped = mapGitHubRepoToProject(repo);
        await upsertProjectAdmin({
          id: mapped.id,
          title: mapped.title,
          category: mapped.category,
          status: repo.archived ? 'Archived' : 'Active',
          visibility: importVisibility,
          featured: false,
          order: baseOrder + imported,
          year: mapped.year,
          summary: mapped.summary,
          notes: '',
          tags: mapped.tags,
          liveUrl: mapped.liveUrl ?? '',
          repoUrl: mapped.repoUrl ?? '',
          coverUrl: '',
          screenshots: [],
          versionHistory: [],
          downloads: [],
          githubRepoId: repo.id,
          githubLanguage: repo.language,
          githubStars: repo.stargazers_count,
          source: 'github',
          deleted: false,
          deletedAt: null,
          isNew: true,
        });
        imported += 1;
      }
      setSelectedIds(new Set());
      const message = `Imported ${imported} repository(ies) as ${importVisibility} (${skipped} skipped as existing).`;
      setStatusMsg(message);
      await recordGitHubSyncLog({
        username: GITHUB_USERNAME,
        fetchedCount: repos.length,
        importedCount: imported,
        updatedCount: 0,
        skippedCount: skipped,
        status: 'ok',
        message,
      });
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setWorking(false);
    }
  };

  /**
   * Sync GitHub metadata (stars, language, repoUrl) on already-linked projects
   * WITHOUT overwriting manually edited descriptions, notes, coverUrl, or screenshots.
   */
  const handleSyncExistingMetadata = async () => {
    setWorking(true);
    setStatusMsg(null);
    let synced = 0;
    let unchanged = 0;
    try {
      for (const repo of repos) {
        const match = findMatchingProject(repo, projects);
        if (!match) continue;
        if (!detectRepoUpdate(repo, match)) {
          unchanged += 1;
          continue;
        }
        await upsertProjectAdmin({
          ...match,
          repoUrl: match.repoUrl || repo.html_url,
          githubRepoId: repo.id,
          githubLanguage: repo.language,
          githubStars: repo.stargazers_count,
          isNew: false,
          existingCreatedBy: match.createdBy,
          existingCreatedAt: match.createdAt,
        });
        synced += 1;
      }
      const message = `Updated metadata on ${synced} linked project(s) (${unchanged} already up to date). Manual descriptions, covers, and screenshots were preserved.`;
      setStatusMsg(message);
      await recordGitHubSyncLog({
        username: GITHUB_USERNAME,
        fetchedCount: repos.length,
        importedCount: 0,
        updatedCount: synced,
        skippedCount: unchanged,
        status: 'ok',
        message,
      });
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Metadata sync failed.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/30 p-4 text-xs text-blue-900 dark:text-blue-200">
        <div className="font-semibold text-sm">GitHub Auto Sync</div>
        <p className="mt-1">Scheduled synchronization runs through GitHub Actions after the repository secret has been configured. New repositories are drafts by default. Published project descriptions, covers, and manually added screenshots are preserved.</p>
        <p className="mt-1">Put screenshots in <code>screenshots/</code> or <code>docs/screenshots/</code> in a public repository. Automatic images are labelled [GitHub].</p>
        <p className="mt-1">Configure <code>GITHUB_SYNC_MODE</code> in the LIMA OS repository: approval (default), automatic, or manual. See GITHUB_AUTO_SYNC_UZ.md.</p>
        <div className="mt-2 font-medium">Last scheduled run: {syncLogs.find(l => l.actorUid === 'github-auto-sync')?.message ?? 'No successful configuration/run recorded yet.'}</div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Paginated public repositories for{' '}
            <a
              href={GITHUB_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              @{GITHUB_USERNAME}
              <ExternalLink className="h-3 w-3" />
            </a>
          </p>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span>{repos.length} repo(s) loaded</span>
            <span>·</span>
            <span>{fromCache ? 'Served from 5m cache' : 'Fresh from GitHub API'}</span>
            {updatesDetectedCount > 0 && (
              <>
                <span>·</span>
                <span className="font-medium text-amber-600 dark:text-amber-400">
                  {updatesDetectedCount} linked repo update(s) detected
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadRepos(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Force Refresh</span>
          </button>
          <button
            type="button"
            disabled={working || repos.length === 0}
            onClick={() => void handleSyncExistingMetadata()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Sync Updates ({updatesDetectedCount})</span>
          </button>
          <select
            value={importVisibility}
            onChange={(e) => setImportVisibility(e.target.value as 'draft' | 'published')}
            aria-label="Import visibility"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
          >
            <option value="draft">Import as Draft</option>
            <option value="published">Import as Published</option>
          </select>
          <button
            type="button"
            disabled={working || selectedIds.size === 0}
            onClick={() => void handleImportSelected()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Import Selected ({selectedIds.size})</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-4 py-2.5 text-xs text-blue-800 dark:text-blue-200">
          {statusMsg}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search repositories..."
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading repositories from GitHub API...</div>
        ) : filteredRepos.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No repositories available.</div>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="w-10 px-3 py-2.5"></th>
                <th className="px-3 py-2.5 font-semibold">Repository</th>
                <th className="px-3 py-2.5 font-semibold">Language</th>
                <th className="px-3 py-2.5 font-semibold">Stars</th>
                <th className="px-3 py-2.5 font-semibold">Updated</th>
                <th className="px-3 py-2.5 font-semibold">Status in CMS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRepos.map((repo) => {
                const match = findMatchingProject(repo, projects);
                const hasUpdate = Boolean(match && detectRepoUpdate(repo, match));
                const checked = selectedIds.has(repo.id);
                return (
                  <tr key={repo.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        disabled={Boolean(match)}
                        checked={checked}
                        onChange={() => toggleSelect(repo.id)}
                        aria-label={`Select ${repo.name}`}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <a
                          href={repo.html_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          {repo.name}
                        </a>
                        {repo.archived && (
                          <span className="text-[10px] text-amber-600 dark:text-amber-400">
                            Archived
                          </span>
                        )}
                      </div>
                      {repo.description && (
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 max-w-md">
                          {repo.description}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                      {repo.language || '—'}
                    </td>
                    <td className="px-3 py-2.5 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 text-amber-500" />
                        {repo.stargazers_count}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono tabular-nums text-slate-500">
                      {new Date(repo.updated_at).toLocaleDateString()}
                    </td>
                    <td className="px-3 py-2.5">
                      {match ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium capitalize">
                            Linked ({match.visibility})
                          </span>
                          {hasUpdate && (
                            <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                              Update detected
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-500">Not imported</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Sync History */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center gap-2 mb-3">
          <History className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-sm font-semibold">Synchronization History</h2>
        </div>
        {syncLogs.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No manual imports or sync runs recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Date</th>
                  <th className="py-2 px-2 font-semibold">Status</th>
                  <th className="py-2 px-2 font-semibold text-right">Fetched</th>
                  <th className="py-2 px-2 font-semibold text-right">Imported</th>
                  <th className="py-2 px-2 font-semibold text-right">Updated</th>
                  <th className="py-2 pl-3 font-semibold">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {syncLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 pr-3 font-mono whitespace-nowrap text-slate-500">
                      {log.createdAt?.toDate ? log.createdAt.toDate().toLocaleString() : '—'}
                    </td>
                    <td className="py-2 px-2 capitalize font-medium">
                      <span
                        className={
                          log.status === 'ok'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }
                      >
                        {log.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-2 px-2 font-mono text-right tabular-nums">{log.fetchedCount}</td>
                    <td className="py-2 px-2 font-mono text-right tabular-nums">{log.importedCount}</td>
                    <td className="py-2 px-2 font-mono text-right tabular-nums">{log.updatedCount}</td>
                    <td className="py-2 pl-3 text-slate-600 dark:text-slate-300">{log.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
