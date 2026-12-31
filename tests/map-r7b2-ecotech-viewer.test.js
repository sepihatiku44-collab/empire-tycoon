const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const code=fs.readFileSync('src/ecotech_viewer.ts','utf8');
const map=fs.readFileSync('src/globe.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
const css=fs.readFileSync('src/page.html','utf8');
const economy=fs.readFileSync('src/economy.ts','utf8');
function runtime(){
 const built=fs.readFileSync('build/ecotech_viewer.js','utf8');
 const log={render:0,create:0,dispose:0,loss:0,geo:0,mats:0};
 const listeners=new Map();
 const makeNode=(name)=>({
  name,isConnected:true,clientWidth:330,children:[],style:{},parent:null,
  addEventListener(type,cb){listeners.set(name+':'+type,cb)},
  removeEventListener(type){listeners.delete(name+':'+type)},
  setAttribute(){},setPointerCapture(){},
  append(node){node.parent=this;this.children.push(node)},
  replaceChildren(...nodes){this.children=[];for(const n of nodes){n.parent=this;this.children.push(n)}},
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null}},
  set textContent(text){this.content=text;this.children=[]}
 });
 let host=makeNode('host');
 const geometry=()=>({dispose(){log.geo++}});
 const material=()=>({dispose(){log.mats++}});
 class Node{constructor(...a){this.args=a;this.children=[];this.position={set(){}};}add(...x){this.children.push(...x)}}
 class Renderer{constructor(){log.create++}setPixelRatio(p){this.dpr=p}setSize(){}render(){log.render++}dispose(){log.dispose++}forceContextLoss(){log.loss++}}
 class Camera{constructor(){this.position={set(){}}}updateProjectionMatrix(){}lookAt(){}}
 const THREE={Group:Node,Scene:Node,Color:Node,HemisphereLight:Node,DirectionalLight:Node,Mesh:Node,WebGLRenderer:Renderer,PerspectiveCamera:Camera,DoubleSide:2,SRGBColorSpace:'srgb',MeshStandardMaterial:class{constructor(){return material()}}};
 const ctx=vm.createContext({
  Object,Math,Number,Error,console:{warn(){}},THREE,GL:{futureSel:17},ui:{v:'map'},devicePixelRatio:3,innerWidth:390,
  document:{hidden:false,getElementById:id=>id==='eco-viewer-stage'?host:null,createElement:name=>makeNode('canvas')},
  matchMedia:()=>({matches:true}),
  ecoAssetSpec:id=>id==='solar_farm'?{title:'Solar Farm',span:25,height:8}:null,
  ecotechArchitectureGate:()=>({planningOnly:true,liveMap:false}),
  Geo:class{geoms(){return {solid:geometry(),glass:geometry()}}},
  buildEcoTechAsset(){},
  addEventListener(type,cb){listeners.set('window:'+type,cb)},
  removeEventListener(type){listeners.delete('window:'+type)}
 });
 vm.runInContext(built+`;this.api={allowed:ecoViewerAllowed,quality:ecoViewerQuality,dpr:ecoViewerDpr,open:ecotechViewerOpen,close:ecotechViewerDispose,control:ecotechViewerControl,before:ecotechViewerBeforeRender,after:ecotechViewerAfterRender,render:ecotechViewerRender,current:()=>ecoViewerSession};`,ctx,{timeout:3000});
 return {ctx,api:ctx.api,log,listeners,changeHost(){host=makeNode('host');return host}};
}
test('R7B.2 preview opens only for planned Region 17 and approved prototype IDs',()=>{
 const {api,ctx,log}=runtime();
 assert.equal(api.allowed('solar_farm',17,17),true);
 assert.equal(api.allowed('solar_farm',18,18),false);
 assert.equal(api.allowed('unknown',17,17),false);
 ctx.GL.futureSel=18;assert.equal(api.open('solar_farm'),false);assert.equal(log.create,0);
 ctx.GL.futureSel=17;ctx.ui.v='trade';assert.equal(api.open('solar_farm'),false);assert.equal(log.create,0);
});
test('R7B.2 viewer creates one GPU context on demand, caps mobile resolution and renders on controls',()=>{
 const {api,log}=runtime();
 assert.equal(api.open('solar_farm'),true);
 assert.equal(log.create,1);
 assert.equal(log.render,1);
 assert.equal(api.current().renderer.dpr,1.5);
 api.control('left');api.control('in');api.control('right');
 assert.equal(log.render,4);
 assert.equal(log.create,1);
 assert.equal(api.current().zoom,.85);
 api.close();
 assert.equal(log.dispose,1);
 assert.equal(log.loss,1);
 assert.equal(log.geo,2);
 assert.equal(log.mats,2);
});
test('R7B.2 background Map redraw transfers canvas without creating another GPU context',()=>{
 const {api,log,changeHost}=runtime();
 assert.equal(api.open('solar_farm'),true);
 const canvas=api.current().canvas;
 api.before();const next=changeHost();api.after();
 assert.equal(log.create,1);assert.equal(api.current().canvas,canvas);
 assert.equal(api.current().host,next);
 assert.equal(next.children[0],canvas);
 assert.equal(log.dispose,0);
 api.close();assert.equal(log.dispose,1);
});
test('R7B.2 closing region or navigating away fully releases GPU and window resize listeners',()=>{
 const {api,ctx,log,listeners}=runtime();
 api.open('solar_farm');
 assert.ok(listeners.has('window:resize'));
 ctx.GL.futureSel=19;api.before();api.after();
 assert.equal(api.current(),null);
 assert.equal(log.dispose,1);
 assert.equal(listeners.has('window:resize'),false);
});
test('R7B.2 respects mobile GPU limits without animation loops or state writes',()=>{
 const {api}=runtime();
 assert.equal(api.dpr('mobile',3),1.5);
 assert.equal(api.dpr('desktop',3),2);
 assert.equal(api.dpr('mobile',.5),1);
 assert.equal(api.quality(),'mobile');
 assert.doesNotMatch(code,/requestAnimationFrame\(|setInterval\(|S\.cash\s*=|S\.maps\.push|CLOUD\.|WALLET|\bsave\(/);
 assert.match(code,/renderer\.forceContextLoss\(\)/);
 assert.match(code,/renderer\.dispose\(\)/);
 assert.match(code,/canvas\.addEventListener\('webglcontextlost'/);
});
test('R7B.2 only surfaces a read-only 3D UI in R7B planning panel',()=>{
 assert.match(map,/data-a="ecoview\|\$\{b.id\}"/);
 assert.match(map,/data-a="ecorotate\|left"/);
 assert.match(map,/data-a="ecorotate\|in"/);
 assert.match(map,/data-a="ecoclose"/);
 assert.match(map,/ecotechViewerOpen\(String\(id\)\)/);
 assert.match(game,/ecotechViewerBeforeRender\(\);b\.innerHTML=r\.h;ecotechViewerAfterRender\(\)/);
 assert.match(game,/function close\(\)\{ecotechViewerDispose\(\)/);
 assert.match(css,/\.eco-viewer-stage\{[^}]*min-height:240px/);
 assert.match(css,/\.eco-viewer-controls button,\.eco-view-model\{[^}]*min-height:44px/);
 const reg=economy.slice(economy.indexOf('const MAPS='),economy.indexOf('const DIST='));
 assert.doesNotMatch(reg,/\b(?:17|18):\s*\{/);
});
test('R7B.2 compilation ordering keeps viewer out of server save guard',()=>{
 const ts=fs.readFileSync('tsconfig.json','utf8'),build=fs.readFileSync('build.sh','utf8');
 assert.ok(ts.indexOf('src/ecotech_assets.ts')<ts.indexOf('src/ecotech_viewer.ts'));
 assert.ok(ts.indexOf('src/ecotech_viewer.ts')<ts.indexOf('src/globe.ts'));
 assert.ok(build.indexOf('build/ecotech_assets.js')<build.indexOf('build/ecotech_viewer.js'));
 assert.ok(build.indexOf('build/ecotech_viewer.js')<build.indexOf('build/globe.js'));
 const saveRule=build.slice(build.indexOf('cat build/economy.js'),build.indexOf('> supabase/functions/save/rules.js'));
 assert.doesNotMatch(saveRule,/ecotech_viewer/);
});
