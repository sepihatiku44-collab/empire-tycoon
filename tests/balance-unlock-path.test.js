const test=require('node:test');
const assert=require('node:assert/strict');
const {initial,buyHQ,buyMap,run,hq,maps}=require('../scripts/balance-unlock-path.cjs');
test('starter funds cannot buy HQ or industrial island',()=>{
 const s=initial();assert.equal(buyHQ(s),false);assert.equal(buyMap(s,2),false);assert.equal(s.cash,25000);
});
test('map 2 requires HQ 1 and preceding map',()=>{
 const s=initial(1000000);assert.equal(buyMap(s,2),false);assert.equal(buyHQ(s),true);assert.equal(buyMap(s,2),true);
});
test('map 5 must precede Rocket HQ even when cash is abundant',()=>{
 const s=initial(1e12);for(let i=0;i<3;i++)assert.equal(buyHQ(s),true);
 assert.equal(buyHQ(s),false);
 for(const id of [2,3,4,5])assert.equal(buyMap(s,id),true);
 assert.equal(buyHQ(s),true);assert.equal(s.hq,4);
});
test('purchase costs are debited exactly once and no duplicate maps',()=>{
 const s=initial(1e12);const start=s.cash;
 assert.equal(buyHQ(s),true);assert.equal(buyMap(s,2),true);
 assert.equal(buyMap(s,2),false);
 assert.equal(s.spent,hq[1].cost+maps.find(m=>m.id===2).cost);
 assert.equal(s.cash,start-s.spent);
});
test('no hypothetical income is invented by unlock path',()=>{
 const s=run({grants:[1e12]});
 assert.equal(s.hq,4);
 assert.deepEqual(s.maps.slice(0,5),[1,2,3,4,5]);
 assert.equal(s.cash,25000+1e12-s.spent);
});
