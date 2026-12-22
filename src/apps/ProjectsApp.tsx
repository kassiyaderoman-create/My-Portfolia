import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  FolderOpen,
  FolderPlus,
  GitBranch,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  Settings,
  Star,
  Upload,
  X,
} from 'lucide-react';
import { GITHUB_PROFILE_URL, GITHUB_USERNAME } from '../data/projects';
import { Translations } from '../i18n/translations';
import {
  fetchGitHubRepos,
  isRepoAlreadyInProjects,
  mapGitHubRepoToProject,
} from '../services/githubService';
import { GitHubRepo, ProjectItem, ProjectStatus } from '../types/os';
import { ProjectsFolderIcon } from '../components/LimaIcons';

interface ProjectsAppProps {
  projects: ProjectItem[];
  draftMode: boolean;
  t: Translations;
  onOpenProjectWindow: (projectId: string) => void;
  onOpenControlPanel: () => void;
  onAddProject: (project: ProjectItem) => void;
  onUpdateProject: (project: ProjectItem) => void;
  onDeleteProject: (projectId: string) => void;
  onImportProjects: (incoming: ProjectItem[]) => number;
}

type ViewMode = 'icons' | 'details';
type FilterMode = 'all' | 'favorites' | 'withLinks' | 'github';

const STATUS_OPTIONS: ProjectStatus[] = ['Active', 'In Development', 'Completed', 'In Review', 'Archived', 'Unknown'];

function createEmptyDraft(): Omit<ProjectItem, 'id' | 'source'> {
  return {
    title: '',
    category: 'Portfolio Project',
    status: 'Active',
    year: String(new Date().getFullYear()),
    summary: '',
    notes: '',
    tags: [],
    liveUrl: '',
    repoUrl: '',
    favorite: false,
  };
}

