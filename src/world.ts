/* ---------- WORLD: scene, islands, traffic, trains, ships, camera ---------- */
let R:import("three").WebGLRenderer,scene:import("three").Scene,cam:import("three").PerspectiveCamera,sun:import("three").DirectionalLight,hemi:import("three").HemisphereLight,water:Mesh3,waterU:any,W:World=null,elapsed=0,night=0,storm=0,rain;
const rnd=(()=>{let s=7;const f=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};f.seed=v=>s=v*7919+13;return f})();
const THEME={
 1:{g:'#6d9842',s:'#dcc48c',w:'#bdb7aa',tr:['#57a63f','#2f7d4f']},2:{g:'#858d50',s:'#c7ac78',w:'#a9a49a',tr:['#7f9c48','#5d7a3a']},
 3:{g:'#649558',s:'#d5c291',w:'#c4c0b7',tr:['#479a58','#2f7256']},4:{g:'#769c50',s:'#d0b882',w:'#b0aea8',tr:['#57a04f','#3d7a46']},5:{g:'#5c9b78',s:'#e0d2b2',w:'#cbc9c2',tr:['#3fa078','#d9789c']},
 6:{g:'#4f8a3c',s:'#cdb784',w:'#b3ac9c',tr:['#3f8f36','#256b3c']},7:{g:'#8b8a66',s:'#b9a68a',w:'#a8a59e',tr:['#6d8a4a','#4f6b3c']},8:{g:'#c9ad6a',s:'#ead29a',w:'#c2b89e',tr:['#8a9a44','#6f7f34']},
 9:{g:'#9a7f5e',s:'#c39a72',w:'#b0a394',tr:['#7a8a48','#5d6f38']},10:{g:'#cfc9b4',s:'#e8e2cf',w:'#c9c5b8',tr:['#8f9a68','#737f4e']},11:{g:'#6f8f5a',s:'#cdbd95',w:'#aeb0ac',tr:['#5f9048','#477a42']},
 12:{g:'#6b7058',s:'#8c8676',w:'#97958f',tr:['#5b7a42','#42603a']},13:{g:'#a5684a',s:'#cf9870',w:'#b8a596',tr:['#7a8a42','#5b7036']},14:{g:'#7c8a52',s:'#d2b878',w:'#b5aa94',tr:['#6d8f42','#4c7238']},15:{g:'#7e8f78',s:'#c4bfa4',w:'#aeb0a6',tr:['#6a8a66','#4d7054']},16:{g:'#e6ecf0',s:'#cfd9de',w:'#c2cacf',tr:['#8fa79c','#6d8a80']}};
for(const k in THEME){const t=THEME[k];surfOf(k==='16'?SF.sand:SF.grass,t.g);surfOf(SF.sand,t.s);surfOf(SF.paving,t.w)}
/* leaves: the Python meshes are one green, so each island nudges it with a per-tree tint */
const LEAF={1:'#ffffff',2:'#e6dcae',3:'#dff2e4',4:'#f0f0d8',5:'#d6f5ea',6:'#c8e6b0',7:'#dcd8c0',8:'#e8dc9a',9:'#dccfa0',10:'#e4dfc0',11:'#e2ead8',12:'#c9ccb0',13:'#e0c8a0',14:'#dcdcae',15:'#cfdcc8',16:'#dfeaf0'};
const HAZE=new THREE.Color('#b9d6e8'),DUSK=new THREE.Color('#eea57d'),NIGHTC=new THREE.Color('#14233f');
const sky=new THREE.Color;

const mobileWebGL=()=>typeof navigator!=='undefined'&&((navigator.maxTouchPoints||0)>0||/iPhone|iPad|iPod|Android/i.test(navigator.userAgent||''))&&Math.min(innerWidth,innerHeight)<=1024;
/* Rendering v1: bounded GPU workload and gentle filmic exposure across day/night.
   Keep quality choices separate from gameplay and Cloud Save state. */
const renderPixelBudget=(width:number,height:number,mobile:boolean)=>
 Math.sqrt((mobile?1600000:5200000)/Math.max(1,width*height));
const renderExposureTarget=(nightLevel:number,stormLevel:number)=>
 Math.max(.82,Math.min(1.12,.94+.13*nightLevel-.045*stormLevel));
let webglContextLost=false;
function initWorld(canvas){
 R=new THREE.WebGLRenderer({canvas,antialias:!mobileWebGL(),powerPreference:mobileWebGL()?'default':'high-performance'});R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.94;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
 scene=new THREE.Scene;scene.fog=new THREE.Fog(sky,330,900);scene.environment=makeEnv(R);envLevels(1);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();webglContextLost=true;console.warn('WebGL graphics context lost; waiting for recovery')});
 canvas.addEventListener('webglcontextrestored',()=>setTimeout(()=>{
  try{if(scene.environment)scene.environment.dispose();scene.environment=makeEnv(R);applyQuality();R.shadowMap.needsUpdate=true;webglContextLost=false}
  catch(err){console.warn('WebGL recovery failed',err);webglContextLost=true}
 },0));cam=new THREE.PerspectiveCamera(32,1,4,1500);
 hemi=new THREE.HemisphereLight('#d4e8ff','#a08c68',1.6);scene.add(hemi);
 sun=new THREE.DirectionalLight('#ffe6bd',2.9);sun.position.set(-120,190,95);scene.add(sun,sun.target);sun.castShadow=true;
 sun.shadow.bias=-.0004;sun.shadow.normalBias=.18;
 waterU={t:{value:0},swell:{value:1},sky:{value:sky},deep:{value:new THREE.Color('#0d4f6e')},shal:{value:new THREE.Color('#2a9a9c')},halfs:{value:new THREE.Vector2(140,100)},night:{value:0},uWave:U.wave,sunCol:{value:sun.color},sunDir:{value:sun.position.clone().normalize()}};
 const g=new THREE.PlaneGeometry(1800,1800,90,90);g.rotateX(-Math.PI/2);
 water=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:waterU,vertexShader:`uniform float t,swell;varying vec3 p;varying float h;void main(){vec4 w=modelMatrix*vec4(position,1.);h=sin(w.x*.09+t*.9)*.3+sin(w.z*.13-t*1.1+w.x*.05)*.25;h*=swell;w.y+=h;p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform float t,night;uniform vec3 sky,deep,shal,sunCol,sunDir;uniform vec2 halfs;uniform sampler2D uWave;varying vec3 p;varying float h;
 void main(){vec2 q=abs(p.xz)-halfs;float d=length(max(q,0.))+min(max(q.x,q.y),0.);float s=1.-smoothstep(0.,52.,d);
 vec4 a=texture2D(uWave,p.xz*.014+vec2(t*.008,t*.005)),b=texture2D(uWave,p.zx*.034-vec2(t*.013,t*.017));
 vec2 slope=(a.rg-.5)*.9+(b.rg-.5)*.65;vec3 n=normalize(vec3(-slope.x,1.,-slope.y)),v=normalize(cameraPosition-p),r=reflect(-v,n);
 vec3 c=mix(deep,shal,s*s*.95);
 float fres=.03+.97*pow(1.-max(dot(n,v),0.),4.);
 vec3 skyRefl=mix(vec3(.62,.74,.86),vec3(.14,.3,.62),clamp(r.y,0.,1.));
 skyRefl+=smoothstep(.55,.85,mix(a.a,b.a,.35))*.3;
 c=mix(c,skyRefl,clamp(fres*1.7+.08,0.,.75));
 float spec=max(dot(r,sunDir),0.);c+=sunCol*(pow(spec,260.)*3.5+pow(spec,30.)*.12)*(1.-night*.8);
 float foam=sin(d*.75-t*1.4+b.a*6.)*.5+.5;c=mix(c,vec3(.85,.9,.92),smoothstep(.55,.95,foam)*(1.-smoothstep(1.,13.,d))*smoothstep(.3,.62,a.a+b.a*.5)*.8);
 c=mix(c,vec3(.85,.9,.92),(1.-smoothstep(0.,2.2,d))*.45);
 c*=mix(1.,.16,night);float k=smoothstep(330.,900.,distance(cameraPosition,p));gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 gl_FragColor.rgb=mix(gl_FragColor.rgb,sky,k);
 #include <colorspace_fragment>
 }`}));water.position.y=-1.5;scene.add(water);
 {const p=[];for(let i=0;i<520;i++){const x=(Math.random()-.5)*240,y=Math.random()*90,z=(Math.random()-.5)*240;for(const o of[0,90])p.push(x,y+o,z,x+.5,y+o+3.2,z)}const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#dcebf2',transparent:true,opacity:0,fog:false,depthWrite:false}));rain.frustumCulled=false;rain.visible=false;scene.add(rain)}
 applyQuality()}
function applyQuality(){const mobile=mobileWebGL(),hi=HI()&&!mobile;U.rooms.value=S.set.saver||mobile||autoQ()&&QL>1?0:1;textureDetail(hi);
 // iOS Safari/WebKit can terminate the entire tab on GPU memory pressure.
 // Limit canvas pixel count and shadow atlas instead of relying on manual saver mode.
 R.setPixelRatio(Math.min(devicePixelRatio||1,mobile?(S.set.saver?1:1.25):S.set.saver?1:hi?2:1.5,autoQ()?QCAP[QL]:9,renderPixelBudget(innerWidth,innerHeight,mobile)));
 const n=mobile?1024:autoQ()&&QL>1?1024:hi?4096:2048,sh=sun.shadow;if(sh.mapSize.x!==n){sh.mapSize.set(n,n);if(sh.map){sh.map.dispose();sh.map=null}}R.shadowMap.needsUpdate=true;resize()}
function resize(){const w=innerWidth,h=innerHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}

/* text signs */
const signs=new Map;
function signTex(key,lines,bg,fg){if(signs.has(key))return signs.get(key);const c=document.createElement('canvas');c.width=512;c.height=lines.length>1?256:148;const x=c.getContext('2d');
 x.fillStyle='rgba(0,0,0,.22)';x.beginPath();x.roundRect(10,16,492,c.height-22,34);x.fill();x.fillStyle=bg;x.beginPath();x.roundRect(8,6,496,c.height-24,34);x.fill();x.strokeStyle='#fff';x.lineWidth=9;x.stroke();
 x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';lines.forEach((l,i)=>{let s=i?58:78;do x.font=`800 ${s}px Lexend,system-ui,sans-serif`;while(x.measureText(l).width>450&&--s>20);x.fillText(l,256,lines.length>1?(i?168:82):68)});
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.userData={r:c.width/c.height};signs.set(key,t);return t}
function sprite(key,lines,bg,fg,h){const t=signTex(key,lines,bg,fg);let m=t.userData.mat;if(!m)m=t.userData.mat=new THREE.SpriteMaterial({map:t,fog:false,depthTest:true,toneMapped:false});const s=new THREE.Sprite(m);s.scale.set(h*t.userData.r,h,1);return s}
let arrowMat;
function arrow(){if(!arrowMat){const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.fillStyle='#12a05c';x.strokeStyle='#fff';x.lineWidth=7;x.beginPath();x.arc(48,48,40,0,7);x.fill();x.stroke();x.fillStyle='#fff';x.beginPath();x.moveTo(48,22);x.lineTo(70,48);x.lineTo(56,48);x.lineTo(56,72);x.lineTo(40,72);x.lineTo(40,48);x.lineTo(26,48);x.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;arrowMat=new THREE.SpriteMaterial({map:t,fog:false,depthTest:false,toneMapped:false})}return new THREE.Sprite(arrowMat)}

/* railway: a closed rounded rectangle around the city */
function railAt(w,s){const{A,B}=w,r=12,q=Math.PI*r/2,ax=2*(A-r),bz=2*(B-r),L=2*ax+2*bz+4*q;s=((s%L)+L)%L;
 const seg=[[ax,-A+r,-B,0],[q,A-r,-B+r,-90],[bz,A,-B+r,90],[q,A-r,B-r,0],[ax,A-r,B,180],[q,-A+r,B-r,90],[bz,-A,B-r,270],[q,-A+r,-B+r,180]];
 for(let i=0;i<8;i++){const[l,x,z,a]=seg[i];if(s<=l){const d=a*Math.PI/180;if(i%2){const t=d+s/r;return{x:x+Math.cos(t)*r,z:z+Math.sin(t)*r,dx:-Math.sin(t),dz:Math.cos(t)}}return{x:x+Math.cos(d)*s,z:z+Math.sin(d)*s,dx:Math.cos(d),dz:Math.sin(d)}}s-=l}return railAt(w,0)}
