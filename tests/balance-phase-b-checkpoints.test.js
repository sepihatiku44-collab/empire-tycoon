const test=require('node:test');
const assert=require('node:assert/strict');
const {level,minimumWorth,buildSeconds,milestones,buildSamples}=require('../scripts/balance-phase-b-checkpoints.cjs');
test('starter cash corresponds to Level 1',()=>{assert.equal(level(25000),1);assert.equal(level(0),1)});
test('level is monotonic across broad net worth samples',()=>{
 let previous=1;for(let n=0;n<=240;n++){const worth=25000*2**(n/8);const current=level(worth);assert.ok(current>=previous);previous=current}
});
test('even-level thresholds agree with exact power-of-two net worth',()=>{
 for(let n=1;n<=29;n++){const worth=25000*2**n;assert.equal(level(worth),1+2*n)}
});
test('milestones span Level 1 through 60 without claiming playtime',()=>{
 const rows=milestones();assert.deepEqual(rows.map(x=>x.level),[1,5,10,20,30,40,50,60]);
 assert.equal(rows[0].minimumNetWorth,0);
 assert.ok(rows.at(-1).minimumNetWorth>rows[1].minimumNetWorth);
});
test('construction duration is bounded and grows with cost',()=>{
 let prev=0;for(const row of buildSamples()){assert.ok(row.seconds>=20&&row.seconds<=28800);assert.ok(row.seconds>=prev);prev=row.seconds}
 assert.equal(buildSeconds(5000),30);
 assert.equal(buildSeconds(1e15),28800);
});
