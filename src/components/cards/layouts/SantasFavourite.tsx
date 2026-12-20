import { PhotoSlot } from '@/components/ui/PhotoSlot';
import { Shape } from '@/components/ui/Shape';
import { Wordmark } from '@/components/ui/Wordmark';
import { CardFrame, Deco, Domain, Invite, Rank, T, display, formatPoints, nickSize, titleSize, type CardData } from '../CardFrame';

/** Warm and symmetrical: an arched window with the portrait, a nice-list ribbon, a gift tag for the name. Motif: warm. */
export function SantasFavourite({ d }: { d: CardData }) {
  const { bg, fg, accent } = d.persona.colors;
  const pad = 72;
  const archW = d.format === 'square' ? 270 : 600 * Math.max(d.k, 0.56);
  const archH = archW * 1.18;
  return (
    <CardFrame d={d} layout="arch" bg={bg}>
      <Deco style={{ inset: 28, border: `4px solid ${fg}`, borderRadius: 48 }} />
      <Deco style={{ left: '50%', top: 60, width: 1400, height: 1400, marginLeft: -700, borderRadius: '50%', background: `radial-gradient(circle, ${accent}55, transparent 60%)` }} />
      {[[110, 300, 70], [900, 260, 90], [170, 620, 44], [860, 640, 54], [520, 150, 40]].map(([x, y, s], i) => (
        <Deco key={i} style={{ left: x, top: y * d.k, width: s, height: s }}>
          <Shape kind="star" color={i % 2 ? fg : accent} className="size-full" />
        </Deco>
      ))}

      <div style={{ position: 'absolute', inset: 0, padding: pad, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
          <Wordmark size="sm" tone="dark" className="text-[52px]!" />
          <Rank d={d} style={{ color: fg }} />
          <T style={{ fontSize: 26, fontWeight: 800, letterSpacing: '0.24em', color: fg }}>{d.date ?? 'NICE LIST'}</T>
        </div>

        <div style={{ position: 'relative', marginTop: 50 * d.k, width: archW, height: archH, flexShrink: 0 }}>
          <div style={{ width: '100%', height: '100%', borderRadius: `${archW / 2}px ${archW / 2}px 24px 24px`, overflow: 'hidden', background: fg, border: `10px solid ${fg}` }}>
            <PhotoSlot slot={d.personaId} className="size-full rounded-none! ring-0!" />
          </div>
          <div style={{ position: 'absolute', left: -80, right: -80, bottom: 40 * Math.max(d.k, 0.6), background: accent, color: fg, padding: '14px 0', transform: 'rotate(-2deg)', boxShadow: `0 6px 0 ${fg}` }}>
            <T style={{ ...display, fontSize: 40, letterSpacing: '0.08em' }}>CERTIFIED NICE</T>
          </div>
        </div>

        <T as="h1" style={{ ...display, marginTop: 56 * d.k, fontSize: titleSize(d, d.w - pad * 2, 136 * Math.max(d.k, 0.6), false), lineHeight: 0.9, color: fg }}>{d.persona.title}</T>
        <T style={{ marginTop: 22 * d.k, fontSize: 40, lineHeight: 1.2, fontWeight: 600, color: fg, maxWidth: 820 }}>{d.persona.tagline}</T>

        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', gap: 28, alignItems: 'stretch', justifyContent: 'center', maxWidth: '100%' }}>
          <div style={{ position: 'relative', background: fg, color: bg, borderRadius: 24, padding: '22px 40px 22px 70px', minWidth: 0 }}>
            <div aria-hidden style={{ position: 'absolute', left: 24, top: '50%', marginTop: -12, width: 24, height: 24, borderRadius: '50%', background: bg }} />
            <T style={{ fontSize: 24, fontWeight: 700, letterSpacing: '0.2em', textAlign: 'left' }}>TO</T>
            <T style={{ ...display, fontSize: nickSize(d, 560, 72), lineHeight: 1, textAlign: 'left' }}>{d.nickname}</T>
          </div>
          <div data-card-stat="" style={{ border: `4px solid ${fg}`, borderRadius: 24, padding: '18px 30px', color: fg, flexShrink: 0, maxWidth: 360 }}>
            <T style={{ ...display, fontSize: 64, lineHeight: 1 }}>{d.headline.value}</T>
            <T style={{ fontSize: 24, fontWeight: 700 }}>{d.headline.label}</T>
            <T style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{formatPoints(d.points)}</T>
          </div>
        </div>

        <div style={{ flex: 0.6 }} />
        <Invite color={fg} size={38} />
        <Domain d={d} color={fg} style={{ marginTop: 8 }} />
      </div>
    </CardFrame>
  );
}
