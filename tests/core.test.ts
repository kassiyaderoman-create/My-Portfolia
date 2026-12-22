import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CURATED_PROJECTS, GITHUB_USERNAME } from '../src/data/projects';
import { TRANSLATIONS } from '../src/i18n/translations';
import {
  detectRepoUpdate,
  isRepoAlreadyInProjects,
  mapGitHubRepoToProject,
  normalizeUrlForCompare,
} from '../src/services/githubService';
import { mergePublicAndDraftProjects } from '../src/services/projectService';
import { WALLPAPERS } from '../src/data/wallpapers';
import { getDateKey, isSafeHttpUrl, sanitizeId, shouldRecordAnalyticsEvent } from '../src/firebase/services';
import { isPrivateFolder, PUBLIC_FOLDERS } from '../src/firebase/storageService';
import type { GitHubRepo, ProjectItem } from '../src/types/os';

describe('CURATED_PROJECTS integrity', () => {
  it('contains all 14 unique curated project records with safe URLs where provided', () => {
    assert.equal(CURATED_PROJECTS.length, 14);
    const ids = new Set(CURATED_PROJECTS.map((p) => p.id));
    assert.equal(ids.size, 14);

    for (const p of CURATED_PROJECTS) {
      assert.ok(p.title.trim().length > 0, `Missing title on ${p.id}`);
      assert.equal(p.source, 'curated');
      if (p.liveUrl) {
        assert.equal(isSafeHttpUrl(p.liveUrl), true, `Unsafe liveUrl on ${p.id}: ${p.liveUrl}`);
      }
      if (p.repoUrl) {
        assert.equal(isSafeHttpUrl(p.repoUrl), true, `Unsafe repoUrl on ${p.id}: ${p.repoUrl}`);
      }
    }

    assert.equal(GITHUB_USERNAME, 'kassiyaderoman-create');
  });

  it('preserves exact provided URLs and does not invent missing URLs', () => {
    const sayr = CURATED_PROJECTS.find((p) => p.id === 'sayr');
    assert.ok(sayr);
    assert.equal(sayr.repoUrl, 'https://github.com/kassiyaderoman-create/Sayr');
    assert.equal(sayr.liveUrl, undefined);

    const dokon = CURATED_PROJECTS.find((p) => p.id === 'dokon-os');
    assert.ok(dokon);
    assert.equal(dokon.liveUrl, undefined);
    assert.equal(dokon.repoUrl, undefined);
    assert.equal(dokon.summary, '');
  });
});

describe('Firebase pure utility helpers', () => {
  it('sanitizes Firestore document IDs safely', () => {
    assert.equal(sanitizeId('  Hello World! / Test  '), 'hello-world-test');
    assert.equal(sanitizeId('DO‘KON OS'), 'do-kon-os');
    assert.ok(sanitizeId('!!!').startsWith('item-'));
    assert.ok(sanitizeId('a'.repeat(200)).length <= 120);
  });

  it('validates safe HTTP(S) URLs and rejects javascript/data URIs', () => {
    assert.equal(isSafeHttpUrl('https://silverpalaceuzb.vercel.app'), true);
    assert.equal(isSafeHttpUrl('http://localhost:3000'), true);
    assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
    assert.equal(isSafeHttpUrl(''), false);
    assert.equal(isSafeHttpUrl(undefined), false);
  });

  it('formats YYYY-MM-DD date keys reliably', () => {
    assert.equal(getDateKey(new Date(2026, 0, 5)), '2026-01-05');
    assert.equal(getDateKey(new Date(2026, 11, 22)), '2026-12-22');
  });
});

