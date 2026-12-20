import { Camera, Crown, Flame, Megaphone, PartyPopper, Shield, Sparkles, Star, Trophy, Users, Zap } from 'lucide-react';
import type { ComponentType } from 'react';
import { AVAILABLE_PHOTOS, type PhotoSlotId } from '@/content/photos';

const PLACEHOLDER: Partial<Record<PhotoSlotId, { Icon: ComponentType<{ className?: string }>; bg: string }>> = {
  hero: { Icon: PartyPopper, bg: 'bg-cherry' },
  'dare-1': { Icon: Megaphone, bg: 'bg-yellow' },
  'dare-2': { Icon: Sparkles, bg: 'bg-violet' },
  group: { Icon: Users, bg: 'bg-pine' },
  christmas_menace: { Icon: Flame, bg: 'bg-cherry' },
  detty_champion: { Icon: Trophy, bg: 'bg-pine' },
  minister_of_excuses: { Icon: Megaphone, bg: 'bg-violet' },
  professional_chicken: { Icon: Shield, bg: 'bg-yellow' },
  main_character: { Icon: Star, bg: 'bg-pink' },
  group_chat_villain: { Icon: Zap, bg: 'bg-ink' },
  santas_favourite: { Icon: Sparkles, bg: 'bg-pine' },
  fearless_legend: { Icon: Crown, bg: 'bg-ink' },
};

const LIGHT = new Set(['bg-yellow', 'bg-pink', 'bg-cream']);

/**
 * The only way screens show a portrait. Placeholder block until a photo for the slot exists;
 * the halftone / torn-edge treatment is added here when the designer's images arrive.
 */
export function PhotoSlot({ slot, className = '' }: { slot: PhotoSlotId; className?: string }) {
  if (AVAILABLE_PHOTOS.has(slot)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/photos/${slot}.webp`} alt="" className={`object-cover grayscale contrast-125 ${className}`} />;
  }
  const { Icon, bg } = PLACEHOLDER[slot] ?? { Icon: Camera, bg: 'bg-cream' };
  return (
    <div role="img" aria-label={`${slot} photo placeholder`} className={`grid place-items-center overflow-hidden rounded-sm ring-2 ring-cream/20 ${bg} ${className}`}>
      <Icon className={`size-1/3 ${LIGHT.has(bg) ? 'text-ink' : 'text-cream'}`} />
    </div>
  );
}
