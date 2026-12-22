import { useEffect, useState } from 'react';
import { Calendar, Clock, GitBranch, Minus, Music, Pause, Play, Star, X } from 'lucide-react';
import { GITHUB_USERNAME } from '../data/projects';
import { fetchGitHubRepos } from '../services/githubService';
import { GitHubRepo, ProjectItem, WidgetId, WidgetPreference } from '../types/os';

interface DesktopWidgetsProps {
  widgets: Partial<Record<WidgetId, WidgetPreference>>;
  projects: ProjectItem[];
  quickNote: string;
  use24HourClock: boolean;
  onChangeQuickNote: (text: string) => void;
  onUpdateWidget: (id: WidgetId, patch: Partial<WidgetPreference>) => void;
  onOpenProject: (projectId: string) => void;
  onOpenMediaApp: () => void;
}

export const WIDGET_CATALOG: { id: WidgetId; label: string; description: string }[] = [
  { id: 'clock', label: 'Clock', description: 'Live digital desktop clock' },
  { id: 'calendar', label: 'Calendar', description: 'Current month calendar card' },
  { id: 'recentProjects', label: 'Recent Projects', description: 'Quick list of portfolio projects' },
  { id: 'featuredProjects', label: 'Featured Projects', description: 'Highlighted favorite projects' },
  { id: 'githubActivity', label: 'GitHub Activity', description: 'Latest public repo updates' },
  { id: 'quickNotes', label: 'Quick Notes', description: 'Local sticky note synced with Notepad' },
  { id: 'musicControls', label: 'Music Controls', description: 'Shortcut controls for Media Player' },
];

