const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

function preview(building){
 const game=fs.readFileSync(path.resolve(__dirname,'../build/game.js'),'utf8');
 const start=game.search(/const EVOLUTION_PREVIEW\s*=/),end=game.search(/const V\s*=/);
 assert.ok(start>=0&&end>start,'compiled evolution preview must exist');
 const S={b:building?{lot:building}:{}};
 const ctx=vm.createContext({S});
 return vm.runInContext(game.slice(start,end)+'\n;evolutionPreview("lot")',ctx,{timeout:5000});
}
test('EV-02 presents architectural preview for a completed level-five mall',()=>{
 const result=preview({k:'mall',l:5,v:200000});
 assert.match(result,/Mega Shopping Complex/);
 assert.match(result,/Preview only/);
 assert.doesNotMatch(result,/data-a="(buy|evolve)/);
});
test('EV-02 hides preview for incomplete or lower-level buildings',()=>{
 assert.equal(preview({k:'mall',l:4,v:200000}),'');
 assert.equal(preview({k:'mall',l:5,v:200000,done:123456}),'');
 assert.equal(preview({k:'mall',l:5,v:200000,fresh:1}),'');
 assert.equal(preview(null),'');
});
test('EV-02 previews logistics without changing fleet limits or Cloud Save',()=>{
 const result=preview({k:'port',l:5,v:600000});
 assert.match(result,/Mega Smart Port/);
 const src=fs.readFileSync(path.resolve(__dirname,'../src/game.ts'),'utf8');
 assert.match(src,/evolutionPreview\(id\)/);
 assert.doesNotMatch(src,/A\.evolve\(/);
});
