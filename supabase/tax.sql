-- The Mayor's tax, kept on the server for signed-in players: the server's clock decides when bills come
-- and what has been paid. Net worth is still reported by the game, so sudden impossible jumps are flagged.
create table public.tax_accounts (
  user_id uuid primary key references auth.users on delete cascade,
  next_at timestamptz not null default now() + interval '10 minutes',
  due numeric not null default 0,
  issued_at timestamptz,
  good_until timestamptz,
  paid numeric not null default 0,
  gave numeric not null default 0,
  worth numeric,
  worth_at timestamptz not null default now(),
  adopted boolean not null default false,
  flagged boolean not null default false);
alter table public.tax_accounts enable row level security;
create policy "read own tax" on public.tax_accounts for select to authenticated using (user_id = (select auth.uid()));

-- the same bands as TAX_BANDS in src/economy.ts
create function public.tax_of(w numeric) returns numeric language sql immutable set search_path = '' as $$
  select floor(greatest(least(w, 1e8) - 1e6, 0) * 0.00015 + greatest(least(w, 1e9) - 1e8, 0) * 0.0003
             + greatest(least(w, 1e10) - 1e9, 0) * 0.0005 + greatest(w - 1e10, 0) * 0.00075) $$;

-- remember a reported net worth; flag a jump that play cannot explain
create function public.tax_see(who uuid, w numeric) returns void language plpgsql security definer set search_path = '' as $$
declare a public.tax_accounts; seen numeric := least(greatest(coalesce(w, 0), 0), 1e18);
begin
  insert into public.tax_accounts (user_id) values (who) on conflict do nothing;
  select * into a from public.tax_accounts where user_id = who for update;
  update public.tax_accounts set worth = seen, worth_at = now(),
    flagged = a.flagged or (a.worth is not null and seen > a.worth * 3 + 1e8 * (1 + extract(epoch from now() - a.worth_at) / 3600))
    where user_id = who;
end $$;

create function public.tax_state(who uuid) returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('now', floor(extract(epoch from now()) * 1000), 'next', floor(extract(epoch from next_at) * 1000),
    'due', due, 'issued', coalesce(floor(extract(epoch from issued_at) * 1000), 0),
    'good', coalesce(floor(extract(epoch from good_until) * 1000), 0), 'paid', paid)
  from public.tax_accounts where user_id = who $$;

-- called by the game about once a minute: issues the bill when it is time (bills never stack)
create function public.tax_sync(worth numeric, donated numeric, local_due numeric default 0, local_next bigint default 0, local_paid numeric default 0)
returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); a public.tax_accounts; given numeric := greatest(coalesce(donated, 0), 0); full_bill numeric; bill numeric;
begin
  if me is null then raise exception 'Sign in first'; end if;
  perform public.tax_see(me, public.tax_worth(tax_sync.worth));
  select * into a from public.tax_accounts where user_id = me for update;
  if not a.adopted then  -- first time only: keep a bill the player already had before signing in
    update public.tax_accounts set adopted = true, gave = given,
      due = least(greatest(coalesce(local_due, 0), 0), 1e18), issued_at = case when local_due > 0 then now() end,
      paid = least(greatest(coalesce(local_paid, 0), 0), 1e18),
      next_at = case when local_next > 0 then least(greatest(to_timestamp(local_next / 1000.0), now()), now() + interval '10 minutes') else next_at end
      where user_id = me;
  elsif now() >= a.next_at then
    if a.due > 0 then
      update public.tax_accounts set next_at = now() + interval '10 minutes' where user_id = me;
    else
      full_bill := public.tax_of(a.worth);
      bill := full_bill - least(greatest(given - a.gave, 0), floor(full_bill / 2));
      update public.tax_accounts set next_at = now() + interval '10 minutes', gave = given, due = bill,
        issued_at = case when bill > 0 then now() else issued_at end where user_id = me;
    end if;
  end if;
  return public.tax_state(me);
end $$;

create function public.tax_pay(amount numeric) returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); a public.tax_accounts; sum_paid numeric; rest numeric;
begin
  if me is null then raise exception 'Sign in first'; end if;
  select * into a from public.tax_accounts where user_id = me for update;
  sum_paid := least(coalesce(amount, 0), a.due);
  if not found or sum_paid <= 0 then raise exception 'Nothing to pay'; end if;
  rest := case when a.due - sum_paid < 1 then 0 else a.due - sum_paid end;
  update public.tax_accounts set due = rest, paid = a.paid + sum_paid,
    good_until = case when rest = 0 and now() <= a.issued_at + interval '10 minutes' then a.next_at else a.good_until end
    where user_id = me;
  return public.tax_state(me);
end $$;

create function public.admin_flags() returns table (user_id uuid, email text, worth numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Developer only'; end if;
  return query select a.user_id, u.email::text, a.worth from public.tax_accounts a join auth.users u on u.id = a.user_id where a.flagged limit 50;
end $$;

create function public.admin_unflag(who uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Developer only'; end if;
  update public.tax_accounts set flagged = false where user_id = who;
end $$;

-- the leaderboard: the badge comes from the server, and flagged companies are hidden from others
create function public.is_flagged(who uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce((select flagged from public.tax_accounts where user_id = who), false) $$;

create function public.players_check() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.tax_see(new.user_id, new.worth);
  new.taxpayer := exists (select 1 from public.tax_accounts where user_id = new.user_id and good_until > now());
  return new;
end $$;
create trigger players_check before insert or update on public.players for each row execute function public.players_check();

alter policy "signed in players can read" on public.players using (user_id = (select auth.uid()) or not public.is_flagged(user_id));

revoke execute on function public.tax_see(uuid,numeric), public.tax_state(uuid), public.players_check() from public, anon, authenticated;
revoke execute on function public.tax_of(numeric), public.tax_sync(numeric,numeric,numeric,bigint,numeric), public.tax_pay(numeric),
  public.admin_flags(), public.admin_unflag(uuid), public.is_flagged(uuid) from public, anon;
grant execute on function public.tax_of(numeric), public.tax_sync(numeric,numeric,numeric,bigint,numeric), public.tax_pay(numeric),
  public.admin_flags(), public.admin_unflag(uuid), public.is_flagged(uuid) to authenticated;
