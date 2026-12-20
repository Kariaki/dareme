-- DARE ME! initial schema. FROZEN: later changes go in 0002_* and onward.
-- All client writes go through server route handlers using the service role.
-- Browsers read only what row-level security allows.

create extension if not exists pgcrypto;

create table rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  name text not null check (char_length(name) between 1 and 30),
  mode text not null check (mode in ('friends', 'couples', 'family')),
  host_player_id uuid,
  status text not null default 'waiting' check (status in ('waiting', 'starting', 'in_progress', 'completed', 'expired')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms (id) on delete cascade,
  owner_id uuid not null, -- auth.uid() of the device (anonymous sign-in)
  nickname text not null check (char_length(nickname) between 1 and 20),
  avatar text not null,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (room_id, owner_id)
);

alter table rooms
  add constraint rooms_host_player_fk foreign key (host_player_id) references players (id) on delete set null;

create table game_sessions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null unique references rooms (id) on delete cascade,
  state jsonb not null,
  version int not null default 0,
  status text not null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table turns (
  id uuid primary key default gen_random_uuid(),
  game_session_id uuid not null references game_sessions (id) on delete cascade,
  player_id uuid references players (id) on delete set null,
  dare_id text, -- null when a turn was skipped before its dare was revealed
  round int not null check (round >= 1),
  status text not null,
  points int not null default 0 check (points >= 0),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (game_session_id, round, player_id)
);

create table results (
  id uuid primary key default gen_random_uuid(),
  game_session_id uuid not null references game_sessions (id) on delete cascade,
  player_id uuid references players (id) on delete set null,
  persona_id text not null,
  stats jsonb not null,
  created_at timestamptz not null default now(),
  unique (game_session_id, player_id)
);

-- Public challenge links: only what the player agreed to share.
create table shared_challenges (
  id uuid primary key default gen_random_uuid(),
  result_ref text not null,
  public_nickname text not null check (char_length(public_nickname) between 1 and 20),
  persona_id text not null,
  completed int not null check (completed >= 0),
  total int not null check (total >= completed and total <= 20),
  points int not null check (points >= 0),
  config jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  anon_id text,
  session_ref text,
  props jsonb,
  created_at timestamptz not null default now()
);

create index rooms_code_idx on rooms (code);
create index rooms_expires_idx on rooms (expires_at);
create index players_room_idx on players (room_id);
create index players_owner_idx on players (owner_id);
create index turns_session_idx on turns (game_session_id);
create index results_session_idx on results (game_session_id);
create index shared_challenges_expires_idx on shared_challenges (expires_at);
create index events_created_idx on events (created_at);

-- Membership check used by policies. SECURITY DEFINER avoids the recursion a
-- players policy that queries players would otherwise cause.
create or replace function public.is_room_member(target_room uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from players p where p.room_id = target_room and p.owner_id = auth.uid()
  );
$$;
revoke all on function public.is_room_member(uuid) from public;
grant execute on function public.is_room_member(uuid) to authenticated;

alter table rooms enable row level security;
alter table players enable row level security;
alter table game_sessions enable row level security;
alter table turns enable row level security;
alter table results enable row level security;
alter table shared_challenges enable row level security;
alter table events enable row level security;

create policy rooms_member_read on rooms for select to authenticated using (public.is_room_member(id));
create policy players_member_read on players for select to authenticated using (public.is_room_member(room_id));
create policy sessions_member_read on game_sessions for select to authenticated using (public.is_room_member(room_id));
-- shared_challenges, turns, results, events: no client policies (server only).
-- Challenge pages read a single row by id on the server, so challenges can't be listed in bulk.

-- Clients never write directly.
revoke insert, update, delete on rooms, players, game_sessions, turns, results, shared_challenges, events from anon, authenticated;

-- Live updates for lobbies and games.
alter publication supabase_realtime add table game_sessions, players;
