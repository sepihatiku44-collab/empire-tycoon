const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const world=fs.readFileSync('src/world.ts','utf8');
function skyline(){
 const compiled=fs.readFileSync('build/world.js','utf8');
 const start=compiled.indexOf('const skylineCrownTier');
 const end=compiled.indexOf('const topOf',start);
 assert.ok(start>=0&&end>start,'compiled skyline functions must exist');
 const ctx=vm.createContext({Math,Object,KINDS:{
  off1:{cat:'Office'},off2:{cat:'Office'},mall:{cat:'Commercial'},shop1:{cat:'Commercial'},ware:{cat:'Logistics'}
 }});
 vm.runInContext(compiled.slice(start,end)+
  ';this.skyline={tier:skylineCrownTier,height:skylineRoofHeight,add:addSkylineCrown}',ctx,{timeout:5000});
 return ctx.skyline;
}
test('MAP-R3 identifies two skyline tiers only for finished upgraded office and mall buildings',()=>{
 const {tier}=skyline();
 assert.equal(tier(3,'off1',true),0);
 assert.equal(tier(4,'off1',true),1);
 assert.equal(tier(5,'off2',true),2);
 assert.equal(tier(5,'mall',true),2);
 assert.equal(tier(5,'off1',false),0);
 assert.equal(tier(5,'shop1',true),0);
 assert.equal(tier(5,'ware',true),0);
});
test('MAP-R3 crown ornaments attach at measured building roof level and respect mobile quality',()=>{
 const {height,add}=skyline();
 const make=()=>({b:{solid:[[0,0,0,1,30,0,2,12,2],[],[],[]],glass:[[1,25,1],[],[],[]]},boxes:[],
  box(...a){this.boxes.push(a);return this},sea:false});
 let desktop=make(),mobile=make();
 assert.equal(height(desktop),30);
 add(desktop,5,'off1',15,true,false);
 add(mobile,5,'off1',15,true,true);
 assert.equal(desktop.boxes.length,4);
 assert.equal(mobile.boxes.length,2);
 assert.equal(desktop.boxes[0][1],30);
 assert.equal(mobile.boxes[0][1],30);
 assert.ok(desktop.boxes.every(x=>x[1]>=30));
});
test('MAP-R3 preserves construction states and batches details inside existing building geometry',()=>{
 const src=world.slice(world.indexOf('/* MAP-R3a:'),world.indexOf('const topOf='));
 assert.match(src,/for\(const material of Object\.values\(g\.b\)\)/);
 assert.match(src,/g\.box\(/);
 assert.doesNotMatch(src,/new THREE\.Mesh\(|new THREE\.InstancedMesh\(|\bS\.|\bCLOUD\.|localStorage|\bsave\(/);
 assert.match(world,/addSkylineCrown\(g,b\.l,b\.k,sz,!b\.done&&!b\.fresh,mobileWebGL\(\)\)/);
});
