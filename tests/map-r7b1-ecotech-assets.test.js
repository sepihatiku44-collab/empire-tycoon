const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync('src/ecotech_assets.ts','utf8');
const globe=fs.readFileSync('src/globe.ts','utf8');
const economy=fs.readFileSync('src/economy.ts','utf8');
function runtime(){
 const code=fs.readFileSync('build/ecotech_assets.js','utf8');
 const ctx=vm.createContext({Object,Math,Error});
 vm.runInContext(code+';this.api={specs:ECOTECH_ASSET_SPECS,budget:ecoAssetBudget,build:buildEcoTechAsset,spec:ecoAssetSpec};',ctx,{timeout:3000});
 return ctx.api;
}
function fakeGeo(){
 const calls=[];
 const g={box(...args){calls.push(['box',...args]);return g;},
  cyl(...args){calls.push(['cyl',...args]);return g;},
  at(x,y,z,rot,fn){calls.push(['at',x,y,z,rot]);fn(g);return g;}};
 return {g,calls};
}
test('R7B.1 eight unique prototypes correspond exactly to the R7B concept catalogue',()=>{
 const api=runtime(),blueprint=fs.readFileSync('build/ecotech_blueprint.js','utf8');
 const ctx=vm.createContext({Object,Math});vm.runInContext(blueprint+';this.ids=ECOTECH_BUILDINGS.map(x=>x.id)',ctx);
 assert.deepEqual(Array.from(api.specs,x=>x.id),Array.from(ctx.ids));
 assert.equal(new Set(Array.from(api.specs,x=>x.id)).size,8);
 for(const p of api.specs){assert.ok(p.title&&p.detail&&p.accent);assert.ok(p.span>0&&p.height>0)}
});
test('R7B.1 all procedural models generate finite, nonempty batched Geo primitives on mobile and desktop',()=>{
 const api=runtime();
 for(const p of api.specs)for(const quality of ['mobile','desktop']){
  const {g,calls}=fakeGeo(),result=api.build(g,p.id,quality);
  assert.equal(result.id,p.id);assert.equal(result.quality,quality);
  assert.equal(result.batchedMaterials,4);
  assert.ok(calls.length>2,'empty asset '+p.id);
  assert.ok(calls.length<160,'excessive geometry '+p.id+' '+quality);
  for(const [type,...args] of calls){
   assert.ok(['box','cyl','at'].includes(type));
   assert.ok(args.slice(0,type==='at'?4:6).every(x=>typeof x==='number'&&Number.isFinite(x)),p.id+' has invalid geometry');
  }
 }
});
test('R7B.1 adaptive detail reduces repeated geometry on mobile without changing identifiers',()=>{
 const api=runtime();
 assert.ok(api.budget('desktop').solarRows>api.budget('mobile').solarRows);
 assert.ok(api.budget('desktop').windowBands>api.budget('mobile').windowBands);
 for(const id of ['solar_farm','research_campus']){
  const mobile=fakeGeo(),desktop=fakeGeo();
  api.build(mobile.g,id,'mobile');api.build(desktop.g,id,'desktop');
  assert.ok(mobile.calls.length<desktop.calls.length,id+' should have fewer details on mobile');
 }
});
test('R7B.1 unknown asset fails closed; asset factory does not mutate game state or wallet',()=>{
 const api=runtime(),{g}=fakeGeo();
 assert.throws(()=>api.build(g,'malicious_or_unregistered'),'unknown IDs must fail closed');
 assert.doesNotMatch(src,/\bS\.(?:cash|maps|b|saved|stock)|CLOUD\.|WALLET|\bsave\(|localStorage|data-a="(?:buy|up|unmap)/);
 assert.doesNotMatch(src,/new THREE\.WebGLRenderer|requestAnimationFrame|setInterval/);
});
test('R7B.1 cannot activate region 17 or region 18 and respects R7A survey and original map registry',()=>{
 const maps=economy.slice(economy.indexOf('const MAPS='),economy.indexOf('const DIST='));
 const layouts=economy.slice(economy.indexOf('const LAYOUT='),economy.indexOf('const GROWN:'));
 for(const id of [17,18]){
  assert.doesNotMatch(maps,new RegExp('\\b'+id+':\\s*\\{'));
  assert.doesNotMatch(layouts,new RegExp('\\b'+id+':\\s*\\['));
 }
 assert.match(globe,/selected\?\.id===17\?ecotechConceptPreview\(\):''/);
 assert.match(globe,/not loaded into the playable world/);
 assert.doesNotMatch(globe.slice(globe.indexOf('const ecotechConceptPreview'),globe.indexOf('const futureWorldOverview')),/buildEcoTechAsset\(/);
});
test('R7B.1 geometry prototypes load before UI and do not insert into save guard',()=>{
 const build=fs.readFileSync('build.sh','utf8'),ts=fs.readFileSync('tsconfig.json','utf8');
 assert.ok(build.indexOf('build/ecotech_assets.js')>build.indexOf('build/ecotech_blueprint.js'));
 assert.ok(build.indexOf('build/ecotech_assets.js')<build.indexOf('build/globe.js'));
 assert.ok(ts.indexOf('src/ecotech_assets.ts')>ts.indexOf('src/ecotech_blueprint.ts'));
 assert.ok(ts.indexOf('src/ecotech_assets.ts')<ts.indexOf('src/globe.ts'));
 const guard=build.slice(build.indexOf('cat build/economy.js'),build.indexOf('> supabase/functions/save/rules.js'));
 assert.doesNotMatch(guard,/ecotech_assets|ecotech_blueprint|world_expansion/);
});
