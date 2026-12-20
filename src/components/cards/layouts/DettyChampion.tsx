import { PhotoSlot } from '@/components/ui/PhotoSlot';
import { Shape } from '@/components/ui/Shape';
import { Wordmark } from '@/components/ui/Wordmark';
import { CardFrame, Domain, Invite, Rank, T, display, nickSize, titleSize, type CardData } from '../CardFrame';
import type { CSSProperties } from 'react';

const CHERRY = '#FF3B3B';
const CREAM = '#F9F5E6';

/** Bauhaus party: a grid of bold geometric tiles with the portrait in one, the title like a headline block. Motif: geometry. */
export function DettyChampion({ d }: { d: CardData }) {
  const { bg, fg, accent } = d.persona.colors;
  const pad = 64;
  const cols = 4;
  const gap = 16;
  const tile = (d.w - pad * 2 - gap * (cols - 1)) / cols;
  const rows = d.format === 'story' ? 3 : d.format === 'portrait' ? 2 : 1;
  const tiles: CSSProperties[] = [
    { background: accent, borderRadius: '50%' },
    { background: CREAM, borderRadius: '0 100% 0 0' },
    { background: CHERRY, clipPath: 'polygon(50% 0, 100% 100%, 0 100%)' },
    { background: accent },
    { background: CREAM, borderRadius: '50% 50% 0 0' },
    { background: CHERRY, borderRadius: '50%' },
    { background: accent, clipPath: 'polygon(0 0, 100% 0, 0 100%)' },
    { background: CREAM, borderRadius: '0 0 50% 50%' },
    { background: CHERRY, borderRadius: '100% 0 0 0' },
    { background: accent, borderRadius: '50% 0 50% 0' },
  ];
  const cells = rows * cols;
  const photoSpan = rows >= 2 ? 2 : 1;
  const photoCells = photoSpan * photoSpan;
  return (
    <CardFrame d={d} layout="tiles" bg={bg}>
      <div style={{ position: 'absolute', inset: 0, padding: pad, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Wordmark size="sm" tone="light" className="text-[56px]!" />
          {d.rank !== null ? (
            <div style={{ width: 150, height: 150, borderRadius: '50%', background: accent, color: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Rank d={d} style={{ fontSize: 56 }} />
            </div>
          ) : (
            <T style={{ fontSize: 26, fontWeight: 800, letterSpacing: '0.24em', color: accent }}>{d.date ?? 'DETTY DECEMBER'}</T>
          )}
        </div>

        <div aria-hidden data-deco="" style={{ marginTop: 36 * Math.max(d.k, 0.6), display: 'grid', gridTemplateColumns: `repeat(${cols}, ${tile}px)`, gridAutoRows: `${tile}px`, gap }}>
          <div style={{ gridColumn: `span ${photoSpan}`, gridRow: `span ${photoSpan}`, background: CREAM, overflow: 'hidden' }}>
            <PhotoSlot slot={d.personaId} className="size-full rounded-none! ring-0!" />
          </div>
          {Array.from({ length: cells - photoCells }, (_, i) => (
            <div key={i} style={{ background: `${fg}12` }}>
              <div style={{ width: '100%', height: '100%', ...tiles[i % tiles.length] }} />
            </div>
          ))}
        </div>

        <div style={{ flex: 1 }} />
        <T style={{ ...display, fontSize: nickSize(d, d.w - pad * 2, 96), lineHeight: 1, color: accent }}>{d.nickname}</T>
        <T as="h1" style={{ ...display, marginTop: 10, fontSize: titleSize(d, d.w - pad * 2, 150 * Math.max(d.k, 0.56), true), lineHeight: 0.84, color: fg, textTransform: 'uppercase' }}>{d.persona.title}</T>
        <Shape kind="underline" color={accent} className="mt-[14px] h-[40px] w-[520px]" />
        <T style={{ fontSize: 40, lineHeight: 1.2, fontWeight: 600, color: fg, marginTop: 10 }}>{d.persona.tagline}</T>

        <div style={{ display: 'flex', marginTop: 34 * d.k, borderTop: `5px solid ${fg}`, borderBottom: `5px solid ${fg}` }}>
          <div data-card-stat="" style={{ flex: 1, padding: '16px 0', borderRight: `5px solid ${fg}`, minWidth: 0 }}>
            <T style={{ ...display, fontSize: 88 * Math.max(d.k, 0.7), lineHeight: 1, color: accent }}>{d.headline.value}</T>
            <T style={{ fontSize: 30, fontWeight: 700, color: fg }}>{d.headline.label}</T>
          </div>
          <div style={{ flex: 1, padding: '16px 0 16px 32px', minWidth: 0 }}>
            <T style={{ ...display, fontSize: 88 * Math.max(d.k, 0.7), lineHeight: 1, color: accent }}>{d.points.toLocaleString('en-US')}</T>
            <T style={{ fontSize: 30, fontWeight: 700, color: fg }}>points</T>
          </div>
        </div>
        <div style={{ marginTop: 30 * d.k, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 }}>
          <Invite color={fg} size={34} style={{ flex: 1 }} />
          <Domain d={d} color={accent} />
        </div>
      </div>
    </CardFrame>
  );
}
