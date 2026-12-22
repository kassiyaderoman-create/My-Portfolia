import { useEffect, useState } from 'react';
import { Bell, Monitor, Search, Volume2, VolumeX, Wifi, WifiOff, ChevronLeft, ChevronRight } from 'lucide-react';
import { Translations } from '../i18n/translations';
import { LanguageId, WindowId, WindowState } from '../types/os';
import { LimaEmblem, AppIcon } from './LimaIcons';

interface TaskbarProps {
  windows: WindowState[];
  activeWindowId: WindowId | null;
  isStartOpen: boolean;
  isMobile: boolean;
  height: number;
  language: LanguageId;
  soundEnabled: boolean;
  use24HourClock: boolean;
  hasRecycleItems: boolean;
  unreadNotifications?: number;
  t: Translations;
  onToggleStart: () => void;
  onTaskButtonClick: (id: WindowId) => void;
  onShowDesktop: () => void;
  onToggleSound: () => void;
  onToggleLanguage: () => void;
  onOpenSettings: () => void;
  onOpenSearch?: () => void;
  onToggleNotifications?: () => void;
  onTaskbarContextMenu: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export function Taskbar({
  windows,
  activeWindowId,
  isStartOpen,
  isMobile,
  height,
  language,
  soundEnabled,
  use24HourClock,
  hasRecycleItems,
  unreadNotifications = 0,
  t,
  onToggleStart,
  onTaskButtonClick,
  onShowDesktop,
  onToggleSound,
  onToggleLanguage,
  onOpenSettings,
  onOpenSearch,
  onToggleNotifications,
  onTaskbarContextMenu,
}: TaskbarProps) {
  const [now, setNow] = useState(() => new Date());
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [clockOpen, setClockOpen] = useState(false);
  const [calMonth, setCalMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!clockOpen) return;
    const handleClose = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-clock-popover="true"], [data-clock-btn="true"]')) {
        setClockOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setClockOpen(false);
    };
    document.addEventListener('mousedown', handleClose);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClose);
      window.removeEventListener('keydown', handleKey);
    };
  }, [clockOpen]);

  const timeString = now.toLocaleTimeString([], {
    hour: use24HourClock ? '2-digit' : 'numeric',
    minute: '2-digit',
    hour12: !use24HourClock,
  });

  const fullTimeString = now.toLocaleTimeString([], {
    hour: use24HourClock ? '2-digit' : 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: !use24HourClock,
  });

  const dateTooltip = now.toLocaleDateString(language === 'uz' ? 'uz-UZ' : undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const year = calMonth.getFullYear();
  const month = calMonth.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarCells: (number | null)[] = [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <>
      {clockOpen && (
        <div
          data-clock-popover="true"
          style={{ bottom: `${height + 6}px` }}
          className="lima-menu-enter fixed right-2 z-[9100] w-64 overflow-hidden rounded-[6px] border-[2px] shadow-[0_8px_24px_rgba(4,16,42,0.35)]"
        >
          <div
            style={{
              borderColor: 'var(--lima-window-border-outer)',
              backgroundColor: 'var(--lima-window-bg)',
            }}
          >
            <div className="lima-titlebar-active px-3 py-2 text-white">
              <div className="font-mono text-lg font-semibold tabular-nums leading-tight">
                {fullTimeString}
              </div>
              <div className="text-[11px] text-white/90">{dateTooltip}</div>
            </div>
            <div className="bg-white p-2.5">
              <div className="mb-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCalMonth(new Date(year, month - 1, 1))}
                  aria-label="Previous month"
                  className="lima-btn flex h-6 w-6 items-center justify-center rounded-[3px]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs font-semibold text-[var(--lima-text)]">
                  {calMonth.toLocaleDateString(language === 'uz' ? 'uz-UZ' : undefined, {
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
                <button
                  type="button"
                  onClick={() => setCalMonth(new Date(year, month + 1, 1))}
                  aria-label="Next month"
                  className="lima-btn flex h-6 w-6 items-center justify-center rounded-[3px]"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mb-1 grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold text-[var(--lima-text-muted)]">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0.5 text-center text-xs tabular-nums">
                {calendarCells.map((day, i) => {
                  const isToday =
                    day !== null &&
                    year === now.getFullYear() &&
                    month === now.getMonth() &&
                    day === now.getDate();
                  return (
                    <div
                      key={i}
                      className={`flex h-7 items-center justify-center rounded-[2px] ${
                        isToday
                          ? 'bg-[var(--lima-accent)] font-semibold text-white'
                          : day
                            ? 'text-[var(--lima-text)] hover:bg-[var(--lima-accent-soft)]'
                            : ''
                      }`}
                    >
                      {day ?? ''}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <footer
        style={{ height: `${height}px` }}
        onContextMenu={onTaskbarContextMenu}
        className="lima-taskbar lima-safe-bottom fixed inset-x-0 bottom-0 z-[8500] flex items-center justify-between"
      >
        <div className="flex h-full min-w-0 flex-1 items-center gap-1 pr-2">
          <button
            type="button"
            data-start-btn="true"
            data-open={isStartOpen}
            onClick={onToggleStart}
            aria-expanded={isStartOpen}
            aria-haspopup="menu"
            className={`lima-start-btn flex h-full shrink-0 items-center gap-2 rounded-r-[12px] px-3.5 text-white transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white ${
              isMobile ? 'px-3' : 'pr-5'
            }`}
          >
            <LimaEmblem className="h-5 w-5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]" />
            <span className="font-display text-[14px] font-bold italic tracking-[0.02em] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
              {t.shell.start}
            </span>
          </button>

          {!isMobile && (
            <button
              type="button"
              onClick={onShowDesktop}
              title={t.shell.showDesktop}
              aria-label={t.shell.showDesktop}
              className="mx-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] text-white/90 transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              <Monitor className="h-4 w-4" />
            </button>
          )}

          <div className="flex h-full min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1">
            {windows.map((win) => {
              const isFocused = activeWindowId === win.id && !win.isMinimized;
              return (
                <button
                  key={win.id}
                  type="button"
                  onClick={() => onTaskButtonClick(win.id)}
                  title={win.title}
                  className={`flex h-full max-w-[168px] min-w-[44px] shrink-0 items-center gap-2 rounded-[3px] px-2.5 text-left text-xs text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${
                    isMobile ? 'min-w-[44px] justify-center px-2' : 'flex-1'
                  } ${isFocused ? 'lima-task-btn-active font-semibold' : 'lima-task-btn-idle font-normal hover:brightness-105'}`}
                >
                  <AppIcon
                    appId={win.appId}
                    className="h-4 w-4 shrink-0"
                    hasRecycleItems={hasRecycleItems}
                  />
                  {!isMobile && <span className="truncate">{win.title}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* System Tray */}
        <div className="lima-tray flex h-full shrink-0 items-center gap-0.5 px-1.5 text-white">
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              title="System Search (Ctrl+K)"
              aria-label="System Search"
              className="flex h-7 w-7 items-center justify-center rounded-[3px] text-white/95 hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
          )}
          {onToggleNotifications && (
            <button
              type="button"
              data-notif-btn="true"
              onClick={onToggleNotifications}
              title="Notifications"
              aria-label={`Notifications (${unreadNotifications} unread)`}
              className="relative flex h-7 w-7 items-center justify-center rounded-[3px] text-white/95 hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              <Bell className="h-3.5 w-3.5" />
              {unreadNotifications > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-300 ring-1 ring-black/20" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleLanguage}
            title={t.shell.languageToggle}
            aria-label={t.shell.languageToggle}
            className="flex h-7 items-center justify-center rounded-[3px] px-1.5 font-mono text-[11px] font-semibold text-white/95 hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            {language.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="flex h-7 w-7 items-center justify-center rounded-[3px] text-white/95 hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-80" />}
          </button>

          {!isMobile && (
            <button
              type="button"
              onClick={onOpenSettings}
              title={t.shell.displayProperties}
              aria-label={t.shell.displayProperties}
              className="flex h-7 w-7 items-center justify-center rounded-[3px] text-white/95 hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5 opacity-80" />}
            </button>
          )}

          <button
            type="button"
            data-clock-btn="true"
            onClick={() => {
              setCalMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              setClockOpen((prev) => !prev);
            }}
            title={dateTooltip}
            aria-label={`Clock: ${fullTimeString}`}
            className="flex h-full items-center rounded-[3px] px-1.5 font-mono text-[12px] font-medium tabular-nums text-white hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap"
          >
            {timeString}
          </button>
        </div>
      </footer>
    </>
  );
}
