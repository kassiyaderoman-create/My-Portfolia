import { useEffect, useState } from 'react';
import { Bell, Compass, EyeOff, FolderKanban, Sparkles, X } from 'lucide-react';
import { CoreAppId, DesktopNotification, LanguageId, ProjectItem, ThemeId } from '../types/os';

interface Limi2DAssistantProps {
  visible: boolean;
  bottomOffset: number;
  language: LanguageId;
  theme: ThemeId;
  crtEnabled: boolean;
  reducedMotion: boolean;
  projects: ProjectItem[];
  notifications: DesktopNotification[];
  onLaunchApp: (appId: CoreAppId) => void;
  onOpenProject: (projectId: string) => void;
  onToggleCrt: () => void;
  onChangeTheme: (theme: ThemeId) => void;
  onChangeLanguage: (language: LanguageId) => void;
  onHide: () => void;
}

type AssistantTab = 'guide' | 'projects' | 'notices';

const QUICK_THEMES: { id: ThemeId; label: string; dot: string }[] = [
  { id: 'sapphire', label: 'Blue', dot: '#0a5ce6' },
  { id: 'silver', label: 'Silver', dot: '#707987' },
  { id: 'olive', label: 'Olive', dot: '#6d8546' },
  { id: 'midnight', label: 'Night', dot: '#243366' },
  { id: 'sakura', label: 'Sakura', dot: '#c75a81' },
  { id: 'ocean', label: 'Ocean', dot: '#0d7f94' },
];