const railLen=w=>4*(w.A+w.B-24)+2*Math.PI*12;

function lampSet(w,list,turn){const place=(q,mat,name)=>{const m=new THREE.InstancedMesh(q,mat,list.length);list.forEach((p,i)=>{_m.compose(_v.set(p[0],.2,p[1]),_q.setFromEuler(_e.set(0,turn(i),0)),_one);m.setMatrixAt(i,_m)});m.name=name;m.frustumCulled=false;w.g.add(m);return m};
 const g=new Geo;g.add('lamp');const parts=g.geoms();for(const k in parts)place(parts[k],MAT[k],'lamp-'+k).castShadow=k!=='light';
 const q=new THREE.PlaneGeometry(10,10);q.rotateX(-Math.PI/2);q.translate(0,.06,0);const m=place(q,poolMat(),'pool');m.visible=false;w.pool=m}
const _one=new THREE.Vector3(1,1,1);
let pools:any;function poolMat(){if(pools)return pools;const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,32);gr.addColorStop(0,'#fff');gr.addColorStop(.45,'#777');gr.addColorStop(1,'#000');x.fillStyle=gr;x.fillRect(0,0,64,64);return pools=new THREE.MeshBasicMaterial({alphaMap:new THREE.CanvasTexture(cv),color:'#ff9a2e',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false})}

/* aim the shadow camera at just this island */
function fitShadow(w){const d=sun.position.clone().normalize(),right=new THREE.Vector3(0,1,0).cross(d).normalize(),up=d.clone().cross(right),p=new THREE.Vector3;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const z0=w.id===5?PADZ-46:-w.hd-32;
 for(const x of[-w.hw-32,w.hw+32])for(const y of[0,46])for(const z of[z0,w.hd+52]){p.set(x,y,z);const a=p.dot(right),b=p.dot(up);x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b)}
 const c=sun.shadow.camera;c.left=x0;c.right=x1;c.bottom=y0;c.top=y1;c.near=1;c.far=620;c.updateProjectionMatrix()}

/* soft shadow blobs that ground moving things */
let blobMat;const blobGeo=new THREE.PlaneGeometry(1,1);blobGeo.rotateX(-Math.PI/2);(blobGeo as any).keep=1;
function blob(w,l){if(!blobMat){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,64,64);x.shadowColor='#fff';x.shadowBlur=11;x.shadowOffsetX=100;x.fillStyle='#fff';x.beginPath();x.roundRect(-100+13,13,38,38,10);x.fill();blobMat=new THREE.MeshBasicMaterial({color:'#000',alphaMap:new THREE.CanvasTexture(c),transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})}
 const m=new THREE.Mesh(blobGeo,blobMat);m.scale.set(w*1.45,1,l*1.22);m.position.y=.02;m.renderOrder=-1;return m}
const SIZE={van:[2,4.7],box:[2.35,6.6],semi:[2.45,10],cont:[2.45,10]};

/* MAP-R2: purely visual park visitors. Batched instances, no traffic AI or economy state.
   Keep paths inside existing public parks; density is limited separately on phones. */
const pedestrianCap=(mobile:boolean)=>mobile?8:24;
// Level-based visual population only: 1–3 walkers per developed commercial block.
const pedestrianActivity=(totalLevels:number)=>totalLevels<=0?0:Math.min(3,1+Math.floor((totalLevels-1)/3));
/* MAP-R2b: commercial pedestrians share the existing overall NPC budget.
   Walk beside their own commercial block; never route through a road/intersection. */
const pedestrianPosition=(p:any,time:number)=>{
 const a=time*p.speed+p.phase;
 return p.kind==='sidewalk'
  ?{x:p.x+p.side*16.15,z:p.z+Math.max(-1,Math.min(1,Math.sin(a)*1.28))*9.5,
    bob:Math.abs(Math.sin(a))>=.78?0:Math.sin(a*12)*.025}
  :{x:p.x+Math.cos(a)*10,z:p.z+Math.sin(a)*10,bob:Math.sin(a*12)*.045};
};
let pedestrianVisuals:any=null;
function createParkPedestrians(w,rows,hw,hd){
 pedestrianVisuals=null;
 const mobile=mobileWebGL(),cap=pedestrianCap(mobile),parkBudget=Math.ceil(cap/2),spots:any[]=[];
 // Retain park activity without allowing a park-heavy map to starve commercial blocks.
 for(let r=0;r<rows.length&&spots.length<parkBudget;r++)for(let c=0;c<rows[r].length&&spots.length<parkBudget;c++){
  if(rows[r][c][1]!=='p')continue;
  const x=(c+.5)*40-hw,z=(r+.5)*40-hd;
  for(let k=0;k<(mobile?1:2)&&spots.length<parkBudget;k++)spots.push({kind:'park',x,z,phase:(r*13+c*7+k*3)*1.7,speed:.3+(k%2)*.08});
 }
 // In LAYOUT, 's' and 'L' designate commercial blocks. Only occupied
 // player commercial plots generate visual foot traffic, using existing levels.
 // The inner sidewalk edge (+/-16.15) is outside the building plots but inside roads.
 const commercial:any[]=[];
 for(let r=0;r<rows.length&&spots.length<cap;r++)for(let c=0;c<rows[r].length&&spots.length<cap;c++){
  if(!['s','L'].includes(rows[r][c][1]))continue;
  const levels=PLOTS[w.id].filter(p=>p.r===r&&p.c===c&&p.zone==='C'&&!!S.b[p.id]).map(p=>S.b[p.id].l);
  const total=levels.reduce((a,b)=>a+b,0),activity=pedestrianActivity(total);
  if(activity)commercial.push({r,c,total,activity,x:(c+.5)*40-hw,z:(r+.5)*40-hd});
 }
 commercial.sort((a,b)=>b.total-a.total||a.r-b.r||a.c-b.c);
 // Spread visitors across developed blocks first, then fill extra activity tiers.
 for(let tier=0;tier<3&&spots.length<cap;tier++)for(const p of commercial){
  if(spots.length>=cap)break;
  if(tier>=p.activity)continue;
  spots.push({kind:'sidewalk',x:p.x,z:p.z,side:(p.r+p.c+tier)%2?1:-1,
   phase:(p.r*11+p.c*5+tier*3)*1.3,speed:.24+(tier%2)*.07});
 }
 if(!spots.length)return;
 const bodies=new THREE.InstancedMesh(new THREE.CylinderGeometry(.24,.3,1.05,6),new THREE.MeshLambertMaterial({color:'#ffffff'}),spots.length);
 const heads=new THREE.InstancedMesh(new THREE.SphereGeometry(.26,6,4),new THREE.MeshLambertMaterial({color:'#ffffff'}),spots.length);
 const colors=['#376b91','#d18a51','#6a8a55','#a46d88','#606c83'],skin=['#dbb38b','#ad785a','#e1bc99','#916648'];
 for(let i=0;i<spots.length;i++){bodies.setColorAt(i,new THREE.Color(colors[i%colors.length]));heads.setColorAt(i,new THREE.Color(skin[i%skin.length]));}
 bodies.frustumCulled=false;heads.frustumCulled=false;bodies.castShadow=false;heads.castShadow=false;
 bodies.name='park-visitors-body';heads.name='park-visitors-head';w.g.add(bodies,heads);
 pedestrianVisuals={bodies,heads,spots};
 updateParkPedestrians(0);
}
function updateParkPedestrians(time:number){
 if(!pedestrianVisuals)return;
 const {bodies,heads,spots}=pedestrianVisuals;
 for(let i=0;i<spots.length;i++){
  const pos=pedestrianPosition(spots[i],time);
  bodies.setMatrixAt(i,_m.makeTranslation(pos.x,1.02+pos.bob,pos.z));
  heads.setMatrixAt(i,_m.makeTranslation(pos.x,1.92+pos.bob,pos.z));
 }
 bodies.instanceMatrix.needsUpdate=true;heads.instanceMatrix.needsUpdate=true;
}
/* MAP-R4a: low-cost wet-asphalt highlights. The sheen geometry is one batched
   overlay per active map (not screen-space reflections or an additional render pass). */
const wetRoadSheen=(wet:number,nightLevel:number,saver:boolean,mobile:boolean)=>
 Math.max(0,Math.min(.26,wet))*(.42+.46*Math.max(0,Math.min(1,nightLevel)))*(saver?.6:mobile?.8:1);
/* MAP-R4b: deterministic, capped shallow puddles in road corridors.
   Append to the existing wet-road Geo batch: zero additional meshes or passes.
   No water physics, SSR, new textures, collisions or persistent world state. */
