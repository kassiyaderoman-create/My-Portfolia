import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ListMusic,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface Track {
  id: string;
  title: string;
  source: 'synth' | 'file';
  url?: string;
  notes?: number[];
  bpm?: number;
}

interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  builtin?: boolean;
}

type RepeatMode = 'off' | 'all' | 'one';

const PLAYLIST_STORAGE_KEY = 'lima_os_media_playlists_v2';

const BUILTIN_SYNTH_TRACKS: Track[] = [
  {
    id: 'synth-horizon',
    title: 'Horizon Chord (Synth)',
    source: 'synth',
    notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 369.99],
    bpm: 92,
  },
  {
    id: 'synth-meadow',
    title: 'Morning Arpeggio (Synth)',
    source: 'synth',
    notes: [293.66, 369.99, 440.0, 587.33, 554.37, 440.0, 369.99, 329.63],
    bpm: 112,
  },
  {
    id: 'synth-cloudroom',
    title: 'Cloud Chamber Pad (Dreamcore)',
    source: 'synth',
    notes: [220.0, 261.63, 329.63, 392.0, 349.23, 329.63, 293.66, 261.63],
    bpm: 68,
  },
  {
    id: 'synth-twilight',
    title: 'Twilight Poolcore Echo (Synth)',
    source: 'synth',
    notes: [329.63, 392.0, 493.88, 587.33, 493.88, 440.0, 392.0, 329.63],
    bpm: 78,
  },
];

const DEFAULT_PLAYLISTS: Playlist[] = [
  {
    id: 'pl-dreamcore',
    name: 'Dreamcore Synths',
    trackIds: BUILTIN_SYNTH_TRACKS.map((t) => t.id),
    builtin: true,
  },
  {
    id: 'pl-favorites',
    name: 'Favorites',
    trackIds: ['synth-horizon', 'synth-cloudroom'],
    builtin: true,
  },
  {
    id: 'pl-local',
    name: 'Local Audio',
    trackIds: [],
    builtin: true,
  },
];

