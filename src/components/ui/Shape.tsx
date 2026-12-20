type Kind = 'jagged' | 'star' | 'bolt' | 'crown' | 'underline' | 'arrow';

const PATHS: Record<Kind, { viewBox: string; d: string; stroke?: boolean }> = {
  jagged: { viewBox: '0 0 100 100', d: 'M50 0 61 18 82 8 80 31 100 38 84 54 96 74 73 75 68 98 50 85 32 98 27 75 4 74 16 54 0 38 20 31 18 8 39 18Z' },
  star: { viewBox: '0 0 100 100', d: 'M50 0 58 42 100 50 58 58 50 100 42 58 0 50 42 42Z' },
  bolt: { viewBox: '0 0 60 100', d: 'M38 0 0 58h24L16 100 60 36H35Z' },
  crown: { viewBox: '0 0 120 70', d: 'M6 64 14 10l28 30L60 4l18 36 28-30 8 54Z', stroke: true },
  underline: { viewBox: '0 0 200 24', d: 'M4 18C50 6 120 4 196 10M30 20c40-6 90-8 140-4', stroke: true },
  arrow: { viewBox: '0 0 120 40', d: 'M4 26C40 10 80 10 108 22M92 8l18 14-20 10', stroke: true },
};

/** Decorative SVG shapes from the poster language. Hidden from screen readers. */
export function Shape({ kind, color = 'currentColor', className = '' }: { kind: Kind; color?: string; className?: string }) {
  const p = PATHS[kind];
  return (
    <svg viewBox={p.viewBox} aria-hidden className={className} fill={p.stroke ? 'none' : color} stroke={p.stroke ? color : 'none'}
      strokeWidth={p.stroke ? 6 : 0} strokeLinecap="round" strokeLinejoin="round">
      <path d={p.d} />
    </svg>
  );
}
