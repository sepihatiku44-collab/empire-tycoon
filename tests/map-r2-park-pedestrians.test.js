const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const world=fs.readFileSync('src/world.ts','utf8');
const start=world.indexOf('const pedestrianCap=');
const end=world.indexOf('function loadMap(id)',start);
test('MAP-R2 uses a conservative device-specific pedestrian budget',()=>{
 assert.ok(start>=0&&end>start);
 const compiled=fs.readFileSync('build/world.js','utf8');
 const capStart=compiled.indexOf('const pedestrianCap');
 const capEnd=compiled.indexOf('let pedestrianVisuals',capStart);
 assert.ok(capStart>=0&&capEnd>capStart,'compiled pedestrian cap must exist');
 const ctx=vm.createContext({});
 vm.runInContext(compiled.slice(capStart,capEnd)+';this.cap=pedestrianCap;',ctx,{timeout:5000});
 assert.equal(ctx.cap(true),8);
 assert.equal(ctx.cap(false),24);
 assert.ok(ctx.cap(true)<ctx.cap(false));
});
test('MAP-R2 creates pedestrians only on public park tiles and uses instanced geometry',()=>{
 const section=world.slice(start,end);
 assert.match(section,/rows\[r\]\[c\]\[1\]!=='p'/);
 assert.match(section,/new THREE\.InstancedMesh\(new THREE\.CylinderGeometry/);
 assert.match(section,/new THREE\.InstancedMesh\(new THREE\.SphereGeometry/);
 assert.match(section,/bodies\.castShadow=false;heads\.castShadow=false/);
 assert.match(section,/bodies\.instanceMatrix\.needsUpdate=true/);
 assert.match(section,/heads\.instanceMatrix\.needsUpdate=true/);
 assert.doesNotMatch(section,/\bA\.|\bCLOUD\.|localStorage|\bsave\(|\bS\.[\w.[\]]+\s*=/);
});
test('MAP-R2 rebuilds visual population per loaded map and updates movement without modifying fleet',()=>{
 assert.match(world,/pedestrianVisuals=null;\n if\(W\)\{free\(W\.g\)/);
 assert.match(world,/createParkPedestrians\(w,rows,hw,hd\)/);
 assert.match(world,/function animate\(dt\)\{elapsed\+=dt;const t=elapsed;waterU\.t\.value=t;U\.time\.value=t;\n updateParkPedestrians\(t\)/);
 assert.match(world,/Math\.min\(mobileWebGL\(\)\?2:3,S\.trains\)/);
});
