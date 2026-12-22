import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  FileArchive,
  FileText,
  Film,
  Music,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { isStorageConfigured } from '../../firebase/config';
import {
  ALLOWED_FOLDERS,
  MediaFolder,
  deleteMediaAssetAdmin,
  downloadPrivateMediaAdmin,
  isPrivateFolder,
  listMediaAssetsAdmin,
  uploadMediaAssetAdmin,
  validateUploadFile,
} from '../../firebase/storageService';
import { MediaAssetDoc } from '../../firebase/types';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaSection() {
  const [assets, setAssets] = useState<MediaAssetDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [folder, setFolder] = useState<MediaFolder>('covers');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listMediaAssetsAdmin();
      setAssets(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load media catalog.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter((a) => {
      if (folderFilter !== 'all' && a.folder !== folderFilter) return false;
      if (q && !`${a.name} ${a.folder ?? ''} ${a.kind}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [assets, folderFilter, searchQuery]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationErr = validateUploadFile(file);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setError(null);
    setNotice(null);
    try {
      await uploadMediaAssetAdmin(file, folder, setUploadProgress);
      setNotice(`Uploaded "${file.name}" to ${folder}.`);
      await load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      setError(
        `Upload failed: ${msg}. Confirm Firebase Storage is enabled and storage.rules are deployed.`,
      );
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleDelete = async (asset: MediaAssetDoc) => {
    setError(null);
    try {
      await deleteMediaAssetAdmin(asset);
      setNotice(`Deleted "${asset.name}".`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handlePrivateDownload = async (asset: MediaAssetDoc) => {
    setError(null);
    try {
      const blob = await downloadPrivateMediaAdmin(asset);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = asset.name;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Private download failed.');
    }
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setNotice('Copied download URL to clipboard.');
    } catch {
      setNotice('Copy manually from the preview card.');
    }
  };

  return (
    <div className="space-y-4">
      {!isStorageConfigured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-800 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Firebase Storage Not Configured</div>
            <p className="mt-1">
              Uploads are disabled because no Storage bucket is configured. Set{' '}
              <code className="font-mono">VITE_FIREBASE_STORAGE_BUCKET</code> and enable Firebase Storage to upload files.
            </p>
          </div>
        </div>
      )}

      {/* Upload Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Destination folder:
          </label>
          <select
            value={folder}
            onChange={(e) => setFolder(e.target.value as MediaFolder)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
          >
            {ALLOWED_FOLDERS.map((f) => (
              <option key={f} value={f}>
                {isPrivateFolder(f) ? 'private (admin-only)' : f}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,audio/*,video/*,application/pdf,application/zip,.zip"
            onChange={(e) => void handleUpload(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={!isStorageConfigured || uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? `Uploading ${uploadProgress ?? 0}%` : 'Upload File'}</span>
          </button>
        </div>
      </div>

      {uploading && uploadProgress !== null && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full bg-blue-600 transition-all"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-4 py-2 text-xs text-blue-800 dark:text-blue-200">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-2 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search uploaded assets..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
        <select
          value={folderFilter}
          onChange={(e) => setFolderFilter(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
        >
          <option value="all">All folders</option>
          {ALLOWED_FOLDERS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500">
          Loading media catalog...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500">
          No media assets uploaded yet. Supported: images, audio, video, PDF, ZIP (max 50 MB).
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filtered.map((asset) => (
            <div
              key={asset.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
            >
              <div className="flex h-36 items-center justify-center bg-slate-100 dark:bg-slate-800 overflow-hidden">
                {isPrivateFolder(asset.folder) ? (
                  <div className="flex flex-col items-center gap-1 text-slate-500">
                    <FileText className="h-8 w-8" />
                    <span className="text-[11px]">Private file · authenticated download</span>
                  </div>
                ) : asset.kind === 'image' ? (
                  <img
                    src={asset.downloadUrl}
                    alt={asset.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : asset.kind === 'audio' ? (
                  <div className="flex flex-col items-center gap-2 p-3 w-full">
                    <Music className="h-7 w-7 text-blue-600" />
                    <audio controls src={asset.downloadUrl} className="w-full h-8" />
                  </div>
                ) : asset.kind === 'video' ? (
                  <video src={asset.downloadUrl} controls className="h-full w-full object-cover" />
                ) : asset.kind === 'pdf' ? (
                  <div className="flex flex-col items-center gap-1 text-slate-500">
                    <FileText className="h-8 w-8" />
                    <span className="text-[11px]">PDF Document</span>
                  </div>
                ) : asset.kind === 'zip' ? (
                  <div className="flex flex-col items-center gap-1 text-slate-500">
                    <FileArchive className="h-8 w-8" />
                    <span className="text-[11px]">ZIP Archive</span>
                  </div>
                ) : (
                  <Film className="h-8 w-8 text-slate-400" />
                )}
              </div>

              <div className="flex flex-1 flex-col gap-2 p-3 text-xs">
                <div>
                  <div className="truncate font-semibold" title={asset.name}>
                    {asset.name}
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span className={isPrivateFolder(asset.folder) ? 'font-semibold text-amber-600 dark:text-amber-400' : 'capitalize'}>
                      {isPrivateFolder(asset.folder) ? 'Private (Admin)' : asset.folder || 'general'}
                    </span>
                    <span className="font-mono tabular-nums">{formatBytes(asset.sizeBytes)}</span>
                  </div>
                </div>

                <div className="mt-auto flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => void (isPrivateFolder(asset.folder) ? handlePrivateDownload(asset) : handleCopyUrl(asset.downloadUrl))}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Copy className="h-3 w-3" />
                    <span>{isPrivateFolder(asset.folder) ? 'Download' : 'Copy URL'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(asset)}
                    aria-label={`Delete ${asset.name}`}
                    className="rounded border border-red-200 dark:border-red-900 p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
