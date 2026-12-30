const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

function renderHelpers(){
 const compiled=fs.readFileSync(path.resolve(__dirname,'../build/world.js'),'utf8');
 const start=compiled.search(/const renderPixelBudget\s*=/);
 const end=compiled.indexOf('let webglContextLost',start);
 assert.ok(start>=0&&end>start,'compiled render quality helpers not found');
 const ctx=vm.createContext({Math});
 vm.runInContext(compiled.slice(start,end)+
 '\n;this.helpers={budget:renderPixelBudget,exposure:renderExposureTarget}',ctx,{timeout:5000});
 return ctx.helpers;
}
test('rendering budget caps 4K GPU raster workload while keeping desktop larger than phone',()=>{
 const {budget}=renderHelpers();
 const width=3840,height=2160;
 const desktop=budget(width,height,false),mobile=budget(width,height,true);
 assert.ok(desktop>0&&desktop<1);
 assert.ok(mobile>0&&mobile<desktop);
 assert.ok(width*height*desktop*desktop<=5200001);
 assert.ok(width*height*mobile*mobile<=1600001);
});
test('filmic target exposure is bounded and increases gently toward night',()=>{
 const {exposure}=renderHelpers();
 assert.equal(exposure(0,0),.94);
 assert.ok(exposure(1,0)>exposure(0,0));
 assert.ok(exposure(1,1)<exposure(1,0));
 for(const a of [0,.5,1])for(const b of [0,.5,1]){
  const n=exposure(a,b);assert.ok(n>=.82&&n<=1.12);
 }
});
test('pipeline explicitly declares output sRGB and retains iOS context recovery',()=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../src/world.ts'),'utf8');
 assert.match(source,/R\.outputColorSpace=THREE\.SRGBColorSpace/);
 assert.match(source,/R\.toneMapping=THREE\.ACESFilmicToneMapping/);
 assert.match(source,/renderPixelBudget\(innerWidth,innerHeight,mobile\)/);
 assert.match(source,/R\.toneMappingExposure\+=\(renderExposureTarget\(night,storm\)-R\.toneMappingExposure\)/);
 assert.match(source,/webglcontextrestored/);
 assert.doesNotMatch(source.slice(source.indexOf('const renderPixelBudget='),source.indexOf('let webglContextLost')),/localStorage|S\.cash|S\.veh/);
});
