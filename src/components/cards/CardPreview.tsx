import type { ReactNode } from 'react';
import { CARD_SIZES, type CardFormat } from './formats';

/** Shows a full-size card scaled down to `width` CSS px. The card inside keeps its real size for export. */
export function CardPreview({ format, width, children, className = '' }: { format: CardFormat; width: number; children: ReactNode; className?: string }) {
  const { width: w, height: h } = CARD_SIZES[format];
  const scale = width / w;
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ width, height: h * scale }}>
      <div style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
    </div>
  );
}