function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function ProjectsApp({
  projects,
  draftMode,
  t,
  onOpenProjectWindow,
  onOpenControlPanel,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  onImportProjects,
}: ProjectsAppProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('icons');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(projects[0]?.id ?? null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [draft, setDraft] = useState<Omit<ProjectItem, 'id' | 'source'>>(createEmptyDraft);
  const [tagsInput, setTagsInput] = useState('');
  const [notice, setNotice] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // GitHub Sync panel state
  const [githubOpen, setGithubOpen] = useState(false);
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubError, setGithubError] = useState<string | null>(null);
  const [githubRepos, setGithubRepos] = useState<GitHubRepo[]>([]);
  const [selectedRepoIds, setSelectedRepoIds] = useState<number[]>([]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((p) => {
      if (p.category.trim()) set.add(p.category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    projects.forEach((p) => {
      p.tags.forEach((tag) => {
        if (tag.trim()) set.add(tag.trim());
      });
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (filterMode === 'favorites' && !p.favorite) return false;
        if (filterMode === 'withLinks' && !p.liveUrl && !p.repoUrl) return false;
        if (filterMode === 'github' && p.source !== 'github') return false;
        if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
        if (selectedTag !== 'all' && !p.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase())) {
          return false;
        }
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q) ||
          p.tags.some((tag) => tag.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.favorite && !b.favorite) return -1;
        if (!a.favorite && b.favorite) return 1;
        return 0;
      });
  }, [projects, search, filterMode, selectedCategory, selectedTag]);

  const selectedProject = projects.find((p) => p.id === selectedId) ?? null;

  const loadReposFromGithub = async () => {
    setGithubLoading(true);
    setGithubError(null);
    const result = await fetchGitHubRepos(GITHUB_USERNAME);
    setGithubLoading(false);
    if (result.error || !result.data) {
      setGithubError(result.error ?? 'Failed to load repositories.');
      return;
    }
    setGithubRepos(result.data);
    setSelectedRepoIds([]);
  };

  const handleOpenGithubSync = () => {
    setGithubOpen(true);
    if (githubRepos.length === 0 && !githubLoading) {
      void loadReposFromGithub();
    }
  };

  const toggleRepoSelect = (repoId: number) => {
    setSelectedRepoIds((prev) =>
      prev.includes(repoId) ? prev.filter((id) => id !== repoId) : [...prev, repoId],
    );
  };

  const handleImportSelectedRepos = () => {
    const candidates = githubRepos.filter(
      (r) => selectedRepoIds.includes(r.id) && !isRepoAlreadyInProjects(r, projects),
    );
    const mapped = candidates.map(mapGitHubRepoToProject);
    const addedCount = onImportProjects(mapped);
    setSelectedRepoIds([]);
    setGithubOpen(false);
    setNotice({
      kind: 'info',
      text: `Imported ${addedCount} repository record(s) into local drafts.`,
    });
  };

  const startCreate = () => {
    setEditingId(null);
    setDraft(createEmptyDraft());
    setTagsInput('');
    setIsEditorOpen(true);
    setNotice(null);
  };

  const startEdit = (item: ProjectItem) => {
    setEditingId(item.id);
    setDraft({
      title: item.title,
      category: item.category,
      status: item.status,
      year: item.year,
      summary: item.summary,
      notes: item.notes,
      tags: item.tags,
      liveUrl: item.liveUrl ?? '',
      repoUrl: item.repoUrl ?? '',
      favorite: Boolean(item.favorite),
    });
    setTagsInput(item.tags.join(', '));
    setIsEditorOpen(true);
    setNotice(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const title = draft.title.trim();
    if (!title) {
      setNotice({ kind: 'error', text: 'Please enter a project title.' });
      return;
    }

    const parsedTags = tagsInput
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    const existing = editingId ? projects.find((p) => p.id === editingId) : undefined;
    const record: ProjectItem = {
      ...(existing ?? {}),
      id: editingId ?? `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      category: draft.category.trim() || 'Portfolio Project',
      status: draft.status,
      year: draft.year.trim(),
      summary: draft.summary.trim(),
      notes: draft.notes.trim(),
      tags: parsedTags,
      liveUrl: draft.liveUrl ? normalizeUrl(draft.liveUrl) : undefined,
      repoUrl: draft.repoUrl ? normalizeUrl(draft.repoUrl) : undefined,
      favorite: Boolean(draft.favorite),
      source: existing?.source ?? 'draft',
      updatedAt: new Date().toISOString(),
    };

    if (editingId) {
      onUpdateProject(record);
      setNotice({ kind: 'info', text: `Updated local draft "${record.title}".` });
    } else {
      onAddProject(record);
      setSelectedId(record.id);
      setNotice({ kind: 'info', text: `Added local draft "${record.title}".` });
    }
    setIsEditorOpen(false);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(projects, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lima-os-projects.json';
    a.click();
    URL.revokeObjectURL(url);
    setNotice({ kind: 'info', text: `Exported ${projects.length} project(s) as JSON.` });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const valid: ProjectItem[] = [];
      for (const entry of list) {
        if (!entry || typeof entry !== 'object') continue;
        const raw = entry as Record<string, unknown>;
        const title =
          typeof raw.title === 'string'
            ? raw.title.trim()
            : typeof raw.name === 'string'
              ? raw.name.trim()
              : '';
        if (!title) continue;
        const rawStatus = typeof raw.status === 'string' ? raw.status : 'Unknown';
        const status: ProjectStatus = STATUS_OPTIONS.includes(rawStatus as ProjectStatus)
          ? (rawStatus as ProjectStatus)
          : 'Unknown';
        valid.push({
          id:
            typeof raw.id === 'string' && raw.id.trim()
              ? raw.id.trim()
              : `imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title,
          category:
            typeof raw.category === 'string' && raw.category.trim()
              ? raw.category.trim()
              : 'Portfolio Project',
          status,
          year: typeof raw.year === 'string' ? raw.year : '',
          summary: typeof raw.summary === 'string' ? raw.summary : '',
          notes: typeof raw.notes === 'string' ? raw.notes : '',
          tags: Array.isArray(raw.tags)
            ? raw.tags.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            : [],
          liveUrl:
            typeof raw.liveUrl === 'string' && raw.liveUrl.trim()
              ? normalizeUrl(raw.liveUrl)
              : undefined,
          repoUrl:
            typeof raw.repoUrl === 'string' && raw.repoUrl.trim()
              ? normalizeUrl(raw.repoUrl)
              : undefined,
          favorite: Boolean(raw.favorite),
          source: 'draft',
          updatedAt: new Date().toISOString(),
        });
      }
      if (valid.length === 0) {
        setNotice({ kind: 'error', text: 'No valid project records found in JSON file.' });
        return;
      }
      const added = onImportProjects(valid);
      setNotice({ kind: 'info', text: `Imported ${added} project(s) into local drafts.` });
    } catch {
      setNotice({ kind: 'error', text: 'Could not read JSON file.' });
    }
  };

  return (
    <div className="flex h-full flex-col bg-[var(--lima-window-bg)] text-[var(--lima-text)]">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleImportFile}
      />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-2.5 py-2">
        {draftMode ? (
          <>
            <button
              type="button"
              onClick={startCreate}
              className="lima-btn-primary flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs font-medium whitespace-nowrap"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>{t.projects.newProject}</span>
            </button>
            <button
              type="button"
              onClick={handleOpenGithubSync}
              className="lima-btn flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs whitespace-nowrap"
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>{t.projects.syncGithub}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="lima-btn flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{t.projects.importJson}</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onOpenControlPanel}
            className="lima-btn flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs whitespace-nowrap"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>{t.apps.controlpanel}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleExport}
          disabled={projects.length === 0}
          className="lima-btn flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs whitespace-nowrap disabled:opacity-45"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{t.projects.exportJson}</span>
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {allTags.length > 0 && (
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              aria-label="Filter by technology"
              className="max-w-[130px] rounded-[3px] border border-[var(--lima-btn-border)] bg-[var(--lima-window-surface)] py-1 px-1.5 text-xs text-[var(--lima-text)] focus:border-[var(--lima-accent)] focus:outline-none"
            >
              <option value="all">All tech</option>
              {allTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          )}
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lima-text-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.projects.searchPlaceholder}
              aria-label={t.projects.searchPlaceholder}
              className="w-36 sm:w-44 rounded-[3px] border border-[var(--lima-btn-border)] bg-[var(--lima-window-surface)] py-1 pl-7 pr-2 text-xs text-[var(--lima-text)] focus:border-[var(--lima-accent)] focus:outline-none"
            />
          </div>
          <div className="flex items-center rounded-[3px] border border-[var(--lima-btn-border)] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('icons')}
              title="Icons view"
              aria-label="Icons view"
              className={`rounded-[2px] p-1 ${
                viewMode === 'icons'
                  ? 'bg-[var(--lima-accent)] text-white'
                  : 'text-[var(--lima-text-muted)] hover:bg-[var(--lima-accent-soft)]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('details')}
              title="Details view"
              aria-label="Details view"
              className={`rounded-[2px] p-1 ${
                viewMode === 'details'
                  ? 'bg-[var(--lima-accent)] text-white'
                  : 'text-[var(--lima-text-muted)] hover:bg-[var(--lima-accent-soft)]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Address bar */}
      <div className="flex items-center gap-2 border-b border-[var(--lima-divider)] bg-[var(--lima-window-bg)] px-3 py-1.5 text-xs">
        <span className="shrink-0 text-[var(--lima-text-muted)]">Address</span>
        <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-[2px] border border-[var(--lima-btn-border)] bg-white px-2 py-0.5 font-mono text-[11px] text-[var(--lima-text)]">
          <span className="truncate">
            LIMA:\My Projects{selectedCategory !== 'all' ? `\\${selectedCategory}` : ''}
          </span>
        </div>
        <span className="hidden sm:inline shrink-0 text-[11px] text-[var(--lima-text-muted)]">
          {draftMode ? t.shell.draftEditMode : t.shell.publicView}
        </span>
      </div>

      {/* Mode / Notice Banner */}
      {notice ? (
        <div
          className={`flex items-center justify-between border-b px-3 py-1.5 text-xs ${
            notice.kind === 'error'
              ? 'border-[#e2b4b0] bg-[#fdf0ef] text-[#8f2419]'
              : 'border-[var(--lima-divider)] bg-[var(--lima-accent-soft)] text-[var(--lima-text)]'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss"
            className="p-0.5 opacity-75 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="border-b border-[var(--lima-divider)] bg-[#f9f8f3] px-3 py-1 text-[11px] text-[var(--lima-text-muted)]">
          {draftMode ? t.projects.draftModeNotice : t.projects.readOnlyNotice}
        </div>
      )}

      {/* Main Split */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Explorer Pane */}
        <aside className="lima-explorer-pane hidden md:flex w-48 shrink-0 flex-col gap-3 overflow-y-auto p-3">
          <div className="overflow-hidden rounded-[4px] border border-white/60 bg-[var(--lima-explorer-card)] shadow-sm">
            <div className="lima-titlebar-active px-2.5 py-1.5 text-[11px] font-semibold text-white">
              {t.projects.browse}
            </div>
            <div className="flex flex-col p-1.5 text-xs">
              {(
                [
                  { id: 'all', label: `${t.projects.allProjects} (${projects.length})` },
                  { id: 'withLinks', label: `${t.projects.withLinks} (${projects.filter((p) => p.liveUrl || p.repoUrl).length})` },
                  { id: 'github', label: `${t.projects.fromGithub} (${projects.filter((p) => p.source === 'github').length})` },
                  { id: 'favorites', label: `${t.projects.favorites} (${projects.filter((p) => p.favorite).length})` },
                ] as { id: FilterMode; label: string }[]
              ).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setFilterMode(entry.id)}
                  className={`rounded-[2px] px-2 py-1 text-left transition-colors ${
                    filterMode === entry.id
                      ? 'bg-[var(--lima-accent)] font-semibold text-white'
                      : 'text-[var(--lima-text)] hover:bg-[var(--lima-accent-soft)]'
                  }`}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>

          {categories.length > 1 && (
            <div className="overflow-hidden rounded-[4px] border border-white/60 bg-[var(--lima-explorer-card)] shadow-sm">
              <div className="lima-titlebar-active px-2.5 py-1.5 text-[11px] font-semibold text-white">
                {t.projects.categories}
              </div>
              <div className="flex flex-col p-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`rounded-[2px] px-2 py-1 text-left ${
                    selectedCategory === 'all'
                      ? 'bg-[var(--lima-accent)] font-semibold text-white'
                      : 'text-[var(--lima-text)] hover:bg-[var(--lima-accent-soft)]'
                  }`}
                >
                  {t.projects.allCategories}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`truncate rounded-[2px] px-2 py-1 text-left ${
                      selectedCategory === cat
                        ? 'bg-[var(--lima-accent)] font-semibold text-white'
                        : 'text-[var(--lima-text)] hover:bg-[var(--lima-accent-soft)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedProject && (
            <div className="overflow-hidden rounded-[4px] border border-white/60 bg-[var(--lima-explorer-card)] shadow-sm">
              <div className="lima-titlebar-active px-2.5 py-1.5 text-[11px] font-semibold text-white">
                {t.projects.details}
              </div>
              <div className="space-y-1.5 p-2.5 text-[11px] text-[var(--lima-text)]">
                <div className="font-semibold leading-snug">{selectedProject.title}</div>
                <div className="text-[var(--lima-text-muted)]">
                  {[
                    selectedProject.category,
                    selectedProject.status !== 'Unknown' ? selectedProject.status : '',
                    selectedProject.year,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
                {selectedProject.summary && (
                  <p className="line-clamp-4 leading-relaxed text-[var(--lima-text-muted)]">
                    {selectedProject.summary}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => onOpenProjectWindow(selectedProject.id)}
                  className="lima-btn-primary mt-1 flex w-full items-center justify-center gap-1 rounded-[3px] px-2 py-1 text-[11px] font-medium"
                >
                  <FolderOpen className="h-3 w-3" />
                  <span>{t.projects.openWindow}</span>
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* Project Grid / Table */}
        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-white p-4">
          {filtered.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-12 text-center">
              <ProjectsFolderIcon className="h-14 w-14 opacity-70" />
              <div className="text-sm font-semibold text-[var(--lima-text)]">
                {t.projects.noMatches}
              </div>
            </div>
          ) : viewMode === 'icons' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 content-start">
              {filtered.map((project) => {
                const isSelected = selectedId === project.id;
                const hasLinks = Boolean(project.liveUrl || project.repoUrl);
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => setSelectedId(project.id)}
                    onDoubleClick={() => onOpenProjectWindow(project.id)}
                    className={`group relative flex flex-col items-center gap-1.5 rounded-[4px] border p-3 text-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--lima-accent)] ${
                      isSelected
                        ? 'border-[var(--lima-accent)] bg-[var(--lima-accent-soft)]'
                        : 'border-transparent hover:bg-[var(--lima-accent-soft)]/50'
                    }`}
                  >
                    {project.favorite && (
                      <Star className="absolute right-2 top-2 h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-label="Featured" />
                    )}
                    <ProjectsFolderIcon className="h-12 w-12 shrink-0" />
                    <span className="line-clamp-2 text-xs font-semibold leading-snug text-[var(--lima-text)]">
                      {project.title}
                    </span>
                    <span className="text-[11px] text-[var(--lima-text-muted)]">
                      {hasLinks
                        ? project.liveUrl
                          ? 'Website'
                          : 'Repository'
                        : project.source === 'github'
                          ? 'GitHub'
                          : 'Record'}
                      {project.year ? ` · ${project.year}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--lima-divider)] text-[var(--lima-text-muted)]">
                    <th className="py-1.5 pr-3 font-semibold">Name</th>
                    <th className="py-1.5 px-3 font-semibold">Source</th>
                    <th className="py-1.5 px-3 font-semibold">Links</th>
                    <th className="py-1.5 pl-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((project) => {
                    const isSelected = selectedId === project.id;
                    return (
                      <tr
                        key={project.id}
                        onClick={() => setSelectedId(project.id)}
                        onDoubleClick={() => onOpenProjectWindow(project.id)}
                        className={`cursor-pointer border-b border-[#efefef] ${
                          isSelected ? 'bg-[var(--lima-accent-soft)]' : 'hover:bg-[#f6f9fe]'
                        }`}
                      >
                        <td className="py-2 pr-3 font-medium text-[var(--lima-text)]">
                          <div className="flex items-center gap-2">
                            <ProjectsFolderIcon className="h-5 w-5 shrink-0" />
                            <span className="truncate">{project.title}</span>
                          </div>
                        </td>
                        <td className="py-2 px-3 text-[var(--lima-text-muted)] whitespace-nowrap capitalize">
                          {project.source}
                        </td>
                        <td className="py-2 px-3 text-[var(--lima-text-muted)] whitespace-nowrap">
                          {project.liveUrl && project.repoUrl
                            ? 'Live · Repo'
                            : project.liveUrl
                              ? 'Live'
                              : project.repoUrl
                                ? 'Repo'
                                : '—'}
                        </td>
                        <td className="py-2 pl-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenProjectWindow(project.id);
                            }}
                            className="mr-2 font-medium text-[var(--lima-accent)] hover:underline"
                          >
                            {t.shell.open}
                          </button>
                          {draftMode && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                startEdit(project);
                              }}
                              className="text-[var(--lima-text-muted)] hover:underline"
                            >
                              {t.projects.edit}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--lima-divider)] bg-[var(--lima-window-bg)] px-3 py-1 text-[11px] text-[var(--lima-text-muted)]">
        <span className="truncate">
          {filtered.length} {filtered.length === 1 ? t.projects.objectSingular : t.projects.objects}
          {selectedProject ? ` · ${t.projects.selected}: ${selectedProject.title}` : ''}
        </span>
        {selectedProject && (
          <button
            type="button"
            onClick={() => onOpenProjectWindow(selectedProject.id)}
            className="shrink-0 font-medium text-[var(--lima-accent)] hover:underline"
          >
            {t.projects.openWindow}
          </button>
        )}
      </div>

      {/* GitHub Sync Modal */}
      {githubOpen && (
        <div className="fixed inset-0 z-[9650] flex items-center justify-center bg-black/35 p-4">
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[6px] border-2 border-[var(--lima-window-border-outer)] bg-[var(--lima-window-bg)] shadow-2xl">
            <div className="lima-titlebar-active flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-white">
              <span>GitHub Repository Sync — {GITHUB_USERNAME}</span>
              <button
                type="button"
                onClick={() => setGithubOpen(false)}
                aria-label="Close"
                className="rounded p-0.5 hover:bg-white/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-3 py-2 text-xs">
              <a
                href={GITHUB_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--lima-accent)] hover:underline"
              >
                <ExternalLink className="h-3 w-3" />
                <span>{GITHUB_PROFILE_URL}</span>
              </a>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const newIds = githubRepos
                      .filter((r) => !isRepoAlreadyInProjects(r, projects))
                      .map((r) => r.id);
                    setSelectedRepoIds(newIds);
                  }}
                  disabled={githubRepos.length === 0}
                  className="lima-btn rounded-[3px] px-2 py-1 text-[11px] disabled:opacity-45"
                >
                  {t.projects.selectAllNew}
                </button>
                <button
                  type="button"
                  onClick={() => void loadReposFromGithub()}
                  disabled={githubLoading}
                  className="lima-btn inline-flex items-center gap-1 rounded-[3px] px-2 py-1 text-[11px]"
                >
                  <RefreshCw className={`h-3 w-3 ${githubLoading ? 'animate-spin' : ''}`} />
                  <span>{t.projects.refresh}</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-white p-3 text-xs">
              {githubLoading ? (
                <div className="py-12 text-center text-[var(--lima-text-muted)]">
                  {t.projects.loadingGithub}
                </div>
              ) : githubError ? (
                <div className="flex flex-col items-center gap-3 py-10 text-center">
                  <p className="max-w-md text-xs text-[#9c2b1f]">{githubError}</p>
                  <button
                    type="button"
                    onClick={() => void loadReposFromGithub()}
                    className="lima-btn rounded-[3px] px-3 py-1 text-xs"
                  >
                    {t.common.retry}
                  </button>
                </div>
              ) : githubRepos.length === 0 ? (
                <div className="py-12 text-center text-[var(--lima-text-muted)]">
                  {t.projects.noReposFound}
                </div>
              ) : (
                <div className="divide-y divide-[#efefef]">
                  {githubRepos.map((repo) => {
                    const exists = isRepoAlreadyInProjects(repo, projects);
                    const checked = selectedRepoIds.includes(repo.id);
                    return (
                      <label
                        key={repo.id}
                        className={`flex items-start gap-3 py-2.5 px-2 ${
                          exists ? 'opacity-60' : 'cursor-pointer hover:bg-[#f6f9fe]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={exists}
                          checked={checked}
                          onChange={() => toggleRepoSelect(repo.id)}
                          className="mt-1"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[var(--lima-text)]">{repo.name}</span>
                            {exists && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--lima-accent)]">
                                <Check className="h-3 w-3" />
                                {t.projects.alreadyImported}
                              </span>
                            )}
                          </div>
                          {repo.description && (
                            <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--lima-text-muted)]">
                              {repo.description}
                            </p>
                          )}
                          <div className="mt-1 text-[11px] text-[var(--lima-text-muted)]">
                            {[
                              repo.language,
                              `${repo.stargazers_count} stars`,
                              repo.fork ? 'Fork' : 'Source',
                              new Date(repo.updated_at).toLocaleDateString(),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--lima-divider)] bg-[var(--lima-window-bg)] px-3 py-2 text-xs">
              <span className="text-[var(--lima-text-muted)]">
                {selectedRepoIds.length} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGithubOpen(false)}
                  className="lima-btn rounded-[3px] px-3 py-1"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="button"
                  disabled={selectedRepoIds.length === 0}
                  onClick={handleImportSelectedRepos}
                  className="lima-btn-primary rounded-[3px] px-3 py-1 font-medium disabled:opacity-45"
                >
                  {t.projects.importSelected}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-[9650] flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm overflow-hidden rounded-[6px] border-2 border-[var(--lima-window-border-outer)] bg-[var(--lima-window-bg)] shadow-xl">
            <div className="lima-titlebar-active px-3 py-1.5 text-xs font-semibold text-white">
              {t.projects.moveToBin}
            </div>
            <div className="p-4 text-xs leading-relaxed text-[var(--lima-text)]">
              {t.projects.confirmMoveToBin}
            </div>
            <div className="flex justify-end gap-2 px-4 pb-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="lima-btn rounded-[3px] px-3 py-1 text-xs"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProject(confirmDeleteId);
                  if (selectedId === confirmDeleteId) setSelectedId(null);
                  setConfirmDeleteId(null);
                }}
                className="lima-btn-primary rounded-[3px] px-3 py-1 text-xs font-medium"
              >
                {t.projects.moveToBin}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Draft Modal */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-[9650] flex items-center justify-center bg-black/35 p-4">
          <form
            onSubmit={handleSave}
            className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[6px] border-2 border-[var(--lima-window-border-outer)] bg-[var(--lima-window-bg)] shadow-2xl"
          >
            <div className="lima-titlebar-active flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-white">
              <span>{editingId ? t.projects.edit : t.projects.newProject}</span>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                aria-label="Close"
                className="rounded p-0.5 hover:bg-white/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-3 overflow-y-auto bg-white p-4 text-xs">
              <label className="flex flex-col gap-1">
                <span className="font-semibold">Title</span>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                  className="rounded-[2px] border border-[var(--lima-btn-border)] px-2.5 py-1.5 focus:border-[var(--lima-accent)] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="font-semibold">Category</span>
                  <input
                    type="text"
                    value={draft.category}
                    onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
                    className="rounded-[2px] border border-[var(--lima-btn-border)] px-2.5 py-1.5 focus:border-[var(--lima-accent)] focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold">Status</span>
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, status: e.target.value as ProjectStatus }))
                    }
                    className="rounded-[2px] border border-[var(--lima-btn-border)] bg-white px-2 py-1.5 focus:border-[var(--lima-accent)] focus:outline-none"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold">Year</span>
                  <input
                    type="text"
                    value={draft.year}
                    onChange={(e) => setDraft((d) => ({ ...d, year: e.target.value }))}
                    className="rounded-[2px] border border-[var(--lima-btn-border)] px-2.5 py-1.5 font-mono tabular-nums focus:border-[var(--lima-accent)] focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-semibold">{t.projects.description}</span>
                <textarea
                  rows={2}
                  value={draft.summary}
                  onChange={(e) => setDraft((d) => ({ ...d, summary: e.target.value }))}
                  className="rounded-[2px] border border-[var(--lima-btn-border)] px-2.5 py-1.5 focus:border-[var(--lima-accent)] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-semibold">Notes</span>
                <textarea
                  rows={2}
                  value={draft.notes}
                  onChange={(e) => setDraft((d) => ({ ...d, notes: e.target.value }))}
                  className="rounded-[2px] border border-[var(--lima-btn-border)] px-2.5 py-1.5 focus:border-[var(--lima-accent)] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-semibold">{t.projects.technologies} (comma separated)</span>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="rounded-[2px] border border-[var(--lima-btn-border)] px-2.5 py-1.5 focus:border-[var(--lima-accent)] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="font-semibold">Website URL</span>
                  <input
                    type="text"
                    value={draft.liveUrl ?? ''}
                    onChange={(e) => setDraft((d) => ({ ...d, liveUrl: e.target.value }))}
                    placeholder="https://..."
                    className="rounded-[2px] border border-[var(--lima-btn-border)] px-2.5 py-1.5 focus:border-[var(--lima-accent)] focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-semibold">Repository URL</span>
                  <input
                    type="text"
                    value={draft.repoUrl ?? ''}
                    onChange={(e) => setDraft((d) => ({ ...d, repoUrl: e.target.value }))}
                    placeholder="https://github.com/..."
                    className="rounded-[2px] border border-[var(--lima-btn-border)] px-2.5 py-1.5 focus:border-[var(--lima-accent)] focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(draft.favorite)}
                  onChange={(e) => setDraft((d) => ({ ...d, favorite: e.target.checked }))}
                />
                <span>{t.projects.favorite}</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--lima-divider)] bg-[var(--lima-window-bg)] px-4 py-2.5">
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="lima-btn rounded-[3px] px-3 py-1.5 text-xs"
              >
                {t.projects.cancel}
              </button>
              <button
                type="submit"
                className="lima-btn-primary rounded-[3px] px-4 py-1.5 text-xs font-semibold"
              >
                {t.projects.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
