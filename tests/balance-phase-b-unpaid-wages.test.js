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
test('unaffordable daily wages become debt and can be settled exactly once',()=>{
 const result=run(`(()=>{const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);if(!p)throw Error('No starter plot');const now=Date.now();CLOCK.ready=true;CLOCK.now=()=>now;if(!A.buy(p.id,'shop1'))throw Error('Purchase rejected');const deadline=S.b[p.id].done;CLOCK.now=()=>deadline;finishBuilds();const day=CAL.day(deadline);upkeepStep(day);const due=wagesDue();S.cash=0;const unpaid=upkeepStep(day+1);const cashAfterUnpaid=S.cash;const repeat=upkeepStep(day+1);S.cash=due;const settled=payWages();const cashAfterPayment=S.cash;const repeatPayment=payWages();return {due,unpaid,repeat,cashAfterUnpaid,settled,cashAfterPayment,repeatPayment,owed:S.up.owed}})()`);
 assert.ok(result.due>0);
 assert.equal(result.unpaid.ok,false);
 assert.equal(result.unpaid.bill,result.due);
 assert.equal(result.cashAfterUnpaid,0);
 assert.equal(result.repeat,null);
 assert.equal(result.settled,true);
 assert.equal(result.cashAfterPayment,0);
 assert.equal(result.repeatPayment,false);
 assert.equal(result.owed,0);
});
