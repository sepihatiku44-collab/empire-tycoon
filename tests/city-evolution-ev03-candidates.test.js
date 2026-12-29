const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

function candidates(buildings){
 const source=fs.readFileSync(path.resolve(__dirname,'../build/game.js'),'utf8');
 const start=source.search(/const EVOLUTION_PREVIEW\s*=/);
 const end=source.search(/const V\s*=/);
 assert.ok(start>=0&&end>start,'compiled EV-03 helpers must exist');
 const S={b:buildings};
 const PLOTS={1:[{id:'mine',map:1},{id:'building',map:1},{id:'rival',map:1}],2:[{id:'other',map:2}]};
 const KINDS={mall:{n:'Shopping mall'},off3:{n:'Corporate Tower'},port:{n:'Port facility'}};
 const THUMB={mall:'mall.png',off3:'tower.png',port:'port.png'};
 const ctx=vm.createContext({S,PLOTS,KINDS,THUMB});
 return vm.runInContext(source.slice(start,end)+'\n;cityEvolutionCandidates(1)',ctx,{timeout:5000});
}
test('EV-03 lists only completed Level 5 player-owned building candidates in current map',()=>{
 const text=candidates({
   mine:{k:'mall',l:5},building:{k:'off3',l:5,done:1234},
   rival:{k:'port',l:4},other:{k:'port',l:5}
 });
 assert.match(text,/Mega Shopping Complex/);
 assert.match(text,/data-a="open\|bld\|mine"/);
 assert.doesNotMatch(text,/Corporate Skyscraper/);
 assert.doesNotMatch(text,/Mega Smart Port/);
 assert.doesNotMatch(text,/data-a="open\|bld\|other"/);
});
test('EV-03 explains when no completed candidate exists',()=>{
 const text=candidates({mine:{k:'mall',l:4},building:{k:'off3',l:5,done:345}});
 assert.match(text,/No completed Level 5 evolution candidates/);
 assert.doesNotMatch(text,/data-a="open\|bld/);
});
test('EV-03 candidates remain preview-only links and existing Fleet caps stay untouched',()=>{
 const src=fs.readFileSync(path.resolve(__dirname,'../src/game.ts'),'utf8');
 assert.match(src,/cityEvolutionCandidates\(map\)/);
 assert.match(src,/preview only/);
 assert.doesNotMatch(src,/A\.evolve\(/);
});
