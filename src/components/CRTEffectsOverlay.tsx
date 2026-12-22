interface CRTEffectsOverlayProps {
  enabled: boolean;
  intensity: number; // 0 to 100
  glow: boolean;
  reducedMotion: boolean;
}

const NOISE_SVG_DATA_URI =
  "data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.6'/%3E%3C/svg%3E";

export function CRTEffectsOverlay({
  enabled,
  intensity,
  glow,
  reducedMotion,
}: CRTEffectsOverlayProps) {
  if (!enabled || intensity <= 0) return null;

  const strength = Math.max(0, Math.min(100, intensity)) / 100;
  const scanlineOpacity = (0.04 + strength * 0.12).toFixed(3);
  const grainOpacity = (0.015 + strength * 0.045).toFixed(3);
  const glowOpacity = (0.06 + strength * 0.18).toFixed(3);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9200] overflow-hidden"
    >
      {/* Subtle horizontal CRT scanlines */}
      <div
        className="absolute inset-0"
        style={{
          opacity: Number(scanlineOpacity),
          backgroundImage:
            'repeating-linear-gradient(to bottom, rgba(0, 0, 0, 0.45) 0px, rgba(0, 0, 0, 0.45) 1px, transparent 1px, transparent 3px)',
        }}
      />

      {/* Subtle analog film grain / phosphor noise */}
      <div
        className={reducedMotion ? 'absolute inset-0' : 'lima-crt-grain absolute -inset-4'}
        style={{
          opacity: Number(grainOpacity),
          backgroundImage: `url("${NOISE_SVG_DATA_URI}")`,
          backgroundSize: '180px 180px',
          mixBlendMode: 'overlay',
        }}
      />

      {/* Gentle CRT phosphor edge vignette and inner screen glow */}
      {glow && (
        <div
          className="absolute inset-0"
          style={{
            opacity: Number(glowOpacity),
            boxShadow:
              'inset 0 0 110px rgba(8, 28, 62, 0.72), inset 0 0 36px rgba(132, 204, 255, 0.28)',
            background:
              'radial-gradient(ellipse 85% 80% at 50% 45%, rgba(180, 226, 255, 0.14) 0%, transparent 62%, rgba(4, 16, 40, 0.42) 100%)',
          }}
        />
      )}
    </div>
  );
}
