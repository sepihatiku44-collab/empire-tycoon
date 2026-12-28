const test=require('node:test');
const assert=require('node:assert/strict');
const {TIERS,VERSION,LIMITS,priceModel,evaluatePortfolio}=require('../tools/economy-v2-model');
const fs=require('node:fs');
const economy=fs.readFileSync('src/economy.ts','utf8');
const server=fs.readFileSync('supabase/functions/save/index.ts','utf8');
const make=(over={})=>({baseIncome:100,category:'Commercial',tier:'standard',playerBusinesses:6,rivalCampaigns:0,...over});
test('economy prototype remains unreferenced by deployed client and pinned edge',()=>{
 assert.doesNotMatch(economy,/economy-v2-model|priceModel\(/);
 assert.match(economy,/const incOf=id=>/);
 assert.match(server,/https:\/\/cdn\.jsdelivr\.net\/gh\/sepihatiku44-collab\/empire-tycoon@e2e7c29dd0da928ede0f5e68c2157c3a0aec2f58/);
});
test('baseline tier with no rival campaigns returns exactly baseline',()=>{
 for(const income of [0,1,100,1e5,1e12]){
  const x=priceModel(make({baseIncome:income}));
  assert.equal(x.actual,income);
  assert.equal(x.version,VERSION);
 }
});
test('all pricing and rival responses stay inside ±15% cap',()=>{
 for(const price of Object.keys(TIERS))for(const rivals of [0,1,2,3,10,999]){
  const r=priceModel(make({tier:price,rivalCampaigns:rivals}));
  assert.ok(r.actual>=85-1e-9&&r.actual<=108+1e-9);
  assert.ok(r.multiplier>=LIMITS.floor&&r.multiplier<=LIMITS.ceiling);
 }
});
test('beginner competition protection applies with under four businesses',()=>{
 const a=priceModel(make({playerBusinesses:3,rivalCampaigns:30,tier:'standard'}));
 assert.equal(a.actual,100);
 assert.equal(a.segment,'protected');
 const b=priceModel(make({playerBusinesses:4,rivalCampaigns:30,tier:'standard'}));
 assert.ok(b.actual<100);
});
test('competition penalty is bounded and expires when campaign count returns to zero',()=>{
 const a=priceModel(make({rivalCampaigns:2})),b=priceModel(make({rivalCampaigns:100}));
 assert.equal(a.multiplier,b.multiplier);
 const end=priceModel(make({rivalCampaigns:0}));
 assert.equal(end.multiplier,1);
});
test('non-commercial earnings including Industry/Logistics/Office are unchanged',()=>{
 for(const category of ['Industry','Logistics','Office','Special'])
  assert.equal(priceModel(make({baseIncome:210,category,rivalCampaigns:100,tier:'value'})).actual,210);
});
test('invalid/abusive input never yields money or unbounded multipliers',()=>{
 for(const income of [-1,Infinity,NaN,1e20])
  assert.throws(()=>priceModel(make({baseIncome:income})));
 assert.throws(()=>priceModel(make({tier:'developer'})));
 assert.throws(()=>priceModel(make({playerBusinesses:-1})));
 assert.throws(()=>priceModel(make({rivalCampaigns:0.5})));
 assert.throws(()=>evaluatePortfolio('not a portfolio'));
});
test('evaluation does not mutate the player state',()=>{
 const owned={baseIncome:120,category:'Commercial',tier:'premium',playerBusinesses:8,rivalCampaigns:1};
 const cloned=structuredClone(owned);
 const x=evaluatePortfolio([owned]);
 assert.ok(x.candidate>0);
 assert.deepEqual(owned,cloned);
});
test('early, mid and late game 30-day simulated revenue stays bounded',()=>{
 const profiles=[
  [3,8e2,2],
  [20,3e6,12],
  [750,1e11,300]
 ];
 for(const [size,total,commercial] of profiles){
  const items=Array.from({length:commercial},(_,i)=>make({baseIncome:total/commercial,playerBusinesses:size,tier:['value','standard','premium'][i%3],rivalCampaigns:i%4}));
  const r=evaluatePortfolio(items);
  for(const duration of [3600,86400,86400*30]){
   const baseline=r.baseline*duration,candidate=r.candidate*duration;
   assert.ok(candidate>=baseline*.85-1e-3);
   assert.ok(candidate<=baseline*1.08+1e-3);
   assert.ok(Number.isFinite(candidate));
  }
 }
});
test('portfolio safety excludes no-income and unrelated categories',()=>{
 const portfolio=evaluatePortfolio([make({baseIncome:0}),make({baseIncome:50,category:'Logistics'})]);
 assert.equal(portfolio.baseline,50);
 assert.equal(portfolio.candidate,50);
});
