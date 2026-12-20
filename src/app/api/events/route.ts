import { z } from 'zod';
import { createAdminClient, hasSupabaseAdmin } from '@/lib/supabase/admin';

const EVENT_NAMES = [
  'landing_viewed', 'mode_selected', 'solo_started', 'room_created', 'room_joined', 'invite_clicked',
  'dare_accepted', 'dare_completed', 'dare_skipped', 'game_completed', 'recap_viewed', 'persona_revealed',
  'image_generated', 'share_initiated', 'image_saved', 'challenge_opened', 'challenge_started', 'replay',
] as const;

const EventSchema = z.object({
  name: z.enum(EVENT_NAMES),
  anonId: z.string().max(64),
  sessionRef: z.string().max(64).optional(),
  props: z.record(z.string().max(40), z.union([z.string().max(100), z.number(), z.boolean()])).optional(),
  at: z.number(),
});
const BatchSchema = z.array(EventSchema).min(1).max(50);

export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = BatchSchema.safeParse(body);
  if (!parsed.success) return new Response(null, { status: 400 });
  if (!hasSupabaseAdmin()) return new Response(null, { status: 204 });

  const rows = parsed.data.map((e) => ({
    name: e.name,
    anon_id: e.anonId,
    session_ref: e.sessionRef ?? null,
    props: e.props ?? null,
  }));
  await createAdminClient().from('events').insert(rows);
  return new Response(null, { status: 204 });
}
