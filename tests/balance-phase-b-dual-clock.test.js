const test=require('node:test');
const assert=require('node:assert/strict');
const {createDualClock}=require('./helpers/balance-dual-clock.cjs');
test('advances wall clock and game seconds together',()=>{
 const driver=createDualClock({startMs:0});
 assert.deepEqual(driver.advance(125,{stepSeconds:60}),{nowMs:125000,gameSeconds:125,day:0});
});
test('fires day events once at each Malaysia-calendar boundary',()=>{
 const days=[];const start=Date.UTC(2026,11,29,15,59,30);
 const driver=createDualClock({startMs:start,onDay:d=>days.push(d)});
 driver.advance(90,{stepSeconds:15});
 assert.equal(days.length,1);
 assert.equal(days[0],Math.floor((start+90000+288e5)/864e5));
});
test('tick callback observes advancing wall time',()=>{
 const ticks=[];const driver=createDualClock({startMs:1000,onTick:(dt,state)=>ticks.push([dt,state.nowMs])});
 driver.advance(5,{stepSeconds:2});
 assert.deepEqual(ticks,[[2,3000],[2,5000],[1,6000]]);
});
test('rejects invalid increments without modifying state',()=>{
 const driver=createDualClock({startMs:0});
 assert.throws(()=>driver.advance(-1));
 assert.throws(()=>driver.advance(1,{stepSeconds:0}));
 assert.deepEqual(driver.snapshot(),{nowMs:0,gameSeconds:0,day:0});
});
