import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  getBlob,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { auth, db, isStorageConfigured, storage } from './config';
import { handleFirestoreError, OperationType } from './errors';
import { logActivity, sanitizeId } from './services';
import { MediaAssetDoc, MediaKind } from './types';

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export const PUBLIC_FOLDERS = [
  'covers',
  'screenshots',
  'avatars',
  'wallpapers',
  'resumes',
  'downloads',
  'audio',
  'video',
] as const;

export const ALLOWED_FOLDERS = [...PUBLIC_FOLDERS, 'private'] as const;

export type MediaFolder = (typeof ALLOWED_FOLDERS)[number];

export function isPrivateFolder(folder?: string): boolean {
  return folder === 'private';
}

export function classifyMediaKind(mimeType: string, fileName: string): MediaKind {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf')) return 'pdf';
  if (
    mimeType === 'application/zip' ||
    mimeType === 'application/x-zip-compressed' ||
    fileName.toLowerCase().endsWith('.zip')
  ) {
    return 'zip';
  }
  return 'other';
}

export function validateUploadFile(file: File): string | null {
  if (!isStorageConfigured || !storage) {
    return 'Firebase Storage is not configured for this project.';
  }
  if (file.size <= 0) return 'File is empty.';
  if (file.size > MAX_UPLOAD_BYTES) return 'File exceeds the 50 MB upload limit.';
  if (file.type === 'image/svg+xml' || /\.svgz?$/i.test(file.name)) return 'SVG uploads are not allowed.';
  const kind = classifyMediaKind(file.type, file.name);
  if (kind === 'other') {
    return 'Unsupported file type. Upload images, audio, video, PDF, or ZIP files.';
  }
  return null;
}

export async function listMediaAssetsAdmin(): Promise<MediaAssetDoc[]> {
  if (!db) return [];
  try {
    const q = query(collection(db, 'media'), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MediaAssetDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'media');
  }
}

export function uploadMediaAssetAdmin(
  file: File,
  folder: MediaFolder,
  onProgress: (percent: number) => void,
): Promise<MediaAssetDoc> {
  return new Promise((resolve, reject) => {
    if (!storage || !db || !auth?.currentUser) {
      reject(new Error('Storage or administrator session is not available.'));
      return;
    }

    const validationError = validateUploadFile(file);
    if (validationError) {
      reject(new Error(validationError));
      return;
    }

    const uploaderUid = auth.currentUser.uid;
    const id = sanitizeId(`media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 140);
    const storagePath = `lima-media/${folder}/${id}-${safeName}`;
    const storageRef = ref(storage, storagePath);

    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
    });

    task.on(
      'state_changed',
      (snap) => {
        const pct = snap.totalBytes > 0 ? Math.round((snap.bytesTransferred / snap.totalBytes) * 100) : 0;
        onProgress(pct);
      },
      (err) => {
        reject(err);
      },
      async () => {
        try {
          const downloadUrl = isPrivateFolder(folder) ? '' : await getDownloadURL(task.snapshot.ref);
          const asset: Omit<MediaAssetDoc, 'createdAt'> & { createdAt: unknown } = {
            id,
            name: file.name.slice(0, 200),
            mimeType: (file.type || 'application/octet-stream').slice(0, 120),
            sizeBytes: file.size,
            kind: classifyMediaKind(file.type, file.name),
            storagePath,
            downloadUrl,
            folder,
            uploadedBy: uploaderUid,
            createdAt: serverTimestamp(),
          };
          await setDoc(doc(db!, 'media', id), asset);
          await logActivity('media.upload', 'media', `Uploaded "${file.name}" (${folder})`, id);
          resolve(asset as MediaAssetDoc);
        } catch (err) {
          reject(err);
        }
      },
    );
  });
}

export async function deleteMediaAssetAdmin(asset: MediaAssetDoc): Promise<void> {
  if (!db) throw new Error('Firestore is not configured.');
  if (storage && asset.storagePath) {
    try {
      await deleteObject(ref(storage, asset.storagePath));
    } catch (err) {
      console.warn('Storage object delete warning:', err);
    }
  }
  try {
    await deleteDoc(doc(db, 'media', asset.id));
    await logActivity('media.delete', 'media', `Deleted media "${asset.name}"`, asset.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `media/${asset.id}`);
  }
}

/** Request private bytes through the authenticated SDK, never a shareable download URL. */
export async function downloadPrivateMediaAdmin(asset: MediaAssetDoc): Promise<Blob> {
  if (!storage || !auth?.currentUser || !isPrivateFolder(asset.folder) || !asset.storagePath.startsWith('lima-media/private/')) {
    throw new Error('Private media requires an authorized administrator session.');
  }
  return getBlob(ref(storage, asset.storagePath), MAX_UPLOAD_BYTES);
}
