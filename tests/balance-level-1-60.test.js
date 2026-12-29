// Phase A: production-derived level threshold audit. No gameplay mutation.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync('src/economy.ts','utf8');
const levelFormula=/const level=\(\)=>Math\.max\(1,1\+Math\.floor\(Math\.log2\(Math\.max\(1,netWorth\(\)\/25e3\)\)\*2\)\)/;
const level=worth=>Math.max(1,1+Math.floor(Math.log2(Math.max(1,worth/25000))*2));
const threshold=lv=>25000*2**((lv-1)/2);
test('production level formula remains the audited net-worth formula',()=>{
 assert.match(src,levelFormula);
});
test('all levels 1 through 60 have ordered, reachable net-worth thresholds',()=>{
 assert.equal(level(0),1);
 for(let lv=2;lv<=60;lv++){
  const t=threshold(lv);
  assert.ok(Number.isFinite(t)&&t>threshold(lv-1));
  assert.equal(level(t*(1+1e-10)),lv,'at level '+lv);
  assert.ok(level(t*(1-1e-10))<lv,'below level '+lv);
 }
});
test('late-game net-worth targets are not silently reduced',()=>{
 assert.ok(Math.abs(threshold(50)-593164160152)<2);
 assert.ok(Math.abs(threshold(60)-18981253124851)<2);
});
test('economy baseline and simulator remain explicitly scoped',()=>{
 const report=fs.readFileSync('docs/BALANCE_PHASE_4_SIMULATION.md','utf8');
 assert.match(report,/not.*full game engine/i);
 assert.match(report,/do \*\*not\*\* change the Level formula/i);
});
