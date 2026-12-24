-- Run BEFORE the game version that uses it goes live. "Finish now" is priced here, from the checked cloud save:
-- 1 gem for every 5 minutes left (GEM_SECONDS in src/economy.ts), and no job is longer than 8 hours.
create or replace function public.spend_skip(lot text, quote int) returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); finish numeric; remaining numeric; price int;
begin
  if me is null then raise exception 'Sign in first'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));  -- one spend at a time, so no double spending
  select (s.data::jsonb -> 'b' -> spend_skip.lot ->> 'done')::numeric into finish from public.saves s where s.user_id = me;
  remaining := finish / 1000 - extract(epoch from now());
  if remaining is null or remaining <= 0 then raise exception 'Nothing is being built there'; end if;
  price := greatest(1, ceil(least(remaining, 28800) / 300));
  if price > coalesce(quote, 0) + 1 then raise exception 'The price has changed. Try again'; end if;  -- never far above what the player saw
  if coalesce((select sum(amount) from public.gem_ledger where user_id = me), 0) < price then raise exception 'Not enough gems'; end if;
  insert into public.gem_ledger (user_id, amount, reason) values (me, -price, 'skip');
  return price;
end $$;
revoke execute on function public.spend_skip(text, int) from public, anon;
grant execute on function public.spend_skip(text, int) to authenticated;
