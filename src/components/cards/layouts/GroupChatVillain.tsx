import { PhotoSlot } from '@/components/ui/PhotoSlot';
import { Wordmark } from '@/components/ui/Wordmark';
import { CardFrame, Deco, Domain, Invite, Rank, T, display, formatPoints, nickSize, titleSize, type CardData } from '../CardFrame';

/** A group chat screenshot, split on the diagonal: the title is the message everyone screenshotted. Motif: contrast. */
export function GroupChatVillain({ d }: { d: CardData }) {
  const { bg, fg, accent } = d.persona.colors;
  const pad = 64;
  const avatar = 150 * Math.max(d.k, 0.66);
  const bubble = { borderRadius: 44, padding: `${26 * Math.max(d.k, 0.7)}px 40px` };
  return (
    <CardFrame d={d} layout="chat" bg={bg}>
      <Deco style={{ inset: 0, background: accent, clipPath: 'polygon(100% 28%, 100% 100%, 0 100%, 0 72%)' }} />
      <Deco style={{ left: -60, bottom: 180 * d.k, ...display, fontSize: 420, lineHeight: 0.8, color: bg, opacity: 0.18, whiteSpace: 'nowrap' }}>@ALL</Deco>

      <div style={{ position: 'absolute', inset: 0, padding: pad, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, paddingBottom: 26, borderBottom: `3px solid ${fg}33` }}>
          <Wordmark size="sm" tone="light" className="text-[52px]!" />
          <div style={{ flex: 1 }}>
            <T style={{ ...display, fontSize: 40, color: fg }}>The group chat</T>
            <T style={{ fontSize: 26, color: `${fg}aa` }}>{d.date ? `${d.date} · ` : ''}someone is typing…</T>
          </div>
          <Rank d={d} style={{ color: accent }} />
        </div>

        <div style={{ flex: 0.6 }} />
        <div style={{ alignSelf: 'flex-start', background: `${fg}1f`, color: fg, ...bubble, borderBottomLeftRadius: 8 }}>
          <T style={{ fontSize: 40, fontWeight: 600 }}>who started this?? 👀</T>
        </div>

        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-end', marginTop: 36 * d.k }}>
          <div style={{ width: avatar, height: avatar, borderRadius: '50%', overflow: 'hidden', border: `6px solid ${accent}`, flexShrink: 0 }}>
            <PhotoSlot slot={d.personaId} className="size-full rounded-none! ring-0!" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <T style={{ fontSize: 30, fontWeight: 700, color: accent, marginLeft: 12, marginBottom: 8 }}>~ {d.nickname}</T>
            <div style={{ background: fg, color: bg, ...bubble, borderBottomLeftRadius: 8 }}>
              <T as="h1" style={{ ...display, fontSize: titleSize(d, d.w - pad * 2 - avatar - 24 - 80, 124 * Math.max(d.k, 0.6), false), lineHeight: 0.88 }}>{d.persona.title}</T>
            </div>
          </div>
        </div>

        <div data-card-stat="" style={{ alignSelf: 'flex-end', marginTop: 36 * d.k, background: bg, color: fg, ...bubble, borderBottomRightRadius: 8, maxWidth: 760, display: 'flex', gap: 20, alignItems: 'baseline', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <T style={{ ...display, fontSize: 76, lineHeight: 1, color: accent }}>{d.headline.value}</T>
          <T style={{ fontSize: 36, fontWeight: 700 }}>{d.headline.label}</T>
          <T style={{ fontSize: 30, fontWeight: 700, color: `${fg}aa` }}>· {formatPoints(d.points)}</T>
        </div>
        <T style={{ alignSelf: 'flex-end', marginTop: 10, fontSize: 24, color: fg, opacity: 0.8 }}>Seen by everyone ✓✓</T>

        <div style={{ flex: 1 }} />
        <T style={{ ...display, fontSize: nickSize(d, d.w - pad * 2, 88), lineHeight: 1, color: bg }}>{d.nickname}</T>
        <T style={{ fontSize: 42, lineHeight: 1.18, fontWeight: 700, color: bg, marginTop: 12 }}>{d.persona.tagline}</T>
        <div style={{ marginTop: 32 * d.k, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 }}>
          <Invite color={fg} size={34} style={{ flex: 1 }} />
          <Domain d={d} color={bg} />
        </div>
      </div>
    </CardFrame>
  );
}
