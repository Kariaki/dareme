import { PhotoSlot } from '@/components/ui/PhotoSlot';
import { Wordmark } from '@/components/ui/Wordmark';
import { CardFrame, Deco, Domain, Invite, Rank, T, display, formatPoints, nickSize, titleSize, type CardData } from '../CardFrame';

/** Centred egg: the portrait sits in an egg shape among soft abstract blobs, title on a tilted band. Motif: abstract. */
export function ProfessionalChicken({ d }: { d: CardData }) {
  const { bg, fg, accent } = d.persona.colors;
  const pad = 72;
  const eggW = d.format === 'square' ? 250 : 560 * Math.max(d.k, 0.6);
  const eggH = eggW * 1.25;
  return (
    <CardFrame d={d} layout="egg" bg={bg}>
      <Deco style={{ left: -220, bottom: -260, width: 760, height: 760, borderRadius: '50%', background: accent }} />
      <Deco style={{ right: -170, top: 160 + 240 * d.k, width: 380, height: 380, borderRadius: '50%', border: `28px solid ${fg}` }} />
      <Deco style={{ right: 60, top: 140 + 120 * d.k, width: 70, height: 70, borderRadius: '50%', background: fg }} />
      <Deco style={{ left: 110, top: 420 * d.k, width: 46, height: 46, borderRadius: '50%', background: fg }} />
      <Deco style={{ left: 190, top: 500 * d.k, width: 26, height: 26, borderRadius: '50%', background: fg }} />

      <div style={{ position: 'absolute', inset: 0, padding: pad, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
          <Wordmark size="sm" tone="dark" className="text-[60px]!" />
          <Rank d={d} style={{ color: fg }} />
          {d.date ? <T style={{ fontSize: 28, fontWeight: 700, letterSpacing: '0.18em', color: fg }}>{d.date}</T> : null}
        </div>

        <div style={{ flex: 1 }} />
        <div style={{ position: 'relative', width: eggW, height: eggH }}>
          <div style={{ width: '100%', height: '100%', borderRadius: '50% 50% 48% 48% / 60% 60% 40% 40%', overflow: 'hidden', border: `10px solid ${fg}`, background: accent }}>
            <PhotoSlot slot={d.personaId} className="size-full rounded-none! ring-0!" />
          </div>
          <div data-card-stat="" style={{ position: 'absolute', right: -60 * Math.max(d.k, 0.6), bottom: 10, width: 250 * Math.max(d.k, 0.7), height: 250 * Math.max(d.k, 0.7), borderRadius: '50%', background: fg, color: accent, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, transform: 'rotate(8deg)' }}>
            <T style={{ ...display, fontSize: 110 * Math.max(d.k, 0.7), lineHeight: 0.9 }}>{d.headline.value}</T>
            <T style={{ fontSize: 22 * Math.max(d.k, 0.8), fontWeight: 700, lineHeight: 1.1 }}>{d.headline.label}</T>
          </div>
        </div>
        <T style={{ ...display, marginTop: 36 * d.k, fontSize: nickSize(d, 880, 92), lineHeight: 1, color: fg }}>{d.nickname}</T>
        <div style={{ flex: 1 }} />

        <div style={{ background: fg, color: bg, padding: `${22 * Math.max(d.k, 0.7)}px 48px`, transform: 'rotate(-3deg)', maxWidth: '100%', marginTop: 28 }}>
          <T as="h1" style={{ ...display, fontSize: titleSize(d, d.w - 144 - 96, 104 * Math.max(d.k, 0.62), true), lineHeight: 0.92, textTransform: 'uppercase' }}>{d.persona.title}</T>
        </div>
        <T style={{ marginTop: 36 * d.k, fontSize: 40, lineHeight: 1.2, fontWeight: 600, maxWidth: 820, color: fg }}>{d.persona.tagline}</T>
        <T style={{ ...display, marginTop: 14 * d.k, fontSize: 40, color: fg }}>{formatPoints(d.points)}</T>

        <div style={{ flex: 0.6 }} />
        <Invite color={fg} size={38} />
        <Domain d={d} color={fg} style={{ marginTop: 10 }} />
      </div>
    </CardFrame>
  );
}
