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
test('real earned shop income advances company level without injecting cash',()=>{
 const r=run(`(()=>{const p=Object.values(PLOT).find(p=>p.map===1&&p.d==='A'&&p.zone==='C'&&p.size===1);if(!p)throw Error('No starter commercial plot');CLOCK.ready=true;CLOCK.now=()=>Date.now();const initialLevel=level();if(!A.buy(p.id,'shop1'))throw Error('Purchase rejected');const deadline=S.b[p.id].done;CLOCK.now=()=>deadline;finishBuilds();const beforeCash=S.cash,beforeWorth=netWorth(),beforeLevel=level(),rate=incOf(p.id);globalThis.stepIndustry=()=>{};globalThis.stepSinks=()=>{};tick(4000);return {initialLevel,beforeLevel,beforeCash,beforeWorth,rate,afterCash:S.cash,afterWorth:netWorth(),afterLevel:level(),earned:S.earned}})()`);
 assert.equal(r.initialLevel,1);
 assert.equal(r.beforeLevel,1);
 assert.ok(r.rate>0);
 assert.ok(r.afterCash>r.beforeCash);
 assert.ok(r.afterWorth>r.beforeWorth);
 assert.ok(r.afterLevel>=2);
 assert.ok(r.earned>0);
});
