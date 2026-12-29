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
test('starter gameplay cycle: buy, construct, earn income, and charge wages',()=>{
 const result=run(`(()=>{const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);if(!p)throw Error('No starter commercial plot');const initialCash=S.cash,initialLevel=level();CLOCK.ready=true;CLOCK.now=()=>Date.now();if(!A.buy(p.id,'shop1'))throw Error('Starter purchase rejected');const afterBuy=S.cash;const deadline=S.b[p.id].done;const incomeDuringBuild=incOf(p.id);CLOCK.now=()=>deadline;finishBuilds();const incomeAfterBuild=incOf(p.id);const beforeTick=S.cash;globalThis.stepIndustry=()=>{};globalThis.stepSinks=()=>{};tick(1);const afterTick=S.cash;const day=CAL.day(deadline);upkeepStep(day);const wages=wagesDue();const charge=upkeepStep(day+1);return {initialCash,initialLevel,afterBuy,incomeDuringBuild,incomeAfterBuild,beforeTick,afterTick,wages,charge,owed:S.up.owed,finalLevel:level()}})()`);
 assert.equal(result.initialCash,25000);
 assert.equal(result.initialLevel,1);
 assert.ok(result.afterBuy<result.initialCash);
 assert.equal(result.incomeDuringBuild,0);
 assert.ok(result.incomeAfterBuild>0);
 assert.ok(result.afterTick>result.beforeTick);
 assert.ok(result.wages>0);
 assert.ok(result.charge);
 assert.equal(result.charge.bill,result.wages);
 assert.equal(result.charge.ok,true);
 assert.equal(result.owed,0);
 assert.ok(result.finalLevel>=1);
});
