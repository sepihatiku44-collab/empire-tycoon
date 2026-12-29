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

test('starter shop income can fund first HQ without injected cash',()=>{
 const result=run(`(()=>{
  const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);
  if(!p)throw Error('Starter shop plot not found');
  CLOCK.ready=true;CLOCK.now=()=>Date.now();
  const started=S.cash,initialHq=S.hq;
  if(!A.buy(p.id,'shop1'))throw Error('Starter purchase rejected');
  const deadline=S.b[p.id].done;
  CLOCK.now=()=>deadline;finishBuilds();
  const startDay=CAL.day(deadline);
  upkeepStep(startDay);
  globalThis.stepIndustry=()=>{};globalThis.stepSinks=()=>{};
  let days=0,arrears=0;
  for(let i=1;i<=365&&S.cash<HQS[1].cost;i++){
   CLOCK.now=()=>deadline+i*864e5;
   tick(120);
   const bill=upkeepStep(startDay+i);
   if(bill&&!bill.ok)arrears++;
   days=i;
  }
  const beforeHq=S.cash,required=HQS[1].cost;
  const success=A.hq();
  return {started,initialHq,days,arrears,beforeHq,required,success,afterHq:S.hq,afterCash:S.cash,earned:S.earned};
 })()`);
 assert.equal(result.started,25000);
 assert.equal(result.initialHq,0);
 assert.ok(result.days>0&&result.days<=365);
 assert.equal(result.arrears,0);
 assert.ok(result.beforeHq>=result.required);
 assert.equal(result.success,true);
 assert.equal(result.afterHq,1);
 assert.ok(Math.abs(result.afterCash-(result.beforeHq-result.required))<0.01);
 assert.ok(result.earned>0);
});
