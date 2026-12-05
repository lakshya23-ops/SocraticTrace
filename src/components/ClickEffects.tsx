import { useEffect, useState } from 'react';

interface ClickBurst {
  id: number;
  x: number;
  y: number;
}

const SPARK_ANGLES = [0, 60, 120, 180, 240, 300];

export function ClickEffects() {
  const [bursts, setBursts] = useState<ClickBurst[]>([]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      return;
    }

    let nextId = 1;
    const timers: number[] = [];

    const handlePointerDown = (event: PointerEvent) => {
      const id = nextId++;
      const burst: ClickBurst = {
        id,
        x: event.clientX,
        y: event.clientY,
      };

      setBursts((prev) => [...prev.slice(-7), burst]);

      const timerId = window.setTimeout(() => {
        setBursts((prev) => prev.filter((item) => item.id !== id));
      }, 460);
      timers.push(timerId);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  if (bursts.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
    >
      {bursts.map((burst) => (
        <div
          key={burst.id}
          className="fixed left-0 top-0"
          style={{
            transform: `translate3d(${burst.x}px, ${burst.y}px, 0)`,
          }}
        >
          <span className="click-ring" />
          <span className="click-halo" />
          {SPARK_ANGLES.map((angle) => (
            <span
              key={angle}
              className="click-spark"
              style={{
                ['--spark-angle' as string]: `${angle}deg`,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
