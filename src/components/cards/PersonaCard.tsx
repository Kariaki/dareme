import type { ComponentType } from 'react';
import { PERSONAS } from '@/engine/personas';
import type { PersonaId, PlayerResult } from '@/engine/types';
import { siteUrl } from '@/lib/site';
import type { CardData } from './CardFrame';
import { describeResult } from './describe';
import { CARD_SIZES, type CardFormat } from './formats';
import { ChristmasMenace } from './layouts/ChristmasMenace';
import { DettyChampion } from './layouts/DettyChampion';
import { FearlessLegend } from './layouts/FearlessLegend';
import { GroupChatVillain } from './layouts/GroupChatVillain';
import { MainCharacter } from './layouts/MainCharacter';
import { MinisterOfExcuses } from './layouts/MinisterOfExcuses';
import { ProfessionalChicken } from './layouts/ProfessionalChicken';
import { SantasFavourite } from './layouts/SantasFavourite';
import { WarmingUp } from './layouts/WarmingUp';

export type { CardFormat } from './formats';

const LAYOUTS: Record<PersonaId, ComponentType<{ d: CardData }>> = {
  fearless_legend: FearlessLegend,
  professional_chicken: ProfessionalChicken,
  minister_of_excuses: MinisterOfExcuses,
  christmas_menace: ChristmasMenace,
  main_character: MainCharacter,
  group_chat_villain: GroupChatVillain,
  santas_favourite: SantasFavourite,
  detty_champion: DettyChampion,
  warming_up: WarmingUp,
};

const K: Record<CardFormat, number> = { story: 1, portrait: 0.7, square: 0.52 };

/**
 * The share card at its real pixel size. Same node for preview (scaled by the parent) and PNG export.
 * Contains no controls. `rank` defaults to the result's own rank (null in solo).
 */
export function PersonaCard({ result, format, rank, date }: { result: PlayerResult; format: CardFormat; rank?: number | null; date?: string }) {
  const { width, height } = CARD_SIZES[format];
  const d: CardData = {
    format, w: width, h: height, k: K[format],
    personaId: result.personaId,
    persona: PERSONAS[result.personaId],
    nickname: result.nickname,
    rank: rank === undefined ? result.stats.rank : rank,
    playerCount: result.stats.playerCount,
    date,
    headline: describeResult(result).headline,
    points: result.stats.points,
    domain: siteUrl().replace(/^https?:\/\//, ''),
    stats: result.stats,
  };
  const Layout = LAYOUTS[result.personaId];
  return <Layout d={d} />;
}
