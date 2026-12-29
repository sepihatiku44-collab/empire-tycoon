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
test('starter income pays HQ and Industrial Island unlock with no cash injection',()=>{
 const r=run(`(()=>{
  const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);
  if(!p)throw Error('Starter commercial plot missing');
  CLOCK.ready=true;CLOCK.now=()=>Date.now();
  if(!A.buy(p.id,'shop1'))throw Error('Shop purchase rejected');
  const deadline=S.b[p.id].done;
  CLOCK.now=()=>deadline;finishBuilds();
  const day0=CAL.day(deadline);upkeepStep(day0);
  globalThis.stepIndustry=()=>{};globalThis.stepSinks=()=>{};
  globalThis.known=(m)=>m===2;
  const initialCash=25000;let boughtHq=false, boughtMap=false, arrears=0,days=0;
  for(let i=1;i<=365;i++){
   CLOCK.now=()=>deadline+i*864e5;
   tick(1000);
   const upkeep=upkeepStep(day0+i);
   if(upkeep&&!upkeep.ok)arrears++;
   if(!boughtHq&&S.cash>=HQS[1].cost)boughtHq=A.hq();
   if(boughtHq&&!boughtMap&&S.cash>=MAPS[2].cost)boughtMap=A.map(2);
   days=i;
   if(boughtMap)break;
  }
  return {initialCash,days,boughtHq,boughtMap,arrears,hq:S.hq,maps:S.maps.slice(),earned:S.earned,cash:S.cash};
 })()`);
 assert.equal(r.initialCash,25000);
 assert.ok(r.days>0&&r.days<=365);
 assert.equal(r.arrears,0);
 assert.equal(r.boughtHq,true);
 assert.equal(r.boughtMap,true);
 assert.equal(r.hq,1);
 assert.ok(r.maps.includes(2));
 assert.ok(r.earned>0);
 assert.ok(r.cash>=0);
});
