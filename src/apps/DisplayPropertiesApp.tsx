import { useRef, useState } from 'react';
import { RotateCcw, Upload, Volume2 } from 'lucide-react';
import { SOLID_COLOR_SWATCHES, WALLPAPERS } from '../data/wallpapers';
import { ColorMode, DesktopPreferences, IconSize, ThemeId } from '../types/os';
import { playChimePreview, setSoundVolume } from '../utils/sound';
import { PWAInstallButton } from '../components/PWAControls';

interface DisplayPropertiesAppProps {
  prefs: DesktopPreferences;
  onUpdatePrefs: (patch: Partial<DesktopPreferences>) => void;
  onResetIcons: () => void;
  onResetAll: () => void;
  onReplayBoot: () => void;
}

type TabId = 'desktop' | 'appearance' | 'system';

const THEME_OPTIONS: { id: ThemeId; label: string; desc: string; swatch: string }[] = [
  {
    id: 'sapphire',
    label: 'Classic Blue (Sapphire)',
    desc: 'Early-2000s cerulean blue chrome with warm ivory windows',
    swatch: 'linear-gradient(135deg, #0a5ce6 0%, #3c9b34 100%)',
  },
  {
    id: 'silver',
    label: 'Silver',
    desc: 'Brushed metallic slate chrome with crisp neutral surfaces',
    swatch: 'linear-gradient(135deg, #707987 0%, #cfd5de 100%)',
  },
  {
    id: 'olive',
    label: 'Olive Green',
    desc: 'Warm sage and parchment chrome with terracotta Start accent',
    swatch: 'linear-gradient(135deg, #6d8546 0%, #bd5d23 100%)',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    desc: 'Deep navy retro-workstation chrome with cool twilight surfaces',
    swatch: 'linear-gradient(135deg, #1b2847 0%, #4f6fd6 100%)',
  },
  {
    id: 'sakura',
    label: 'Sakura',
    desc: 'Soft blossom rose chrome paired with warm pearl windows',
    swatch: 'linear-gradient(135deg, #c75a81 0%, #60b88f 100%)',
  },
  {
    id: 'ocean',
    label: 'Ocean',
    desc: 'Crisp coastal teal chrome with sea-glass highlights',
    swatch: 'linear-gradient(135deg, #0d7f94 0%, #34bfa0 100%)',
  },
];

