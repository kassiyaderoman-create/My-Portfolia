import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  BarChart3,
  Bell,
  DatabaseBackup,
  FolderKanban,
  GitBranch,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Settings,
  Shield,
  Sun,
  UserCircle,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { LimaEmblem } from '../components/LimaIcons';
import {
  signInAdminWithGoogle,
  signOutAdmin,
  subscribeToAuth,
  verifyIsAdmin,
} from '../firebase/auth';
import {
  firebaseMeta,
  isFirebaseConfigured,
  testFirestoreConnection,
} from '../firebase/config';
import {
  getDesktopConfig,
  getPrivateProfileAdmin,
  getPublicProfile,
  listActivityLogs,
  listAdmins,
  listAllArchiveItemsAdmin,
  listAllNotificationsAdmin,
  listAllProjectsAdmin,
  listBackupRecords,
  listCategories,
  listDailyAnalyticsAdmin,
  listGitHubSyncLogsAdmin,
  listProjectAnalyticsAdmin,
  subscribeAllProjectsAdmin,
} from '../firebase/services';
import { listMediaAssetsAdmin } from '../firebase/storageService';
import {
  ActivityLogDoc,
  AdminRecordDoc,
  ArchiveItemDoc,
  BackupRecordDoc,
  CategoryDoc,
  DailyAnalyticsDoc,
  DesktopConfigDoc,
  FirestoreProject,
  GitHubSyncLogDoc,
  MediaAssetDoc,
  NotificationDoc,
  PrivateProfileDoc,
  ProjectAnalyticsDoc,
  PublicProfileDoc,
} from '../firebase/types';
import { OverviewSection } from './sections/OverviewSection';
import { ProjectsSection } from './sections/ProjectsSection';
import { GitHubSection } from './sections/GitHubSection';
import { AnalyticsSection } from './sections/AnalyticsSection';
import { MediaSection } from './sections/MediaSection';
import { DesktopManagerSection, ApplicationsSection } from './sections/DesktopAndAppsSection';
import { ProfileSection } from './sections/ProfileSection';
import {
  ArchiveManagerSection,
  NotificationsManagerSection,
} from './sections/ArchiveAndNotificationsSection';
import {
  ActivityLogsSection,
  BackupsSection,
  SecuritySection,
  SettingsSection,
} from './sections/LogsBackupsSecuritySection';

export type AdminSectionId =
  | 'overview'
  | 'projects'
  | 'github'
  | 'analytics'
  | 'media'
  | 'archive'
  | 'notifications'
  | 'desktop'
  | 'applications'
  | 'profile'
  | 'logs'
  | 'backups'
  | 'security'
  | 'settings';

