-- Smoke test for 0001_init.sql. Run: npm run db:test (needs `supabase start`).
-- Any failed check raises an exception and psql exits non-zero.
\set ON_ERROR_STOP on
begin;

-- 1. All 7 tables exist with RLS on.
do $$
declare n int;
begin
  select count(*) into n from pg_tables
   where schemaname = 'public'
     and tablename in ('rooms','players','game_sessions','turns','results','shared_challenges','events')
     and rowsecurity;
  if n <> 7 then raise exception 'expected 7 RLS tables, got %', n; end if;
end $$;

-- 2. Room code format is enforced.
do $$
begin
  begin
    insert into rooms (code, name, mode, expires_at) values ('abc', 'x', 'friends', now() + interval '1 day');
    raise exception 'bad code accepted';
  exception when check_violation then null;
  end;
end $$;

-- Fixtures (as the table owner).
insert into rooms (id, code, name, mode, expires_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'DTY429', 'Detty Crew', 'friends', now() + interval '1 day'),
  ('00000000-0000-0000-0000-0000000000a2', 'XMS234', 'Other', 'friends', now() + interval '1 day');
insert into players (room_id, owner_id, nickname, avatar) values
  ('00000000-0000-0000-0000-0000000000a1', '11111111-1111-1111-1111-111111111111', 'Tomi', 'crown'),
  ('00000000-0000-0000-0000-0000000000a2', '22222222-2222-2222-2222-222222222222', 'Ada', 'bolt');
insert into game_sessions (room_id, state, status) values
  ('00000000-0000-0000-0000-0000000000a1', '{}', 'waiting'),
  ('00000000-0000-0000-0000-0000000000a2', '{}', 'waiting');
insert into shared_challenges (result_ref, public_nickname, persona_id, completed, total, points, config, expires_at) values
  ('r1', 'Tomi', 'christmas_menace', 8, 10, 700, '{}', now() + interval '30 days'),
  ('r2', 'Old', 'detty_champion', 5, 5, 300, '{}', now() - interval '1 day');

-- 2b. A turn skipped before any dare was revealed has no dare id.
insert into turns (game_session_id, dare_id, round, status)
  select id, null, 1, 'timed_out' from game_sessions where room_id = '00000000-0000-0000-0000-0000000000a1';

-- 3. A signed-in player sees only their own room.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
do $$
declare r int; p int; g int;
begin
  select count(*) into r from rooms;
  select count(*) into p from players;
  select count(*) into g from game_sessions;
  if (r, p, g) <> (1, 1, 1) then raise exception 'member sees rooms %, players %, sessions % (want 1,1,1)', r, p, g; end if;
end $$;

-- 4. Clients cannot write.
do $$
begin
  begin
    update game_sessions set version = 99;
    if found then raise exception 'client update succeeded'; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    insert into events (name) values ('x');
    raise exception 'client insert into events succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 5. Challenges are not listable by clients (pages read them server-side); nor are rooms.
reset role;
set local role anon;
do $$
declare c int; r int;
begin
  select count(*) into c from shared_challenges;
  if c <> 0 then raise exception 'anon can list % challenges (want 0)', c; end if;
  select count(*) into r from rooms;
  if r <> 0 then raise exception 'anon sees % rooms', r; end if;
end $$;

rollback;
\echo 'db smoke test passed'
