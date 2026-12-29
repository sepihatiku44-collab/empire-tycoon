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
test('real starter shop produces no income while building and positive income after completion',()=>{
 const result=run(`(()=>{const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);if(!p)throw Error('No starter plot');const now=Date.now();CLOCK.ready=true;CLOCK.now=()=>now;if(!A.buy(p.id,'shop1'))throw Error('Purchase rejected');const during=incOf(p.id);const deadline=S.b[p.id].done;CLOCK.now=()=>deadline;const completed=finishBuilds();const after=incOf(p.id);return {during,after,completed:completed.length,fresh:!!S.b[p.id].fresh}})()`);
 assert.equal(result.during,0);
 assert.equal(result.completed,1);
 assert.equal(result.fresh,false);
 assert.ok(Number.isFinite(result.after)&&result.after>0);
});
