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

test('90-day starter operation pays wages, caps wear, and completes funded repairs',()=>{
 const result=run(`(()=>{
  const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);
  if(!p)throw Error('Starter shop plot not found');
  CLOCK.ready=true;CLOCK.now=()=>Date.now();
  if(!A.buy(p.id,'shop1'))throw Error('Starter purchase rejected');
  const completedAt=S.b[p.id].done;
  CLOCK.now=()=>completedAt;finishBuilds();
  const baseDay=CAL.day(completedAt);upkeepStep(baseDay);
  globalThis.stepIndustry=()=>{};globalThis.stepSinks=()=>{};
  const days=[];const repairs=[];
  for(let day=1;day<=90;day++){
   CLOCK.now=()=>completedAt+day*864e5;
   tick(60);
   const charge=upkeepStep(baseDay+day);
   const beforeRepair=S.cash;
   if(day%30===0){
    const wearBefore=S.b[p.id].wear;
    const cost=repairCost(p.id);
    const fixed=repairAll();
    repairs.push({day,wearBefore,cost,fixed,cashSpent:beforeRepair-S.cash,wearAfter:S.b[p.id].wear||0});
   }
   days.push({day,paid:!!charge?.ok,wear:S.b[p.id].wear||0,owed:S.up.owed,cash:S.cash});
  }
  return {days,repairs,earned:S.earned,finalCash:S.cash};
 })()`);
 assert.equal(result.days.length,90);
 assert.equal(result.repairs.length,3);
 assert.ok(result.earned>0);
 for(const day of result.days){
  assert.equal(day.paid,true,`unpaid day ${day.day}`);
  assert.equal(day.owed,0);
  assert.ok(day.wear>=0&&day.wear<=50);
  assert.ok(day.cash>=0&&Number.isFinite(day.cash));
 }
 for(const repair of result.repairs){
  assert.equal(repair.wearBefore,50);
  assert.ok(repair.cost>0);
  assert.equal(repair.fixed,1);
  assert.equal(repair.cashSpent,repair.cost);
  assert.equal(repair.wearAfter,0);
 }
});
