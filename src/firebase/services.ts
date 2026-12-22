import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { CURATED_PROJECTS, GITHUB_PROFILE_URL } from '../data/projects';
import { ProjectItem } from '../types/os';
import { auth, db } from './config';
import { handleFirestoreError, OperationType } from './errors';
import {
  ActivityLogDoc,
  AdminRecordDoc,
  ArchiveItemDoc,
  BackupRecordDoc,
  CategoryDoc,
  DailyAnalyticsDoc,
  DesktopConfigDoc,
  FirestoreProject,
  GitHubSyncLogDoc,
  NotificationDoc,
  PrivateProfileDoc,
  ProjectAnalyticsDoc,
  PublicProfileDoc,
} from './types';

function requireDb() {
  if (!db) throw new Error('Firestore is not configured.');
  return db;
}

function requireUid(): string {
  const uid = auth?.currentUser?.uid;
  if (!uid) throw new Error('Administrator sign-in is required.');
  return uid;
}

export function sanitizeId(raw: string): string {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return clean || `item-${Date.now()}`;
}

export function isSafeHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

/** Convert Firestore project doc to public desktop ProjectItem */
export function firestoreProjectToUI(docData: FirestoreProject): ProjectItem {
  return {
    id: docData.id,
    title: docData.title,
    category: docData.category,
    status: docData.status,
    year: docData.year ?? '',
    summary: docData.summary ?? '',
    notes: docData.notes ?? '',
    tags: Array.isArray(docData.tags) ? docData.tags : [],
    liveUrl: docData.liveUrl || undefined,
    repoUrl: docData.repoUrl || undefined,
    coverUrl: docData.coverUrl || undefined,
    favorite: docData.featured,
    screenshots: docData.screenshots ?? [],
    versionHistory: docData.versionHistory ?? [],
    downloads: docData.downloads ?? [],
    githubRepoId: docData.githubRepoId ?? undefined,
    githubLanguage: docData.githubLanguage ?? undefined,
    githubStars: docData.githubStars ?? undefined,
    source: docData.source === 'manual' ? 'draft' : docData.source,
    updatedAt: docData.updatedAt?.toDate?.()?.toISOString?.(),
  } as ProjectItem;
}

