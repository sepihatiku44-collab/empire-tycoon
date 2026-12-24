create table public.saves (
  user_id uuid primary key references auth.users on delete cascade,
  saved bigint not null,
  data text not null check (length(data) < 200000)
);
alter table public.saves enable row level security;
create policy "own save" on public.saves
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
revoke all on public.saves from anon;
grant select, insert, update, delete on public.saves to authenticated;

-- Model Taxpayer badge on the leaderboard
alter table public.players add column taxpayer boolean not null default false;
