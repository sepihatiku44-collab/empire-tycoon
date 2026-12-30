const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const economicSource=fs.readFileSync(path.resolve(__dirname,'../build/economy.js'),'utf8');
const compiledGame=fs.readFileSync(path.resolve(__dirname,'../build/game.js'),'utf8');
const readStart=compiledGame.indexOf('function readSave(alt)');
const readEnd=compiledGame.indexOf('let shipsCut',readStart);
const readSource=compiledGame.slice(readStart,readEnd);
const candidate=require('../planning/world-expansion-candidates.json').regions.find(r=>r.id===18);
function engine(expression,includeRestore=false){
 const context=vm.createContext({Date,Math,console:{log(){},warn(){},error(){}}});
 const result=vm.runInContext(economicSource+'\n'+(includeRestore?readSource:'')+'\n;('+expression+')',context,{timeout:12000});
 return JSON.parse(JSON.stringify(result));
}

test('MAP-R5d uses actual compiled production income, upkeep and upgrade formulas for staged cashflow',()=>{
 const result=engine(`(()=>{
  const cases=[{name:'starter',buildings:[['shop1',1]]},
   {name:'mid-market',buildings:[['off2',3],['shop3',3],['ware',2]]},
   {name:'late-city',buildings:[['off3',5],['off3',5],['mall',5],['off2',5]]}];
  const output=[];
  for(const profile of cases){
   const base=fresh();S=base;
   S.hq=4;S.maps=[1,2,3,4,5];S.map=5;S.cash=0;S.t=0;
   for(const [kind,l] of profile.buildings){
    const plot=PLOTS[5].find(p=>!S.b[p.id]&&p.zone===KINDS[kind].zone&&p.size===KINDS[kind].size);
    if(!plot)throw Error('Missing available plot for '+kind);
    S.b[plot.id]={k:kind,l,v:priceOf(kind,5)};
   }
   const initialCash=S.cash,initialLevel=level(),income=bizIncome(),wages=wagesDue();
   CLOCK.ready=true;CLOCK.now=()=>Date.now();
   globalThis.stepIndustry=()=>{};globalThis.stepSinks=()=>{};
   const day0=CAL.day(CLOCK.now());upkeepStep(day0);
   let minCash=Infinity,overdue=0,earliest={low:null,mid:null,high:null};
   const thresholds={low:8e8,mid:2.4e9,high:4e9};
   for(let day=1;day<=365;day++){
    tick(120);
    const due=upkeepStep(day0+day);
    if(due&&!due.ok)overdue++;
    minCash=Math.min(minCash,S.cash);
    for(const key of Object.keys(thresholds))if(earliest[key]===null&&S.cash>=thresholds[key])earliest[key]=day;
   }
   output.push({name:profile.name,initialCash,initialLevel,incomePerSecond:income,
    wagesPerDay:wages,simulatedDays:365,endingCash:S.cash,minCash,overdue,
    earliest,productionMapCount:Object.keys(MAPS).length,
    endLevel:level(),businessCount:Object.keys(S.b).length});
  }
  return output;
 })()`);
 assert.equal(result.length,3);
 for(const p of result){
  assert.equal(p.simulatedDays,365);
  assert.equal(p.productionMapCount,16);
  assert.ok(Number.isFinite(p.incomePerSecond));
  assert.ok(Number.isFinite(p.wagesPerDay));
  assert.ok(Number.isFinite(p.endingCash));
  assert.ok(p.businessCount>=1);
  assert.ok(p.endLevel>=1);
  for(const day of Object.values(p.earliest))assert.ok(day===null||(day>=1&&day<=365));
 }
 assert.ok(result[2].incomePerSecond>result[0].incomePerSecond);
 assert.ok(result[1].incomePerSecond>result[0].incomePerSecond);
 assert.deepEqual(candidate.estimatedCostRange,[8e8,4e9]);
});

test('MAP-R5d invokes actual readSave to normalize representative synthetic v1 states',()=>{
 assert.ok(readStart>=0&&readEnd>readStart,'Production readSave extraction boundaries');
 const cases=engine(`(()=>{
  const base=fresh();base.started=true;base.saved=Date.now();base.name='Offline synthetic test';
  base.map=5;base.maps=[1,2,3,4,5];base.hq=4;base.cash=9e9;
  const p=PLOTS[1].find(x=>x.zone==='C'&&x.size===1);
  base.b[p.id]={k:'shop1',l:3,v:12000};
  base.veh.van=8;base.veh.box=2;base.trains=10;base.ships.feeder=6;base.ships.freight=4;
  const old=JSON.parse(JSON.stringify(base));
  delete old.autoBuy;delete old.offers;delete old.set;
  const reloaded=readSave(JSON.parse(JSON.stringify(old)));
  const future=JSON.parse(JSON.stringify(base));future.map=18;
  future.b['18:0']={k:'shop1',l:1,v:5000};
  const fallback=readSave(JSON.parse(JSON.stringify(future)));
  const broken=readSave({v:1,cash:NaN});
  return {
   old:{
    saveVersion:reloaded.v,visibleMap:reloaded.map,ownsExistingMap:reloaded.maps.includes(5),
    retainedBuilding:reloaded.b[p.id],truckTotal:Object.values(reloaded.veh).reduce((a,b)=>a+b,0),
    trainCount:reloaded.trains,shipTotal:Object.values(reloaded.ships).reduce((a,b)=>a+b,0),
    saved:reloaded.saved,autoBuyFilled:!!reloaded.autoBuy,setFilled:!!reloaded.set,
    cash:reloaded.cash
   },
   future:{selected:fallback.map,hasOldLot:!!fallback.b[p.id],
    rejectedUnregisteredLot:!fallback.b['18:0'],maps:fallback.maps},
   rejectedBroken:broken===null,
   originalUnchanged:JSON.stringify(future.b['18:0'])===JSON.stringify({k:'shop1',l:1,v:5000})
  };
 })()`,true);
 assert.equal(cases.old.saveVersion,1);
 assert.equal(cases.old.visibleMap,5);
 assert.equal(cases.old.ownsExistingMap,true);
 assert.equal(cases.old.retainedBuilding.k,'shop1');
 assert.equal(cases.old.retainedBuilding.l,3);
 assert.equal(cases.old.truckTotal,10);
 assert.equal(cases.old.trainCount,10);
 assert.equal(cases.old.shipTotal,10);
 assert.equal(cases.old.autoBuyFilled,true);
 assert.equal(cases.old.setFilled,true);
 assert.equal(cases.old.cash,9e9);
 assert.equal(cases.future.selected,1,'unregistered future map selection falls back to Starter City');
 assert.equal(cases.future.hasOldLot,true);
 assert.equal(cases.future.rejectedUnregisteredLot,true);
 assert.equal(cases.rejectedBroken,true);
 assert.equal(cases.originalUnchanged,true);
});

test('MAP-R5d remains a non-runtime readiness gate with no new live map ID',()=>{
 const economy=fs.readFileSync('src/economy.ts','utf8');
 const mapBlock=economy.slice(economy.indexOf('const MAPS='),economy.indexOf('const DIST='));
 assert.doesNotMatch(mapBlock,/\b(?:17|18|19|20):\s*\{/);
 assert.equal(candidate.phase,'candidate');
 assert.match(fs.readFileSync('src/cloud.ts','utf8'),/d\.v===1&&d\.started&&Number\.isFinite\(d\.cash\)&&Number\.isFinite\(d\.saved\)/);
});
