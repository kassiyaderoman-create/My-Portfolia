import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import {
  DailyAnalyticsDoc,
  FirestoreProject,
  ProjectAnalyticsDoc,
} from '../../firebase/types';

interface AnalyticsSectionProps {
  projects: FirestoreProject[];
  dailyAnalytics: DailyAnalyticsDoc[];
  projectAnalytics: ProjectAnalyticsDoc[];
}

function getIsoWeekKey(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function csvCell(val: string | number): string {
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const DEVICE_COLORS = ['#2563eb', '#0ea5e9', '#14b8a6'];

export function AnalyticsSection({
  projects,
  dailyAnalytics,
  projectAnalytics,
}: AnalyticsSectionProps) {
  const [range, setRange] = useState<'7d' | '30d' | '90d' | '365d'>('30d');
  const [grouping, setGrouping] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('daily');

  const filteredDaily = useMemo(() => {
    const count = range === '7d' ? 7 : range === '30d' ? 30 : range === '90d' ? 90 : 365;
    return dailyAnalytics.slice(-count);
  }, [dailyAnalytics, range]);

  const chartData = useMemo(() => {
    if (grouping === 'daily') return filteredDaily;
    const grouped = new Map<string, DailyAnalyticsDoc>();
    for (const row of filteredDaily) {
      const key =
        grouping === 'weekly'
          ? getIsoWeekKey(row.dateKey)
          : grouping === 'monthly'
            ? row.dateKey.slice(0, 7)
            : row.dateKey.slice(0, 4);
      const existing = grouped.get(key);
      if (!existing) {
        grouped.set(key, { ...row, dateKey: key });
      } else {
        existing.pageViews += row.pageViews;
        existing.uniqueVisitors += row.uniqueVisitors;
        existing.appOpens += row.appOpens;
        existing.projectViews += row.projectViews;
        existing.websiteClicks += row.websiteClicks;
        existing.githubClicks += row.githubClicks;
        existing.downloads += row.downloads;
        existing.deviceDesktop = (existing.deviceDesktop ?? 0) + (row.deviceDesktop ?? 0);
        existing.deviceMobile = (existing.deviceMobile ?? 0) + (row.deviceMobile ?? 0);
        existing.deviceTablet = (existing.deviceTablet ?? 0) + (row.deviceTablet ?? 0);
      }
    }
    return Array.from(grouped.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [filteredDaily, grouping]);

  const totals = useMemo(
    () =>
      filteredDaily.reduce(
        (acc, d) => ({
          pageViews: acc.pageViews + (d.pageViews || 0),
          uniqueVisitors: acc.uniqueVisitors + (d.uniqueVisitors || 0),
          appOpens: acc.appOpens + (d.appOpens || 0),
          projectViews: acc.projectViews + (d.projectViews || 0),
          websiteClicks: acc.websiteClicks + (d.websiteClicks || 0),
          githubClicks: acc.githubClicks + (d.githubClicks || 0),
          downloads: acc.downloads + (d.downloads || 0),
          deviceDesktop: acc.deviceDesktop + (d.deviceDesktop ?? 0),
          deviceMobile: acc.deviceMobile + (d.deviceMobile ?? 0),
          deviceTablet: acc.deviceTablet + (d.deviceTablet ?? 0),
        }),
        {
          pageViews: 0,
          uniqueVisitors: 0,
          appOpens: 0,
          projectViews: 0,
          websiteClicks: 0,
          githubClicks: 0,
          downloads: 0,
          deviceDesktop: 0,
          deviceMobile: 0,
          deviceTablet: 0,
        },
      ),
    [filteredDaily],
  );

  const deviceData = useMemo(
    () =>
      [
        { name: 'Desktop', value: totals.deviceDesktop },
        { name: 'Mobile', value: totals.deviceMobile },
        { name: 'Tablet', value: totals.deviceTablet },
      ].filter((d) => d.value > 0),
    [totals.deviceDesktop, totals.deviceMobile, totals.deviceTablet],
  );

  const trafficSources = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of filteredDaily) {
      if (!row.referrerCounts) continue;
      for (const [source, count] of Object.entries(row.referrerCounts)) {
        if (typeof count === 'number' && count > 0) {
          counts.set(source, (counts.get(source) ?? 0) + count);
        }
      }
    }
    return Array.from(counts.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count);
  }, [filteredDaily]);

  const projectRows = useMemo(() => {
    const map = new Map(projects.map((p) => [p.id, p]));
    return [...projectAnalytics]
      .sort((a, b) => b.views - a.views)
      .map((row) => ({
        ...row,
        title: map.get(row.projectId)?.title ?? row.projectId,
      }));
  }, [projectAnalytics, projects]);

  const handleExportCsv = () => {
    const lines: string[] = [
      [
        'Period',
        'Page Views',
        'Est. Unique Visitors',
        'App Opens',
        'Project Views',
        'Website Clicks',
        'GitHub Clicks',
        'Downloads',
        'Desktop Views',
        'Mobile Views',
        'Tablet Views',
      ]
        .map(csvCell)
        .join(','),
    ];

    for (const row of chartData) {
      lines.push(
        [
          row.dateKey,
          row.pageViews,
          row.uniqueVisitors,
          row.appOpens,
          row.projectViews,
          row.websiteClicks,
          row.githubClicks,
          row.downloads,
          row.deviceDesktop ?? 0,
          row.deviceMobile ?? 0,
          row.deviceTablet ?? 0,
        ]
          .map(csvCell)
          .join(','),
      );
    }

    if (projectRows.length > 0) {
      lines.push('');
      lines.push(['Project ID', 'Title', 'Views', 'Website Clicks', 'GitHub Clicks', 'Downloads'].map(csvCell).join(','));
      for (const pr of projectRows) {
        lines.push(
          [pr.projectId, pr.title, pr.views, pr.websiteClicks, pr.githubClicks, pr.downloads]
            .map(csvCell)
            .join(','),
        );
      }
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lima-os-analytics-${range}-${grouping}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
            {(['7d', '30d', '90d', '365d'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-md px-3 py-1 text-xs font-medium ${
                  range === r
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
            {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGrouping(g)}
                className={`rounded-md px-3 py-1 text-xs font-medium capitalize ${
                  grouping === g
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={chartData.length === 0 && projectRows.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Page Views', val: totals.pageViews },
          { label: 'Est. Unique Visitors', val: totals.uniqueVisitors },
          { label: 'App Opens', val: totals.appOpens },
          { label: 'Project Views', val: totals.projectViews },
          { label: 'Website Clicks', val: totals.websiteClicks },
          { label: 'GitHub Clicks', val: totals.githubClicks },
          { label: 'Downloads', val: totals.downloads },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3"
          >
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{k.label}</div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums">{k.val}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h2 className="text-sm font-semibold mb-3">
            Page Views vs Estimated Unique Visitors ({grouping})
          </h2>
          {chartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-slate-500">
              No analytics records available yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="dateKey" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="pageViews" name="Page Views" stroke="#2563eb" strokeWidth={2} />
                  <Line type="monotone" dataKey="uniqueVisitors" name="Est. Unique Visitors" stroke="#0891b2" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h2 className="text-sm font-semibold mb-3">Engagement Breakdown ({grouping})</h2>
          {chartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-slate-500">
              No engagement events recorded yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                  <XAxis dataKey="dateKey" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="appOpens" name="App Opens" fill="#6366f1" />
                  <Bar dataKey="websiteClicks" name="Website Clicks" fill="#16a34a" />
                  <Bar dataKey="githubClicks" name="GitHub Clicks" fill="#f59e0b" />
                  <Bar dataKey="downloads" name="Downloads" fill="#ec4899" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h2 className="text-sm font-semibold mb-3">Device Categories</h2>
          {deviceData.length === 0 ? (
            <div className="flex h-52 items-center justify-center text-center text-xs text-slate-500 px-4">
              No device category breakdown recorded yet. New public page views automatically increment aggregate Desktop, Mobile, and Tablet counters.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={deviceData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={70}
                      paddingAngle={3}
                    >
                      {deviceData.map((entry, idx) => (
                        <Cell key={entry.name} fill={DEVICE_COLORS[idx % DEVICE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 text-xs">
                {deviceData.map((entry, idx) => (
                  <div key={entry.name} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: DEVICE_COLORS[idx % DEVICE_COLORS.length] }}
                      />
                      <span>{entry.name}</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold">{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h2 className="text-sm font-semibold mb-3">Traffic Sources</h2>
          {trafficSources.length === 0 ? (
            <div className="flex h-52 items-center justify-center text-center text-xs text-slate-500 px-4">
              No referrer/traffic source data has been collected yet. LIMA OS avoids storing raw referrer URLs or third-party tracking cookies by default.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {trafficSources.map((src) => (
                <li key={src.source} className="flex items-center justify-between py-2">
                  <span className="font-medium truncate">{src.source}</span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {src.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <h2 className="text-sm font-semibold mb-3">Project Popularity Rankings</h2>
        {projectRows.length === 0 ? (
          <p className="text-xs text-slate-500">No project interaction counts yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Project</th>
                  <th className="py-2 px-3 font-semibold text-right">Views</th>
                  <th className="py-2 px-3 font-semibold text-right">Website Clicks</th>
                  <th className="py-2 px-3 font-semibold text-right">GitHub Clicks</th>
                  <th className="py-2 pl-3 font-semibold text-right">Downloads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                {projectRows.map((row) => (
                  <tr key={row.projectId}>
                    <td className="py-2 pr-3 font-sans font-medium">{row.title}</td>
                    <td className="py-2 px-3 text-right">{row.views}</td>
                    <td className="py-2 px-3 text-right">{row.websiteClicks}</td>
                    <td className="py-2 px-3 text-right">{row.githubClicks}</td>
                    <td className="py-2 pl-3 text-right">{row.downloads}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Privacy-conscious aggregate counters only. Administrator sessions are excluded from tracking and no raw visitor personal information is collected.
      </p>
    </div>
  );
}
