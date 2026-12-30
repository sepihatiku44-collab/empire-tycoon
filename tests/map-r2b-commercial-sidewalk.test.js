const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const source=fs.readFileSync('src/world.ts','utf8');
function position(spec,time){
 const compiled=fs.readFileSync('build/world.js','utf8');
 const begin=compiled.indexOf('const pedestrianPosition');
 const end=compiled.indexOf('let pedestrianVisuals',begin);
 assert.ok(begin>=0&&end>begin,'compiled pedestrian route helper must exist');
 const sandbox=vm.createContext({Math,p:spec,time});
 return JSON.parse(JSON.stringify(vm.runInContext(compiled.slice(begin,end)+';pedestrianPosition(p,time)',sandbox,{timeout:5000})));
}

test('MAP-R2b confines visual sidewalk walkers to an inner edge of commercial blocks',()=>{
 for(const side of[-1,1]){
  const spec={kind:'sidewalk',x:100,z:200,side,phase:.4,speed:.25};
  for(const time of[0,3,12,30,90]){
   const p=position(spec,time);
   assert.ok(Math.abs(p.x-(100+side*16.15))<1e-8);
   assert.ok(p.z>=190.5&&p.z<=209.5);
   // Road centre lies +/-20 units from the block centre.
   assert.ok(Math.abs(p.x-100)<=16.15+1e-8);
  }
 }
});
test('MAP-R2b preserves park circular routes and the shared phone/desktop cap',()=>{
 const park={kind:'park',x:50,z:-30,phase:.2,speed:.3};
 const at=position(park,10);
 assert.ok(Math.abs(Math.hypot(at.x-50,at.z+30)-10)<1e-7);
 const part=source.slice(source.indexOf('const pedestrianCap='),source.indexOf('function loadMap(id)'));
 assert.match(part,/mobile\?8:24/);
 assert.match(part,/parkBudget=Math\.ceil\(cap\/2\)/);
 assert.match(part,/spots\.length<cap/);
 assert.match(part,/\['s','L'\]\.includes\(rows\[r\]\[c\]\[1\]\)/);
 assert.match(part,/kind:'sidewalk'/);
});
test('MAP-R2b uses existing instanced meshes without changing economy or save state',()=>{
 const part=source.slice(source.indexOf('const pedestrianCap='),source.indexOf('function loadMap(id)'));
 assert.match(part,/new THREE\.InstancedMesh\(new THREE\.CylinderGeometry/);
 assert.match(part,/new THREE\.InstancedMesh\(new THREE\.SphereGeometry/);
 assert.doesNotMatch(part,/\bCLOUD\.|\bA\.|localStorage|\bsave\(|\bS\.[\w.[\]]+\s*=/);
 assert.match(source,/pedestrianVisuals=null;\n if\(W\)\{free\(W\.g\)/);
 assert.match(source,/updateParkPedestrians\(t\)/);
});
