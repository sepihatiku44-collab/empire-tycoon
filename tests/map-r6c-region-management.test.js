const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const globe=fs.readFileSync('src/globe.ts','utf8');
const page=fs.readFileSync('src/page.html','utf8');
const economy=fs.readFileSync('src/economy.ts','utf8');
function fixture(){
 const built=fs.readFileSync('build/globe.js','utf8');
 const from=built.indexOf('const regionPlotCounts');
 const to=built.indexOf('(V).map =',from)>=0?built.indexOf('(V).map =',from):built.indexOf('V.map =',from);
 assert.ok(from>=0&&to>from,'compiled region view helpers are required');
 const S={hq:0,cash:1000,maps:[1],b:{
  p1:{k:'shop1',l:1,done:0},
  p2:{k:'shop2',l:2,done:120}
 }};
 const PLOTS={1:[
  {id:'hq',zone:'H',map:1},{id:'water',zone:'W',map:1},
  {id:'p1',zone:'C',map:1},{id:'p2',zone:'C',map:1},
  {id:'p3',zone:'I',map:1},{id:'p4',zone:'F',map:1},
  {id:'p5',zone:'P',map:1},{id:'p6',zone:'O',map:1}
 ],2:[{id:'ind1',zone:'I',map:2},{id:'ind2',zone:'C',map:2}],3:[]};
 const MAPS={1:{n:'Starter City',cost:0,hq:0,free:0},2:{n:'Industrial Island',cost:500000,hq:1,free:0},3:{n:'Secret Bay',cost:1000000,hq:2,free:1}};
 const ctx=vm.createContext({S,PLOTS,MAPS,HQS:[{n:'Small Office'},{n:'Large Office'},{n:'Tower'}],incOf:id=>id==='p1'?30:50,fmt:n=>'$'+n.toLocaleString('en-US'),esc:s=>String(s),V:{},known:m=>m<=2});
 vm.runInContext(built.slice(from,to)+';this.r6c={counts:regionPlotCounts,requirements:regionRequirement,metrics:regionDashboardMetrics,preview:regionPreview};',ctx,{timeout:3000});
 return {fn:ctx.r6c,ctx};
}
test('R6C plot utilization excludes HQ and water, and calculates live income',()=>{
 const {fn}=fixture(),d=fn.metrics(1);
 assert.equal(d.counts.total,6);
 assert.equal(d.counts.commercial,2);
 assert.equal(d.counts.industrial,2);
 assert.equal(d.counts.port,1);
 assert.equal(d.owned,2);
 assert.equal(d.completed,1);
 assert.equal(d.constructing,1);
 assert.equal(d.revenue,80);
 assert.equal(d.percent,33.3);
});
test('R6C Starter City needs no previous region; no undefined MAPS[0] reference',()=>{
 const {fn}=fixture();
 const html=fn.preview(1);
 assert.match(html,/Starter City/);
 assert.match(html,/33.3%/);
 assert.match(html,/\$80\/s/);
 assert.match(html,/Paid \/ owned/);
 assert.doesNotMatch(html,/Previous region:/);
 assert.doesNotMatch(html,/undefined/);
 assert.match(html,/aria-valuenow="33.3"/);
});
test('R6C locked region displays actual HQ, prerequisite and cash requirements',()=>{
 const {fn}=fixture(),html=fn.preview(2);
 assert.match(html,/Region locked/);
 assert.match(html,/Required HQ: Large Office/);
 assert.match(html,/Previous region: Starter City/);
 assert.match(html,/Insufficient cash/);
 assert.match(html,/HQ upgrade required/);
 assert.match(html,/Not open/);
 assert.match(html,/\$500,000/);
});
test('R6C preview is derived only and never mutates cash, ownership, buildings',()=>{
 const {fn,ctx}=fixture();
 const before=JSON.stringify(ctx.S);
 fn.preview(1);fn.preview(2);fn.metrics(1);
 assert.equal(JSON.stringify(ctx.S),before);
 const r=globe.slice(globe.indexOf('/* R6C:'),globe.indexOf('(V as any).map ='));
 assert.doesNotMatch(r,/S\.maps\.push|S\.cash\s*=|S\.b\[[^\]]+\]\s*=|\bsave\(|CLOUD\.push|WALLET/);
});
test('R6C unknown islands still use undiscovered screen, not dashboard',()=>{
 const a=globe.indexOf('(V as any).map = () => {'),b=globe.indexOf('const baseSail = ACT.sail',a);
 const view=globe.slice(a,b);
 assert.ok(view.indexOf('if (!known(m)) return unknownPage(m)')<view.indexOf('regionPreview(m)'));
 assert.match(globe,/regionRequirement\(m,S\.hq,S\.maps\)/);
});
test('R6C mobile region cards and progress are readable and Region 18 remains locked',()=>{
 assert.match(page,/\.region-stat-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(page,/\.region-dashboard\{/);
 assert.match(page,/\.region-access li\{/);
 assert.match(page,/@media\(max-width:350px\)\{\.region-stat-grid/);
 const registry=economy.slice(economy.indexOf('const MAPS='),economy.indexOf('const DIST='));
 assert.doesNotMatch(registry,/\b18:\s*\{/);
});
