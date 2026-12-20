import { PhotoSlot } from '@/components/ui/PhotoSlot';
import { Shape } from '@/components/ui/Shape';
import { Wordmark } from '@/components/ui/Wordmark';
import { CardFrame, Deco, Domain, Invite, Rank, T, display, formatPoints, nickSize, titleSize, type CardData } from '../CardFrame';
import { fitNicknameSize } from '../fitText';

/** Scoreboard: a giant real number, a tally of every dare, the title stamped underneath. Motif: numbers. */
export function FearlessLegend({ d }: { d: CardData }) {
  const { bg, fg, accent } = d.persona.colors;
  const pad = 72;
  const inner = d.w - pad * 2;
  const total = Math.max(d.stats.resolved, 1);
  const cell = Math.min(64, Math.floor((inner - (total - 1) * 10) / total));
  const valueSize = fitNicknameSize(d.headline.value, inner, 430 * Math.max(d.k, 0.62));
  return (
    <CardFrame d={d} layout="scoreboard" bg={bg}>
      {/* faint ruled lines like a score sheet */}
      <Deco style={{ inset: 0, backgroundImage: `repeating-linear-gradient(0deg, ${fg}14 0 2px, transparent 2px 96px)` }} />
      <Deco style={{ right: -120, top: 260 * d.k, width: 520, height: 520, opacity: 0.12 }}>
        <Shape kind="crown" color={fg} className="size-full" />
      </Deco>
      <div style={{ position: 'absolute', inset: 0, padding: pad, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Wordmark size="sm" tone="light" className="text-[64px]!" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <Rank d={d} style={{ color: fg }} />
            <div style={{ width: 150 * Math.max(d.k, 0.7), height: 150 * Math.max(d.k, 0.7), border: `6px solid ${fg}` }}>
              <PhotoSlot slot={d.personaId} className="size-full rounded-none!" />
            </div>
          </div>
        </div>

        {d.date ? <T style={{ marginTop: 20 * d.k, fontSize: 26, fontWeight: 700, letterSpacing: '0.2em', color: `${accent}99` }}>{d.date}</T> : null}
        <T style={{ ...display, marginTop: 24 * d.k, fontSize: nickSize(d, inner, 96, true), lineHeight: 1, textTransform: 'uppercase', color: accent }}>{d.nickname}</T>

        <div style={{ flex: 1 }} />
        <div data-card-stat="">
          <T style={{ ...display, fontSize: valueSize, lineHeight: 0.85, color: fg, letterSpacing: '-0.06em' }}>{d.headline.value}</T>
          <T style={{ ...display, fontWeight: 700, fontSize: 44, color: accent, marginTop: 8, letterSpacing: '0.02em', textTransform: 'uppercase' }}>{d.headline.label}</T>
        </div>
        <div aria-hidden data-deco="" style={{ display: 'flex', gap: 10, marginTop: 32 * d.k, flexWrap: 'wrap' }}>
          {Array.from({ length: total }, (_, i) => (
            <div key={i} style={{ width: cell, height: cell, background: i < d.stats.completed ? fg : 'transparent', border: `4px solid ${fg}` }} />
          ))}
        </div>
        <div style={{ flex: 1 }} />

        <div style={{ borderTop: `6px solid ${fg}`, paddingTop: 28 * Math.max(d.k, 0.7) }}>
          <T as="h1" style={{ ...display, fontSize: titleSize(d, 820, 132 * Math.max(d.k, 0.66), true), lineHeight: 0.86, textTransform: 'uppercase', color: fg, maxWidth: 820 }}>{d.persona.title}</T>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 32, marginTop: 24 * d.k }}>
            <T style={{ fontSize: 38, lineHeight: 1.2, color: accent, flex: 1 }}>{d.persona.tagline}</T>
            <T style={{ ...display, fontSize: 52, color: fg, whiteSpace: 'nowrap' }}>{formatPoints(d.points)}</T>
          </div>
        </div>

        <div style={{ marginTop: 40 * d.k, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 }}>
          <Invite color={accent} size={34} style={{ flex: 1 }} />
          <Domain d={d} color={fg} />
        </div>
      </div>
    </CardFrame>
  );
}