describe('GitHub sync helpers', () => {
  const sampleRepo: GitHubRepo = {
    id: 4242,
    name: 'Sayr',
    full_name: 'kassiyaderoman-create/Sayr',
    html_url: 'https://github.com/kassiyaderoman-create/Sayr/',
    description: 'Interactive project',
    homepage: 'sayr.vercel.app',
    language: 'TypeScript',
    topics: ['react', 'vite', 'TypeScript'],
    stargazers_count: 5,
    forks_count: 1,
    fork: false,
    pushed_at: '2026-06-15T12:00:00Z',
    updated_at: '2026-06-15T12:00:00Z',
    default_branch: 'main',
    archived: false,
  };

  it('normalizes URLs for duplicate detection', () => {
    assert.equal(
      normalizeUrlForCompare('  https://github.com/Kassiyaderoman-create/Sayr/// '),
      'https://github.com/kassiyaderoman-create/sayr',
    );
    assert.equal(normalizeUrlForCompare(null), '');
  });

  it('detects existing curated repo by URL or title without duplicating', () => {
    assert.equal(isRepoAlreadyInProjects(sampleRepo, CURATED_PROJECTS), true);

    const newRepo: GitHubRepo = {
      ...sampleRepo,
      id: 99999,
      name: 'BrandNewRepo',
      html_url: 'https://github.com/kassiyaderoman-create/BrandNewRepo',
    };
    assert.equal(isRepoAlreadyInProjects(newRepo, CURATED_PROJECTS), false);
  });

  it('detects metadata changes accurately for incremental updates', () => {
    assert.equal(
      detectRepoUpdate(sampleRepo, {
        githubStars: 5,
        githubLanguage: 'TypeScript',
        repoUrl: sampleRepo.html_url,
      }),
      false,
    );
    assert.equal(
      detectRepoUpdate(sampleRepo, {
        githubStars: 4,
        githubLanguage: 'TypeScript',
        repoUrl: sampleRepo.html_url,
      }),
      true,
    );
    assert.equal(
      detectRepoUpdate(sampleRepo, {
        githubStars: 5,
        githubLanguage: 'JavaScript',
        repoUrl: sampleRepo.html_url,
      }),
      true,
    );
  });

  it('maps GitHub repository into ProjectItem with https homepage and deduplicated tags', () => {
    const mapped = mapGitHubRepoToProject(sampleRepo);
    assert.equal(mapped.id, 'gh-4242');
    assert.equal(mapped.liveUrl, 'https://sayr.vercel.app');
    assert.equal(mapped.source, 'github');
    assert.equal(mapped.status, 'Active');
    assert.equal(mapped.year, '2026');
    assert.deepEqual(mapped.tags, ['TypeScript', 'react', 'vite']);
  });
});

describe('mergePublicAndDraftProjects', () => {
  it('merges drafts, overrides matching IDs, and excludes deleted public IDs', () => {
    const pub: ProjectItem[] = [
      { ...CURATED_PROJECTS[0] },
      { ...CURATED_PROJECTS[1] },
    ];
    const drafts: ProjectItem[] = [
      { ...CURATED_PROJECTS[0], summary: 'Local draft override', source: 'draft' },
      {
        id: 'local-only',
        title: 'Local Draft',
        category: 'Portfolio Project',
        status: 'In Development',
        year: '2026',
        summary: '',
        notes: '',
        tags: [],
        source: 'draft',
      },
    ];
    const merged = mergePublicAndDraftProjects(pub, drafts, new Set([CURATED_PROJECTS[1].id]));
    assert.equal(merged.length, 2);
    assert.equal(merged.find((p) => p.id === CURATED_PROJECTS[0].id)?.summary, 'Local draft override');
    assert.equal(merged.find((p) => p.id === CURATED_PROJECTS[1].id), undefined);
    assert.ok(merged.find((p) => p.id === 'local-only'));
  });
});

describe('i18n translation parity', () => {
  it('keeps identical key sets between English and Uzbek across all sections', () => {
    const sections = ['apps', 'shell', 'projects', 'common'] as const;
    for (const section of sections) {
      const enKeys = Object.keys(TRANSLATIONS.en[section]).sort();
      const uzKeys = Object.keys(TRANSLATIONS.uz[section]).sort();
      assert.deepEqual(uzKeys, enKeys, `Key mismatch in section: ${section}`);
    }
  });
});

describe('LIMA OS 2.0 desktop & hardening helpers', () => {
  it('registers dreamcore and poolcore wallpapers cleanly', () => {
    const ids = WALLPAPERS.map((w) => w.id);
    assert.ok(ids.includes('dreamcore'));
    assert.ok(ids.includes('poolcore'));
    assert.ok(ids.includes('meadow'));
  });

  it('deduplicates rapid analytics events with cooldowns', () => {
    const t0 = 1_700_000_000_000;
    assert.equal(shouldRecordAnalyticsEvent('projectView', 'test-proj-1', t0), true);
    assert.equal(shouldRecordAnalyticsEvent('projectView', 'test-proj-1', t0 + 1000), false);
    assert.equal(shouldRecordAnalyticsEvent('projectView', 'test-proj-2', t0 + 1000), true);
    assert.equal(shouldRecordAnalyticsEvent('projectView', 'test-proj-1', t0 + 1000 * 60 * 31), true);
  });

  it('keeps private folder strictly separated from public storage folders', () => {
    assert.equal(isPrivateFolder('private'), true);
    assert.equal(isPrivateFolder('covers'), false);
    assert.equal((PUBLIC_FOLDERS as readonly string[]).includes('private'), false);
  });
});
