import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { ProjectItem } from '../types/os';
import { ProjectsFolderIcon, RecycleBinIcon } from '../components/LimaIcons';

interface RecycleBinAppProps {
  items: ProjectItem[];
  onRestore: (id: string) => void;
  onRestoreAll: () => void;
  onEmpty: () => void;
  onDeletePermanent: (id: string) => void;
}

export function RecycleBinApp({
  items,
  onRestore,
  onRestoreAll,
  onEmpty,
  onDeletePermanent,
}: RecycleBinAppProps) {
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  return (
    <div className="flex h-full flex-col bg-[var(--lima-window-bg)] text-xs text-[var(--lima-text)]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-2.5 py-2">
        <button
          type="button"
          onClick={onRestoreAll}
          disabled={items.length === 0}
          className="lima-btn flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs disabled:opacity-45"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restore All</span>
        </button>

        {confirmEmpty ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-[#9c2b1f]">Delete all permanently?</span>
            <button
              type="button"
              onClick={() => {
                onEmpty();
                setConfirmEmpty(false);
              }}
              className="lima-btn-primary rounded-[3px] px-2.5 py-1 text-xs"
            >
              Confirm Empty
            </button>
            <button
              type="button"
              onClick={() => setConfirmEmpty(false)}
              className="lima-btn rounded-[3px] px-2 py-1 text-xs"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmEmpty(true)}
            disabled={items.length === 0}
            className="lima-btn flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs text-[#9c2b1f] disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Empty Recycle Bin</span>
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto bg-white p-4">
        {items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center py-10">
            <RecycleBinIcon className="h-14 w-14 opacity-70" hasItems={false} />
            <div className="text-sm font-semibold">Recycle Bin is empty</div>
            <p className="max-w-xs text-xs text-[var(--lima-text-muted)]">
              Projects removed from My Projects appear here so you can restore them anytime.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#efefef]">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <ProjectsFolderIcon className="h-8 w-8 shrink-0 opacity-80" />
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[var(--lima-text)]">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[var(--lima-text-muted)]">
                      {item.category} · {item.status} · {item.year}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRestore(item.id)}
                    className="lima-btn rounded-[3px] px-2.5 py-1 text-xs"
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePermanent(item.id)}
                    className="lima-btn rounded-[3px] px-2.5 py-1 text-xs text-[#9c2b1f]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Status bar */}
      <div className="border-t border-[var(--lima-divider)] bg-[var(--lima-window-bg)] px-3 py-1 text-[11px] text-[var(--lima-text-muted)]">
        {items.length} {items.length === 1 ? 'item' : 'items'} in Recycle Bin
      </div>
    </div>
  );
}
