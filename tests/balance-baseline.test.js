const test = require('node:test');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const report = JSON.parse(execFileSync(process.execPath,['scripts/balance-baseline.cjs','--json'],{encoding:'utf8'}));
test('source-derived balance report has deterministic level milestones',()=>{
 assert.equal(report.startingCash,25000);
 assert.deepEqual(report.upgradeIncomeMultipliers,[1,2,3.5,6,10]);
 assert.deepEqual(report.upgradeCostMultipliers,[1.4,3.2,7,16]);
 assert.deepEqual(report.milestones.slice(0,3).map(m=>m.minimumNetWorth),[25000,141422,800000]);
});
test('all baseline upgrade ROI rows are positive and construction-aware',()=>{
 assert.ok(report.upgradeROI.length>=20);
 for(const row of report.upgradeROI){
  assert.ok(row.cost>0&&row.extraIncomePerSecond>0);
  assert.ok(row.paybackSeconds>=row.buildSeconds);
 }
});
test('report labels assumptions and does not imply measured player time',()=>{
 assert.match(report.scope,/Static baseline/);
 assert.match(report.scope,/No real-time Level ETA/);
});
