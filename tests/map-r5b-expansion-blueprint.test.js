const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const candidates=JSON.parse(fs.readFileSync('planning/world-expansion-candidates.json','utf8'));
const economy=fs.readFileSync('src/economy.ts','utf8');
const globe=fs.readFileSync('src/globe.ts','utf8');
const docs=fs.readFileSync('docs/MAP_R5B_EXPANSION_BLUEPRINT.md','utf8');

function keysBetween(code,beg,end){
 const start=code.indexOf(beg),stop=code.indexOf(end,start+beg.length);
 assert.ok(start>=0&&stop>start,`Cannot find production registry ${beg}`);
 return [...code.slice(start,stop).matchAll(/(?:^|,)\s*(\d+):\s*[{\[]/gm)].map(m=>Number(m[1]));
}

test('MAP-R5b retains all 16 production regions and their layouts',()=>{
 const ids=Array.from({length:16},(_,i)=>i+1);
 assert.deepEqual(keysBetween(economy,'const MAPS=','const DIST='),ids);
 assert.deepEqual(keysBetween(economy,'const LAYOUT=','/* how each map'),ids);
 assert.equal(candidates.liveRegionCount,16);
 assert.match(globe,/regionPreview\(m\)/);
});

test('MAP-R5b candidates are design-only and have noncolliding IDs',()=>{
 assert.equal(candidates.schemaVersion,1);
 assert.equal(candidates.status,'design-only');
 const ids=candidates.regions.map(r=>r.id);
 assert.deepEqual(ids,[17,18,19,20]);
 assert.equal(new Set(candidates.regions.map(r=>r.name)).size,4);
 const required=['Highland Tech Valley','Tropical Paradise Island','Solar Desert Megapark','Aerospace City'];
 assert.deepEqual(candidates.regions.map(r=>r.name),required);
 for(const r of candidates.regions){
  assert.equal(r.phase,'candidate');
  assert.ok(r.proposedHQGate>=0&&r.proposedHQGate<=4);
  assert.ok(r.estimatedCostRange[0]>0);
  assert.ok(r.estimatedCostRange[1]>r.estimatedCostRange[0]);
  assert.ok(r.dependency.length>40);
  assert.ok(r.mapPreview.length>20);
  assert.ok(r.landmarks.length>=2);
  assert.ok(!economy.includes(r.name),`Design region ${r.name} must not be registered in gameplay`);
 }
});

test('MAP-R5b documents persistence, economy, discovery and mobile release gates',()=>{
 for(const label of ['Cloud Save','PLOT','GROWN','WHERE','LAND','expedition','iPhone Safari','10 trucks','10 trains','10 ships']){
  assert.ok(docs.includes(label),`Missing safeguard: ${label}`);
 }
 assert.match(docs,/not a new island release/);
});