export function DesktopWidgets({
  widgets,
  projects,
  quickNote,
  use24HourClock,
  onChangeQuickNote,
  onUpdateWidget,
  onOpenProject,
  onOpenMediaApp,
}: DesktopWidgetsProps) {
  const [now, setNow] = useState(() => new Date());
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [ghError, setGhError] = useState<string | null>(null);
  const [synthPlaying, setSynthPlaying] = useState(false);

  const anyClock = Boolean(widgets.clock?.enabled);
  const anyGh = Boolean(widgets.githubActivity?.enabled);

  useEffect(() => {
    if (!anyClock) return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [anyClock]);

  useEffect(() => {
    if (!anyGh) return;
    let active = true;
    fetchGitHubRepos(GITHUB_USERNAME).then((res) => {
      if (!active) return;
      if (res.data) {
        setRepos(res.data.slice(0, 4));
        setGhError(null);
      } else {
        setGhError(res.error ?? 'Unavailable');
      }
    });
    return () => {
      active = false;
    };
  }, [anyGh]);

  const startDrag = (id: WidgetId) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button,input,textarea')) return;
    e.stopPropagation();
    const pref = widgets[id] ?? { enabled: true, x: 24, y: 24 };
    const startX = e.clientX;
    const startY = e.clientY;
    const ox = pref.x;
    const oy = pref.y;

    const onMove = (ev: PointerEvent) => {
      const nx = Math.max(8, Math.min(window.innerWidth - 230, ox + ev.clientX - startX));
      const ny = Math.max(8, Math.min(window.innerHeight - 120, oy + ev.clientY - startY));
      onUpdateWidget(id, { x: Math.round(nx), y: Math.round(ny) });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const enabledList = WIDGET_CATALOG.filter((w) => widgets[w.id]?.enabled);
  if (enabledList.length === 0) return null;

  const featured = projects.filter((p) => p.favorite).slice(0, 4);
  const recent = projects.slice(0, 4);
  const calYear = now.getFullYear();
  const calMonth = now.getMonth();
  const firstOffset = new Date(calYear, calMonth, 1).getDay();
  const daysCount = new Date(calYear, calMonth + 1, 0).getDate();

  return (
    <div className="pointer-events-none fixed inset-0 z-[15] hidden md:block">
      {enabledList.map((meta) => {
        const pref = widgets[meta.id] ?? { enabled: true, x: 24, y: 24 };
        return (
          <section
            key={meta.id}
            style={{ left: `${pref.x}px`, top: `${pref.y}px` }}
            aria-label={`${meta.label} widget`}
            className="pointer-events-auto absolute w-56 overflow-hidden rounded-[6px] border border-[var(--lima-window-border-outer)]/70 bg-[var(--lima-window-surface)]/92 text-xs text-[var(--lima-text)] shadow-lg backdrop-blur-sm"
          >
            <div
              onPointerDown={startDrag(meta.id)}
              className="lima-titlebar-active flex cursor-move items-center justify-between gap-2 px-2.5 py-1 text-[11px] font-semibold text-white"
            >
              <span className="truncate">{meta.label}</span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label={`Collapse ${meta.label}`}
                  onClick={() => onUpdateWidget(meta.id, { collapsed: !pref.collapsed })}
                  className="rounded p-0.5 hover:bg-white/20"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Close ${meta.label}`}
                  onClick={() => onUpdateWidget(meta.id, { enabled: false })}
                  className="rounded p-0.5 hover:bg-white/20"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>

            {!pref.collapsed && (
              <div className="p-2.5">
                {meta.id === 'clock' && (
                  <div className="text-center py-1">
                    <div className="flex items-center justify-center gap-1.5 font-mono text-2xl font-semibold tabular-nums">
                      <Clock className="h-4 w-4 text-[var(--lima-accent)]" />
                      {now.toLocaleTimeString([], {
                        hour: use24HourClock ? '2-digit' : 'numeric',
                        minute: '2-digit',
                        hour12: !use24HourClock,
                      })}
                    </div>
                    <div className="mt-1 text-[11px] text-[var(--lima-text-muted)]">
                      {now.toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </div>
                  </div>
                )}

                {meta.id === 'calendar' && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-center gap-1 text-[11px] font-semibold">
                      <Calendar className="h-3 w-3 text-[var(--lima-accent)]" />
                      {now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                    </div>
                    <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] tabular-nums">
                      {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                        <div key={i} className="font-semibold text-[var(--lima-text-muted)]">
                          {d}
                        </div>
                      ))}
                      {Array.from({ length: firstOffset }).map((_, i) => (
                        <div key={`e-${i}`} />
                      ))}
                      {Array.from({ length: daysCount }, (_, i) => i + 1).map((day) => (
                        <div
                          key={day}
                          className={`rounded-[2px] py-0.5 ${
                            day === now.getDate()
                              ? 'bg-[var(--lima-accent)] font-bold text-white'
                              : ''
                          }`}
                        >
                          {day}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {meta.id === 'recentProjects' && (
                  <ul className="space-y-1">
                    {recent.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => onOpenProject(p.id)}
                          className="w-full truncate rounded px-1.5 py-1 text-left hover:bg-[var(--lima-accent-soft)]"
                        >
                          {p.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {meta.id === 'featuredProjects' && (
                  featured.length === 0 ? (
                    <p className="text-[11px] text-[var(--lima-text-muted)]">
                      No featured projects marked yet.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {featured.map((p) => (
                        <li key={p.id}>
                          <button
                            type="button"
                            onClick={() => onOpenProject(p.id)}
                            className="flex w-full items-center gap-1.5 truncate rounded px-1.5 py-1 text-left hover:bg-[var(--lima-accent-soft)]"
                          >
                            <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-500" />
                            <span className="truncate">{p.title}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )
                )}

                {meta.id === 'githubActivity' && (
                  ghError ? (
                    <p className="text-[11px] text-[var(--lima-text-muted)]">{ghError}</p>
                  ) : repos.length === 0 ? (
                    <p className="text-[11px] text-[var(--lima-text-muted)]">Loading repos...</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {repos.map((r) => (
                        <li key={r.id} className="flex items-center justify-between gap-2 text-[11px]">
                          <a
                            href={r.html_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-w-0 items-center gap-1 text-[var(--lima-accent)] hover:underline"
                          >
                            <GitBranch className="h-3 w-3 shrink-0" />
                            <span className="truncate">{r.name}</span>
                          </a>
                          <span className="shrink-0 font-mono text-[10px] text-[var(--lima-text-muted)]">
                            ★{r.stargazers_count}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )
                )}

                {meta.id === 'quickNotes' && (
                  <textarea
                    rows={4}
                    value={quickNote}
                    onChange={(e) => onChangeQuickNote(e.target.value)}
                    placeholder="Type a quick local note..."
                    className="w-full resize-none rounded border border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] p-1.5 text-[11px] focus:outline-none"
                  />
                )}

                {meta.id === 'musicControls' && (
                  <div className="flex flex-col items-center gap-2 py-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium">
                      <Music className="h-3.5 w-3.5 text-[var(--lima-accent)]" />
                      <span>Media Player Deck</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSynthPlaying((p) => !p);
                          onOpenMediaApp();
                        }}
                        className="lima-btn-primary inline-flex items-center gap-1 rounded-[3px] px-3 py-1 text-[11px]"
                      >
                        {synthPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                        <span>Open Player</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
