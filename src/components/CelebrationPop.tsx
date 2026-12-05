import { useEffect, useState } from 'react';

interface CelebrationPopProps {
  triggerKey: number | string;
  variant?: 'emerald' | 'gold';
  intensity?: 'run' | 'full';
}

interface BurstOrigin {
  id: number;
  xPercent: number;
  yPercent: number;
  ringDelayMs: number;
}

interface PopParticle {
  id: string;
  originX: number;
  originY: number;
  angle: number;
  distance: number;
  color: string;
  size: number;
  delayMs: number;
}

const EMERALD_PALETTE = ['#059669', '#10b981', '#34d399', '#f59e0b', '#1c1917'];
const GOLD_PALETTE = ['#059669', '#10b981', '#f59e0b', '#fbbf24', '#1c1917'];

const FULLSCREEN_ORIGINS: BurstOrigin[] = [
  { id: 0, xPercent: 50, yPercent: 46, ringDelayMs: 0 },
  { id: 1, xPercent: 18, yPercent: 24, ringDelayMs: 60 },
  { id: 2, xPercent: 82, yPercent: 24, ringDelayMs: 90 },
  { id: 3, xPercent: 20, yPercent: 76, ringDelayMs: 120 },
  { id: 4, xPercent: 80, yPercent: 76, ringDelayMs: 140 },
];

export function CelebrationPop({
  triggerKey,
  variant = 'emerald',
  intensity = 'full',
}: CelebrationPopProps) {
  const [activeBurstId, setActiveBurstId] = useState<string | null>(null);
  const [particles, setParticles] = useState<PopParticle[]>([]);

  useEffect(() => {
    const normalizedKey = String(triggerKey);
    const isEmpty =
      triggerKey === 0 || triggerKey === '' || normalizedKey === '0';
    if (isEmpty) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const palette = variant === 'emerald' ? EMERALD_PALETTE : GOLD_PALETTE;
    const perOriginCount = intensity === 'full' ? 12 : 8;
    const baseDistance = intensity === 'full' ? 110 : 84;
    const stepDistance = intensity === 'full' ? 54 : 38;

    const generated: PopParticle[] = FULLSCREEN_ORIGINS.flatMap((origin) =>
      Array.from({ length: perOriginCount }, (_, idx) => ({
        id: `${origin.id}-${idx}`,
        originX: origin.xPercent,
        originY: origin.yPercent,
        angle: Math.round((360 / perOriginCount) * idx + (idx % 2 === 0 ? 7 : -7)),
        distance: baseDistance + (idx % 3) * stepDistance,
        color: palette[(idx + origin.id) % palette.length],
        size: idx % 3 === 0 ? 10 : 7,
        delayMs: origin.ringDelayMs,
      }))
    );

    setParticles(generated);
    setActiveBurstId(normalizedKey);

    const timer = window.setTimeout(() => {
      setActiveBurstId((current) => (current === normalizedKey ? null : current));
    }, 1050);

    return () => window.clearTimeout(timer);
  }, [triggerKey, variant, intensity]);

  if (activeBurstId === null) return null;

  const flashBackground =
    variant === 'emerald'
      ? 'radial-gradient(circle at center, rgba(16, 185, 129, 0.24) 0%, rgba(16, 185, 129, 0.14) 55%, rgba(16, 185, 129, 0.22) 100%)'
      : 'radial-gradient(circle at center, rgba(245, 158, 11, 0.26) 0%, rgba(16, 185, 129, 0.14) 55%, rgba(245, 158, 11, 0.22) 100%)';

  return (
    <div
      key={activeBurstId}
      data-testid="fullscreen-pop-effect"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <div
        className="celebration-screen-flash"
        style={{ background: flashBackground }}
      />

      {FULLSCREEN_ORIGINS.map((origin) => (
        <div
          key={origin.id}
          className="absolute"
          style={{ left: `${origin.xPercent}%`, top: `${origin.yPercent}%` }}
        >
          <span
            className={`celebration-ring ${
              variant === 'gold' ? 'celebration-ring-gold' : ''
            }`}
            style={{ animationDelay: `${origin.ringDelayMs}ms` }}
          />
        </div>
      ))}

      {particles.map((p) => (
        <span
          key={p.id}
          className="celebration-particle"
          style={{
            left: `${p.originX}%`,
            top: `${p.originY}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            animationDelay: `${p.delayMs}ms`,
            ['--pop-angle' as string]: `${p.angle}deg`,
            ['--pop-dist' as string]: `${p.distance}px`,
          }}
        />
      ))}
    </div>
  );
}