function loadSavedPlaylists(): Playlist[] {
  try {
    const raw = window.localStorage.getItem(PLAYLIST_STORAGE_KEY);
    if (!raw) return DEFAULT_PLAYLISTS;
    const parsed = JSON.parse(raw) as Playlist[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_PLAYLISTS;
    const validIds = new Set(BUILTIN_SYNTH_TRACKS.map((t) => t.id));
    return parsed.map((pl) => ({
      ...pl,
      // Only restore built-in track references (blob URLs are session-only)
      trackIds: Array.isArray(pl.trackIds) ? pl.trackIds.filter((id) => validIds.has(id)) : [],
    }));
  } catch {
    return DEFAULT_PLAYLISTS;
  }
}

export function MediaPlayerApp() {
  const [tracks, setTracks] = useState<Track[]>(BUILTIN_SYNTH_TRACKS);
  const [playlists, setPlaylists] = useState<Playlist[]>(() => loadSavedPlaylists());
  const [activePlaylistId, setActivePlaylistId] = useState<string>('pl-dreamcore');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [creatingPlaylist, setCreatingPlaylist] = useState(false);

  const [activeTrackId, setActiveTrackId] = useState<string>(BUILTIN_SYNTH_TRACKS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('all');
  const [volume, setVolume] = useState(0.5);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const synthTimerRef = useRef<number | null>(null);
  const synthCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);

  // Persist playlist metadata (built-in track IDs only, no blob URLs)
  useEffect(() => {
    try {
      const builtinSet = new Set(BUILTIN_SYNTH_TRACKS.map((t) => t.id));
      const serializable = playlists.map((pl) => ({
        ...pl,
        trackIds: pl.trackIds.filter((id) => builtinSet.has(id)),
      }));
      window.localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage errors
    }
  }, [playlists]);

  const activePlaylist = useMemo(
    () => playlists.find((pl) => pl.id === activePlaylistId) ?? playlists[0],
    [playlists, activePlaylistId],
  );

  const playlistTracks = useMemo(() => {
    if (!activePlaylist) return [];
    const byId = new Map(tracks.map((t) => [t.id, t]));
    return activePlaylist.trackIds.map((id) => byId.get(id)).filter((t): t is Track => Boolean(t));
  }, [activePlaylist, tracks]);

  const activeIndex = Math.max(
    0,
    playlistTracks.findIndex((t) => t.id === activeTrackId),
  );
  const currentTrack =
    tracks.find((t) => t.id === activeTrackId) ?? playlistTracks[0] ?? tracks[0];

  const stopSynth = () => {
    if (synthTimerRef.current !== null) {
      window.clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopSynth();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Draw live spectrum bars
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bars = 26;
    let phase = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0c1829';
      ctx.fillRect(0, 0, w, h);

      const barW = w / bars;
      const analyser = analyserRef.current;

      if (currentTrack?.source === 'file' && analyser && isPlaying) {
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        for (let i = 0; i < bars; i++) {
          const val = data[i * 2] ?? 0;
          const barH = Math.max(3, (val / 255) * (h - 14));
          const grad = ctx.createLinearGradient(0, h - barH, 0, h);
          grad.addColorStop(0, '#85e875');
          grad.addColorStop(0.55, '#46a3e8');
          grad.addColorStop(1, '#1d5bd6');
          ctx.fillStyle = grad;
          ctx.fillRect(i * barW + 2, h - barH - 4, barW - 4, barH);
        }
      } else {
        phase += isPlaying ? 0.14 : 0.015;
        for (let i = 0; i < bars; i++) {
          const level = isPlaying
            ? (Math.sin(phase + i * 0.55) * 0.35 + 0.5) *
              (h - 22) *
              (muted ? 0.12 : Math.max(0.25, volume))
            : 4;
          const barH = Math.max(3, level);
          ctx.fillStyle = isPlaying ? '#4aa7f5' : '#2c415e';
          ctx.fillRect(i * barW + 2, h - barH - 4, barW - 4, barH);
        }
      }
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, muted, volume, currentTrack]);

  // Synth playback
  useEffect(() => {
    stopSynth();
    if (!isPlaying || currentTrack?.source !== 'synth') return;

    const notes = currentTrack.notes ?? [261.63, 329.63, 392.0];
    const intervalMs = Math.round((60 / (currentTrack.bpm ?? 92)) * 1000);
    let step = 0;

    const playStep = () => {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      if (!synthCtxRef.current) synthCtxRef.current = new AudioCtor();
      const ctx = synthCtxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = currentTrack.id === 'synth-cloudroom' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(notes[step % notes.length], ctx.currentTime);
      const level = muted ? 0.0001 : Math.max(0.001, volume * 0.08);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(level, ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + intervalMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + intervalMs / 1000 + 0.04);
      step += 1;
      setCurrentTime((t) => t + intervalMs / 1000);
    };

    playStep();
    synthTimerRef.current = window.setInterval(playStep, intervalMs);
    return stopSynth;
  }, [isPlaying, currentTrack, volume, muted]);

  // Audio element playback
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
    if (currentTrack?.source === 'file' && isPlaying) {
      if (!synthCtxRef.current) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtor) synthCtxRef.current = new AudioCtor();
      }
      if (synthCtxRef.current && !mediaSourceRef.current) {
        try {
          mediaSourceRef.current = synthCtxRef.current.createMediaElementSource(audio);
          analyserRef.current = synthCtxRef.current.createAnalyser();
          analyserRef.current.fftSize = 64;
          mediaSourceRef.current.connect(analyserRef.current);
          analyserRef.current.connect(synthCtxRef.current.destination);
        } catch {
          // Ignore duplicate source errors
        }
      }
      void audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, [isPlaying, currentTrack, volume, muted]);

  const advanceTrack = (direction: 1 | -1, ended = false) => {
    if (playlistTracks.length === 0) return;
    if (ended && repeat === 'one') {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        void audioRef.current.play().catch(() => setIsPlaying(false));
      }
      setCurrentTime(0);
      return;
    }
    if (shuffle && playlistTracks.length > 1) {
      const candidates = playlistTracks.filter((t) => t.id !== currentTrack?.id);
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      if (next) {
        setActiveTrackId(next.id);
        setCurrentTime(0);
      }
      return;
    }
    const nextIdx = activeIndex + direction;
    if (ended && repeat === 'off' && nextIdx >= playlistTracks.length) {
      setIsPlaying(false);
      setCurrentTime(0);
      return;
    }
    const wrapped = (nextIdx + playlistTracks.length) % playlistTracks.length;
    const target = playlistTracks[wrapped];
    if (target) {
      setActiveTrackId(target.id);
      setCurrentTime(0);
    }
  };

  const handleUploadAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    const added: Track[] = files.map((file) => ({
      id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: file.name.replace(/\.[^/.]+$/, ''),
      source: 'file',
      url: URL.createObjectURL(file),
    }));
    const addedIds = added.map((t) => t.id);
    setTracks((prev) => [...prev, ...added]);
    setPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === 'pl-local' || pl.id === activePlaylistId
          ? { ...pl, trackIds: [...pl.trackIds, ...addedIds.filter((id) => !pl.trackIds.includes(id))] }
          : pl,
      ),
    );
    setActiveTrackId(added[0].id);
    setCurrentTime(0);
    setIsPlaying(true);
  };

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPlaylistName.trim().slice(0, 32);
    if (!clean) return;
    const id = `pl-${Date.now()}`;
    setPlaylists((prev) => [...prev, { id, name: clean, trackIds: [] }]);
    setActivePlaylistId(id);
    setNewPlaylistName('');
    setCreatingPlaylist(false);
  };

  const handleDeletePlaylist = (plId: string) => {
    const target = playlists.find((p) => p.id === plId);
    if (!target || target.builtin) return;
    setPlaylists((prev) => prev.filter((p) => p.id !== plId));
    if (activePlaylistId === plId) {
      setActivePlaylistId('pl-dreamcore');
    }
  };

  const handleMoveTrack = (trackId: string, dir: -1 | 1) => {
    if (!activePlaylist) return;
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== activePlaylist.id) return pl;
        const idx = pl.trackIds.indexOf(trackId);
        const target = idx + dir;
        if (idx < 0 || target < 0 || target >= pl.trackIds.length) return pl;
        const nextIds = [...pl.trackIds];
        [nextIds[idx], nextIds[target]] = [nextIds[target], nextIds[idx]];
        return { ...pl, trackIds: nextIds };
      }),
    );
  };

  const handleRemoveFromPlaylist = (trackId: string) => {
    if (!activePlaylist) return;
    setPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === activePlaylist.id
          ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }
          : pl,
      ),
    );
  };

  const handleToggleFavorite = (trackId: string) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== 'pl-favorites') return pl;
        return pl.trackIds.includes(trackId)
          ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }
          : { ...pl, trackIds: [...pl.trackIds, trackId] };
      }),
    );
  };

  const stopPlayback = () => {
    setIsPlaying(false);
    stopSynth();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setCurrentTime(0);
  };

  const cycleRepeat = () => {
    setRepeat((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  };

  const formatTime = (sec: number) => {
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };

  const favIds = new Set(playlists.find((p) => p.id === 'pl-favorites')?.trackIds ?? []);

  return (
    <div className="flex h-full flex-col bg-[var(--lima-window-bg)] text-xs text-[var(--lima-text)]">
      <input
        ref={fileRef}
        type="file"
        accept="audio/*"
        multiple
        className="hidden"
        onChange={handleUploadAudio}
      />

      {currentTrack?.source === 'file' && (
        <audio
          ref={audioRef}
          src={currentTrack.url}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onEnded={() => advanceTrack(1, true)}
        />
      )}

      {/* Visualizer Screen */}
      <div className="relative bg-[#0c1829] p-3">
        <canvas ref={canvasRef} width={480} height={104} className="h-24 w-full rounded-[3px]" />
        <div className="mt-2 flex items-center justify-between gap-2 text-white">
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-semibold">{currentTrack?.title}</div>
            <div className="truncate text-[11px] text-[#9cb9dc]">
              {activePlaylist?.name} ·{' '}
              {currentTrack?.source === 'synth' ? 'Web Audio synthesizer' : 'Local audio file'}
            </div>
          </div>
          <span className="shrink-0 font-mono text-xs tabular-nums text-[#85e875]">
            {formatTime(currentTime)}
            {currentTrack?.source === 'file' && duration > 0 ? ` / ${formatTime(duration)}` : ''}
          </span>
        </div>
      </div>

      {/* Seek bar for uploaded files */}
      {currentTrack?.source === 'file' && duration > 0 && (
        <div className="bg-[#182940] px-3 pb-2">
          <input
            type="range"
            min={0}
            max={duration}
            step={0.5}
            value={currentTime}
            onChange={(e) => {
              const t = Number(e.target.value);
              setCurrentTime(t);
              if (audioRef.current) audioRef.current.currentTime = t;
            }}
            aria-label="Seek audio position"
            className="w-full accent-[#58b6ff]"
          />
        </div>
      )}

      {/* Transport Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[var(--lima-divider)] bg-[var(--lima-window-subtle)] px-3 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => advanceTrack(-1)}
            aria-label="Previous track"
            className="lima-btn flex h-8 w-8 items-center justify-center rounded-[3px]"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="lima-btn-primary flex h-8 w-10 items-center justify-center rounded-[3px]"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={stopPlayback}
            aria-label="Stop"
            className="lima-btn flex h-8 w-8 items-center justify-center rounded-[3px]"
          >
            <Square className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => advanceTrack(1)}
            aria-label="Next track"
            className="lima-btn flex h-8 w-8 items-center justify-center rounded-[3px]"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShuffle((s) => !s)}
            aria-label="Toggle shuffle"
            title={shuffle ? 'Shuffle: On' : 'Shuffle: Off'}
            className={`flex h-7 w-7 items-center justify-center rounded-[3px] ml-1 ${
              shuffle ? 'lima-btn-primary' : 'lima-btn'
            }`}
          >
            <Shuffle className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={cycleRepeat}
            aria-label={`Repeat mode: ${repeat}`}
            title={`Repeat: ${repeat}`}
            className={`flex h-7 w-7 items-center justify-center rounded-[3px] ${
              repeat !== 'off' ? 'lima-btn-primary' : 'lima-btn'
            }`}
          >
            {repeat === 'one' ? (
              <Repeat1 className="h-3.5 w-3.5" />
            ) : (
              <Repeat className="h-3 w-3" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="lima-btn flex h-7 w-7 items-center justify-center rounded-[3px]"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => {
              setMuted(false);
              setVolume(Number(e.target.value));
            }}
            aria-label="Volume"
            className="w-16 accent-[var(--lima-accent)]"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="lima-btn flex items-center gap-1 rounded-[3px] px-2 py-1 text-xs"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Add Audio</span>
          </button>
        </div>
      </div>

      {/* Playlist Selector Strip */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--lima-divider)] bg-[var(--lima-window-bg)] px-2.5 py-2">
        <ListMusic className="h-3.5 w-3.5 shrink-0 text-[var(--lima-text-muted)]" />
        {playlists.map((pl) => {
          const active = pl.id === activePlaylist?.id;
          return (
            <div key={pl.id} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => setActivePlaylistId(pl.id)}
                className={`rounded-[3px] px-2 py-0.5 text-[11px] font-medium ${
                  active ? 'lima-btn-primary' : 'lima-btn'
                }`}
              >
                {pl.name} ({pl.trackIds.length})
              </button>
              {!pl.builtin && active && (
                <button
                  type="button"
                  onClick={() => handleDeletePlaylist(pl.id)}
                  aria-label={`Delete playlist ${pl.name}`}
                  title="Delete custom playlist"
                  className="ml-0.5 rounded p-0.5 text-[var(--lima-text-muted)] hover:text-[#9c2b1f]"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}

        {creatingPlaylist ? (
          <form onSubmit={handleCreatePlaylist} className="inline-flex items-center gap-1">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="Playlist name..."
              maxLength={32}
              autoFocus
              className="w-28 rounded-[2px] border border-[var(--lima-btn-border)] bg-[var(--lima-window-surface)] px-1.5 py-0.5 text-[11px]"
            />
            <button type="submit" className="lima-btn-primary rounded-[2px] px-1.5 py-0.5 text-[10px]">
              Add
            </button>
            <button
              type="button"
              onClick={() => setCreatingPlaylist(false)}
              className="lima-btn rounded-[2px] px-1.5 py-0.5 text-[10px]"
            >
              ×
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setCreatingPlaylist(true)}
            className="lima-btn inline-flex items-center gap-0.5 rounded-[3px] px-1.5 py-0.5 text-[11px]"
            title="Create playlist"
          >
            <Plus className="h-3 w-3" />
            <span>New</span>
          </button>
        )}
      </div>

      {/* Track List */}
      <div className="flex-1 overflow-y-auto bg-[var(--lima-window-surface)] p-2">
        {playlistTracks.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-[11px] text-[var(--lima-text-muted)]">
            <p>This playlist is empty. Click &ldquo;Add Audio&rdquo; to load local files or add tracks below.</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            {playlistTracks.map((track, idx) => {
              const isCurrent = track.id === currentTrack?.id;
              const isFav = favIds.has(track.id);
              return (
                <div
                  key={track.id}
                  className={`flex items-center justify-between gap-2 rounded-[3px] px-2 py-1.5 transition-colors ${
                    isCurrent
                      ? 'bg-[var(--lima-accent-soft)] font-semibold text-[var(--lima-text)]'
                      : 'hover:bg-[var(--lima-window-subtle)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTrackId(track.id);
                      setCurrentTime(0);
                      setIsPlaying(true);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span className="w-4 shrink-0 font-mono text-[10px] text-[var(--lima-text-muted)] tabular-nums">
                      {idx + 1}.
                    </span>
                    <span className="truncate">{track.title}</span>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    {track.source === 'synth' && (
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(track.id)}
                        aria-label={isFav ? 'Remove from Favorites' : 'Add to Favorites'}
                        title={isFav ? 'In Favorites' : 'Add to Favorites'}
                        className={`rounded px-1 text-[11px] ${
                          isFav ? 'text-[#d9880a]' : 'text-[var(--lima-text-muted)] hover:text-[#d9880a]'
                        }`}
                      >
                        {isFav ? '★' : '☆'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveTrack(track.id, -1)}
                      aria-label="Move track up"
                      className="rounded p-0.5 text-[var(--lima-text-muted)] hover:text-[var(--lima-text)] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === playlistTracks.length - 1}
                      onClick={() => handleMoveTrack(track.id, 1)}
                      aria-label="Move track down"
                      className="rounded p-0.5 text-[var(--lima-text-muted)] hover:text-[var(--lima-text)] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveFromPlaylist(track.id)}
                      aria-label={`Remove ${track.title} from playlist`}
                      className="rounded p-0.5 text-[var(--lima-text-muted)] hover:text-[#9c2b1f]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
