const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/ecotech_blueprint.ts','utf8');
const economy=fs.readFileSync('src/economy.ts','utf8');
const trade=fs.readFileSync('src/trade.ts','utf8');
const globe=fs.readFileSync('src/globe.ts','utf8');
const page=fs.readFileSync('src/page.html','utf8');
function blueprint(){
 const code=fs.readFileSync('build/ecotech_blueprint.js','utf8');
 const ctx=vm.createContext({Object,Math});
 vm.runInContext(code+';this.result={rows:ECOTECH_PLAN,buildings:ECOTECH_BUILDINGS,info:ECOTECH_ZONE_INFO,counts:ecotechCounts(),gate:ecotechArchitectureGate()};',ctx,{timeout:3000});
 return JSON.parse(JSON.stringify(ctx.result));
}
test('R7B concept is 8x8, consistent zoning and retains environmental reserves',()=>{
 const b=blueprint();
 assert.equal(b.rows.length,8);
 for(const row of b.rows){assert.equal(row.length,8);assert.match(row,/^[CIENPW]+$/)}
 assert.equal(b.counts.total,64);
 assert.equal(Object.values(b.counts.zones).reduce((a,c)=>a+c,0),64);
 assert.ok(b.counts.zones.N>0&&b.counts.zones.W>0);
 assert.equal(b.counts.buildable,64-b.counts.zones.W-b.counts.zones.N);
});
test('R7B proposed buildings unique, descriptive and grouped by allowed zone',()=>{
 const b=blueprint();
 assert.equal(b.buildings.length,8);
 assert.equal(new Set(b.buildings.map(x=>x.id)).size,8);
 for(const project of b.buildings){
  assert.ok(project.name&&project.purpose&&project.dependency);
  assert.equal(b.info[project.zone].buildable,true);
 }
 assert.equal(b.gate.planningOnly,true);
 assert.equal(b.gate.liveMap,false);
 assert.equal(b.gate.pricingApproved,false);
 assert.equal(b.gate.saveSchemaApproved,false);
 assert.equal(b.gate.premiumWalletChange,false);
 assert.equal(b.gate.registeredRegionId,17);
 assert.equal(b.gate.excludedRegionId,18);
});
test('R7B does not register 17/18 as economic maps, plot layouts, ports, goods or positions',()=>{
 const reg=economy.slice(economy.indexOf('const MAPS='),economy.indexOf('const DIST='));
 const layout=economy.slice(economy.indexOf('const LAYOUT='),economy.indexOf('const GROWN:'));
 const where=trade.slice(trade.indexOf('const WHERE:'),trade.indexOf('/* how far land'));
 for(const n of [17,18]){
  assert.doesNotMatch(reg,new RegExp('\\b'+n+':\\s*\\{'));
  assert.doesNotMatch(layout,new RegExp('\\b'+n+':\\s*\\['));
  assert.doesNotMatch(where,new RegExp('\\b'+n+':\\s*\\['));
 }
 assert.doesNotMatch(source,/S\.cash|S\.maps|S\.saved|S\.b\[|CLOUD\.|WALLET|sendGoods|buyGoods|\bsave\(/);
});
test('R7B survey preview is gated on selected Region 17 only; no gameplay actions',()=>{
 assert.match(globe,/selected\?\.id===17\?ecotechConceptPreview\(\):''/);
 assert.match(globe,/aria-label="8 by 8 EcoTech Island proposed zoning plan"/);
 assert.match(globe,/No land is unlocked/);
 const from=globe.indexOf('/* R7B concept preview');
 const to=globe.indexOf('const futureWorldOverview',from);
 const part=globe.slice(from,to);
 assert.ok(from>=0&&to>from);
 assert.doesNotMatch(part,/data-a="(?:buy|unmap|sail|explore|up|prestige)\|/);
 assert.doesNotMatch(part,/S\.(?:cash|maps|map|saved|stock)\s*=|\bsave\(/);
});
test('R7B compiles standalone metadata before globe and has mobile layout',()=>{
 const ts=fs.readFileSync('tsconfig.json','utf8');
 const build=fs.readFileSync('build.sh','utf8');
 assert.ok(ts.indexOf('src/ecotech_blueprint.ts')<ts.indexOf('src/globe.ts'));
 assert.ok(build.indexOf('build/ecotech_blueprint.js')<build.indexOf('build/globe.js'));
 assert.match(page,/\.eco-map-grid\{[^}]*grid-template-columns:repeat\(8,minmax\(0,1fr\)\)/);
 assert.match(page,/@media\(max-width:350px\)\{\.eco-project-grid/);
});
