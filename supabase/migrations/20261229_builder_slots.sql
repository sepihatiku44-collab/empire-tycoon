-- Builder Slots v1: deploy this migration in Supabase SQL Editor before enabling purchases.
-- Keep historical 'builder' purchases as slot 2. No progress-save schema changes.
-- Gem ledger already has RLS and denies direct authenticated inserts.
create unique index if not exists gem_builder_slots_once
  on public.gem_ledger(user_id,reason) where reason like 'builder:%';

create or replace function public.gem_wallet() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'gems', coalesce((select sum(amount) from public.gem_ledger where user_id = auth.uid()), 0),
    'owned', coalesce((select json_agg(reason) from public.gem_ledger
      where user_id=auth.uid() and
      (reason='builder' or reason like 'builder:%' or reason like 'skin:%')), '[]'::json),
    'builder_slots_ready', true,
    'admin', public.is_admin()
  )
$$;

-- Disable the old generic builder item so there is exactly one server pathway to buy slots.
-- All prices remain server-owned; clients cannot choose slot or diamond cost.
create or replace function public.spend_gems(item text, cost int default 0) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); price int;
begin
  if me is null then raise exception 'Sign in first'; end if;
  price := case item
    when 'skin:rose' then 80 when 'skin:sky' then 80
    when 'skin:diamond' then 150
    when 'skip' then (case when cost between 1 and 1000 then cost end)
  end;
  if price is null then raise exception 'Unknown or retired item'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  if coalesce((select sum(amount) from public.gem_ledger where user_id=me),0)<price
    then raise exception 'Not enough diamonds'; end if;
  insert into public.gem_ledger(user_id,amount,reason) values(me,-price,item);
end $$;

create or replace function public.buy_builder_slot() returns json
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid(); v_next int := 2; v_price int; v_balance bigint;
begin
  if me is null then raise exception 'Sign in first'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text,0));
  -- The historical 600-gem purchase permanently owns slot 2.
  if exists(select 1 from public.gem_ledger where user_id=me
       and reason in ('builder','builder:2')) then v_next:=3; end if;
  if v_next=3 and exists(select 1 from public.gem_ledger
       where user_id=me and reason='builder:3') then v_next:=4; end if;
  if v_next=4 and exists(select 1 from public.gem_ledger
       where user_id=me and reason='builder:4') then v_next:=5; end if;
  if v_next=5 and exists(select 1 from public.gem_ledger
       where user_id=me and reason='builder:5') then
       raise exception 'Already have five builders'; end if;
  if v_next>2 and not exists(select 1 from public.gem_ledger
       where user_id=me and reason in ('builder','builder:2'))
       then raise exception 'Builder ownership is incomplete'; end if;
  if v_next>3 and not exists(select 1 from public.gem_ledger
       where user_id=me and reason='builder:3')
       then raise exception 'Builder ownership is incomplete'; end if;
  if v_next>4 and not exists(select 1 from public.gem_ledger
       where user_id=me and reason='builder:4')
       then raise exception 'Builder ownership is incomplete'; end if;
  v_price:=case v_next when 2 then 600 when 3 then 800 when 4 then 1000 when 5 then 1200 end;
  if v_price is null then raise exception 'No slot available'; end if;
  select coalesce(sum(amount),0) into v_balance from public.gem_ledger where user_id=me;
  if v_balance<v_price then raise exception 'Not enough diamonds'; end if;
  insert into public.gem_ledger(user_id,amount,reason)
    values(me,-v_price,'builder:'||v_next);
  return json_build_object('slots',v_next,'price',v_price,'gems',v_balance-v_price);
end $$;

revoke all on function public.buy_builder_slot() from public,anon;
grant execute on function public.buy_builder_slot() to authenticated;
