const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/world_expansion.ts','utf8');
const globe=fs.readFileSync('src/globe.ts','utf8');
const economy=fs.readFileSync('src/economy.ts','utf8');
const trade=fs.readFileSync('src/trade.ts','utf8');
const build=fs.readFileSync('build.sh','utf8');
const page=fs.readFileSync('src/page.html','utf8');
function catalog(){
 const compiled=fs.readFileSync('build/world_expansion.js','utf8');
 const ctx=vm.createContext({Math,Object});
 vm.runInContext(compiled+';this.catalog=FUTURE_WORLD_SITES;this.site=futureWorldSite;this.coords=futureWorldCoordinates;',ctx,{timeout:3000});
 return {sites:JSON.parse(JSON.stringify(ctx.catalog)),site:id=>ctx.site(id),coords:id=>Array.from(ctx.coords(ctx.site(id)))};
}
test('R7A catalogue defines eight reserved survey coordinates; Region 18 is strictly absent',()=>{
 const {sites,site}=catalog();
 assert.deepEqual(sites.map(s=>s.id),[17,19,20,21,22,23,24,25]);
 assert.equal(site(18),undefined);
 assert.equal(site(0),undefined);
 const set=new Set(sites.map(s=>s.lat+','+s.lon));
 assert.equal(set.size,8);
 for(const s of sites){
  assert.ok(s.name&&s.biome&&s.category);
  assert.ok(s.lat>=-90&&s.lat<=90&&s.lon>=-180&&s.lon<=180);
 }
});
test('R7A site vectors are normalized and finite for positioning passive ring markers',()=>{
 const {sites,coords}=catalog();
 for(const s of sites){
  const p=coords(s.id);
  assert.ok(p.every(Number.isFinite),'bad vector '+s.id);
  assert.ok(Math.abs(Math.hypot(...p)-1)<1e-9,'not normalized '+s.id);
 }
});
test('R7A is a separate visual-only registry; no new live map IDs or economics',()=>{
 const maps=economy.slice(economy.indexOf('const MAPS='),economy.indexOf('const DIST='));
 const where=trade.slice(trade.indexOf('const WHERE:'),trade.indexOf('/* how far land',trade.indexOf('const WHERE:')));
 assert.doesNotMatch(maps,/\b(?:17|18|19|20|21|22|23|24|25):\s*\{/);
 assert.doesNotMatch(where,/\b(?:17|18|19|20|21|22|23|24|25):\s*\[/);
 assert.doesNotMatch(source,/S\.maps|S\.cash|S\.b|S\.stock|save\(|buyGoods|sendGoods|WALLET|CLOUD|MAPS\s*\[/);
 assert.match(source,/Region 18/i);
 assert.ok(build.indexOf('build/world_expansion.js')>=0&&build.indexOf('build/world_expansion.js')<build.indexOf('build/globe.js'),'world expansion metadata loads before globe');
});
test('R7A survey controls never change active map, ownable plots or save payload',()=>{
 const start=globe.indexOf('/* R7A survey'),end=globe.indexOf('const NOISE3',start);
 assert.ok(start>=0&&end>start);
 const overview=globe.slice(start,end);
 assert.match(overview,/futureWorldOverview/);
 assert.match(overview,/data-a="future\|/);
 assert.match(overview,/Region 18 remains NO GO/);
 assert.match(globe,/GL\.futureMarkers=new THREE\.Group/);
 assert.match(globe,/marker\.visible=v>\.31/);
 const action=globe.slice(globe.indexOf('  future: id =>'),globe.indexOf('  isle: m =>'));
 assert.match(action,/futureWorldSite\(\+id\)/);
 assert.match(action,/aimAt\(futureGlobeVector\(site\.id\)\)/);
 assert.doesNotMatch(action,/GL\.sel\s*=|ui\.a\s*=|S\.map\s*=|S\.maps\.|save\(|pay\(|spend\(|explore\(/);
 assert.match(globe,/\$\{futureWorldOverview\(\)\}/);
});
test('R7A existing 16-island shader and routes are not extended to planned sites',()=>{
 assert.match(globe,/uniform vec4 isles\[16\]/);
 assert.match(globe,/Object\.keys\(WHERE\)\.map\(m =>/);
 assert.match(globe,/GL\.isle = \{\}; for \(const m of Object\.keys\(WHERE\)\)/);
 assert.match(globe,/const isl = Object\.keys\(WHERE\)\.map\(Number\)/);
 assert.match(globe,/GL\.fog = \{\}; for \(const m of Object\.keys\(WHERE\)/);
});
test('R7A mobile survey has readable buttons, reduced-width fallback and no unlock buttons',()=>{
 assert.match(page,/\.future-world-site\{[^}]*min-height:57px/);
 assert.match(page,/@media\(max-width:350px\)\{\.future-world-grid/);
 const panel=globe.slice(globe.indexOf('const futureWorldOverview='),globe.indexOf('const NOISE3'));
 assert.doesNotMatch(panel,/data-a="(?:unmap|explore|sail|buy)\|/);
});
