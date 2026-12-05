interface SadEmojiBackdropProps {
  visible: boolean;
}

const EMOJI_SPOTS = [
  { id: 1, left: '6%', top: '14%', rotate: '-10deg', delay: '0ms' },
  { id: 2, left: '22%', top: '10%', rotate: '8deg', delay: '60ms' },
  { id: 3, left: '78%', top: '12%', rotate: '-8deg', delay: '90ms' },
  { id: 4, left: '92%', top: '18%', rotate: '12deg', delay: '120ms' },
  { id: 5, left: '4%', top: '44%', rotate: '6deg', delay: '80ms' },
  { id: 6, left: '94%', top: '46%', rotate: '-10deg', delay: '110ms' },
  { id: 7, left: '8%', top: '76%', rotate: '-12deg', delay: '140ms' },
  { id: 8, left: '26%', top: '88%', rotate: '8deg', delay: '160ms' },
  { id: 9, left: '72%', top: '86%', rotate: '-6deg', delay: '180ms' },
  { id: 10, left: '90%', top: '78%', rotate: '10deg', delay: '200ms' },
  { id: 11, left: '48%', top: '8%', rotate: '4deg', delay: '50ms' },
  { id: 12, left: '50%', top: '90%', rotate: '-5deg', delay: '170ms' },
];

export function SadEmojiBackdrop({ visible }: SadEmojiBackdropProps) {
  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="sad-emoji-backdrop"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none transition-opacity duration-300"
      style={{
        background:
          'radial-gradient(circle at center, rgba(153, 27, 27, 0.9) 0%, rgba(69, 10, 10, 0.96) 100%)',
      }}
    >
      {EMOJI_SPOTS.map((spot) => (
        <span
          key={spot.id}
          className="absolute text-4xl sm:text-5xl opacity-65 animate-sad-emoji"
          style={{
            left: spot.left,
            top: spot.top,
            animationDelay: spot.delay,
            ['--sad-rot' as string]: spot.rotate,
          }}
        >
          🥲
        </span>
      ))}
    </div>
  );
}
