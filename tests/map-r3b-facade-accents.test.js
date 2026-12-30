const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const source=fs.readFileSync('src/world.ts','utf8');
function facade(){
 const compiled=fs.readFileSync('build/world.js','utf8');
 const begin=compiled.indexOf('const advancedFacadeSpec');
 const end=compiled.indexOf('const topOf',begin);
 assert.ok(begin>=0&&end>begin,'compiled MAP-R3b facade helpers must exist');
 const ctx=vm.createContext({Math});
 vm.runInContext(compiled.slice(begin,end)+';this.facade={spec:advancedFacadeSpec,add:addAdvancedFacade};',ctx,{timeout:5000});
 return ctx.facade;
}
function geometry(){return {sea:false,boxes:[],box(...args){this.boxes.push(args);return this}}}
test('MAP-R3b accents only completed level-five office/mall buildings',()=>{
 const {spec,add}=facade();
 for(const kind of ['off1','off2','off3','mall'])assert.ok(spec(kind));
 for(const kind of ['shop1','garage','port','ware'])assert.equal(spec(kind),null);
 for(const [level,finished] of [[4,true],[5,false],[2,true]]){
  const g=geometry();add(g,'mall',level,finished,false);assert.equal(g.boxes.length,0);
 }
 const eligible=geometry();add(eligible,'mall',5,true,false);
 assert.ok(eligible.boxes.length>0);
});
test('MAP-R3b keeps every accent inside the existing lot and mobile has fewer faces',()=>{
 const {spec,add}=facade();
 for(const kind of ['off1','off2','off3','mall']){
  const desktop=geometry(),mobile=geometry(),cfg=spec(kind);
  add(desktop,kind,5,true,false);add(mobile,kind,5,true,true);
  assert.ok(desktop.boxes.length>=mobile.boxes.length);
  assert.equal(mobile.boxes.length,4);
  assert.equal(desktop.boxes.length,kind==='off3'?4:6);
  for(const b of desktop.boxes){
   assert.ok(Math.abs(b[0])+b[3]/2<15.5,'face x within level-two plot');
   assert.ok(Math.abs(b[2])+b[5]/2<15.5,'face z within level-two plot');
   assert.ok(b[1]>=0&&b[4]>0);
  }
  assert.ok(cfg.height>0);
 }
});
test('MAP-R3b uses batched procedural geometry and touches no economy or save schema',()=>{
 const begin=source.indexOf('/* MAP-R3b:');
 const end=source.indexOf('const topOf=',begin);
 assert.ok(begin>=0&&end>begin);
 const section=source.slice(begin,end);
 assert.match(section,/g\.box\(/);
 assert.doesNotMatch(section,/new THREE\.Mesh\(|new THREE\.InstancedMesh\(|\bS\.|\bCLOUD\.|localStorage|save\(/);
 assert.match(source,/addAdvancedFacade\(g,b\.k,b\.l,!b\.done&&!b\.fresh,mobileWebGL\(\)\)/);
});
