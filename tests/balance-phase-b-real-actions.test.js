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
test('real A.buy rejects an unaffordable starter building without spending cash',()=>{
 const result=run(`(()=>{const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);if(!p)throw Error('No starter commercial plot');const before=S.cash;const ok=A.buy(p.id,'mall');return {ok,cash:S.cash,before,count:Object.keys(S.b).length}})()`);
 assert.equal(result.ok,false);
 assert.equal(result.cash,result.before);
 assert.equal(result.count,0);
});
test('real A.buy purchases an affordable starter shop and schedules construction',()=>{
 const result=run(`(()=>{const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);if(!p)throw Error('No starter commercial plot');const before=S.cash;const ok=A.buy(p.id,'shop1');const b=S.b[p.id];return {ok,before,cash:S.cash,kind:b?.k,fresh:b?.fresh,hasJob:!!b?.done,buildersFree:freeBuilders()}})()`);
 assert.equal(result.ok,true);
 assert.equal(result.before-result.cash,5000);
 assert.equal(result.kind,'shop1');
 assert.equal(result.fresh,1);
 assert.equal(result.hasJob,true);
 assert.equal(result.buildersFree,0);
});