export function Limi2DAssistant({
  visible,
  bottomOffset,
  language,
  theme,
  crtEnabled,
  reducedMotion,
  projects,
  notifications,
  onLaunchApp,
  onOpenProject,
  onToggleCrt,
  onChangeTheme,
  onChangeLanguage,
  onHide,
}: Limi2DAssistantProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<AssistantTab>('guide');
  const [blinking, setBlinking] = useState(false);
  const [waving, setWaving] = useState(false);

  // Subtle periodic blink animation
  useEffect(() => {
    if (!visible || reducedMotion) return;
    let blinkTimeout: number | undefined;
    const interval = window.setInterval(() => {
      setBlinking(true);
      blinkTimeout = window.setTimeout(() => setBlinking(false), 180);
    }, 4200);
    return () => {
      window.clearInterval(interval);
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
    };
  }, [visible, reducedMotion]);

  if (!visible) return null;

  const isUz = language === 'uz';
  const featured = projects.filter((p) => p.favorite).slice(0, 4);
  const projectList = featured.length > 0 ? featured : projects.slice(0, 4);
  const publicNotices = notifications.slice(0, 4);

  const handleToggleOpen = () => {
    setOpen((prev) => !prev);
    if (!reducedMotion) {
      setWaving(true);
      window.setTimeout(() => setWaving(false), 650);
    }
  };

  return (
    <div
      style={{ bottom: `${bottomOffset + 10}px` }}
      className="fixed right-3 z-[7600] flex flex-col items-end gap-2 select-none"
    >
      {/* Dialog Bubble */}
      {open && (
        <section
          role="dialog"
          aria-label="Limi Desktop Assistant"
          className="lima-menu-enter w-[290px] max-w-[calc(100vw-24px)] overflow-hidden rounded-t-[8px] rounded-b-[4px] border-[2px] border-[var(--lima-window-border-outer)] bg-[var(--lima-window-bg)] text-xs text-[var(--lima-text)] shadow-[0_12px_28px_rgba(8,20,46,0.36)]"
        >
          {/* Classic Titlebar */}
          <div className="lima-titlebar-active flex h-7 items-center justify-between px-2.5">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Limi · LIMA OS Companion</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Limi dialog"
              className="lima-title-close flex h-[18px] w-[18px] items-center justify-center rounded-[2px] text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-1.5 pt-1.5">
            {(
              [
                { id: 'guide', label: isUz ? 'Yo‘riqnoma' : 'Guide', icon: Compass },
                { id: 'projects', label: isUz ? 'Loyihalar' : 'Projects', icon: FolderKanban },
                { id: 'notices', label: isUz ? 'Xabarlar' : 'Notices', icon: Bell },
              ] as { id: AssistantTab; label: string; icon: typeof Compass }[]
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-t-[4px] border border-b-0 px-2 py-1 text-[11px] font-medium ${
                    active
                      ? '-mb-px border-[var(--lima-btn-border)] bg-[var(--lima-window-surface)] text-[var(--lima-text)]'
                      : 'border-transparent text-[var(--lima-text-muted)] hover:text-[var(--lima-text)]'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Body */}
          <div className="max-h-[240px] overflow-y-auto bg-[var(--lima-window-surface)] p-3">
            {tab === 'guide' && (
              <div className="space-y-2.5">
                <p className="leading-relaxed text-[11px] text-[var(--lima-text-muted)]">
                  {isUz
                    ? 'Salom! Men Limi — LIMA OS ish stoli yordamchisi. Loyihalarni ko‘rish, fon rasmini o‘zgartirish yoki CRT effektini yoqish uchun quyidagi tugmalardan foydalaning.'
                    : 'Hi! I am Limi, your LIMA OS desktop guide. Open portfolio apps, try nostalgic wallpapers, or toggle subtle CRT scanlines below.'}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onLaunchApp('projects');
                      setOpen(false);
                    }}
                    className="lima-btn rounded-[3px] px-2 py-1.5 text-[11px] font-medium"
                  >
                    {isUz ? 'Loyihalar' : 'My Projects'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLaunchApp('media');
                      setOpen(false);
                    }}
                    className="lima-btn rounded-[3px] px-2 py-1.5 text-[11px] font-medium"
                  >
                    {isUz ? 'Media Pleyer' : 'Media Player'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onLaunchApp('settings');
                      setOpen(false);
                    }}
                    className="lima-btn rounded-[3px] px-2 py-1.5 text-[11px] font-medium"
                  >
                    {isUz ? 'Ekran va fon' : 'Wallpapers'}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleCrt}
                    className={`rounded-[3px] px-2 py-1.5 text-[11px] font-medium ${
                      crtEnabled ? 'lima-btn-primary' : 'lima-btn'
                    }`}
                  >
                    {crtEnabled
                      ? isUz
                        ? 'CRT: Yoqilgan'
                        : 'CRT FX: On'
                      : isUz
                        ? 'CRT: O‘chiq'
                        : 'CRT FX: Off'}
                  </button>
                </div>

                {/* Quick theme swatches */}
                <div className="border-t border-[var(--lima-divider)] pt-2">
                  <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-[var(--lima-text-muted)]">
                    <span>{isUz ? 'Tezkor mavzu' : 'Quick Theme'}</span>
                    <button
                      type="button"
                      onClick={() => onChangeLanguage(isUz ? 'en' : 'uz')}
                      className="font-mono text-[10px] text-[var(--lima-accent)] hover:underline"
                    >
                      {isUz ? 'EN' : 'UZ'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_THEMES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onChangeTheme(item.id)}
                        title={item.label}
                        className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10px] ${
                          theme === item.id
                            ? 'border-[var(--lima-accent)] bg-[var(--lima-accent-soft)] font-semibold'
                            : 'border-[var(--lima-divider)] hover:bg-[var(--lima-window-subtle)]'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: item.dot }}
                        />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'projects' && (
              <div className="space-y-1.5">
                {projectList.length === 0 ? (
                  <p className="text-[11px] text-[var(--lima-text-muted)]">
                    {isUz ? 'Hozircha loyihalar yo‘q.' : 'No published projects yet.'}
                  </p>
                ) : (
                  projectList.map((proj) => (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => {
                        onOpenProject(proj.id);
                        setOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-[3px] border border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-2.5 py-1.5 text-left hover:border-[var(--lima-accent)] hover:bg-[var(--lima-accent-soft)]"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{proj.title}</div>
                        <div className="truncate text-[10px] text-[var(--lima-text-muted)]">
                          {proj.category}
                        </div>
                      </div>
                      <span className="shrink-0 text-[10px] font-medium text-[var(--lima-accent)]">
                        {isUz ? 'Ochish' : 'Open'}
                      </span>
                    </button>
                  ))
                )}
                <button
                  type="button"
                  onClick={() => {
                    onLaunchApp('projects');
                    setOpen(false);
                  }}
                  className="lima-btn mt-1 w-full rounded-[3px] py-1 text-[11px] font-medium"
                >
                  {isUz ? 'Barcha loyihalarni ko‘rish' : 'Browse All Projects'}
                </button>
              </div>
            )}

            {tab === 'notices' && (
              <div className="space-y-1.5">
                {publicNotices.length === 0 ? (
                  <p className="text-[11px] text-[var(--lima-text-muted)]">
                    {isUz
                      ? 'Hozircha yangi bildirishnomalar yo‘q.'
                      : 'No public notices right now.'}
                  </p>
                ) : (
                  publicNotices.map((notice) => (
                    <div
                      key={notice.id}
                      className="rounded-[3px] border border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] p-2"
                    >
                      <div className="font-semibold">{notice.title}</div>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-[var(--lima-text-muted)]">
                        {notice.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-2.5 py-1.5">
            <span className="text-[10px] text-[var(--lima-text-muted)]">
              {isUz ? 'Oflayn 2D hamroh' : 'Local 2D guide · No AI API'}
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onHide();
              }}
              className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--lima-text-muted)] hover:text-[#9c2b1f]"
            >
              <EyeOff className="h-3 w-3" />
              <span>{isUz ? 'Yashirish' : 'Hide Limi'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Animated Original 2D Mini-CRT Mascot Button */}
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-label={open ? 'Close Limi assistant' : 'Open Limi assistant'}
        title={isUz ? 'Limi yordamchisi' : 'Click Limi for tips & shortcuts'}
        className={`group relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/80 bg-gradient-to-b from-[#d9ecff] via-[#b8d8ff] to-[#6da6f2] shadow-[0_6px_18px_rgba(9,32,78,0.42)] transition-transform hover:scale-105 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${
          reducedMotion ? '' : 'lima-assistant-float'
        } ${waving ? 'lima-assistant-wave' : ''}`}
      >
        <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
          {/* Floating pixel-diamond halo */}
          <g className={reducedMotion ? '' : 'lima-assistant-halo'}>
            <polygon points="32,3 38,9 32,15 26,9" fill="#f7fbff" stroke="#1b54b8" strokeWidth="1.5" />
            <circle cx="32" cy="9" r="1.8" fill="#59b9ff" />
          </g>

          {/* Mini-CRT rounded head casing */}
          <rect
            x="13"
            y="18"
            width="38"
            height="30"
            rx="8"
            fill="#f1f5fb"
            stroke="#1b3e7a"
            strokeWidth="2.2"
          />
          {/* Subtle top specular bevel */}
          <path d="M20 22 H44" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.85" />

          {/* Visor CRT screen */}
          <rect x="18" y="23" width="28" height="19" rx="5" fill="#10254a" />
          <path
            d="M21 26 H34"
            stroke="#59b9ff"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.45"
          />

          {/* Blinking friendly pixel eyes */}
          {blinking ? (
            <>
              <rect x="23" y="32" width="5" height="2" rx="1" fill="#7be8ff" />
              <rect x="36" y="32" width="5" height="2" rx="1" fill="#7be8ff" />
            </>
          ) : (
            <>
              <rect x="23" y="29" width="5" height="6" rx="2" fill="#7be8ff" />
              <rect x="36" y="29" width="5" height="6" rx="2" fill="#7be8ff" />
              <circle cx="24.5" cy="30.5" r="1" fill="#ffffff" />
              <circle cx="37.5" cy="30.5" r="1" fill="#ffffff" />
            </>
          )}

          {/* Tiny happy smile */}
          <path
            d="M29 37 Q32 39.5 35 37"
            fill="none"
            stroke="#7be8ff"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Side ears / headphone nubs */}
          <rect x="9" y="28" width="4" height="10" rx="2" fill="#5da7f2" stroke="#1b3e7a" strokeWidth="1.5" />
          <rect x="51" y="28" width="4" height="10" rx="2" fill="#5da7f2" stroke="#1b3e7a" strokeWidth="1.5" />

          {/* Rounded base / tiny scarf collar */}
          <rect x="22" y="48" width="20" height="7" rx="3.5" fill="#2c73e0" stroke="#1b3e7a" strokeWidth="1.8" />
          <circle cx="32" cy="51.5" r="1.6" fill="#9df0a5" />
        </svg>

        {notifications.length > 0 && !open && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#e8503a]"
          />
        )}
      </button>
    </div>
  );
}
