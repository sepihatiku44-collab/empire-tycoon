-- Opt-in leaderboard: a row exists only while the player chooses to be listed.
create table public.players (
  user_id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  worth double precision not null check (worth >= 0),
  score bigint not null check (score >= 0),
  city jsonb check (city is null or length(city::text) < 40000),
  updated_at timestamptz not null default now()
);
alter table public.players enable row level security;
create policy "signed in players can read" on public.players for select to authenticated using (true);
create policy "add own row" on public.players for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own row" on public.players for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "remove own row" on public.players for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.players from anon;
grant select, insert, update, delete on public.players to authenticated;
create index players_worth on public.players (worth desc);