const wetPuddleCap=(mobile:boolean)=>mobile?8:24;
function addRoadPuddles(g:Geo,rows:string[][],hw:number,hd:number,mobile:boolean){
 const RN=rows.length,CN=rows[0].length,cap=wetPuddleCap(mobile);
 let count=0;
 const put=(x:number,z:number,i:number)=>{
  const radius=.8+(i%3)*.24;
  g.cyl(x,.052,z,radius,radius,.006,'#526a76',{n:8});
  g.cyl(x,.059,z,radius*.72,radius*.72,.006,'#a4c6d4',{n:8});
  if(!mobile)g.box(x-radius*.26,.066,z-radius*.2,radius*.8,.005,.08,'#c5d7df');
 };
 // Mid-block positions are safely away from intersections and zebra crossings.
 for(let c=0;c<=CN&&count<cap;c++)for(let r=0;r<RN&&count<cap;r++){
  if((c*29+r*17+7)%5!==0)continue;
  put(c*40-hw+((r+c)%2?1.9:-1.9),(r+.5)*40-hd+((c+r)%3-1)*5,count++);
 }
 for(let r=0;r<=RN&&count<cap;r++)for(let c=0;c<CN&&count<cap;c++){
  if((r*19+c*23+3)%5!==0)continue;
  put((c+.5)*40-hw+((r+c)%3-1)*5,r*40-hd+((c+r)%2?1.9:-1.9),count++);
 }
 return count;
}
let wetRoadMaterial:any=null;
function addWetRoadHighlights(w,rows,hw,hd){
 const RN=rows.length,CN=rows[0].length,g=new Geo;
 // Stay in asphalt corridors; do not cover lot floors, zebra crossings, or intersections.
 for(let c=0;c<=CN;c++)for(let r=0;r<RN;r++){
  const x=c*40-hw,z=(r+.5)*40-hd;
  for(const side of[-1,1])g.box(x+side*2.6,.052,z+side*5,1.15,.009,5.3,'#8095a0');
 }
 for(let r=0;r<=RN;r++)for(let c=0;c<CN;c++){
  const x=(c+.5)*40-hw,z=r*40-hd;
  for(const side of[-1,1])g.box(x+side*5,.052,z+side*2.6,5.3,.009,1.15,'#8095a0');
 }
 // Reuse this mesh for shallow puddles and their small specular-style streaks.
 addRoadPuddles(g,rows,hw,hd,mobileWebGL());
 if(!wetRoadMaterial)wetRoadMaterial=new THREE.MeshBasicMaterial({
  color:'#d1e4ec',vertexColors:true,transparent:true,opacity:0,
  depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
 });
 const mesh=new THREE.Mesh(g.geoms().solid,wetRoadMaterial);
 mesh.name='weather-wet-asphalt';mesh.castShadow=false;mesh.receiveShadow=false;
 mesh.frustumCulled=false;mesh.visible=false;
 w.g.add(mesh);(w as any).wetRoad=mesh;
}
function updateWetRoadHighlights(w,wet:number,nightLevel:number){
 if(!wetRoadMaterial||!w)return;
 const intensity=wetRoadSheen(wet,nightLevel,!!S.set.saver,mobileWebGL());
 wetRoadMaterial.opacity=intensity;
 const overlay=(w as any).wetRoad;
 if(overlay)overlay.visible=intensity>.008;
}
function loadMap(id){
 pedestrianVisuals=null;
 if(W){free(W.g);W.unit.forEach(u=>free(u.o))}
 const T=THEME[id],rows=LAYOUT[id].map(r=>r.split(' ')),RN=rows.length,CN=rows[0].length,hw=CN*20,hd=RN*20;rnd.seed(id);
 const w:World=W={id,g:new THREE.Group,hw,hd,A:hw+11,B:hd+11,plots:{},unit:[],cars:[],anim:[],RN,CN,view:null};scene.add(w.g);fitShadow(w);
 const g=new Geo,trees=[],ex=hw+23,ez=hd+21;waterU.halfs.value.set(ex+5,ez+5);
 // land with an inlet on the east side that the railway bridges
 const outline=(o)=>{const x=ex+o,z=ez+o,r=26+o,p=[],arc=(cx,cz,a)=>{for(let i=0;i<=6;i++){const t=a+i/6*1.5708;p.push([cx+Math.cos(t)*r,cz+Math.sin(t)*r])}};
  arc(-x+r,-z+r,3.14159);arc(x-r,-z+r,-1.5708);p.push([x,-16+o]);p.push([hw+5+o,-11+o*.6]);p.push([hw+5+o,11-o*.6]);p.push([x,16-o]);arc(x-r,z-r,0);arc(-x+r,z-r,1.5708);return p.map(q=>new THREE.Vector2(q[0],q[1]))};
 for(const[o,y0,y1,c]of[[5,-4,-.55,T.s],[1.5,-1,-.05,T.g]]){const p=outline(o),f=THREE.ShapeUtils.triangulateShape(p,[]);for(const t of f){const q=t.map(i=>[p[i].x,y1,p[i].y]);g.tri(q[2],q[1],q[0],c)}p.forEach((a,i)=>{const b=p[(i+1)%p.length];g.quad([b.x,y0,b.y],[a.x,y0,a.y],[a.x,y1,a.y],[b.x,y1,b.y],c)})}
 // roads: one asphalt sheet, blocks sit on top
 g.box(0,-.2,0,hw*2+8,.25,hd*2+8,'#565c60');
 for(let c=0;c<=CN;c++)for(let r=0;r<=RN;r++){const x=c*40-hw+(c===CN?-4.4:4.4),z=r*40-hd+(r===RN?-4.4:4.4);g.box(x,.05,z,.22,3.6,.22,'#39444a').box(x,3.4,z,.5,1.2,.5,'#232a2e').box(x,4.25,z,.54,.22,.54,'#ff5143',{m:'light'}).box(x,3.62,z,.54,.22,.54,'#35d07f',{m:'light'})}
 for(let c=0;c<=CN;c++)for(let r=0;r<RN;r++){const x=c*40-hw,z=r*40-hd+20;for(let i=-2;i<=2;i++)g.box(x,.05,z+i*5.6,.22,.02,2.6,'#e9e6da');for(const s of[-14.6,14.6])for(let i=-2;i<=2;i++)g.box(x+i*1.3,.05,z+s,.7,.02,1.7,'#e9e6da')}
 for(let r=0;r<=RN;r++)for(let c=0;c<CN;c++){const z=r*40-hd,x=c*40-hw+20;for(let i=-2;i<=2;i++)g.box(x+i*5.6,.05,z,2.6,.02,.22,'#e9e6da');for(const s of[-14.6,14.6])for(let i=-2;i<=2;i++)g.box(x+s,.05,z+i*1.3,1.7,.02,.7,'#e9e6da')}
 // MAP-R1: subtle continuous road-edge definition and pedestrian curb accents.
 // Bounded to the existing road grid: no new plots, collision changes, or traffic routes.
 const curb='#a9aca4',edge='#c9c5b8';
 for(let r=0;r<RN;r++)for(let c=0;c<CN;c++){
  const x=(c+.5)*40-hw,z=(r+.5)*40-hd;
  // Raised-look seams at each block perimeter, broken at the intersection corners.
  for(const side of[-1,1]){
   g.box(x+side*16.65,.065,z,.15,.045,28,curb);
   g.box(x,.065,z+side*16.65,28,.045,.15,curb);
  }
  // Narrow reflective lane boundary lines stop before crosswalks.
  for(const side of[-1,1]){
   g.box(c*40-hw+side*2.75,.075,z,.13,.02,22,edge);
   g.box(x,.075,r*40-hd+side*2.75,22,.02,.13,edge);
  }
 }
 // rails
 const L=railLen(w);for(let s=0;s<L;s+=1.9){const p=railAt(w,s),a=Math.atan2(p.dx,p.dz);g.at(p.x,0,p.z,a,g=>{g.box(0,-.05,0,3.6,.12,2.1,'#a99f8d').box(0,.07,0,2.8,.12,.5,'#6d5140');for(const q of[-.85,.85])g.box(q,.19,0,.16,.16,2.05,'#cfd6d8')})}
 g.box(w.A,-1,0,4.4,.9,34,'#c3beb2');for(const s of[-2.2,2.2]){for(let i=0;i<7;i++){g.box(w.A+s,0,-15+i*5,.35,4.2,.35,'#c0492f');if(i<6){const z=-15+i*5,u=i%2?1:-1;g.quad([w.A+s+.05,2.1-u*2.1,z],[w.A+s+.05,2.1-u*2.1+.4,z],[w.A+s+.05,2.1+u*2.1+.4,z+5],[w.A+s+.05,2.1+u*2.1,z+5],'#c0492f').quad([w.A+s-.05,2.1-u*2.1+.4,z],[w.A+s-.05,2.1-u*2.1,z],[w.A+s-.05,2.1+u*2.1,z+5],[w.A+s-.05,2.1+u*2.1+.4,z+5],'#c0492f')}}g.box(w.A+s,4,0,.4,.4,31,'#c0492f')}for(const z of[-9,0,9])g.box(w.A,-5,z,3,4.2,1.6,'#a7afae');
 // quay in front of the port blocks
 const pc=[];rows[RN-1].forEach((t,c)=>{if(/^.P/.test(t))pc.push(c)});/* the quay reaches past the port blocks, so all three berths have dry ground for their containers */
 const cx=(Math.min(...pc)+Math.max(...pc)+1)*20-hw,half=Math.max((Math.max(...pc)-Math.min(...pc)+1)*20,66),x0=cx-half,x1=cx+half,qz=hd+27;w.quay={x0,x1,z:hd+40,cx};
 g.box(w.quay.cx,-4,qz,x1-x0+6,4.05,26,'#b7bdbb').box(w.quay.cx,-1.6,hd+40.2,x1-x0+6,1.2,.6,'#3a4448');for(let x=x0;x<=x1;x+=8)g.cyl(x,.05,hd+38.8,.35,.45,.7,'#f2b632',{n:6});
 const sc=Math.min(...pc)+ (pc.length>1?1:0);w.spurX=sc*40-hw;g.box(w.spurX,-.1,hd+16,7,.17,26,'#59656b');for(const s of[-5.4,5.4])g.box(w.spurX+s,0,hd+7.6+(s>0?7:0),.3,3,.3,'#fff').box(w.spurX+s,3,hd+7.6+(s>0?7:0),1.6,.4,.2,'#e2542c');
 dressQuay(g,w,hd);
 // passenger dock and ferry: the way to the next island
 const fx=x0>-hw+30?-hw+22:x1+16;w.ferry={x:fx,z:hd+42};g.box(fx,-1.2,hd+31,4,.5,24,'#a9774c',{bot:1});for(let i=0;i<5;i++)for(const s of[-2,2])g.cyl(fx+s,-3,hd+21+i*5,.25,.25,3,'#7a5232',{n:5});g.box(fx,0,hd+17,7,3.4,4,'#fff').gable(fx,3.4,hd+17,8,1.8,5,'#1c6e8c','#fff').win(fx,.6,hd+17,7,2.4,4,3,1,1);
 // blocks
 rows.forEach((row,r)=>row.forEach((tok,c)=>{const x=(c+.5)*40-hw,z=(r+.5)*40-hd,k=tok[1],ind='iYPO'.includes(k);g.box(x,-.1,z,33,.3,33,T.w).box(x,.2,z,31.4,.05,31.4,ind?'#bdb9ab':k==='t'||k==='k'?T.w:T.g);
  g.at(x,.25,z,0,g=>{
   if(k==='h'){for(let i=0;i<6;i++){const a=-10+(i%3)*10,b=i<3?-8:8,f=i<3?0:Math.PI,co=pick(['#d2c2a0','#c4a592','#b3bfc1','#d8d1c0','#b7bda6','#99604b'],i+r*2+c);g.at(a,0,b,f,g=>{g.box(0,0,-1.5,5.6,3,5,co).gable(0,3,-1.5,6.4,2.2,5.8,pick(['#7a4738','#55504e','#5b6a70'],i+c),co).win(0,.7,-1.5,5.4,1.8,4.8,2,1,2,{fx:.45}).box(0,0,1.05,1.1,2,.12,'#6b4630').box(2,3.4,-2.5,.7,2,.7,'#b9674e').box(0,0,3.6,1.2,.04,5,'#e6e0d3')});trees.push([x+a+3.9,z+b+(i<3?4:-4),.7,0]);trees.push([x+a-3.6,z+b+(i<3?3.6:-3.6),.75,2])}}
   if(k==='p'){g.cyl(3,0,3,7,7,.08,'#3f8f9c',{n:24,m:'metal'}).cyl(3,-.02,3,7.8,7.8,.06,'#d9c592',{n:24}).box(-9,0,0,2,.05,31,'#efe3c4').cyl(-9,0,-6,3,3,.35,'#efe7d8',{n:8});for(let i=0;i<6;i++){const t=i/6*6.28;g.cyl(-9+Math.cos(t)*2.5,.3,-6+Math.sin(t)*2.5,.15,.15,2.6,'#fff',{n:5})}g.cyl(-9,2.9,-6,3.3,0,1.8,'#c0492f',{n:8});for(let i=0;i<13;i++){const t=i*2.4,q=10+i%3*2;const a=3+Math.cos(t)*q,b=3+Math.sin(t)*q;if(Math.abs(a)<15&&Math.abs(b)<15&&Math.hypot(a+9,b+6)>4&&Math.abs(a+9)>1.8){trees.push([x+a,z+b,.8+rnd()*.5,i%3?0:1]);trees.push([x+a+1.6,z+b+.9,.8,2])}}for(let i=0;i<9;i++){const t=i*.71;g.add('rock',3+Math.cos(t)*7.3,0,3+Math.sin(t)*7.3,i,.5)}}
   // MAP-R1b: compact civic park dressing on existing park-only blocks.
   // Keep furniture inside the 31-unit block and away from road corridors.
   if(k==='p'){
    const paving='#d8ceba',seat='#84674d',green='#587d4b';
    for(const side of[-1,1]){
     g.box(0,.015,side*14,25,.035,1,paving);
     g.box(side*14,.015,0,1,.035,25,paving);
     g.box(side*12,.1,side*11,3,.45,1.05,seat);
     g.box(side*12,.6,side*11.5,3,.65,.18,seat);
     for(const off of[-8,8]){
      g.box(side*13,.05,off,1.6,.22,1.6,'#b8aea0');
      g.cyl(side*13,.27,off,.53,.65,.28,green,{n:6});
     }
    }
   }
   if(k==='k'){g.box(0,-.02,0,30,.06,30,'#636a6e');for(const b of[-10,0,10])for(let i=0;i<9;i++){g.box(-12+i*3,.04,b,.12,.02,4.4,'#fff');}}
   if(k==='t'){const f=id===5;for(const[a,b,s]of[[-8,-8,1],[8,-7,.8],[-7,8,.7],[8,8,1.15]]){const h=(f?26:20)*s+rnd()*8,co=f?'#f7f7f3':pick(['#e8d9c5','#c9d6d8','#d39a6a','#dfe5e2'],a+b+c);if(f)g.cyl(a,0,b,4.6,3.2,h,'#7cc7e0',{n:12,m:'glass'}),[0,.33,.66,1].forEach(t=>g.cyl(a,h*t-.2,b,4.75-1.4*t,4.75-1.4*t,.6,co,{n:12})),g.cyl(a,h,b,.3,.05,6,co,{n:5});else g.box(a,0,b,9,h,9,co).win(a,.6,b,9,h-1,9,4,Math.round(h/2.4),4).box(a,h,b,9.6,.6,9.6,'#46555c').box(a+1,h+.6,b,3,2,3,co);if(!f)P.roof(g,a,h+.6,b,9.4,9.4,Math.abs(a+b+c*3+r)|0,'#46555c')}}});
 }));
 // green rim
 for(let i=0;i<90;i++){const s=rnd()*L,p=railAt(w,s),o=(rnd()<.5?-1:1),d=o>0?4+rnd()*5:-4.2,x=p.x+p.dz*d,z=p.z-p.dx*d;if((Math.abs(z)<22&&x>hw)||z>hd+4||(o<0&&(Math.abs(x)<hw+5.5&&Math.abs(z)<hd+5.5)))continue;trees.push([x,z,.7+rnd()*.6,rnd()<.4?1:0])}
 // the shore: rocks all round, palms on the warm islands
 {const r=26,pts=outline(3.4);for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],len=a.distanceTo(b),n=Math.max(1,Math.round(len/6));for(let j=0;j<n;j++){const k=(j+rnd())/n,x=a.x+(b.x-a.x)*k,z=a.y+(b.y-a.y)*k;if(x>hw&&Math.abs(z)<24)continue;if(z>hd&&x>w.quay.x0-6&&x<w.quay.x1+6)continue;if(z>hd&&Math.abs(x-w.ferry.x)<9)continue;
   const q=rnd();if(q<.34)g.add('rock',x+(rnd()-.5)*2,-.7,z+(rnd()-.5)*2,rnd()*6,.6+rnd()*1.1);else if(q<(id===1||id===5?.56:.42))trees.push([x,z,.85+rnd()*.45,id===2||id===4?2:3,-.55])}}}
 w.g.add(g.mesh());
 addWetRoadHighlights(w,rows,hw,hd);
 createParkPedestrians(w,rows,hw,hd);
 // trees: instanced, one draw call for each kind
 const leaf=new THREE.Color(LEAF[id]);for(const[k,name]of[[0,'oak'],[0,'maple'],[1,id===5?'blossom':'pine'],[2,'bush'],[3,'palm']] as [number,string][]){const l=trees.filter((t,i)=>t[3]===k&&(k!==0||(i%3===0)===(name==='maple')));if(!l.length)continue;const q=new Geo;q.add(name);const m=new THREE.InstancedMesh(q.geoms().solid,MAT.solid,l.length);l.forEach((t,i)=>{_m.compose(_v.set(t[0],t[4]??.1,t[1]),_q.setFromEuler(_e.set(0,t[0]*7+t[1],0)),new THREE.Vector3(t[2],t[2]*(.88+(i%5)*.07),t[2]));m.setMatrixAt(i,_m);m.setColorAt(i,_c.copy(leaf).multiplyScalar(.9+(i*7%5)*.055))});m.name=name;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;w.g.add(m)}
 const lamps=[],along=[];for(let c=0;c<=CN;c++)for(let r=0;r<RN;r++)for(const s of[-8,8]){lamps.push([c*40-hw+(c===CN?-1:1)*4.3,r*40-hd+20+s]);along.push(0)}for(let c=0;c<CN;c++)for(let r=0;r<=RN;r++){lamps.push([c*40-hw+20,r*40-hd+(r===RN?-1:1)*4.3]);along.push(1.5708)}lampSet(w,lamps,i=>along[i]);
 // neighbour islands on the horizon
 w.isles=[];knownMaps().filter(m=>m!==id).slice(0,10).forEach((m,i)=>{const a=-2.85+i*.3,q=new Geo,t=THEME[m];q.cyl(0,-2,0,46,38,3,t.s,{n:14}).cyl(0,1,0,37,33,2,t.g,{n:14});for(let j=0;j<16;j++){const b=j*2.4,d=4+j*1.7,h=(5+(j*7%5)*4)*(m==5?2:m==3?1.6:1)*(1-d/50);q.box(Math.cos(b)*d,3,Math.sin(b)*d,6,h,6,pick(['#f4f1e8','#c9d6d8','#e8d9c5','#7cc7e0'],j))}for(let j=0;j<9;j++)P.tree(q,Math.cos(j*.7)*30,Math.sin(j*.7)*30,2.4,t.tr[0]);
  const o=q.mesh(false,false);const off=id===11?150:0;o.position.set(Math.cos(a)*(hw+off+(i%2?300:210)),0,Math.sin(a)*(hd+off+(i%2?280:190)));w.g.add(o);const s=sprite('isle'+m+S.maps.includes(m),[MAPS[m].n,S.maps.includes(m)?'Open':fmt(MAPS[m].cost)],S.maps.includes(m)?'#12a05c':'#16343c','#fff',17);s.position.set(o.position.x,56,o.position.z);w.g.add(s);w.isles.push({m,box:new THREE.Box3().setFromCenterAndSize(_v.set(o.position.x,28,o.position.z),new THREE.Vector3(80,72,70))})});
 pad=null;buildPad();beautify();megaBuild();resortBuild();if(typeof trophyBuild==='function')trophyBuild();
 for(const p of PLOTS[id])w.plots[p.id]={p,o:null};
 w.curtain={};refreshAll();buildDock();luxBuild();showBuild();
 // ambient sailboats and ferry
 for(let i=0;i<(id===5?1:3);i++){const q=new Geo;VM.sail(q);const o=q.mesh(false,false);o.scale.setScalar(1.5);w.g.add(o);((w as any).boats||((w as any).boats=[])).push([o,6,2.4,.3,.3]);if(id===5){/* the ASTRA island and its causeway lie across the way round, so here the boat sails up and down the west coast */w.anim.push(t=>{const a=t*.05,x=-hw-80+Math.cos(a)*20,z=8+Math.sin(a)*62;o.position.set(x,-1.2+Math.sin(t)*.2,z);o.rotation.y=Math.atan2(-Math.sin(a)*20,Math.cos(a)*62)});continue}/* round the island at a steady distance from the shore: a rectangle with wide round corners, further out on the harbour side */
  const X=hw+62+i*12,Z0=-(hd+62+i*12),Z1=hd+92+i*14,q_=58,sx=2*(X-q_),sz=Z1-Z0-2*q_,arc=q_*Math.PI/2,ring=2*sx+2*sz+4*arc,way=i%2?1:-1;
  const at=(d:number)=>{d=((d%ring)+ring)%ring;const turn=(cx:number,cz:number,a0:number,l:number)=>{const a=a0+l/q_;return[cx+Math.cos(a)*q_,cz+Math.sin(a)*q_,-Math.sin(a),Math.cos(a)]};
   if(d<sx)return[-X+q_+d,Z0,1,0];d-=sx;if(d<arc)return turn(X-q_,Z0+q_,-Math.PI/2,d);d-=arc;if(d<sz)return[X,Z0+q_+d,0,1];d-=sz;if(d<arc)return turn(X-q_,Z1-q_,0,d);d-=arc;if(d<sx)return[X-q_-d,Z1,-1,0];d-=sx;if(d<arc)return turn(-X+q_,Z1-q_,Math.PI/2,d);d-=arc;if(d<sz)return[-X,Z1-q_-d,0,-1];d-=sz;return turn(-X+q_,Z0+q_,Math.PI,d)};
  w.anim.push(t=>{const[x,z,dx,dz]=at(t*3.2*way+i*ring/3);o.position.set(x,-1.2+Math.sin(t+i)*.2,z);o.rotation.y=Math.atan2(dx*way,dz*way)})}
 {const q=new Geo;q.ext([[-2.4,0],[2.4,0],[2.8,2],[-2.8,2]],0,13,'#fff').box(0,2,-1,4.4,2.4,8,'#e2542c').win(0,2.2,-1,4.4,2,8,2,1,5).cyl(0,4.4,-3,.6,.6,1.6,'#16343c',{n:7});const o=q.mesh(false,false);w.g.add(o);((w as any).boats||((w as any).boats=[])).push([o,13,5,.1,0]);w.anim.push(t=>{const u=(t%50)/50,k=u<.3?0:u<.65?(u-.3)/.35:u<.7?1:1-(u-.7)/.3,e=k*k*(3-2*k);const px=o.position.x,pz=o.position.z;/* straight out past the end of the pier first, then away from the quay */const side=fx>w.quay.cx?1:-1,g=Math.max(0,(e-.22)/.78);o.position.set(fx+side*(6.4+g**1.6*180),-1.4+Math.sin(t*1.3)*.12,hd+36+e*110);const mx=o.position.x-px,mz=o.position.z-pz;if(Math.hypot(mx,mz)>.001&&t>.2){let r=Math.atan2(mx,mz)-o.rotation.y;r=Math.atan2(Math.sin(r),Math.cos(r));o.rotation.y+=r*.06}})}
 buildUnits();camLimits();R.shadowMap.needsUpdate=true}

