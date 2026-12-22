import { Timestamp } from 'firebase/firestore';
import { CoreAppId, DesktopPosition, LanguageId, ProjectDownloadItem, ProjectScreenshot, ProjectStatus, ProjectVersionEntry, ThemeId, WallpaperId } from '../types/os';

export type ProjectVisibility = 'published' | 'draft' | 'private';

export interface FirestoreProject {
  id: string;
  title: string;
  category: string;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  featured: boolean;
  order: number;
  year?: string;
  summary?: string;
  notes?: string;
  tags?: string[];
  liveUrl?: string;
  repoUrl?: string;
  coverUrl?: string;
  screenshots?: ProjectScreenshot[];
  versionHistory?: ProjectVersionEntry[];
  downloads?: ProjectDownloadItem[];
  githubRepoId?: number | null;
  githubLanguage?: string | null;
  githubStars?: number | null;
  source: 'curated' | 'github' | 'manual' | 'draft';
  deleted: boolean;
  deletedAt?: Timestamp | null;
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CategoryDoc {
  id: string;
  name: string;
  order: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface DesktopConfigDoc {
  defaultWallpaper: WallpaperId;
  defaultWallpaperUrl?: string;
  defaultTheme: ThemeId;
  defaultLanguage: LanguageId;
  showBootOnStartup: boolean;
  soundEnabled: boolean;
  visibleApps?: CoreAppId[];
  pinnedStartApps?: CoreAppId[];
  shortcutNames?: Partial<Record<CoreAppId, string>>;
  iconPositions?: Partial<Record<CoreAppId, DesktopPosition>>;
  digitalWorld?: Record<string, unknown>;
  updatedBy: string;
  updatedAt: Timestamp;
}

export interface SocialLinkItem {
  label: string;
  url: string;
}

export interface PublicProfileDoc {
  name: string;
  avatarUrl?: string;
  bio?: string;
  skills?: string[];
  technologies?: string[];
  githubProfileUrl: string;
  socialLinks?: SocialLinkItem[];
  resumeUrl?: string;
  updatedBy: string;
  updatedAt: Timestamp;
}

export interface PrivateProfileDoc {
  contactEmail?: string;
  contactPhone?: string;
  internalNotes?: string;
  updatedBy: string;
  updatedAt: Timestamp;
}

export type MediaKind = 'image' | 'audio' | 'video' | 'pdf' | 'zip' | 'other';

export interface MediaAssetDoc {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: MediaKind;
  storagePath: string;
  downloadUrl: string;
  folder?: string;
  uploadedBy: string;
  createdAt: Timestamp;
}

export interface DailyAnalyticsDoc {
  dateKey: string;
  pageViews: number;
  uniqueVisitors: number;
  appOpens: number;
  projectViews: number;
  websiteClicks: number;
  githubClicks: number;
  downloads: number;
  deviceDesktop?: number;
  deviceMobile?: number;
  deviceTablet?: number;
  referrerCounts?: Record<string, number>;
  updatedAt: Timestamp;
}

export interface ProjectAnalyticsDoc {
  projectId: string;
  views: number;
  websiteClicks: number;
  githubClicks: number;
  downloads: number;
  updatedAt: Timestamp;
}

export interface ActivityLogDoc {
  id: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  actorUid: string;
  actorEmail?: string;
  createdAt: Timestamp;
}

export interface BackupRecordDoc {
  id: string;
  name: string;
  scope: 'export' | 'import';
  projectCount: number;
  includesMedia: boolean;
  createdBy: string;
  createdAt: Timestamp;
}

export interface AdminRecordDoc {
  uid: string;
  email: string;
  role: 'admin' | 'owner';
  createdAt: Timestamp;
}

export interface NotificationDoc {
  id: string;
  title: string;
  message: string;
  kind: 'published' | 'update' | 'download' | 'system' | 'admin';
  projectId?: string;
  audience: 'public' | 'admin';
  createdBy: string;
  createdAt: Timestamp;
}

export interface ArchiveItemDoc {
  id: string;
  title: string;
  category: 'project_archive' | 'document' | 'photography' | 'creative_work' | 'release' | 'resource';
  description: string;
  url?: string;
  year?: string;
  fileSize?: string;
  tags: string[];
  visibility: 'published' | 'private';
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface GitHubSyncLogDoc {
  id: string;
  username: string;
  fetchedCount: number;
  importedCount: number;
  updatedCount: number;
  skippedCount: number;
  status: 'ok' | 'rate_limited' | 'error';
  message: string;
  actorUid: string;
  createdAt: Timestamp;
}

