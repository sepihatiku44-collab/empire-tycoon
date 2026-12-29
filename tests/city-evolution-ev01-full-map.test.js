const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

function evaluate(occupied,unlocked=true){
 const compiled=fs.readFileSync(path.resolve(__dirname,'../build/game.js'),'utf8');
 const start=compiled.search(/const cityEvolutionStatus\s*=/);
 const end=compiled.search(/const V\s*=/);
 assert.ok(start>=0&&end>start,'EV-01 compiled helper must exist');
 const source=compiled.slice(start,end);
 const plots=[{id:'a',map:1,zone:'C',size:1},{id:'b',map:1,zone:'C',size:1},{id:'hq',map:1,zone:'H',size:1}];
 const state={map:1,hq:0,b:{},rv:{}};
 if(occupied>=1)state.b.a={k:'shop1',l:5};
 if(occupied>=2)state.rv.b={k:'shop1',l:1};
 const context=vm.createContext({
  PLOTS:{1:plots},KINDS:{shop1:{n:'Small shop',zone:'C',size:1,hq:0}},THUMB:{shop1:'shop.png'},
  S:state,Math,
  fits:(kind,p)=>kind==='shop1'&&p.zone==='C',
  vacant:p=>!state.b[p.id]&&!state.rv[p.id],
  plotOpen:p=>unlocked
 });
 return JSON.parse(JSON.stringify(vm.runInContext(source+
  ';(()=>({status:cityEvolutionStatus(1),card:cityEvolutionCard(1)}))()',context,{timeout:5000})));
}
test('EV-01 does not show full-map menu while a usable plot remains',()=>{
 const v=evaluate(1);
 assert.equal(v.status.total,2);
 assert.equal(v.status.free,1);
 assert.equal(v.status.full,false);
 assert.equal(v.card,'');
});
test('EV-01 counts rival occupation and never counts HQ as a buildable lot',()=>{
 const v=evaluate(2);
 assert.equal(v.status.total,2);
 assert.equal(v.status.occupied,2);
 assert.equal(v.status.free,0);
 assert.equal(v.status.full,true);
 assert.match(v.card,/City full/);
 assert.match(v.card,/data-a="open\|biz"/);
 assert.match(v.card,/data-a="open\|hq"/);
 assert.match(v.card,/not yet purchasable/);
});
test('EV-01 never reports a locked map as full',()=>{
 const v=evaluate(2,false);
 assert.equal(v.status.total,0);
 assert.equal(v.status.full,false);
 assert.equal(v.card,'');
});
test('EV-01 changes only the client menu; no new evolution purchases or save fields',()=>{
 const src=fs.readFileSync(path.resolve(__dirname,'../src/game.ts'),'utf8');
 assert.match(src,/cityEvolutionCard\(S\.map\)/);
 assert.match(src,/read-only redevelopment guidance/);
 assert.doesNotMatch(src,/A\.evolve\(/);
});
