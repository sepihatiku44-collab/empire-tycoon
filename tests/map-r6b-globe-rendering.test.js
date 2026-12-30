const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync('src/globe.ts','utf8');
const economy=fs.readFileSync('src/economy.ts','utf8');
function profile(width,coarse,reducedMotion){
 const compiled=fs.readFileSync('build/globe.js','utf8');
 const a=compiled.indexOf('const globeQualityProfile='),b=compiled.indexOf('const globeReduceMotion=',a);
 assert.ok(a>=0&&b>a,'compiled adaptive renderer profile is required');
 const context=vm.createContext({});
 vm.runInContext(compiled.slice(a,b)+';this.profile=globeQualityProfile;',context,{timeout:3000});
 return JSON.parse(JSON.stringify(context.profile(width,coarse,reducedMotion)));
}
test('R6B iPhone profile reduces meshes and star points without removing the globe',()=>{
 const mobile=profile(390,true,false),desktop=profile(1440,false,false);
 assert.equal(mobile.mobile,true);assert.equal(desktop.mobile,false);
 for(const field of ['lat','lon','islandRows','islandSegments','stars']){
  assert.ok(mobile[field]<desktop[field],field+' must be smaller on mobile');
  assert.ok(mobile[field]>0);
 }
 assert.ok(mobile.cloudOpacity<desktop.cloudOpacity);
});
test('R6B coarse touch input or narrow screen receives low-power profile',()=>{
 assert.equal(profile(1024,true,false).mobile,true);
 assert.equal(profile(600,false,false).mobile,true);
 assert.equal(profile(1024,false,false).mobile,false);
 assert.equal(profile(390,true,true).animateClouds,false);
});
test('R6B reuses one unit sphere and per-mesh scaling; no fresh sphere geometry per layer',()=>{
 assert.match(src,/const sphereGeometry = new THREE\.SphereGeometry\(1, globeQuality\.lon, globeQuality\.lat\)/);
 assert.match(src,/new THREE\.Mesh\(sphereGeometry, new THREE\.ShaderMaterial/);
 assert.match(src,/m\.scale\.setScalar\(r\); sc\.add\(m\)/);
 assert.doesNotMatch(src,/new THREE\.SphereGeometry\(r, 144, 96\)/);
});
test('R6B shoreline highlights are vertex color only with no extra per-vertex allocations',()=>{
 assert.match(src,/shore = new THREE\.Color\('#e8d7aa'\)/);
 assert.match(src,/if\(k>=\.94&&k<1\.03\)c\.lerp\(shore,\.32\)/);
 assert.doesNotMatch(src,/c\.lerp\(new THREE\.Color/);
 assert.match(src,/float coast=1\.-smoothstep\(-\.22,\.12,near\)/);
});
test('R6B cloud animation may stop for reduced motion while preserving weather shader',()=>{
 assert.match(src,/globeQuality\.animateClouds\?1:0/);
 assert.match(src,/globeQuality\.cloudOpacity/);
 assert.match(src,/globeReduceMotion=\(\)=>typeof matchMedia/);
 assert.match(src,/globeQuality\.stars/);
});
test('R6B maintains original gameplay, discovery fog, and Region 18 lock',()=>{
 assert.match(src,/if \(GL\.fog\[m\]\) \{ GL\.fog\[m\]\.visible = !seen_; GL\.isle\[m\]\.visible = seen_ \}/);
 assert.match(src,/if \(!known\(m\)\) return unknownPage\(m\)/);
 assert.match(src,/const baseSail = ACT\.sail/);
 const reg=economy.slice(economy.indexOf('const MAPS='),economy.indexOf('const DIST='));
 assert.doesNotMatch(reg,/\b18:\s*\{/);
 const r6b=src.slice(src.indexOf('/* R6B:'),src.indexOf('const GR ='));
 assert.doesNotMatch(r6b,/S\.cash|S\.maps\.push|CLOUD|WALLET|localStorage/);
});
