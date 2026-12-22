import { ReactNode, useEffect, useRef, useState } from 'react';
import { Minus, Square, Copy, X } from 'lucide-react';
import { SnapZone, WindowRect, WindowState } from '../types/os';
import { AppIcon } from './LimaIcons';

interface WindowFrameProps {
  win: WindowState;
  isActive: boolean;
  isMobile: boolean;
  hasRecycleItems?: boolean;
  taskbarHeight: number;
  onFocus: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  onUpdateRect: (rect: WindowRect) => void;
  onSnapPreview: (zone: SnapZone) => void;
  onCommitSnap: (zone: SnapZone) => void;
  children: ReactNode;
}

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const RESIZE_HANDLES: { dir: ResizeDir; className: string; cursor: string }[] = [
  { dir: 'n', className: 'top-0 left-2 right-2 h-1.5', cursor: 'ns-resize' },
  { dir: 's', className: 'bottom-0 left-2 right-2 h-1.5', cursor: 'ns-resize' },
  { dir: 'e', className: 'top-2 bottom-2 right-0 w-1.5', cursor: 'ew-resize' },
  { dir: 'w', className: 'top-2 bottom-2 left-0 w-1.5', cursor: 'ew-resize' },
  { dir: 'nw', className: 'top-0 left-0 w-3 h-3', cursor: 'nwse-resize' },
  { dir: 'ne', className: 'top-0 right-0 w-3 h-3', cursor: 'nesw-resize' },
  { dir: 'sw', className: 'bottom-0 left-0 w-3 h-3', cursor: 'nesw-resize' },
  { dir: 'se', className: 'bottom-0 right-0 w-3.5 h-3.5', cursor: 'nwse-resize' },
];

