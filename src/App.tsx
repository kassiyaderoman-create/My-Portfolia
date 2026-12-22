import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import {
  APP_REGISTRY,
  DEFAULT_ICON_POSITIONS,
  DEFAULT_PREFERENCES,
  DESKTOP_ICON_ORDER,
  WALLPAPERS,
} from './data/wallpapers';
import { CURATED_PROJECTS } from './data/projects';
import { TRANSLATIONS } from './i18n/translations';
import { mergePublicAndDraftProjects, projectService } from './services/projectService';
import { normalizeUrlForCompare } from './services/githubService';
import { isFirebaseConfigured, testFirestoreConnection } from './firebase/config';
import {
  PublishedProjectsStatus,
  firestoreProjectToUI,
  getDesktopConfig,
  getPublicProfile,
  isSafeHttpUrl,
  listPublicNotifications,
  listPublishedArchiveItems,
  subscribePublishedProjects,
  trackAnalyticsEvent,
} from './firebase/services';
import { DesktopConfigDoc, PublicProfileDoc } from './firebase/types';
import {
  ArchiveItem,
  ContextMenuState,
  CoreAppId,
  CustomPicture,
  DesktopNotification,
  DesktopPreferences,
  ProjectItem,
  SnapZone,
  WallpaperId,
  WidgetId,
  WidgetPreference,
  WindowId,
  WindowRect,
  WindowState,
} from './types/os';
import {
  loadCustomPictures,
  loadNotepadText,
  loadPreferences,
  loadPublicProjectsCache,
  saveCustomPictures,
  saveNotepadText,
  savePreferences,
  savePublicProjectsCache,
} from './utils/storage';
import {
  playBootChime,
  playClickSound,
  playCloseWindowSound,
  playOpenWindowSound,
  setSoundVolume,
} from './utils/sound';
import { BootScreen } from './components/BootScreen';
import { ContextMenu } from './components/ContextMenu';
import { CRTEffectsOverlay } from './components/CRTEffectsOverlay';
import { DesktopWidgets } from './components/DesktopWidgets';
import { AppIcon } from './components/LimaIcons';
import { Limi2DAssistant } from './components/Limi2DAssistant';
import { NotificationCenter } from './components/NotificationCenter';
import { OfflineBanner, UpdateReadyToast } from './components/PWAControls';
import { StartMenu } from './components/StartMenu';
import { SystemSearchModal } from './components/SystemSearchModal';
import { Taskbar } from './components/Taskbar';
import { WindowFrame } from './components/WindowFrame';
import { AboutApp } from './apps/AboutApp';
import { AboutMeApp } from './apps/AboutMeApp';
import { CalculatorApp } from './apps/CalculatorApp';
import { ControlPanelApp } from './apps/ControlPanelApp';
import { DisplayPropertiesApp } from './apps/DisplayPropertiesApp';
import { MyPicturesApp } from './apps/MyPicturesApp';
import { NotepadApp } from './apps/NotepadApp';
import { ProjectDetailWindow } from './apps/ProjectDetailWindow';
import { ProjectsApp } from './apps/ProjectsApp';
import { RecycleBinApp } from './apps/RecycleBinApp';

const MediaPlayerApp = lazy(() =>
  import('./apps/MediaPlayerApp').then((m) => ({ default: m.MediaPlayerApp })),
);
const MyComputerApp = lazy(() =>
  import('./apps/MyComputerApp').then((m) => ({ default: m.MyComputerApp })),
);
const TerminalApp = lazy(() =>
  import('./apps/TerminalApp').then((m) => ({ default: m.TerminalApp })),
);
const WebExplorerApp = lazy(() =>
  import('./apps/WebExplorerApp').then((m) => ({ default: m.WebExplorerApp })),
);

const DESKTOP_TASKBAR_HEIGHT = 40;
const MOBILE_TASKBAR_HEIGHT = 48;
const GRID_X = 98;
const GRID_Y = 104;

function clampWindowRectToViewport(
  rect: WindowRect,
  minSize: { width: number; height: number },
  vw: number,
  vh: number,
  taskbarHeight: number,
): WindowRect {
  const usableH = Math.max(200, vh - taskbarHeight);
  const effectiveMinW = Math.min(minSize.width, Math.max(240, vw));
  const effectiveMinH = Math.min(minSize.height, usableH);
  const width = Math.max(effectiveMinW, Math.min(rect.width, vw));
  const height = Math.max(effectiveMinH, Math.min(rect.height, usableH));
  const x = Math.max(0, Math.min(rect.x, Math.max(0, vw - Math.min(width, vw))));
  const y = Math.max(0, Math.min(rect.y, Math.max(0, usableH - Math.min(height, usableH))));
  return { x, y, width, height };
}

function computeInitialWindowRect(
  defaultSize: { width: number; height: number },
  minSize: { width: number; height: number },
  openCount: number,
): WindowRect {
  const vw = window.innerWidth;
  const vh = window.innerHeight - DESKTOP_TASKBAR_HEIGHT;
  const width = Math.min(defaultSize.width, Math.max(minSize.width, vw - 48));
  const height = Math.min(defaultSize.height, Math.max(minSize.height, vh - 40));
  const offset = (openCount % 5) * 28;
  const x = Math.max(24, Math.min(Math.round((vw - width) / 2 - 20 + offset), vw - width - 12));
  const y = Math.max(18, Math.min(Math.round((vh - height) / 2 - 16 + offset), vh - height - 12));
  return clampWindowRectToViewport(
    { x, y, width, height },
    minSize,
    vw,
    window.innerHeight,
    DESKTOP_TASKBAR_HEIGHT,
  );
}

