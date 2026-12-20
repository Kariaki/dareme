-- Track 4 (multiplayer). Heartbeats update players.last_seen_at every ~20 s per phone.
-- With `players` in the realtime publication every heartbeat would be broadcast to every
-- member of the room (review note M-6). Clients get the roster from game_sessions.state,
-- so players rows no longer need to be published.
alter publication supabase_realtime drop table players;

-- Lazy expiry scans and the retention clean-up look rooms up by status + expiry.
create index if not exists rooms_status_expires_idx on rooms (status, expires_at);
