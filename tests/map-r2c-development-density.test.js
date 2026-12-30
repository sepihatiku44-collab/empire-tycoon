const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const ts=fs.readFileSync('src/world.ts','utf8');
const js=fs.readFileSync('build/world.js','utf8');
function helpers(){
 const start=js.indexOf('const pedestrianCap=');
 const end=js.indexOf('let pedestrianVisuals',start);
 assert.ok(start>=0&&end>start,'compiled pedestrian functions must exist');
 const ctx=vm.createContext({Math});
 vm.runInContext(js.slice(start,end)+';this.cap=pedestrianCap;this.activity=pedestrianActivity;this.position=pedestrianPosition;',ctx,{timeout:5000});
 return ctx;
}
test('MAP-R2c urban activity increases with building levels but is bounded',()=>{
 const {activity,cap}=helpers();
 assert.deepEqual([0,1,3,4,5,7,10,30].map(activity),[0,1,1,2,2,3,3,3]);
 assert.equal(cap(true),8);
 assert.equal(cap(false),24);
});
test('MAP-R2c walkers stop briefly at sidewalk ends and never enter the road',()=>{
 const {position}=helpers();
 const p={kind:'sidewalk',x:100,z:200,side:1,phase:0,speed:1};
 const atEnd=position(p,Math.PI/2),nearEnd=position(p,Math.PI/2-.2);
 assert.equal(atEnd.z,209.5);
 assert.equal(nearEnd.z,209.5);
 assert.equal(atEnd.bob,0);
 for(let i=0;i<120;i++){
  const q=position(p,i*.1);
  assert.equal(q.x,116.15);
  assert.ok(q.z>=190.5&&q.z<=209.5);
 }
});
test('MAP-R2c uses actual owned commercial lot levels and keeps public parks',()=>{
 const section=ts.slice(ts.indexOf('const pedestrianCap='),ts.indexOf('function loadMap(id)'));
 assert.match(section,/PLOTS\[w\.id\]\.filter\(p=>p\.r===r&&p\.c===c&&p\.zone==='C'&&!!S\.b\[p\.id\]\)/);
 assert.match(section,/map\(p=>S\.b\[p\.id\]\.l\)/);
 assert.match(section,/commercial\.sort\(/);
 assert.match(section,/for\(let tier=0;tier<3&&spots\.length<cap;tier\+\+\)/);
 assert.match(section,/rows\[r\]\[c\]\[1\]!=='p'/);
 assert.match(section,/new THREE\.InstancedMesh/);
 assert.doesNotMatch(section,/\bCLOUD\.|\bA\.|\bsave\(|localStorage/);
});
