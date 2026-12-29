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
test('real HQ and Industrial Island unlocks respect progression gates and costs',()=>{
 const r=run(`(()=>{globalThis.known=(m)=>m===2;const initialCash=S.cash;const mapBlocked=A.map(2);const hqBlocked=A.hq();const firstHqCost=HQS[1].cost;S.cash=firstHqCost;const hqBought=A.hq();const cashAfterHq=S.cash;const mapWithoutCash=A.map(2);const mapCost=MAPS[2].cost;S.cash=mapCost;const mapBought=A.map(2);const cashAfterMap=S.cash;const duplicate=A.map(2);return {initialCash,mapBlocked,hqBlocked,firstHqCost,hqBought,hq:S.hq,cashAfterHq,mapWithoutCash,mapCost,mapBought,cashAfterMap,duplicate,unlocked:S.maps.includes(2)}})()`);
 assert.equal(r.initialCash,25000);
 assert.equal(r.mapBlocked,false);
 assert.equal(r.hqBlocked,false);
 assert.ok(r.firstHqCost>r.initialCash);
 assert.equal(r.hqBought,true);
 assert.equal(r.hq,1);
 assert.equal(r.cashAfterHq,0);
 assert.equal(r.mapWithoutCash,false);
 assert.ok(r.mapCost>0);
 assert.equal(r.mapBought,true);
 assert.equal(r.cashAfterMap,0);
 assert.equal(r.duplicate,false);
 assert.equal(r.unlocked,true);
});