/* buildings and plots */
/* MAP-R3a: upgraded office / mall roofline markers.
   Geometry is batched into each existing building mesh, not another draw call.
   This is a visual tier, NOT a new economy upgrade or saved building type. */
const skylineCrownTier=(level:number,kind:string,finished:boolean)=>
 finished&&(kind==='mall'||KINDS[kind]?.cat==='Office')&&level>=4?(level>=5?2:1):0;
const skylineRoofHeight=(g:Geo)=>{
 let highest=0;
 for(const material of Object.values(g.b)){const points=material[0];for(let i=1;i<points.length;i+=3)highest=Math.max(highest,points[i]);}
 return highest;
};
function addSkylineCrown(g:Geo,level:number,kind:string,sz:number,finished:boolean,mobile:boolean){
 const tier=skylineCrownTier(level,kind,finished);
 if(!tier||g.sea)return;
 const top=skylineRoofHeight(g),width=Math.min(3.5,sz*.22);
 // Low-poly metallic crown works under existing lighting and day/night cycles.
 g.box(0,top,.0,Math.min(6,sz*.38),.22,.65,'#879da3');
 g.box(0,top+.22,0,.65,tier===2?4.2:2.2,.65,'#b2c0c3');
 if(tier===2&&!mobile)for(const side of[-1,1]){
  g.box(side*width,top,.0,.35,2.6,.35,'#9fb6bd');
 }
}
/* MAP-R3b: restrained facade lighting and architectural fins for finished Level 5
   towers and mall. This extends the existing Geo batch; no new Mesh or save fields. */
