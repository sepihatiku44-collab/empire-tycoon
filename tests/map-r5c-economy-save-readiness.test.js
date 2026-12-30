const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {PILOT_ID,PILOT_PREDECESSOR,proposedPrices,pilotGate,reviewScenario,legacyFixture,evaluatePilot}=require('../planning/expansion-readiness.cjs');
const candidates=require('../planning/world-expansion-candidates.json');
const economy=fs.readFileSync('src/economy.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
const cloud=fs.readFileSync('src/cloud.ts','utf8');
const region=candidates.regions.find(x=>x.id===PILOT_ID);

test('MAP-R5c pilot never registers map 18 or alters existing economy map gates',()=>{
 assert.equal(candidates.status,'design-only');
 assert.equal(PILOT_ID,18);
 assert.equal(PILOT_PREDECESSOR,5);
 const mapRegistry=economy.slice(economy.indexOf('const MAPS='),economy.indexOf('const DIST='));
 assert.match(mapRegistry,/1:\{n:'Starter City',cost:0,hq:0/);
 assert.match(mapRegistry,/5:\{n:'Global Business District',cost:3e9,hq:3/);
 assert.match(mapRegistry,/16:\{n:'Frost Island',cost:4e9,hq:4/);
 assert.doesNotMatch(mapRegistry,/\b(?:17|18|19|20):\s*\{/);
 assert.match(economy,/mapReady:m=>S\.hq>=MAPS\[m\]\.hq&&\(!!MAPS\[m\]\.free\|\|S\.maps\.includes\(m-1\)\)/);
});
test('MAP-R5c synthetic pilot gates enforce discovery, predecessor, HQ, affordability together',()=>{
 const price=proposedPrices(region).mid;
 const base=legacyFixture();
 const before=JSON.stringify(base);
 const locked=reviewScenario(region,base,price);
 assert.equal(locked.gate.eligible,false);
 assert.equal(locked.gate.known,false);
 assert.equal(JSON.stringify(base),before,'scenario must not modify synthetic old save');
 const discovered=structuredClone(base);discovered.exp.known.push(PILOT_ID);
 assert.equal(pilotGate(discovered,region,price).eligible,true);
 for(const missing of ['predecessor','hq','cash']){
  const state=structuredClone(discovered);
  if(missing==='predecessor')state.maps=state.maps.filter(x=>x!==5);
  if(missing==='hq')state.hq=2;
  if(missing==='cash')state.cash=0;
  assert.equal(pilotGate(state,region,price).eligible,false,missing);
 }
});
test('MAP-R5c sensitivity matrix covers all pilot price bands and cash scenarios',()=>{
 const report=evaluatePilot();
 assert.equal(report.status,'design-only');
 assert.equal(report.scenarios.length,12);
 assert.ok(report.scenarios.every(r=>!r.hiddenEligible));
 assert.ok(report.scenarios.some(r=>r.discoveredEligible));
 assert.ok(report.scenarios.some(r=>!r.discoveredEligible));
 const [low,high]=region.estimatedCostRange;
 assert.equal(report.prices.low,low);
 assert.equal(report.prices.high,high);
 assert.equal(report.prices.mid,(low+high)/2);
});
test('MAP-R5c synthetic legacy save preserves old map IDs, lot IDs, money and fleet state',()=>{
 const old=legacyFixture(),wire=JSON.stringify(old),copy=JSON.parse(wire);
 const report=reviewScenario(region,copy,proposedPrices(region).high);
 assert.equal(JSON.stringify(copy),wire);
 assert.deepEqual(copy.maps,[1,2,3,4,5,6]);
 assert.deepEqual(copy.b['1:2'],{k:'shop1',l:3,v:12000});
 assert.equal(copy.diamonds,125);
 assert.equal(copy.trains,1);
 assert.equal(copy.veh.van,2);
 assert.equal(copy.ships.feeder,1);
 assert.equal(report.gate.eligible,false);
 assert.match(game,/if\(!MAPS\[d\.map\]\)d\.map=1/);
 assert.match(cloud,/d\.v===1&&d\.started&&Number\.isFinite\(d\.cash\)&&Number\.isFinite\(d\.saved\)/);
});
test('MAP-R5c harness is isolated from live runtime, network and persistence APIs',()=>{
 const src=fs.readFileSync('planning/expansion-readiness.cjs','utf8');
 assert.doesNotMatch(src,/\bfetch\(|localStorage|\bCLOUD\.|\bA\.map\(|\bS\.maps\.push\(/);
 assert.doesNotMatch(src,/require\(['"]\.\.\/src\//);
 assert.match(src,/No real account or Cloud Save data is read or written/);
});
