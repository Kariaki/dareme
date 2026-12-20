import { Wordmark } from '@/components/ui/Wordmark';
import { MIN_RESOLVED_FOR_PERSONA } from '@/engine/constants';
import { CardFrame, Deco, Domain, Invite, T, display, formatPoints, nickSize, titleSize, type CardData } from '../CardFrame';

/** Incomplete card: an empty dashed frame where a persona would be and a progress meter towards a full one. */
export function WarmingUp({ d }: { d: CardData }) {
  const { bg, fg, accent } = d.persona.colors;
  const pad = 80;
  const played = Math.min(d.stats.resolved, MIN_RESOLVED_FOR_PERSONA);
  const frame = 520 * Math.max(d.k, 0.5);
  return (
    <CardFrame d={d} layout="draft" bg={bg}>
      <Deco style={{ inset: 0, backgroundImage: `radial-gradient(${fg}22 2px, transparent 2px)`, backgroundSize: '36px 36px' }} />
      <div style={{ position: 'absolute', inset: 0, padding: pad, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <Wordmark size="sm" tone="dark" className="text-[60px]!" />
        <div style={{ flex: 1 }} />
        <div style={{ alignSelf: 'center', width: frame, height: frame, border: `8px dashed ${fg}55`, borderRadius: 32, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span aria-hidden style={{ ...display, fontSize: frame * 0.6, lineHeight: 1, color: accent }}>?</span>
        </div>
        <div style={{ flex: 1 }} />
        <T style={{ ...display, fontSize: nickSize(d, d.w - pad * 2, 80), lineHeight: 1, color: fg }}>{d.nickname}</T>
        <T as="h1" style={{ ...display, marginTop: 12, fontSize: titleSize(d, d.w - pad * 2, 132 * Math.max(d.k, 0.62), false), lineHeight: 0.88, color: fg }}>{d.persona.title}</T>
        <T style={{ marginTop: 20 * d.k, fontSize: 40, lineHeight: 1.2, fontWeight: 600, color: fg }}>{d.persona.tagline}</T>

        <div data-card-stat="" style={{ width: '100%', marginTop: 44 * d.k }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 20 }}>
            <T style={{ ...display, fontSize: 64, color: accent }}>{d.headline.value}</T>
            <T style={{ fontSize: 32, fontWeight: 700, color: fg, flex: 1 }}>{d.headline.label}</T>
            <T style={{ ...display, fontSize: 36, color: fg, whiteSpace: 'nowrap' }}>{formatPoints(d.points)}</T>
          </div>
          <div aria-hidden style={{ display: 'flex', gap: 12, marginTop: 14 }}>
            {Array.from({ length: MIN_RESOLVED_FOR_PERSONA }, (_, i) => (
              <div key={i} style={{ flex: 1, height: 28, borderRadius: 14, background: i < played ? accent : `${fg}1f` }} />
            ))}
          </div>
        </div>

        <div style={{ width: '100%', marginTop: 44 * d.k, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 }}>
          <Invite color={fg} size={36} style={{ flex: 1 }} />
          <div style={{ textAlign: 'right' }}>
            {d.date ? <T style={{ fontSize: 24, fontWeight: 700, letterSpacing: '0.2em', color: fg }}>{d.date}</T> : null}
            <Domain d={d} color={accent} />
          </div>
        </div>
      </div>
    </CardFrame>
  );
}
