export type CoreAppId =
  | 'projects'
  | 'computer'
  | 'browser'
  | 'pictures'
  | 'media'
  | 'terminal'
  | 'controlpanel'
  | 'aboutMe'
  | 'notepad'
  | 'calculator'
  | 'settings'
  | 'about'
  | 'recycle';

export type ProjectWindowId = `project:${string}`;

export type WindowId = CoreAppId | ProjectWindowId;

export type ThemeId = 'sapphire' | 'silver' | 'olive' | 'midnight' | 'sakura' | 'ocean';

export type ColorMode = 'auto' | 'light' | 'dark';

export type LanguageId = 'en' | 'uz';

export type WallpaperId = 'meadow' | 'dreamcore' | 'poolcore' | 'glass' | 'alpine' | 'twilight' | 'solid' | 'custom';

export type IconSize = 'compact' | 'normal' | 'large';

export interface DesktopPosition {
  x: number;
  y: number;
}

export interface WindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type SnapZone = 'left' | 'right' | 'top' | null;

export interface WindowState {
  id: WindowId;
  appId: CoreAppId | 'projectDetail';
  projectId?: string;
  title: string;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  snapped?: 'left' | 'right' | null;
  rect: WindowRect;
  restoreRect?: WindowRect;
  minWidth: number;
  minHeight: number;
}

export type ProjectStatus = 'Active' | 'In Development' | 'Completed' | 'In Review' | 'Archived' | 'Unknown';

export interface ProjectVersionEntry {
  version: string;
  date: string;
  notes: string;
}

export interface ProjectDownloadItem {
  label: string;
  url: string;
  size?: string;
}

export interface ProjectScreenshot {
  label: string;
  url: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  status: ProjectStatus;
  year: string;
  summary: string;
  notes: string;
  tags: string[];
  liveUrl?: string;
  repoUrl?: string;
  coverUrl?: string;
  favorite?: boolean;
  screenshots?: ProjectScreenshot[];
  versionHistory?: ProjectVersionEntry[];
  downloads?: ProjectDownloadItem[];
  githubRepoId?: number;
  githubLanguage?: string | null;
  githubStars?: number;
  source: 'curated' | 'github' | 'draft';
  updatedAt?: string;
  deletedAt?: string;
}

export interface CustomPicture {
  id: string;
  name: string;
  dataUrl: string;
  addedAt: string;
}

export type WidgetId =
  | 'clock'
  | 'calendar'
  | 'recentProjects'
  | 'githubActivity'
  | 'quickNotes'
  | 'featuredProjects'
  | 'musicControls';

export interface WidgetPreference {
  enabled: boolean;
  x: number;
  y: number;
  collapsed?: boolean;
}

export type ArchiveCategory =
  | 'project_archive'
  | 'document'
  | 'photography'
  | 'creative_work'
  | 'release'
  | 'resource';

export interface ArchiveItem {
  id: string;
  title: string;
  category: ArchiveCategory;
  description: string;
  url?: string;
  year?: string;
  fileSize?: string;
  tags: string[];
  visibility: 'published' | 'private';
  createdAt?: string;
}

export type NotificationKind = 'published' | 'update' | 'download' | 'system' | 'admin';

export interface DesktopNotification {
  id: string;
  title: string;
  message: string;
  kind: NotificationKind;
  projectId?: string;
  audience: 'public' | 'admin';
  createdAt: string;
}

export interface DesktopPreferences {
  theme: ThemeId;
  colorMode: ColorMode;
  wallpaper: WallpaperId;
  customWallpaperUrl?: string;
  solidColor: string;
  iconSize: IconSize;
  windowTransparency: number; // 0 to 25 (percent translucency)
  uiScale: number; // 0.9 to 1.15
  snapToGrid: boolean;
  soundEnabled: boolean;
  soundVolume: number; // 0 to 100
  reducedMotion: boolean;
  language: LanguageId;
  showBootOnStartup: boolean;
  use24HourClock: boolean;
  crtEffectsEnabled: boolean;
  crtIntensity: number; // 0 to 100
  crtGlow: boolean;
  assistantVisible: boolean;
  iconPositions: Partial<Record<CoreAppId, DesktopPosition>>;
  recentApps: CoreAppId[];
  widgets: Partial<Record<WidgetId, WidgetPreference>>;
  readNotificationIds: string[];
}

export interface ContextMenuItem {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  dividerBefore?: boolean;
  checked?: boolean;
}

export interface ContextMenuState {
  x: number;
  y: number;
  items: ContextMenuItem[];
}

export interface AppDefinition {
  id: CoreAppId;
  titleKey: string;
  shortTitleKey: string;
  descriptionKey: string;
  defaultSize: { width: number; height: number };
  minSize: { width: number; height: number };
  pinnedOnStart: boolean;
  showOnDesktop: boolean;
}

export interface GitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  location: string | null;
  blog: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
}

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  homepage: string | null;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  topics?: string[];
  fork: boolean;
  archived: boolean;
  updated_at: string;
  pushed_at: string;
  license?: { spdx_id: string | null; name: string } | null;
  default_branch: string;
}
