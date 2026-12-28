const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const design=fs.readFileSync('src/train_evolution.ts','utf8');
const world=fs.readFileSync('src/world.ts','utf8');
const model=fs.readFileSync('src/models.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
const page=fs.readFileSync('src/page.html','utf8');
const economy=fs.readFileSync('src/economy.ts','utf8');
const guard=fs.readFileSync('supabase/functions/save/index.ts','utf8');
function evolve(level){
 const ctx={lv:k=>k==='term'?level:0,Math};
 vm.createContext(ctx);
 const code=design.replace(/ as const;/g,';');
 vm.runInContext(code+'\nthis.result={level:trainEvolutionLevel(),tier:trainEvolution(),pace:trainScenePace(),all:TRAIN_EVOLUTION.map(d=>({...d}))}',ctx);
 return ctx.result;
}
test('exactly ten escalating visual train tiers',()=>{
 const e=evolve(10),kph=e.all.map(x=>x.kmh);
 assert.equal(e.all.length,10);
 assert.deepEqual(Array.from(kph),[80,110,140,160,220,300,350,430,600,1000]);
 assert.equal(new Set(e.all.map(x=>x.name)).size,10);
 assert.equal(new Set(e.all.map(x=>x.kind)).size,10);
});
test('terminal upgrades auto-unlock tiers; no terminal still defaults to level one',()=>{
 assert.equal(evolve(0).level,1);
 assert.equal(evolve(3).level,3);
 assert.equal(evolve(10).level,10);
 assert.equal(evolve(200).level,10);
 assert.equal(evolve(2).tier.name,'Diesel Electric Express');
});
test('visual pace is capped and never claimed to equal kilometre/hour in world space',()=>{
 const a=evolve(0),b=evolve(10);
 assert.equal(a.pace,13);
 assert.ok(b.pace>a.pace);
 assert.ok(b.pace<=13*2.05+1e-8);
 assert.match(design,/kph are concept\/lore labels/);
});
test('procedural locomotive and wagon evolve through geometry, not texture downloads',()=>{
 assert.match(model,/loco:\(g,l=trainEvolutionLevel\(\)\)=>/);
 assert.match(model,/wagon:\(g,l=trainEvolutionLevel\(\),cargoColor/);
 assert.match(model,/if\(l===1\)\{g\.add\('engine'\);return\}/);
 assert.match(model,/if\(maglev\)/);
 assert.match(model,/if\(modern\)/);
 assert.doesNotMatch(design,/fetch\(|\.glb|\.gltf/);
});
test('world shows selected tier and redraws only when it changes',()=>{
 assert.match(world,/W\.trainVisualLevel=trainEvolutionLevel\(\)/);
 assert.match(world,/if\(W\.trainVisualLevel!==trainEvolutionLevel\(\)&&S\.trains>0\)buildUnits\(\)/);
 assert.match(world,/dt\*trainScenePace\(\)/);
 assert.match(world,/if\(W\.trainVisualLevel<5\)P\.cont/);
});
test('fleet panel displays all ten stages with honest gameplay limits',()=>{
 assert.match(game,/function trainEvolutionCard\(\)/);
 assert.match(game,/TRAIN_EVOLUTION\.map\(\(d,i\)=>/);
 assert.match(game,/Current design:/);
 assert.match(game,/Cargo rate, company income and Cloud Save remain unchanged/);
 assert.match(page,/\.train-evo-steps\{display:grid/);
});
test('no pricing, cargo amount, economy guard or save schema changes',()=>{
 assert.match(economy,/const TRAIN:Haul=\{n:'Cargo train',cost:5e5,load:24,t:45\}/);
 assert.match(economy,/S\.trains\*payOf\(TRAIN,'train'\)\/TRAIN\.t/);
 assert.match(guard,/@e2e7c29dd0da928ede0f5e68c2157c3a0aec2f58/);
 assert.doesNotMatch(design,/S\.cash\s*[+-]=|localStorage|S\.trains\s*=/);
});