// ---- Activity Logs ----
export async function logActivity(
  action: string,
  entityType: string,
  summary: string,
  entityId?: string,
): Promise<void> {
  const database = requireDb();
  const user = auth?.currentUser;
  if (!user) return;
  const id = `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `activity_logs/${id}`;
  try {
    await setDoc(doc(database, 'activity_logs', id), {
      id,
      action: action.slice(0, 80),
      entityType: entityType.slice(0, 60),
      entityId: entityId ? sanitizeId(entityId) : '',
      summary: summary.slice(0, 400),
      actorUid: user.uid,
      actorEmail: (user.email ?? '').slice(0, 200),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listActivityLogs(maxItems = 60): Promise<ActivityLogDoc[]> {
  const database = requireDb();
  try {
    const q = query(
      collection(database, 'activity_logs'),
      orderBy('createdAt', 'desc'),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ActivityLogDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activity_logs');
  }
}

// ---- Projects CMS ----
export type PublishedProjectsStatus = 'live' | 'empty' | 'offline';

export async function listPublishedProjects(): Promise<FirestoreProject[]> {
  const database = requireDb();
  try {
    const q = query(
      collection(database, 'projects'),
      where('visibility', '==', 'published'),
      where('deleted', '==', false),
      orderBy('order', 'asc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as FirestoreProject);
  } catch (error) {
    console.warn('Could not load published projects:', error);
    return [];
  }
}

export function subscribePublishedProjects(
  onUpdate: (projects: FirestoreProject[], status: PublishedProjectsStatus) => void,
  onError?: () => void,
): () => void {
  if (!db) {
    onUpdate([], 'offline');
    return () => {};
  }
  const q = query(
    collection(db, 'projects'),
    where('visibility', '==', 'published'),
    where('deleted', '==', false),
    orderBy('order', 'asc'),
    limit(100),
  );
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      if (snap.metadata.fromCache) {
        onUpdate([], 'offline');
        return;
      }
      const items = snap.docs.map((d) => d.data() as FirestoreProject);
      onUpdate(items, items.length > 0 ? 'live' : 'empty');
    },
    (error) => {
      console.warn('Realtime published projects listener error:', error);
      onError?.();
      onUpdate([], 'offline');
    },
  );
}

export async function listAllProjectsAdmin(): Promise<FirestoreProject[]> {
  const database = requireDb();
  try {
    const q = query(collection(database, 'projects'), orderBy('order', 'asc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as FirestoreProject);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }
}

export async function upsertProjectAdmin(
  input: Omit<FirestoreProject, 'createdBy' | 'createdAt' | 'updatedAt'> & {
    isNew?: boolean;
    existingCreatedBy?: string;
    existingCreatedAt?: FirestoreProject['createdAt'];
  },
): Promise<void> {
  const database = requireDb();
  const uid = requireUid();
  const id = sanitizeId(input.id);
  const path = `projects/${id}`;

  const basePayload = stripUndefined({
    id,
    title: input.title.trim().slice(0, 140),
    category: (input.category || 'Portfolio Project').trim().slice(0, 80),
    status: input.status,
    visibility: input.visibility,
    featured: Boolean(input.featured),
    order: Number.isFinite(input.order) ? input.order : 0,
    year: (input.year ?? '').slice(0, 20),
    summary: (input.summary ?? '').slice(0, 2000),
    notes: (input.notes ?? '').slice(0, 6000),
    tags: (input.tags ?? []).slice(0, 20),
    liveUrl: input.liveUrl && isSafeHttpUrl(input.liveUrl) ? input.liveUrl.slice(0, 500) : '',
    repoUrl: input.repoUrl && isSafeHttpUrl(input.repoUrl) ? input.repoUrl.slice(0, 500) : '',
    coverUrl: input.coverUrl && isSafeHttpUrl(input.coverUrl) ? input.coverUrl.slice(0, 1000) : '',
    screenshots: (input.screenshots ?? []).slice(0, 12),
    versionHistory: (input.versionHistory ?? []).slice(0, 25),
    downloads: (input.downloads ?? []).slice(0, 10),
    githubRepoId: input.githubRepoId ?? null,
    githubLanguage: input.githubLanguage ?? null,
    githubStars: input.githubStars ?? null,
    source: input.source,
    deleted: Boolean(input.deleted),
    deletedAt: input.deleted ? input.deletedAt ?? serverTimestamp() : null,
    createdBy: input.isNew ? uid : input.existingCreatedBy ?? uid,
    createdAt: input.isNew ? serverTimestamp() : input.existingCreatedAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(database, 'projects', id), basePayload);
    await logActivity(
      input.isNew ? 'project.create' : 'project.update',
      'project',
      `${input.isNew ? 'Created' : 'Updated'} project "${input.title.trim()}" (${input.visibility})`,
      id,
    );
  } catch (error) {
    handleFirestoreError(error, input.isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function softDeleteProjectAdmin(project: FirestoreProject): Promise<void> {
  await upsertProjectAdmin({
    ...project,
    deleted: true,
    visibility: 'draft',
    isNew: false,
    existingCreatedBy: project.createdBy,
    existingCreatedAt: project.createdAt,
  });
}

export async function restoreProjectAdmin(project: FirestoreProject): Promise<void> {
  await upsertProjectAdmin({
    ...project,
    deleted: false,
    isNew: false,
    existingCreatedBy: project.createdBy,
    existingCreatedAt: project.createdAt,
  });
}

export async function deleteProjectPermanentAdmin(projectId: string, title: string): Promise<void> {
  const database = requireDb();
  const id = sanitizeId(projectId);
  try {
    await deleteDoc(doc(database, 'projects', id));
    await logActivity('project.delete', 'project', `Permanently deleted project "${title}"`, id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `projects/${id}`);
  }
}

/**
 * Idempotent migration of the 14 initial curated Phase 2 projects into Firestore.
 * Skips any record whose ID already exists so duplicates are never created.
 */
export async function migrateCuratedProjectsToFirestore(): Promise<{
  created: number;
  skipped: number;
}> {
  const database = requireDb();
  const uid = requireUid();
  const existing = await listAllProjectsAdmin();
  const existingIds = new Set(existing.map((p) => p.id));

  let created = 0;
  let skipped = 0;
  const batch = writeBatch(database);

  CURATED_PROJECTS.forEach((proj, idx) => {
    const id = sanitizeId(proj.id);
    if (existingIds.has(id)) {
      skipped += 1;
      return;
    }
    created += 1;
    batch.set(doc(database, 'projects', id), {
      id,
      title: proj.title,
      category: proj.category || 'Portfolio Project',
      status: proj.status,
      visibility: 'published',
      featured: idx < 4,
      order: idx,
      year: proj.year || '',
      summary: proj.summary || '',
      notes: proj.notes || '',
      tags: proj.tags || [],
      liveUrl: proj.liveUrl || '',
      repoUrl: proj.repoUrl || '',
      coverUrl: '',
      screenshots: [],
      versionHistory: [],
      downloads: [],
      githubRepoId: null,
      githubLanguage: null,
      githubStars: null,
      source: 'curated',
      deleted: false,
      deletedAt: null,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  if (created > 0) {
    try {
      await batch.commit();
      await logActivity(
        'project.migrate',
        'project',
        `Migrated ${created} curated project(s) into Firestore (${skipped} skipped as existing)`,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'projects');
    }
  }
  return { created, skipped };
}

// ---- Categories ----
export async function listCategories(): Promise<CategoryDoc[]> {
  const database = requireDb();
  try {
    const q = query(collection(database, 'categories'), orderBy('order', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CategoryDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export async function saveCategoryAdmin(name: string, order: number, id?: string): Promise<void> {
  const database = requireDb();
  const catId = sanitizeId(id || name);
  const ref = doc(database, 'categories', catId);
  try {
    const existingSnap = await getDoc(ref);
    await setDoc(ref, {
      id: catId,
      name: name.trim().slice(0, 80),
      order,
      createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity('category.save', 'category', `Saved category "${name.trim()}"`, catId);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${catId}`);
  }
}

