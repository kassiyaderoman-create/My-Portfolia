import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { APP_REGISTRY, DESKTOP_ICON_ORDER, WALLPAPERS } from '../../data/wallpapers';
import { TRANSLATIONS } from '../../i18n/translations';
import { saveDesktopConfigAdmin } from '../../firebase/services';
import { DesktopConfigDoc } from '../../firebase/types';
import { CoreAppId, LanguageId, ThemeId, WallpaperId } from '../../types/os';

interface DesktopSectionProps {
  config: DesktopConfigDoc | null;
  onSaved: () => Promise<void>;
}

const ALL_APP_IDS: CoreAppId[] = Object.keys(APP_REGISTRY) as CoreAppId[];

export function DesktopManagerSection({ config, onSaved }: DesktopSectionProps) {
  const [defaultWallpaper, setDefaultWallpaper] = useState<WallpaperId>('meadow');
  const [defaultWallpaperUrl, setDefaultWallpaperUrl] = useState('');
  const [defaultTheme, setDefaultTheme] = useState<ThemeId>('sapphire');
  const [defaultLanguage, setDefaultLanguage] = useState<LanguageId>('en');
  const [showBootOnStartup, setShowBootOnStartup] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!config) return;
    setDefaultWallpaper(config.defaultWallpaper || 'meadow');
    setDefaultWallpaperUrl(config.defaultWallpaperUrl || '');
    setDefaultTheme(config.defaultTheme || 'sapphire');
    setDefaultLanguage(config.defaultLanguage || 'en');
    setShowBootOnStartup(config.showBootOnStartup ?? true);
    setSoundEnabled(config.soundEnabled ?? true);
  }, [config]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await saveDesktopConfigAdmin({
        defaultWallpaper,
        defaultWallpaperUrl: defaultWallpaperUrl.trim(),
        defaultTheme,
        defaultLanguage,
        showBootOnStartup,
        soundEnabled,
        visibleApps: config?.visibleApps ?? [...DESKTOP_ICON_ORDER],
        pinnedStartApps: config?.pinnedStartApps ?? ALL_APP_IDS.filter((id) => APP_REGISTRY[id].pinnedOnStart),
        shortcutNames: config?.shortcutNames ?? {},
        iconPositions: config?.iconPositions ?? {},
        ...(config?.digitalWorld ? { digitalWorld: config.digitalWorld } : {}),
      });
      setMsg('Saved default public desktop configuration.');
      await onSaved();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSave(e)} className="max-w-2xl space-y-5">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 text-xs">
        <div>
          <h2 className="text-sm font-semibold">Default Public Desktop Experience</h2>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            These defaults apply to first-time visitors. Returning visitors keep their own local preferences.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1">
            <span className="font-medium">Default Wallpaper</span>
            <select
              value={defaultWallpaper}
              onChange={(e) => setDefaultWallpaper(e.target.value as WallpaperId)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            >
              {WALLPAPERS.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label}
                </option>
              ))}
              <option value="custom">Custom URL Wallpaper</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-medium">Default Theme</span>
            <select
              value={defaultTheme}
              onChange={(e) => setDefaultTheme(e.target.value as ThemeId)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            >
              <option value="sapphire">Sapphire (Classic Blue)</option>
              <option value="silver">Silver</option>
              <option value="olive">Olive Green</option>
              <option value="midnight">Midnight</option>
              <option value="sakura">Sakura</option>
              <option value="ocean">Ocean</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-medium">Default Language</span>
            <select
              value={defaultLanguage}
              onChange={(e) => setDefaultLanguage(e.target.value as LanguageId)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            >
              <option value="en">English (EN)</option>
              <option value="uz">O‘zbekcha (UZ)</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="font-medium">Custom Wallpaper URL (optional)</span>
            <input
              type="url"
              value={defaultWallpaperUrl}
              onChange={(e) => setDefaultWallpaperUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono"
            />
          </label>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <label className="inline-flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={showBootOnStartup}
              onChange={(e) => setShowBootOnStartup(e.target.checked)}
            />
            <span>Play LIMA OS boot animation for first-time visitors</span>
          </label>
          <label className="inline-flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
            />
            <span>Enable UI sounds by default</span>
          </label>
        </div>

        {msg && (
          <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-3 py-2 text-blue-800 dark:text-blue-200">
            {msg}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save Desktop Defaults'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}

export function ApplicationsSection({ config, onSaved }: DesktopSectionProps) {
  const [visibleApps, setVisibleApps] = useState<CoreAppId[]>([...DESKTOP_ICON_ORDER]);
  const [pinnedStartApps, setPinnedStartApps] = useState<CoreAppId[]>(
    ALL_APP_IDS.filter((id) => APP_REGISTRY[id].pinnedOnStart),
  );
  const [shortcutNames, setShortcutNames] = useState<Partial<Record<CoreAppId, string>>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!config) return;
    if (Array.isArray(config.visibleApps) && config.visibleApps.length > 0) {
      setVisibleApps(config.visibleApps);
    }
    if (Array.isArray(config.pinnedStartApps) && config.pinnedStartApps.length > 0) {
      setPinnedStartApps(config.pinnedStartApps);
    }
    setShortcutNames(config.shortcutNames ?? {});
  }, [config]);

  const toggleItem = (
    list: CoreAppId[],
    setter: (next: CoreAppId[]) => void,
    id: CoreAppId,
  ) => {
    if (list.includes(id)) setter(list.filter((x) => x !== id));
    else setter([...list, id]);
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await saveDesktopConfigAdmin({
        defaultWallpaper: config?.defaultWallpaper ?? 'meadow',
        defaultWallpaperUrl: config?.defaultWallpaperUrl ?? '',
        defaultTheme: config?.defaultTheme ?? 'sapphire',
        defaultLanguage: config?.defaultLanguage ?? 'en',
        showBootOnStartup: config?.showBootOnStartup ?? true,
        soundEnabled: config?.soundEnabled ?? true,
        visibleApps,
        pinnedStartApps,
        shortcutNames,
        iconPositions: config?.iconPositions ?? {},
        ...(config?.digitalWorld ? { digitalWorld: config.digitalWorld } : {}),
      });
      setMsg('Saved desktop application visibility and shortcut labels.');
      await onSaved();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Control which desktop icons appear publicly, which apps are pinned in the Start menu, and optional custom shortcut labels.
        </p>
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Saving...' : 'Save Application Rules'}</span>
        </button>
      </div>

      {msg && (
        <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-4 py-2 text-xs text-blue-800 dark:text-blue-200">
          {msg}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <th className="px-4 py-2.5 font-semibold">Application</th>
              <th className="px-4 py-2.5 font-semibold">Show on Desktop</th>
              <th className="px-4 py-2.5 font-semibold">Pin in Start Menu</th>
              <th className="px-4 py-2.5 font-semibold">Custom Shortcut Name</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {ALL_APP_IDS.map((appId) => {
              const defaultLabel = TRANSLATIONS.en.apps[appId];
              return (
                <tr key={appId}>
                  <td className="px-4 py-2.5 font-medium">{defaultLabel}</td>
                  <td className="px-4 py-2.5">
                    <input
                      type="checkbox"
                      checked={visibleApps.includes(appId)}
                      onChange={() => toggleItem(visibleApps, setVisibleApps, appId)}
                      aria-label={`Show ${defaultLabel} on desktop`}
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="checkbox"
                      checked={pinnedStartApps.includes(appId)}
                      onChange={() => toggleItem(pinnedStartApps, setPinnedStartApps, appId)}
                      aria-label={`Pin ${defaultLabel} in Start menu`}
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="text"
                      value={shortcutNames[appId] ?? ''}
                      onChange={(e) =>
                        setShortcutNames((prev) => ({
                          ...prev,
                          [appId]: e.target.value,
                        }))
                      }
                      placeholder={defaultLabel}
                      className="w-full max-w-[220px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
