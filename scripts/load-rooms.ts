/**
 * Load check for multiplayer rooms: N rooms × 5 simulated players (each its own anonymous
 * Supabase session) play a 5-round game through the HTTP API, all rooms at once.
 * Every COMPLETE is sent twice at the same moment (a double tap) to exercise compare-and-set:
 * exactly one must win, and final scores must equal the points of completed turns.
 *
 *   node --env-file=.env.local node_modules/.bin/tsx scripts/load-rooms.ts [N=30] [BASE_URL=http://localhost:3000]
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (anonymous sign-ins enabled,
 * with an anonymous-users rate limit above N × 5 per hour).
 */
import { createClient } from '@supabase/supabase-js';
import type { GameState } from '../src/engine/types';

export interface Sample { kind: string; ms: number; ok: boolean }
export interface KindSummary { count: number; errors: number; p50: number; p95: number; max: number }

/** Nearest-rank percentile; 0 for an empty list. */
export function percentile(xs: number[], p: number): number {
  if (!xs.length) return 0;
  const sorted = [...xs].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)];
}

export function summarise(samples: Sample[]): Record<string, KindSummary> {
  const out: Record<string, KindSummary> = {};
  for (const kind of new Set(samples.map((s) => s.kind))) {
    const of = samples.filter((s) => s.kind === kind);
    const ms = of.map((s) => s.ms);
    out[kind] = { count: of.length, errors: of.filter((s) => !s.ok).length, p50: percentile(ms, 50), p95: percentile(ms, 95), max: Math.max(...ms) };
  }
  return out;
}

const PLAYERS = 5;
const samples: Sample[] = [];
const problems: string[] = [];
let doubleTapRejected = 0;

