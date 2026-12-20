import { PhotoSlot } from '@/components/ui/PhotoSlot';
import { Shape } from '@/components/ui/Shape';
import { Wordmark } from '@/components/ui/Wordmark';
import { CardFrame, Deco, Domain, Invite, Rank, T, display, formatPoints, nickSize, titleSize, type CardData } from '../CardFrame';

/** Movie poster: spotlight from above, the portrait on a stage, credits block. Motif: spotlight. */
export function MainCharacter({ d }: { d: CardData }) {
  const { bg, fg, accent } = d.persona.colors;
  const pad = 72;
  const photo = d.format === 'square' ? 190 : 440 * Math.max(d.k, 0.55);
  return (
    <CardFrame d={d} layout="poster" bg={bg}>
      <div style={{ position: 'absolute', inset: 0, padding: pad, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, position: 'relative', zIndex: 1 }}>
          <Shape kind="star" color={accent} className="size-[34px]" />
          <T style={{ fontSize: 30, fontWeight: 800, letterSpacing: '0.4em', color: fg }}>{d.date ? `NOW SHOWING · ${d.date}` : 'NOW SHOWING'}</T>
          <Shape kind="star" color={accent} className="size-[34px]" />
          <Rank d={d} style={{ color: fg, marginLeft: 12 }} />
        </div>
        {/* Stage: spotlight, portrait and floor travel together so they never cover the text. */}
        <div style={{ position: 'relative', marginTop: 70 * Math.max(d.k, 0.4), paddingBottom: 56 * Math.max(d.k, 0.6), flexShrink: 0 }}>
          <Deco style={{ left: '50%', top: -400, width: 1100, marginLeft: -550, bottom: 40, background: 'linear-gradient(180deg, #F9F5E6dd, #F9F5E633)', clipPath: 'polygon(45% 0, 55% 0, 85% 100%, 15% 100%)' }} />
          <Deco style={{ left: '50%', bottom: 0, width: 760, height: 110, marginLeft: -380, borderRadius: '50%', background: fg }} />
          {[[-260, 0.1, 64], [photo + 170, 0.05, 56], [-190, 0.7, 40], [photo + 120, 0.75, 46]].map(([x, y, s], i) => (
            <Deco key={i} style={{ left: x, top: photo * y, width: s, height: s }}>
              <Shape kind="star" color={accent} className="size-full" />
            </Deco>
          ))}
          <div style={{ position: 'relative', width: photo, height: photo, borderRadius: '50%', overflow: 'hidden', border: `10px solid ${fg}` }}>
            <PhotoSlot slot={d.personaId} className="size-full rounded-none! ring-0!" />
          </div>
        </div>
        <div style={{ height: 36 * Math.max(d.k, 0.5) }} />

        <T as="h1" style={{ ...display, fontSize: titleSize(d, 940, 128 * Math.max(d.k, 0.6), false), lineHeight: 0.88, color: fg, maxWidth: 940 }}>{d.persona.title}</T>
        <T style={{ marginTop: 26 * d.k, fontSize: 40, lineHeight: 1.2, fontWeight: 600, color: fg, maxWidth: 860 }}>{d.persona.tagline}</T>

        <div style={{ flex: 1, minHeight: 24 }} />
        <T style={{ fontSize: 28, fontWeight: 800, letterSpacing: '0.4em', color: accent }}>STARRING</T>
        <T style={{ ...display, fontSize: nickSize(d, 900, 100, true), lineHeight: 1, color: fg, textTransform: 'uppercase', marginTop: 6 }}>{d.nickname}</T>
        <div data-card-stat="" style={{ display: 'flex', gap: 22, alignItems: 'baseline', justifyContent: 'center', marginTop: 16 * d.k, flexWrap: 'wrap' }}>
          <T style={{ ...display, fontSize: 64, color: accent }}>{d.headline.value}</T>
          <T style={{ fontSize: 34, fontWeight: 700, color: fg }}>{d.headline.label}</T>
          <T style={{ fontSize: 34, fontWeight: 700, color: fg }}>·</T>
          <T style={{ ...display, fontSize: 42, color: fg }}>{formatPoints(d.points)}</T>
        </div>

        <div style={{ flex: 0.7 }} />
        <div style={{ width: '100%', borderTop: `3px solid ${fg}`, paddingTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24 }}>
          <Wordmark size="sm" tone="dark" className="text-[48px]!" />
          <div style={{ textAlign: 'right', flex: 1 }}>
            <Invite color={fg} size={32} />
            <Domain d={d} color={fg} size={28} style={{ marginTop: 4 }} />
          </div>
        </div>
      </div>
    </CardFrame>
  );
}
