/* MAP-R7B.2 — On-demand, read-only 3D asset viewer.
   One dedicated canvas/context only while its preview is open.
   Never modifies live world.scene, MAT shaders, cash, maps, Cloud Save or Diamonds.
   No animation loop: render only on user action and resize. */
type EcoViewerSession={
 renderer:any;scene:any;camera:any;model:any;geometries:any[];materials:any[];
 host:HTMLElement;canvas:HTMLCanvasElement;id:string;quality:EcoAssetQuality;
 yaw:number;zoom:number;disposed:boolean;drag:number|null;px:number;
 resize:()=>void;lost:(e:Event)=>void;move:(e:PointerEvent)=>void;
 down:(e:PointerEvent)=>void;up:(e:PointerEvent)=>void;wheel:(e:WheelEvent)=>void;
};
let ecoViewerSession:EcoViewerSession|null=null;
const ecoViewerAllowed=(id:string,region:number,selected:number)=>
 region===17&&selected===17&&!!ecoAssetSpec(id)&&ecotechArchitectureGate().planningOnly&&!ecotechArchitectureGate().liveMap;
const ecoViewerQuality=()=>innerWidth<=760||(typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches)?'mobile':'desktop' as EcoAssetQuality;
const ecoViewerDpr=(quality:EcoAssetQuality,dpr:number)=>Math.max(1,Math.min(quality==='mobile'?1.5:2,Number.isFinite(dpr)?dpr:1));
function ecotechViewerDispose(){
 const v=ecoViewerSession;if(!v||v.disposed)return;
 v.disposed=true;ecoViewerSession=null;
 removeEventListener('resize',v.resize);
 v.canvas.removeEventListener('webglcontextlost',v.lost);
 v.canvas.removeEventListener('pointerdown',v.down);
 v.canvas.removeEventListener('pointermove',v.move);
 v.canvas.removeEventListener('pointerup',v.up);
 v.canvas.removeEventListener('pointercancel',v.up);
 v.canvas.removeEventListener('lostpointercapture',v.up);
 v.canvas.removeEventListener('wheel',v.wheel);
 for(const g of v.geometries)g.dispose();
 for(const m of v.materials)m.dispose();
 v.renderer.dispose();
 // Explicit context release bounds GPU memory after changing preview models.
 v.renderer.forceContextLoss();
 v.canvas.remove();
}
/* Keep the same canvas/context when background HUD refresh rerenders the Map sheet.
   These helpers must be called on either side of replacing #body.innerHTML. */
