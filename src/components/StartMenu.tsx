import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, RotateCcw, Search } from 'lucide-react';
import { ALL_APP_ORDER } from '../data/wallpapers';
import { Translations } from '../i18n/translations';
import { CoreAppId, ProjectItem } from '../types/os';
import { AppIcon, ProjectsFolderIcon } from './LimaIcons';

interface StartMenuProps {
  isOpen: boolean;
  isMobile: boolean;
  taskbarHeight: number;
  hasRecycleItems: boolean;
  projects: ProjectItem[];
  recentApps: CoreAppId[];
  t: Translations;
  pinnedStartApps?: CoreAppId[];
  shortcutNames?: Partial<Record<CoreAppId, string>>;
  onLaunchApp: (appId: CoreAppId) => void;
  onOpenProjectWindow: (projectId: string) => void;
  onClearRecent: () => void;
  onReplayBoot: () => void;
  onLockDesktop: () => void;
  onClose: () => void;
}

export function StartMenu({
  isOpen,
  isMobile,
  taskbarHeight,
  hasRecycleItems,
  projects,
  recentApps,
  t,
  pinnedStartApps,
  shortcutNames,
  onLaunchApp,
  onOpenProjectWindow,
  onClearRecent,
  onReplayBoot,
  onLockDesktop,
  onClose,
}: StartMenuProps) {
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      if (!isMobile) {
        window.setTimeout(() => searchRef.current?.focus(), 40);
      }
    }
  }, [isOpen, isMobile]);

  const appLabel = (id: CoreAppId) => shortcutNames?.[id]?.trim() || t.apps[id];
  const appDesc = (id: CoreAppId) => t.apps[`${id}Desc`];

  const q = query.trim().toLowerCase();

  const matchingApps = useMemo(() => {
    if (!q) return [];
    return ALL_APP_ORDER.filter(
      (id) =>
        appLabel(id).toLowerCase().includes(q) ||
        appDesc(id).toLowerCase().includes(q) ||
        id.toLowerCase().includes(q),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, t]);

  const matchingProjects = useMemo(() => {
    if (!q) return [];
    return projects
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.tags.some((tag) => tag.toLowerCase().includes(q)),
      )
      .slice(0, 6);
  }, [q, projects]);

  if (!isOpen) return null;

  const pinnedIds: CoreAppId[] =
    pinnedStartApps && pinnedStartApps.length > 0
      ? pinnedStartApps
      : ['projects', 'browser', 'pictures', 'media', 'terminal', 'notepad'];
  const systemIds: CoreAppId[] = ['computer', 'controlpanel', 'settings', 'aboutMe', 'about', 'recycle'];

  const handleOpenApp = (id: CoreAppId) => {
    onLaunchApp(id);
    onClose();
  };

  const handleOpenProject = (projectId: string) => {
    onOpenProjectWindow(projectId);
    onClose();
  };

  return (
    <div
      style={{ bottom: `${taskbarHeight}px` }}
      className={`lima-menu-enter fixed left-0 z-[9000] overflow-hidden rounded-tr-[8px] border-[2px] border-b-0 shadow-[0_10px_30px_rgba(4,16,42,0.45)] ${
        isMobile ? 'right-0 rounded-t-[10px]' : 'w-[420px] border-l-0'
      }`}
      data-start-menu="true"
      role="menu"
      aria-label="Start Menu"
    >
      <div
        className="flex flex-col max-h-[75vh]"
        style={{
          borderColor: 'var(--lima-window-border-outer)',
          backgroundColor: 'var(--lima-window-surface)',
        }}
      >
        {/* Header */}
        <div className="lima-titlebar-active flex items-center gap-3 px-4 py-3 text-white shrink-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[5px] border-2 border-white/85 bg-gradient-to-br from-[#89c94f] to-[#3f8a2b] shadow-sm">
            <span className="font-display text-sm font-bold">LU</span>
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-[15px] font-semibold leading-tight drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]">
              LIMA User
            </div>
            <div className="text-[11px] text-white/85">LIMA OS Desktop</div>
          </div>
        </div>

        {/* Body */}
        <div className={`grid min-h-0 flex-1 overflow-y-auto ${isMobile ? 'grid-cols-1' : 'grid-cols-[1.22fr_0.88fr]'}`}>
          <div className="flex flex-col bg-white p-2.5">
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lima-text-muted)]" />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (matchingApps.length > 0) handleOpenApp(matchingApps[0]);
                    else if (matchingProjects.length > 0) handleOpenProject(matchingProjects[0].id);
                  }
                }}
                placeholder={t.shell.searchApps}
                aria-label={t.shell.searchApps}
                className="w-full rounded-[3px] border border-[var(--lima-btn-border)] bg-white py-1.5 pl-8 pr-2 text-xs text-[var(--lima-text)] placeholder:text-[var(--lima-text-muted)] focus:border-[var(--lima-accent)] focus:outline-none"
              />
            </div>

            {q ? (
              <div className="flex flex-col gap-0.5">
                {matchingApps.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleOpenApp(id)}
                    className="group flex w-full items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-left hover:bg-[var(--lima-accent)] hover:text-white"
                  >
                    <AppIcon appId={id} className="h-6 w-6 shrink-0" hasRecycleItems={hasRecycleItems} />
                    <span className="truncate text-xs font-semibold">{appLabel(id)}</span>
                  </button>
                ))}
                {matchingProjects.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleOpenProject(proj.id)}
                    className="group flex w-full items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-left hover:bg-[var(--lima-accent)] hover:text-white"
                  >
                    <ProjectsFolderIcon className="h-6 w-6 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold">{proj.title}</div>
                      <div className="truncate text-[10px] text-[var(--lima-text-muted)] group-hover:text-white/85">
                        {t.apps.projects}
                      </div>
                    </div>
                  </button>
                ))}
                {matchingApps.length === 0 && matchingProjects.length === 0 && (
                  <div className="px-3 py-6 text-center text-xs text-[var(--lima-text-muted)]">
                    {t.shell.noAppMatch}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-0.5">
                  {pinnedIds.map((id) => (
                    <button
                      key={id}
                      type="button"
                      role="menuitem"
                      onClick={() => handleOpenApp(id)}
                      className="group flex w-full items-center gap-2.5 rounded-[3px] px-2.5 py-1.5 text-left transition-colors hover:bg-[var(--lima-accent)] hover:text-white"
                    >
                      <AppIcon appId={id} className="h-7 w-7 shrink-0" hasRecycleItems={hasRecycleItems} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold leading-tight">
                          {appLabel(id)}
                        </div>
                        <div className="truncate text-[10px] text-[var(--lima-text-muted)] group-hover:text-white/85">
                          {id === 'projects' ? `${projects.length} records` : appDesc(id)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {recentApps.length > 0 && (
                  <div className="mt-2 border-t border-[var(--lima-divider)] pt-2">
                    <div className="mb-1 flex items-center justify-between px-2 text-[10px] font-semibold text-[var(--lima-text-muted)]">
                      <span>{t.shell.recentApps}</span>
                      <button
                        type="button"
                        onClick={onClearRecent}
                        className="font-normal hover:underline"
                      >
                        {t.shell.clearRecent}
                      </button>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      {recentApps.slice(0, 4).map((id) => (
                        <button
                          key={id}
                          type="button"
                          role="menuitem"
                          onClick={() => handleOpenApp(id)}
                          className="flex w-full items-center gap-2 rounded-[3px] px-2.5 py-1 text-left text-xs hover:bg-[var(--lima-accent)] hover:text-white"
                        >
                          <AppIcon appId={id} className="h-4 w-4 shrink-0" hasRecycleItems={hasRecycleItems} />
                          <span className="truncate">{appLabel(id)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {!isMobile && (
            <div
              className="flex flex-col gap-0.5 border-l p-2.5"
              style={{
                backgroundColor: 'var(--lima-accent-soft)',
                borderColor: 'var(--lima-divider)',
              }}
            >
              <div className="px-2 pb-1 text-[10px] font-semibold text-[var(--lima-text-muted)]">
                {t.shell.quickShortcuts}
              </div>
              {systemIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="menuitem"
                  onClick={() => handleOpenApp(id)}
                  className="flex w-full items-center gap-2 rounded-[3px] px-2 py-1.5 text-left text-xs font-semibold text-[var(--lima-text)] transition-colors hover:bg-[var(--lima-accent)] hover:text-white"
                >
                  <AppIcon appId={id} className="h-5 w-5 shrink-0" hasRecycleItems={hasRecycleItems} />
                  <span className="truncate">{appLabel(id)}</span>
                </button>
              ))}
              <div className="my-1.5 h-px bg-[var(--lima-divider)]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => handleOpenApp('calculator')}
                className="flex w-full items-center gap-2 rounded-[3px] px-2 py-1.5 text-left text-xs text-[var(--lima-text)] hover:bg-[var(--lima-accent)] hover:text-white"
              >
                <AppIcon appId="calculator" className="h-4 w-4 shrink-0" />
                <span>{appLabel('calculator')}</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="lima-titlebar-active flex items-center justify-end gap-2 px-3 py-2 text-white shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onReplayBoot();
            }}
            className="flex items-center gap-1.5 rounded-[3px] border border-white/30 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.shell.restart}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onLockDesktop();
            }}
            className="flex items-center gap-1.5 rounded-[3px] border border-white/30 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/20"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{t.shell.lock}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
