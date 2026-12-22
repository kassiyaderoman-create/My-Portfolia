import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Home, RotateCw } from 'lucide-react';
import { GITHUB_PROFILE_URL } from '../data/projects';
import { ProjectItem } from '../types/os';

interface WebExplorerAppProps {
  initialUrl?: string;
  projects: ProjectItem[];
}

const DEFAULT_HOME = 'https://silverpalaceuzb.vercel.app';

function normalizeAddress(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_HOME;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function WebExplorerApp({ initialUrl, projects }: WebExplorerAppProps) {
  const bookmarks = [
    ...projects
      .filter((p) => p.liveUrl)
      .map((p) => ({ label: p.title, url: p.liveUrl! })),
    { label: 'GitHub Profile', url: GITHUB_PROFILE_URL },
  ];

  const startUrl = initialUrl ? normalizeAddress(initialUrl) : DEFAULT_HOME;
  const [history, setHistory] = useState<string[]>([startUrl]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [addressInput, setAddressInput] = useState(startUrl);
  const [reloadKey, setReloadKey] = useState(0);

  const currentUrl = history[historyIndex];

  useEffect(() => {
    if (!initialUrl) return;
    const normalized = normalizeAddress(initialUrl);
    if (normalized !== history[historyIndex]) {
      setHistory((prev) => [...prev.slice(0, historyIndex + 1), normalized]);
      setHistoryIndex((i) => i + 1);
      setAddressInput(normalized);
    }
    // Only navigate when caller pushes a new initialUrl
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrl]);

  const navigate = (url: string) => {
    const next = normalizeAddress(url);
    setHistory((prev) => [...prev.slice(0, historyIndex + 1), next]);
    setHistoryIndex((i) => i + 1);
    setAddressInput(next);
  };

  const canBack = historyIndex > 0;
  const canForward = historyIndex < history.length - 1;

  const isGithubBlocked = /^https?:\/\/(www\.)?github\.com/i.test(currentUrl);

  return (
    <div className="flex h-full flex-col bg-[var(--lima-window-bg)] text-xs text-[var(--lima-text)]">
      {/* Toolbar */}
      <div className="flex items-center gap-1.5 border-b border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-2.5 py-1.5">
        <button
          type="button"
          disabled={!canBack}
          onClick={() => {
            const next = historyIndex - 1;
            setHistoryIndex(next);
            setAddressInput(history[next]);
          }}
          aria-label="Back"
          className="lima-btn flex h-7 w-7 items-center justify-center rounded-[3px] disabled:opacity-40"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={!canForward}
          onClick={() => {
            const next = historyIndex + 1;
            setHistoryIndex(next);
            setAddressInput(history[next]);
          }}
          aria-label="Forward"
          className="lima-btn flex h-7 w-7 items-center justify-center rounded-[3px] disabled:opacity-40"
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          aria-label="Reload"
          className="lima-btn flex h-7 w-7 items-center justify-center rounded-[3px]"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => navigate(DEFAULT_HOME)}
          aria-label="Home"
          className="lima-btn flex h-7 w-7 items-center justify-center rounded-[3px]"
        >
          <Home className="h-3.5 w-3.5" />
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(addressInput);
          }}
          className="flex min-w-0 flex-1 items-center gap-1.5"
        >
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            aria-label="Address"
            className="min-w-0 flex-1 rounded-[2px] border border-[var(--lima-btn-border)] bg-white px-2.5 py-1 font-mono text-[11px] focus:border-[var(--lima-accent)] focus:outline-none"
          />
          <button
            type="submit"
            className="lima-btn-primary rounded-[3px] px-2.5 py-1 text-xs font-medium"
          >
            Go
          </button>
        </form>

        <a
          href={currentUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Open in new browser tab"
          className="lima-btn flex h-7 items-center gap-1 rounded-[3px] px-2 text-xs whitespace-nowrap"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Open Tab</span>
        </a>
      </div>

      {/* Bookmarks Bar */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[var(--lima-divider)] bg-[var(--lima-window-bg)] px-2.5 py-1">
        {bookmarks.map((bm) => {
          const active = currentUrl === bm.url;
          return (
            <button
              key={bm.url}
              type="button"
              onClick={() => navigate(bm.url)}
              className={`shrink-0 rounded-[2px] px-2 py-0.5 text-[11px] whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[var(--lima-accent)] font-semibold text-white'
                  : 'text-[var(--lima-text)] hover:bg-[var(--lima-accent-soft)]'
              }`}
            >
              {bm.label}
            </button>
          );
        })}
      </div>

      {/* Viewport */}
      <div className="relative flex flex-1 flex-col bg-white">
        {isGithubBlocked ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <h3 className="font-display text-base font-bold text-[var(--lima-text)]">
              GitHub prevents embedded frames
            </h3>
            <p className="max-w-md text-xs leading-relaxed text-[var(--lima-text-muted)]">
              For security, GitHub blocks preview inside embedded browser frames. Open the link in a new tab or use the About Me and My Projects GitHub Sync tools directly inside LIMA OS.
            </p>
            <a
              href={currentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="lima-btn-primary inline-flex items-center gap-1.5 rounded-[3px] px-3.5 py-1.5 text-xs font-medium"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open in New Tab</span>
            </a>
          </div>
        ) : (
          <iframe
            key={`${currentUrl}-${reloadKey}`}
            src={currentUrl}
            title="Web Explorer Preview"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            referrerPolicy="no-referrer"
            className="h-full w-full flex-1 border-0 bg-white"
          />
        )}
      </div>

      {/* Footer note */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--lima-divider)] bg-[var(--lima-window-bg)] px-3 py-1 text-[11px] text-[var(--lima-text-muted)]">
        <span className="truncate font-mono">{currentUrl}</span>
        <span className="shrink-0 hidden sm:inline">Some sites restrict embedded previews.</span>
      </div>
    </div>
  );
}