function ecotechViewerBeforeRender(){
 const v=ecoViewerSession;if(v&&!v.disposed)v.canvas.remove();
}
function ecotechViewerAfterRender(){
 const v=ecoViewerSession;if(!v||v.disposed)return;
 const next=document.getElementById('eco-viewer-stage');
 if(!next||!ui||ui.v!=='map'||GL.futureSel!==17){ecotechViewerDispose();return}
 v.host=next;next.replaceChildren(v.canvas);ecotechViewerRender();
}
function ecotechViewerRender(){
 const v=ecoViewerSession;if(!v||v.disposed||!v.host.isConnected||document.hidden)return;
 const width=Math.max(1,Math.round(v.host.clientWidth)),height=240;
 v.renderer.setSize(width,height,false);
 v.camera.aspect=width/height;v.camera.updateProjectionMatrix();
 const r=ecoAssetSpec(v.id),radius=Math.max(r.span*1.8,r.height*2.05)*v.zoom;
 v.camera.position.set(Math.sin(v.yaw)*radius,r.height*.75+radius*.36,Math.cos(v.yaw)*radius);
 v.camera.lookAt(0,r.height*.42,0);
 v.renderer.render(v.scene,v.camera);
}
function ecotechViewerOpen(id:string){
 if(!ecoViewerAllowed(id,17,GL.futureSel)||!ui||ui.v!=='map'||GL.futureSel!==17)return false;
 const host=document.getElementById('eco-viewer-stage');
 if(!host||!host.isConnected)return false;
 ecotechViewerDispose();
 const quality:EcoAssetQuality=ecoViewerQuality();
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-label','3D model preview of '+ecoAssetSpec(id).title);
 canvas.style.cssText='width:100%;height:240px;display:block;touch-action:pan-y';
 host.replaceChildren(canvas);
 let renderer:any=null,geometries:any[]=[],materials:any[]=[];
 try{
  const g=new Geo();buildEcoTechAsset(g,id,quality);
  const q=g.geoms(),model=new THREE.Group;
  for(const type of Object.keys(q)){
   const material=new THREE.MeshStandardMaterial({
    vertexColors:true,metalness:type==='metal'?.37:0,roughness:type==='glass'?.28:.75,
    side:THREE.DoubleSide,transparent:type==='glass',opacity:type==='glass'?.88:1
   });
   const geometry=q[type];geometries.push(geometry);materials.push(material);
   model.add(new THREE.Mesh(geometry,material));
  }
  const scene=new THREE.Scene;scene.background=new THREE.Color('#11283b');
  scene.add(new THREE.HemisphereLight('#d4f1ff','#48584d',1.9));
  const key=new THREE.DirectionalLight('#fff1ca',2.3);key.position.set(20,45,28);scene.add(key);
  const fill=new THREE.DirectionalLight('#82bada',.8);fill.position.set(-22,20,-18);scene.add(fill);
  scene.add(model);
  renderer=new THREE.WebGLRenderer({canvas,antialias:quality==='desktop',alpha:false,powerPreference:'low-power',preserveDrawingBuffer:false});
  renderer.setPixelRatio(ecoViewerDpr(quality,devicePixelRatio||1));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const camera=new THREE.PerspectiveCamera(34,1,.1,250);
  const v:EcoViewerSession={
   renderer,scene,camera,model,geometries,materials,canvas,host,id,quality,
   yaw:.67,zoom:1,disposed:false,drag:null,px:0,
   resize:()=>ecotechViewerRender(),
   lost:(e:Event)=>{e.preventDefault();ecotechViewerDispose();if(host.isConnected)host.textContent='3D preview unavailable. Reopen to retry.'},
   move:(e:PointerEvent)=>{const curr=ecoViewerSession;if(!curr||curr.drag!==e.pointerId)return;const dx=e.clientX-curr.px;curr.px=e.clientX;curr.yaw+=dx*.012;ecotechViewerRender()},
   down:(e:PointerEvent)=>{if(!ecoViewerSession||!e.isPrimary)return;ecoViewerSession.drag=e.pointerId;ecoViewerSession.px=e.clientX;try{canvas.setPointerCapture(e.pointerId)}catch{}},
   up:(e:PointerEvent)=>{if(ecoViewerSession?.drag===e.pointerId)ecoViewerSession.drag=null},
   wheel:(e:WheelEvent)=>{if(!ecoViewerSession)return;e.preventDefault();ecoViewerSession.zoom=Math.min(1.8,Math.max(.7,ecoViewerSession.zoom+Math.sign(e.deltaY)*.12));ecotechViewerRender()}
  };
  ecoViewerSession=v;
  addEventListener('resize',v.resize);
  canvas.addEventListener('webglcontextlost',v.lost,false);
  canvas.addEventListener('pointerdown',v.down);
  canvas.addEventListener('pointermove',v.move);
  canvas.addEventListener('pointerup',v.up);
  canvas.addEventListener('pointercancel',v.up);
  canvas.addEventListener('lostpointercapture',v.up);
  canvas.addEventListener('wheel',v.wheel,{passive:false});
  ecotechViewerRender();
  return true;
 }catch(e){
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
  if(renderer){renderer.dispose();renderer.forceContextLoss()}
  ecoViewerSession=null;
  host.textContent='3D preview is unavailable on this device.';
  console.warn('EcoTech 3D preview failed',e);
  return false;
 }
}
function ecotechViewerControl(action:string){
 const v=ecoViewerSession;if(!v||v.disposed)return;
 if(action==='left')v.yaw-=.35;
 if(action==='right')v.yaw+=.35;
 if(action==='in')v.zoom=Math.max(.7,v.zoom-.15);
 if(action==='out')v.zoom=Math.min(1.8,v.zoom+.15);
 if(action==='reset'){v.yaw=.67;v.zoom=1}
 ecotechViewerRender();
}