const advancedFacadeSpec=(kind:string)=>{
 const specs:Record<string,{front:number;low:number;height:number;left:number;right:number;accent:string}>={
  off1:{front:2.66,low:3.2,height:8.8,left:-2.9,right:2.9,accent:'#8fb5bd'},
  off2:{front:4.58,low:3.6,height:23.0,left:-3.6,right:3.6,accent:'#91b6c3'},
  off3:{front:9.12,low:.65,height:3.6,left:-7.5,right:7.5,accent:'#b1ced6'},
  mall:{front:-1.42,low:.6,height:7.2,left:-12.9,right:12.9,accent:'#e0c89e'}
 };
 return specs[kind]||null;
};
function addAdvancedFacade(g:Geo,kind:string,level:number,finished:boolean,mobile:boolean){
 if(!finished||level<5||g.sea)return;
 const spec=advancedFacadeSpec(kind);
 if(!spec)return;
 // The face coordinates match existing authored geometry; each side stays in its lot.
 for(const x of[spec.left,spec.right]){
  g.box(x,spec.low,spec.front,.18,spec.height,.18,spec.accent);
  g.box(x,spec.low+spec.height-.48,spec.front+.13,.12,.4,.09,'#ffefca',{m:'light'});
 }
 // Additional vertical detail is desktop-only; mobile retains the two main fins.
 if(!mobile&&kind!=='off3'){
  for(const x of[spec.left*.55,spec.right*.55])
   g.box(x,spec.low+1.2,spec.front,.12,Math.max(.6,spec.height-2.2),.13,'#7d969e');
 }
}
const topOf=o=>new THREE.Box3().setFromObject(o).max.y;
function buildPlot(id:string,pop?:boolean){const e=W.plots[id];if(!e)return;if(e.o)free(e.o);(e as any).load=(e as any).vents=null;delete e.pop;const p=e.p,b=S.b[id],o=e.o=new THREE.Group,sz=p.size===2?31:15;o.position.set(p.x,.25,p.z);e.arrow=null;W.g.add(o);const seed=p.no+p.d.charCodeAt(0);
 if(p.zone==='H'){const g=new Geo;HQ[S.hq](g);const m=g.mesh();o.add(m);contactShade(o,g);e.top=topOf(m);const s=new THREE.Mesh(new THREE.PlaneGeometry(9,2.6),new THREE.MeshBasicMaterial({map:nameTex(),toneMapped:false}));s.position.set(0,1.9,15.2);const bk=new Geo;bk.box(0,0,14.95,9.6,3.4,.4,'#16343c');o.add(s,bk.mesh());hqDeco(o);
  if(S.hq===4){for(let i=0;i<3;i++){const car=makeCar(['#e8edf0','#e2542c','#2f86d6'][i]),h=car.o,way=i===1?-1:1,r=19+i*2.5;o.add(h);W.anim.push(t=>{if(!h.parent)return;const a=way*t*(.36-i*.04)+i*2.1;h.position.set(Math.cos(a)*r,12+i*13+Math.sin(t*1.4+i)*.5,Math.sin(a)*r);h.rotation.order='YXZ';h.rotation.set(.04,Math.atan2(-Math.sin(a)*way,Math.cos(a)*way),way*.17);car.spin(t)})}}}
 else if(b){const g=new Geo;if(b.fresh)g.box(0,0,0,sz-2,.3,sz-2,'#bdb9ab');else{B[b.k](g,b.l,seed);lotDetails(g,KINDS[b.k].cat,sz,seed);if(!g.sea)levelTrim(g,b.l,sz,b.p);addSkylineCrown(g,b.l,b.k,sz,!b.done&&!b.fresh,mobileWebGL());addAdvancedFacade(g,b.k,b.l,!b.done&&!b.fresh,mobileWebGL())}if(b.done)workSite(g,sz);const m=g.mesh();o.add(m);contactShade(o,g);e.top=topOf(m);if(pop)e.pop=0;(e as any).vents=g.vents.map(v=>[v[0]+p.x,v[1]+.25,v[2]+p.z]);if(b.done)(e as any).load=craneLoad(o,sz);const a=arrow();a.scale.setScalar(3.4);a.position.y=e.top+3;a.visible=false;o.add(a);e.arrow=a}
 else if(S.rv[id]){const r=S.rv[id],g=new Geo,c=BRAND[r.r];B[r.k](g,r.l,seed);lotDetails(g,KINDS[r.k].cat,sz,seed);contactShade(o,g);for(const q of[-1,1])g.box(q*sz/2,0,0,.55,.35,sz,c).box(0,0,q*sz/2,sz,.35,.55,c);P.flag(g,-sz/2+1,sz/2-1,6,c);const m=g.mesh();o.add(m);e.top=topOf(m);if(pop)e.pop=0;const s=sprite('rv'+r.r,[r.r],c,'#fff',2.6);s.position.y=e.top+2.4;o.add(s)}
 else if(p.zone==='W'){const g=new Geo;for(const a of[-1,1])for(const b of[-1,1])g.cyl(a*12,-2.4,b*12,1.1,.8,1.6,'#c8452f',{n:12}).cyl(a*12,-.8,b*12,.12,.1,2.4,'#59666c',{n:6}).ball(a*12,1.9,b*12,.28,'#ffd76a',{n:8});g.box(0,-2.2,0,4,.8,4,'#8b979a');const s=sprite('saleW',['OIL FIELD'],'#1c5a7a','#fff',3.4);s.position.y=4.6;o.add(s,g.mesh(false));e.top=5}
 else{const g=new Geo,lk=!plotOpen(p),c=p.zone==='C'?'#d9b98a':p.zone==='O'?'#8fa3a8':'#a9a89c';g.box(0,0,0,sz-.6,.1,sz-.6,'#f7f3e8').box(0,.02,0,sz-1.6,.12,sz-1.6,c);if(!lk){g.cyl(-1.2,0,0,.13,.13,3,'#8a5a3a',{n:5}).cyl(1.2,0,0,.13,.13,3,'#8a5a3a',{n:5});if(p.size===2){const s=sprite('sale'+p.zone,['BUILD'],p.zone==='C'?'#e2542c':p.zone==='I'?'#b3771a':'#1c6e8c','#fff',2.5);s.position.y=4.4;o.add(s)}}for(let i=0;i<4;i++)g.box((i<2?-1:1)*(sz/2-.7),0,(i%2?-1:1)*(sz/2-.7),.35,1,.35,'#fff');o.add(g.mesh(false));e.top=4}
 e.box=new THREE.Box3(new THREE.Vector3(p.x-sz/2,0,p.z-sz/2),new THREE.Vector3(p.x+sz/2,Math.max(1,e.top),p.z+sz/2));R.shadowMap.needsUpdate=true}
