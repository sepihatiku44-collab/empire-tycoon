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
test('actual shop upgrade spends cash, occupies builder, and increases income on completion',()=>{
 const result=run(`(()=>{const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);if(!p)throw Error('No starter plot');CLOCK.ready=true;CLOCK.now=()=>Date.now();if(!A.buy(p.id,'shop1'))throw Error('Purchase rejected');const initialDeadline=S.b[p.id].done;CLOCK.now=()=>initialDeadline;finishBuilds();const baseIncome=incOf(p.id);const before=S.cash;const cost=upCost(p.id);const started=A.up(p.id);const after=S.cash;const during=incOf(p.id);const occupied=freeBuilders();const upgradeDeadline=S.b[p.id].done;CLOCK.now=()=>upgradeDeadline;const completed=finishBuilds();return {baseIncome,before,cost,started,after,during,occupied,completed:completed.length,level:S.b[p.id].l,income:incOf(p.id),free:freeBuilders()}})()`);
 assert.ok(result.baseIncome>0);
 assert.equal(result.started,true);
 assert.ok(result.cost>0);
 assert.ok(Math.abs(result.before-result.after-result.cost)<0.01);
 assert.equal(result.occupied,0);
 assert.equal(result.completed,1);
 assert.equal(result.level,2);
 assert.ok(result.income>result.baseIncome);
 assert.ok(result.free>=1);
});
