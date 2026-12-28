-- Empire Tycoon Phase C: server-owned weekly dispatch medals.
-- Apply manually in Supabase SQL Editor (or an approved migration tool).
-- Nothing in the browser can insert, update, or delete medals directly.
create table if not exists public.weekly_dispatch_medals (
  user_id uuid not null references auth.users(id) on delete cascade,
  week_id integer not null,
  awarded_at timestamptz not null default now(),
  trucks smallint not null check (trucks between 0 and 25),
  trains smallint not null check (trains between 0 and 25),
  ships smallint not null check (ships between 0 and 25),
  primary key (user_id, week_id)
);

alter table public.weekly_dispatch_medals enable row level security;
revoke all on public.weekly_dispatch_medals from anon, authenticated;
grant select on public.weekly_dispatch_medals to authenticated;
drop policy if exists "Read own verified medals" on public.weekly_dispatch_medals;
create policy "Read own verified medals" on public.weekly_dispatch_medals
for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.claim_weekly_dispatch(
  p_trucks integer,
  p_trains integer,
  p_ships integer
) returns jsonb
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_monday date;
  v_week_id integer;
  v_slot integer;
  v_base_trucks integer;
  v_base_trains integer;
  v_base_ships integer;
  v_target integer;
  v_budget integer;
  v_capacity integer;
  v_cost integer;
  v_count integer;
  v_inserted integer;
begin
  if v_user is null then
    raise exception 'Sign in required' using errcode='42501';
  end if;
  if p_trucks is null or p_trains is null or p_ships is null
     or p_trucks not between 0 and 25
     or p_trains not between 0 and 25
     or p_ships not between 0 and 25 then
    return jsonb_build_object('ok',false,'reason','invalid_vehicle_count');
  end if;

  -- Date and contract parameters come exclusively from the database clock.
  v_monday := date_trunc('week', transaction_timestamp() at time zone 'Asia/Kuala_Lumpur')::date;
  v_week_id := v_monday - date '1970-01-01';
  v_slot := mod(mod(floor(v_week_id::numeric / 7)::integer, 52) + 52, 52);
  v_base_trucks := 1 + mod(v_slot, 3);
  v_base_trains := mod(floor(v_slot::numeric / 3)::integer, 3);
  v_base_ships := 1 + mod(v_slot, 2);
  v_target := floor((9*v_base_trucks + 30*v_base_trains + 66*v_base_ships)*0.76)::integer;
  v_budget := 12*v_base_trucks + 32*v_base_trains + 60*v_base_ships + 24;
  v_capacity := p_trucks*9 + p_trains*30 + p_ships*66;
  v_cost := p_trucks*12 + p_trains*32 + p_ships*60;
  if v_capacity < v_target or v_cost > v_budget then
    return jsonb_build_object('ok',false,'reason','contract_not_met','week_id',v_week_id);
  end if;

  insert into public.weekly_dispatch_medals(user_id,week_id,trucks,trains,ships)
  values (v_user,v_week_id,p_trucks,p_trains,p_ships)
  on conflict (user_id, week_id) do nothing;
  get diagnostics v_inserted = row_count;
  select count(*) into v_count from public.weekly_dispatch_medals where user_id = v_user;
  return jsonb_build_object('ok',true,'week_id',v_week_id,'already',v_inserted=0,'medals',v_count);
end;
$$;

revoke all on function public.claim_weekly_dispatch(integer,integer,integer) from public,anon;
grant execute on function public.claim_weekly_dispatch(integer,integer,integer) to authenticated;
