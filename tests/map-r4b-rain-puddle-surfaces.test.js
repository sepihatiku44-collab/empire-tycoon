const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const src=fs.readFileSync('src/world.ts','utf8');
function helpers(){
 const js=fs.readFileSync('build/world.js','utf8');
 const start=js.indexOf('const wetPuddleCap');
 const end=js.indexOf('let wetRoadMaterial',start);
 assert.ok(start>=0&&end>start,'compiled puddle helpers must exist');
 const ctx=vm.createContext({Math});
 vm.runInContext(js.slice(start,end)+';this.api={cap:wetPuddleCap,add:addRoadPuddles}',ctx,{timeout:5000});
 return ctx.api;
}
function mockGeo(){
 return {cyls:[],boxes:[],cyl(...a){this.cyls.push(a);return this},box(...a){this.boxes.push(a);return this}};
}
test('MAP-R4b limits puddles to a fixed low-poly budget on mobile and desktop',()=>{
 const {cap,add}=helpers();
 assert.equal(cap(true),8);
 assert.equal(cap(false),24);
 const grid=Array.from({length:14},()=>Array.from({length:14},()=> 'As'));
 const phone=mockGeo(),desktop=mockGeo();
 const nMobile=add(phone,grid,280,280,true),nDesktop=add(desktop,grid,280,280,false);
 assert.ok(nMobile>0&&nMobile<=8);
 assert.ok(nDesktop>nMobile&&nDesktop<=24);
 assert.equal(phone.cyls.length,nMobile*2);
 assert.equal(desktop.cyls.length,nDesktop*2);
 assert.equal(phone.boxes.length,0,'no optional desktop glints on phones');
 assert.equal(desktop.boxes.length,nDesktop);
});
test('MAP-R4b puddles stay inside existing road corridors and away from intersections',()=>{
 const {add}=helpers();
 const grid=Array.from({length:8},()=>Array.from({length:8},()=> 'CL'));
 const g=mockGeo(),count=add(g,grid,160,160,false);
 assert.ok(count>0);
 for(const v of g.cyls){
  const [x,y,z,r,R,h]=v;
  const distX=Math.abs(((x+160+20)%40)-20);
  const distZ=Math.abs(((z+160+20)%40)-20);
  assert.ok((distX<=2.2&&distZ>=14.5)||(distZ<=2.2&&distX>=14.5));
  assert.ok(y>=.052&&y+h<=.066);
  assert.ok(r>0&&r<=1.3);
  assert.ok(R>0&&R<=1.3);
 }
});
test('MAP-R4b reuses the existing weather mesh and preserves save/economy isolation',()=>{
 const start=src.indexOf('/* MAP-R4b:');
 const end=src.indexOf('let wetRoadMaterial',start);
 assert.ok(start>=0&&end>start);
 const section=src.slice(start,end);
 assert.match(section,/addRoadPuddles\(g:Geo/);
 assert.match(section,/g\.cyl\(/);
 assert.doesNotMatch(section,/new THREE\.Mesh|new THREE\.WebGLRenderTarget|localStorage|\bS\.|\bCLOUD\.|\bsave\(/);
 assert.match(src,/addRoadPuddles\(g,rows,hw,hd,mobileWebGL\(\)\)/);
 assert.match(src,/updateWetRoadHighlights\(W,storm,night\)/);
});
