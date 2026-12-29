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
test('real daily upkeep charges standing shop wages once per day and increments wear',()=>{
 const result=run(`(()=>{const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);if(!p)throw Error('No starter plot');const now=Date.now();CLOCK.ready=true;CLOCK.now=()=>now;if(!A.buy(p.id,'shop1'))throw Error('Purchase rejected');const deadline=S.b[p.id].done;CLOCK.now=()=>deadline;finishBuilds();const day=CAL.day(CLOCK.now());const first=upkeepStep(day);const cashBefore=S.cash;const due=wagesDue();const second=upkeepStep(day+1);const after=S.cash;const sameDay=upkeepStep(day+1);return {first,second,sameDay,due,spent:cashBefore-after,wear:S.b[p.id].wear,owed:S.up.owed}})()`);
 assert.equal(result.first,null);
 assert.equal(result.second.ok,true);
 assert.equal(result.second.bill,result.due);
 assert.equal(result.spent,result.due);
 assert.equal(result.sameDay,null);
 assert.equal(result.wear,5);
 assert.equal(result.owed,0);
});
