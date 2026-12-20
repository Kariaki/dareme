import { PhotoSlot } from '@/components/ui/PhotoSlot';
import { Wordmark } from '@/components/ui/Wordmark';
import { CardFrame, Deco, Domain, Invite, Rank, T, display, formatPoints, nickSize, titleSize, type CardData } from '../CardFrame';

const EXCUSES = ['BUT', 'ACTUALLY', 'MY DATA', 'TRAFFIC', 'NEPA', 'LATER', 'MY MUM', 'ABEG'];

/** Press statement: a wall of excuses as type, a vertical ministry strip, the title set editorially. Motif: type. */
export function MinisterOfExcuses({ d }: { d: CardData }) {
  const { bg, fg, accent } = d.persona.colors;
  const strip = 132;
  const pad = 64;
  const inner = d.w - strip - pad * 2;
  const rows = Math.ceil(d.h / 210);
  return (
    <CardFrame d={d} layout="statement" bg={bg}>
      <Deco style={{ left: strip, top: -40, right: -400, bottom: 0, overflow: 'hidden' }}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} style={{ ...display, fontSize: 230, lineHeight: 0.92, whiteSpace: 'nowrap', color: 'transparent', WebkitTextStroke: `3px ${accent}33`, marginLeft: (i % 3) * -160 }}>
            {EXCUSES.slice(i % EXCUSES.length).concat(EXCUSES).join(' · ')}
          </div>
        ))}
      </Deco>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: strip, background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ ...display, fontSize: 52, color: bg, writingMode: 'vertical-rl', transform: 'rotate(180deg)', letterSpacing: '0.12em', whiteSpace: 'nowrap' }}>OFFICIAL STATEMENT</T>
      </div>
      <Deco style={{ right: 60, top: 170, width: 230, height: 230, scale: String(Math.max(d.k, 0.62)), transformOrigin: 'top right', borderRadius: '50%', border: `8px solid ${fg}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(-14deg)', opacity: 0.9 }}>
        <div style={{ width: 186, height: 186, borderRadius: '50%', border: `3px dashed ${fg}`, display: 'flex', alignItems: 'center', justifyContent: 'center', ...display, fontSize: 34, lineHeight: 0.95, textAlign: 'center', color: fg }}>
          EXCUSE<br />APPROVED
        </div>
      </Deco>

      <div style={{ position: 'absolute', left: strip, top: 0, right: 0, bottom: 0, padding: pad, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Wordmark size="sm" tone="light" className="text-[56px]!" />
          <Rank d={d} style={{ color: fg }} />
        </div>
        <T style={{ marginTop: 56 * d.k, fontSize: 30, fontWeight: 700, letterSpacing: '0.24em', color: accent }}>FROM THE OFFICE OF</T>
        <T style={{ ...display, marginTop: 8, fontSize: nickSize(d, inner - 200, 104), lineHeight: 1, color: fg, maxWidth: inner - 200 }}>{d.nickname}</T>

        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', gap: 32, alignItems: 'flex-end' }}>
          <T as="h1" style={{ ...display, fontSize: titleSize(d, inner - 210 * Math.max(d.k, 0.6) - 32, 150 * Math.max(d.k, 0.6), false), lineHeight: 0.84, color: fg, flex: 1 }}>{d.persona.title}</T>
          <div style={{ width: 210 * Math.max(d.k, 0.6), height: 280 * Math.max(d.k, 0.6), flexShrink: 0, border: `6px solid ${accent}` }}>
            <PhotoSlot slot={d.personaId} className="size-full rounded-none!" />
          </div>
        </div>
        <div style={{ position: 'relative', borderLeft: `10px solid ${accent}`, paddingLeft: 28, marginTop: 40 * d.k }}>
          <span aria-hidden style={{ ...display, position: 'absolute', right: 0, top: -70, fontSize: 200, lineHeight: 1, color: accent, opacity: 0.5 }}>”</span>
          <T style={{ fontSize: 44, lineHeight: 1.18, fontStyle: 'italic', fontWeight: 600, color: fg, position: 'relative' }}>{d.persona.tagline}</T>
        </div>
        <div style={{ flex: 1 }} />

        <div data-card-stat="" style={{ display: 'flex', alignItems: 'baseline', gap: 20, borderTop: `4px solid ${accent}`, borderBottom: `4px solid ${accent}`, padding: `${18 * Math.max(d.k, 0.7)}px 0` }}>
          <T style={{ fontSize: 28, fontWeight: 800, letterSpacing: '0.18em', color: accent }}>EXHIBIT A</T>
          <T style={{ ...display, fontSize: 84 * Math.max(d.k, 0.7), lineHeight: 1, color: fg }}>{d.headline.value}</T>
          <T style={{ fontSize: 34, fontWeight: 700, color: fg, flex: 1 }}>{d.headline.label}</T>
          <T style={{ ...display, fontSize: 36, color: fg, whiteSpace: 'nowrap' }}>{formatPoints(d.points)}</T>
        </div>
        <div style={{ marginTop: 32 * d.k, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 20 }}>
          <Invite color={fg} size={34} style={{ flex: 1 }} />
          <div style={{ textAlign: 'right' }}>
            {d.date ? <T style={{ fontSize: 24, letterSpacing: '0.2em', color: accent, fontWeight: 700 }}>{d.date}</T> : null}
            <Domain d={d} color={fg} />
          </div>
        </div>
      </div>
    </CardFrame>
  );
}
