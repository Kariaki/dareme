import type { PersonaId } from '@/engine/types';

export type PhotoSlotId = 'hero' | 'dare-1' | 'dare-2' | 'group' | PersonaId;

/** Slots that have a real portrait in public/photos/{slot}.webp. Empty until the designer delivers. */
export const AVAILABLE_PHOTOS: ReadonlySet<PhotoSlotId> = new Set<PhotoSlotId>([]);
