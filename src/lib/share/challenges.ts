import 'server-only';
import { z } from 'zod';
import { GameConfigSchema } from '@/engine/schemas';
import { PERSONAS } from '@/engine/personas';
import type { GameConfig, PersonaId } from '@/engine/types';
import { createAdminClient, hasSupabaseAdmin } from '@/lib/supabase/admin';

export interface PublicChallenge {
  id: string;
  nickname: string;
  personaId: PersonaId;
  completed: number;
  total: number;
  points: number;
  config: GameConfig;
}

export const PERSONA_IDS = Object.keys(PERSONAS) as [PersonaId, ...PersonaId[]];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const RowSchema = z.object({
  id: z.string(),
  public_nickname: z.string().min(1).max(40),
  persona_id: z.enum(PERSONA_IDS),
  completed: z.number().int().min(0),
  total: z.number().int().min(0).max(20),
  points: z.number().int().min(0),
  config: GameConfigSchema,
  expires_at: z.string(),
});

/**
 * One challenge by id, read on the server with the admin client (there is no client read policy).
 * Null when the id is malformed, unknown, expired or the row is not valid.
 */
export async function getChallenge(id: string, now: number = Date.now()): Promise<PublicChallenge | null> {
  if (!UUID.test(id) || !hasSupabaseAdmin()) return null;
  try {
    const { data } = await createAdminClient()
      .from('shared_challenges')
      .select('id, public_nickname, persona_id, completed, total, points, config, expires_at')
      .eq('id', id)
      .maybeSingle();
    const row = RowSchema.safeParse(data);
    if (!row.success || Date.parse(row.data.expires_at) <= now) return null;
    const r = row.data;
    return { id: r.id, nickname: r.public_nickname, personaId: r.persona_id, completed: r.completed, total: r.total, points: r.points, config: r.config };
  } catch {
    return null;
  }
}
