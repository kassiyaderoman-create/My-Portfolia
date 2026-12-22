import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { ContextMenuState } from '../types/os';

interface ContextMenuProps {
  menu: ContextMenuState | null;
  onClose: () => void;
}

export function ContextMenu({ menu, onClose }: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ x: 0, y: 0 });

  useLayoutEffect(() => {
    if (!menu || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = Math.min(menu.x, window.innerWidth - rect.width - 8);
    const y = Math.min(menu.y, window.innerHeight - rect.height - 8);
    setCoords({ x: Math.max(8, x), y: Math.max(8, y) });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const handlePointer = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handlePointer);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  return (
    <div
      ref={ref}
      role="menu"
      style={{
        left: `${coords.x}px`,
        top: `${coords.y}px`,
        borderColor: 'var(--lima-btn-border)',
      }}
      className="fixed z-[9500] min-w-[186px] rounded-[2px] border bg-[#f7f7f5] p-1 shadow-[2px_4px_12px_rgba(0,0,0,0.28)]"
    >
      {menu.items.map((item) => (
        <div key={item.id}>
          {item.dividerBefore && <div className="my-1 h-px bg-[#d6d3c9]" />}
          <button
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={() => {
              onClose();
              item.onSelect();
            }}
            className="flex w-full items-center gap-2 rounded-[2px] px-2.5 py-1.5 text-left text-xs text-[#1c222a] transition-colors hover:bg-[var(--lima-accent)] hover:text-white disabled:opacity-45 disabled:hover:bg-transparent disabled:hover:text-[#1c222a]"
          >
            <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center">
              {item.checked && <Check className="h-3 w-3" />}
            </span>
            <span className="flex-1 whitespace-nowrap">{item.label}</span>
          </button>
        </div>
      ))}
    </div>
  );
}