const NAV_ITEMS: { id: AdminSectionId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'github', label: 'GitHub', icon: GitBranch },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'media', label: 'Media Manager', icon: ImageIcon },
  { id: 'archive', label: 'Digital Archive', icon: Archive },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'desktop', label: 'Desktop Manager', icon: Monitor },
  { id: 'applications', label: 'Applications', icon: LayoutGrid },
  { id: 'profile', label: 'Profile', icon: UserCircle },
  { id: 'logs', label: 'Activity Logs', icon: History },
  { id: 'backups', label: 'Backups', icon: DatabaseBackup },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminApp() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('lima_admin_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [section, setSection] = useState<AdminSectionId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Live Firestore state
  const [projects, setProjects] = useState<FirestoreProject[]>([]);
  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [dailyAnalytics, setDailyAnalytics] = useState<DailyAnalyticsDoc[]>([]);
  const [projectAnalytics, setProjectAnalytics] = useState<ProjectAnalyticsDoc[]>([]);
  const [logs, setLogs] = useState<ActivityLogDoc[]>([]);
  const [backups, setBackups] = useState<BackupRecordDoc[]>([]);
  const [admins, setAdmins] = useState<AdminRecordDoc[]>([]);
  const [desktopConfig, setDesktopConfig] = useState<DesktopConfigDoc | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicProfileDoc | null>(null);
  const [privateProfile, setPrivateProfile] = useState<PrivateProfileDoc | null>(null);
  const [archiveItems, setArchiveItems] = useState<ArchiveItemDoc[]>([]);
  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [syncLogs, setSyncLogs] = useState<GitHubSyncLogDoc[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetDoc[]>([]);

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem('lima_admin_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage error
    }
    return () => {
      root.classList.remove('dark');
    };
  }, [darkMode]);

  // Allow vertical scroll inside /admin and block search engine indexing
  useEffect(() => {
    document.body.classList.remove('overflow-hidden', 'select-none');
    document.body.style.overflow = 'auto';
    document.title = 'LIMA OS — Admin Control Center';

    let robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const createdRobots = !robotsMeta;
    const prevRobots = robotsMeta?.content ?? '';
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = 'noindex, nofollow, noarchive';

    return () => {
      document.body.classList.add('overflow-hidden', 'select-none');
      document.body.style.overflow = '';
      document.title = 'LIMA OS — Interactive Web Desktop Portfolio';
      if (createdRobots && robotsMeta?.parentNode) {
        robotsMeta.parentNode.removeChild(robotsMeta);
      } else if (robotsMeta) {
        robotsMeta.content = prevRobots;
      }
    };
  }, []);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = subscribeToAuth(async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setCheckingRole(true);
        const ok = await verifyIsAdmin(nextUser);
        setIsAdmin(ok);
        setCheckingRole(false);
      } else {
        setIsAdmin(false);
      }
    });
    return unsub;
  }, []);

  const refreshAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const [p, c, da, pa, lg, bk, ad, dc, pub, priv, arc, ntf, ghLogs, media] = await Promise.all([
        listAllProjectsAdmin(),
        listCategories(),
        listDailyAnalyticsAdmin(365),
        listProjectAnalyticsAdmin(),
        listActivityLogs(80),
        listBackupRecords(),
        listAdmins(),
        getDesktopConfig(),
        getPublicProfile(),
        getPrivateProfileAdmin(),
        listAllArchiveItemsAdmin(),
        listAllNotificationsAdmin(),
        listGitHubSyncLogsAdmin(),
        listMediaAssetsAdmin().catch(() => [] as MediaAssetDoc[]),
      ]);
      setProjects(p);
      setCategories(c);
      setDailyAnalytics(da);
      setProjectAnalytics(pa);
      setLogs(lg);
      setBackups(bk);
      setAdmins(ad);
      setDesktopConfig(dc);
      setPublicProfile(pub);
      setPrivateProfile(priv);
      setArchiveItems(arc);
      setNotifications(ntf);
      setSyncLogs(ghLogs);
      setMediaAssets(media);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to load data from Firestore.');
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    void refreshAll();
    const unsubProjects = subscribeAllProjectsAdmin((live) => {
      setProjects(live);
    });
    return () => {
      unsubProjects();
    };
  }, [isAdmin, refreshAll]);

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setLoginError(null);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setSigningIn(false);
    }
  };

  // Setup missing state
  if (!isFirebaseConfigured) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <LimaEmblem className="h-9 w-9" />
            <h1 className="font-display text-xl font-bold">LIMA OS Admin Setup Required</h1>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-4">
            Firebase configuration is missing. Set the <code className="font-mono text-xs">VITE_FIREBASE_*</code> variables in your environment or connect a Firebase project with Google Sign-In and Cloud Firestore enabled.
          </p>
          <pre className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3 font-mono text-xs overflow-x-auto">
{`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_FIRESTORE_DATABASE_ID=...`}
          </pre>
        </div>
      </div>
    );
  }

  // Loading auth gate
  if (!authReady || checkingRole) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <LimaEmblem className="h-10 w-10" />
          <span className="text-sm">Checking administrator session...</span>
        </div>
      </div>
    );
  }

  // Unauthenticated login screen
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <LimaEmblem className="h-9 w-9" />
              <div>
                <h1 className="font-display text-lg font-bold leading-tight">LIMA OS</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">Admin Control Center</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle color theme"
              className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
            Sign in with an explicitly authorized Google administrator account to manage projects, media, desktop defaults, and analytics.
          </p>

          {loginError && (
            <div className="mb-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {loginError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={() => void handleGoogleLogin()}
            className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            {signingIn ? 'Signing in...' : 'Sign in with Google'}
          </button>

          <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
            Access is enforced by Firebase Authentication and Firestore Security Rules.
          </p>
        </div>
      </div>
    );
  }

  // Signed in, but NOT an authorized administrator
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
            <Shield className="h-6 w-6" />
          </div>
          <h1 className="font-display text-lg font-bold mb-2">Unauthorized Account</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
            Signed in as <span className="font-mono text-xs">{user.email}</span>.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            This account is not listed as an authorized LIMA OS administrator.
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="w-full rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900"
            >
              Sign out
            </button>
            <a
              href="/"
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-2"
            >
              Return to public desktop
            </a>
          </div>
        </div>
      </div>
    );
  }

  const activeNav = NAV_ITEMS.find((n) => n.id === section) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <LimaEmblem className="h-6 w-6 shrink-0" />
            <span className="font-display text-sm font-bold tracking-tight truncate">
              LIMA OS Admin
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-2">
          <div className="truncate px-1 text-[11px] text-slate-500 dark:text-slate-400">
            {user.email}
          </div>
          <div className="flex items-center gap-1.5">
            <a
              href="/"
              className="flex-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-center text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Public OS
            </a>
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-md border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden rounded-md border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="truncate font-display text-base font-bold text-slate-900 dark:text-slate-100">
              {activeNav.label}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void refreshAll()}
              disabled={loadingData}
              className="rounded-md border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              {loadingData ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle color theme"
              className="rounded-md border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-x-hidden">
          {dataError && (
            <div className="mb-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-4 py-3 text-xs text-red-700 dark:text-red-300">
              {dataError}
            </div>
          )}

          {section === 'overview' && (
            <OverviewSection
              projects={projects}
              dailyAnalytics={dailyAnalytics}
              projectAnalytics={projectAnalytics}
              mediaAssets={mediaAssets}
              logs={logs}
              onNavigate={setSection}
              onRefresh={refreshAll}
            />
          )}

          {section === 'projects' && (
            <ProjectsSection
              projects={projects}
              categories={categories}
              onRefresh={refreshAll}
            />
          )}

          {section === 'github' && (
            <GitHubSection
              projects={projects}
              syncLogs={syncLogs}
              onRefresh={refreshAll}
            />
          )}

          {section === 'analytics' && (
            <AnalyticsSection
              projects={projects}
              dailyAnalytics={dailyAnalytics}
              projectAnalytics={projectAnalytics}
            />
          )}

          {section === 'media' && <MediaSection />}

          {section === 'archive' && (
            <ArchiveManagerSection items={archiveItems} onRefresh={refreshAll} />
          )}

          {section === 'notifications' && (
            <NotificationsManagerSection
              notifications={notifications}
              projects={projects}
              onRefresh={refreshAll}
            />
          )}

          {section === 'desktop' && (
            <DesktopManagerSection
              config={desktopConfig}
              onSaved={refreshAll}
            />
          )}

          {section === 'applications' && (
            <ApplicationsSection
              config={desktopConfig}
              onSaved={refreshAll}
            />
          )}

          {section === 'profile' && (
            <ProfileSection
              publicProfile={publicProfile}
              privateProfile={privateProfile}
              onSaved={refreshAll}
            />
          )}

          {section === 'logs' && <ActivityLogsSection logs={logs} />}

          {section === 'backups' && (
            <BackupsSection
              projects={projects}
              categories={categories}
              desktopConfig={desktopConfig}
              publicProfile={publicProfile}
              backups={backups}
              onRefresh={refreshAll}
            />
          )}

          {section === 'security' && (
            <SecuritySection
              admins={admins}
              currentUid={user.uid}
              currentEmail={user.email ?? ''}
              onRefresh={refreshAll}
            />
          )}

          {section === 'settings' && (
            <SettingsSection
              darkMode={darkMode}
              onToggleDark={() => setDarkMode((d) => !d)}
              firebaseMeta={firebaseMeta}
              projectCount={projects.length}
              onRefresh={refreshAll}
              onSignOut={() => void signOutAdmin()}
            />
          )}
        </main>
      </div>
    </div>
  );
}
