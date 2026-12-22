import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Pause,
  Play,
  RotateCw,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { WALLPAPERS } from '../data/wallpapers';
import { CustomPicture, WallpaperId } from '../types/os';

interface MyPicturesAppProps {
  customPictures: CustomPicture[];
  onAddPicture: (picture: CustomPicture) => void;
  onRemovePicture: (id: string) => void;
  onSetWallpaper: (wallpaper: WallpaperId, customUrl?: string) => void;
}

interface GalleryItem {
  id: string;
  name: string;
  url: string;
  wallpaperId?: WallpaperId;
  isCustom: boolean;
}

export function MyPicturesApp({
  customPictures,
  onAddPicture,
  onRemovePicture,
  onSetWallpaper,
}: MyPicturesAppProps) {
  const items: GalleryItem[] = [
    ...WALLPAPERS.filter((w) => w.imageUrl).map((w) => ({
      id: `wp-${w.id}`,
      name: w.label,
      url: w.imageUrl!,
      wallpaperId: w.id,
      isCustom: false,
    })),
    ...customPictures.map((p) => ({
      id: p.id,
      name: p.name,
      url: p.dataUrl,
      isCustom: true,
    })),
  ];

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [slideshow, setSlideshow] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const safeIndex = Math.min(selectedIndex, Math.max(0, items.length - 1));
  const current = items[safeIndex];

  useEffect(() => {
    if (!slideshow || items.length < 2) return;
    const id = window.setInterval(() => {
      setSelectedIndex((prev) => (prev + 1) % items.length);
      setRotation(0);
      setZoom(1);
    }, 3200);
    return () => window.clearInterval(id);
  }, [slideshow, items.length]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNotice('Please select a valid image file.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setNotice('Image exceeds 4 MB local storage limit. Choose a smaller photo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onAddPicture({
          id: `pic-${Date.now()}`,
          name: file.name,
          dataUrl: reader.result,
          addedAt: new Date().toISOString(),
        });
        setSelectedIndex(items.length);
        setNotice(`Added "${file.name}".`);
      }
    };
    reader.readAsDataURL(file);
  };

  const applyWallpaper = () => {
    if (!current) return;
    if (current.isCustom) {
      onSetWallpaper('custom', current.url);
    } else if (current.wallpaperId) {
      onSetWallpaper(current.wallpaperId);
    }
    setNotice(`Set "${current.name}" as desktop wallpaper.`);
  };

  return (
    <div className="flex h-full flex-col bg-[var(--lima-window-bg)] text-xs text-[var(--lima-text)]">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUpload}
      />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-2.5 py-1.5">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="lima-btn-primary flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs font-medium"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Upload Photo</span>
        </button>

        <button
          type="button"
          onClick={applyWallpaper}
          disabled={!current}
          className="lima-btn flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs disabled:opacity-45"
        >
          <ImageIcon className="h-3.5 w-3.5" />
          <span>Set as Wallpaper</span>
        </button>

        <button
          type="button"
          onClick={() => setSlideshow((s) => !s)}
          disabled={items.length < 2}
          className="lima-btn flex items-center gap-1 rounded-[3px] px-2 py-1 text-xs disabled:opacity-45"
        >
          {slideshow ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span>{slideshow ? 'Stop' : 'Slideshow'}</span>
        </button>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            aria-label="Zoom out"
            className="lima-btn flex h-7 w-7 items-center justify-center rounded-[3px]"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
            aria-label="Zoom in"
            className="lima-btn flex h-7 w-7 items-center justify-center rounded-[3px]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            aria-label="Rotate clockwise"
            className="lima-btn flex h-7 w-7 items-center justify-center rounded-[3px]"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          {current?.isCustom && (
            <button
              type="button"
              onClick={() => {
                onRemovePicture(current.id);
                setSelectedIndex(0);
              }}
              aria-label="Remove uploaded picture"
              className="lima-btn flex h-7 w-7 items-center justify-center rounded-[3px] text-[#9c2b1f]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="border-b border-[var(--lima-divider)] bg-[var(--lima-accent-soft)] px-3 py-1 text-[11px] text-[var(--lima-text)]">
          {notice}
        </div>
      )}

      {/* Main Viewer */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#262e39] p-4">
        {current ? (
          <>
            <img
              src={current.url}
              alt={current.name}
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
              }}
              className="max-h-full max-w-full rounded-[2px] object-contain shadow-2xl transition-transform duration-150"
            />
            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIndex((prev) => (prev - 1 + items.length) % items.length);
                    setRotation(0);
                    setZoom(1);
                  }}
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/65"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIndex((prev) => (prev + 1) % items.length);
                    setRotation(0);
                    setZoom(1);
                  }}
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/65"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </>
        ) : (
          <div className="text-white/70">No pictures available.</div>
        )}
      </div>

      {/* Filmstrip */}
      <div className="flex items-center gap-2 overflow-x-auto border-t border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] p-2">
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setSelectedIndex(idx);
              setRotation(0);
              setZoom(1);
            }}
            className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-[3px] border-2 transition-all ${
              idx === safeIndex
                ? 'border-[var(--lima-accent)] shadow-sm'
                : 'border-transparent opacity-75 hover:opacity-100'
            }`}
          >
            <img src={item.url} alt={item.name} className="h-full w-full object-cover" />
          </button>
        ))}
      </div>

      {/* Status */}
      <div className="flex items-center justify-between border-t border-[var(--lima-divider)] bg-[var(--lima-window-bg)] px-3 py-1 text-[11px] text-[var(--lima-text-muted)]">
        <span className="truncate">{current?.name ?? '—'}</span>
        <span className="font-mono tabular-nums">
          {items.length > 0 ? `${safeIndex + 1} / ${items.length}` : '0 / 0'} · {Math.round(zoom * 100)}%
        </span>
      </div>
    </div>
  );
}
