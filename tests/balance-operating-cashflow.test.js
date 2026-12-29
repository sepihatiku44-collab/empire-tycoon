const test=require('node:test');
const assert=require('node:assert/strict');
const {simulate,value}=require('../scripts/balance-operating-cashflow.cjs');
test('building value rises with each upgrade',()=>{
 for(let l=2;l<=5;l++)assert.ok(value(l)>value(l-1));
});
test('daily repairs prevent wear and cost more than never repairing',()=>{
 for(const level of [1,3,5]){
  const repaired=simulate({level,policy:'daily'});
  const neglected=simulate({level,policy:'never'});
  assert.equal(repaired.daily.at(-1).wear,0);
  assert.equal(neglected.daily.at(-1).wear,50);
  assert.ok(repaired.repairs>0);
  assert.equal(neglected.repairs,0);
  assert.ok(repaired.gross>neglected.gross);
  assert.equal(repaired.wages,neglected.wages);
 }
});
test('net cashflow is exactly gross minus wages and repairs',()=>{
 for(const fraction of [.25,.6,1])for(const policy of ['daily','never']){
  const x=simulate({fraction,policy});
  assert.ok(Math.abs(x.net-(x.gross-x.wages-x.repairs))<=1);
  assert.equal(x.daily.length,30);
 }
});
test('earning fraction increases cashflow under the same policy',()=>{
 for(const policy of ['daily','never']){
  const idle=simulate({fraction:.25,policy}),active=simulate({fraction:1,policy});
  assert.ok(active.net>idle.net);
  assert.equal(active.wages,idle.wages);
 }
});
test('reject invalid scenarios',()=>assert.throws(()=>simulate({level:6})));
