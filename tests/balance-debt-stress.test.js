const test=require('node:test');
const assert=require('node:assert/strict');
const {simulate}=require('../scripts/balance-debt-stress.cjs');
test('zero cash creates wage debt and applies unpaid penalty until next settlement',()=>{
 const x=simulate({initialCash:0,days:2,repair:false});
 assert.equal(x.timeline[0].owed,x.wage);
 assert.equal(x.timeline[0].missedWages,1);
 assert.equal(x.timeline[1].owed,0);
 assert.equal(x.paidWages,x.wage);
});
test('affordable wages and repairs are charged without negative cash',()=>{
 const x=simulate({initialCash:25000,days:30,repair:true});
 assert.equal(x.missedWages,0);
 assert.equal(x.repairsSkipped,0);
 assert.equal(x.wear,0);
 assert.ok(x.paidWages>0&&x.paidRepairs>0);
 assert.ok(x.timeline.every(t=>t.cash>=0));
});
test('unrepaired buildings accumulate capped wear',()=>{
 const x=simulate({initialCash:0,repair:false,days:30});
 assert.equal(x.wear,50);
 assert.equal(x.paidRepairs,0);
});
test('cash availability changes repair and wage outcomes',()=>{
 const poor=simulate({initialCash:0,days:1,repair:true});
 const funded=simulate({initialCash:25000,days:1,repair:true});
 assert.ok(poor.missedWages>funded.missedWages);
 assert.ok(poor.repairsSkipped>funded.repairsSkipped);
});
test('reject invalid scenarios',()=>{
 assert.throws(()=>simulate({fraction:2}));
 assert.throws(()=>simulate({days:0}));
});
