import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Database,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteCategoryAdmin,
  deleteProjectPermanentAdmin,
  isSafeHttpUrl,
  migrateCuratedProjectsToFirestore,
  restoreProjectAdmin,
  sanitizeId,
  saveCategoryAdmin,
  softDeleteProjectAdmin,
  upsertProjectAdmin,
} from '../../firebase/services';
import { CategoryDoc, FirestoreProject, ProjectVisibility } from '../../firebase/types';
import {
  ProjectDownloadItem,
  ProjectScreenshot,
  ProjectStatus,
  ProjectVersionEntry,
} from '../../types/os';

interface ProjectsSectionProps {
  projects: FirestoreProject[];
  categories: CategoryDoc[];
  onRefresh: () => Promise<void>;
}

const STATUS_OPTIONS: ProjectStatus[] = [
  'Active',
  'In Development',
  'Completed',
  'In Review',
  'Archived',
  'Unknown',
];

const VISIBILITY_OPTIONS: ProjectVisibility[] = ['published', 'draft', 'private'];

type FilterTab = 'all' | 'published' | 'draft' | 'private' | 'deleted';

interface EditorState {
  isNew: boolean;
  existing?: FirestoreProject;
  id: string;
  title: string;
  category: string;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  featured: boolean;
  order: number;
  year: string;
  summary: string;
  notes: string;
  tagsText: string;
  liveUrl: string;
  repoUrl: string;
  coverUrl: string;
  screenshots: ProjectScreenshot[];
  versionHistory: ProjectVersionEntry[];
  downloads: ProjectDownloadItem[];
}

function emptyEditor(nextOrder: number, defaultCategory: string): EditorState {
  return {
    isNew: true,
    id: '',
    title: '',
    category: defaultCategory,
    status: 'In Development',
    visibility: 'draft',
    featured: false,
    order: nextOrder,
    year: new Date().getFullYear().toString(),
    summary: '',
    notes: '',
    tagsText: '',
    liveUrl: '',
    repoUrl: '',
    coverUrl: '',
    screenshots: [],
    versionHistory: [],
    downloads: [],
  };
}

function projectToEditor(p: FirestoreProject): EditorState {
  return {
    isNew: false,
    existing: p,
    id: p.id,
    title: p.title,
    category: p.category,
    status: p.status,
    visibility: p.visibility,
    featured: p.featured,
    order: p.order,
    year: p.year ?? '',
    summary: p.summary ?? '',
    notes: p.notes ?? '',
    tagsText: (p.tags ?? []).join(', '),
    liveUrl: p.liveUrl ?? '',
    repoUrl: p.repoUrl ?? '',
    coverUrl: p.coverUrl ?? '',
    screenshots: [...(p.screenshots ?? [])],
    versionHistory: [...(p.versionHistory ?? [])],
    downloads: [...(p.downloads ?? [])],
  };
}

