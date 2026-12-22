import { Bell, CheckCheck, Download, FolderKanban, Info, Sparkles } from 'lucide-react';
import { DesktopNotification } from '../types/os';

interface NotificationCenterProps {
  isOpen: boolean;
  bottomOffset: number;
  notifications: DesktopNotification[];
  readIds: string[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenProject: (projectId: string) => void;
  onClose: () => void;
}

export function NotificationCenter({
  isOpen,
  bottomOffset,
  notifications,
  readIds,
  onMarkRead,
  onMarkAllRead,
  onOpenProject,
  onClose,
}: NotificationCenterProps) {
  if (!isOpen) return null;

  const publicItems = notifications.filter((n) => n.audience === 'public');
  const readSet = new Set(readIds);
  const unreadCount = publicItems.filter((n) => !readSet.has(n.id)).length;

  const iconFor = (kind: DesktopNotification['kind']) => {
    switch (kind) {
      case 'published':
        return <Sparkles className="h-3.5 w-3.5 text-emerald-600" />;
      case 'update':
        return <FolderKanban className="h-3.5 w-3.5 text-[var(--lima-accent)]" />;
      case 'download':
        return <Download className="h-3.5 w-3.5 text-amber-600" />;
      default:
        return <Info className="h-3.5 w-3.5 text-[var(--lima-text-muted)]" />;
    }
  };

  return (
    <div
      data-notif-popover="true"
      style={{ bottom: `${bottomOffset}px` }}
      className="lima-menu-enter fixed right-2 z-[9150] w-80 max-w-[calc(100vw-16px)] overflow-hidden rounded-[6px] border-2 border-[var(--lima-window-border-outer)] bg-[var(--lima-window-surface)] shadow-2xl"
    >
      <div className="lima-titlebar-active flex items-center justify-between px-3 py-2 text-white">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Bell className="h-3.5 w-3.5" />
          <span>Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}</span>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] hover:bg-white/20"
          >
            <CheckCheck className="h-3 w-3" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-[var(--lima-divider)]">
        {publicItems.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-[var(--lima-text-muted)]">
            No public announcements yet.
          </div>
        ) : (
          publicItems.map((n) => {
            const unread = !readSet.has(n.id);
            return (
              <div
                key={n.id}
                className={`p-3 text-xs transition-colors ${
                  unread ? 'bg-[var(--lima-accent-soft)]/50' : ''
                }`}
              >
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0">{iconFor(n.kind)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-[var(--lima-text)]">
                        {n.title}
                      </span>
                      {unread && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--lima-accent)]" />
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--lima-text-muted)]">
                      {n.message}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-[var(--lima-text-muted)]">
                      <span className="font-mono">
                        {n.createdAt ? new Date(n.createdAt).toLocaleDateString() : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        {n.projectId && (
                          <button
                            type="button"
                            onClick={() => {
                              onMarkRead(n.id);
                              onOpenProject(n.projectId!);
                              onClose();
                            }}
                            className="font-medium text-[var(--lima-accent)] hover:underline"
                          >
                            Open project
                          </button>
                        )}
                        {unread && (
                          <button
                            type="button"
                            onClick={() => onMarkRead(n.id)}
                            className="hover:underline"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