export function WindowFrame({
  win,
  isActive,
  isMobile,
  hasRecycleItems = false,
  taskbarHeight,
  onFocus,
  onMinimize,
  onToggleMaximize,
  onClose,
  onUpdateRect,
  onSnapPreview,
  onCommitSnap,
  children,
}: WindowFrameProps) {
  const dragState = useRef<{
    startX: number;
    startY: number;
    originRect: WindowRect;
    lastZone: SnapZone;
  } | null>(null);

  const [animState, setAnimState] = useState<'idle' | 'minimizing' | 'closing' | 'restoring'>('idle');
  const prevMinimizedRef = useRef(win.isMinimized);

  useEffect(() => {
    if (prevMinimizedRef.current && !win.isMinimized) {
      setAnimState('restoring');
      const timer = window.setTimeout(() => setAnimState('idle'), 190);
      prevMinimizedRef.current = win.isMinimized;
      return () => window.clearTimeout(timer);
    }
    prevMinimizedRef.current = win.isMinimized;
    return undefined;
  }, [win.isMinimized]);

  if (win.isMinimized && animState !== 'minimizing') return null;

  const isFullscreen = isMobile || win.isMaximized;

  const triggerMinimize = () => {
    if (animState === 'minimizing' || animState === 'closing') return;
    setAnimState('minimizing');
    window.setTimeout(() => {
      setAnimState('idle');
      onMinimize();
    }, 145);
  };

  const triggerClose = () => {
    if (animState === 'minimizing' || animState === 'closing') return;
    setAnimState('closing');
    window.setTimeout(() => {
      onClose();
    }, 135);
  };

  const handleTitlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isFullscreen) return;
    if ((e.target as HTMLElement).closest('button')) return;
    if (e.button !== 0) return;

    onFocus();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      originRect: { ...win.rect },
      lastZone: null,
    };

    const handleMove = (ev: PointerEvent) => {
      if (!dragState.current) return;
      const dx = ev.clientX - dragState.current.startX;
      const dy = ev.clientY - dragState.current.startY;
      const vw = window.innerWidth;
      const vh = window.innerHeight - taskbarHeight;

      const maxX = Math.max(0, vw - 120);
      const maxY = Math.max(0, vh - 36);
      const nextX = Math.min(
        Math.max(dragState.current.originRect.x + dx, -dragState.current.originRect.width + 120),
        maxX,
      );
      const nextY = Math.min(Math.max(dragState.current.originRect.y + dy, 0), maxY);

      onUpdateRect({
        ...dragState.current.originRect,
        x: Math.round(nextX),
        y: Math.round(nextY),
      });

      // Edge snap detection
      let zone: SnapZone = null;
      if (ev.clientY <= 14) zone = 'top';
      else if (ev.clientX <= 18) zone = 'left';
      else if (ev.clientX >= vw - 18) zone = 'right';

      if (zone !== dragState.current.lastZone) {
        dragState.current.lastZone = zone;
        onSnapPreview(zone);
      }
    };

    const handleUp = () => {
      const zone = dragState.current?.lastZone ?? null;
      dragState.current = null;
      onSnapPreview(null);
      if (zone) onCommitSnap(zone);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  const handleResizePointerDown = (dir: ResizeDir) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (isFullscreen || e.button !== 0) return;
    e.stopPropagation();
    onFocus();

    const startX = e.clientX;
    const startY = e.clientY;
    const origin = { ...win.rect };
    const vw = window.innerWidth;
    const vh = window.innerHeight - taskbarHeight;

    e.currentTarget.setPointerCapture(e.pointerId);

    const handleMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      let { x, y, width, height } = origin;

      if (dir.includes('e')) {
        width = Math.max(win.minWidth, Math.min(origin.width + dx, vw - origin.x));
      }
      if (dir.includes('s')) {
        height = Math.max(win.minHeight, Math.min(origin.height + dy, vh - origin.y));
      }
      if (dir.includes('w')) {
        const rawW = origin.width - dx;
        const clampedW = Math.max(win.minWidth, Math.min(rawW, origin.x + origin.width));
        x = origin.x + (origin.width - clampedW);
        width = clampedW;
      }
      if (dir.includes('n')) {
        const rawH = origin.height - dy;
        const clampedH = Math.max(win.minHeight, Math.min(rawH, origin.y + origin.height));
        y = Math.max(0, origin.y + (origin.height - clampedH));
        height = clampedH;
      }

      onUpdateRect({
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(width),
        height: Math.round(height),
      });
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

  return (
    <section
      role="dialog"
      aria-label={win.title}
      onPointerDown={() => onFocus()}
      style={{
        zIndex: win.zIndex,
        left: isFullscreen ? 0 : `${win.rect.x}px`,
        top: isFullscreen ? 0 : `${win.rect.y}px`,
        width: isFullscreen ? '100%' : `${win.rect.width}px`,
        height: isFullscreen ? `calc(100% - ${taskbarHeight}px)` : `${win.rect.height}px`,
        borderColor: isActive ? 'var(--lima-window-border-outer)' : 'var(--lima-window-border-inactive)',
        backgroundColor: 'var(--lima-window-bg)',
      }}
      className={`lima-window-shell fixed flex flex-col overflow-hidden border-[2px] shadow-[0_12px_32px_rgba(8,20,46,0.34)] ${
        animState === 'minimizing'
          ? 'lima-window-minimizing'
          : animState === 'closing'
            ? 'lima-window-closing'
            : animState === 'restoring'
              ? 'lima-window-restoring'
              : 'lima-window-enter'
      } ${
        isFullscreen ? 'rounded-none border-t-0 border-x-0' : 'rounded-t-[8px] rounded-b-[2px]'
      }`}
    >
      {/* Titlebar */}
      <div
        onPointerDown={handleTitlePointerDown}
        onDoubleClick={() => {
          if (!isMobile) onToggleMaximize();
        }}
        className={`flex shrink-0 items-center justify-between gap-2 px-2.5 touch-none ${
          isMobile ? 'h-12' : 'h-8'
        } ${isActive ? 'lima-titlebar-active' : 'lima-titlebar-inactive'} ${
          isFullscreen ? 'cursor-default' : 'cursor-move'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <AppIcon appId={win.appId} className="h-4 w-4 shrink-0" hasRecycleItems={hasRecycleItems} />
          <span
            style={{
              color: isActive ? 'var(--lima-title-text-active)' : 'var(--lima-title-text-inactive)',
            }}
            className="truncate font-display text-[13px] font-semibold tracking-[0.01em] drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]"
          >
            {win.title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerMinimize();
            }}
            aria-label={`Minimize ${win.title}`}
            title="Minimize"
            className={`lima-title-ctl flex items-center justify-center rounded-[3px] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${
              isMobile ? 'h-9 w-9' : 'h-[21px] w-[21px]'
            }`}
          >
            <Minus className="h-3 w-3 stroke-[2.5]" />
          </button>

          {!isMobile && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMaximize();
              }}
              aria-label={win.isMaximized ? `Restore ${win.title}` : `Maximize ${win.title}`}
              title={win.isMaximized ? 'Restore' : 'Maximize'}
              className="lima-title-ctl flex h-[21px] w-[21px] items-center justify-center rounded-[3px] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              {win.isMaximized ? (
                <Copy className="h-2.5 w-2.5 stroke-[2.2]" />
              ) : (
                <Square className="h-2.5 w-2.5 stroke-[2.5]" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerClose();
            }}
            aria-label={`Close ${win.title}`}
            title="Close"
            className={`lima-title-close flex items-center justify-center rounded-[3px] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${
              isMobile ? 'h-9 w-9' : 'h-[21px] w-[21px]'
            }`}
          >
            <X className="h-3.5 w-3.5 stroke-[2.6]" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--lima-window-bg)]">
        {children}
      </div>

      {!isFullscreen &&
        RESIZE_HANDLES.map(({ dir, className, cursor }) => (
          <div
            key={dir}
            onPointerDown={handleResizePointerDown(dir)}
            style={{ cursor }}
            className={`absolute z-20 ${className}`}
            aria-hidden="true"
          />
        ))}

      {!isFullscreen && (
        <div
          className="pointer-events-none absolute right-[2px] bottom-[2px] z-10 h-2.5 w-2.5 opacity-45"
          aria-hidden="true"
        >
          <svg viewBox="0 0 10 10" className="h-full w-full fill-[var(--lima-text-muted)]">
            <circle cx="8" cy="8" r="1" />
            <circle cx="8" cy="5" r="1" />
            <circle cx="5" cy="8" r="1" />
          </svg>
        </div>
      )}
    </section>
  );
}
