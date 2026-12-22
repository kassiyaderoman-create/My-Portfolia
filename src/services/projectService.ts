import { CURATED_PROJECTS } from '../data/projects';
import { ProjectItem } from '../types/os';

/**
 * Data access abstraction prepared for Phase 3 Firebase Firestore & Auth integration.
 *
 * Security boundary:
 * - Public visitors always receive read-only curated records (`CURATED_PROJECTS`).
 * - Local draft edits are stored ONLY inside the visitor's own browser localStorage
 *   and must NEVER be treated as global or secure administrator writes.
 * - In Phase 3, swap `LocalDraftProjectService` with a `FirestoreProjectService`
 *   backed by Firebase Authentication role checks and Firestore Security Rules.
 */
export interface ProjectService {
  readonly backend: 'local-draft' | 'firebase';
  readonly isSecureAdminStorage: boolean;
  loadPublicProjects(): Promise<ProjectItem[]>;
  loadDraftOverrides(): ProjectItem[];
  saveDraftOverrides(drafts: ProjectItem[]): void;
  clearDraftOverrides(): void;
  loadRecycleBin(): ProjectItem[];
  saveRecycleBin(items: ProjectItem[]): void;
}

const DRAFT_KEY = 'lima_os_project_drafts_v2';
const RECYCLE_KEY = 'lima_os_recycle_v2';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore restricted/quota storage errors
  }
}

/**
 * Merges immutable public baseline records with optional visitor-local drafts
 * (e.g. imported GitHub repos or edited local preview cards).
 */
export function mergePublicAndDraftProjects(
  publicList: ProjectItem[],
  drafts: ProjectItem[],
  deletedPublicIds: Set<string> = new Set(),
): ProjectItem[] {
  const byId = new Map<string, ProjectItem>();
  for (const item of publicList) {
    if (!deletedPublicIds.has(item.id)) {
      byId.set(item.id, item);
    }
  }
  for (const draft of drafts) {
    byId.set(draft.id, draft);
  }
  return Array.from(byId.values());
}

export const projectService: ProjectService = {
  backend: 'local-draft',
  isSecureAdminStorage: false,

  async loadPublicProjects(): Promise<ProjectItem[]> {
    return CURATED_PROJECTS;
  },

  loadDraftOverrides(): ProjectItem[] {
    const items = readJson<ProjectItem[]>(DRAFT_KEY, []);
    return Array.isArray(items) ? items : [];
  },

  saveDraftOverrides(drafts: ProjectItem[]): void {
    writeJson(DRAFT_KEY, drafts);
  },

  clearDraftOverrides(): void {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore storage error
    }
  },

  loadRecycleBin(): ProjectItem[] {
    const items = readJson<ProjectItem[]>(RECYCLE_KEY, []);
    return Array.isArray(items) ? items : [];
  },

  saveRecycleBin(items: ProjectItem[]): void {
    writeJson(RECYCLE_KEY, items);
  },
};

export const ADMIN_WORKSPACE_NOTICE = {
  phase: 'Phase 3 Ready (Firebase Auth + Firestore)',
  message:
    'Public portfolio viewing is separated from editing. Local draft changes stay strictly inside your browser and are not secure global administrator writes.',
};
