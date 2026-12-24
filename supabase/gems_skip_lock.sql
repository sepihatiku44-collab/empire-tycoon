-- Run AFTER the new game version is live: the game can no longer name its own price for "Finish now".
create or replace function public.spend_gems(item text, cost int default 0) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); price int;
begin
  if me is null then raise exception 'Sign in first'; end if;
  price := case item when 'builder' then 600 when 'skin:rose' then 80 when 'skin:sky' then 80 when 'skin:diamond' then 150 end;
  if price is null then raise exception 'Unknown item'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));  -- one spend at a time, so no double spending
  if coalesce((select sum(amount) from public.gem_ledger where user_id = me), 0) < price then raise exception 'Not enough gems'; end if;
  insert into public.gem_ledger (user_id, amount, reason) values (me, -price, item);
end $$;
