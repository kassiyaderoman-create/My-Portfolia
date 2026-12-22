import { useEffect, useState } from 'react';
import { LimaEmblem } from '../components/LimaIcons';
import { estimateStorageUsageBytes } from '../utils/storage';

interface AboutAppProps {
  projectCount: number;
  recycleCount: number;
  themeLabel: string;
  wallpaperLabel: string;
}

export function AboutApp({
  projectCount,
  recycleCount,
  themeLabel,
  wallpaperLabel,
}: AboutAppProps) {
  const [viewport, setViewport] = useState(() => ({
    w: window.innerWidth,
    h: window.innerHeight,
  }));
  const [storageKb, setStorageKb] = useState(() => (estimateStorageUsageBytes() / 1024).toFixed(1));

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      setStorageKb((estimateStorageUsageBytes() / 1024).toFixed(1));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const rows: [string, string][] = [
    ['System', 'LIMA OS (Phase 3 — Production Backend)'],
    ['Active Theme', themeLabel],
    ['Wallpaper', wallpaperLabel],
    ['Display Viewport', `${viewport.w} × ${viewport.h} px`],
    ['Time Zone', timezone],
    ['Projects Stored', `${projectCount} active · ${recycleCount} in Recycle Bin`],
    ['Local Storage Used', `${storageKb} KB`],
    ['Network State', typeof navigator !== 'undefined' && navigator.onLine ? 'Online' : 'Offline'],
  ];

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[var(--lima-window-bg)] p-4 text-xs text-[var(--lima-text)]">
      {/* Header Banner */}
      <div className="flex items-center gap-4 rounded-[4px] border border-[var(--lima-divider)] bg-white p-4 mb-4">
        <LimaEmblem className="h-12 w-12 shrink-0" />
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-[var(--lima-text)]">
            LIMA OS
          </h2>
          <p className="text-xs text-[var(--lima-text-muted)]">
            Phase 3 — Production Backend
          </p>
        </div>
      </div>

      {/* Live Environment Details */}
      <div className="rounded-[4px] border border-[var(--lima-divider)] bg-white p-3 mb-4">
        <div className="mb-2 font-semibold text-[var(--lima-text)]">Environment Details</div>
        <dl className="divide-y divide-[#efefef]">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-4 py-1.5">
              <dt className="text-[var(--lima-text-muted)] shrink-0">{label}</dt>
              <dd className="truncate font-mono text-[11px] tabular-nums text-[var(--lima-text)]">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Keyboard Shortcuts */}
      <div className="rounded-[4px] border border-[var(--lima-divider)] bg-white p-3">
        <div className="mb-2 font-semibold text-[var(--lima-text)]">Keyboard Shortcuts</div>
        <ul className="space-y-1 text-[11px] text-[var(--lima-text-muted)]">
          <li className="flex justify-between gap-4">
            <span>Close Start menu or popovers</span>
            <kbd className="font-mono text-[var(--lima-text)]">Esc</kbd>
          </li>
          <li className="flex justify-between gap-4">
            <span>Cycle open windows</span>
            <kbd className="font-mono text-[var(--lima-text)]">Alt + Tab</kbd>
          </li>
          <li className="flex justify-between gap-4">
            <span>Open selected icon</span>
            <kbd className="font-mono text-[var(--lima-text)]">Enter</kbd>
          </li>
        </ul>
      </div>
    </div>
  );
}
