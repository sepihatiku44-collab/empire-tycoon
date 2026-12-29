const test=require('node:test');
const assert=require('node:assert/strict');
const {createEngineSnapshot}=require('./helpers/balance-engine-adapter.cjs');
test('compiled production economy initializes a fresh isolated starter state',()=>{
 const s=createEngineSnapshot();
 assert.equal(s.cash,25000);
 assert.equal(s.level,1);
 assert.equal(s.hq,0);
 assert.deepEqual(s.maps,[1]);
 assert.equal(s.fleetMax,10);
 assert.ok(s.builders>=1);
});
test('each adapter invocation starts from a new unmodified state',()=>{
 const first=createEngineSnapshot();
 const second=createEngineSnapshot();
 assert.deepEqual(first,second);
});
