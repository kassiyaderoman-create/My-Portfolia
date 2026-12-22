import { Database, Globe, LayoutGrid, Monitor, RotateCcw, Shield, Volume2 } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { ADMIN_WORKSPACE_NOTICE } from '../services/projectService';
import { CoreAppId, DesktopPreferences, LanguageId, WidgetId } from '../types/os';
import { playChimePreview } from '../utils/sound';
import { WIDGET_CATALOG } from '../components/DesktopWidgets';
import { PWAInstallButton } from '../components/PWAControls';

interface ControlPanelAppProps {
  prefs: DesktopPreferences;
  draftMode: boolean;
  draftCount: number;
  t: Translations;
  onUpdatePrefs: (patch: Partial<DesktopPreferences>) => void;
  onToggleDraftMode: (enabled: boolean) => void;
  onClearDrafts: () => void;
  onLaunchApp: (appId: CoreAppId) => void;
  onReplayBoot: () => void;
}

export function ControlPanelApp({
  prefs,
  draftMode,
  draftCount,
  t,
  onUpdatePrefs,
  onToggleDraftMode,
  onClearDrafts,
  onLaunchApp,
  onReplayBoot,
}: ControlPanelAppProps) {
  const toggleWidget = (id: WidgetId) => {
    const existing = prefs.widgets[id] ?? { enabled: false, x: 24, y: 24 };
    onUpdatePrefs({
      widgets: {
        ...prefs.widgets,
        [id]: { ...existing, enabled: !existing.enabled },
      },
    });
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[var(--lima-window-bg)] p-4 text-xs text-[var(--lima-text)]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[var(--lima-divider)] bg-[var(--lima-window-surface)] p-3.5">
        <div>
          <h2 className="font-display text-base font-bold text-[var(--lima-text)]">
            {t.apps.controlpanel}
          </h2>
          <p className="mt-0.5 text-[11px] text-[var(--lima-text-muted)]">
            {t.apps.controlpanelDesc}
          </p>
        </div>
        <PWAInstallButton compact />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Appearance & Wallpaper */}
        <section className="flex flex-col gap-2.5 rounded-[4px] border border-[var(--lima-divider)] bg-[var(--lima-window-surface)] p-3.5">
          <div className="flex items-center gap-2 font-semibold text-[var(--lima-accent)]">
            <Monitor className="h-4 w-4" />
            <span>{t.apps.settings}</span>
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--lima-text-muted)]">
            Choose from 6 themes (Classic Blue, Silver, Olive, Midnight, Sakura, Ocean), wallpapers, scaling, transparency, and reduced motion.
          </p>
          <div className="mt-auto pt-1">
            <button
              type="button"
              onClick={() => onLaunchApp('settings')}
              className="lima-btn rounded-[3px] px-3 py-1.5 text-xs font-medium"
            >
              Open Display Properties
            </button>
          </div>
        </section>

        {/* Language & Region */}
        <section className="flex flex-col gap-2.5 rounded-[4px] border border-[var(--lima-divider)] bg-[var(--lima-window-surface)] p-3.5">
          <div className="flex items-center gap-2 font-semibold text-[var(--lima-accent)]">
            <Globe className="h-4 w-4" />
            <span>Language &amp; Region</span>
          </div>
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'en', label: 'English' },
                { id: 'uz', label: 'O‘zbekcha' },
              ] as { id: LanguageId; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdatePrefs({ language: opt.id })}
                className={`rounded-[3px] px-3 py-1.5 text-xs font-medium ${
                  prefs.language === opt.id ? 'lima-btn-primary' : 'lima-btn'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              checked={prefs.use24HourClock}
              onChange={(e) => onUpdatePrefs({ use24HourClock: e.target.checked })}
            />
            <span>Use 24-hour clock</span>
          </label>
        </section>

        {/* Sound & Startup */}
        <section className="flex flex-col gap-2.5 rounded-[4px] border border-[var(--lima-divider)] bg-[var(--lima-window-surface)] p-3.5">
          <div className="flex items-center gap-2 font-semibold text-[var(--lima-accent)]">
            <Volume2 className="h-4 w-4" />
            <span>Sound &amp; Startup</span>
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={prefs.soundEnabled}
              onChange={(e) => onUpdatePrefs({ soundEnabled: e.target.checked })}
            />
            <span>Enable desktop sound effects</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={prefs.showBootOnStartup}
              onChange={(e) => onUpdatePrefs({ showBootOnStartup: e.target.checked })}
            />
            <span>Show boot animation on startup</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={prefs.crtEffectsEnabled}
              onChange={(e) => onUpdatePrefs({ crtEffectsEnabled: e.target.checked })}
            />
            <span>Subtle CRT scanlines &amp; glow</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={prefs.assistantVisible}
              onChange={(e) => onUpdatePrefs({ assistantVisible: e.target.checked })}
            />
            <span>Show Limi 2D assistant</span>
          </label>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={playChimePreview}
              className="lima-btn rounded-[3px] px-2.5 py-1 text-xs"
            >
              Test Chime
            </button>
            <button
              type="button"
              onClick={onReplayBoot}
              className="lima-btn inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-xs"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Replay Boot</span>
            </button>
          </div>
        </section>

        {/* Desktop Widgets */}
        <section className="flex flex-col gap-2 rounded-[4px] border border-[var(--lima-divider)] bg-[var(--lima-window-surface)] p-3.5">
          <div className="flex items-center gap-2 font-semibold text-[var(--lima-accent)]">
            <LayoutGrid className="h-4 w-4" />
            <span>Desktop Widgets (Desktop)</span>
          </div>
          <p className="text-[11px] text-[var(--lima-text-muted)]">
            Widgets stay disabled by default to keep your desktop clean. Toggle any widget below.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
            {WIDGET_CATALOG.map((w) => (
              <label key={w.id} className="flex items-center gap-2 text-[11px]">
                <input
                  type="checkbox"
                  checked={Boolean(prefs.widgets[w.id]?.enabled)}
                  onChange={() => toggleWidget(w.id)}
                />
                <span>{w.label}</span>
              </label>
            ))}
          </div>
        </section>

        {/* Portfolio Data & Admin Integration Prep */}
        <section className="md:col-span-2 flex flex-col gap-2.5 rounded-[4px] border border-[var(--lima-divider)] bg-[var(--lima-window-surface)] p-3.5">
          <div className="flex items-center gap-2 font-semibold text-[var(--lima-accent)]">
            <Database className="h-4 w-4" />
            <span>Portfolio Data &amp; Local Draft Mode</span>
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--lima-text-muted)]">
            {ADMIN_WORKSPACE_NOTICE.message}
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--lima-text)]">
            <Shield className="h-3.5 w-3.5 text-[var(--lima-text-muted)]" />
            <span>{ADMIN_WORKSPACE_NOTICE.phase}</span>
          </div>
          <label className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              checked={draftMode}
              onChange={(e) => onToggleDraftMode(e.target.checked)}
            />
            <span className="font-medium">Enable Local Draft Edit Mode (browser-only)</span>
          </label>
          {draftCount > 0 && (
            <button
              type="button"
              onClick={onClearDrafts}
              className="lima-btn self-start rounded-[3px] px-2.5 py-1 text-[11px] text-[#9c2b1f]"
            >
              Clear {draftCount} local draft(s)
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
