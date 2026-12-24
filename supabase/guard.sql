-- Saves and the leaderboard are written only by the "save" edge function, after it has checked them.
alter table public.saves add column if not exists worth double precision, add column if not exists meta jsonb, add column if not exists trusted boolean not null default true;
create table if not exists public.save_refusals (id bigint generated always as identity primary key, user_id uuid not null references auth.users on delete cascade, why text not null, at timestamptz not null default now());
create index if not exists save_refusals_user on public.save_refusals (user_id, at desc);
alter table public.save_refusals enable row level security;
revoke all on public.save_refusals from anon, authenticated;

-- the developer sees who keeps being refused
create or replace function public.admin_refusals() returns table (email text, why text, times bigint, latest timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Developer only'; end if;
  return query select u.email::text, r.why, count(*), max(r.at) from public.save_refusals r join auth.users u on u.id = r.user_id
    where r.at > now() - interval '7 days' group by u.email, r.why order by max(r.at) desc limit 30;
end $$;
revoke execute on function public.admin_refusals() from public, anon;
grant execute on function public.admin_refusals() to authenticated;
