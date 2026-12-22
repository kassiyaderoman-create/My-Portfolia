import { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  LogOut,
  Moon,
  Search,
  Shield,
  Sun,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import { ADMIN_OWNER_EMAIL } from '../../firebase/config';
import {
  addAdminRecord,
  migrateCuratedProjectsToFirestore,
  recordBackupEvent,
  removeAdminRecord,
  sanitizeId,
  saveCategoryAdmin,
  saveDesktopConfigAdmin,
  savePublicProfileAdmin,
  upsertProjectAdmin,
} from '../../firebase/services';
import {
  ActivityLogDoc,
  AdminRecordDoc,
  BackupRecordDoc,
  CategoryDoc,
  DesktopConfigDoc,
  FirestoreProject,
  PublicProfileDoc,
} from '../../firebase/types';

// ---- Activity Logs ----
export function ActivityLogsSection({ logs }: { logs: ActivityLogDoc[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('all');

  const actions = useMemo(
    () => Array.from(new Set(logs.map((l) => l.action))).sort(),
    [logs],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((l) => {
      if (actionFilter !== 'all' && l.action !== actionFilter) return false;
      if (q && !`${l.action} ${l.summary} ${l.actorEmail ?? ''} ${l.entityId ?? ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [logs, searchQuery, actionFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search audit logs..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
        >
          <option value="all">All actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No administrator activity logs recorded yet. Logs are immutable and server-timestamped.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="px-3 py-2.5 font-semibold">Timestamp</th>
                <th className="px-3 py-2.5 font-semibold">Action</th>
                <th className="px-3 py-2.5 font-semibold">Summary</th>
                <th className="px-3 py-2.5 font-semibold">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((log) => (
                <tr key={log.id}>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-[11px] text-slate-500 whitespace-nowrap">
                    {log.createdAt?.toDate ? log.createdAt.toDate().toLocaleString() : '—'}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-blue-600 dark:text-blue-400 whitespace-nowrap">
                    {log.action}
                  </td>
                  <td className="px-3 py-2.5">{log.summary}</td>
                  <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                    {log.actorEmail || log.actorUid}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ---- Backups ----
interface BackupsSectionProps {
  projects: FirestoreProject[];
  categories: CategoryDoc[];
  desktopConfig: DesktopConfigDoc | null;
  publicProfile: PublicProfileDoc | null;
  backups: BackupRecordDoc[];
  onRefresh: () => Promise<void>;
}

interface ParsedBackup {
  format?: string;
  exportedAt?: string;
  projects?: Partial<FirestoreProject>[];
  categories?: { id?: string; name: string; order?: number }[];
  desktopConfig?: Partial<DesktopConfigDoc>;
  publicProfile?: Partial<PublicProfileDoc>;
}

function downloadJsonFile(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function BackupsSection({
  projects,
  categories,
  desktopConfig,
  publicProfile,
  backups,
  onRefresh,
}: BackupsSectionProps) {
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pendingRestore, setPendingRestore] = useState<{ name: string; data: ParsedBackup } | null>(
    null,
  );
  const [restoring, setRestoring] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = async (scope: 'projects' | 'config' | 'full') => {
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `lima-os-${scope}-backup-${stamp}.json`;
    const payload: Record<string, unknown> = {
      format: 'lima-os-backup-v1',
      scope,
      exportedAt: new Date().toISOString(),
      includesMedia: false,
    };
    if (scope === 'projects' || scope === 'full') payload.projects = projects;
    if (scope === 'config' || scope === 'full') {
      payload.categories = categories;
      payload.desktopConfig = desktopConfig;
      payload.publicProfile = publicProfile;
    }

    downloadJsonFile(filename, payload);
    try {
      await recordBackupEvent(
        filename,
        'export',
        scope === 'config' ? 0 : projects.length,
        false,
      );
      setMsg({ kind: 'ok', text: `Exported ${filename}.` });
      await onRefresh();
    } catch (err) {
      setMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Export logged with error.' });
    }
  };

  const handleSelectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ParsedBackup;
      if (typeof parsed !== 'object' || parsed === null) {
        throw new Error('Backup JSON must be an object.');
      }
      if (!parsed.projects && !parsed.categories && !parsed.desktopConfig && !parsed.publicProfile) {
        throw new Error('No recognized LIMA OS records found in this JSON file.');
      }
      setPendingRestore({ name: file.name, data: parsed });
    } catch (err) {
      setMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Invalid backup JSON file.',
      });
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    setRestoring(true);
    setMsg(null);
    const { name, data } = pendingRestore;
    let projectCount = 0;

    try {
      if (Array.isArray(data.projects)) {
        for (let i = 0; i < data.projects.length; i += 1) {
          const p = data.projects[i];
          if (!p.title) continue;
          const id = sanitizeId(p.id || p.title);
          const existing = projects.find((x) => x.id === id);
          await upsertProjectAdmin({
            id,
            title: p.title,
            category: p.category || 'Portfolio Project',
            status: p.status || 'Active',
            visibility: p.visibility || 'draft',
            featured: Boolean(p.featured),
            order: typeof p.order === 'number' ? p.order : i,
            year: p.year ?? '',
            summary: p.summary ?? '',
            notes: p.notes ?? '',
            tags: Array.isArray(p.tags) ? p.tags : [],
            liveUrl: p.liveUrl ?? '',
            repoUrl: p.repoUrl ?? '',
            coverUrl: p.coverUrl ?? '',
            screenshots: Array.isArray(p.screenshots) ? p.screenshots : [],
            versionHistory: Array.isArray(p.versionHistory) ? p.versionHistory : [],
            downloads: Array.isArray(p.downloads) ? p.downloads : [],
            githubRepoId: p.githubRepoId ?? null,
            githubLanguage: p.githubLanguage ?? null,
            githubStars: p.githubStars ?? null,
            source: p.source || 'manual',
            deleted: Boolean(p.deleted),
            isNew: !existing,
            existingCreatedBy: existing?.createdBy,
            existingCreatedAt: existing?.createdAt,
          });
          projectCount += 1;
        }
      }

      if (Array.isArray(data.categories)) {
        for (let i = 0; i < data.categories.length; i += 1) {
          const c = data.categories[i];
          if (c.name) await saveCategoryAdmin(c.name, c.order ?? i, c.id);
        }
      }

      if (data.desktopConfig) {
        await saveDesktopConfigAdmin({
          defaultWallpaper: data.desktopConfig.defaultWallpaper || 'meadow',
          defaultWallpaperUrl: data.desktopConfig.defaultWallpaperUrl || '',
          defaultTheme: data.desktopConfig.defaultTheme || 'sapphire',
          defaultLanguage: data.desktopConfig.defaultLanguage || 'en',
          showBootOnStartup: data.desktopConfig.showBootOnStartup ?? true,
          soundEnabled: data.desktopConfig.soundEnabled ?? true,
          visibleApps: data.desktopConfig.visibleApps,
          pinnedStartApps: data.desktopConfig.pinnedStartApps,
          shortcutNames: data.desktopConfig.shortcutNames,
          iconPositions: data.desktopConfig.iconPositions,
        });
      }

      if (data.publicProfile?.name) {
        await savePublicProfileAdmin({
          name: data.publicProfile.name,
          avatarUrl: data.publicProfile.avatarUrl,
          bio: data.publicProfile.bio,
          skills: data.publicProfile.skills,
          technologies: data.publicProfile.technologies,
          githubProfileUrl: data.publicProfile.githubProfileUrl || 'https://github.com/kassiyaderoman-create',
          socialLinks: data.publicProfile.socialLinks,
          resumeUrl: data.publicProfile.resumeUrl,
        });
      }

      await recordBackupEvent(name, 'import', projectCount, false);
      setPendingRestore(null);
      setMsg({ kind: 'ok', text: `Restored backup "${name}" (${projectCount} project(s)).` });
      await onRefresh();
    } catch (err) {
      setMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Restore failed.' });
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-4 max-w-4xl text-xs">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <h2 className="text-sm font-semibold">Export Database Backups</h2>
        <p className="text-slate-500 dark:text-slate-400">
          JSON backups contain Firestore database records only (projects, categories, desktop config, public profile). Binary files uploaded to Firebase Storage are not bundled in JSON exports.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleExport('projects')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Projects JSON</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExport('config')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Config JSON</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExport('full')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 font-medium text-white hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Full DB Backup</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleSelectFile(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-3.5 py-1.5 font-medium text-blue-700 dark:text-blue-300"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import &amp; Preview JSON</span>
          </button>
        </div>
      </div>

      {msg && (
        <div
          className={`rounded-lg border px-4 py-2.5 ${
            msg.kind === 'ok'
              ? 'border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200'
              : 'border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
          }`}
        >
          {msg.text}
        </div>
      )}

      {pendingRestore && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-3">
          <h3 className="text-sm font-semibold">Restore Preview: {pendingRestore.name}</h3>
          <ul className="space-y-1 text-slate-700 dark:text-slate-300">
            <li>Projects included: {pendingRestore.data.projects?.length ?? 0}</li>
            <li>Categories included: {pendingRestore.data.categories?.length ?? 0}</li>
            <li>Desktop config: {pendingRestore.data.desktopConfig ? 'Yes' : 'No'}</li>
            <li>Public profile: {pendingRestore.data.publicProfile ? 'Yes' : 'No'}</li>
          </ul>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={restoring}
              onClick={() => void handleConfirmRestore()}
              className="rounded-lg bg-amber-600 px-3.5 py-1.5 font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              {restoring ? 'Restoring...' : 'Confirm & Restore Records'}
            </button>
            <button
              type="button"
              onClick={() => setPendingRestore(null)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="border-b border-slate-200 dark:border-slate-800 px-4 py-3 font-semibold text-sm">
          Backup History
        </div>
        {backups.length === 0 ? (
          <div className="p-6 text-center text-slate-500">No backup exports or imports recorded yet.</div>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500">
                <th className="px-4 py-2 font-semibold">Date</th>
                <th className="px-4 py-2 font-semibold">File</th>
                <th className="px-4 py-2 font-semibold">Type</th>
                <th className="px-4 py-2 font-semibold">Projects</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {backups.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-2 font-mono text-[11px] text-slate-500">
                    {b.createdAt?.toDate ? b.createdAt.toDate().toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-2 font-mono">{b.name}</td>
                  <td className="px-4 py-2 capitalize">{b.scope}</td>
                  <td className="px-4 py-2 font-mono tabular-nums">{b.projectCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ---- Security ----
interface SecuritySectionProps {
  admins: AdminRecordDoc[];
  currentUid: string;
  currentEmail: string;
  onRefresh: () => Promise<void>;
}

export function SecuritySection({
  admins,
  currentUid,
  currentEmail,
  onRefresh,
}: SecuritySectionProps) {
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const isOwner = currentEmail === ADMIN_OWNER_EMAIL;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUid.trim() || !newEmail.trim()) return;
    setMsg(null);
    try {
      await addAdminRecord(newUid.trim(), newEmail.trim());
      setNewUid('');
      setNewEmail('');
      setMsg('Authorized administrator account added.');
      await onRefresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to add admin.');
    }
  };

  return (
    <div className="max-w-3xl space-y-5 text-xs">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <Shield className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span>Active Administrator Session</span>
        </div>
        <div className="text-slate-600 dark:text-slate-300">
          Email: <span className="font-mono">{currentEmail}</span>
        </div>
        <div className="text-slate-600 dark:text-slate-300">
          UID: <span className="font-mono">{currentUid}</span>
        </div>
        <div className="text-slate-500">
          Role: {isOwner ? 'Bootstrapped Owner' : 'Authorized Administrator'}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <h2 className="text-sm font-semibold">Authorized Administrators</h2>
        {msg && (
          <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-3 py-2 text-blue-800 dark:text-blue-200">
            {msg}
          </div>
        )}
        <form onSubmit={(e) => void handleAdd(e)} className="flex flex-wrap gap-2">
          <input
            type="text"
            required
            placeholder="Firebase Auth UID"
            value={newUid}
            onChange={(e) => setNewUid(e.target.value)}
            className="flex-1 min-w-[160px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono"
          />
          <input
            type="email"
            required
            placeholder="Google email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="flex-1 min-w-[180px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-700"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Add Admin</span>
          </button>
        </form>

        {admins.length === 0 ? (
          <p className="text-slate-500">
            Only the bootstrapped owner ({ADMIN_OWNER_EMAIL}) is currently authorized.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {admins.map((a) => (
              <li key={a.uid} className="flex items-center justify-between gap-3 py-2">
                <div>
                  <div className="font-medium">{a.email}</div>
                  <div className="font-mono text-[10px] text-slate-500">{a.uid}</div>
                </div>
                {isOwner && a.uid !== currentUid && (
                  <button
                    type="button"
                    onClick={() => void removeAdminRecord(a.uid, a.email).then(onRefresh)}
                    className="inline-flex items-center gap-1 text-red-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Revoke</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
        <h2 className="text-sm font-semibold">Security Safeguards</h2>
        <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
          {[
            'Google Sign-In with verified email checks enforced inside Firestore Security Rules.',
            'Draft and private projects are excluded from public database queries.',
            'Private contact fields are stored separately in config_private/profile.',
            'No /admin shortcuts or links appear on the public desktop.',
            'Administrator activity logs are append-only with server timestamps.',
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ---- Settings ----
interface SettingsSectionProps {
  darkMode: boolean;
  onToggleDark: () => void;
  firebaseMeta: {
    projectId: string;
    databaseId: string;
    storageBucket: string;
    authDomain: string;
  };
  projectCount: number;
  onRefresh: () => Promise<void>;
  onSignOut: () => void;
}

export function SettingsSection({
  darkMode,
  onToggleDark,
  firebaseMeta,
  projectCount,
  onRefresh,
  onSignOut,
}: SettingsSectionProps) {
  const [migrating, setMigrating] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleMigrate = async () => {
    setMigrating(true);
    setMsg(null);
    try {
      const res = await migrateCuratedProjectsToFirestore();
      setMsg(`Migrated ${res.created} project(s), skipped ${res.skipped} existing.`);
      await onRefresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Migration failed.');
    } finally {
      setMigrating(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5 text-xs">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold">Admin Appearance</h2>
          <p className="mt-0.5 text-slate-500">Switch between Light and Dark dashboard modes.</p>
        </div>
        <button
          type="button"
          onClick={onToggleDark}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium"
        >
          {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
        <h2 className="text-sm font-semibold mb-2">Connected Firebase Project</h2>
        <dl className="space-y-1.5">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Project ID</dt>
            <dd className="font-mono">{firebaseMeta.projectId || '—'}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Firestore Database ID</dt>
            <dd className="font-mono">{firebaseMeta.databaseId || '(default)'}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Storage Bucket</dt>
            <dd className="font-mono">{firebaseMeta.storageBucket || 'Not configured'}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Auth Domain</dt>
            <dd className="font-mono">{firebaseMeta.authDomain || '—'}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">Total Projects in DB</dt>
            <dd className="font-mono tabular-nums">{projectCount}</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h2 className="text-sm font-semibold">Maintenance Actions</h2>
        {msg && (
          <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-3 py-2 text-blue-800 dark:text-blue-200">
            {msg}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={migrating}
            onClick={() => void handleMigrate()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <Database className="h-3.5 w-3.5" />
            <span>{migrating ? 'Migrating...' : 'Migrate 14 Initial Projects'}</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900 px-3 py-1.5 font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
