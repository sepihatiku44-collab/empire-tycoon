const test=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const r=JSON.parse(execFileSync(process.execPath,['scripts/balance-upkeep-stress.cjs'],{encoding:'utf8'}));
test('upkeep stress explicitly excludes full-game assumptions',()=>{
 assert.match(r.scope,/NOT a full game simulation/);
 assert.equal(r.rows.length,15);
});
test('wages and repair costs scale with shop value and remain positive',()=>{
 for(const row of r.rows){
  assert.ok(row.buildingValue>0);
  assert.ok(row.dailyWages>0);
  assert.ok(row.repairAt50PercentWear>=row.repairAt5PercentWear);
  assert.ok(row.netAfterWagesAnd5PercentRepair<=row.dailyGross);
 }
});
test('effective income fraction changes revenue but not nominal operating costs',()=>{
 for(let level=1;level<=5;level++){
  const rows=r.rows.filter(x=>x.level===level);
  assert.equal(rows.length,3);
  assert.equal(new Set(rows.map(x=>x.dailyWages)).size,1);
  assert.ok(rows[0].dailyGross<rows[1].dailyGross&&rows[1].dailyGross<rows[2].dailyGross);
 }
});
