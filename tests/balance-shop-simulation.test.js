const test=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const data=JSON.parse(execFileSync(process.execPath,['scripts/balance-shop-simulation.cjs','--json'],{encoding:'utf8'}));
test('shop-only simulation is explicitly limited and source-derived',()=>{
 assert.match(data.scope,/NOT full-game/);
 assert.equal(data.rules.initialCash,25000);
 assert.equal(data.rules.shopPrice,5000);
 assert.equal(data.results.length,3);
});
test('deterministic portfolio scenarios preserve nonnegative cash and positive net worth',()=>{
 for(const s of data.results){
  assert.ok(s.cash>=0);
  assert.ok(s.netWorth>=25000);
  assert.ok(s.actions>0);
  assert.ok(s.level>=1);
  assert.equal(s.milestones[1],0);
 }
});
test('higher available earning time and more plots do not reduce final net worth in this model',()=>{
 const [idle,balanced,active]=data.results;
 assert.ok(balanced.netWorth>=idle.netWorth);
 assert.ok(active.netWorth>=balanced.netWorth);
});
