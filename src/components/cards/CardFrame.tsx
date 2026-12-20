import type { CSSProperties, ReactNode } from 'react';
import type { PersonaMeta } from '@/engine/personas';
import type { PersonaId, PlayerStats } from '@/engine/types';
import type { CardFormat } from './formats';
import { fitNicknameSize, fitWordsSize } from './fitText';

/** Everything a layout needs, computed once by <PersonaCard>. */
export interface CardData {
  format: CardFormat;
  w: number;
  h: number;
  /** Vertical scale: 1 for story, smaller for the shorter formats. */
  k: number;
  personaId: PersonaId;
  persona: PersonaMeta;
  nickname: string;
  rank: number | null;
  playerCount: number;
  date?: string;
  headline: { value: string; label: string };
  points: number;
  domain: string;
  stats: PlayerStats;
}

export const INVITE = "What's your December personality?";

export const display: CSSProperties = { fontFamily: 'var(--font-display)', fontWeight: 900, letterSpacing: '-0.035em' };
export const sans: CSSProperties = { fontFamily: 'var(--font-sans)' };
/** Long or wide text wraps inside its box rather than spilling out. */
export const wrap: CSSProperties = { overflowWrap: 'anywhere', wordBreak: 'break-word', minWidth: 0 };

export function formatPoints(points: number): string {
  return `${points.toLocaleString('en-US')} pts`;
}

export function nickSize(d: CardData, maxWidth: number, base: number, upper = false): number {
  return fitNicknameSize(upper ? d.nickname.toUpperCase() : d.nickname, maxWidth, base);
}

/** Fixed-size root. `data-card-root` is what export and the overflow test look for. */
export function CardFrame({ d, layout, bg, children }: { d: CardData; layout: string; bg: string; children: ReactNode }) {
  return (
    <div
      data-card-root=""
      data-layout={layout}
      data-format={d.format}
      style={{ width: `${d.w}px`, height: `${d.h}px`, position: 'relative', overflow: 'hidden', background: bg, color: d.persona.colors.fg, flexShrink: 0, ...sans }}
    >
      {/* Inner clip so bleeding decorations never add scroll width to the root. */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>{children}</div>
    </div>
  );
}

/** Decorative layer: hidden from screen readers and allowed to bleed past the edge (clipped by the frame). */
export function Deco({ style, children }: { style: CSSProperties; children?: ReactNode }) {
  return <div aria-hidden data-deco="" style={{ position: 'absolute', pointerEvents: 'none', ...style }}>{children}</div>;
}

/** A text block that must stay inside the card. The overflow e2e checks every `data-fit`. */
export function T({ as: Tag = 'p', style, children, ...rest }: { as?: 'p' | 'h1' | 'h2' | 'span' | 'div'; style?: CSSProperties; children: ReactNode } & Record<`data-${string}`, string>) {
  // Balanced lines: a name or title that must wrap splits evenly instead of leaving one word behind.
  return <Tag data-fit="" style={{ margin: 0, ...wrap, textWrap: 'balance', ...style }} {...rest}>{children}</Tag>;
}

export function Invite({ color, size = 36, style }: { color: string; size?: number; style?: CSSProperties }) {
  return <T style={{ ...display, fontWeight: 700, letterSpacing: '-0.01em', fontSize: size, lineHeight: 1.1, color, ...style }}>{INVITE}</T>;
}

export function Domain({ d, color, size = 30, style }: { d: CardData; color: string; size?: number; style?: CSSProperties }) {
  return <T style={{ ...sans, fontWeight: 700, fontSize: size, letterSpacing: '0.04em', color, ...style }}>{d.domain}</T>;
}

export function Rank({ d, style }: { d: CardData; style?: CSSProperties }) {
  if (d.rank === null) return null;
  return (
    <T data-card-rank="" style={{ ...display, fontSize: 44, lineHeight: 1, ...style }}>
      #{d.rank}
      {d.playerCount > 1 ? <span style={{ fontSize: '0.5em', marginLeft: 8, letterSpacing: 0 }}>of {d.playerCount}</span> : null}
    </T>
  );
}

/** Title size: never larger than `base`, and small enough that no word breaks mid-way. */
export function titleSize(d: CardData, maxWidth: number, base: number, upper = false): number {
  return fitWordsSize(upper ? d.persona.title.toUpperCase() : d.persona.title, maxWidth, base);
}
