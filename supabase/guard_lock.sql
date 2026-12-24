-- Run after the edge function is live: nobody but the function can write a company or a leaderboard row.
drop policy if exists "own save" on public.saves;
create policy "read own save" on public.saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "delete own save" on public.saves for delete to authenticated using ((select auth.uid()) = user_id);
revoke insert, update on public.saves from authenticated;
drop policy if exists "add own row" on public.players;
drop policy if exists "change own row" on public.players;
revoke insert, update on public.players from authenticated;

-- tax follows the checked net worth, not what the game reports
create or replace function public.tax_worth(reported numeric) returns numeric language sql stable security definer set search_path = '' as
$$ select coalesce((select s.worth::numeric from public.saves s where s.user_id = (select auth.uid())), reported) $$;
revoke execute on function public.tax_worth(numeric) from public, anon, authenticated;

create or replace function public.tax_sync(worth numeric, donated numeric, local_due numeric default 0, local_next bigint default 0, local_paid numeric default 0)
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
