import { ImageResponse } from 'next/og';
import { connection } from 'next/server';
import { PERSONAS } from '@/engine/personas';
import { getChallenge } from '@/lib/share/challenges';

export const alt = 'A DARE ME! challenge';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Link preview for a challenge: persona title and score only. */
export default async function Image({ params }: { params: Promise<{ challengeId: string }> }) {
  const { challengeId } = await params;
  await connection();
  const c = await getChallenge(challengeId);
  const p = c ? PERSONAS[c.personaId] : null;
  const bg = p?.colors.bg ?? '#0B0B0B';
  const fg = p?.colors.fg ?? '#F9F5E6';
  const accent = p?.colors.accent ?? '#FF3B3B';
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: bg, color: fg, padding: 72, position: 'relative' }}>
        <div style={{ position: 'absolute', right: -120, top: -120, width: 520, height: 520, borderRadius: 260, background: accent, display: 'flex', opacity: 0.85 }} />
        <div style={{ display: 'flex', fontSize: 40, fontWeight: 900, fontStyle: 'italic' }}>
          DARE ME<span style={{ color: bg === '#FF3B3B' ? fg : '#FF3B3B' }}>!</span>
          <span style={{ marginLeft: 24, fontStyle: 'normal', fontWeight: 700, fontSize: 30, alignSelf: 'center' }}>{c ? 'CHALLENGE' : ''}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: p && p.title.length > 22 ? 92 : 112, fontWeight: 900, lineHeight: 0.92, letterSpacing: -3, maxWidth: 900, display: 'flex' }}>
            {p ? p.title : 'Discover your December personality'}
          </div>
          {c ? (
            <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 28, fontSize: 56, fontWeight: 900 }}>
              {c.completed}/{c.total}
              <span style={{ fontSize: 34, fontWeight: 700, marginLeft: 16 }}>dares · Beat this score</span>
            </div>
          ) : null}
        </div>
      </div>
    ),
    size,
  );
}