export function DisplayPropertiesApp({
  prefs,
  onUpdatePrefs,
  onResetIcons,
  onResetAll,
  onReplayBoot,
}: DisplayPropertiesAppProps) {
  const [tab, setTab] = useState<TabId>('desktop');
  const [confirmReset, setConfirmReset] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const activeWallpaper = WALLPAPERS.find((w) => w.id === prefs.wallpaper) ?? WALLPAPERS[0];

  const previewBackground =
    prefs.wallpaper === 'solid'
      ? prefs.solidColor
      : prefs.wallpaper === 'custom' && prefs.customWallpaperUrl
        ? `url(${prefs.customWallpaperUrl}) center/cover no-repeat`
        : activeWallpaper.imageUrl
          ? `url(${activeWallpaper.imageUrl}) center/cover no-repeat, ${activeWallpaper.cssBackground}`
          : activeWallpaper.cssBackground;

  const handleCustomUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError('Image exceeds 4 MB local storage limit. Choose a smaller photo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdatePrefs({ wallpaper: 'custom', customWallpaperUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex h-full flex-col bg-[var(--lima-window-bg)] p-3 text-xs text-[var(--lima-text)]">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleCustomUpload}
      />

      <div className="flex items-end gap-0.5 pl-1" role="tablist">
        {(
          [
            { id: 'desktop', label: 'Desktop' },
            { id: 'appearance', label: 'Appearance' },
            { id: 'system', label: 'System' },
          ] as { id: TabId; label: string }[]
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`rounded-t-[4px] border border-b-0 px-3.5 py-1.5 text-xs transition-colors ${
                active
                  ? 'relative z-10 -mb-px border-[var(--lima-btn-border)] bg-white font-semibold text-[var(--lima-text)]'
                  : 'border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] text-[var(--lima-text-muted)] hover:bg-white/70'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-b-[4px] rounded-tr-[4px] border border-[var(--lima-btn-border)] bg-white p-4">
        {tab === 'desktop' && (
          <>
            <div className="flex flex-col items-center gap-2">
              <div className="relative h-32 w-56 overflow-hidden rounded-[6px] border-[6px] border-[#b7c0cc] bg-[#1b2430] shadow-inner">
                <div className="h-full w-full" style={{ background: previewBackground }} />
                <div className="lima-taskbar absolute inset-x-0 bottom-0 h-3 flex items-center">
                  <div className="lima-start-btn h-full w-7 rounded-r-[4px]" />
                </div>
              </div>
              <span className="text-[11px] text-[var(--lima-text-muted)]">
                Preview · {prefs.wallpaper === 'custom' ? 'Custom Wallpaper' : activeWallpaper.label}
              </span>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--lima-text)]">Background</span>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="lima-btn inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-[11px]"
                >
                  <Upload className="h-3 w-3" />
                  <span>Custom Image</span>
                </button>
              </div>
              {uploadError && (
                <p className="mb-2 text-[11px] text-[#9c2b1f]">{uploadError}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {WALLPAPERS.map((wp) => {
                  const selected = prefs.wallpaper === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onUpdatePrefs({ wallpaper: wp.id })}
                      className={`flex items-center gap-2.5 rounded-[3px] border p-2 text-left transition-colors ${
                        selected
                          ? 'border-[var(--lima-accent)] bg-[var(--lima-accent-soft)]'
                          : 'border-[var(--lima-divider)] hover:bg-[#f5f7fb]'
                      }`}
                    >
                      <div
                        className="h-9 w-14 shrink-0 overflow-hidden rounded-[2px] border border-black/15"
                        style={{
                          background:
                            wp.id === 'solid'
                              ? prefs.solidColor
                              : wp.imageUrl
                                ? `url(${wp.imageUrl}) center/cover no-repeat, ${wp.cssBackground}`
                                : wp.cssBackground,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{wp.label}</div>
                        <div className="truncate text-[11px] text-[var(--lima-text-muted)]">
                          {wp.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
                {prefs.customWallpaperUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdatePrefs({ wallpaper: 'custom' })}
                    className={`flex items-center gap-2.5 rounded-[3px] border p-2 text-left transition-colors ${
                      prefs.wallpaper === 'custom'
                        ? 'border-[var(--lima-accent)] bg-[var(--lima-accent-soft)]'
                        : 'border-[var(--lima-divider)] hover:bg-[#f5f7fb]'
                    }`}
                  >
                    <div
                      className="h-9 w-14 shrink-0 overflow-hidden rounded-[2px] border border-black/15"
                      style={{
                        background: `url(${prefs.customWallpaperUrl}) center/cover no-repeat`,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="truncate font-semibold">Custom Image</div>
                      <div className="truncate text-[11px] text-[var(--lima-text-muted)]">
                        Uploaded wallpaper
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {prefs.wallpaper === 'solid' && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-[var(--lima-text-muted)]">Color:</span>
                  {SOLID_COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Solid color ${hex}`}
                      onClick={() => onUpdatePrefs({ solidColor: hex })}
                      className={`h-6 w-6 rounded-[3px] border ${
                        prefs.solidColor === hex ? 'border-2 border-black' : 'border-black/25'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={prefs.solidColor}
                    onChange={(e) => onUpdatePrefs({ solidColor: e.target.value })}
                    aria-label="Custom solid background color"
                    className="h-6 w-8 cursor-pointer rounded border border-[var(--lima-btn-border)]"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lima-divider)] pt-3">
              <div className="flex items-center gap-2">
                <span className="font-semibold">Icon size</span>
                <select
                  value={prefs.iconSize}
                  onChange={(e) => onUpdatePrefs({ iconSize: e.target.value as IconSize })}
                  className="rounded-[2px] border border-[var(--lima-btn-border)] bg-white px-2 py-1 text-xs"
                >
                  <option value="compact">Compact</option>
                  <option value="normal">Normal</option>
                  <option value="large">Large</option>
                </select>
              </div>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={prefs.snapToGrid}
                  onChange={(e) => onUpdatePrefs({ snapToGrid: e.target.checked })}
                />
                <span>Snap icons to grid</span>
              </label>
              <button
                type="button"
                onClick={onResetIcons}
                className="lima-btn rounded-[3px] px-2.5 py-1 text-xs"
              >
                Reset Icon Positions
              </button>
            </div>
          </>
        )}

        {tab === 'appearance' && (
          <>
            <div>
              <div className="mb-2 font-semibold">Color Scheme</div>
              <div className="flex flex-col gap-2">
                {THEME_OPTIONS.map((opt) => {
                  const active = prefs.theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdatePrefs({ theme: opt.id })}
                      className={`flex items-center gap-3 rounded-[3px] border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-[var(--lima-accent)] bg-[var(--lima-accent-soft)]'
                          : 'border-[var(--lima-divider)] hover:bg-[#f5f7fb]'
                      }`}
                    >
                      <div
                        className="h-9 w-12 shrink-0 rounded-[3px] border border-black/20"
                        style={{ background: opt.swatch }}
                      />
                      <div>
                        <div className="font-semibold">{opt.label}</div>
                        <div className="text-[11px] text-[var(--lima-text-muted)]">{opt.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-[var(--lima-divider)] pt-3 space-y-3">
              <div className="font-semibold">Surface Mode &amp; Accessibility</div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2">
                  <span>Color mode:</span>
                  <select
                    value={prefs.colorMode}
                    onChange={(e) => onUpdatePrefs({ colorMode: e.target.value as ColorMode })}
                    className="rounded-[2px] border border-[var(--lima-btn-border)] bg-[var(--lima-window-surface)] px-2 py-1 text-xs"
                  >
                    <option value="auto">Automatic (System)</option>
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={prefs.reducedMotion}
                    onChange={(e) => onUpdatePrefs({ reducedMotion: e.target.checked })}
                  />
                  <span>Reduced motion</span>
                </label>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span>Window transparency</span>
                  <span className="font-mono tabular-nums">{prefs.windowTransparency}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={25}
                  step={1}
                  value={prefs.windowTransparency}
                  onChange={(e) =>
                    onUpdatePrefs({ windowTransparency: Number(e.target.value) })
                  }
                  className="w-full"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span>Interface scaling</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(prefs.uiScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.9}
                  max={1.15}
                  step={0.05}
                  value={prefs.uiScale}
                  onChange={(e) => onUpdatePrefs({ uiScale: Number(e.target.value) })}
                  className="w-full"
                />
              </label>
            </div>

            <div className="border-t border-[var(--lima-divider)] pt-3 space-y-2.5">
              <div className="font-semibold">Retro CRT &amp; Desktop Companion</div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prefs.crtEffectsEnabled}
                  onChange={(e) => onUpdatePrefs({ crtEffectsEnabled: e.target.checked })}
                />
                <span>Enable subtle CRT scanlines &amp; analog grain</span>
              </label>
              {prefs.crtEffectsEnabled && (
                <div className="pl-5 space-y-2">
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span>Effect intensity</span>
                      <span className="font-mono tabular-nums">{prefs.crtIntensity}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={2}
                      value={prefs.crtIntensity}
                      onChange={(e) => onUpdatePrefs({ crtIntensity: Number(e.target.value) })}
                      className="w-full"
                    />
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={prefs.crtGlow}
                      onChange={(e) => onUpdatePrefs({ crtGlow: e.target.checked })}
                    />
                    <span>Phosphor edge glow</span>
                  </label>
                </div>
              )}
              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={prefs.assistantVisible}
                  onChange={(e) => onUpdatePrefs({ assistantVisible: e.target.checked })}
                />
                <span>Show Limi 2D desktop assistant</span>
              </label>
            </div>

            <div className="border-t border-[var(--lima-divider)] pt-3">
              <div className="mb-2 font-semibold">Taskbar Clock</div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prefs.use24HourClock}
                  onChange={(e) => onUpdatePrefs({ use24HourClock: e.target.checked })}
                />
                <span>Use 24-hour clock format</span>
              </label>
            </div>
          </>
        )}

        {tab === 'system' && (
          <div className="flex flex-col gap-4">
            <div className="space-y-2">
              <div className="font-semibold">Startup</div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prefs.showBootOnStartup}
                  onChange={(e) => onUpdatePrefs({ showBootOnStartup: e.target.checked })}
                />
                <span>Show boot animation on startup</span>
              </label>
              <button
                type="button"
                onClick={onReplayBoot}
                className="lima-btn inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay Boot Sequence</span>
              </button>
            </div>

            <div className="space-y-2 border-t border-[var(--lima-divider)] pt-3">
              <div className="font-semibold">Audio</div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prefs.soundEnabled}
                  onChange={(e) => onUpdatePrefs({ soundEnabled: e.target.checked })}
                />
                <span>Enable synthesized desktop sound effects</span>
              </label>
              <label className="block space-y-1 max-w-xs">
                <div className="flex justify-between">
                  <span>System sound volume</span>
                  <span className="font-mono tabular-nums">{prefs.soundVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={prefs.soundVolume}
                  onChange={(e) => {
                    const vol = Number(e.target.value);
                    setSoundVolume(vol);
                    onUpdatePrefs({ soundVolume: vol });
                  }}
                  className="w-full"
                />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={playChimePreview}
                  className="lima-btn inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Test Startup Chime</span>
                </button>
                <PWAInstallButton compact />
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--lima-divider)] pt-3">
              <div className="font-semibold">Preferences Storage</div>
              <p className="text-[11px] leading-relaxed text-[var(--lima-text-muted)]">
                Visitor preferences, language, custom wallpaper, icon layout, and notes are stored locally in your browser.
              </p>
              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAll();
                      setConfirmReset(false);
                    }}
                    className="lima-btn-primary rounded-[3px] px-3 py-1 text-xs font-medium"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="lima-btn rounded-[3px] px-3 py-1 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="lima-btn rounded-[3px] px-3 py-1.5 text-xs text-[#9c2b1f]"
                >
                  Restore Default Preferences
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
