const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync('src/game.ts','utf8');
const map=fs.readFileSync('src/globe.ts','utf8');
const html=fs.readFileSync('src/page.html','utf8');
function make({owned=true,level5=false,full=false,discovered=true}={}){
 const compiled=fs.readFileSync('build/game.js','utf8');
 const start=compiled.search(/const infrastructureEvolutionPlan\s*=/),end=compiled.search(/const V\s*=/);
 assert.ok(start>=0&&end>start,'compiled infrastructure helpers exist');
 const plots=[{id:'p1',map:1,zone:'C'},{id:'p2',map:1,zone:'C'},{id:'hq',map:1,zone:'H'}];
 const S={hq:0,maps:owned?[1]:[],b:{},rv:{}};
 if(owned)S.b.p1={k:'shop1',l:level5?5:4,done:0,fresh:0};
 if(full)S.rv.p2={k:'rival'};
 const KINDS={shop1:{n:'Small shop',hq:0,zone:'C'}};
 const ctx=vm.createContext({PLOTS:{1:plots},MAPS:{1:{n:'Starter City'}},S,KINDS,
  known:()=>discovered,plotOpen:p=>p.zone==='C',
  fits:(k,p)=>k==='shop1'&&p.zone==='C',
  vacant:p=>!S.b[p.id]&&!S.rv[p.id],
  canPrestige:id=>S.b[id]?.l===5,Math});
 vm.runInContext(compiled.slice(start,end)+';this.plan=infrastructureEvolutionPlan;this.card=infrastructureEvolutionCard;',ctx,{timeout:3000});
 return {ctx,plan:ctx.plan(1),card:ctx.card(1)};
}
test('R6D counts rival occupancy but excludes HQ and never replaces a player building',()=>{
 const {ctx,plan,card}=make({full:true});
 assert.equal(plan.total,2);assert.equal(plan.occupied,2);assert.equal(plan.occupancy,100);
 assert.equal(plan.stage,'Full capacity');
 assert.equal(plan.upgrade.length,1);
 assert.match(card,/View upgrade/);
 assert.match(card,/data-a="open\|bld\|p1"/);
 assert.match(card,/No building is automatically replaced or removed/);
 assert.deepEqual(Object.keys(ctx.S.b),['p1']);
});
test('R6D Level 5 prestige is a safe link to existing building screen, not a purchase',()=>{
 const {plan,card}=make({level5:true,full:true});
 assert.equal(plan.prestige.length,1);assert.equal(plan.upgrade.length,0);
 assert.match(card,/View prestige/);
 assert.match(card,/data-a="open\|bld\|p1"/);
 assert.doesNotMatch(card,/data-a="(evolve|purchase|prestige)\|/);
 assert.match(card,/not a purchasable item/);
});
test('R6D never shows upgrade actions for a locked or undiscovered region',()=>{
 assert.equal(make({owned:false}).card,'');
 assert.equal(make({discovered:false}).card,'');
});
test('R6D supports open land and never charges cash or touches premium wallet',()=>{
 const {ctx,plan,card}=make();
 const before=JSON.stringify(ctx.S);
 assert.equal(plan.occupancy,50);
 assert.equal(plan.free,1);
 assert.match(card,/Early development|Growth/);
 assert.equal(JSON.stringify(ctx.S),before);
 const segment=src.slice(src.indexOf('/* MAP-R6D:'),src.indexOf('const V={'));
 assert.doesNotMatch(segment,/S\.cash\s*=|S\.maps\.push|CLOUD\.push|WALLET|A\.evolve\(|\bsave\(/);
});
test('R6D appears on registered Map view behind existing known-island privacy gate',()=>{
 const entry=map.indexOf('(V as any).map = () => {'),end=map.indexOf('const baseSail',entry);
 const view=map.slice(entry,end);
 assert.match(view,/infrastructureEvolutionCard\(m\)/);
 assert.ok(view.indexOf('if (!known(m)) return unknownPage(m)')<view.indexOf('infrastructureEvolutionCard(m)'));
 const registry=fs.readFileSync('src/economy.ts','utf8');
 const maps=registry.slice(registry.indexOf('const MAPS='),registry.indexOf('const DIST='));
 assert.doesNotMatch(maps,/\b18:\s*\{/);
});
test('R6D panel is responsive with accessible progress and minimum touch target',()=>{
 assert.match(src,/aria-label="Usable region capacity occupied"/);
 assert.match(html,/\.region-upgrade-link\{[^}]*min-height:44px/);
 assert.match(html,/@media\(max-width:350px\)\{\.infra-stats/);
});