export async function deleteCategoryAdmin(id: string, name: string): Promise<void> {
  const database = requireDb();
  try {
    await deleteDoc(doc(database, 'categories', id));
    await logActivity('category.delete', 'category', `Deleted category "${name}"`, id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

// ---- Desktop Config ----
export async function getDesktopConfig(): Promise<DesktopConfigDoc | null> {
  if (!db) return null;
  try {
    const snap = await getDoc(doc(db, 'config', 'desktop'));
    return snap.exists() ? (snap.data() as DesktopConfigDoc) : null;
  } catch {
    return null;
  }
}

export async function saveDesktopConfigAdmin(
  config: Omit<DesktopConfigDoc, 'updatedBy' | 'updatedAt'>,
): Promise<void> {
  const database = requireDb();
  const uid = requireUid();
  try {
    await setDoc(
      doc(database, 'config', 'desktop'),
      stripUndefined({
        ...config,
        defaultWallpaperUrl:
          config.defaultWallpaperUrl && isSafeHttpUrl(config.defaultWallpaperUrl)
            ? config.defaultWallpaperUrl
            : '',
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      }),
    );
    await logActivity('config.desktop', 'config', 'Updated default public desktop configuration', 'desktop');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'config/desktop');
  }
}

// ---- Public & Private Profile ----
export async function getPublicProfile(): Promise<PublicProfileDoc | null> {
  if (!db) return null;
  try {
    const snap = await getDoc(doc(db, 'config', 'profile'));
    return snap.exists() ? (snap.data() as PublicProfileDoc) : null;
  } catch {
    return null;
  }
}

export async function getPrivateProfileAdmin(): Promise<PrivateProfileDoc | null> {
  const database = requireDb();
  try {
    const snap = await getDoc(doc(database, 'config_private', 'profile'));
    return snap.exists() ? (snap.data() as PrivateProfileDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'config_private/profile');
  }
}

export async function savePublicProfileAdmin(
  data: Omit<PublicProfileDoc, 'updatedBy' | 'updatedAt'>,
): Promise<void> {
  const database = requireDb();
  const uid = requireUid();
  try {
    await setDoc(
      doc(database, 'config', 'profile'),
      stripUndefined({
        name: data.name.trim().slice(0, 120),
        avatarUrl: data.avatarUrl && isSafeHttpUrl(data.avatarUrl) ? data.avatarUrl : '',
        bio: (data.bio ?? '').slice(0, 3000),
        skills: (data.skills ?? []).slice(0, 30),
        technologies: (data.technologies ?? []).slice(0, 30),
        githubProfileUrl:
          data.githubProfileUrl && isSafeHttpUrl(data.githubProfileUrl)
            ? data.githubProfileUrl
            : GITHUB_PROFILE_URL,
        socialLinks: (data.socialLinks ?? []).filter((s) => isSafeHttpUrl(s.url)).slice(0, 12),
        resumeUrl: data.resumeUrl && isSafeHttpUrl(data.resumeUrl) ? data.resumeUrl : '',
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      }),
    );
    await logActivity('profile.public', 'profile', 'Updated public About Me profile', 'profile');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'config/profile');
  }
}

export async function savePrivateProfileAdmin(
  data: Omit<PrivateProfileDoc, 'updatedBy' | 'updatedAt'>,
): Promise<void> {
  const database = requireDb();
  const uid = requireUid();
  try {
    await setDoc(doc(database, 'config_private', 'profile'), {
      contactEmail: (data.contactEmail ?? '').slice(0, 200),
      contactPhone: (data.contactPhone ?? '').slice(0, 60),
      internalNotes: (data.internalNotes ?? '').slice(0, 4000),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    await logActivity('profile.private', 'profile', 'Updated private admin profile fields', 'private');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'config_private/profile');
  }
}

// ---- Admins Registry ----
export async function listAdmins(): Promise<AdminRecordDoc[]> {
  const database = requireDb();
  try {
    const snap = await getDocs(query(collection(database, 'admins'), limit(50)));
    return snap.docs.map((d) => d.data() as AdminRecordDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function addAdminRecord(uid: string, email: string): Promise<void> {
  const database = requireDb();
  const cleanUid = sanitizeId(uid);
  try {
    await setDoc(doc(database, 'admins', cleanUid), {
      uid: cleanUid,
      email: email.trim().slice(0, 200),
      role: 'admin',
      createdAt: serverTimestamp(),
    });
    await logActivity('admin.add', 'admin', `Authorized admin account ${email.trim()}`, cleanUid);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${cleanUid}`);
  }
}

export async function removeAdminRecord(uid: string, email: string): Promise<void> {
  const database = requireDb();
  try {
    await deleteDoc(doc(database, 'admins', uid));
    await logActivity('admin.remove', 'admin', `Revoked admin account ${email}`, uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
  }
}

// ---- Backups ----
export async function listBackupRecords(): Promise<BackupRecordDoc[]> {
  const database = requireDb();
  try {
    const q = query(collection(database, 'backups'), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as BackupRecordDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'backups');
  }
}

export async function recordBackupEvent(
  name: string,
  scope: 'export' | 'import',
  projectCount: number,
  includesMedia: boolean,
): Promise<void> {
  const database = requireDb();
  const uid = requireUid();
  const id = `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(database, 'backups', id), {
      id,
      name: name.slice(0, 160),
      scope,
      projectCount,
      includesMedia,
      createdBy: uid,
      createdAt: serverTimestamp(),
    });
    await logActivity(`backup.${scope}`, 'backup', `${scope === 'export' ? 'Exported' : 'Imported'} backup "${name}" (${projectCount} projects)`, id);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `backups/${id}`);
  }
}

// ---- Privacy-Conscious Real Analytics ----
export type AnalyticsEventKind =
  | 'pageView'
  | 'appOpen'
  | 'projectView'
  | 'websiteClick'
  | 'githubClick'
  | 'download';

const VISITOR_DAY_KEY = 'lima_os_seen_day';
const ANALYTICS_DEDUP_KEY = 'lima_os_analytics_dedup_v1';
const analyticsMemoryDedup = new Map<string, number>();

export function shouldRecordAnalyticsEvent(
  kind: AnalyticsEventKind,
  projectId?: string,
  nowMs = Date.now(),
): boolean {
  const scope = projectId ? sanitizeId(projectId) : 'global';
  const key = `${kind}:${scope}`;
  // Per-event cooldowns prevent rapid duplicate click inflation
  const cooldownMs =
    kind === 'pageView'
      ? 1000 * 60 * 10 // 10 min per tab load
      : kind === 'projectView'
        ? 1000 * 60 * 30 // 1 view per project per 30 min
        : 1000 * 15; // 15s cooldown for clicks/appOpens/downloads

  const lastMem = analyticsMemoryDedup.get(key) ?? 0;
  if (nowMs - lastMem < cooldownMs) return false;

  if (typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(ANALYTICS_DEDUP_KEY);
      const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
      const lastStored = Number(map[key] ?? 0);
      if (nowMs - lastStored < cooldownMs) {
        analyticsMemoryDedup.set(key, lastStored);
        return false;
      }
      map[key] = nowMs;
      // Keep map compact
      const entries = Object.entries(map).slice(-80);
      window.sessionStorage.setItem(ANALYTICS_DEDUP_KEY, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      // Ignore restricted sessionStorage
    }
  }
  analyticsMemoryDedup.set(key, nowMs);
  return true;
}

export async function trackAnalyticsEvent(
  kind: AnalyticsEventKind,
  projectId?: string,
): Promise<void> {
  if (!db) return;
  // Never inflate analytics with administrator testing sessions
  if (auth?.currentUser) return;
  if (!shouldRecordAnalyticsEvent(kind, projectId)) return;

  const dateKey = getDateKey();
  const dailyRef = doc(db, 'analytics_daily', dateKey);

  let isNewVisitorToday = false;
  if (kind === 'pageView') {
    try {
      const lastSeen = window.sessionStorage.getItem(VISITOR_DAY_KEY);
      if (lastSeen !== dateKey) {
        isNewVisitorToday = true;
        window.sessionStorage.setItem(VISITOR_DAY_KEY, dateKey);
      }
    } catch {
      // Ignore storage access issues
    }
  }

  try {
    const fieldMap: Record<AnalyticsEventKind, keyof DailyAnalyticsDoc> = {
      pageView: 'pageViews',
      appOpen: 'appOpens',
      projectView: 'projectViews',
      websiteClick: 'websiteClicks',
      githubClick: 'githubClicks',
      download: 'downloads',
    };
    const field = fieldMap[kind];

    const patch: Record<string, unknown> = {
      [field]: increment(1),
      updatedAt: serverTimestamp(),
    };
    const dev = kind === 'pageView' ? detectDeviceCategory() : null;
    if (isNewVisitorToday) patch.uniqueVisitors = increment(1);
    if (dev === 'desktop') patch.deviceDesktop = increment(1);
    if (dev === 'mobile') patch.deviceMobile = increment(1);
    if (dev === 'tablet') patch.deviceTablet = increment(1);

    try {
      await updateDoc(dailyRef, patch);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'not-found') {
        await setDoc(dailyRef, {
          dateKey,
          pageViews: kind === 'pageView' ? 1 : 0,
          uniqueVisitors: isNewVisitorToday ? 1 : 0,
          appOpens: kind === 'appOpen' ? 1 : 0,
          projectViews: kind === 'projectView' ? 1 : 0,
          websiteClicks: kind === 'websiteClick' ? 1 : 0,
          githubClicks: kind === 'githubClick' ? 1 : 0,
          downloads: kind === 'download' ? 1 : 0,
          deviceDesktop: dev === 'desktop' ? 1 : 0,
          deviceMobile: dev === 'mobile' ? 1 : 0,
          deviceTablet: dev === 'tablet' ? 1 : 0,
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (projectId && ['projectView', 'websiteClick', 'githubClick', 'download'].includes(kind)) {
      const pId = sanitizeId(projectId);
      const pRef = doc(db, 'analytics_projects', pId);
      const pField =
        kind === 'projectView'
          ? 'views'
          : kind === 'websiteClick'
            ? 'websiteClicks'
            : kind === 'githubClick'
              ? 'githubClicks'
              : 'downloads';
      try {
        await updateDoc(pRef, {
          [pField]: increment(1),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === 'not-found') {
          await setDoc(pRef, {
            projectId: pId,
            views: pField === 'views' ? 1 : 0,
            websiteClicks: pField === 'websiteClicks' ? 1 : 0,
            githubClicks: pField === 'githubClicks' ? 1 : 0,
            downloads: pField === 'downloads' ? 1 : 0,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  } catch {
    // Public analytics failures must never break the desktop UI
  }
}

export async function listDailyAnalyticsAdmin(days = 30): Promise<DailyAnalyticsDoc[]> {
  const database = requireDb();
  try {
    const q = query(
      collection(database, 'analytics_daily'),
      orderBy('dateKey', 'desc'),
      limit(Math.max(7, Math.min(days, 365))),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as DailyAnalyticsDoc)
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'analytics_daily');
  }
}

export async function listProjectAnalyticsAdmin(): Promise<ProjectAnalyticsDoc[]> {
  const database = requireDb();
  try {
    const snap = await getDocs(query(collection(database, 'analytics_projects'), limit(200)));
    return snap.docs.map((d) => d.data() as ProjectAnalyticsDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'analytics_projects');
  }
}

// ---- Device-Aware Page View Helper (Aggregate Only, Zero PII) ----
export function detectDeviceCategory(): 'desktop' | 'mobile' | 'tablet' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

// ---- Notifications (Public & Admin-Only) ----

export function subscribeAllProjectsAdmin(
  onUpdate: (projects: FirestoreProject[]) => void,
): () => void {
  if (!db) return () => {};
  const q = query(collection(db, 'projects'), orderBy('order', 'asc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as FirestoreProject));
    },
    (err) => {
      console.warn('Realtime admin projects error:', err);
    },
  );
}

export async function listPublicNotifications(maxItems = 30): Promise<NotificationDoc[]> {
  if (!db) return [];
  try {
    const q = query(
      collection(db, 'notifications'),
      where('audience', '==', 'public'),
      orderBy('createdAt', 'desc'),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as NotificationDoc);
  } catch {
    return [];
  }
}

export async function listAllNotificationsAdmin(maxItems = 60): Promise<NotificationDoc[]> {
  const database = requireDb();
  try {
    const q = query(
      collection(database, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as NotificationDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function createNotificationAdmin(input: {
  title: string;
  message: string;
  kind: NotificationDoc['kind'];
  audience: NotificationDoc['audience'];
  projectId?: string;
}): Promise<void> {
  const database = requireDb();
  const uid = requireUid();
  const id = `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(database, 'notifications', id), {
      id,
      title: input.title.trim().slice(0, 140),
      message: input.message.trim().slice(0, 1000),
      kind: input.kind,
      audience: input.audience,
      projectId: input.projectId ? sanitizeId(input.projectId) : '',
      createdBy: uid,
      createdAt: serverTimestamp(),
    });
    await logActivity(
      'notification.create',
      'notification',
      `Published ${input.audience} notification "${input.title.trim()}"`,
      id,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function deleteNotificationAdmin(id: string, title: string): Promise<void> {
  const database = requireDb();
  try {
    await deleteDoc(doc(database, 'notifications', id));
    await logActivity('notification.delete', 'notification', `Deleted notification "${title}"`, id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notifications/${id}`);
  }
}

// ---- Personal Digital Archive ----
export async function listPublishedArchiveItems(): Promise<ArchiveItemDoc[]> {
  if (!db) return [];
  try {
    const q = query(
      collection(db, 'archive_items'),
      where('visibility', '==', 'published'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ArchiveItemDoc)
      .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
  } catch {
    return [];
  }
}

export async function listAllArchiveItemsAdmin(): Promise<ArchiveItemDoc[]> {
  const database = requireDb();
  try {
    const snap = await getDocs(query(collection(database, 'archive_items'), limit(200)));
    return snap.docs
      .map((d) => d.data() as ArchiveItemDoc)
      .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'archive_items');
  }
}

export async function upsertArchiveItemAdmin(input: {
  id?: string;
  title: string;
  category: ArchiveItemDoc['category'];
  description: string;
  url?: string;
  year?: string;
  fileSize?: string;
  tags: string[];
  visibility: 'published' | 'private';
  existingCreatedBy?: string;
  existingCreatedAt?: ArchiveItemDoc['createdAt'];
}): Promise<void> {
  const database = requireDb();
  const uid = requireUid();
  const id = sanitizeId(input.id || `arc-${Date.now()}-${input.title}`);
  const isNew = !input.existingCreatedBy;
  try {
    await setDoc(doc(database, 'archive_items', id), {
      id,
      title: input.title.trim().slice(0, 160),
      category: input.category,
      description: input.description.trim().slice(0, 2000),
      url: input.url && isSafeHttpUrl(input.url) ? input.url.trim().slice(0, 1000) : '',
      year: (input.year ?? '').trim().slice(0, 20),
      fileSize: (input.fileSize ?? '').trim().slice(0, 40),
      tags: input.tags.slice(0, 16),
      visibility: input.visibility,
      createdBy: isNew ? uid : input.existingCreatedBy!,
      createdAt: isNew ? serverTimestamp() : input.existingCreatedAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(
      isNew ? 'archive.create' : 'archive.update',
      'archive',
      `${isNew ? 'Created' : 'Updated'} archive item "${input.title.trim()}" (${input.visibility})`,
      id,
    );
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `archive_items/${id}`);
  }
}

export async function deleteArchiveItemAdmin(id: string, title: string): Promise<void> {
  const database = requireDb();
  try {
    await deleteDoc(doc(database, 'archive_items', id));
    await logActivity('archive.delete', 'archive', `Deleted archive item "${title}"`, id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `archive_items/${id}`);
  }
}

// ---- GitHub Sync History ----
export async function listGitHubSyncLogsAdmin(maxItems = 30): Promise<GitHubSyncLogDoc[]> {
  const database = requireDb();
  try {
    const q = query(
      collection(database, 'github_sync_logs'),
      orderBy('createdAt', 'desc'),
      limit(maxItems),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as GitHubSyncLogDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'github_sync_logs');
  }
}

export async function recordGitHubSyncLog(entry: {
  username: string;
  fetchedCount: number;
  importedCount: number;
  updatedCount: number;
  skippedCount: number;
  status: GitHubSyncLogDoc['status'];
  message: string;
}): Promise<void> {
  const database = requireDb();
  const uid = requireUid();
  const id = `ghsync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(database, 'github_sync_logs', id), {
      id,
      username: entry.username.slice(0, 80),
      fetchedCount: entry.fetchedCount,
      importedCount: entry.importedCount,
      updatedCount: entry.updatedCount,
      skippedCount: entry.skippedCount,
      status: entry.status,
      message: entry.message.slice(0, 400),
      actorUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `github_sync_logs/${id}`);
  }
}
