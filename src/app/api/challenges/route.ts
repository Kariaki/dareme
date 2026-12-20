import { z } from 'zod';
import { CHALLENGE_TTL_MS, POINTS } from '@/engine/constants';
import { sanitiseNickname } from '@/engine/nickname';
import { GameConfigSchema } from '@/engine/schemas';
import { PERSONA_IDS } from '@/lib/share/challenges';
import { createAdminClient, hasSupabaseAdmin } from '@/lib/supabase/admin';
import { createServerClient } from '@/lib/supabase/server';
import { siteUrl } from '@/lib/site';

const MIN_POINTS = Math.min(...Object.values(POINTS));
const MAX_POINTS = Math.max(...Object.values(POINTS));

const SoloSchema = z.object({
  source: z.literal('solo'),
  nickname: z.string().max(200),
  personaId: z.enum(PERSONA_IDS),
  completed: z.number().int().min(0).max(20),
  total: z.number().int().min(1).max(20),
  points: z.number().int().min(0),
  config: GameConfigSchema,
});
const RoomSchema = z.object({
  source: z.literal('room'),
  sessionId: z.string().min(1).max(64),
  playerId: z.string().min(1).max(64),
});
const BodySchema = z.discriminatedUnion('source', [SoloSchema, RoomSchema]);

// The room row is trusted (the server wrote it), but its JSON still gets checked before it goes public.
const StoredResultSchema = z.object({
  persona_id: z.enum(PERSONA_IDS),
  stats: z.object({ completed: z.number().int().min(0), resolved: z.number().int().min(0), points: z.number().int().min(0) }),
  players: z.object({ nickname: z.string(), owner_id: z.string() }),
  game_sessions: z.object({ state: z.object({ config: GameConfigSchema }) }),
});

// Best effort: per server instance, which is enough to stop a casual loop.
const WINDOW_MS = 60_000;
const LIMIT = 10;
const hits = new Map<string, number[]>();
function limited(ip: string, now: number): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

function callerIp(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';
}

const json = (body: unknown, status: number) => Response.json(body, { status });

type ChallengeRow = { result_ref: string; public_nickname: string; persona_id: string; completed: number; total: number; points: number; config: unknown };

/** Creates a public challenge link. Called only after the player agrees to a public link. */
export async function POST(req: Request): Promise<Response> {
  const now = Date.now();
  if (limited(callerIp(req), now)) return json({ error: 'rate_limited' }, 429);

  let raw: unknown;
  try {
    raw = JSON.parse(await req.text());
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) return json({ error: 'bad_request' }, 400);
  if (!hasSupabaseAdmin()) return json({ error: 'unavailable' }, 503);

  let row: ChallengeRow;
  const body = parsed.data;
  if (body.source === 'solo') {
    const nickname = sanitiseNickname(body.nickname);
    const { completed, total, points } = body;
    const possible = completed <= total && points >= completed * MIN_POINTS && points <= completed * MAX_POINTS;
    if (!nickname || !possible) return json({ error: 'bad_request' }, 400);
    row = { result_ref: 'solo', public_nickname: nickname, persona_id: body.personaId, completed, total, points, config: body.config };
  } else {
    const auth = await createServerClient();
    const { data: userData } = await auth.auth.getUser();
    const admin = createAdminClient();
    const { data } = await admin
      .from('results')
      .select('persona_id, stats, players(nickname, owner_id), game_sessions(state)')
      .eq('game_session_id', body.sessionId)
      .eq('player_id', body.playerId)
      .maybeSingle();
    if (!data) return json({ error: 'not_found' }, 404);
    const stored = StoredResultSchema.safeParse(data);
    if (!stored.success) return json({ error: 'not_found' }, 404);
    const r = stored.data;
    // Only the player themself can publish their result.
    if (!userData.user || userData.user.id !== r.players.owner_id) return json({ error: 'forbidden' }, 403);
    const nickname = sanitiseNickname(r.players.nickname);
    if (!nickname) return json({ error: 'not_found' }, 404);
    row = {
      result_ref: `${body.sessionId}:${body.playerId}`, public_nickname: nickname, persona_id: r.persona_id,
      completed: r.stats.completed, total: Math.min(r.stats.resolved, 20), points: r.stats.points, config: r.game_sessions.state.config,
    };
  }

  const { data: created, error } = await createAdminClient()
    .from('shared_challenges')
    .insert({ ...row, expires_at: new Date(now + CHALLENGE_TTL_MS).toISOString() })
    .select('id')
    .single();
  if (error || !created) return json({ error: 'unavailable' }, 503);
  return json({ id: created.id, url: siteUrl(`/challenge/${created.id}`) }, 201);
}