function nameTex(){signs.delete('hqname');const c=document.createElement('canvas');c.width=512;c.height=148;const x=c.getContext('2d');const bg=HQ_COLORS[S.hqs.color]||HQ_COLORS.coral;x.fillStyle=bg;x.fillRect(0,0,512,148);x.fillStyle='#fff';x.beginPath();x.arc(74,74,46,0,7);x.fill();x.fillStyle=bg;x.textAlign='center';x.textBaseline='middle';x.font='800 58px Lexend,sans-serif';x.fillText(S.hqs.logo&&S.hqs.logo!=='letter'?S.hqs.logo:(S.name[0]||'E').toUpperCase(),74,78);x.fillStyle='#fff';x.textAlign='left';let s=60;do x.font=`800 ${s}px Lexend,sans-serif`;while(x.measureText(S.name).width>345&&--s>16);x.fillText(S.name,140,78);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function refreshAll(){W.anim=W.anim.filter(f=>f.keep);for(const id in W.plots)buildPlot(id);curtains();cranes()}
function curtains(){for(const d in W.curtain)free(W.curtain[d]);W.curtain={};if(W.id!==1)return;const done=new Set;for(const p of PLOTS[1])if(!S.dist.includes(p.d)){let c=W.curtain[p.d];if(!c){c=W.curtain[p.d]=new THREE.Group;c.n=0;c.sx=0;c.sz=0;W.g.add(c)}const k=p.r+','+p.c;if(done.has(k))continue;done.add(k);const x=(p.c+.5)*40-W.hw,z=(p.r+.5)*40-W.hd;const m=new THREE.Mesh(curtainG,curtainM);m.position.set(x,.75,z);c.add(m);c.n++;c.sx+=x;c.sz+=z}
 for(const d in W.curtain){const c=W.curtain[d],s=sprite('dist'+d,[DIST[d].n,'Open for '+fmt(DIST[d].cost)],'#16343c','#fff',9.5);s.position.set(c.sx/c.n,9,c.sz/c.n);c.add(s);c.box=new THREE.Box3().setFromCenterAndSize(s.position,new THREE.Vector3(18,9,18))}}
const curtainG=new THREE.BoxGeometry(33,.1,33),curtainM=new THREE.MeshBasicMaterial({color:'#24505a',transparent:true,opacity:.42,depthWrite:false});(curtainG as any).keep=1;

/* highlight frames */
let selM,hiM;const frameGeo=(list,c)=>{const g=new Geo;for(const p of list){const s=p.size===2?31:15;for(const q of[-1,1])g.box(p.x+q*s/2,0,p.z,.7,.5,s+.7,c,{m:'light'}).box(p.x,0,p.z+q*s/2,s+.7,.5,.7,c,{m:'light'})}return g.mesh(false,false)};
function select(id){if(selM){free(selM);selM=null}if(id&&W.plots[id]){selM=frameGeo([PLOT[id]],'#ffd23d');selM.position.y=.3;scene.add(selM)}}
function highlight(k){if(hiM){free(hiM);hiM=null}if(!k)return 0;const l=PLOTS[W.id].filter(p=>vacant(p)&&plotOpen(p)&&fits(k,p));if(l.length){hiM=frameGeo(l,'#2fe08a');hiM.position.y=.3;scene.add(hiM)}return l.length}

/* road movers follow the street grid, node to node, on the right-hand lane */
const nodeXZ=n=>n[2]?[W.spurX,W.hd+30]:[n[0]*40-W.hw,n[1]*40-W.hd];
const nodeOf=p=>[p.c+(p.x>(p.c+.5)*40-W.hw?1:0),p.r+(p.z>(p.r+.5)*40-W.hd?1:0)];
const dockNode=()=>[0,0,1],spurNode=()=>[Math.round((W.spurX+W.hw)/40),W.RN];
function route(a,b){const out=[];let c=a;if(a[2]){c=spurNode();out.push(c)}const t=b[2]?spurNode():b;let x=c[0],y=c[1],xf=rnd()<.5;while(x!==t[0]||y!==t[1]){if(rnd()<.3)xf=!xf;if((xf&&x!==t[0])||y===t[1])x+=Math.sign(t[0]-x);else y+=Math.sign(t[1]-y);out.push([x,y])}if(b[2])out.push(b);return out}
function mover(kind,arg,sp,plan,extra){const g=new Geo;(VM[kind])(g,arg);const o=g.mesh(false,true);o.add(blob(...SIZE[kind] as [number,number]));scene.add(o);const m={o,sp,plan,at:[rnd()*(W.CN+1)|0,rnd()*(W.RN+1)|0],path:[],s:0,wait:rnd()*2,x:0,z:0,ry:0,...extra};const[a,b]=nodeXZ(m.at);m.x=a;m.z=b;o.position.set(a,.08,b);W.unit.push(m);return m}
const near=(a,b)=>a[0]===b[0]&&a[1]===b[1]&&!a[2]===!b[2];
function stepMover(m,dt){if(m.wait>0){m.wait-=dt;if(m.wait>0&&m.path.length===0){suspend(m,dt,0,0);return}}
 if(!m.path.length){const t=m.plan(m);if(near(t,m.at)){m.wait=1;return}m.path=route(m.at,t);m.s=0}
 const a=nodeXZ(m.at),b=nodeXZ(m.path[0]),L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;m.seg=m.at+'>'+m.path[0];
 let v=m.sp;for(const o of W.unit)if(o!==m&&o.seg===m.seg&&o.s>m.s&&o.s-m.s<(m.len||5)+(o.len||5)*.5){v=Math.min(v,(o.v||0)*.8);}
 /* real speed: it takes time to build up, slows for corners and rolls to a stop at the end of the trip */
 const next=m.path[1]&&nodeXZ(m.path[1]),turns=next&&Math.abs((next[0]-b[0])*uz-(next[1]-b[1])*ux)>1,limit=next?(turns?m.sp*.5:m.sp):0;v=Math.min(v,Math.sqrt(limit*limit+2*5*Math.max(0,L-m.s))+.6);const was=m.v||0;m.v=v>was?Math.min(v,was+5*dt):Math.max(v,was-14*dt);v=m.v;const accel=(v-was)/Math.max(dt,.001);m.s+=v*dt;const k=Math.min(m.s,L);
 const tx=a[0]+ux*k-uz*1.75,tz=a[1]+uz*k+ux*1.75,f=1-Math.exp(-dt*5);if(m.fresh===undefined){m.x=tx;m.z=tz;m.fresh=0}m.x+=(tx-m.x)*f;m.z+=(tz-m.z)*f;let d=Math.atan2(ux,uz)-m.ry;d=Math.atan2(Math.sin(d),Math.cos(d));const dry=d*(1-Math.exp(-dt*6));m.ry+=dry;suspend(m,dt,accel,v*dry/Math.max(dt,.001));
 m.o.position.set(m.x,.08,m.z);m.o.rotation.y=m.ry;if(m.s>=L){m.s=0;m.at=m.path.shift();if(!m.path.length){m.wait=m.stop??0;m.v=0;m.arrive&&m.arrive(m)}}}
const mine=(f)=>Object.keys(S.b).filter(i=>PLOT[i].map===W.id&&PLOT[i].zone!=='W'&&f(S.b[i].k)).map(i=>nodeOf(PLOT[i]));
const randNode=()=>[rnd()*(W.CN+1)|0,rnd()*(W.RN+1)|0];
const stopsPlan=m=>{const l=mine(()=>true);return l.length>1&&rnd()<.85?pick(l,rnd()*l.length|0):randNode()};
const haulPlan=m=>{m.leg=((m.leg??-1)+1)%3;const w=mine(k=>k==='ware'),y=mine(k=>k==='yard');return m.leg===0?(w.length?pick(w,rnd()*w.length|0):randNode()):m.leg===1&&y.length?pick(y,rnd()*y.length|0):dockNode()};
function buildUnits(){const was=new Map(W.unit.map(m=>[m.key,m]));W.unit.forEach(u=>free(u.o));W.unit=[];(W.tr||[]).forEach(t=>t.forEach(o=>free(o)));(W.sh||[]).forEach(s=>free(s.o));syncUnits();
 const hi=HI();
 let n=0;const cap=hi?26:16;for(const u of units)if(u.mode==='truck'&&n++<cap){const k=u.k,big=k==='semi'||k==='cont';const m=mover(k,null,big?8:10,big?haulPlan:stopsPlan,{stop:1.2,len:big?11:7,u,key:u.key});if(k==='cont'){const g=new Geo;P.cont(g,0,1.05,-1.4,CARGO[S.cargo.truck].c,0,7.4);m.box=g.mesh(false,true);m.o.add(m.box);m.arrive=m=>{if(m.leg===2)m.box.visible=false;if(m.leg===0)m.box.visible=true}}}
 for(const m of W.unit){const o=was.get(m.key);if(o)for(const k of['at','path','s','wait','x','z','ry','fresh','leg'])if(o[k]!==undefined)m[k]=o[k]}
 W.tr=[];W.trainVisualLevel=trainEvolutionLevel();for(let i=0;i<Math.min(mobileWebGL()?2:3,S.trains);i++){const t:any=[];for(let j=0;j<(mobileWebGL()?5:8);j++){const g=new Geo;if(j){VM.wagon(g,W.trainVisualLevel,CARGO[S.cargo.train].c);if(W.trainVisualLevel<5)P.cont(g,0,1.05,0,j%3?CARGO[S.cargo.train].c:pick(CCOL,j+i),0,6.2)}else VM.loco(g,W.trainVisualLevel);const o=g.mesh(true,true);o.traverse(c=>c.castShadow=false);o.add(blob(2.5,j?6.6:8));W.g.add(o);t.push(o)}t.i=i;W.tr.push(t)}
 buildShips()}
function payAt(u){ // where on screen a delivery paid out
 if(u.mode==='ship'){const s=W.sh.find(s=>s.u===u);return s?new THREE.Vector3(s.x,14,s.z):null}if(u.mode==='train'){const t=W.tr[u.i];return t?t[2].position.clone().setY(6):null}const m=W.unit.find(m=>m.u===u);return m?new THREE.Vector3(m.x,5,m.z):null}

function animate(dt){elapsed+=dt;const t=elapsed;waterU.t.value=t;U.time.value=t;
 updateParkPedestrians(t);
 stepWind(t);for(const m of W.unit)stepMover(m,dt);
 if(W.trainVisualLevel!==trainEvolutionLevel()&&S.trains>0)buildUnits();
 const L=railLen(W);W.trS=(W.trS||0)+dt*trainScenePace();for(const tr of W.tr)tr.forEach((o,j)=>{const p=railAt(W,W.trS-j*7.3+tr.i*L/Math.max(1,W.tr.length));o.position.set(p.x,.34,p.z);o.rotation.y=Math.atan2(p.dx,p.dz)});
 stepShips(t,dt);
 for(const f of W.anim)f(t);
 animPad(t);stepPhysics(dt,t);
 for(const id in W.plots){const e=W.plots[id];if(e.pop!==undefined)stepDrop(e,dt);if(e.arrow&&e.arrow.visible)e.arrow.position.y=e.top+3+Math.sin(t*3+e.p.x)*.5}
 if(selM)selM.position.y=.35+Math.sin(t*5)*.15;if(hiM)hiM.position.y=.35+Math.sin(t*5)*.2;
 // day and night
 const ph=(S.t%300)/300;let n=S.set.sky==='day'?0:S.set.sky==='night'?1:S.set.sky==='sunset'?.4:ph<.55?0:ph<.65?(ph-.55)*10:ph<.9?1:1-(ph-.9)*10;night+=(n-night)*Math.min(1,dt*2);const dusk=4*night*(1-night);
 sky.copy(HAZE).lerp(NIGHTC,night).lerp(DUSK,dusk*.55);if(launchT>13&&!homing())sky.lerp(_c.set('#04070f'),Math.min(1,(launchT-13)/7));scene.background=sky;scene.fog.color.copy(sky);waterU.night.value=night;
 sun.intensity=2.9-2.25*night;sun.color.set('#ffe6bd').lerp(_c.set('#8fb0ff'),night).lerp(_c.set('#ff9a5c'),dusk*.6);hemi.intensity=1.6-.85*night;hemi.color.set('#d4e8ff').lerp(_c.set('#6d8ad8'),night);
 storm+=((evOn('storm')||galeOn()?1:0)-storm)*Math.min(1,dt*1.5);if(storm>.01){sky.lerp(_c.set('#6b8290').multiplyScalar(1-.6*night),storm*.8);scene.fog.color.copy(sky);sun.intensity*=1-.62*storm;hemi.intensity*=1-.22*storm;waterU.night.value=Math.max(night,storm*.42)}updateWetRoadHighlights(W,storm,night);R.toneMappingExposure+=(renderExposureTarget(night,storm)-R.toneMappingExposure)*Math.min(1,dt*1.5);envLevels((1-.82*night)*(1-.45*storm));rain.visible=storm>.03;if(rain.visible){rain.position.set(C.x,-(t*85%90),C.z);rain.material.opacity=storm*.6}
 MAT.glass.emissiveIntensity=Math.max(night*1.05,storm*.45);MAT.light.emissiveIntensity=.45+night*1.5+(.12*Math.sin(t*4));curtainM.opacity=.42+.1*night;W.pool.visible=night>.05;W.pool.material.opacity=night*.5}

/* camera */
const C={x:0,z:0,d:120,yaw:.62,pit:.86,tx:0,tz:0,td:120,tyaw:.62,tpit:.86},LIM={min:34,max:330};
function camLimits(){C.tx=Math.max(W.id===1&&megaValue()?-W.hw-110:-W.hw-10,Math.min(W.hw+10,C.tx));C.tz=Math.max(W.id===5?PADZ-10:W.id===11?-W.hd-160:W.id===1&&resortIncome()?-W.hd-110:-W.hd-10,Math.min(W.hd+44,C.tz));C.td=Math.max(LIM.min,Math.min(LIM.max,C.td));C.tpit=Math.max(.5,Math.min(1.3,C.tpit))}
function goTo(x,z,d){C.tx=x;C.tz=z;if(d)C.td=d;camLimits()}
let insetY=0,insetT=0,insetX=0,insetXT=0; // keep the focus clear of an open panel
function stepCam(dt){const f=1-Math.exp(-dt*8);for(const k of['x','z','d','yaw','pit'])C[k]+=(C['t'+k]-C[k])*f;insetY+=(insetT-insetY)*f;insetX+=(insetXT-insetX)*f;const h=Math.sin(C.pit)*C.d,r=Math.cos(C.pit)*C.d;if(launchT>=0&&pad){const y=rocketY(),k=Math.min(1,launchT/3),far=1+Math.max(0,.8-cam.aspect);launchCam(far);cam.clearViewOffset();return}
 cam.position.set(C.x+Math.sin(C.yaw)*r,h,C.z+Math.cos(C.yaw)*r);cam.lookAt(C.x,0,C.z);
 const w=innerWidth,H=innerHeight;if(Math.abs(insetX)+Math.abs(insetY)>1)cam.setViewOffset(w,H,insetX/2,insetY/2,w,H);else if(cam.view&&cam.view.enabled)cam.clearViewOffset()}
function pan(dx,dz){const s=Math.sin(C.tyaw),c=Math.cos(C.tyaw);C.tx+=dx*c+dz*s;C.tz+=-dx*s+dz*c;camLimits()}
const ray=new THREE.Raycaster,nd=new THREE.Vector2;
function hit(x,y){nd.set(x/innerWidth*2-1,1-y/innerHeight*2);cam.updateMatrixWorld();ray.setFromCamera(nd,cam);let best=null,bd=1e9;const t=(box,v)=>{const p=ray.ray.intersectBox(box,_v);if(p){const d=p.distanceTo(ray.ray.origin);if(d<bd){bd=d;best=v}}};
 for(const id in W.plots)t(W.plots[id].box,{plot:id});for(const d in W.curtain)t(W.curtain[d].box,{dist:d});
 t(new THREE.Box3(new THREE.Vector3(W.quay.x0-3,-2,W.hd+14),new THREE.Vector3(W.quay.x1+3,6,W.hd+50)),{quay:1});t(new THREE.Box3(new THREE.Vector3(W.ferry.x-5,-2,W.hd+13),new THREE.Vector3(W.ferry.x+9,6,W.hd+44)),{ferry:1});for(const i of W.isles)t(i.box,{isle:i.m});if(W.id===5)t(new THREE.Box3(new THREE.Vector3(-44,0,PADZ-42),new THREE.Vector3(44,30,PADZ+42)),{space:1});return best}

/* catalogue pictures, drawn once by the same renderer */
const THUMB:Record<string,string>={};
/* what each level adds around a building, so progress shows on the map */
function levelTrim(g:Geo,l:number,sz:number,stars=0){const r=sz/2-.6;
 /* a gold star post for each prestige step */
 for(let i=0;i<stars;i++){const x=(i-(stars-1)/2)*1.6;g.cyl(x,0,r,.16,.12,3.4,'#f2c14e',{n:6}).ball(x,3.8,r,.55,'#ffd76a',{n:8})}
 if(l>1)for(const x of[-r,r])g.cyl(x,0,r,.12,.09,2.6,'#47585e',{n:5}).ball(x,2.8,r,.34,'#ffe9a3',{n:6});
 if(l>2){for(const x of[-r*.55,r*.55])g.box(x,0,r,r*.5,.55,.5,'#4f9a4a');for(const x of[-r,r])P.tree(g,x,r*.45,.45)}
 if(l>3)for(const x of[-r,r])P.flag(g,x,-r,5,'#e2542c');
 if(l>4){for(const q of[-1,1])g.box(q*r,0,0,.3,.16,sz-1.2,'#f2c14e').box(0,0,q*r,sz-1.2,.16,.3,'#f2c14e');
  for(const x of[-r,r])for(const z of[-r,r])g.box(x,0,z,.8,2,.8,'#f2c14e').ball(x,2.5,z,.45,'#ffd76a',{n:8})}}
/* a picture of one kind at one level, drawn the first time it is asked for */
function thumbAt(k:string,l:number){const key=k+'@'+l;if(!THUMB[key]){const s=new THREE.Scene;s.background=new THREE.Color('#d6eef2');s.environment=scene.environment;envLevels(1);s.add(new THREE.HemisphereLight('#fff','#c9b99a',.9));const sun=new THREE.DirectionalLight('#fff1d6',2.8);sun.position.set(-3,6,5);s.add(sun);
  const g=new Geo,sz=KINDS[k].size===2?31:15;B[k](g,l,1);levelTrim(g,l,sz);const o=g.mesh(false,false);s.add(o);const box=new THREE.Box3().setFromObject(o),m=box.getCenter(new THREE.Vector3),d=box.getSize(new THREE.Vector3).length()/2/Math.sin(.275),c=new THREE.PerspectiveCamera(26,4/3,1,900);c.position.set(m.x+Math.sin(.65)*d*.86,m.y+d*.5,m.z+Math.cos(.65)*d*.86);c.lookAt(m);
  const px=R.getPixelRatio();R.setPixelRatio(1);R.setSize(352,264,false);R.render(s,c);const cv=document.createElement('canvas');cv.width=352;cv.height=264;cv.getContext('2d').drawImage(R.domElement,0,0);THUMB[key]=cv.toDataURL('image/jpeg',.82);free(o);R.setPixelRatio(px);resize()}
 return THUMB[key]}
function thumbs(){const s=new THREE.Scene;s.background=new THREE.Color('#d6eef2');s.environment=scene.environment;envLevels(1);s.add(new THREE.HemisphereLight('#fff','#c9b99a',.9));const l=new THREE.DirectionalLight('#fff1d6',2.8);l.position.set(-3,6,5);s.add(l);const c=new THREE.PerspectiveCamera(26,4/3,1,900),px=R.getPixelRatio();R.setPixelRatio(1);R.setSize(352,264,false);const cv=document.createElement('canvas');cv.width=352;cv.height=264;const x=cv.getContext('2d');
 const shot=(key,f,yaw=.65)=>{const g=new Geo;f(g);const o=g.mesh(false,false);s.add(o);const b=new THREE.Box3().setFromObject(o),m=b.getCenter(new THREE.Vector3),q=b.getSize(new THREE.Vector3).length()/2,d=q/Math.sin(.275);c.position.set(m.x+Math.sin(yaw)*d*.86,m.y+d*.5,m.z+Math.cos(yaw)*d*.86);c.lookAt(m);R.render(s,c);x.drawImage(R.domElement,0,0);THUMB[key]=cv.toDataURL('image/jpeg',.82);free(o)};
 const sh=R.shadowMap.enabled;for(const k in B)shot(k,g=>B[k](g,2,1));HQ.forEach((f,i)=>shot('hq'+i,f));for(const k in VEH)shot(k,g=>{VM[k](g);if(k==='cont')P.cont(g,0,1.05,-1.4,'#2f86d6',0,7.4)},.9);shot('train',g=>{g.at(0,0,4,0,g=>VM.loco(g));g.at(0,0,-3.5,0,g=>{VM.wagon(g);P.cont(g,0,1.05,0,'#2f86d6',0,6.2)})},.9);for(const k in SHIPS)shot(k,g=>VM[k](g),1);
 {const o=new THREE.Group,g=new Geo;lattice(g,-7,0,0,42,3.6,3.6,4,'#8c9497',.34,.14);g.box(-7,0,0,1.5,42,1.5,'#6f787b');g.cyl(0,-1.2,0,9,8.6,1.2,'#b7bdbb',{n:28});for(const y of[12,22,31])g.box(-3.7,y,0,3.4,.8,1,'#9ba2a4',{bot:1});o.add(g.mesh(false,false),makeRocket('#e2542c').o);s.add(o);c.position.set(46,38,62);c.lookAt(-1,18,0);R.render(s,c);x.drawImage(R.domElement,0,0);THUMB.space=cv.toDataURL('image/jpeg',.82);free(o)}
 R.setPixelRatio(px);resize()}

/* what the City Foundation has paid for, on the verge of every block */
function beautify(){if(W.deco)free(W.deco);W.deco=null;const n=beautyLevel(),civic=civicLevel();if(!n&&!civic)return;const g=new Geo,rows=LAYOUT[W.id],flower=['#e2542c','#f2b632','#d9447a','#ffffff'];
 rows.forEach((row,r)=>row.split(' ').forEach((tok,c)=>{const x=(c+.5)*40-W.hw,z=(r+.5)*40-W.hd;
  g.at(x,.25,z,0,g=>{let i=r+c;
   /* paid for with tax */
   if(civic>0)for(const a of[-8,8]){g.cyl(a,0,-16,.14,.1,3.6,'#47585e',{n:5}).ball(a,3.8,-16,.42,'#ffe9a3',{n:6})}
   if(civic>1)for(const b of[-8,8]){g.box(16,0,b,3,.3,4,'#6fae5a');P.tree(g,16,b-1,.55);g.ball(16,.6,b+1,.5,'#e2542c',{n:5})}
   if(civic>2)for(const a of[-13,13]){g.cyl(a,0,-16,1.2,1.2,.4,'#d9d3c6',{n:12}).cyl(a,.4,-16,.95,.95,.08,'#8fd0e6',{n:12}).cyl(a,.4,-16,.16,.1,1.6,'#efe7d8',{n:6}).ball(a,2.2,-16,.32,'#cfeaf2',{n:6})}
   if(civic>3){g.box(-16.1,0,-8,1.4,1.2,1.4,'#d9d3c6').cyl(-16.1,1.2,-8,.45,.35,1.7,'#3f6f63',{n:8}).ball(-16.1,3.3,-8,.42,'#3f6f63',{n:8})}
   if(n)for(const[a,b]of[[-16,-16],[16,-16],[-16,16],[16,16]]){g.cyl(a,0,b,.85,.85,.35,'#efe7d8',{n:8});for(let k=0;k<5;k++)g.ball(a+Math.cos(k*1.26)*.45,.55,b+Math.sin(k*1.26)*.45,.24,flower[(i+k)%4],{n:5});i++}
   if(n>1)for(const[a,b]of[[-16,0],[16,0],[0,-16],[0,16]])P.tree(g,a,b,.75,(i++&1)?'#e58fb0':undefined);
   if(n>2){g.cyl(-13,0,16,1.3,1.3,.4,'#d9d3c6',{n:12}).cyl(-13,.4,16,1.05,1.05,.08,'#8fd0e6',{n:12}).cyl(-13,.4,16,.18,.1,1.5,'#efe7d8',{n:6}).ball(-13,2.1,16,.35,'#cfeaf2',{n:6})}
   if(n>3){for(const a of[-8,8]){g.box(a,0,16.1,2,.45,.6,'#8a5a3a').box(a,.45,16.35,2,.5,.12,'#8a5a3a')}g.cyl(13,0,16,.12,.12,4.4,'#7d8b8f',{n:5}).box(13.6,2.6,16,1.1,1.7,.08,flower[(r+c)%3],{bot:1})}
   if(n>4){g.cyl(-16.1,0,8,.7,.55,1.3,'#efe7d8',{n:8}).cyl(-16.1,1.3,8,.3,.12,2.6,'#f2c14e',{n:8}).ball(-16.1,4.2,8,.45,'#ffd76a',{n:8})}
  })}));
 W.deco=g.mesh(false,true);W.g.add(W.deco);R.shadowMap.needsUpdate=true}

/* mega projects stand on their own islets off the west coast of Starter City */
const megaSpot=(k:string)=>({x:-W.hw-92,z:(Object.keys(MEGA).indexOf(k)-1)*84});
function megaBuild(){if(W.mega)free(W.mega);W.mega=null;if(W.id!==1||!megaValue())return;const g=new Geo,T=THEME[1];
 for(const k in MEGA){const n=megaStage(k);if(!n)continue;const{x,z}=megaSpot(k);
  g.cyl(x,-4,z,40,37,3.45,T.s,{n:28}).cyl(x,-.6,z,36,36,.65,T.g,{n:28});g.box((x+36-W.hw-22)/2,-.5,z,-W.hw-22-x-36+4,.6,7,'#b7bdbb');
  for(let i=0;i<10;i++){const a=i/10*6.283+.3;if(Math.abs(Math.sin(a))>.25||Math.cos(a)<0)P.tree(g,x+Math.cos(a)*32,z+Math.sin(a)*32,.9)}
  g.at(x,.05,z,0,g=>MEGA_MODEL[k](g,n))}
 W.mega=g.mesh();W.g.add(W.mega);R.shadowMap.needsUpdate=true}
const MEGA_MODEL:Record<string,(g:Geo,n:number)=>void>={
 stadium(g,n){g.cyl(0,0,0,27,27,.2,'#d9d3c6',{n:28});g.box(0,.2,0,26,.12,18,'#3f9c46').box(0,.33,0,.3,.01,18,'#fff').cyl(0,.32,0,3,3,.02,'#fff',{n:20}).cyl(0,.33,0,2.7,2.7,.02,'#3f9c46',{n:20});
  for(const s of[-1,1])g.box(s*13,.3,0,.3,1.6,5,'#fff');
  const ring=(r:number,h:number,y:number,col:string,w:number)=>{for(let i=0;i<28;i++){const a=i/28*6.283;g.at(Math.cos(a)*r,y,Math.sin(a)*r*.82,-a,g=>g.box(0,0,0,w,h,r*.23,col))}};
  if(n>1)ring(19,2,0,'#e9e4d8',3);if(n>2)ring(22,5,0,'#e2542c',3);if(n>3){ring(25,8.5,0,'#eef3f4',2.6);ring(23.5,.6,8.5,'#1c6e8c',5.6)}
  if(n>4)for(const[a,b]of[[-24,-20],[24,-20],[-24,20],[24,20]]){g.cyl(a,0,b,.6,.35,19,'#9aa5a6',{n:6}).box(a,19,b,4,2.4,.6,'#3a4448').box(a,19.3,b,3.4,1.8,.9,'#fff6dc',{m:'light'})}},
 airport(g,n){g.box(0,0,13,64,.15,11,'#565c60');for(let i=-6;i<=6;i++)g.box(i*4.6,.16,13,2.4,.02,.4,'#fff');
  const plane=(x:number,z:number,col:string)=>{g.box(x,1.1,z,9,1.4,1.5,'#f7f7f3').box(x+4.9,1.2,z,1,1.1,1.1,'#8fd0e6').box(x-.4,1.5,z,2,.25,10,'#dfe5e2').box(x-4.2,2.3,z,1.1,2,.25,col).box(x-4.2,1.9,z,1,.2,3.6,col);for(const s of[-.6,.6])g.box(x,0,z+s,.3,1.1,.3,'#3a4448')};
  if(n>1){g.box(-4,0,-11,34,6,9,'#eef3f4').win(-4,1,-11,34,4.2,9,12,1,3).box(-4,6,-11,36,.6,11,'#1c6e8c')}
  if(n>2){g.cyl(21,0,-10,1.8,1.4,17,'#e9e4d8',{n:10}).cyl(21,17,-10,3,3.6,3,'#8fd0e6',{n:10,m:'glass'}).cyl(21,20,-10,3.8,.4,1.4,'#e2542c',{n:10}).box(21,21.4,-10,.2,3,.2,'#9aa5a6')}
  if(n>3){plane(-12,0,'#e2542c');plane(7,0,'#2f86d6')}
  if(n>4){plane(-20,13,'#3fa765');g.box(-25,0,-9,10,5,12,'#9aa5a6').arch(-25,5,-9,10,3,12,'#b9c4c2',{n:6});for(let i=0;i<5;i++)g.box(-14+i*7,.2,-19,4.6,.9,2.2,['#f2b632','#2aa6a0','#d9447a','#e8e4da','#8a56c9'][i])}},
 tower(g,n){g.cyl(0,0,0,20,20,.6,'#d9d3c6',{n:24});for(let i=0;i<8;i++){const a=i/8*6.283;P.tree(g,Math.cos(a)*16,Math.sin(a)*16,.8)}
  g.cyl(0,.6,0,10,8,8,'#eef3f4',{n:12}).cyl(0,2,0,10.1,9.4,3,'#8fd0e6',{n:12,m:'glass'});
  if(n>1)g.cyl(0,8.6,0,6,4.6,24,'#8fd0e6',{n:12,m:'glass'});if(n>2){g.cyl(0,32.6,0,4.6,3.2,24,'#8fd0e6',{n:12,m:'glass'});for(let y=14;y<56;y+=6)g.cyl(0,y,0,6.3-y*.052,6.3-y*.052,.5,'#f7f7f3',{n:12})}
  if(n>3){g.cyl(0,56.6,0,3.2,8,3,'#f2c14e',{n:16}).cyl(0,59.6,0,8,8,3,'#8fd0e6',{n:16,m:'glass'}).cyl(0,62.6,0,8.4,3,2.4,'#f2c14e',{n:16})}
  if(n>4){g.cyl(0,65,0,1.6,.8,14,'#eef3f4',{n:8}).cyl(0,79,0,.4,.1,12,'#f2c14e',{n:6}).ball(0,91.5,0,.9,'#ff5a4a',{n:8});for(let y=12;y<56;y+=11)g.cyl(0,y,0,6.5-y*.052,6.5-y*.052,.35,'#ffd76a',{n:12,m:'light'})}}};

/* ---------- what spare cash has bought, drawn on the map ---------- */
const resortSpot=(k:string)=>({x:(Object.keys(RESORTS).indexOf(k)-1.5)*88,z:-W.hd-90});
function resortBuild(){if(W.resorts)free(W.resorts);W.resorts=null;if(W.id!==1||!resortIncome())return;const g=new Geo,T=THEME[1];
 for(const k in RESORTS){const l=resortLv(k);if(!l)continue;const{x,z}=resortSpot(k),i=Object.keys(RESORTS).indexOf(k);
  g.cyl(x,-4,z,38,35,3.45,T.s,{n:24}).cyl(x,-.6,z,30,30,.65,T.g,{n:24});g.box(x,-.5,(z+30-W.hd-20)/2,6,.6,-W.hd-20-z-30+6,'#a9774c',{bot:1});
  g.cyl(x,.05,z+13,9,9,.15,'#d9d3c6',{n:20}).cyl(x,.2,z+13,7.5,7.5,.05,'#38b6c9',{n:20});
  for(let j=0;j<10;j++){const a=j/10*6.283+.2;if(Math.sin(a)<.9)g.add('palm',x+Math.cos(a)*27,0,z+Math.sin(a)*27,a,1.1)}
  if(i===0){for(let j=0;j<l*2+1;j++){const a=3.5+j*2.4/(l*2),px=x+Math.cos(a)*18,pz=z+Math.sin(a)*14;g.box(px,0,pz,6,3,5,'#f3e6c8').cyl(px,3,pz,5,.3,3.4,'#a9774c',{n:8})}}
  else{const h=[0,7,15,22][i]+l*4,w=i===1?30:i===2?13:18,c=['','#fbf3e4','#f4a98b','#eef3f4'][i];g.box(x,0,z-8,w,h,10,c).win(x,.6,z-8,w,h-1,10,Math.round(w/3),Math.round(h/3),3).box(x,h,z-8,w+1,.7,11,'#1c6e8c');
   if(l>1)for(const s of[-1,1])g.box(x+s*(w/2+4),0,z-6,7,h*.55,8,c).box(x+s*(w/2+4),h*.55,z-6,7.6,.6,8.6,'#e2542c');if(l>2)g.ball(x,h+3,z-8,2.6,'#ffd76a',{n:10})}
  for(let j=0;j<4;j++)g.cyl(x-9+j*6,.2,z+22,.1,.1,2.4,'#fff',{n:5}).cyl(x-9+j*6,2.6,z+22,2,0,1,['#e2542c','#f2b632','#2aa6a0','#d9447a'][j],{n:8})}
 W.resorts=g.mesh();W.g.add(W.resorts);R.shadowMap.needsUpdate=true}

/* luxuries fly and sail around whichever island you are on */
let luxMade:{o:Group3;w:World}[]=[];
function luxBuild(){for(const m of luxMade)if(m.w===W)free(m.o);luxMade=[];const col=HQ_COLORS[S.hqs.color]||HQ_COLORS.coral;W.anim=W.anim.filter(f=>!(f as any).lux);
 const add=(k:string,draw:(g:Geo)=>void,move:(t:number,o:Group3)=>void)=>{if(!owned(k))return;const g=new Geo;draw(g);const o=g.mesh(false,false);W.g.add(o);luxMade.push({o,w:W});const f:any=(t:number)=>move(t,o);f.keep=1;f.lux=1;f(elapsed);W.anim.push(f)};
 const orbit=(o:Group3,a:number,rx:number,rz:number,y:number)=>{o.position.set(Math.cos(a)*rx,y,Math.sin(a)*rz);o.rotation.y=Math.atan2(-Math.sin(a)*rx,Math.cos(a)*rz)};
 add('balloon',g=>{g.dome(0,7.5,0,5.2,5.2,col,{n:12,s:4}).cyl(0,4.5,0,4,5.2,3,'#f2b632',{n:12}).cyl(0,1.4,0,1.1,4,3.1,col,{n:12}).box(0,-1.4,0,2,1.6,2,'#8a5a3a');for(const s of[-.8,.8])g.box(s,0,s,.12,1.6,.12,'#3a4448')},(t,o)=>{o.position.set(Math.cos(t*.04)*W.hw*.6,34+Math.sin(t*.5)*1.5,Math.sin(t*.04)*W.hd*.6)});
 if(owned('heli')){const h=makeHeli(col);W.g.add(h.o);luxMade.push({o:h.o,w:W});const f:any=(t:number)=>{heliFly(h.o,t);h.spin(t)};f.keep=1;f.lux=1;f(elapsed);W.anim.push(f)}
 add('yacht',g=>{g.ext([[-3,0],[3,0],[3.6,2.4],[-3.6,2.4]],0,18,'#f7f7f3').box(0,2.4,-1,5,2,11,'#fbfbf8').win(0,2.7,-1,5,1.3,11,7,1,3).box(0,4.4,-2,3.6,1.6,6,col).box(0,6,-2,.3,3,.3,'#9aa5a6');g.tri([-3.6,2.4,9],[0,2.4,14],[3.6,2.4,9],'#f7f7f3').quad([3,0,9],[3.6,2.4,9],[0,2.4,14],[0,0,12.6],'#e6e9ea').quad([0,0,12.6],[0,2.4,14],[-3.6,2.4,9],[-3,0,9],'#e6e9ea')},(t,o)=>{orbit(o,t*.035+2,W.hw+84,W.hd+78,-1.2)});
 if(owned('jet')){const j=makeJet(col);W.g.add(j.o);luxMade.push({o:j.o,w:W});const f:any=(t:number)=>jetFly(j,t);f.keep=1;f.lux=1;f(elapsed);W.anim.push(f)}}

/* extras around the headquarters */
function hqDeco(o:Group3){const h=S.hqs,col=HQ_COLORS[h.color]||HQ_COLORS.coral,g=new Geo;
 if(h.flags){for(const x of[-14,-10,10,14]){g.cyl(x,0,14,.14,.1,8,'#dfe5e6',{n:5}).box(x+1.2,6,14,2.3,1.6,.1,col,{bot:1})}}
 if(h.lights){for(let i=0;i<=8;i++){const q=-14+i*3.5;for(const s of[-14.6,14.6])g.cyl(q,0,s,.12,.12,1.6,'#3a4448',{n:5}).ball(q,1.9,s,.35,col,{n:6}).box(q,1.6,s,.45,.45,.45,'#fff6dc',{m:'light'})}}
 if(h.garden){for(const x of[-11,11])g.cyl(x,0,9,2.4,2.4,.5,'#d9d3c6',{n:14}).cyl(x,.5,9,2,2,.1,'#8fd0e6',{n:14}).cyl(x,.5,9,.25,.15,2.6,'#efe7d8',{n:6}).ball(x,3.4,9,.55,'#cfeaf2',{n:8})}
 if(h.statue)g.box(-12,0,-12,3,1.4,3,'#d9d3c6').cyl(-12,1.4,-12,.9,.5,3.4,'#f2c14e',{n:8}).ball(-12,5.6,-12,.8,'#ffd76a',{n:8}).box(-12,3.8,-12,3.4,.35,.35,'#f2c14e');
 const m=g.mesh();o.add(m)}

/* a show in town: it lives until its time is up */
let showPts:any=null;
function showBuild(){if(W.showG){free(W.showG);W.showG=null}W.anim=W.anim.filter(f=>!(f as any).show);const k=showOn();if(!k||W.id!==1)return;
 const hq=PLOTS[1].find(p=>p.zone==='H'),root=W.showG=new THREE.Group;W.g.add(root);const run=(f:(t:number)=>void)=>{const a:any=f;a.keep=1;a.show=1;a(elapsed);W.anim.push(a)};
 const colors=['#ff5a4a','#ffd23d','#4ee08a','#5ab4ff','#e070ff','#ffffff'];
 /* bursts of sparks: eight points clouds, each replayed in turn */
 const bursts=(n:number,spread:number,high:number)=>{for(let b=0;b<n;b++){const p=new Float32Array(90*3),dir=[];for(let i=0;i<90;i++){const u=Math.random()*2-1,a=Math.random()*6.283,r=Math.sqrt(1-u*u);dir.push([r*Math.cos(a),u,r*Math.sin(a)])}const geo=new THREE.BufferGeometry;geo.setAttribute('position',new THREE.BufferAttribute(p,3));const mat=new THREE.PointsMaterial({color:colors[b%colors.length],size:1.7,transparent:true,depthWrite:false,fog:false,toneMapped:false}),pts=new THREE.Points(geo,mat);pts.frustumCulled=false;root.add(pts);
   let last=-1,cx=0,cy=0,cz=0;run(t=>{const u=(t*.45+b/n)%1,round=Math.floor(t*.45+b/n);if(round!==last){last=round;cx=hq.x+(Math.random()-.5)*spread;cz=hq.z+(Math.random()-.5)*spread;cy=high+Math.random()*16}const rad=18*(1-(1-u)**3);dir.forEach((d,i)=>{p[i*3]=cx+d[0]*rad;p[i*3+1]=cy+d[1]*rad-u*u*7;p[i*3+2]=cz+d[2]*rad});geo.attributes.position.needsUpdate=true;mat.opacity=1-u*u})}};
 if(k==='fire')bursts(8,110,30);
 if(k==='parade'){const lane=hq.z+20;for(let i=0;i<6;i++){const g=new Geo,c=colors[i%5];g.box(0,.4,0,4,1.4,6,c).box(0,0,0,3.4,.5,5.4,'#2b3236').cyl(0,1.8,0,1.4,.9,1.6,'#fff',{n:10}).ball(0,4.4,0,1.2,colors[(i+2)%5],{n:8}).cyl(0,3.4,0,.08,.08,1,'#999',{n:5});for(const s of[-1.4,1.4])g.ball(s,6+Math.abs(s)*.3,1.6,.9,colors[(i+3)%5],{n:8}).box(s,1.8,1.6,.07,4.2,.07,'#aaa');const o=g.mesh(false,false);root.add(o);run(t=>{const x=((t*5+i*13)%78)-39;o.position.set(hq.x+x,.1,lane);o.rotation.y=Math.PI/2})}bursts(3,50,22)}
 if(k==='concert'){const g=new Geo;g.box(0,0,0,22,1.2,9,'#2b3236').box(0,1.2,-4,22,9,.6,'#3a2a5a').box(0,3,-3.6,12,5,.2,'#8fd0e6',{m:'light'});for(const x of[-10.6,10.6])g.box(x,1.2,3.6,.6,10,.6,'#9aa5a6').box(x,1.2,1,2,4,2,'#111418');g.box(0,11,3.6,22,.5,.5,'#9aa5a6');for(let i=0;i<60;i++)g.cyl(-9+(i%12)*1.6,0,7+Math.floor(i/12)*1.4,.35,.25,1.3,colors[i%6],{n:5}).ball(-9+(i%12)*1.6,1.6,7+Math.floor(i/12)*1.4,.32,'#e8b98a',{n:5});
  const o=g.mesh(false,false);o.position.set(hq.x,.3,hq.z+22);root.add(o);
  for(let i=0;i<5;i++){const geo=new THREE.ConeGeometry(3.4,34,12,1,true);geo.translate(0,-17,0);geo.rotateX(Math.PI);const beam=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:colors[i],transparent:true,opacity:.2,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false}));beam.position.set(hq.x-10+i*5,10,hq.z+22);root.add(beam);run(t=>{beam.rotation.z=Math.sin(t*1.6+i)*.5;beam.rotation.x=Math.cos(t*1.1+i*2)*.35})}}}

