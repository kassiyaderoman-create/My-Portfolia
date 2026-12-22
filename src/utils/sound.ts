let audioCtx: AudioContext | null = null;
let globalVolume = 0.7;

export function setSoundVolume(volumePercent: number): void {
  globalVolume = Math.max(0, Math.min(1, volumePercent / 100));
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Ignore autoplay restrictions before user gesture
    });
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  delaySec = 0,
  endFrequency?: number,
): void {
  if (globalVolume <= 0) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const scaledPeak = Math.max(0.0002, gainPeak * globalVolume);

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (endFrequency) {
    osc.frequency.exponentialRampToValueAtTime(endFrequency, now + durationSec);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(scaledPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playBootChime(enabled: boolean): void {
  if (!enabled) return;
  playTone(261.63, 0.55, 'sine', 0.06, 0.0);
  playTone(329.63, 0.58, 'sine', 0.055, 0.12);
  playTone(392.0, 0.65, 'sine', 0.05, 0.24);
  playTone(523.25, 0.85, 'triangle', 0.04, 0.36);
}

export function playOpenWindowSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 0.08, 'sine', 0.035, 0, 587.33);
}

export function playCloseWindowSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(460, 0.08, 'sine', 0.03, 0, 310);
}

export function playClickSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(760, 0.035, 'triangle', 0.022, 0, 520);
}

export function playNotificationSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 0.1, 'sine', 0.035, 0);
  playTone(880, 0.16, 'sine', 0.03, 0.09);
}

export function playChimePreview(): void {
  playBootChime(true);
}
