const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const economy=fs.readFileSync(path.resolve(__dirname,'../build/economy.js'),'utf8');
const game=fs.readFileSync(path.resolve(__dirname,'../build/game.js'),'utf8');
const a=game.indexOf('function readSave(alt)'),b=game.indexOf('let shipsCut',a);
assert.ok(a>=0&&b>a,'actual compiled game restore function must be available');
const restore=game.slice(a,b);
function simulate(js,withRestore=false){
 const sandbox=vm.createContext({Date,Math,console:{log(){},warn(){},error(){}}});
 return JSON.parse(JSON.stringify(vm.runInContext(economy+'\n'+(withRestore?restore:'')+'\n;('+js+')',sandbox,{timeout:15000})));
}
test('MAP-R5e fresh player purchases and upgrades a shop, then earns HQ1 and map2 without cash injection',()=>{
 const result=simulate(`(()=>{
  CLOCK.ready=true;let now=Date.now();CLOCK.now=()=>now;
  const first=S.cash,lot=PLOTS[1].find(p=>p.d==='A'&&p.zone==='C'&&p.size===1);
  if(first!==25000||!lot||!A.buy(lot.id,'shop1'))throw Error('Real starter purchase failed');
  const afterBuy=S.cash;now=S.b[lot.id].done+1;finishBuilds();
  const builtLevel=S.b[lot.id].l,day0=CAL.day(now);upkeepStep(day0);
  // Isolate passive business income and wages, as in the existing earned-map baseline.
  globalThis.stepIndustry=()=>{};globalThis.stepSinks=()=>{};
  globalThis.known=(m)=>m===2;
  let upgraded=false,upgradeDone=false,hq=false,map=false,arrears=0,days=0;
  for(let day=1;day<=365;day++){
   now+=864e5;tick(1000);
   if(S.b[lot.id].done&&S.b[lot.id].done<=now)finishBuilds();
   if(upgraded&&S.b[lot.id].l>=2&&!S.b[lot.id].done)upgradeDone=true;
   const bill=upkeepStep(day0+day);if(bill&&!bill.ok)arrears++;
   if(!upgraded&&S.cash>=upCost(lot.id)&&!S.b[lot.id].done)
    upgraded=A.up(lot.id);
   if(!hq&&S.cash>=HQS[1].cost)hq=A.hq();
   if(hq&&!map&&S.cash>=MAPS[2].cost)map=A.map(2);
   days=day;if(map&&upgradeDone)break;
  }
  return {first,afterBuy,builtLevel,upgraded,upgradeDone,hq,map,arrears,days,
   level:S.b[lot.id].l,cash:S.cash,earned:S.earned,hqLevel:S.hq,
   maps:[...S.maps],unregistered:!!MAPS[18],candidatePlots:!!PLOTS[18]};
 })()`);
 assert.equal(result.first,25000);
 assert.ok(result.afterBuy<result.first);
 assert.equal(result.builtLevel,1);
 assert.equal(result.upgraded,true);
 assert.equal(result.upgradeDone,true);
 assert.ok(result.level>=2);
 assert.equal(result.hq,true);
 assert.equal(result.map,true);
 assert.equal(result.hqLevel,1);
 assert.ok(result.maps.includes(2));
 assert.equal(result.arrears,0);
 assert.ok(result.days<=365&&result.days>0);
 assert.ok(result.earned>0&&result.cash>=0);
 assert.equal(result.unregistered,false);
 assert.equal(result.candidatePlots,false);
});

test('MAP-R5e actual readSave resumes construction after serialized interruption without duplicate upgrades',()=>{
 const output=simulate(`(()=>{
  CLOCK.ready=true;let now=Date.now();CLOCK.now=()=>now;
  const lot=PLOTS[1].find(p=>p.d==='A'&&p.zone==='C'&&p.size===1);
  if(!A.buy(lot.id,'shop1'))throw Error('Cannot buy starter shop');
  const before=JSON.stringify(S); // construction in progress
  const interrupted=JSON.parse(before);interrupted.started=true;interrupted.saved=now;
  delete interrupted.offers;delete interrupted.autoBuy;delete interrupted.set;
  const after=readSave(interrupted);
  if(!after)throw Error('Save restore rejected');
  const pending=after.b[lot.id].done;
  S=after;now=Math.max(now,pending)+1;
  const firstFinish=finishBuilds(),secondFinish=finishBuilds();
  const done=S.b[lot.id],oldMap=S.map;
  const upgradedStartingLevel=done.l;
  // An interrupted upgrade must not complete twice when reload + finish are repeated.
  S.cash=Math.max(S.cash,upCost(lot.id)+100);
  const upgradeAccepted=A.up(lot.id);
  const mid=JSON.parse(JSON.stringify(S));mid.started=true;mid.saved=now;
  const restored=readSave(mid);if(!restored)throw Error('Upgrade reload rejected');
  S=restored;const upgradeReady=S.b[lot.id].done;
  now=Math.max(now,upgradeReady)+1;
  const upgradeFinish=finishBuilds(),repeated=finishBuilds();
  return {pending,firstFinish,secondFinish,restoredMap:oldMap,
   initialLevel:upgradedStartingLevel,upgradeAccepted,upgradeFinish,repeated,
   finalLevel:S.b[lot.id].l,stillPending:!!S.b[lot.id].done,
   originalBeforeValid:JSON.parse(before).b[lot.id].fresh===1,
   fleet:Object.values(S.veh).reduce((n,v)=>n+v,0),version:S.v};
 })()`,true);
 assert.equal(output.originalBeforeValid,true);
 assert.equal(output.version,1);
 assert.equal(output.restoredMap,1);
 assert.equal(output.firstFinish.length,1);
 assert.equal(output.secondFinish.length,0);
 assert.equal(output.initialLevel,1);
 assert.equal(output.upgradeAccepted,true);
 assert.equal(output.upgradeFinish.length,1);
 assert.equal(output.repeated.length,0);
 assert.equal(output.finalLevel,2);
 assert.equal(output.stillPending,false);
 assert.equal(output.fleet,0);
});

test('MAP-R5e rejects corrupt v1 saves and falls back safely for unregistered map 18',()=>{
 const value=simulate(`(()=>{
  const valid=fresh();valid.started=true;valid.saved=Date.now();
  valid.map=18;valid.maps=[1,2];valid.b['18:0']={k:'shop1',l:1,v:5000};
  const restored=readSave(JSON.parse(JSON.stringify(valid)));
  const corrupt=readSave({v:2,cash:5000});
  const nonfinite=readSave({v:1,cash:NaN});
  return {selected:restored.map,oldMaps:restored.maps,
   futureBuilding:!!restored.b['18:0'],badVersion:corrupt===null,
   nonfinite:nonfinite===null,oldSaveVersion:restored.v};
 })()`,true);
 assert.equal(value.selected,1);
 assert.deepEqual(value.oldMaps,[1,2]);
 assert.equal(value.futureBuilding,false);
 assert.equal(value.badVersion,true);
 assert.equal(value.nonfinite,true);
 assert.equal(value.oldSaveVersion,1);
});

test('MAP-R5e only adds tests and documents; pilot region remains outside production registries',()=>{
 const src=fs.readFileSync('src/economy.ts','utf8');
 const maps=src.slice(src.indexOf('const MAPS='),src.indexOf('const DIST='));
 assert.doesNotMatch(maps,/\b(?:17|18|19|20):\s*\{/);
 assert.match(src,/mapReady:m=>S\.hq>=MAPS\[m\]\.hq/);
});
