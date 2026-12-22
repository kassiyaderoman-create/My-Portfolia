import { useState } from 'react';
import { Bell, Plus, Trash2 } from 'lucide-react';
import {
  createNotificationAdmin,
  deleteArchiveItemAdmin,
  deleteNotificationAdmin,
  upsertArchiveItemAdmin,
} from '../../firebase/services';
import {
  ArchiveItemDoc,
  FirestoreProject,
  NotificationDoc,
} from '../../firebase/types';

interface ArchiveManagerSectionProps {
  items: ArchiveItemDoc[];
  onRefresh: () => Promise<void>;
}

const ARCHIVE_CATEGORIES: { value: ArchiveItemDoc['category']; label: string }[] = [
  { value: 'project_archive', label: 'Project Archive' },
  { value: 'document', label: 'Document' },
  { value: 'photography', label: 'Photography' },
  { value: 'creative_work', label: 'Creative Work' },
  { value: 'release', label: 'Historical Release' },
  { value: 'resource', label: 'Downloadable Resource' },
];

export function ArchiveManagerSection({ items, onRefresh }: ArchiveManagerSectionProps) {
  const [editing, setEditing] = useState<ArchiveItemDoc | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ArchiveItemDoc['category']>('document');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [year, setYear] = useState('');
  const [fileSize, setFileSize] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [visibility, setVisibility] = useState<'published' | 'private'>('private');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const resetForm = () => {
    setEditing(null);
    setTitle('');
    setCategory('document');
    setDescription('');
    setUrl('');
    setYear('');
    setFileSize('');
    setTagsRaw('');
    setVisibility('private');
  };

  const loadIntoForm = (item: ArchiveItemDoc) => {
    setEditing(item);
    setTitle(item.title);
    setCategory(item.category);
    setDescription(item.description);
    setUrl(item.url ?? '');
    setYear(item.year ?? '');
    setFileSize(item.fileSize ?? '');
    setTagsRaw((item.tags ?? []).join(', '));
    setVisibility(item.visibility);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setMsg(null);
    try {
      await upsertArchiveItemAdmin({
        id: editing?.id,
        title,
        category,
        description,
        url,
        year,
        fileSize,
        tags: tagsRaw
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        visibility,
        existingCreatedBy: editing?.createdBy,
        existingCreatedAt: editing?.createdAt,
      });
      setMsg(editing ? 'Updated archive item.' : 'Created archive item.');
      resetForm();
      await onRefresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: ArchiveItemDoc) => {
    try {
      await deleteArchiveItemAdmin(item.id, item.title);
      if (editing?.id === item.id) resetForm();
      await onRefresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 text-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            {editing ? `Edit Archive Item: ${editing.title}` : 'Add Digital Archive Entry'}
          </h2>
          {editing && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <label className="space-y-1">
            <span className="font-medium">Title</span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ArchiveItemDoc['category'])}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            >
              {ARCHIVE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium">Visibility</span>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as 'published' | 'private')}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            >
              <option value="private">Private (admin only)</option>
              <option value="published">Published (shown in My Computer)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium">Resource URL (https://)</span>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium">Year</span>
            <input
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="2025"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium">File Size (optional)</span>
            <input
              value={fileSize}
              onChange={(e) => setFileSize(e.target.value)}
              placeholder="2.4 MB"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="font-medium">Description</span>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-medium">Tags (comma separated)</span>
          <input
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="archive, design, pdf"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
          />
        </label>

        {msg && (
          <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-3 py-2 text-blue-800 dark:text-blue-200">
            {msg}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Entry'}</span>
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {items.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No archive entries yet. Add items above to publish them to My Computer.
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="px-4 py-2.5 font-semibold">Title</th>
                <th className="px-4 py-2.5 font-semibold">Category</th>
                <th className="px-4 py-2.5 font-semibold">Year</th>
                <th className="px-4 py-2.5 font-semibold">Visibility</th>
                <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2.5 font-medium">{item.title}</td>
                  <td className="px-4 py-2.5 capitalize text-slate-500">
                    {item.category.replace('_', ' ')}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">{item.year || '—'}</td>
                  <td className="px-4 py-2.5 capitalize">
                    <span
                      className={
                        item.visibility === 'published'
                          ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                          : 'text-slate-500'
                      }
                    >
                      {item.visibility}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => loadIntoForm(item)}
                      className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      className="text-red-600 dark:text-red-400 hover:underline inline-flex items-center gap-0.5"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

interface NotificationsManagerSectionProps {
  notifications: NotificationDoc[];
  projects: FirestoreProject[];
  onRefresh: () => Promise<void>;
}

export function NotificationsManagerSection({
  notifications,
  projects,
  onRefresh,
}: NotificationsManagerSectionProps) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [kind, setKind] = useState<NotificationDoc['kind']>('update');
  const [audience, setAudience] = useState<NotificationDoc['audience']>('public');
  const [projectId, setProjectId] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      await createNotificationAdmin({
        title,
        message,
        kind,
        audience,
        projectId: projectId || undefined,
      });
      setTitle('');
      setMessage('');
      setProjectId('');
      setStatusMsg(`Published ${audience} notification.`);
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to create notification.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => void handleCreate(e)}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 text-xs"
      >
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-sm font-semibold">Publish Announcement or Admin Alert</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1 sm:col-span-2">
            <span className="font-medium">Title</span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="New project published..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium">Kind</span>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as NotificationDoc['kind'])}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            >
              <option value="published">Newly Published</option>
              <option value="update">Update</option>
              <option value="download">Download</option>
              <option value="system">System Message</option>
              <option value="admin">Admin Notice</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium">Audience</span>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as NotificationDoc['audience'])}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            >
              <option value="public">Public (desktop bell)</option>
              <option value="admin">Admin only (isolated)</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1 sm:col-span-2">
            <span className="font-medium">Message</span>
            <textarea
              required
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium">Link to Project (optional)</span>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5"
            >
              <option value="">None</option>
              {projects
                .filter((p) => !p.deleted && p.visibility === 'published')
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
            </select>
          </label>
        </div>

        {statusMsg && (
          <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-3 py-2 text-blue-800 dark:text-blue-200">
            {statusMsg}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{saving ? 'Publishing...' : 'Publish Notification'}</span>
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No notifications published yet.</div>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="px-4 py-2.5 font-semibold">Title</th>
                <th className="px-4 py-2.5 font-semibold">Kind</th>
                <th className="px-4 py-2.5 font-semibold">Audience</th>
                <th className="px-4 py-2.5 font-semibold">Created</th>
                <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {notifications.map((n) => (
                <tr key={n.id}>
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{n.title}</div>
                    <div className="text-[11px] text-slate-500 line-clamp-1">{n.message}</div>
                  </td>
                  <td className="px-4 py-2.5 capitalize text-slate-500">{n.kind}</td>
                  <td className="px-4 py-2.5 capitalize">
                    <span
                      className={
                        n.audience === 'public'
                          ? 'text-blue-600 dark:text-blue-400 font-medium'
                          : 'text-amber-600 dark:text-amber-400 font-medium'
                      }
                    >
                      {n.audience}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-500 whitespace-nowrap">
                    {n.createdAt?.toDate ? n.createdAt.toDate().toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => void deleteNotificationAdmin(n.id, n.title).then(onRefresh)}
                      className="text-red-600 dark:text-red-400 hover:underline inline-flex items-center gap-0.5"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
