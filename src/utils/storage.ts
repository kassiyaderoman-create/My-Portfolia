import { DEFAULT_ICON_POSITIONS, DEFAULT_PREFERENCES, INITIAL_NOTEPAD_CONTENT } from '../data/wallpapers';
import { CustomPicture, DesktopPreferences } from '../types/os';

const KEYS = {
  prefs: 'lima_os_preferences_v2',
  notepad: 'lima_os_notepad_v1',
  pictures: 'lima_os_pictures_v2',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or restricted context
  }
}

export function loadPreferences(): DesktopPreferences {
  const stored = safeRead<Partial<DesktopPreferences>>(KEYS.prefs, {});
  return {
    ...DEFAULT_PREFERENCES,
    ...stored,
    iconPositions: {
      ...DEFAULT_ICON_POSITIONS,
      ...(stored.iconPositions ?? {}),
    },
    recentApps: Array.isArray(stored.recentApps) ? stored.recentApps : [],
    widgets: {
      ...DEFAULT_PREFERENCES.widgets,
      ...(stored.widgets ?? {}),
    },
    readNotificationIds: Array.isArray(stored.readNotificationIds)
      ? stored.readNotificationIds
      : [],
    crtEffectsEnabled: Boolean(stored.crtEffectsEnabled ?? DEFAULT_PREFERENCES.crtEffectsEnabled),
    crtIntensity:
      typeof stored.crtIntensity === 'number' && Number.isFinite(stored.crtIntensity)
        ? Math.max(0, Math.min(100, stored.crtIntensity))
        : DEFAULT_PREFERENCES.crtIntensity,
    crtGlow: stored.crtGlow ?? DEFAULT_PREFERENCES.crtGlow,
    assistantVisible: stored.assistantVisible ?? DEFAULT_PREFERENCES.assistantVisible,
  };
}

export function savePreferences(prefs: DesktopPreferences): void {
  safeWrite(KEYS.prefs, prefs);
}

const PUBLIC_CACHE_KEY = 'lima_os_public_projects_cache_v1';

export function savePublicProjectsCache<T>(items: T[]): void {
  safeWrite(PUBLIC_CACHE_KEY, { cachedAt: new Date().toISOString(), items });
}

export function loadPublicProjectsCache<T>(): { cachedAt: string; items: T[] } | null {
  const data = safeRead<{ cachedAt?: string; items?: T[] } | null>(PUBLIC_CACHE_KEY, null);
  if (!data || !Array.isArray(data.items)) return null;
  return { cachedAt: data.cachedAt ?? '', items: data.items };
}

export function loadNotepadText(): string {
  try {
    const raw = window.localStorage.getItem(KEYS.notepad);
    return raw !== null ? raw : INITIAL_NOTEPAD_CONTENT;
  } catch {
    return INITIAL_NOTEPAD_CONTENT;
  }
}

export function saveNotepadText(text: string): void {
  try {
    window.localStorage.setItem(KEYS.notepad, text);
  } catch {
    // Ignore restricted context
  }
}

export function loadCustomPictures(): CustomPicture[] {
  const stored = safeRead<CustomPicture[]>(KEYS.pictures, []);
  return Array.isArray(stored) ? stored : [];
}

export function saveCustomPictures(items: CustomPicture[]): void {
  safeWrite(KEYS.pictures, items);
}

export function estimateStorageUsageBytes(): number {
  let total = 0;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('lima_os_')) {
        const value = window.localStorage.getItem(key);
        if (value) total += key.length + value.length;
      }
    }
  } catch {
    return 0;
  }
  return total * 2;
}
