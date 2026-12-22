import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Globe,
  Pencil,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import { ProjectItem } from '../types/os';
import { ProjectsFolderIcon } from '../components/LimaIcons';

interface ProjectDetailWindowProps {
  project: ProjectItem;
  allProjects?: ProjectItem[];
  draftMode: boolean;
  t: Translations;
  onOpenInBrowser: (url: string) => void;
  onOpenRelatedProject?: (projectId: string) => void;
  onToggleFavorite: (project: ProjectItem) => void;
  onRequestEdit?: (project: ProjectItem) => void;
  onRequestDelete?: (projectId: string) => void;
  onTrackEvent?: (kind: 'websiteClick' | 'githubClick' | 'download', projectId: string) => void;
}

type DetailTab = 'overview' | 'screenshots' | 'timeline' | 'downloads';

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function ProjectDetailWindow({
  project,
  allProjects = [],
  draftMode,
  t,
  onOpenInBrowser,
  onOpenRelatedProject,
  onToggleFavorite,
  onRequestEdit,
  onRequestDelete,
  onTrackEvent,
}: ProjectDetailWindowProps) {
  const [tab, setTab] = useState<DetailTab>('overview');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const hasLive = isSafeHttpUrl(project.liveUrl);
  const hasRepo = isSafeHttpUrl(project.repoUrl);
  const screenshots = (project.screenshots ?? []).filter((s) => isSafeHttpUrl(s.url));
  const versions = project.versionHistory ?? [];
  const downloads = (project.downloads ?? []).filter((d) => isSafeHttpUrl(d.url));

  // Related projects sharing tags or category
  const relatedProjects = useMemo(() => {
    const tagSet = new Set(project.tags.map((tag) => tag.toLowerCase()));
    return allProjects
      .filter((other) => other.id !== project.id)
      .map((other) => {
        let score = other.category === project.category ? 2 : 0;
        for (const tg of other.tags) {
          if (tagSet.has(tg.toLowerCase())) score += 1;
        }
        return { project: other, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((item) => item.project);
  }, [allProjects, project]);

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}/?project=${encodeURIComponent(project.id)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // Clipboard blocked in restricted frame
    }
  };

  const statusTone =
    project.status === 'Active'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : project.status === 'In Development'
        ? 'bg-blue-100 text-blue-800 border-blue-300'
        : project.status === 'Completed'
          ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
          : project.status === 'Archived'
            ? 'bg-slate-200 text-slate-700 border-slate-300'
            : 'bg-amber-100 text-amber-800 border-amber-300';

  const metaParts: string[] = [project.category];
  if (project.year) metaParts.push(project.year);
  if (project.source === 'github') metaParts.push('GitHub');
  if (typeof project.githubStars === 'number') metaParts.push(`${project.githubStars} stars`);

  return (
    <div className="flex h-full flex-col bg-[var(--lima-window-bg)] text-xs text-[var(--lima-text)]">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] p-4">
        <div className="flex min-w-0 items-start gap-3">
          <ProjectsFolderIcon className="h-12 w-12 shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-display text-lg font-bold leading-tight text-[var(--lima-text)]">
                {project.title}
              </h2>
              {project.status !== 'Unknown' && (
                <span className={`rounded-[3px] border px-1.5 py-0.5 text-[10px] font-semibold ${statusTone}`}>
                  {project.status}
                </span>
              )}
              {project.favorite && (
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-label="Featured project" />
              )}
            </div>
            <p className="mt-1 text-[11px] text-[var(--lima-text-muted)]">
              {metaParts.join(' · ')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleCopyShareLink()}
            className="lima-btn inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-xs"
          >
            {copiedShare ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
            <span>{copiedShare ? 'Link copied' : 'Share URL'}</span>
          </button>

          {draftMode && (
            <>
              <button
                type="button"
                onClick={() => onToggleFavorite(project)}
                className="lima-btn flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-xs"
              >
                <Star
                  className={`h-3.5 w-3.5 ${
                    project.favorite ? 'fill-[#e69a12] text-[#c77f08]' : ''
                  }`}
                />
                <span>{project.favorite ? t.projects.favorited : t.projects.favorite}</span>
              </button>
              {onRequestEdit && (
                <button
                  type="button"
                  onClick={() => onRequestEdit(project)}
                  className="lima-btn flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-xs"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{t.projects.edit}</span>
                </button>
              )}
              {onRequestDelete && (
                <button
                  type="button"
                  onClick={() => onRequestDelete(project.id)}
                  className="lima-btn flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-xs text-[#9c2b1f]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.projects.delete}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div
        className="flex items-end gap-0.5 overflow-x-auto border-b border-[var(--lima-divider)] bg-[var(--lima-window-bg)] px-3 pt-2"
        role="tablist"
      >
        {(
          [
            { id: 'overview', label: t.projects.overview },
            {
              id: 'screenshots',
              label: `${t.projects.screenshots}${screenshots.length ? ` (${screenshots.length})` : ''}`,
            },
            {
              id: 'timeline',
              label: `Timeline & Versions${versions.length ? ` (${versions.length})` : ''}`,
            },
            {
              id: 'downloads',
              label: `${t.projects.downloads}${downloads.length ? ` (${downloads.length})` : ''}`,
            },
          ] as { id: DetailTab; label: string }[]
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`shrink-0 rounded-t-[4px] border border-b-0 px-3 py-1.5 text-[11px] whitespace-nowrap transition-colors ${
                active
                  ? 'relative z-10 -mb-px border-[var(--lima-btn-border)] bg-[var(--lima-window-surface)] font-semibold text-[var(--lima-text)]'
                  : 'border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] text-[var(--lima-text-muted)] hover:bg-[var(--lima-window-surface)]/80'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto bg-[var(--lima-window-surface)] p-4">
        {tab === 'overview' && (
          <div className="flex max-w-2xl flex-col gap-5">
            {project.coverUrl && isSafeHttpUrl(project.coverUrl) && (
              <div className="overflow-hidden rounded-[4px] border border-[var(--lima-divider)] bg-[var(--lima-window-subtle)]">
                <img
                  src={project.coverUrl}
                  alt={project.title}
                  referrerPolicy="no-referrer"
                  className="max-h-56 w-full object-cover"
                />
              </div>
            )}

            <section>
              <h3 className="mb-1 text-[11px] font-semibold text-[var(--lima-text-muted)]">
                {t.projects.description}
              </h3>
              {project.summary ? (
                <p className="text-sm leading-relaxed text-[var(--lima-text)]">{project.summary}</p>
              ) : (
                <p className="text-xs italic text-[var(--lima-text-muted)]">
                  {t.projects.notProvided}
                </p>
              )}
              {project.notes && (
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[var(--lima-text)]">
                  {project.notes}
                </p>
              )}
            </section>

            <section>
              <h3 className="mb-1 text-[11px] font-semibold text-[var(--lima-text-muted)]">
                {t.projects.technologies}
              </h3>
              {project.tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-[3px] border border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-2 py-0.5 font-mono text-[11px]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs italic text-[var(--lima-text-muted)]">
                  {t.projects.notProvided}
                </p>
              )}
            </section>

            <section className="border-t border-[var(--lima-divider)] pt-4">
              <h3 className="mb-2 text-[11px] font-semibold text-[var(--lima-text-muted)]">
                {t.projects.links}
              </h3>
              {hasLive || hasRepo ? (
                <div className="flex flex-wrap items-center gap-2">
                  {hasLive && (
                    <>
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onTrackEvent?.('websiteClick', project.id)}
                        className="lima-btn-primary inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-medium"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>{t.projects.openWebsite}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          onTrackEvent?.('websiteClick', project.id);
                          onOpenInBrowser(project.liveUrl!);
                        }}
                        className="lima-btn inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-medium"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>Web Explorer</span>
                      </button>
                    </>
                  )}
                  {hasRepo && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onTrackEvent?.('githubClick', project.id)}
                      className="lima-btn inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-xs font-medium"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>{t.projects.openRepository}</span>
                    </a>
                  )}
                </div>
              ) : (
                <p className="text-xs italic text-[var(--lima-text-muted)]">
                  {t.projects.notProvided}
                </p>
              )}

              {(hasLive || hasRepo) && (
                <dl className="mt-3 space-y-1 text-[11px]">
                  {hasLive && (
                    <div className="flex flex-wrap gap-2">
                      <dt className="text-[var(--lima-text-muted)]">URL:</dt>
                      <dd className="break-all font-mono text-[var(--lima-text)]">
                        {project.liveUrl}
                      </dd>
                    </div>
                  )}
                  {hasRepo && (
                    <div className="flex flex-wrap gap-2">
                      <dt className="text-[var(--lima-text-muted)]">Repo:</dt>
                      <dd className="break-all font-mono text-[var(--lima-text)]">
                        {project.repoUrl}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
            </section>

            {/* Related Projects */}
            {relatedProjects.length > 0 && onOpenRelatedProject && (
              <section className="border-t border-[var(--lima-divider)] pt-4">
                <h3 className="mb-2 text-[11px] font-semibold text-[var(--lima-text-muted)]">
                  Related Projects
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {relatedProjects.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onOpenRelatedProject(rel.id)}
                      className="flex items-center gap-2.5 rounded-[4px] border border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] p-2 text-left hover:bg-[var(--lima-accent-soft)]/50"
                    >
                      <ProjectsFolderIcon className="h-7 w-7 shrink-0" />
                      <div className="min-w-0">
                        <div className="truncate font-semibold">{rel.title}</div>
                        <div className="truncate text-[10px] text-[var(--lima-text-muted)]">
                          {rel.category}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {tab === 'screenshots' &&
          (screenshots.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {screenshots.map((shot, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className="overflow-hidden rounded-[4px] border border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] text-left transition hover:border-[var(--lima-accent)]"
                >
                  <img
                    src={shot.url}
                    alt={shot.label || `Screenshot ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-44 w-full object-cover"
                  />
                  <div className="px-2.5 py-1.5 text-[11px] text-[var(--lima-text-muted)]">
                    {shot.label || `Screenshot ${idx + 1}`}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-[var(--lima-text-muted)]">
              {t.projects.noScreenshots}
            </p>
          ))}

        {tab === 'timeline' &&
          (versions.length > 0 ? (
            <ol className="relative ml-2 border-l-2 border-[var(--lima-divider)] pl-5 space-y-4">
              {versions.map((v, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-[var(--lima-window-surface)] bg-[var(--lima-accent)]" />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--lima-text)]">
                      v{v.version}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--lima-text-muted)]">
                      {v.date}
                    </span>
                  </div>
                  {v.notes && (
                    <p className="mt-1 text-xs leading-relaxed text-[var(--lima-text)]">
                      {v.notes}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-8 text-center text-xs text-[var(--lima-text-muted)]">
              {t.projects.noVersions}
            </p>
          ))}

        {tab === 'downloads' &&
          (downloads.length > 0 ? (
            <div className="divide-y divide-[var(--lima-divider)]">
              {downloads.map((file, i) => (
                <div key={i} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <div className="font-semibold text-[var(--lima-text)]">{file.label}</div>
                    {file.size && (
                      <div className="font-mono text-[11px] tabular-nums text-[var(--lima-text-muted)]">
                        {file.size}
                      </div>
                    )}
                  </div>
                  <a
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onTrackEvent?.('download', project.id)}
                    className="lima-btn inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{t.common.download}</span>
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-xs text-[var(--lima-text-muted)]">
              {t.projects.noDownloads}
            </p>
          ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-[var(--lima-divider)] bg-[var(--lima-window-bg)] px-3 py-1 text-[11px] text-[var(--lima-text-muted)]">
        <span>{draftMode ? t.shell.draftEditMode : t.shell.publicView}</span>
        {project.updatedAt && (
          <span className="font-mono tabular-nums">
            {new Date(project.updatedAt).toLocaleDateString()}
          </span>
        )}
      </div>

      {/* Interactive Screenshot Lightbox */}
      {lightboxIdx !== null && screenshots[lightboxIdx] && (
        <div
          className="fixed inset-0 z-[9700] flex items-center justify-center bg-black/80 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setLightboxIdx(null);
          }}
        >
          <div className="relative flex max-h-[90vh] max-w-4xl flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close lightbox"
              className="self-end rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={screenshots[lightboxIdx].url}
              alt={screenshots[lightboxIdx].label}
              referrerPolicy="no-referrer"
              className="max-h-[75vh] max-w-full rounded border border-white/20 object-contain"
            />
            <div className="flex items-center gap-4 text-xs text-white">
              <button
                type="button"
                disabled={screenshots.length <= 1}
                onClick={() =>
                  setLightboxIdx((i) =>
                    i === null ? 0 : (i - 1 + screenshots.length) % screenshots.length,
                  )
                }
                aria-label="Previous screenshot"
                className="rounded bg-white/15 p-1.5 hover:bg-white/25 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>
                {screenshots[lightboxIdx].label || `Screenshot ${lightboxIdx + 1}`} (
                {lightboxIdx + 1} / {screenshots.length})
              </span>
              <button
                type="button"
                disabled={screenshots.length <= 1}
                onClick={() =>
                  setLightboxIdx((i) => (i === null ? 0 : (i + 1) % screenshots.length))
                }
                aria-label="Next screenshot"
                className="rounded bg-white/15 p-1.5 hover:bg-white/25 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
