-- Global leaderboard. The game writes and reads it straight from the browser
-- with the publishable key, so everything here is reachable by anyone:
-- rows can be added and read, never changed or deleted.
create table public.scores (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  player_name text not null check (char_length(player_name) between 1 and 16),
  character_id text not null check (char_length(character_id) between 1 and 32),
  stage text not null check (char_length(stage) between 1 and 32),
  time_seconds integer not null check (time_seconds between 0 and 86400),
  kills integer not null check (kills between 0 and 1000000),
  level integer not null check (level between 1 and 1000),
  won boolean not null default false
);

create index scores_rank_idx
  on public.scores (won desc, kills desc, time_seconds desc);

alter table public.scores enable row level security;

create policy "Anyone can read scores"
  on public.scores for select
  to anon, authenticated
  using (true);

create policy "Anyone can add a score"
  on public.scores for insert
  to anon, authenticated
  with check (true);

revoke all on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;
grant insert (player_name, character_id, stage, time_seconds, kills, level, won)
  on public.scores to anon, authenticated;
