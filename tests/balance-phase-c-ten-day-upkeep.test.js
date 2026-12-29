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

test('real shop economy survives ten distinct upkeep days while earning income',()=>{
 const result=run(`(()=>{
  const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);
  if(!p)throw Error('No starter commercial plot');
  CLOCK.ready=true;CLOCK.now=()=>Date.now();
  if(!A.buy(p.id,'shop1'))throw Error('Starter purchase rejected');
  const deadline=S.b[p.id].done;
  CLOCK.now=()=>deadline;finishBuilds();
  const initialDay=CAL.day(deadline),startCash=S.cash;
  upkeepStep(initialDay);
  globalThis.stepIndustry=()=>{};globalThis.stepSinks=()=>{};
  const days=[];
  for(let n=1;n<=10;n++){
   CLOCK.now=()=>deadline+n*864e5;
   const before=S.cash;
   tick(60);
   const afterIncome=S.cash;
   const upkeep=upkeepStep(initialDay+n);
   days.push({before,afterIncome,upkeep,after:S.cash,owed:S.up.owed,wear:S.b[p.id].wear});
  }
  return {startCash,endCash:S.cash,earned:S.earned,days};
 })()`);
 assert.equal(result.days.length,10);
 assert.ok(result.earned>0);
 for(let n=0;n<result.days.length;n++){
  const d=result.days[n];
  assert.ok(d.afterIncome>d.before,`day ${n+1} should earn income`);
  assert.ok(d.upkeep && d.upkeep.ok,`day ${n+1} wages should be payable`);
  assert.ok(d.upkeep.bill>0);
  assert.ok(Math.abs(d.after-(d.afterIncome-d.upkeep.bill))<0.01);
  assert.equal(d.owed,0);
  assert.equal(d.wear,Math.min(50,(n+1)*5));
 }
 assert.ok(Number.isFinite(result.endCash));
});
