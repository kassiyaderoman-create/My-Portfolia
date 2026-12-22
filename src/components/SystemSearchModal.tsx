import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  FolderKanban,
  Image as ImageIcon,
  Search,
  Settings,
  Tag,
  X,
} from 'lucide-react';
import { ALL_APP_ORDER, WALLPAPERS } from '../data/wallpapers';
import { Translations } from '../i18n/translations';
import { ArchiveItem, CoreAppId, CustomPicture, ProjectItem } from '../types/os';

interface SystemSearchModalProps {
  isOpen: boolean;
  projects: ProjectItem[];
  archiveItems: ArchiveItem[];
  customPictures: CustomPicture[];
  t: Translations;
  onClose: () => void;
  onLaunchApp: (appId: CoreAppId) => void;
  onOpenProject: (projectId: string) => void;
  onOpenArchiveUrl: (url?: string) => void;
}

interface SearchResult {
  id: string;
  group: 'Application' | 'Project' | 'Public Archive' | 'Category' | 'Public Media' | 'Setting';
  title: string;
  subtitle: string;
  onSelect: () => void;
}

export function SystemSearchModal({
  isOpen,
  projects,
  archiveItems,
  customPictures,
  t,
  onClose,
  onLaunchApp,
  onOpenProject,
  onOpenArchiveUrl,
}: SystemSearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isOpen]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    // Applications
    for (const appId of ALL_APP_ORDER) {
      const title = t.apps[appId];
      const subtitle = t.apps[`${appId}Desc`];
      if (!q || `${title} ${subtitle} ${appId}`.toLowerCase().includes(q)) {
        list.push({
          id: `app-${appId}`,
          group: 'Application',
          title,
          subtitle,
          onSelect: () => onLaunchApp(appId),
        });
      }
    }

    // Projects (public / merged visible only)
    for (const p of projects) {
      if (!q || `${p.title} ${p.category} ${p.summary} ${p.tags.join(' ')}`.toLowerCase().includes(q)) {
        list.push({
          id: `proj-${p.id}`,
          group: 'Project',
          title: p.title,
          subtitle: `${p.category} · ${p.status}`,
          onSelect: () => onOpenProject(p.id),
        });
      }
    }

    // Categories
    const categories = Array.from(new Set(projects.map((p) => p.category).filter(Boolean)));
    for (const cat of categories) {
      if (q && cat.toLowerCase().includes(q)) {
        list.push({
          id: `cat-${cat}`,
          group: 'Category',
          title: cat,
          subtitle: 'Project category — open My Projects',
          onSelect: () => onLaunchApp('projects'),
        });
      }
    }

    // Public Archive items (strictly published only)
    for (const item of archiveItems) {
      if (item.visibility !== 'published') continue;
      if (!q || `${item.title} ${item.description} ${item.category} ${item.tags.join(' ')}`.toLowerCase().includes(q)) {
        list.push({
          id: `arc-${item.id}`,
          group: 'Public Archive',
          title: item.title,
          subtitle: item.description || item.category.replace('_', ' '),
          onSelect: () => onOpenArchiveUrl(item.url),
        });
      }
    }

    // Public Media (built-in wallpapers + local user pictures)
    if (q) {
      for (const wp of WALLPAPERS) {
        if (wp.imageUrl && wp.label.toLowerCase().includes(q)) {
          list.push({
            id: `wp-${wp.id}`,
            group: 'Public Media',
            title: wp.label,
            subtitle: 'Wallpaper in My Pictures',
            onSelect: () => onLaunchApp('pictures'),
          });
        }
      }
      for (const pic of customPictures) {
        if (pic.name.toLowerCase().includes(q)) {
          list.push({
            id: `pic-${pic.id}`,
            group: 'Public Media',
            title: pic.name,
            subtitle: 'Image in My Pictures',
            onSelect: () => onLaunchApp('pictures'),
          });
        }
      }
    }

    // Settings shortcuts
    const settingsEntries = [
      { id: 'set-themes', title: 'Themes & Wallpapers', subtitle: 'Display Properties', app: 'settings' as CoreAppId },
      { id: 'set-widgets', title: 'Desktop Widgets', subtitle: 'Control Panel', app: 'controlpanel' as CoreAppId },
      { id: 'set-lang', title: 'Language (EN / UZ)', subtitle: 'Control Panel', app: 'controlpanel' as CoreAppId },
      { id: 'set-motion', title: 'Reduced Motion & Scaling', subtitle: 'Display Properties', app: 'settings' as CoreAppId },
    ];
    for (const entry of settingsEntries) {
      if (q && `${entry.title} ${entry.subtitle}`.toLowerCase().includes(q)) {
        list.push({
          id: entry.id,
          group: 'Setting',
          title: entry.title,
          subtitle: entry.subtitle,
          onSelect: () => onLaunchApp(entry.app),
        });
      }
    }

    return list.slice(0, 18);
  }, [query, projects, archiveItems, customPictures, t, onLaunchApp, onOpenProject, onOpenArchiveUrl]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const groupIcon = (group: SearchResult['group']) => {
    switch (group) {
      case 'Project':
        return <FolderKanban className="h-4 w-4 text-[var(--lima-accent)]" />;
      case 'Public Archive':
        return <Archive className="h-4 w-4 text-[var(--lima-accent)]" />;
      case 'Category':
        return <Tag className="h-4 w-4 text-[var(--lima-accent)]" />;
      case 'Public Media':
        return <ImageIcon className="h-4 w-4 text-[var(--lima-accent)]" />;
      case 'Setting':
        return <Settings className="h-4 w-4 text-[var(--lima-accent)]" />;
      default:
        return <Search className="h-4 w-4 text-[var(--lima-accent)]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9500] flex items-start justify-center bg-black/45 p-4 pt-16 sm:pt-24"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="System Search"
    >
      <div className="lima-menu-enter w-full max-w-xl overflow-hidden rounded-[8px] border-2 border-[var(--lima-window-border-outer)] bg-[var(--lima-window-surface)] shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-[var(--lima-divider)] px-3.5 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--lima-text-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && results[activeIndex]) {
                e.preventDefault();
                results[activeIndex].onSelect();
                onClose();
              }
            }}
            placeholder="Search apps, projects, categories, public archive, settings..."
            className="flex-1 bg-transparent text-sm text-[var(--lima-text)] placeholder:text-[var(--lima-text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded p-1 text-[var(--lima-text-muted)] hover:bg-[var(--lima-accent-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-1.5">
          {results.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[var(--lima-text-muted)]">
              No public matching results found.
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  item.onSelect();
                  onClose();
                }}
                className={`flex w-full items-center gap-3 rounded-[4px] px-3 py-2 text-left text-xs transition-colors ${
                  idx === activeIndex
                    ? 'bg-[var(--lima-accent)] text-white'
                    : 'text-[var(--lima-text)] hover:bg-[var(--lima-accent-soft)]'
                }`}
              >
                <span className={idx === activeIndex ? 'text-white' : ''}>{groupIcon(item.group)}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{item.title}</div>
                  <div
                    className={`truncate text-[11px] ${
                      idx === activeIndex ? 'text-white/85' : 'text-[var(--lima-text-muted)]'
                    }`}
                  >
                    {item.subtitle}
                  </div>
                </div>
                <span
                  className={`shrink-0 text-[10px] ${
                    idx === activeIndex ? 'text-white/90' : 'text-[var(--lima-text-muted)]'
                  }`}
                >
                  {item.group}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-3.5 py-1.5 text-[10px] text-[var(--lima-text-muted)]">
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
          <span>Public index only</span>
        </div>
      </div>
    </div>
  );
}
