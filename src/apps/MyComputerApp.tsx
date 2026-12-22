import { useState } from 'react';
import {
  Archive,
  Camera,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  Globe,
  HardDrive,
  Monitor,
  Palette,
  Tag,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import { ArchiveCategory, ArchiveItem, CoreAppId } from '../types/os';
import { estimateStorageUsageBytes } from '../utils/storage';
import { isSafeHttpUrl } from '../firebase/services';
import { AppIcon } from '../components/LimaIcons';

interface MyComputerAppProps {
  projectCount: number;
  pictureCount: number;
  archiveItems?: ArchiveItem[];
  t: Translations;
  onLaunchApp: (appId: CoreAppId) => void;
}

const ARCHIVE_TABS: { id: 'all' | ArchiveCategory; label: string; icon: typeof Archive }[] = [
  { id: 'all', label: 'All Archive', icon: Archive },
  { id: 'project_archive', label: 'Projects', icon: HardDrive },
  { id: 'document', label: 'Documents', icon: FileText },
  { id: 'photography', label: 'Photography', icon: Camera },
  { id: 'creative_work', label: 'Creative', icon: Palette },
  { id: 'release', label: 'Releases', icon: Tag },
  { id: 'resource', label: 'Resources', icon: Download },
];

export function MyComputerApp({
  projectCount,
  pictureCount,
  archiveItems = [],
  t,
  onLaunchApp,
}: MyComputerAppProps) {
  const [archiveTab, setArchiveTab] = useState<'all' | ArchiveCategory>('all');
  const storageKb = (estimateStorageUsageBytes() / 1024).toFixed(1);
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined;
  const deviceMemory =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory
      : undefined;
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  // Strictly public archive items only
  const publicArchive = archiveItems.filter((item) => item.visibility === 'published');
  const visibleArchive =
    archiveTab === 'all'
      ? publicArchive
      : publicArchive.filter((item) => item.category === archiveTab);

  return (
    <div className="flex h-full flex-col bg-[var(--lima-window-bg)] text-xs text-[var(--lima-text)]">
      {/* Address Bar */}
      <div className="flex items-center gap-2 border-b border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-3 py-1.5">
        <span className="text-[var(--lima-text-muted)]">Address</span>
        <div className="flex-1 rounded-[2px] border border-[var(--lima-btn-border)] bg-[var(--lima-window-surface)] px-2 py-0.5 font-mono text-[11px]">
          LIMA:\My Computer{archiveTab !== 'all' ? `\\Archive\\${archiveTab}` : ''}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left pane */}
        <aside className="lima-explorer-pane hidden sm:flex w-48 shrink-0 flex-col gap-3 overflow-y-auto p-3">
          <div className="overflow-hidden rounded-[4px] border border-white/60 bg-[var(--lima-explorer-card)] shadow-sm">
            <div className="lima-titlebar-active px-2.5 py-1.5 text-[11px] font-semibold text-white">
              System Tasks
            </div>
            <div className="flex flex-col p-1.5 text-xs">
              <button
                type="button"
                onClick={() => onLaunchApp('about')}
                className="rounded-[2px] px-2 py-1 text-left hover:bg-[var(--lima-accent-soft)]"
              >
                {t.apps.about}
              </button>
              <button
                type="button"
                onClick={() => onLaunchApp('controlpanel')}
                className="rounded-[2px] px-2 py-1 text-left hover:bg-[var(--lima-accent-soft)]"
              >
                {t.apps.controlpanel}
              </button>
              <button
                type="button"
                onClick={() => onLaunchApp('settings')}
                className="rounded-[2px] px-2 py-1 text-left hover:bg-[var(--lima-accent-soft)]"
              >
                {t.apps.settings}
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-[4px] border border-white/60 bg-[var(--lima-explorer-card)] shadow-sm">
            <div className="lima-titlebar-active px-2.5 py-1.5 text-[11px] font-semibold text-white">
              Device Info
            </div>
            <div className="space-y-1.5 p-2.5 text-[11px] text-[var(--lima-text-muted)]">
              <div className="flex items-center gap-1.5">
                <Monitor className="h-3.5 w-3.5 shrink-0" />
                <span className="font-mono tabular-nums">
                  {window.innerWidth}×{window.innerHeight}
                </span>
              </div>
              {cores && (
                <div className="flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5 shrink-0" />
                  <span>{cores} logical cores</span>
                </div>
              )}
              {deviceMemory && (
                <div className="flex items-center gap-1.5">
                  <HardDrive className="h-3.5 w-3.5 shrink-0" />
                  <span>~{deviceMemory} GB RAM</span>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 shrink-0" />
                <span>{isOnline ? t.common.online : t.common.offline}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Drives & Personal Digital Archive */}
        <div className="flex-1 overflow-y-auto bg-[var(--lima-window-surface)] p-4 space-y-5">
          <section>
            <h3 className="mb-2.5 border-b border-[var(--lima-divider)] pb-1 font-semibold text-[var(--lima-accent)]">
              Folders Stored on This Desktop
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'projects', label: t.apps.projects, meta: `${projectCount} records` },
                  { id: 'pictures', label: t.apps.pictures, meta: `${pictureCount} images` },
                  { id: 'notepad', label: t.apps.notepad, meta: 'Local document' },
                ] as { id: CoreAppId; label: string; meta: string }[]
              ).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onLaunchApp(entry.id)}
                  className="flex items-center gap-3 rounded-[4px] border border-transparent p-2.5 text-left transition-colors hover:border-[var(--lima-divider)] hover:bg-[var(--lima-accent-soft)]/50"
                >
                  <AppIcon appId={entry.id} className="h-10 w-10 shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[var(--lima-text)]">
                      {entry.label}
                    </div>
                    <div className="text-[11px] text-[var(--lima-text-muted)]">{entry.meta}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-2.5 border-b border-[var(--lima-divider)] pb-1 font-semibold text-[var(--lima-accent)]">
              Storage Drives
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onLaunchApp('about')}
                className="flex items-center gap-3 rounded-[4px] border border-transparent p-2.5 text-left transition-colors hover:border-[var(--lima-divider)] hover:bg-[var(--lima-accent-soft)]/50"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-[#7fa7db] bg-[#dce8fc] text-[#1d5bd6]">
                  <HardDrive className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-[var(--lima-text)]">Browser Storage (C:)</div>
                  <div className="font-mono text-[11px] tabular-nums text-[var(--lima-text-muted)]">
                    {storageKb} KB used locally
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onLaunchApp('projects')}
                className="flex items-center gap-3 rounded-[4px] border border-transparent p-2.5 text-left transition-colors hover:border-[var(--lima-divider)] hover:bg-[var(--lima-accent-soft)]/50"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-[#8ba870] bg-[#e6ecd9] text-[#4b612b]">
                  <HardDrive className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-[var(--lima-text)]">Portfolio Data (P:)</div>
                  <div className="text-[11px] text-[var(--lima-text-muted)]">
                    {projectCount} projects · {publicArchive.length} archive items
                  </div>
                </div>
              </button>
            </div>
          </section>

          {/* Personal Digital Archive (Strictly Published Items) */}
          <section>
            <h3 className="mb-2.5 border-b border-[var(--lima-divider)] pb-1 font-semibold text-[var(--lima-accent)]">
              Personal Digital Archive (Published)
            </h3>

            <div className="mb-3 flex flex-wrap gap-1.5">
              {ARCHIVE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = archiveTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setArchiveTab(tab.id)}
                    className={`inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[11px] ${
                      active ? 'lima-btn-primary font-medium' : 'lima-btn'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {visibleArchive.length === 0 ? (
              <div className="rounded-[4px] border border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] p-4 text-[11px] text-[var(--lima-text-muted)]">
                No published archive items in this category yet. Only explicitly published items are shown publicly.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {visibleArchive.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-1.5 rounded-[4px] border border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-[var(--lima-text)]">{item.title}</div>
                      {item.year && (
                        <span className="shrink-0 font-mono text-[10px] text-[var(--lima-text-muted)]">
                          {item.year}
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <p className="text-[11px] leading-relaxed text-[var(--lima-text-muted)]">
                        {item.description}
                      </p>
                    )}
                    <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
                      <span className="text-[10px] capitalize text-[var(--lima-text-muted)]">
                        {item.category.replace('_', ' ')}
                        {item.fileSize ? ` · ${item.fileSize}` : ''}
                      </span>
                      {item.url && isSafeHttpUrl(item.url) && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="lima-btn inline-flex items-center gap-1 rounded-[3px] px-2 py-0.5 text-[10px]"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Open</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h3 className="mb-2.5 border-b border-[var(--lima-divider)] pb-1 font-semibold text-[var(--lima-accent)]">
              Utilities
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['browser', 'media', 'terminal', 'calculator'] as CoreAppId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onLaunchApp(id)}
                  className="flex flex-col items-center gap-1.5 rounded-[4px] border border-transparent p-2.5 text-center transition-colors hover:border-[var(--lima-divider)] hover:bg-[var(--lima-accent-soft)]/50"
                >
                  <AppIcon appId={id} className="h-8 w-8" />
                  <span className="text-[11px] font-medium">{t.apps[`${id}Short`]}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
