import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Database,
  ExternalLink,
  FolderKanban,
  GitBranch,
  HardDrive,
  Link2,
} from 'lucide-react';
import { GITHUB_USERNAME } from '../../data/projects';
import { fetchGitHubProfile } from '../../services/githubService';
import { isSafeHttpUrl, migrateCuratedProjectsToFirestore } from '../../firebase/services';
import {
  ActivityLogDoc,
  DailyAnalyticsDoc,
  FirestoreProject,
  MediaAssetDoc,
  ProjectAnalyticsDoc,
} from '../../firebase/types';
import { AdminSectionId } from '../AdminApp';

interface OverviewSectionProps {
  projects: FirestoreProject[];
  dailyAnalytics: DailyAnalyticsDoc[];
  projectAnalytics: ProjectAnalyticsDoc[];
  mediaAssets: MediaAssetDoc[];
  logs: ActivityLogDoc[];
  onNavigate: (section: AdminSectionId) => void;
  onRefresh: () => Promise<void>;
}

interface LinkCheckResult {
  projectId: string;
  title: string;
  field: 'liveUrl' | 'repoUrl';
  url: string;
  status: 'invalid' | 'reachable' | 'unreachable' | 'cors_opaque';
  note: string;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function OverviewSection({
  projects,
  dailyAnalytics,
  projectAnalytics,
  mediaAssets,
  logs,
  onNavigate,
  onRefresh,
}: OverviewSectionProps) {
  const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(30);
  const [githubStatus, setGithubStatus] = useState<{ state: 'checking' | 'ok' | 'error'; detail: string }>({
    state: 'checking',
    detail: 'Checking GitHub API...',
  });
  const [migrating, setMigrating] = useState(false);
  const [migrateMsg, setMigrateMsg] = useState<string | null>(null);
  const [checkingLinks, setCheckingLinks] = useState(false);
  const [linkResults, setLinkResults] = useState<LinkCheckResult[] | null>(null);

  useEffect(() => {
    let active = true;
    fetchGitHubProfile(GITHUB_USERNAME).then((res) => {
      if (!active) return;
      if (res.data) {
        setGithubStatus({
          state: 'ok',
          detail: `${res.data.public_repos} public repos · @${res.data.login}`,
        });
      } else {
        setGithubStatus({
          state: 'error',
          detail: res.error ?? 'Unavailable',
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const liveProjects = projects.filter((p) => !p.deleted);
  const publishedCount = liveProjects.filter((p) => p.visibility === 'published').length;
  const draftCount = liveProjects.filter((p) => p.visibility === 'draft').length;
  const activeCount = liveProjects.filter((p) => p.status === 'Active').length;
  const inDevCount = liveProjects.filter((p) => p.status === 'In Development').length;
  const archivedCount = liveProjects.filter((p) => p.status === 'Archived').length;

  const storageTotalBytes = useMemo(
    () => mediaAssets.reduce((sum, a) => sum + (a.sizeBytes || 0), 0),
    [mediaAssets],
  );

  const slicedDaily = useMemo(() => dailyAnalytics.slice(-rangeDays), [dailyAnalytics, rangeDays]);

  const totals = useMemo(() => {
    return slicedDaily.reduce(
      (acc, row) => ({
        pageViews: acc.pageViews + (row.pageViews || 0),
        uniqueVisitors: acc.uniqueVisitors + (row.uniqueVisitors || 0),
        projectViews: acc.projectViews + (row.projectViews || 0),
        websiteClicks: acc.websiteClicks + (row.websiteClicks || 0),
        githubClicks: acc.githubClicks + (row.githubClicks || 0),
        downloads: acc.downloads + (row.downloads || 0),
      }),
      {
        pageViews: 0,
        uniqueVisitors: 0,
        projectViews: 0,
        websiteClicks: 0,
        githubClicks: 0,
        downloads: 0,
      },
    );
  }, [slicedDaily]);

  const statusChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of liveProjects) {
      counts[p.status] = (counts[p.status] ?? 0) + 1;
    }
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [liveProjects]);

  const popularProjects = useMemo(() => {
    const map = new Map(projects.map((p) => [p.id, p]));
    return [...projectAnalytics]
      .sort((a, b) => b.views - a.views)
      .slice(0, 5)
      .map((row) => ({
        id: row.projectId,
        title: map.get(row.projectId)?.title ?? row.projectId,
        views: row.views,
        clicks: row.websiteClicks + row.githubClicks,
      }));
  }, [projectAnalytics, projects]);

  const recentlyUpdated = useMemo(
    () =>
      [...liveProjects]
        .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0))
        .slice(0, 5),
    [liveProjects],
  );

  const handleMigrate = async () => {
    setMigrating(true);
    setMigrateMsg(null);
    try {
      const res = await migrateCuratedProjectsToFirestore();
      setMigrateMsg(`Migrated ${res.created} project(s). ${res.skipped} already existed.`);
      await onRefresh();
    } catch (err) {
      setMigrateMsg(err instanceof Error ? err.message : 'Migration failed.');
    } finally {
      setMigrating(false);
    }
  };

  const handleCheckLinks = async () => {
    setCheckingLinks(true);
    const results: LinkCheckResult[] = [];
    for (const p of liveProjects) {
      for (const field of ['liveUrl', 'repoUrl'] as const) {
        const url = p[field]?.trim();
        if (!url) continue;
        if (!isSafeHttpUrl(url)) {
          results.push({
            projectId: p.id,
            title: p.title,
            field,
            url,
            status: 'invalid',
            note: 'Invalid or unsupported URL scheme',
          });
          continue;
        }
        try {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 5000);
          const res = await fetch(url, {
            method: 'HEAD',
            mode: 'no-cors',
            signal: controller.signal,
          });
          window.clearTimeout(timer);
          if (res.type === 'opaque') {
            results.push({
              projectId: p.id,
              title: p.title,
              field,
              url,
              status: 'cors_opaque',
              note: 'Host reachable (browser CORS hides HTTP status code)',
            });
          } else if (res.ok) {
            results.push({
              projectId: p.id,
              title: p.title,
              field,
              url,
              status: 'reachable',
              note: `HTTP ${res.status}`,
            });
          } else {
            results.push({
              projectId: p.id,
              title: p.title,
              field,
              url,
              status: 'unreachable',
              note: `HTTP ${res.status}`,
            });
          }
        } catch {
          results.push({
            projectId: p.id,
            title: p.title,
            field,
            url,
            status: 'unreachable',
            note: 'Request failed or timed out (may be offline or blocked by host)',
          });
        }
      }
    }
    setLinkResults(results);
    setCheckingLinks(false);
  };

  const flaggedLinks = useMemo(
    () => (linkResults ?? []).filter((r) => r.status === 'invalid' || r.status === 'unreachable'),
    [linkResults],
  );

  const kpiCards = [
    { label: 'Total Projects', value: liveProjects.length },
    { label: 'Published', value: publishedCount },
    { label: 'Drafts', value: draftCount },
    { label: 'Active', value: activeCount },
    { label: 'In Development', value: inDevCount },
    { label: 'Archived', value: archivedCount },
    { label: `Page Views (${rangeDays}d)`, value: totals.pageViews },
    { label: `Project Views (${rangeDays}d)`, value: totals.projectViews },
    { label: 'Website Clicks', value: totals.websiteClicks },
    { label: 'GitHub Clicks', value: totals.githubClicks },
    { label: 'File Downloads', value: totals.downloads },
    { label: 'Unique Visitors (Est.)', value: totals.uniqueVisitors },
  ];

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
          {([7, 30, 90] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setRangeDays(days)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                rangeDays === days
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {days} days
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={migrating}
            onClick={() => void handleMigrate()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <Database className="h-3.5 w-3.5" />
            <span>{migrating ? 'Migrating...' : 'Migrate 14 Initial Projects'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            <FolderKanban className="h-3.5 w-3.5" />
            <span>Manage Projects</span>
          </button>
        </div>
      </div>

      {migrateMsg && (
        <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-4 py-2.5 text-xs text-blue-800 dark:text-blue-200">
          {migrateMsg}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5"
          >
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {card.label}
            </div>
            <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h2 className="text-sm font-semibold mb-3">Daily Activity ({rangeDays} days)</h2>
          {slicedDaily.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
              No analytics events recorded yet. Public visitor events will appear here automatically.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={slicedDaily}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="dateKey" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="pageViews" name="Page Views" stroke="#2563eb" fill="#3b82f6" fillOpacity={0.18} />
                  <Area type="monotone" dataKey="projectViews" name="Project Views" stroke="#16a34a" fill="#22c55e" fillOpacity={0.14} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h2 className="text-sm font-semibold mb-3">Status Distribution</h2>
          {statusChartData.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
              No projects stored in Firestore yet.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusChartData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="status" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Projects" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Most Popular Projects</h2>
            <button type="button" onClick={() => onNavigate('analytics')} className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
              View all
            </button>
          </div>
          {popularProjects.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No project view data yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {popularProjects.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="truncate font-medium">{item.title}</span>
                  <span className="shrink-0 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {item.views} views · {item.clicks} clicks
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h2 className="text-sm font-semibold mb-3">Recently Updated Projects (Live)</h2>
          {recentlyUpdated.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click &ldquo;Migrate 14 Initial Projects&rdquo; above to seed Firestore with your curated portfolio.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {recentlyUpdated.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('projects')}
                    className="truncate font-medium hover:text-blue-600 dark:hover:text-blue-400 text-left"
                  >
                    {p.title}
                  </button>
                  <span className="shrink-0 text-slate-500 dark:text-slate-400 capitalize">
                    {p.visibility}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold mb-1.5">
              <GitBranch className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>GitHub API Status</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">{githubStatus.detail}</p>
            <button
              type="button"
              onClick={() => onNavigate('github')}
              className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              <ExternalLink className="h-3 w-3" />
              <span>Open GitHub Sync</span>
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold mb-1.5">
              <HardDrive className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>Tracked Media Storage</span>
            </div>
            <p className="font-mono text-sm font-semibold tabular-nums">
              {formatBytes(storageTotalBytes)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {mediaAssets.length} record(s) indexed in Firestore media manager.
            </p>
          </div>
        </div>
      </div>

      {/* Broken Link Checker + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-semibold">Project Link Health Check</h2>
            </div>
            <button
              type="button"
              disabled={checkingLinks || liveProjects.length === 0}
              onClick={() => void handleCheckLinks()}
              className="rounded-md border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              {checkingLinks ? 'Checking...' : 'Scan Project URLs'}
            </button>
          </div>

          {!linkResults ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Validates URL syntax and probes reachability from the browser. Cross-origin hosts that hide HTTP status codes are flagged honestly as opaque.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                Checked {linkResults.length} link(s): {flaggedLinks.length} warning(s),{' '}
                {linkResults.length - flaggedLinks.length} reachable or CORS-opaque.
              </p>
              {flaggedLinks.length > 0 && (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-44 overflow-y-auto">
                  {flaggedLinks.map((item) => (
                    <li key={`${item.projectId}-${item.field}`} className="py-2 flex items-start gap-2">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="font-medium truncate">
                          {item.title} ({item.field === 'liveUrl' ? 'Website' : 'Repo'})
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 truncate">{item.url}</div>
                        <div className="text-[11px] text-amber-600 dark:text-amber-400">{item.note}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold">Recent Activity</h2>
            <button
              type="button"
              onClick={() => onNavigate('logs')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              View logs
            </button>
          </div>
          {logs.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No admin actions recorded yet.</p>
          ) : (
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              {logs.slice(0, 6).map((l) => (
                <li key={l.id} className="truncate">
                  {l.summary}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