async function call(base: string, token: string, kind: string, path: string, body?: unknown): Promise<{ status: number; json: Record<string, unknown>; sample: Sample }> {
  const t = performance.now();
  let status = 0;
  let json: Record<string, unknown> = {};
  try {
    const res = await fetch(base + path, {
      method: body === undefined && !path.endsWith('/heartbeat') ? 'GET' : 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    status = res.status;
    json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  } catch (e) {
    json = { error: String(e) };
  }
  const sample = { kind, ms: performance.now() - t, ok: status >= 200 && status < 300 };
  samples.push(sample);
  return { status, json, sample };
}

async function anonToken(url: string, anon: string): Promise<string> {
  const sb = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.auth.signInAnonymously();
  if (error || !data.session) throw new Error(`anonymous sign-in failed: ${error?.message}`);
  return data.session.access_token;
}

async function playRoom(base: string, tokens: string[], roomNo: number): Promise<void> {
  const created = await call(base, tokens[0], 'create', '/api/rooms', {
    name: `Load ${roomNo}`, config: { mode: 'friends', difficulty: 'spicy', rounds: 5, timer: false }, nickname: 'P0', avatar: 'crown',
  });
  if (created.status !== 201) throw new Error(`create ${created.status} ${JSON.stringify(created.json)}`);
  const code = created.json.code as string;
  const ids: string[] = [created.json.playerId as string];
  for (let i = 1; i < PLAYERS; i++) {
    const j = await call(base, tokens[i], 'join', `/api/rooms/${code}/join`, { nickname: `P${i}`, avatar: 'bolt' });
    if (j.status !== 200) throw new Error(`join ${j.status} ${JSON.stringify(j.json)}`);
    ids.push(j.json.playerId as string);
  }
  const tokenOf = (playerId: string) => tokens[ids.indexOf(playerId)];
  let res = await call(base, tokens[0], 'action', `/api/rooms/${code}/action`, { type: 'START' });
  let state = res.json.state as GameState;
  let step = 0;
  while (state?.status === 'in_progress') {
    const turn = state.turns.at(-1)!;
    const token = tokenOf(turn.playerId);
    if (turn.status === 'awaiting_player') {
      res = await call(base, token, 'action', `/api/rooms/${code}/action`, { type: 'REVEAL', turnId: turn.id });
    } else if (turn.status === 'revealed') {
      res = await call(base, token, 'action', `/api/rooms/${code}/action`, { type: step % 4 === 3 ? 'SKIP' : 'ACCEPT', turnId: turn.id });
    } else {
      const [a, b] = await Promise.all([
        call(base, token, 'action', `/api/rooms/${code}/action`, { type: 'COMPLETE', turnId: turn.id }),
        call(base, token, 'double_tap', `/api/rooms/${code}/action`, { type: 'COMPLETE', turnId: turn.id }),
      ]);
      const wins = [a, b].filter((r) => r.status === 200);
      if (wins.length !== 1) problems.push(`room ${code} turn ${turn.id}: ${wins.length} winners for a double tap`);
      const loser = [a, b].find((r) => r.status !== 200);
      if (loser?.status === 409 && loser.json.error === 'stale_turn') {
        doubleTapRejected++;
        samples.splice(samples.indexOf(loser.sample), 1); // the rejected double tap is expected, not an error
      }
      res = wins[0] ?? a;
    }
    if (res.status !== 200) {
      problems.push(`room ${code}: ${res.status} ${JSON.stringify(res.json)}`);
      const fresh = await call(base, token, 'get', `/api/rooms/${code}`);
      state = fresh.json.state as GameState;
    } else {
      state = res.json.state as GameState;
    }
    step++;
    // Another phone polls now and then (stands in for refetch-on-visible / polling fallback).
    if (step % 3 === 0) await call(base, tokens[step % PLAYERS], 'get', `/api/rooms/${code}`);
    if (step % 7 === 0) await call(base, tokens[(step + 1) % PLAYERS], 'heartbeat', `/api/rooms/${code}/heartbeat`);
  }
  if (state?.status !== 'completed') throw new Error(`room ${code} ended as ${state?.status}`);
  for (const p of state.players) {
    const expected = state.turns.filter((t) => t.playerId === p.id && t.status === 'completed').reduce((n, t) => n + t.points, 0);
    if (state.tally[p.id].score !== expected) problems.push(`room ${code}: ${p.nickname} score ${state.tally[p.id].score} ≠ ${expected}`);
  }
  const results = await call(base, tokens[1], 'results', `/api/results/${state.id}`);
  if (results.status !== 200) problems.push(`room ${code}: results ${results.status}`);
}

async function main() {
  const n = Number(process.argv[2] ?? 30);
  const base = (process.argv[3] ?? 'http://localhost:3000').replace(/\/$/, '');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error('NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY missing (use --env-file=.env.local)');

  console.log(`Signing in ${n * PLAYERS} anonymous players…`);
  const tokens: string[][] = [];
  for (let r = 0; r < n; r++) tokens.push(await Promise.all(Array.from({ length: PLAYERS }, () => anonToken(url, anon))));

  console.log(`Playing ${n} rooms × ${PLAYERS} players × 5 rounds against ${base} (all rooms at once)…`);
  const t0 = performance.now();
  const outcomes = await Promise.allSettled(tokens.map((t, i) => playRoom(base, t, i)));
  const wall = (performance.now() - t0) / 1000;
  const failed = outcomes.filter((o) => o.status === 'rejected') as PromiseRejectedResult[];
  for (const f of failed) problems.push(String(f.reason));

  const summary = summarise(samples);
  console.log(`\nRooms completed: ${n - failed.length}/${n} in ${wall.toFixed(1)} s; requests: ${samples.length} (${(samples.length / wall).toFixed(0)}/s)`);
  console.log('kind         count  errors   p50 ms   p95 ms   max ms');
  for (const [kind, s] of Object.entries(summary)) {
    console.log(`${kind.padEnd(12)} ${String(s.count).padStart(5)}  ${String(s.errors).padStart(6)}  ${s.p50.toFixed(0).padStart(7)}  ${s.p95.toFixed(0).padStart(7)}  ${s.max.toFixed(0).padStart(7)}`);
  }
  console.log(`Double taps rejected as stale_turn (expected): ${doubleTapRejected}`);
  console.log(problems.length ? `\nProblems (${problems.length}):\n${problems.slice(0, 20).join('\n')}` : '\nNo problems.');
  process.exitCode = problems.length ? 1 : 0;
}

if (process.argv[1]?.endsWith('load-rooms.ts')) void main();
