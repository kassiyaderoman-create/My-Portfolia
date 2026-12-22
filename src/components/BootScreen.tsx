import { useEffect, useState } from 'react';
import { Translations } from '../i18n/translations';
import { LimaEmblem } from './LimaIcons';

interface BootScreenProps {
  mode: 'boot' | 'welcome' | 'lock';
  t: Translations;
  onComplete: () => void;
}

export function BootScreen({ mode, t, onComplete }: BootScreenProps) {
  const [stage, setStage] = useState<'loading' | 'welcome' | 'exiting'>(
    mode === 'lock' ? 'welcome' : mode === 'welcome' ? 'welcome' : 'loading',
  );

  useEffect(() => {
    if (mode === 'lock') return;

    const welcomeTimer = window.setTimeout(() => setStage('welcome'), mode === 'boot' ? 1650 : 0);
    const exitTimer = window.setTimeout(() => setStage('exiting'), mode === 'boot' ? 2350 : 700);
    const doneTimer = window.setTimeout(() => onComplete(), mode === 'boot' ? 2700 : 1050);

    return () => {
      window.clearTimeout(welcomeTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [mode, onComplete]);

  useEffect(() => {
    if (mode === 'lock') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        onComplete();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mode, onComplete]);

  if (stage === 'loading' && mode === 'boot') {
    return (
      <div
        className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#060d1c] text-white"
        onClick={onComplete}
        role="status"
        aria-label="Starting LIMA OS"
      >
        <div className="flex flex-col items-center gap-6 px-6">
          <div className="flex items-center gap-4">
            <LimaEmblem className="h-14 w-14 drop-shadow-[0_4px_20px_rgba(64,156,255,0.45)]" />
            <div className="flex flex-col leading-none">
              <span className="font-display text-4xl font-bold tracking-tight text-white">
                LIMA <span className="font-normal text-[#7cb8ff]">OS</span>
              </span>
              <span className="mt-1.5 text-xs tracking-wide text-[#9db8db]">
                Personal Desktop Environment
              </span>
            </div>
          </div>

          <div
            className="relative h-3.5 w-56 overflow-hidden rounded-[4px] border border-[#4f6d99] bg-[#0b1830] p-[2px]"
            aria-hidden="true"
          >
            <div className="lima-boot-bar flex h-full w-14 gap-1">
              <span className="h-full flex-1 rounded-[1px] bg-gradient-to-b from-[#7ac1ff] via-[#2b7cf5] to-[#1a52b8]" />
              <span className="h-full flex-1 rounded-[1px] bg-gradient-to-b from-[#7ac1ff] via-[#2b7cf5] to-[#1a52b8]" />
              <span className="h-full flex-1 rounded-[1px] bg-gradient-to-b from-[#7ac1ff] via-[#2b7cf5] to-[#1a52b8]" />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onComplete();
          }}
          className="fixed bottom-8 rounded px-3 py-1.5 text-xs text-[#7c96bd] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7cb8ff]"
        >
          {t.shell.skipStartup}
        </button>
      </div>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col justify-between bg-[#1d54b8] text-white ${
        stage === 'exiting' ? 'lima-boot-exit' : ''
      }`}
    >
      <div className="flex h-16 w-full items-center justify-between border-b border-white/25 bg-gradient-to-b from-[#0b2f7d] to-[#1443a1] px-8">
        <div className="flex items-center gap-2.5">
          <LimaEmblem className="h-7 w-7" />
          <span className="font-display text-lg font-bold tracking-tight">LIMA OS</span>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center bg-[radial-gradient(ellipse_at_20%_25%,#639bf5_0%,#2d6bd1_45%,#1d54b8_100%)] px-6">
        {mode === 'lock' ? (
          <div className="flex flex-col items-center gap-8 sm:flex-row sm:gap-12">
            <div className="flex flex-col items-center text-center sm:items-end sm:text-right">
              <LimaEmblem className="mb-3 h-16 w-16" />
              <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                LIMA OS
              </h1>
              <p className="mt-2 max-w-xs text-sm text-[#dce8fc]">{t.shell.sessionLocked}</p>
            </div>
            <div className="hidden h-32 w-px bg-gradient-to-b from-transparent via-white/45 to-transparent sm:block" />
            <button
              type="button"
              onClick={onComplete}
              className="group flex items-center gap-4 rounded-lg border border-white/30 bg-white/10 px-6 py-4 text-left transition-all hover:border-white/60 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            >
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border-2 border-white/80 bg-gradient-to-br from-[#89c94f] to-[#3f8a2b] shadow-md">
                <span className="font-display text-xl font-bold text-white">LU</span>
              </div>
              <div>
                <div className="font-display text-lg font-semibold text-white group-hover:underline">
                  LIMA User
                </div>
                <div className="text-xs text-[#dce8fc]">{t.shell.clickToSignIn}</div>
              </div>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <span className="font-display text-4xl font-semibold italic tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.28)] sm:text-5xl">
              {t.shell.welcomeWord}
            </span>
          </div>
        )}
      </div>

      <div className="flex h-14 w-full items-center justify-between border-t border-white/20 bg-gradient-to-b from-[#13429d] to-[#0a2c75] px-8 text-xs text-[#c7daf9]">
        <span>LIMA OS Desktop Environment</span>
        {mode !== 'lock' && (
          <button
            type="button"
            onClick={onComplete}
            className="rounded px-2 py-1 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            {t.shell.continueLabel}
          </button>
        )}
      </div>
    </div>
  );
}
