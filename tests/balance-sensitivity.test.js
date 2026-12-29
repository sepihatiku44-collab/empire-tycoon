const test=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const report=JSON.parse(execFileSync(process.execPath,['scripts/balance-sensitivity.cjs','--json'],{encoding:'utf8'}));
test('hypothetical activity scenarios are explicit and never called gameplay forecasts',()=>{
 assert.match(report.scope,/hypothetical duty cycle/);
 assert.equal(report.scenarios.length,4);
 assert.ok(report.rows.length>=20);
});
test('less earning time increases ROI duration and a 2x boost decreases it',()=>{
 for(const row of report.rows){
  const s=row.scenarios;
  assert.ok(s['Idle 25% effective earning time']>=s['Balanced 60% effective earning time']);
  assert.ok(s['Balanced 60% effective earning time']>=s['Active 100% effective earning time']);
  assert.ok(s['Boosted 100% earning time, 2x income']<=s['Active 100% effective earning time']);
 }
});
