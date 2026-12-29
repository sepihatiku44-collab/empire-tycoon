const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
function run(expression){
 const source=fs.readFileSync(path.resolve(__dirname,'../build/economy.js'),'utf8');
 const context=vm.createContext({Date,Math,console:{log(){},warn(){},error(){}}});
 return JSON.parse(JSON.stringify(vm.runInContext(source+'\n;('+expression+')',context,{timeout:5000})));
}
test('30-day starter shop simulation enforces wage, income and wear invariants',()=>{
 const r=run(`(()=>{
  const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);
  if(!p)throw Error('No starter shop plot');
  CLOCK.ready=true;CLOCK.now=()=>Date.now();
  if(!A.buy(p.id,'shop1'))throw Error('Purchase rejected');
  const done=S.b[p.id].done;
  CLOCK.now=()=>done;finishBuilds();
  const baseDay=CAL.day(done);
  upkeepStep(baseDay);
  globalThis.stepIndustry=()=>{};globalThis.stepSinks=()=>{};
  const start=S.cash;let charges=0;let incomeDays=0;const samples=[];
  for(let day=1;day<=30;day++){
   CLOCK.now=()=>done+day*864e5;
   const before=S.cash;
   tick(60);
   if(S.cash>before)incomeDays++;
   const wages=upkeepStep(baseDay+day);
   if(wages&&wages.ok)charges++;
   samples.push({day,wear:S.b[p.id].wear,owed:S.up.owed,upkeep:wages,cash:S.cash});
  }
  return {start,earned:S.earned,charges,incomeDays,samples,finalCash:S.cash};
 })()`);
 assert.equal(r.samples.length,30);
 assert.equal(r.incomeDays,30);
 assert.equal(r.charges,30);
 assert.ok(r.earned>0);
 assert.ok(Number.isFinite(r.finalCash));
 for(const d of r.samples){
  assert.ok(d.upkeep&&d.upkeep.ok,`unpaid wages on day ${d.day}`);
  assert.ok(d.upkeep.bill>0);
  assert.equal(d.owed,0);
  assert.equal(d.wear,Math.min(50,d.day*5));
  assert.ok(d.cash>=0);
 }
});
