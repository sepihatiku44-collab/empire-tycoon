const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

function preview(k,l=5){
 const source=fs.readFileSync(path.resolve(__dirname,'../build/game.js'),'utf8');
 const start=source.search(/const EVOLUTION_PREVIEW\s*=/);
 const end=source.search(/const V\s*=/);
 assert.ok(start>=0&&end>start,'compiled evolution design preview missing');
 return vm.runInNewContext(source.slice(start,end)+'\n;evolutionPreview("lot")',{S:{b:{lot:{k,l}}}},{timeout:5000});
}
test('EV-04 shows clear architecture and hypothetical systems for finished retail and office buildings',()=>{
 const mall=preview('mall'),tower=preview('off3');
 assert.match(mall,/glass retail blocks/);
 assert.match(mall,/Future systems/);
 assert.match(tower,/skybridge/);
 assert.match(mall,/Preview only/);
});
test('EV-04 logistics designs explicitly preserve fleet counts',()=>{
 assert.match(preview('port'),/not more ships/);
 assert.match(preview('term'),/not more trains/);
 assert.match(preview('garage'),/not more vehicles/);
});
test('EV-04 never offers an evolution purchase or preview on lower-level buildings',()=>{
 assert.equal(preview('mall',4),'');
 assert.doesNotMatch(preview('ware'),/data-a="evolve/);
 const source=fs.readFileSync(path.resolve(__dirname,'../src/game.ts'),'utf8');
 assert.doesNotMatch(source,/A\.evolve\(/);
});