/* a building site: scaffold poles, planks, bricks and a small crane */
function workSite(g:Geo,sz:number){const h=sz*.42,r=sz/2-1.2;
 for(const x of[-r,0,r])for(const z of[-r,r])g.box(x,0,z,.3,h,.3,'#c78a2c').box(z,0,x,.3,h,.3,'#c78a2c');
 for(const y of[h*.5,h])for(const q of[-r,r])g.box(0,y,q,r*2,.2,.45,'#e0a94a').box(q,y,0,.45,.2,r*2,'#e0a94a');
 for(let i=0;i<4;i++)g.box(-r+2+i*1.1,.2,r-2,.9,.8+i%2*.5,1.4,'#b9674e');
 const cx=r-1.5,cz=-r+1.5,top=h+sz*.35;g.box(cx,0,cz,.7,top,.7,'#f2b632').box(cx-sz*.2,top,cz,sz*.55,.5,.5,'#f2b632')}
/* the load on a site crane hangs free, so it is its own object */
function craneLoad(o:Group3,sz:number){const h=sz*.42,r=sz/2-1.2,x=r-1.5-sz*.4,z=-r+1.5,y=h+sz*.35,g=new Geo,c=new Geo;g.box(0,-.5,0,1.7,.22,1.7,'#8a6a4a',{bot:1});for(let i=0;i<6;i++)g.box(-.45+(i%3)*.45,-.28+(i>2?.3:0),0,.4,.28,1.3,'#99604b');c.box(0,0,0,.07,1,.07,'#2b3236');const m=g.mesh(false,false),k=c.mesh(false,false);m.add(k);o.add(m);return{o:m,cable:k,x,y,z,L:sz*.3,sw:new Sway}}
