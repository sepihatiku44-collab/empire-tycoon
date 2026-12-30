const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const source=fs.readFileSync('src/world.ts','utf8');
function wetIntensity(){
 const compiled=fs.readFileSync('build/world.js','utf8');
 const start=compiled.indexOf('const wetRoadSheen');
 const end=compiled.indexOf('let wetRoadMaterial',start);
 assert.ok(start>=0&&end>start,'compiled wet weather helper must exist');
 const context=vm.createContext({Math});
 vm.runInContext(compiled.slice(start,end)+';this.wet=wetRoadSheen;',context,{timeout:5000});
 return context.wet;
}
test('MAP-R4a wet road remains invisible in dry conditions and responds to storms',()=>{
 const sheen=wetIntensity();
 assert.equal(sheen(0,0,false,false),0);
 assert.equal(sheen(0,1,false,false),0);
 assert.ok(sheen(.1,0,false,false)>0);
 assert.ok(sheen(.2,1,false,false)>sheen(.2,0,false,false));
 assert.ok(sheen(1,1,false,false)<=.26);
});
test('MAP-R4a mobile and saver modes reduce highlight intensity',()=>{
 const sheen=wetIntensity();
 const desktop=sheen(.2,.5,false,false),phone=sheen(.2,.5,false,true),saver=sheen(.2,.5,true,true);
 assert.ok(desktop>phone&&phone>saver&&saver>0);
});
test('MAP-R4a uses one batched weather mesh and no extra postprocessing pass',()=>{
 const start=source.indexOf('/* MAP-R4a:');
 const end=source.indexOf('function loadMap(id)',start);
 assert.ok(start>=0&&end>start);
 const body=source.slice(start,end);
 assert.match(body,/for\(let c=0;c<=CN;c\+\+\)for\(let r=0;r<RN;r\+\+\)/);
 assert.match(body,/for\(let r=0;r<=RN;r\+\+\)for\(let c=0;c<CN;c\+\+\)/);
 assert.match(body,/new THREE\.Mesh\(g\.geoms\(\)\.solid,wetRoadMaterial\)/);
 assert.match(body,/mesh\.castShadow=false;mesh\.receiveShadow=false/);
 assert.match(body,/depthWrite:false/);
 assert.doesNotMatch(body,/EffectComposer|RenderPass|WebGLRenderTarget|\bCLOUD\.|\bsave\(|localStorage/);
});
test('MAP-R4a binds to storm transition without changing player data',()=>{
 assert.match(source,/addWetRoadHighlights\(w,rows,hw,hd\)/);
 assert.match(source,/updateWetRoadHighlights\(W,storm,night\)/);
 const body=source.slice(source.indexOf('/* MAP-R4a:'),source.indexOf('function loadMap(id)'));
 assert.doesNotMatch(body,/S\.b\[|S\.cash\s*=|S\.t\s*=|\bA\.|\bCLOUD\./);
});
