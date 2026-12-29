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
test('real construction stays pending before its deadline and completes at deadline',()=>{
 const result=run(`(()=>{const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);if(!p)throw Error('No starter plot');const base=Date.now();CLOCK.ready=true;CLOCK.now=()=>base;if(!A.buy(p.id,'shop1'))throw Error('Purchase rejected');const b=S.b[p.id],deadline=b.done;CLOCK.now=()=>deadline-1;const early=finishBuilds();const pending=!!b.fresh;CLOCK.now=()=>deadline;const finished=finishBuilds();return {early:early.length,pending,finished:finished.length,level:b.l,fresh:!!b.fresh,hasJob:!!b.done,free:freeBuilders()}})()`);
 assert.equal(result.early,0);
 assert.equal(result.pending,true);
 assert.equal(result.finished,1);
 assert.equal(result.level,1);
 assert.equal(result.fresh,false);
 assert.equal(result.hasJob,false);
 assert.ok(result.free>=1);
});
