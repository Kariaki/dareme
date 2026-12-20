type Size = 'sm' | 'lg';

/** Stacked DARE ME! wordmark with the red exclamation mark. */
export function Wordmark({ size = 'lg', tone = 'light', className = '' }: { size?: Size; tone?: 'light' | 'dark'; className?: string }) {
  const text = size === 'lg' ? 'text-7xl' : 'text-2xl';
  const colour = tone === 'light' ? 'text-cream' : 'text-ink';
  return (
    <div role="img" aria-label="DARE ME!" className={`font-display font-black italic leading-[0.82] tracking-[-0.04em] ${text} ${colour} ${className}`}>
      <span aria-hidden className="block">DARE</span>
      <span aria-hidden className="block">
        ME<span className="text-cherry">!</span>
      </span>
    </div>
  );
}
