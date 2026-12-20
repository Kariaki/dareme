import { PhotoSlot } from '@/components/ui/PhotoSlot';
import { Shape } from '@/components/ui/Shape';
import { Wordmark } from '@/components/ui/Wordmark';
import { CardFrame, Deco, Domain, Invite, Rank, T, display, formatPoints, nickSize, titleSize, type CardData } from '../CardFrame';

/** Wanted poster gone wrong: a jagged burst with the portrait, hazard tape, a tilted title. Motif: jagged. */
export function ChristmasMenace({ d }: { d: CardData }) {
  const { bg, fg, accent } = d.persona.colors;
  const pad = 72;
  const burst = 820 * Math.max(d.k, 0.56);
  const tape = Array(6).fill('MENACE ALERT ✦ ').join('');
  return (
    <CardFrame d={d} layout="wanted" bg={bg}>
      <Deco style={{ right: -burst * 0.22, top: 120 * d.k, width: burst, height: burst, transform: 'rotate(12deg)' }}>
        <Shape kind="jagged" color={accent} className="size-full" />
      </Deco>
      <Deco style={{ right: -burst * 0.22 + burst * 0.24, top: 120 * d.k + burst * 0.24, width: burst * 0.52, height: burst * 0.52, borderRadius: '50%', overflow: 'hidden', border: `10px solid ${fg}` }}>
        <PhotoSlot slot={d.personaId} className="size-full rounded-none! ring-0!" />
      </Deco>

      <div style={{ position: 'absolute', inset: 0, padding: pad, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ background: fg, padding: '18px 26px', transform: 'rotate(-4deg)' }}>
            <Wordmark size="sm" tone="light" className="text-[60px]!" />
          </div>
          <Rank d={d} style={{ color: accent, background: fg, padding: '10px 18px' }} />
        </div>
        {d.date ? <T style={{ marginTop: 28, fontSize: 28, fontWeight: 800, letterSpacing: '0.2em', color: fg }}>{d.date}</T> : null}
        <div data-card-stat="" style={{ marginTop: 40 * d.k, maxWidth: 420 }}>
          <T style={{ ...display, fontSize: 200 * Math.max(d.k, 0.55), lineHeight: 0.85, color: accent, WebkitTextStroke: `4px ${fg}` }}>{d.headline.value}</T>
          <T style={{ fontSize: 36, fontWeight: 800, lineHeight: 1.1, color: fg, textTransform: 'uppercase' }}>{d.headline.label}</T>
        </div>

        <div style={{ flex: 1 }} />
        <div aria-hidden data-deco="" style={{ margin: `0 -${pad + 100}px ${40 * d.k + 20}px`, height: 84, background: fg, transform: 'rotate(-7deg)', display: 'flex', alignItems: 'center', overflow: 'hidden', flexShrink: 0 }}>
          <span style={{ ...display, fontSize: 48, color: '#FFC700', whiteSpace: 'nowrap', letterSpacing: '0.04em' }}>{tape}</span>
        </div>
        <div style={{ transform: 'rotate(-4deg)', transformOrigin: 'left bottom' }}>
          <div style={{ display: 'inline-block', background: accent, color: fg, padding: '10px 22px', maxWidth: '100%' }}>
            <T style={{ ...display, fontSize: nickSize(d, 820, 84, true), lineHeight: 1, textTransform: 'uppercase' }}>{d.nickname}</T>
          </div>
          <T as="h1" style={{ ...display, marginTop: 18, fontSize: titleSize(d, 900, 172 * Math.max(d.k, 0.6), true), lineHeight: 0.82, color: fg, textTransform: 'uppercase', maxWidth: 900 }}>{d.persona.title}</T>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 28, marginTop: 40 * d.k }}>
          <T style={{ fontSize: 42, lineHeight: 1.15, fontWeight: 700, color: fg, flex: 1 }}>{d.persona.tagline}</T>
          <T style={{ ...display, fontSize: 48, color: accent, whiteSpace: 'nowrap' }}>{formatPoints(d.points)}</T>
        </div>
        <div style={{ marginTop: 36 * d.k, paddingTop: 22, borderTop: `5px solid ${fg}`, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 }}>
          <Invite color={fg} size={34} style={{ flex: 1 }} />
          <Domain d={d} color={accent} />
        </div>
      </div>
    </CardFrame>
  );
}