export default function App() {
  const [prefs, setPrefs] = useState<DesktopPreferences>(() => loadPreferences());
  const [draftProjects, setDraftProjects] = useState<ProjectItem[]>(() =>
    projectService.loadDraftOverrides(),
  );
  const [recycleBin, setRecycleBin] = useState<ProjectItem[]>(() =>
    projectService.loadRecycleBin(),
  );
  const [deletedPublicIds, setDeletedPublicIds] = useState<string[]>([]);
  const [draftMode, setDraftMode] = useState(false);

  // Live Firestore public data (distinguishes 'live', genuinely 'empty', and 'offline')
  const [remoteProjects, setRemoteProjects] = useState<ProjectItem[] | null>(() => {
    const cached = loadPublicProjectsCache<ProjectItem>();
    return cached ? cached.items : null;
  });
  const [projectsSyncStatus, setProjectsSyncStatus] = useState<PublishedProjectsStatus>('offline');
  const [desktopConfig, setDesktopConfig] = useState<DesktopConfigDoc | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicProfileDoc | null>(null);
  const [publicNotifications, setPublicNotifications] = useState<DesktopNotification[]>([]);
  const [archiveItems, setArchiveItems] = useState<ArchiveItem[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const {
    needRefresh: [swNeedRefresh, setSwNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  const [notepadText, setNotepadText] = useState<string>(() => loadNotepadText());
  const [customPictures, setCustomPictures] = useState<CustomPicture[]>(() => loadCustomPictures());
  const [browserTargetUrl, setBrowserTargetUrl] = useState<string | undefined>(undefined);

  const [bootOverlay, setBootOverlay] = useState<'boot' | 'lock' | null>(() => {
    const initialPrefs = loadPreferences();
    return initialPrefs.showBootOnStartup ? 'boot' : null;
  });
  const [viewport, setViewport] = useState(() =>
    typeof window !== 'undefined'
      ? { width: window.innerWidth, height: window.innerHeight }
      : { width: 1280, height: 720 },
  );
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  const [windows, setWindows] = useState<WindowState[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<WindowId | null>(null);
  const [selectedIcon, setSelectedIcon] = useState<CoreAppId | null>(null);
  const [isStartOpen, setIsStartOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [snapPreview, setSnapPreview] = useState<SnapZone>(null);
  const [marquee, setMarquee] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  const zCounterRef = useRef(20);
  const taskbarHeight = isMobile ? MOBILE_TASKBAR_HEIGHT : DESKTOP_TASKBAR_HEIGHT;
  const t = TRANSLATIONS[prefs.language];

  // Use live Firestore list whenever connected (including genuinely empty DB);
  // only fall back to bundled curated projects when Firestore is unreachable/unconfigured.
  const basePublicProjects =
    projectsSyncStatus === 'live' || projectsSyncStatus === 'empty'
      ? remoteProjects ?? []
      : remoteProjects ?? (isFirebaseConfigured ? [] : CURATED_PROJECTS);

  // Merged visible projects: published Firestore/curated records + optional local drafts
  const projects = useMemo(
    () => mergePublicAndDraftProjects(basePublicProjects, draftProjects, new Set(deletedPublicIds)),
    [basePublicProjects, draftProjects, deletedPublicIds],
  );

  // Connect to Firebase for real-time published projects & privacy-conscious analytics
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    let cancelled = false;
    void testFirestoreConnection();
    void trackAnalyticsEvent('pageView');

    const hasLocalPrefs = (() => {
      try {
        return Boolean(window.localStorage.getItem('lima_os_preferences_v2'));
      } catch {
        return false;
      }
    })();

    const unsubscribeProjects = subscribePublishedProjects((pubProjects, status) => {
      if (cancelled) return;
      if (status === 'live') {
        const mapped = pubProjects.map(firestoreProjectToUI);
        setRemoteProjects(mapped);
        setProjectsSyncStatus('live');
        savePublicProjectsCache(mapped);
      } else if (status === 'empty') {
        setRemoteProjects([]);
        setProjectsSyncStatus('empty');
        savePublicProjectsCache([]);
      } else {
        setProjectsSyncStatus('offline');
      }
    });

    Promise.all([
      getDesktopConfig(),
      getPublicProfile(),
      listPublicNotifications(),
      listPublishedArchiveItems(),
    ]).then(([dConfig, pubProf, pubNotifs, pubArchive]) => {
      if (cancelled) return;
      if (dConfig) {
        setDesktopConfig(dConfig);
        // Apply admin defaults only when visitor has not customized preferences locally
        if (!hasLocalPrefs) {
          setPrefs((prev) => ({
            ...prev,
            theme: dConfig.defaultTheme || prev.theme,
            language: dConfig.defaultLanguage || prev.language,
            wallpaper: dConfig.defaultWallpaper || prev.wallpaper,
            ...(dConfig.defaultWallpaperUrl
              ? { customWallpaperUrl: dConfig.defaultWallpaperUrl }
              : {}),
            showBootOnStartup: dConfig.showBootOnStartup ?? prev.showBootOnStartup,
            soundEnabled: dConfig.soundEnabled ?? prev.soundEnabled,
          }));
        }
      }
      if (pubProf) {
        setPublicProfile(pubProf);
      }
      if (pubNotifs.length > 0) {
        setPublicNotifications(
          pubNotifs.map((n) => ({
            id: n.id,
            title: n.title,
            message: n.message,
            kind: n.kind,
            audience: n.audience,
            projectId: n.projectId || undefined,
            createdAt: n.createdAt?.toDate?.()?.toISOString?.() ?? '',
          })),
        );
      }
      if (pubArchive.length > 0) {
        setArchiveItems(
          pubArchive.map((a) => ({
            id: a.id,
            title: a.title,
            category: a.category,
            description: a.description,
            url: a.url || undefined,
            year: a.year || undefined,
            fileSize: a.fileSize || undefined,
            tags: Array.isArray(a.tags) ? a.tags : [],
            visibility: a.visibility,
            updatedAt: a.updatedAt?.toDate?.()?.toISOString?.(),
          })),
        );
      }
    });

    return () => {
      cancelled = true;
      unsubscribeProjects();
    };
  }, []);

  // Sync theme, color mode, reduced motion, scaling, transparency, and sound volume
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-lima-theme', prefs.theme);
    root.setAttribute('data-lima-reduced-motion', prefs.reducedMotion ? 'true' : 'false');

    const applyColorMode = () => {
      const darkMedia =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = prefs.colorMode === 'dark' || (prefs.colorMode === 'auto' && darkMedia);
      root.setAttribute('data-lima-color-mode', isDark ? 'dark' : 'light');
    };
    applyColorMode();

    const scale = Math.max(0.9, Math.min(1.15, (prefs.uiScale || 100) / 100));
    const opacity = Math.max(0.75, Math.min(1, 1 - (prefs.windowTransparency || 0) / 100));
    const blurPx = prefs.windowTransparency > 0 ? Math.round(prefs.windowTransparency * 0.45) : 0;
    root.style.setProperty('--lima-ui-scale', String(scale));
    root.style.setProperty('--lima-win-opacity', String(opacity));
    root.style.setProperty('--lima-win-blur', `${blurPx}px`);
    setSoundVolume(prefs.soundVolume ?? 70);

    if (prefs.colorMode === 'auto' && typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', applyColorMode);
      return () => mq.removeEventListener('change', applyColorMode);
    }
    return undefined;
  }, [
    prefs.theme,
    prefs.colorMode,
    prefs.reducedMotion,
    prefs.uiScale,
    prefs.windowTransparency,
    prefs.soundVolume,
  ]);

  // Persist visitor preferences & local draft data
  useEffect(() => {
    savePreferences(prefs);
  }, [prefs]);

  useEffect(() => {
    projectService.saveDraftOverrides(draftProjects);
  }, [draftProjects]);

  useEffect(() => {
    projectService.saveRecycleBin(recycleBin);
  }, [recycleBin]);

  useEffect(() => {
    saveNotepadText(notepadText);
  }, [notepadText]);

  useEffect(() => {
    saveCustomPictures(customPictures);
  }, [customPictures]);

  // Responsive breakpoint listener + keep open windows reachable on viewport shrink
  useEffect(() => {
    const onResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mobile = vw < 768;
      const tb = mobile ? MOBILE_TASKBAR_HEIGHT : DESKTOP_TASKBAR_HEIGHT;
      setViewport({ width: vw, height: vh });
      setIsMobile(mobile);
      setWindows((prev) =>
        prev.map((w) => {
          if (w.isMaximized) return w;
          if (w.snapped === 'left' || w.snapped === 'right') {
            const halfW = Math.floor(vw / 2);
            return {
              ...w,
              rect: {
                x: w.snapped === 'left' ? 0 : halfW,
                y: 0,
                width: Math.max(Math.min(w.minWidth, halfW), halfW),
                height: Math.max(200, vh - tb),
              },
            };
          }
          return {
            ...w,
            rect: clampWindowRectToViewport(
              w.rect,
              { width: w.minWidth, height: w.minHeight },
              vw,
              vh,
              tb,
            ),
          };
        }),
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Dismiss Start menu / Notifications on outside click / Escape
  useEffect(() => {
    if (!isStartOpen && !isNotifOpen) return;
    const handlePointer = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (isStartOpen && !target.closest('[data-start-menu="true"], [data-start-btn="true"]')) {
        setIsStartOpen(false);
      }
      if (isNotifOpen && !target.closest('[data-notif-popover="true"], [data-notif-btn="true"]')) {
        setIsNotifOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsStartOpen(false);
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointer);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isStartOpen, isNotifOpen]);

  // Update core window titles dynamically when switching language
  useEffect(() => {
    setWindows((prev) =>
      prev.map((w) => {
        if (w.appId === 'projectDetail') return w;
        const label = TRANSLATIONS[prefs.language].apps[w.appId];
        return w.title === label ? w : { ...w, title: label };
      }),
    );
  }, [prefs.language]);

  const recordRecentApp = useCallback((appId: CoreAppId) => {
    setPrefs((prev) => ({
      ...prev,
      recentApps: [appId, ...prev.recentApps.filter((id) => id !== appId)].slice(0, 6),
    }));
  }, []);

  const focusWindow = useCallback((id: WindowId) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, zIndex: nextZ, isMinimized: false } : w)),
    );
    setActiveWindowId(id);
    setSelectedIcon(null);
  }, []);

  const launchApp = useCallback(
    (appId: CoreAppId) => {
      setIsStartOpen(false);
      setContextMenu(null);
      recordRecentApp(appId);
      void trackAnalyticsEvent('appOpen');
      setWindows((prev) => {
        const existing = prev.find((w) => w.id === appId);
        zCounterRef.current += 1;
        const nextZ = zCounterRef.current;
        if (existing) {
          return prev.map((w) =>
            w.id === appId ? { ...w, zIndex: nextZ, isMinimized: false } : w,
          );
        }
        const def = APP_REGISTRY[appId];
        playOpenWindowSound(prefs.soundEnabled);
        return [
          ...prev,
          {
            id: appId,
            appId,
            title: TRANSLATIONS[prefs.language].apps[appId],
            zIndex: nextZ,
            isMinimized: false,
            isMaximized: false,
            rect: computeInitialWindowRect(def.defaultSize, def.minSize, prev.length),
            minWidth: def.minSize.width,
            minHeight: def.minSize.height,
          },
        ];
      });
      setActiveWindowId(appId);
    },
    [prefs.soundEnabled, prefs.language, recordRecentApp],
  );

  const openProjectWindow = useCallback(
    (projectId: string) => {
      const proj = projects.find((p) => p.id === projectId);
      if (!proj) return;
      const winId: WindowId = `project:${projectId}`;
      setIsStartOpen(false);
      setContextMenu(null);
      void trackAnalyticsEvent('projectView', projectId);
      setWindows((prev) => {
        const existing = prev.find((w) => w.id === winId);
        zCounterRef.current += 1;
        const nextZ = zCounterRef.current;
        if (existing) {
          return prev.map((w) =>
            w.id === winId ? { ...w, title: proj.title, zIndex: nextZ, isMinimized: false } : w,
          );
        }
        playOpenWindowSound(prefs.soundEnabled);
        return [
          ...prev,
          {
            id: winId,
            appId: 'projectDetail',
            projectId,
            title: proj.title,
            zIndex: nextZ,
            isMinimized: false,
            isMaximized: false,
            rect: computeInitialWindowRect({ width: 640, height: 500 }, { width: 380, height: 320 }, prev.length),
            minWidth: 380,
            minHeight: 320,
          },
        ];
      });
      setActiveWindowId(winId);
    },
    [projects, prefs.soundEnabled],
  );

  const openUrlInBrowser = useCallback(
    (url: string) => {
      setBrowserTargetUrl(url);
      launchApp('browser');
    },
    [launchApp],
  );

  // Support shareable individual project URL (?project=<id>)
  const deepLinkHandledRef = useRef(false);
  useEffect(() => {
    if (deepLinkHandledRef.current || typeof window === 'undefined') return;
    const targetId = new URLSearchParams(window.location.search).get('project');
    if (!targetId) {
      deepLinkHandledRef.current = true;
      return;
    }
    const found = projects.find((p) => p.id === targetId);
    if (found) {
      deepLinkHandledRef.current = true;
      openProjectWindow(found.id);
    }
  }, [projects, openProjectWindow]);

  // Sync dynamic document title, canonical URL, and og:url for shareable project windows
  useEffect(() => {
    if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return;
    const activeWin = windows.find((w) => w.id === activeWindowId && !w.isMinimized);
    const activeProject =
      activeWin?.appId === 'projectDetail' && activeWin.projectId
        ? projects.find((p) => p.id === activeWin.projectId)
        : null;

    const nextTitle = activeProject ? `${activeProject.title} — LIMA OS` : 'LIMA OS — Interactive Web Desktop Portfolio';
    document.title = nextTitle;

    const canonicalHref = activeProject
      ? `${window.location.origin}/?project=${encodeURIComponent(activeProject.id)}`
      : `${window.location.origin}/`;

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalHref;

    const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (ogUrl) ogUrl.content = canonicalHref;
  }, [activeWindowId, windows, projects]);

  // Global keyboard shortcuts: Ctrl+K / Cmd+K (System Search), Alt+Tab, Enter on selected icon
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsStartOpen(false);
        setIsNotifOpen(false);
        setIsSearchOpen((open) => !open);
        return;
      }
      if (e.altKey && e.key === 'Tab' && windows.length > 0) {
        e.preventDefault();
        const idx = windows.findIndex((w) => w.id === activeWindowId);
        const next = windows[(idx + 1) % windows.length];
        focusWindow(next.id);
      } else if (
        e.key === 'Enter' &&
        selectedIcon &&
        !activeWindowId &&
        !isStartOpen &&
        !isSearchOpen &&
        !bootOverlay
      ) {
        launchApp(selectedIcon);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [windows, activeWindowId, focusWindow, selectedIcon, isStartOpen, isSearchOpen, bootOverlay, launchApp]);

  const minimizeWindow = useCallback((id: WindowId) => {
    setWindows((prev) => {
      const updated = prev.map((w) => (w.id === id ? { ...w, isMinimized: true } : w));
      const remainingVisible = [...updated]
        .filter((w) => !w.isMinimized)
        .sort((a, b) => b.zIndex - a.zIndex);
      setActiveWindowId(remainingVisible[0]?.id ?? null);
      return updated;
    });
  }, []);

  const toggleMaximizeWindow = useCallback(
    (id: WindowId) => {
      setWindows((prev) =>
        prev.map((w) => {
          if (w.id !== id) return w;
          if (w.isMaximized) {
            return {
              ...w,
              isMaximized: false,
              snapped: null,
              rect: w.restoreRect ?? w.rect,
              restoreRect: undefined,
            };
          }
          return {
            ...w,
            isMaximized: true,
            snapped: null,
            restoreRect: { ...w.rect },
          };
        }),
      );
      focusWindow(id);
    },
    [focusWindow],
  );

  const commitSnapWindow = useCallback(
    (id: WindowId, zone: SnapZone) => {
      if (!zone) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight - taskbarHeight;
      setWindows((prev) =>
        prev.map((w) => {
          if (w.id !== id) return w;
          if (zone === 'top') {
            return { ...w, isMaximized: true, snapped: null, restoreRect: w.restoreRect ?? { ...w.rect } };
          }
          const halfW = Math.floor(vw / 2);
          return {
            ...w,
            isMaximized: false,
            snapped: zone,
            restoreRect: w.restoreRect ?? { ...w.rect },
            rect: {
              x: zone === 'left' ? 0 : halfW,
              y: 0,
              width: Math.max(w.minWidth, halfW),
              height: Math.max(w.minHeight, vh),
            },
          };
        }),
      );
      focusWindow(id);
    },
    [taskbarHeight, focusWindow],
  );

  const closeWindow = useCallback(
    (id: WindowId) => {
      playCloseWindowSound(prefs.soundEnabled);
      setWindows((prev) => {
        const next = prev.filter((w) => w.id !== id);
        const top = [...next].filter((w) => !w.isMinimized).sort((a, b) => b.zIndex - a.zIndex);
        setActiveWindowId(top[0]?.id ?? null);
        return next;
      });
    },
    [prefs.soundEnabled],
  );

  const updateWindowRect = useCallback((id: WindowId, rect: WindowRect) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, rect, snapped: null } : w)));
  }, []);

  const handleTaskButtonClick = (id: WindowId) => {
    const win = windows.find((w) => w.id === id);
    if (!win) return;
    if (win.isMinimized) focusWindow(id);
    else if (activeWindowId === id) minimizeWindow(id);
    else focusWindow(id);
  };

  const handleShowDesktop = () => {
    setIsStartOpen(false);
    const anyVisible = windows.some((w) => !w.isMinimized);
    if (anyVisible) {
      setActiveWindowId(null);
      setWindows((prev) => prev.map((w) => ({ ...w, isMinimized: true })));
    } else if (windows.length > 0) {
      const top = [...windows].sort((a, b) => b.zIndex - a.zIndex)[0];
      setActiveWindowId(top?.id ?? null);
      setWindows((prev) => prev.map((w) => ({ ...w, isMinimized: false })));
    }
  };

  const cascadeWindows = () => {
    setWindows((prev) =>
      prev.map((w, idx) => ({
        ...w,
        isMinimized: false,
        isMaximized: false,
        snapped: null,
        rect: { ...w.rect, x: 28 + idx * 32, y: 22 + idx * 30 },
        zIndex: 20 + idx,
      })),
    );
  };

  const tileWindows = () => {
    setWindows((prev) => {
      if (prev.length === 0) return prev;
      const vw = window.innerWidth;
      const vh = window.innerHeight - taskbarHeight;
      const cols = Math.ceil(Math.sqrt(prev.length));
      const rows = Math.ceil(prev.length / cols);
      const cellW = Math.floor(vw / cols);
      const cellH = Math.floor(vh / rows);
      return prev.map((w, i) => ({
        ...w,
        isMinimized: false,
        isMaximized: false,
        snapped: null,
        rect: {
          x: (i % cols) * cellW,
          y: Math.floor(i / cols) * cellH,
          width: Math.max(w.minWidth, cellW),
          height: Math.max(w.minHeight, cellH),
        },
      }));
    });
  };

  const updatePrefs = (patch: Partial<DesktopPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  };

  const resetIconPositions = () => {
    updatePrefs({ iconPositions: { ...DEFAULT_ICON_POSITIONS } });
  };

  const arrangeIconsByName = () => {
    const visibleList =
      desktopConfig?.visibleApps && desktopConfig.visibleApps.length > 0
        ? [...desktopConfig.visibleApps]
        : [...DESKTOP_ICON_ORDER];
    visibleList.sort((a, b) => {
      const defA = APP_REGISTRY[a];
      const defB = APP_REGISTRY[b];
      const labelA =
        desktopConfig?.shortcutNames?.[a]?.trim() ||
        (defA ? t.apps[defA.shortTitleKey as keyof typeof t.apps] : a);
      const labelB =
        desktopConfig?.shortcutNames?.[b]?.trim() ||
        (defB ? t.apps[defB.shortTitleKey as keyof typeof t.apps] : b);
      return labelA.localeCompare(labelB);
    });
    const maxRows = Math.max(1, Math.floor((window.innerHeight - taskbarHeight - 24) / GRID_Y));
    const nextPositions = { ...DEFAULT_ICON_POSITIONS };
    visibleList.forEach((appId, idx) => {
      const col = Math.floor(idx / maxRows);
      const row = idx % maxRows;
      nextPositions[appId] = { x: 18 + col * (GRID_X + 2), y: 18 + row * GRID_Y };
    });
    updatePrefs({ iconPositions: nextPositions });
  };

  const resetAllPreferences = () => {
    setPrefs({
      ...DEFAULT_PREFERENCES,
      iconPositions: { ...DEFAULT_ICON_POSITIONS },
    });
  };

  const handleSetWallpaper = (wallpaper: WallpaperId, customUrl?: string) => {
    updatePrefs({
      wallpaper,
      ...(customUrl ? { customWallpaperUrl: customUrl } : {}),
    });
  };

  // Dragging desktop icons
  const handleIconPointerDown = (appId: CoreAppId) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isMobile || e.button !== 0) return;
    e.stopPropagation();
    setSelectedIcon(appId);
    setIsStartOpen(false);
    setContextMenu(null);

    const startX = e.clientX;
    const startY = e.clientY;
    const origin = prefs.iconPositions[appId] ?? DEFAULT_ICON_POSITIONS[appId];
    let moved = false;

    const handleMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;

      const maxX = Math.max(12, window.innerWidth - 96);
      const maxY = Math.max(12, window.innerHeight - taskbarHeight - 96);
      let nx = Math.min(Math.max(origin.x + dx, 8), maxX);
      let ny = Math.min(Math.max(origin.y + dy, 8), maxY);

      if (prefs.snapToGrid) {
        nx = Math.round((nx - 18) / GRID_X) * GRID_X + 18;
        ny = Math.round((ny - 18) / GRID_Y) * GRID_Y + 18;
        nx = Math.min(Math.max(nx, 8), maxX);
        ny = Math.min(Math.max(ny, 8), maxY);
      }

      setPrefs((prev) => ({
        ...prev,
        iconPositions: {
          ...prev.iconPositions,
          [appId]: { x: Math.round(nx), y: Math.round(ny) },
        },
      }));
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  // Marquee drag
  const handleDesktopPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.button !== 0) return;
    setSelectedIcon(null);
    setActiveWindowId(null);
    setIsStartOpen(false);
    setContextMenu(null);
    if (isMobile) return;

    const x1 = e.clientX;
    const y1 = e.clientY;
    const handleMove = (ev: PointerEvent) => {
      setMarquee({ x1, y1, x2: ev.clientX, y2: ev.clientY });
    };
    const handleUp = () => {
      setMarquee(null);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const handleDesktopContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    e.preventDefault();
    setIsStartOpen(false);
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        { id: 'open-projects', label: t.apps.projects, onSelect: () => launchApp('projects') },
        { id: 'open-browser', label: t.apps.browser, onSelect: () => launchApp('browser') },
        { id: 'open-terminal', label: t.apps.terminal, onSelect: () => launchApp('terminal') },
        { id: 'arrange', label: t.shell.arrangeIcons, dividerBefore: true, onSelect: resetIconPositions },
        {
          id: 'arrange-name',
          label: prefs.language === 'uz' ? 'Nom bo‘yicha saralash' : 'Arrange Icons by Name',
          onSelect: arrangeIconsByName,
        },
        {
          id: 'snap',
          label: t.shell.snapToGrid,
          checked: prefs.snapToGrid,
          onSelect: () => updatePrefs({ snapToGrid: !prefs.snapToGrid }),
        },
        {
          id: 'toggle-crt',
          label: prefs.language === 'uz' ? 'CRT effekti' : 'CRT Scanlines',
          checked: prefs.crtEffectsEnabled,
          onSelect: () => updatePrefs({ crtEffectsEnabled: !prefs.crtEffectsEnabled }),
        },
        {
          id: 'toggle-assistant',
          label: prefs.language === 'uz' ? 'Limi yordamchisi' : 'Show Limi Assistant',
          checked: prefs.assistantVisible,
          onSelect: () => updatePrefs({ assistantVisible: !prefs.assistantVisible }),
        },
        {
          id: 'cycle-wp',
          label: t.shell.nextWallpaper,
          dividerBefore: true,
          onSelect: () => {
            const idx = WALLPAPERS.findIndex((w) => w.id === prefs.wallpaper);
            updatePrefs({ wallpaper: WALLPAPERS[(idx + 1) % WALLPAPERS.length].id });
          },
        },
        { id: 'display', label: t.shell.displayProperties, onSelect: () => launchApp('settings') },
        { id: 'cp', label: t.apps.controlpanel, onSelect: () => launchApp('controlpanel') },
      ],
    });
  };

  const handleIconContextMenu = (appId: CoreAppId) => (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedIcon(appId);
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        { id: 'open', label: t.shell.open, onSelect: () => launchApp(appId) },
        {
          id: 'reset-pos',
          label: t.shell.resetIconPosition,
          dividerBefore: true,
          onSelect: () =>
            updatePrefs({
              iconPositions: {
                ...prefs.iconPositions,
                [appId]: DEFAULT_ICON_POSITIONS[appId],
              },
            }),
        },
      ],
    });
  };

  const handleTaskbarContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        { id: 'show-desktop', label: t.shell.showDesktop, onSelect: handleShowDesktop },
        { id: 'cascade', label: t.shell.cascadeWindows, disabled: windows.length === 0, onSelect: cascadeWindows },
        { id: 'tile', label: t.shell.tileWindows, disabled: windows.length === 0, onSelect: tileWindows },
        { id: 'settings', label: t.shell.displayProperties, dividerBefore: true, onSelect: () => launchApp('settings') },
      ],
    });
  };

  // Draft Project CRUD (local browser-only until Phase 3 Firebase integration)
  const handleAddDraftProject = (project: ProjectItem) => {
    setDraftProjects((prev) => [project, ...prev]);
  };

  const handleUpdateDraftProject = (project: ProjectItem) => {
    setDraftProjects((prev) => {
      const exists = prev.some((p) => p.id === project.id);
      return exists ? prev.map((p) => (p.id === project.id ? project : p)) : [project, ...prev];
    });
  };

  const handleDeleteProject = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;
    setRecycleBin((bin) => [{ ...target, deletedAt: new Date().toISOString() }, ...bin]);
    setDraftProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (basePublicProjects.some((p) => p.id === projectId)) {
      setDeletedPublicIds((prev) => (prev.includes(projectId) ? prev : [...prev, projectId]));
    }
    closeWindow(`project:${projectId}`);
  };

  const handleImportProjects = (incoming: ProjectItem[]): number => {
    let added = 0;
    setDraftProjects((prev) => {
      const currentMerged = mergePublicAndDraftProjects(
        basePublicProjects,
        prev,
        new Set(deletedPublicIds),
      );
      const nextDrafts = [...prev];
      for (const item of incoming) {
        const repoNorm = normalizeUrlForCompare(item.repoUrl);
        const dup = currentMerged.some((existing) => {
          if (existing.id === item.id) return true;
          if (item.githubRepoId && existing.githubRepoId === item.githubRepoId) return true;
          if (repoNorm && normalizeUrlForCompare(existing.repoUrl) === repoNorm) return true;
          if (existing.title.trim().toLowerCase() === item.title.trim().toLowerCase()) return true;
          return false;
        });
        if (!dup) {
          nextDrafts.unshift(item);
          currentMerged.push(item);
          added += 1;
        }
      }
      return nextDrafts;
    });
    return added;
  };

  const handleRestoreFromBin = (id: string) => {
    const target = recycleBin.find((p) => p.id === id);
    if (!target) return;
    const { deletedAt: _d, ...restored } = target;
    if (basePublicProjects.some((p) => p.id === id)) {
      setDeletedPublicIds((prev) => prev.filter((x) => x !== id));
    } else {
      setDraftProjects((prev) => [restored, ...prev]);
    }
    setRecycleBin((prev) => prev.filter((p) => p.id !== id));
  };

  const handleRestoreAllFromBin = () => {
    recycleBin.forEach((target) => {
      const { deletedAt: _d, ...restored } = target;
      if (basePublicProjects.some((p) => p.id === target.id)) {
        setDeletedPublicIds((prev) => prev.filter((x) => x !== target.id));
      } else {
        setDraftProjects((prev) => (prev.some((x) => x.id === target.id) ? prev : [restored, ...prev]));
      }
    });
    setRecycleBin([]);
  };

  const activeWallpaper = WALLPAPERS.find((w) => w.id === prefs.wallpaper) ?? WALLPAPERS[0];
  const wallpaperStyle: React.CSSProperties =
    prefs.wallpaper === 'solid'
      ? { background: prefs.solidColor }
      : prefs.wallpaper === 'custom' && prefs.customWallpaperUrl
        ? {
            backgroundImage: `url(${prefs.customWallpaperUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
          }
        : activeWallpaper.imageUrl
          ? {
              backgroundImage: `url(${activeWallpaper.imageUrl}), ${activeWallpaper.cssBackground}`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }
          : { background: activeWallpaper.cssBackground };

  const iconDims =
    prefs.iconSize === 'compact'
      ? { box: 'w-[76px]', img: 'w-8 h-8' }
      : prefs.iconSize === 'large'
        ? { box: 'w-[96px]', img: 'w-12 h-12' }
        : { box: 'w-[86px]', img: 'w-10 h-10' };

  const pictureCount = WALLPAPERS.filter((w) => w.imageUrl).length + customPictures.length;

  const updateWidget = (id: WidgetId, patch: Partial<WidgetPreference>) => {
    setPrefs((prev) => ({
      ...prev,
      widgets: {
        ...prev.widgets,
        [id]: {
          enabled: false,
          x: 24,
          y: 24,
          ...(prev.widgets[id] ?? {}),
          ...patch,
        },
      },
    }));
  };

  const unreadNotificationCount = useMemo(() => {
    const readSet = new Set(prefs.readNotificationIds);
    return publicNotifications.filter((n) => n.audience === 'public' && !readSet.has(n.id)).length;
  }, [publicNotifications, prefs.readNotificationIds]);

  const markNotificationRead = (id: string) => {
    setPrefs((prev) => ({
      ...prev,
      readNotificationIds: prev.readNotificationIds.includes(id)
        ? prev.readNotificationIds
        : [...prev.readNotificationIds, id],
    }));
  };

  const markAllNotificationsRead = () => {
    setPrefs((prev) => ({
      ...prev,
      readNotificationIds: Array.from(
        new Set([...prev.readNotificationIds, ...publicNotifications.map((n) => n.id)]),
      ),
    }));
  };

  const appLoadingFallback = (
    <div className="flex h-full items-center justify-center p-6 text-xs text-[var(--lima-text-muted)]">
      Loading application...
    </div>
  );

  const renderWindowContent = (win: WindowState) => {
    if (win.appId === 'projectDetail' && win.projectId) {
      const project = projects.find((p) => p.id === win.projectId);
      if (!project) {
        return (
          <div className="p-6 text-center text-xs text-[var(--lima-text-muted)]">
            Project record is no longer available.
          </div>
        );
      }
      return (
        <ProjectDetailWindow
          project={project}
          allProjects={projects}
          draftMode={draftMode}
          t={t}
          onOpenInBrowser={openUrlInBrowser}
          onOpenRelatedProject={openProjectWindow}
          onToggleFavorite={(p) => handleUpdateDraftProject({ ...p, favorite: !p.favorite })}
          onRequestDelete={draftMode ? handleDeleteProject : undefined}
          onTrackEvent={(kind, pid) => void trackAnalyticsEvent(kind, pid)}
        />
      );
    }

    switch (win.appId) {
      case 'projects':
        return (
          <ProjectsApp
            projects={projects}
            draftMode={draftMode}
            t={t}
            onOpenProjectWindow={openProjectWindow}
            onOpenControlPanel={() => launchApp('controlpanel')}
            onAddProject={handleAddDraftProject}
            onUpdateProject={handleUpdateDraftProject}
            onDeleteProject={handleDeleteProject}
            onImportProjects={handleImportProjects}
          />
        );
      case 'computer':
        return (
          <Suspense fallback={appLoadingFallback}>
            <MyComputerApp
              projectCount={projects.length}
              pictureCount={pictureCount}
              archiveItems={archiveItems}
              t={t}
              onLaunchApp={launchApp}
            />
          </Suspense>
        );
      case 'browser':
        return (
          <Suspense fallback={appLoadingFallback}>
            <WebExplorerApp initialUrl={browserTargetUrl} projects={projects} />
          </Suspense>
        );
      case 'pictures':
        return (
          <MyPicturesApp
            customPictures={customPictures}
            onAddPicture={(pic) => setCustomPictures((prev) => [...prev, pic])}
            onRemovePicture={(id) =>
              setCustomPictures((prev) => prev.filter((item) => item.id !== id))
            }
            onSetWallpaper={handleSetWallpaper}
          />
        );
      case 'media':
        return (
          <Suspense fallback={appLoadingFallback}>
            <MediaPlayerApp />
          </Suspense>
        );
      case 'terminal':
        return (
          <Suspense fallback={appLoadingFallback}>
            <TerminalApp
              projects={projects}
              theme={prefs.theme}
              language={prefs.language}
              onLaunchApp={launchApp}
              onOpenProjectWindow={openProjectWindow}
              onChangeTheme={(theme) => updatePrefs({ theme })}
              onChangeLanguage={(language) => updatePrefs({ language })}
            />
          </Suspense>
        );
      case 'controlpanel':
        return (
          <ControlPanelApp
            prefs={prefs}
            draftMode={draftMode}
            draftCount={draftProjects.length}
            t={t}
            onUpdatePrefs={updatePrefs}
            onToggleDraftMode={setDraftMode}
            onClearDrafts={() => {
              setDraftProjects([]);
              setDeletedPublicIds([]);
              projectService.clearDraftOverrides();
            }}
            onLaunchApp={launchApp}
            onReplayBoot={() => setBootOverlay('boot')}
          />
        );
      case 'aboutMe':
        return (
          <AboutMeApp
            publishedProfile={publicProfile}
            onOpenProjects={() => launchApp('projects')}
          />
        );
      case 'settings':
        return (
          <DisplayPropertiesApp
            prefs={prefs}
            onUpdatePrefs={updatePrefs}
            onResetIcons={resetIconPositions}
            onResetAll={resetAllPreferences}
            onReplayBoot={() => setBootOverlay('boot')}
          />
        );
      case 'notepad':
        return <NotepadApp text={notepadText} onChangeText={setNotepadText} />;
      case 'calculator':
        return <CalculatorApp isActive={activeWindowId === 'calculator'} />;
      case 'about':
        return (
          <AboutApp
            projectCount={projects.length}
            recycleCount={recycleBin.length}
            themeLabel={prefs.theme.charAt(0).toUpperCase() + prefs.theme.slice(1)}
            wallpaperLabel={
              prefs.wallpaper === 'custom' ? 'Custom Wallpaper' : activeWallpaper.label
            }
          />
        );
      case 'recycle':
        return (
          <RecycleBinApp
            items={recycleBin}
            onRestore={handleRestoreFromBin}
            onRestoreAll={handleRestoreAllFromBin}
            onEmpty={() => setRecycleBin([])}
            onDeletePermanent={(id) =>
              setRecycleBin((prev) => prev.filter((item) => item.id !== id))
            }
          />
        );
      default:
        return null;
    }
  };

  const marqueeStyle = marquee
    ? {
        left: `${Math.min(marquee.x1, marquee.x2)}px`,
        top: `${Math.min(marquee.y1, marquee.y2)}px`,
        width: `${Math.abs(marquee.x2 - marquee.x1)}px`,
        height: `${Math.abs(marquee.y2 - marquee.y1)}px`,
      }
    : null;

  return (
    <div
      data-lima-desktop-root="true"
      className="relative h-screen w-screen overflow-hidden select-none"
    >

      {/* Desktop */}
      <main
        style={{
          ...wallpaperStyle,
          bottom: `${taskbarHeight}px`,
        }}
        onPointerDown={handleDesktopPointerDown}
        onContextMenu={handleDesktopContextMenu}
        className="fixed inset-x-0 top-0 overflow-hidden"
        aria-label="LIMA OS Desktop"
      >
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-black/25 via-transparent to-black/15"
          aria-hidden="true"
        />

        {/* Desktop Icons */}
        {isMobile ? (
          <div className="relative z-10 grid grid-cols-3 gap-x-2 gap-y-4 overflow-y-auto h-full p-4 content-start">
            {(desktopConfig?.visibleApps && desktopConfig.visibleApps.length > 0
              ? desktopConfig.visibleApps
              : DESKTOP_ICON_ORDER
            ).map((appId) => {
              const def = APP_REGISTRY[appId];
              if (!def) return null;
              const label =
                desktopConfig?.shortcutNames?.[appId]?.trim() ||
                t.apps[def.shortTitleKey as keyof typeof t.apps];
              return (
                <button
                  key={appId}
                  type="button"
                  onClick={() => {
                    playClickSound(prefs.soundEnabled);
                    launchApp(appId);
                  }}
                  className="flex min-h-[82px] flex-col items-center justify-center gap-1.5 rounded-[6px] p-2 text-center active:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                >
                  <AppIcon
                    appId={appId}
                    className="h-11 w-11 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
                    hasRecycleItems={recycleBin.length > 0}
                  />
                  <span className="lima-icon-label text-[12px] font-medium leading-tight text-white">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          (desktopConfig?.visibleApps && desktopConfig.visibleApps.length > 0
            ? desktopConfig.visibleApps
            : DESKTOP_ICON_ORDER
          ).map((appId) => {
            const def = APP_REGISTRY[appId];
            if (!def) return null;
            const rawPos = prefs.iconPositions[appId] ?? DEFAULT_ICON_POSITIONS[appId];
            const maxIconX = Math.max(8, viewport.width - 96);
            const maxIconY = Math.max(8, viewport.height - taskbarHeight - 96);
            const pos = {
              x: Math.min(Math.max(rawPos.x, 8), maxIconX),
              y: Math.min(Math.max(rawPos.y, 8), maxIconY),
            };
            const isSelected = selectedIcon === appId;
            const label =
              desktopConfig?.shortcutNames?.[appId]?.trim() ||
              t.apps[def.shortTitleKey as keyof typeof t.apps];
            return (
              <button
                key={appId}
                type="button"
                onPointerDown={handleIconPointerDown(appId)}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedIcon(appId);
                  playClickSound(prefs.soundEnabled);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  launchApp(appId);
                }}
                onContextMenu={handleIconContextMenu(appId)}
                style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
                className={`absolute z-10 flex ${iconDims.box} flex-col items-center gap-1.5 rounded-[4px] border p-2 text-center transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-white ${
                  isSelected
                    ? 'border-white/55 bg-[#2a6ad9]/45'
                    : 'border-transparent hover:bg-white/12'
                }`}
              >
                <AppIcon
                  appId={appId}
                  className={`${iconDims.img} shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]`}
                  hasRecycleItems={recycleBin.length > 0}
                />
                <span className="lima-icon-label text-[12px] font-medium leading-tight text-white">
                  {label}
                </span>
              </button>
            );
          })
        )}

        {/* Snap Preview Overlay */}
        {snapPreview && !isMobile && (
          <div
            style={{
              left: snapPreview === 'right' ? '50%' : 6,
              top: 6,
              width: snapPreview === 'top' ? 'calc(100% - 12px)' : 'calc(50% - 12px)',
              height: `calc(100% - ${taskbarHeight + 12}px)`,
            }}
            className="pointer-events-none fixed z-[8000] rounded-[6px] border-2 border-white/80 bg-[#2b7cf5]/25"
            aria-hidden="true"
          />
        )}

        {marqueeStyle && (
          <div
            style={marqueeStyle}
            className="pointer-events-none fixed z-20 border border-[#6cb4ff] bg-[#3380e5]/25"
            aria-hidden="true"
          />
        )}
      </main>

      {/* Open Windows */}
      {windows.map((win) => (
        <WindowFrame
          key={win.id}
          win={win}
          isActive={activeWindowId === win.id && !win.isMinimized}
          isMobile={isMobile}
          hasRecycleItems={recycleBin.length > 0}
          taskbarHeight={taskbarHeight}
          onFocus={() => focusWindow(win.id)}
          onMinimize={() => minimizeWindow(win.id)}
          onToggleMaximize={() => toggleMaximizeWindow(win.id)}
          onClose={() => closeWindow(win.id)}
          onUpdateRect={(rect) => updateWindowRect(win.id, rect)}
          onSnapPreview={setSnapPreview}
          onCommitSnap={(zone) => commitSnapWindow(win.id, zone)}
        >
          {renderWindowContent(win)}
        </WindowFrame>
      ))}

      {/* Optional Desktop Widgets (disabled by default) */}
      <DesktopWidgets
        widgets={prefs.widgets}
        projects={projects}
        quickNote={notepadText}
        use24HourClock={prefs.use24HourClock}
        onChangeQuickNote={setNotepadText}
        onUpdateWidget={updateWidget}
        onOpenProject={openProjectWindow}
        onOpenMediaApp={() => launchApp('media')}
      />

      {/* Unified Public System Search (Ctrl+K) */}
      <SystemSearchModal
        isOpen={isSearchOpen}
        projects={projects}
        archiveItems={archiveItems}
        customPictures={customPictures}
        t={t}
        onClose={() => setIsSearchOpen(false)}
        onLaunchApp={launchApp}
        onOpenProject={openProjectWindow}
        onOpenArchiveUrl={(url) => {
          if (url && isSafeHttpUrl(url)) {
            openUrlInBrowser(url);
          } else {
            launchApp('computer');
          }
        }}
      />

      {/* Notification Center Popover */}
      <NotificationCenter
        isOpen={isNotifOpen}
        bottomOffset={taskbarHeight + 6}
        notifications={publicNotifications}
        readIds={prefs.readNotificationIds}
        onMarkRead={markNotificationRead}
        onMarkAllRead={markAllNotificationsRead}
        onOpenProject={openProjectWindow}
        onClose={() => setIsNotifOpen(false)}
      />

      {/* Offline & PWA Update Indicators */}
      <OfflineBanner bottomOffset={taskbarHeight} />
      <UpdateReadyToast
        visible={swNeedRefresh}
        bottomOffset={taskbarHeight}
        onReload={() => void updateServiceWorker(true)}
        onDismiss={() => setSwNeedRefresh(false)}
      />

      {/* Start Menu */}
      <StartMenu
        isOpen={isStartOpen}
        isMobile={isMobile}
        taskbarHeight={taskbarHeight}
        hasRecycleItems={recycleBin.length > 0}
        projects={projects}
        recentApps={prefs.recentApps}
        t={t}
        pinnedStartApps={desktopConfig?.pinnedStartApps}
        shortcutNames={desktopConfig?.shortcutNames}
        onLaunchApp={launchApp}
        onOpenProjectWindow={openProjectWindow}
        onClearRecent={() => updatePrefs({ recentApps: [] })}
        onReplayBoot={() => setBootOverlay('boot')}
        onLockDesktop={() => setBootOverlay('lock')}
        onClose={() => setIsStartOpen(false)}
      />

      {/* Taskbar */}
      <Taskbar
        windows={windows}
        activeWindowId={activeWindowId}
        isStartOpen={isStartOpen}
        isMobile={isMobile}
        height={taskbarHeight}
        language={prefs.language}
        soundEnabled={prefs.soundEnabled}
        use24HourClock={prefs.use24HourClock}
        hasRecycleItems={recycleBin.length > 0}
        unreadNotifications={unreadNotificationCount}
        t={t}
        onToggleStart={() => {
          setContextMenu(null);
          setIsNotifOpen(false);
          setIsStartOpen((prev) => !prev);
        }}
        onTaskButtonClick={handleTaskButtonClick}
        onShowDesktop={handleShowDesktop}
        onToggleSound={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
        onToggleLanguage={() =>
          updatePrefs({ language: prefs.language === 'en' ? 'uz' : 'en' })
        }
        onOpenSettings={() => launchApp('settings')}
        onOpenSearch={() => {
          setIsStartOpen(false);
          setIsNotifOpen(false);
          setIsSearchOpen(true);
        }}
        onToggleNotifications={() => {
          setIsStartOpen(false);
          setContextMenu(null);
          setIsNotifOpen((prev) => !prev);
        }}
        onTaskbarContextMenu={handleTaskbarContextMenu}
      />

      <ContextMenu menu={contextMenu} onClose={() => setContextMenu(null)} />

      {/* Optional original 2D animated desktop companion */}
      <Limi2DAssistant
        visible={prefs.assistantVisible && !bootOverlay}
        bottomOffset={taskbarHeight}
        language={prefs.language}
        theme={prefs.theme}
        crtEnabled={prefs.crtEffectsEnabled}
        reducedMotion={prefs.reducedMotion}
        projects={projects}
        notifications={publicNotifications}
        onLaunchApp={launchApp}
        onOpenProject={openProjectWindow}
        onToggleCrt={() => updatePrefs({ crtEffectsEnabled: !prefs.crtEffectsEnabled })}
        onChangeTheme={(theme) => updatePrefs({ theme })}
        onChangeLanguage={(language) => updatePrefs({ language })}
        onHide={() => updatePrefs({ assistantVisible: false })}
      />

      {/* Optional subtle CRT scanlines, analog noise & phosphor glow */}
      <CRTEffectsOverlay
        enabled={prefs.crtEffectsEnabled}
        intensity={prefs.crtIntensity}
        glow={prefs.crtGlow}
        reducedMotion={prefs.reducedMotion}
      />

      {bootOverlay && (
        <BootScreen
          mode={bootOverlay}
          t={t}
          onComplete={() => {
            if (bootOverlay === 'boot') playBootChime(prefs.soundEnabled);
            setBootOverlay(null);
          }}
        />
      )}
    </div>
  );
}