export function ProjectsSection({ projects, categories, onRefresh }: ProjectsSectionProps) {
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'order' | 'title' | 'updated'>('order');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [savingEditor, setSavingEditor] = useState(false);

  const [showCategories, setShowCategories] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const [confirmPermanentDelete, setConfirmPermanentDelete] = useState<FirestoreProject | null>(
    null,
  );

  const knownCategories = useMemo(() => {
    const names = new Set<string>(categories.map((c) => c.name));
    for (const p of projects) {
      if (p.category) names.add(p.category);
    }
    return Array.from(names).sort();
  }, [categories, projects]);

  const counts = useMemo(() => {
    const live = projects.filter((p) => !p.deleted);
    return {
      all: live.length,
      published: live.filter((p) => p.visibility === 'published').length,
      draft: live.filter((p) => p.visibility === 'draft').length,
      private: live.filter((p) => p.visibility === 'private').length,
      deleted: projects.filter((p) => p.deleted).length,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = projects.filter((p) => {
      if (filterTab === 'deleted') return p.deleted;
      if (p.deleted) return false;
      if (filterTab !== 'all' && p.visibility !== filterTab) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.category} ${(p.tags ?? []).join(' ')} ${p.summary ?? ''}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    if (sortBy === 'title') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'updated') {
      list = [...list].sort(
        (a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0),
      );
    } else {
      list = [...list].sort((a, b) => a.order - b.order);
    }
    return list;
  }, [projects, filterTab, categoryFilter, searchQuery, sortBy]);

  const handleMigrate = async () => {
    setBusyId('__migrate__');
    setFeedback(null);
    try {
      const res = await migrateCuratedProjectsToFirestore();
      setFeedback({
        kind: 'ok',
        text: `Migration complete: ${res.created} created, ${res.skipped} already existed.`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Migration failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleVisibility = async (p: FirestoreProject) => {
    setBusyId(p.id);
    setFeedback(null);
    const nextVis: ProjectVisibility = p.visibility === 'published' ? 'draft' : 'published';
    try {
      await upsertProjectAdmin({
        ...p,
        visibility: nextVis,
        isNew: false,
        existingCreatedBy: p.createdBy,
        existingCreatedAt: p.createdAt,
      });
      setFeedback({ kind: 'ok', text: `"${p.title}" is now ${nextVis}.` });
      await onRefresh();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleFeatured = async (p: FirestoreProject) => {
    setBusyId(p.id);
    try {
      await upsertProjectAdmin({
        ...p,
        featured: !p.featured,
        isNew: false,
        existingCreatedBy: p.createdBy,
        existingCreatedAt: p.createdAt,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (p: FirestoreProject, direction: -1 | 1) => {
    const idx = filteredProjects.findIndex((x) => x.id === p.id);
    const target = filteredProjects[idx + direction];
    if (!target) return;
    setBusyId(p.id);
    try {
      await upsertProjectAdmin({
        ...p,
        order: target.order,
        isNew: false,
        existingCreatedBy: p.createdBy,
        existingCreatedAt: p.createdAt,
      });
      await upsertProjectAdmin({
        ...target,
        order: p.order,
        isNew: false,
        existingCreatedBy: target.createdBy,
        existingCreatedAt: target.createdAt,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Reorder failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleSoftDelete = async (p: FirestoreProject) => {
    setBusyId(p.id);
    try {
      await softDeleteProjectAdmin(p);
      setFeedback({ kind: 'ok', text: `Moved "${p.title}" to deleted items.` });
      await onRefresh();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (p: FirestoreProject) => {
    setBusyId(p.id);
    try {
      await restoreProjectAdmin(p);
      setFeedback({ kind: 'ok', text: `Restored "${p.title}" as draft.` });
      await onRefresh();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Restore failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handlePermanentDelete = async () => {
    if (!confirmPermanentDelete) return;
    const target = confirmPermanentDelete;
    setConfirmPermanentDelete(null);
    setBusyId(target.id);
    try {
      await deleteProjectPermanentAdmin(target.id, target.title);
      setFeedback({ kind: 'ok', text: `Permanently deleted "${target.title}".` });
      await onRefresh();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    const title = editor.title.trim();
    if (!title) {
      setFeedback({ kind: 'err', text: 'Project title is required.' });
      return;
    }

    for (const [label, url] of [
      ['Live URL', editor.liveUrl],
      ['Repository URL', editor.repoUrl],
      ['Cover URL', editor.coverUrl],
    ] as const) {
      if (url.trim() && !isSafeHttpUrl(url.trim())) {
        setFeedback({ kind: 'err', text: `${label} must start with http:// or https://.` });
        return;
      }
    }

    const cleanScreenshots = editor.screenshots.filter(
      (s) => s.url.trim() && isSafeHttpUrl(s.url.trim()),
    );
    const cleanDownloads = editor.downloads.filter(
      (d) => d.label.trim() && d.url.trim() && isSafeHttpUrl(d.url.trim()),
    );
    const cleanVersions = editor.versionHistory.filter((v) => v.version.trim());
    const tags = editor.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 20);

    setSavingEditor(true);
    setFeedback(null);
    try {
      const id = editor.isNew ? sanitizeId(editor.id || title) : editor.id;
      await upsertProjectAdmin({
        id,
        title,
        category: editor.category.trim() || 'Portfolio Project',
        status: editor.status,
        visibility: editor.visibility,
        featured: editor.featured,
        order: Number(editor.order) || 0,
        year: editor.year.trim(),
        summary: editor.summary.trim(),
        notes: editor.notes.trim(),
        tags,
        liveUrl: editor.liveUrl.trim(),
        repoUrl: editor.repoUrl.trim(),
        coverUrl: editor.coverUrl.trim(),
        screenshots: cleanScreenshots,
        versionHistory: cleanVersions,
        downloads: cleanDownloads,
        githubRepoId: editor.existing?.githubRepoId ?? null,
        githubLanguage: editor.existing?.githubLanguage ?? null,
        githubStars: editor.existing?.githubStars ?? null,
        source: editor.isNew ? 'manual' : editor.existing?.source ?? 'manual',
        deleted: editor.existing?.deleted ?? false,
        deletedAt: editor.existing?.deletedAt ?? null,
        isNew: editor.isNew,
        existingCreatedBy: editor.existing?.createdBy,
        existingCreatedAt: editor.existing?.createdAt,
      });
      setEditor(null);
      setFeedback({
        kind: 'ok',
        text: editor.isNew ? `Created "${title}".` : `Saved changes to "${title}".`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSavingEditor(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCategoryName.trim();
    if (!name) return;
    try {
      await saveCategoryAdmin(name, categories.length);
      setNewCategoryName('');
      await onRefresh();
    } catch (err) {
      setFeedback({ kind: 'err', text: err instanceof Error ? err.message : 'Failed to add category.' });
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
          {(
            [
              ['all', `All (${counts.all})`],
              ['published', `Published (${counts.published})`],
              ['draft', `Drafts (${counts.draft})`],
              ['private', `Private (${counts.private})`],
              ['deleted', `Deleted (${counts.deleted})`],
            ] as [FilterTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilterTab(id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                filterTab === id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCategories((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Categories</span>
          </button>
          <button
            type="button"
            disabled={busyId === '__migrate__'}
            onClick={() => void handleMigrate()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <Database className="h-3.5 w-3.5" />
            <span>{busyId === '__migrate__' ? 'Migrating...' : 'Migrate 14 Curated'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setEditor(
                emptyEditor(
                  projects.reduce((max, p) => Math.max(max, p.order), -1) + 1,
                  knownCategories[0] || 'Portfolio Project',
                ),
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-xs ${
            feedback.kind === 'ok'
              ? 'border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200'
              : 'border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Categories Drawer */}
      {showCategories && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Manage Project Categories</h2>
            <button type="button" onClick={() => setShowCategories(false)} className="text-xs text-slate-500 hover:underline">
              Close
            </button>
          </div>
          <form onSubmit={(e) => void handleAddCategory(e)} className="flex gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category name"
              className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              Add Category
            </button>
          </form>
          {categories.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No custom categories saved yet. Categories typed directly on projects are still supported.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {categories.map((cat) => (
                <li key={cat.id} className="flex items-center justify-between py-2">
                  <span className="font-medium">{cat.name}</span>
                  <button
                    type="button"
                    onClick={() => void deleteCategoryAdmin(cat.id, cat.name).then(onRefresh)}
                    className="text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, category, or tag..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
        >
          <option value="all">All categories</option>
          {knownCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'order' | 'title' | 'updated')}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
        >
          <option value="order">Sort: Display Order</option>
          <option value="title">Sort: Title (A–Z)</option>
          <option value="updated">Sort: Recently Updated</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {filteredProjects.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No projects match this filter. Click &ldquo;Migrate 14 Curated&rdquo; to seed the initial portfolio or create a new project.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="px-3 py-2.5 font-semibold">Order</th>
                <th className="px-3 py-2.5 font-semibold">Project</th>
                <th className="px-3 py-2.5 font-semibold">Category</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold">Visibility</th>
                <th className="px-3 py-2.5 font-semibold">Source</th>
                <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredProjects.map((p, idx) => (
                <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2.5 font-mono tabular-nums text-slate-500">
                    <div className="flex items-center gap-1">
                      <span>{idx + 1}</span>
                      {sortBy === 'order' && !p.deleted && (
                        <div className="flex flex-col">
                          <button
                            type="button"
                            disabled={idx === 0 || busyId === p.id}
                            onClick={() => void handleMove(p, -1)}
                            aria-label={`Move ${p.title} up`}
                            className="text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === filteredProjects.length - 1 || busyId === p.id}
                            onClick={() => void handleMove(p, 1)}
                            aria-label={`Move ${p.title} down`}
                            className="text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      {p.coverUrl && isSafeHttpUrl(p.coverUrl) && (
                        <img
                          src={p.coverUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-8 w-12 shrink-0 rounded object-cover border border-slate-200 dark:border-slate-700"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[240px]">
                          {p.title}
                        </div>
                        {p.liveUrl && (
                          <div className="truncate font-mono text-[10px] text-slate-500 max-w-[240px]">
                            {p.liveUrl}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{p.category}</td>
                  <td className="px-3 py-2.5">{p.status}</td>
                  <td className="px-3 py-2.5 capitalize font-medium">
                    <span
                      className={
                        p.visibility === 'published'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : p.visibility === 'private'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }
                    >
                      {p.visibility}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 capitalize text-slate-500">{p.source}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      {!p.deleted ? (
                        <>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleToggleFeatured(p)}
                            title={p.featured ? 'Unmark featured' : 'Mark featured'}
                            className="rounded p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                p.featured ? 'fill-amber-400 text-amber-500' : 'text-slate-400'
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleToggleVisibility(p)}
                            title={p.visibility === 'published' ? 'Unpublish' : 'Publish'}
                            className="rounded p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            {p.visibility === 'published' ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditor(projectToEditor(p))}
                            title="Edit project"
                            className="rounded p-1.5 text-blue-600 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleSoftDelete(p)}
                            title="Move to deleted"
                            className="rounded p-1.5 text-red-600 dark:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => void handleRestore(p)}
                            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Restore</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => setConfirmPermanentDelete(p)}
                            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Delete Forever</span>
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Permanent Delete Confirm */}
      {confirmPermanentDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xl space-y-4">
            <h3 className="font-display text-base font-bold">Delete Forever?</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Permanently delete <strong>{confirmPermanentDelete.title}</strong> from Firestore? This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmPermanentDelete(null)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handlePermanentDelete()}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {editor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(e) => void handleSaveEditor(e)}
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
              <h3 className="font-display text-base font-bold">
                {editor.isNew ? 'Create Project' : `Edit: ${editor.existing?.title}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditor(null)}
                aria-label="Close editor"
                className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium">Title *</span>
                  <input
                    required
                    type="text"
                    value={editor.title}
                    onChange={(e) => setEditor((s) => s && { ...s, title: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium">Category</span>
                  <input
                    list="lima-cat-list"
                    type="text"
                    value={editor.category}
                    onChange={(e) => setEditor((s) => s && { ...s, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
                  />
                  <datalist id="lima-cat-list">
                    {knownCategories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium">Status</span>
                  <select
                    value={editor.status}
                    onChange={(e) =>
                      setEditor((s) => s && { ...s, status: e.target.value as ProjectStatus })
                    }
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium">Visibility</span>
                  <select
                    value={editor.visibility}
                    onChange={(e) =>
                      setEditor(
                        (s) => s && { ...s, visibility: e.target.value as ProjectVisibility },
                      )
                    }
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 capitalize"
                  >
                    {VISIBILITY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-medium">Year</span>
                  <input
                    type="text"
                    value={editor.year}
                    onChange={(e) => setEditor((s) => s && { ...s, year: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium">Order</span>
                  <input
                    type="number"
                    value={editor.order}
                    onChange={(e) =>
                      setEditor((s) => s && { ...s, order: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono"
                  />
                </label>
              </div>

              <label className="inline-flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={editor.featured}
                  onChange={(e) => setEditor((s) => s && { ...s, featured: e.target.checked })}
                />
                <span>Featured project</span>
              </label>

              <label className="block space-y-1">
                <span className="font-medium">Summary</span>
                <textarea
                  rows={2}
                  value={editor.summary}
                  onChange={(e) => setEditor((s) => s && { ...s, summary: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-medium">Detailed Notes</span>
                <textarea
                  rows={3}
                  value={editor.notes}
                  onChange={(e) => setEditor((s) => s && { ...s, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-medium">Technologies / Tags (comma-separated)</span>
                <input
                  type="text"
                  value={editor.tagsText}
                  onChange={(e) => setEditor((s) => s && { ...s, tagsText: e.target.value })}
                  placeholder="React, TypeScript, Tailwind"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="font-medium">Live Website URL</span>
                  <input
                    type="url"
                    value={editor.liveUrl}
                    onChange={(e) => setEditor((s) => s && { ...s, liveUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium">GitHub Repo URL</span>
                  <input
                    type="url"
                    value={editor.repoUrl}
                    onChange={(e) => setEditor((s) => s && { ...s, repoUrl: e.target.value })}
                    placeholder="https://github.com/..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium">Cover Image URL</span>
                  <input
                    type="url"
                    value={editor.coverUrl}
                    onChange={(e) => setEditor((s) => s && { ...s, coverUrl: e.target.value })}
                    placeholder="Paste Media Manager URL"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono"
                  />
                </label>
              </div>

              {/* Screenshots Editor */}
              <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Screenshot Gallery ({editor.screenshots.length}/12)</span>
                  <button
                    type="button"
                    disabled={editor.screenshots.length >= 12}
                    onClick={() =>
                      setEditor(
                        (s) =>
                          s && { ...s, screenshots: [...s.screenshots, { label: '', url: '' }] },
                      )
                    }
                    className="text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-40"
                  >
                    + Add screenshot
                  </button>
                </div>
                {editor.screenshots.map((shot, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Caption"
                      value={shot.label}
                      onChange={(e) =>
                        setEditor(
                          (s) =>
                            s && {
                              ...s,
                              screenshots: s.screenshots.map((x, idx) =>
                                idx === i ? { ...x, label: e.target.value } : x,
                              ),
                            },
                        )
                      }
                      className="w-40 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1"
                    />
                    <input
                      type="url"
                      placeholder="https://..."
                      value={shot.url}
                      onChange={(e) =>
                        setEditor(
                          (s) =>
                            s && {
                              ...s,
                              screenshots: s.screenshots.map((x, idx) =>
                                idx === i ? { ...x, url: e.target.value } : x,
                              ),
                            },
                        )
                      }
                      className="flex-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditor(
                          (s) =>
                            s && {
                              ...s,
                              screenshots: s.screenshots.filter((_, idx) => idx !== i),
                            },
                        )
                      }
                      className="text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              {/* Version History Editor */}
              <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Version History ({editor.versionHistory.length}/25)</span>
                  <button
                    type="button"
                    disabled={editor.versionHistory.length >= 25}
                    onClick={() =>
                      setEditor(
                        (s) =>
                          s && {
                            ...s,
                            versionHistory: [
                              ...s.versionHistory,
                              { version: '', date: new Date().toISOString().slice(0, 10), notes: '' },
                            ],
                          },
                      )
                    }
                    className="text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-40"
                  >
                    + Add version
                  </button>
                </div>
                {editor.versionHistory.map((v, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      placeholder="1.0.0"
                      value={v.version}
                      onChange={(e) =>
                        setEditor(
                          (s) =>
                            s && {
                              ...s,
                              versionHistory: s.versionHistory.map((x, idx) =>
                                idx === i ? { ...x, version: e.target.value } : x,
                              ),
                            },
                        )
                      }
                      className="w-24 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono"
                    />
                    <input
                      type="date"
                      value={v.date}
                      onChange={(e) =>
                        setEditor(
                          (s) =>
                            s && {
                              ...s,
                              versionHistory: s.versionHistory.map((x, idx) =>
                                idx === i ? { ...x, date: e.target.value } : x,
                              ),
                            },
                        )
                      }
                      className="w-36 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Release notes"
                      value={v.notes}
                      onChange={(e) =>
                        setEditor(
                          (s) =>
                            s && {
                              ...s,
                              versionHistory: s.versionHistory.map((x, idx) =>
                                idx === i ? { ...x, notes: e.target.value } : x,
                              ),
                            },
                        )
                      }
                      className="flex-1 min-w-[140px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditor(
                          (s) =>
                            s && {
                              ...s,
                              versionHistory: s.versionHistory.filter((_, idx) => idx !== i),
                            },
                        )
                      }
                      className="text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              {/* Downloads Editor */}
              <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Downloadable Files / ZIPs ({editor.downloads.length}/10)</span>
                  <button
                    type="button"
                    disabled={editor.downloads.length >= 10}
                    onClick={() =>
                      setEditor(
                        (s) =>
                          s && {
                            ...s,
                            downloads: [...s.downloads, { label: '', url: '', size: '' }],
                          },
                      )
                    }
                    className="text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-40"
                  >
                    + Add download
                  </button>
                </div>
                {editor.downloads.map((d, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      placeholder="Label (e.g. Source ZIP)"
                      value={d.label}
                      onChange={(e) =>
                        setEditor(
                          (s) =>
                            s && {
                              ...s,
                              downloads: s.downloads.map((x, idx) =>
                                idx === i ? { ...x, label: e.target.value } : x,
                              ),
                            },
                        )
                      }
                      className="w-40 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1"
                    />
                    <input
                      type="url"
                      placeholder="https://..."
                      value={d.url}
                      onChange={(e) =>
                        setEditor(
                          (s) =>
                            s && {
                              ...s,
                              downloads: s.downloads.map((x, idx) =>
                                idx === i ? { ...x, url: e.target.value } : x,
                              ),
                            },
                        )
                      }
                      className="flex-1 min-w-[160px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono"
                    />
                    <input
                      type="text"
                      placeholder="Size"
                      value={d.size ?? ''}
                      onChange={(e) =>
                        setEditor(
                          (s) =>
                            s && {
                              ...s,
                              downloads: s.downloads.map((x, idx) =>
                                idx === i ? { ...x, size: e.target.value } : x,
                              ),
                            },
                        )
                      }
                      className="w-20 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditor(
                          (s) =>
                            s && {
                              ...s,
                              downloads: s.downloads.filter((_, idx) => idx !== i),
                            },
                        )
                      }
                      className="text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800 px-5 py-3">
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEditor}
                className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {savingEditor ? 'Saving...' : editor.isNew ? 'Create Project' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
