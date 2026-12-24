-- Gems are kept on the server. Only an admin (the developer) can add them; players can only spend.
-- Make an account admin from the SQL editor:  insert into public.admins select id from auth.users where email = '...';

create table public.admins (user_id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security;  -- no policies: the client can neither read nor write it

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create table public.gem_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  amount int not null check (amount <> 0),
  reason text not null,
  created_at timestamptz not null default now());
create index on public.gem_ledger (user_id);
create unique index gem_once on public.gem_ledger (user_id, reason) where reason = 'builder' or reason like 'skin:%';
alter table public.gem_ledger enable row level security;
create policy "read own gems" on public.gem_ledger for select to authenticated using (user_id = (select auth.uid()));

create table public.gem_packs (
  id bigint generated always as identity primary key,
  gems int not null check (gems between 1 and 100000),
  price text not null check (length(price) between 1 and 40));
alter table public.gem_packs enable row level security;
create policy "read packs" on public.gem_packs for select to authenticated using (true);
create policy "admin adds packs" on public.gem_packs for insert to authenticated with check ((select public.is_admin()));
create policy "admin removes packs" on public.gem_packs for delete to authenticated using ((select public.is_admin()));

create table public.topups (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  gems int not null,
  price text not null,
  method text not null check (method in ('bank','paypal')),
  ref text not null check (length(ref) between 3 and 80),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now());
create index on public.topups (user_id);
alter table public.topups enable row level security;
create policy "read own topups" on public.topups for select to authenticated using (user_id = (select auth.uid()));

-- balance, what has been bought, and whether this is the developer
create function public.gem_wallet() returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'gems', coalesce((select sum(amount) from public.gem_ledger where user_id = auth.uid()), 0),
    'owned', coalesce((select json_agg(reason) from public.gem_ledger where user_id = auth.uid() and (reason = 'builder' or reason like 'skin:%')), '[]'::json),
    'admin', public.is_admin()) $$;

-- the server decides the price of everything with a fixed price
create function public.spend_gems(item text, cost int default 0) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); price int;
begin
  if me is null then raise exception 'Sign in first'; end if;
  price := case item when 'builder' then 600 when 'skin:rose' then 80 when 'skin:sky' then 80 when 'skin:diamond' then 150
                     when 'skip' then (case when cost between 1 and 1000 then cost end) end;
  if price is null then raise exception 'Unknown item'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));  -- one spend at a time, so no double spending
  if coalesce((select sum(amount) from public.gem_ledger where user_id = me), 0) < price then raise exception 'Not enough gems'; end if;
  insert into public.gem_ledger (user_id, amount, reason) values (me, -price, item);
end $$;

-- a player says "I have paid"; gems and price come from the pack, not from the player
create function public.request_topup(pack bigint, method text, ref text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); p public.gem_packs;
begin
  if me is null then raise exception 'Sign in first'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  if (select count(*) from public.topups t where t.user_id = me and t.status = 'pending') >= 3 then raise exception 'You already have 3 payments waiting'; end if;
  select * into p from public.gem_packs where id = pack;
  if not found then raise exception 'That pack is gone'; end if;
  insert into public.topups (user_id, gems, price, method, ref) values (me, p.gems, p.price, request_topup.method, trim(request_topup.ref));
end $$;

create function public.admin_pending() returns table (id bigint, email text, gems int, price text, method text, ref text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Developer only'; end if;
  return query select t.id, u.email::text, t.gems, t.price, t.method, t.ref, t.created_at
    from public.topups t join auth.users u on u.id = t.user_id where t.status = 'pending' order by t.created_at limit 50;
end $$;

create function public.admin_review(topup bigint, approve boolean) returns void language plpgsql security definer set search_path = '' as $$
declare t public.topups;
begin
  if not public.is_admin() then raise exception 'Developer only'; end if;
  update public.topups set status = case when approve then 'approved' else 'rejected' end
    where id = topup and status = 'pending' returning * into t;
  if not found then raise exception 'Already handled'; end if;
  if approve then insert into public.gem_ledger (user_id, amount, reason) values (t.user_id, t.gems, 'topup:' || t.id); end if;
end $$;

-- the developer adds gems by email; a negative number corrects a mistake
create function public.admin_give(email text, amount int) returns void language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  if not public.is_admin() then raise exception 'Developer only'; end if;
  if amount is null or amount = 0 or abs(amount) > 100000 then raise exception 'Amount must be between 1 and 100000'; end if;
  select u.id into who from auth.users u where lower(u.email) = lower(trim(admin_give.email));
  if who is null then raise exception 'No player with that email'; end if;
  perform pg_advisory_xact_lock(hashtextextended(who::text, 0));
  if coalesce((select sum(l.amount) from public.gem_ledger l where l.user_id = who), 0) + amount < 0 then raise exception 'The player does not have that many'; end if;
  insert into public.gem_ledger (user_id, amount, reason) values (who, admin_give.amount, 'dev');
end $$;

revoke execute on function public.is_admin(), public.gem_wallet(), public.spend_gems(text,int), public.request_topup(bigint,text,text),
  public.admin_pending(), public.admin_review(bigint,boolean), public.admin_give(text,int) from public, anon;
grant execute on function public.is_admin(), public.gem_wallet(), public.spend_gems(text,int), public.request_topup(bigint,text,text),
  public.admin_pending(), public.admin_review(bigint,boolean), public.admin_give(text,int) to authenticated;

-- the two payment QR pictures: signed-in players can see them, only the developer can change them
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('qr', 'qr', false, 2097152, array['image/png','image/jpeg','image/webp']);
create policy "players see qr" on storage.objects for select to authenticated using (bucket_id = 'qr');
create policy "dev adds qr" on storage.objects for insert to authenticated with check (bucket_id = 'qr' and name in ('bank','paypal') and (select public.is_admin()));
create policy "dev changes qr" on storage.objects for update to authenticated using (bucket_id = 'qr' and (select public.is_admin())) with check (bucket_id = 'qr' and name in ('bank','paypal'));
