// Independent tests for the pure decision logic inside the real game source.
// No TypeScript runtime dependency: only strip the known parameter annotation.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('src/economy.ts','utf8');
const start = source.indexOf('function rivalRespondToPromotion(playerId:string){');
const end = source.indexOf('\n/* rivals open or grow',start);
assert.ok(start>=0 && end>start,'Rival reaction source should be found');
const snippet = source.slice(start,end).replace('playerId:string','playerId');
function setup({count=8,promo=true,now=1000,level=2,cool=0,block=true}={}){
 const state={t:now,b:{shop:{k:'shop1'}},rv:{rival:{k:'shop2',l:level,r:'Example',reactCool:cool}},rvV:0};
 const PLOT={shop:{map:1,r:1,c:1},rival:{map:1,r:block?1:2,c:1}};
 const ctx={S:state,PLOT,KINDS:{shop1:{cat:'Commercial'},shop2:{cat:'Commercial'}},nBiz:()=>count,blockOf:p=>[p.map,p.r,p.c].join('/')};
 vm.runInNewContext(snippet,ctx);
 return {ctx,state,trigger:()=>ctx.rivalRespondToPromotion('shop')};
}
test('no response for new players',()=>{const x=setup({count:3});assert.equal(x.trigger(),null);assert.equal(x.state.rv.rival.reactCool,0)});
test('no response for rival outside the block',()=>{const x=setup({block:false});assert.equal(x.trigger(),null)});
test('response sets a finite 300-second cooldown',()=>{const x=setup();assert.ok(x.trigger());assert.equal(x.state.rv.rival.reactCool,1300);assert.equal(x.state.rv.rival.reactUntil,1045);assert.equal(x.trigger(),null)});
test('cooldown expires before responding again',()=>{const x=setup();assert.ok(x.trigger());x.state.t=1300;assert.ok(x.trigger());assert.equal(x.state.rv.rival.reactCool,1600)});
test('rival level never exceeds five',()=>{const x=setup({level:5});assert.ok(x.trigger());assert.equal(x.state.rv.rival.l,5)});
test('no automatic upgrade for companies with fewer than eight buildings',()=>{const x=setup({count:4});assert.ok(x.trigger());assert.equal(x.state.rv.rival.l,2)});
test('active price war prevents rival response',()=>{const x=setup();x.state.rv.rival.war=1020;assert.equal(x.trigger(),null)});
