const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/weekly_challenge.js','utf8');
const sql=fs.readFileSync('supabase/migrations/20261228_weekly_dispatch_medals.sql','utf8');
function scenarioAt(ms,clockReady=true) {
 const start=source.indexOf('function scenario(){'),end=source.indexOf('\nconst style=',start);
 assert.ok(start>=0&&end>start,'scenario implementation exists');
 const ctx={CLOCK:{ready:clockReady,now:()=>ms},names:['Harbor Rush','Tourism Boom','Food Festival','Green Energy','Manufacturing','Logistics Race','Startup Season','Retail Expo','Airport Upgrade','Construction Drive','Space Trade','City Arts','Global Commerce'],transport:[['Truck',9,12,1],['Train',30,32,2],['Ship',66,60,4]],Date,Math};
 vm.runInNewContext(source.slice(start,end)+'\nthis.current=scenario()',ctx);
 return ctx.current;
}
test('weekly scenario does not depend on device Date.now',()=>{
 assert.doesNotMatch(source.slice(source.indexOf('function scenario(){'),source.indexOf('\nconst style=')),/Date\.now/);
 assert.match(source,/CLOCK\.ready/);
 assert.match(source,/CLOCK\.now\(\)/);
});
test('weekly IDs match Malaysia Monday and remain stable across same week',()=>{
 const monday=Date.parse('2026-12-28T01:00:00+08:00');
 const saturday=Date.parse('2027-01-02T23:00:00+08:00');
 const nextMonday=Date.parse('2027-01-04T00:01:00+08:00');
 const a=scenarioAt(monday),b=scenarioAt(saturday),c=scenarioAt(nextMonday);
 assert.equal(a.id,b.id);assert.notEqual(a.id,c.id);assert.equal(a.clockOK,true);
});
test('when clock is unavailable, scenario explicitly disables trusted claims',()=>{
 assert.equal(scenarioAt(Date.now(),false).clockOK,false);
 assert.match(source,/if\(!c\.clockOK\)\{notice='Practice dispatch complete/);
});
test('medal claims can be made only through authenticated Supabase RPC',()=>{
 assert.match(source,/client\.rpc\('claim_weekly_dispatch'/);
 assert.doesNotMatch(source,/localStorage\.setItem/);
 assert.match(source,/cloudReady/);
 assert.match(source,/Number\(data\.week_id\)===c\.id/);
});
test('database migration enforces RLS and blocks client-side writes',()=>{
 assert.match(sql,/enable row level security/);
 assert.match(sql,/grant select on public\.weekly_dispatch_medals to authenticated/);
 assert.match(sql,/revoke all on public\.weekly_dispatch_medals from anon, authenticated/);
 assert.match(sql,/primary key \(user_id, week_id\)/);
 assert.match(sql,/auth\.uid\(\)/);
 assert.match(sql,/security definer/);
 assert.match(sql,/on conflict \(user_id, week_id\) do nothing/);
});
test('server verifies capacity, budget and uses database UTC+8 week',()=>{
 assert.match(sql,/transaction_timestamp\(\) at time zone 'Asia\/Kuala_Lumpur'/);
 assert.match(sql,/v_capacity < v_target or v_cost > v_budget/);
 assert.match(sql,/p_trucks not between 0 and 25/);
 assert.match(sql,/v_budget := 12\*v_base_trucks \+ 32\*v_base_trains \+ 60\*v_base_ships \+ 24/);
});
test('all 52 weekly puzzles admit at least three distinct feasible plans',()=>{
 for(let w=0;w<52;w++){
  const b=[1+w%3,Math.floor(w/3)%3,1+w%2],target=Math.floor((b[0]*9+b[1]*30+b[2]*66)*.76),budget=b[0]*12+b[1]*32+b[2]*60+24;
  let feasible=0;
  for(let a=0;a<=25;a++)for(let t=0;t<=25;t++)for(let sh=0;sh<=25;sh++)if(a*9+t*30+sh*66>=target&&a*12+t*32+sh*60<=budget)feasible++;
  assert.ok(feasible>=3,'week '+w+' only '+feasible+' winning plans');
 }
});
