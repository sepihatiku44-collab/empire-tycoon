/* ---------- MODELS: every object is merged into at most 3 meshes (solid, glass, light) ---------- */
const HI=()=>S.set.hi??!matchMedia('(pointer:coarse)').matches;
const _v=new THREE.Vector3,_c=new THREE.Color,_m=new THREE.Matrix4,_q=new THREE.Quaternion,_e=new THREE.Euler;
/* colours that get a surface texture in the shader */
const SURF:Record<string,number>={};
const surfOf=(type:number,...cols:string[])=>{for(const c of cols)SURF[c]=type};
surfOf(SF.asphalt,'#565c60','#636a6e','#a99f8d');
surfOf(SF.paving,'#d9d3c6','#efe3c4','#d8d2c4');
surfOf(SF.concrete,'#bdb9ab','#b7bdbb','#9aa5a6','#a7afae','#c3beb2');
surfOf(SF.brick,'#c86f4a','#b9674e','#d39a6a');
surfOf(SF.wood,'#a9774c','#6b4630');

/* the Python meshes, unpacked once: flat arrays of triangle corners for each material */
const MATS:MatKey[]=['solid','glass','light','metal'];
const LIN=Float32Array.from({length:256},(_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});
const unpacked:Record<string,Record<string,{P:number[];N:number[];C:number[];T:boolean[]}>>={};
const bytes=(b64:string)=>{const t=atob(b64),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return a};
function meshData(name:string){if(unpacked[name])return unpacked[name];const m=MESH[name],v=bytes(m.v),ix=new Uint16Array(bytes(m.i).buffer),dv=new DataView(v.buffer),out:(typeof unpacked)[string]={};
 for(let j=0;j<ix.length;j++){const o=ix[j]*13,id=v[o+12],o_=out[MATS[id&7]]||(out[MATS[id&7]]={P:[],N:[],C:[],T:[]});
  for(let a=0;a<3;a++){o_.P.push(dv.getInt16(o+a*2,true)*m.s);o_.N.push((v[o+6+a]<<24>>24)/127);o_.C.push(LIN[v[o+9+a]])}o_.T.push(!!(id&8))}
 return unpacked[name]=out}

class Geo{
 b:Record<string,[number[],number[],number[],number[]]>; m:Mat4; st:Mat4[]; surf=0; walls:number[][]=[];
 constructor(){this.b={solid:[[],[],[],[]],glass:[[],[],[],[]],light:[[],[],[],[]],metal:[[],[],[],[]]};this.m=new THREE.Matrix4;this.st=[]}
 /** run f with every solid face given one surface texture */
 tex(type:number,f:(g:Geo)=>void){const was=this.surf;this.surf=type;f(this);this.surf=was;return this}
 /** place a Python-made mesh; `tint` colours the parts marked for it */
 add(name:string,x=0,y=0,z=0,ry=0,s=1,tint?:string){const d=meshData(name);this.at(x,y,z,ry,()=>{const e=this.m.elements,k=1/Math.hypot(e[0],e[1],e[2]);_c.set(tint||'#ffffff');const tr=_c.r,tg=_c.g,tb=_c.b;
  for(const mat in d){const{P,N,C,T}=d[mat],o=this.b[mat];for(let i=0;i<T.length;i++){const j=i*3,px=P[j],py=P[j+1],pz=P[j+2],nx=N[j],ny=N[j+1],nz=N[j+2],t=T[i]&&!!tint;
   o[0].push(e[0]*px+e[4]*py+e[8]*pz+e[12],e[1]*px+e[5]*py+e[9]*pz+e[13],e[2]*px+e[6]*py+e[10]*pz+e[14]);
   o[1].push((e[0]*nx+e[4]*ny+e[8]*nz)*k,(e[1]*nx+e[5]*ny+e[9]*nz)*k,(e[2]*nx+e[6]*ny+e[10]*nz)*k);
   o[2].push(t?C[j]*tr:C[j],t?C[j+1]*tg:C[j+1],t?C[j+2]*tb:C[j+2]);o[3].push(0)}}},s);return this}
 at(x,y,z,ry,f,s=1){this.st.push(this.m.clone());this.m.multiply(_m.compose(new THREE.Vector3(x,y,z),_q.setFromEuler(_e.set(0,ry,0)),new THREE.Vector3(s,s,s)));f(this);this.m.copy(this.st.pop());return this}
 tri(a:P3,b:P3,c:P3,col:string,m:MatKey='solid'){const[P,N,C,S_]=this.b[m];_c.set(col);
  _v.set(a[0],a[1],a[2]).applyMatrix4(this.m);const ax=_v.x,ay=_v.y,az=_v.z;_v.set(b[0],b[1],b[2]).applyMatrix4(this.m);const bx=_v.x,by=_v.y,bz=_v.z;_v.set(c[0],c[1],c[2]).applyMatrix4(this.m);const cx=_v.x,cy=_v.y,cz=_v.z;
  const ux=cx-bx,uy=cy-by,uz=cz-bz,vx=ax-bx,vy=ay-by,vz=az-bz;let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  const f=this.surf||SURF[col]||0;P.push(ax,ay,az,bx,by,bz,cx,cy,cz);for(let i=0;i<3;i++){N.push(nx,ny,nz);C.push(_c.r,_c.g,_c.b);S_.push(f)}return this}
 quad(a:P3,b:P3,c:P3,d:P3,col:string,m?:MatKey){return this.tri(a,b,c,col,m).tri(a,c,d,col,m)}
 /* box standing on y. t / tz shrink its top */
 box(x:number,y:number,z:number,w:number,h:number,d:number,col:string,o:{t?:number;tz?:number;m?:MatKey;top?:string;bot?:number}={}){if(h>=2&&w>=3&&d>=3)this.foot(x,y,z,w,d);const X=w/2,Z=d/2,T=X*(o.t??1),U=Z*(o.tz??o.t??1),Y=y+h,m=o.m;
  const a=[x-X,y,z-Z],b=[x+X,y,z-Z],c=[x+X,y,z+Z],e=[x-X,y,z+Z],A=[x-T,Y,z-U],B=[x+T,Y,z-U],C=[x+T,Y,z+U],E=[x-T,Y,z+U];
  this.quad(E,C,B,A,o.top||col,m).quad(e,c,C,E,col,m).quad(c,b,B,C,col,m).quad(b,a,A,B,col,m).quad(a,e,E,A,col,m);
  if(o.bot)this.quad(a,b,c,e,col,m);return this}
 /* remember what stands on the ground, for its shadow and the paving around it */
 foot(x:number,y:number,z:number,w:number,d:number){_v.set(x,y,z).applyMatrix4(this.m);if(_v.y>.6)return;const e=this.m.elements,W=Math.abs(e[0])*w+Math.abs(e[8])*d,D=Math.abs(e[2])*w+Math.abs(e[10])*d;this.walls.push([_v.x,_v.z,W,D])}
 cyl(x:number,y:number,z:number,r:number,R:number,h:number,col:string,o:{n?:number;m?:MatKey;f?:number;top?:string}={}){if(h>=2&&R>=2)this.foot(x,y,z,r*1.8,r*1.8);const n=o.n||12,m=o.m,f=o.f||0,k=(R,i,Y)=>[x+Math.cos(f+i/n*6.28319)*R,Y,z+Math.sin(f+i/n*6.28319)*R];
  for(let i=0;i<n;i++){const a=k(r,i,y),b=k(r,i+1,y),c=k(R,i+1,y+h),d=k(R,i,y+h);
   if(R>.001)this.quad(d,c,b,a,col,m).tri([x,y+h,z],c,d,o.top||col,m);else this.tri([x,y+h,z],b,a,col,m)}return this}
 dome(x:number,y:number,z:number,r:number,h:number,col:string,o:{s?:number;n?:number;m?:MatKey}={}){const s=o.s||4;let R=r,Y=0;for(let i=1;i<=s;i++){const a=i/s*1.5708,r2=r*Math.cos(a),y2=h*Math.sin(a);this.cyl(x,y+Y,z,R,Math.max(r2,.0),y2-Y,col,{n:o.n||12,m:o.m});R=r2;Y=y2}return this}
 ball(x:number,y:number,z:number,r:number,col:string,o:{n?:number}={}){this.dome(x,y,z,r,r,col,{s:3,n:o.n||8});const n=o.n||8;for(let i=0;i<n;i++){const a=i/n*6.28319,b=(i+1)/n*6.28319,k=(t,q,Y)=>[x+Math.cos(t)*q,Y,z+Math.sin(t)*q];
  this.quad(k(a,r,y),k(b,r,y),k(b,r*.6,y-r*.75),k(a,r*.6,y-r*.75),col)}return this}
 /* extrude a convex outline (x,y pairs, anticlockwise) along z */
 ext(p:number[][],z:number,d:number,col:string,o:{end?:string;m?:MatKey}={}){const a=z-d/2,b=z+d/2,n=p.length;for(let i=1;i<n-1;i++){this.tri([...p[0],b],[...p[i],b],[...p[i+1],b],o.end||col,o.m).tri([...p[0],a],[...p[i+1],a],[...p[i],a],o.end||col,o.m)}
  for(let i=0;i<n;i++){const s=p[i],t=p[(i+1)%n];this.quad([...s,a],[...t,a],[...t,b],[...s,b],col,o.m)}return this}
 gable(x,y,z,w,h,d,col,end){this.tex(SF.roof,()=>this.ext([[x-w/2,y],[x+w/2,y],[x,y+h]],z,d,col,{end:col}));
  for(const q of[z+d/2+.02,z-d/2-.02]){const a=[x-w/2+.35,y,q],b=[x+w/2-.35,y,q],c=[x,y+h-.3,q];q>z?this.tri(a,b,c,end||col):this.tri(a,c,b,end||col)}return this}
 arch(x:number,y:number,z:number,w:number,h:number,d:number,col:string,o:{n?:number;end?:string;m?:MatKey}={}){const p=[],n=o.n||8;for(let i=0;i<=n;i++){const a=i/n*Math.PI;p.push([x+Math.cos(a)*w/2,y+Math.sin(a)*h])}if(o.m==='glass')return this.ext(p,z,d,col,o);return this.tex(SF.ribbed,()=>this.ext(p,z,d,col,o))}
 /* windows on all four walls of a box */
 win(x:number,y:number,z:number,w:number,h:number,d:number,nx:number,ny:number,nz:number,o:{fx?:number;fy?:number;c?:string[];frame?:string|null}={}){const g=.06,fx=o.fx||.62,fy=o.fy||.6,cs=o.c||['#679fb8','#548ba6','#86bccf','#3a5d72','#375468','#41647a'],fc=o.frame===undefined?'#4a565c':o.frame;let s=(x*13+z*7+w*31+ny*5)|0;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};
  const was=this.surf;this.surf=SF.pane;for(let j=0;j<ny;j++){const Y=y+h*(j+.5)/ny,H=h/ny*fy/2;
   for(let i=0;i<nx;i++){const X=x-w/2+w*(i+.5)/nx,q=w/nx*fx/2,f=z+d/2+g,k=z-d/2-g;
    if(fc){const e=.09,a=f-.035,b=k+.035;this.quad([X-q-e,Y-H-e,a],[X+q+e,Y-H-e,a],[X+q+e,Y+H+e,a],[X-q-e,Y+H+e,a],fc).quad([X+q+e,Y-H-e,b],[X-q-e,Y-H-e,b],[X-q-e,Y+H+e,b],[X+q+e,Y+H+e,b],fc)}
    if(fc){this.surf=was;const hi=HI();this.box(X,Y-H-.17,z+d/2+.11,q*2+.3,.13,.22,'#e8e4da',{bot:1}).box(X,Y-H-.17,z-d/2-.11,q*2+.3,.13,.22,'#e8e4da',{bot:1});
     if(hi)this.box(X,Y+H+.07,z+d/2+.08,q*2+.24,.1,.16,fc,{bot:1}).box(X,Y+H+.07,z-d/2-.08,q*2+.24,.1,.16,fc,{bot:1});this.surf=SF.pane}
    this.quad([X-q,Y-H,f],[X+q,Y-H,f],[X+q,Y+H,f],[X-q,Y+H,f],cs[rnd()*cs.length|0],'glass');
    this.quad([X+q,Y-H,k],[X-q,Y-H,k],[X-q,Y+H,k],[X+q,Y+H,k],cs[rnd()*cs.length|0],'glass')}
   for(let i=0;i<nz;i++){const Z=z-d/2+d*(i+.5)/nz,q=d/nz*fx/2,f=x+w/2+g,k=x-w/2-g;
    if(fc){const e=.09,a=f-.035,b=k+.035;this.quad([a,Y-H-e,Z+q+e],[a,Y-H-e,Z-q-e],[a,Y+H+e,Z-q-e],[a,Y+H+e,Z+q+e],fc).quad([b,Y-H-e,Z-q-e],[b,Y-H-e,Z+q+e],[b,Y+H+e,Z+q+e],[b,Y+H+e,Z-q-e],fc)}
    if(fc){this.surf=was;const hi=HI();this.box(x+w/2+.11,Y-H-.17,Z,.22,.13,q*2+.3,'#e8e4da',{bot:1}).box(x-w/2-.11,Y-H-.17,Z,.22,.13,q*2+.3,'#e8e4da',{bot:1});
     if(hi)this.box(x+w/2+.08,Y+H+.07,Z,.16,.1,q*2+.24,fc,{bot:1}).box(x-w/2-.08,Y+H+.07,Z,.16,.1,q*2+.24,fc,{bot:1});this.surf=SF.pane}
    this.quad([f,Y-H,Z+q],[f,Y-H,Z-q],[f,Y+H,Z-q],[f,Y+H,Z+q],cs[rnd()*cs.length|0],'glass');
    this.quad([k,Y-H,Z-q],[k,Y-H,Z+q],[k,Y+H,Z+q],[k,Y+H,Z-q],cs[rnd()*cs.length|0],'glass')}}this.surf=was;
  /* a ledge over the top floor: only the rim, so roof details stay visible */
  if(fc){const Y=y+h-.04;for(const q of[-1,1])this.box(x,Y,z+q*(d/2+.11),w+.44,.18,.22,'#e8e4da',{bot:1}).box(x+q*(w/2+.11),Y,z,.22,.18,d,'#e8e4da',{bot:1})}return this}
 geoms(){const o:Record<string,Geom3>={};for(const k in this.b){const[P,N,C,S_]=this.b[k];if(!P.length)continue;const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('surf',new THREE.Float32BufferAttribute(S_,1));o[k]=g}return o}
 mesh(cast=true,recv=true):Group3{const g=new THREE.Group,q=this.geoms();for(const k in q){const m=new THREE.Mesh(q[k],MAT[k]);m.castShadow=cast&&k!=='light';m.receiveShadow=recv&&(k==='solid'||k==='metal');g.add(m)}return g}}
const free=o=>{o.traverse(c=>{if(c.geometry&&!c.geometry.keep)c.geometry.dispose();if(c.isInstancedMesh)c.dispose()});o.parent&&o.parent.remove(o)};

const CCOL=['#e2542c','#2f86d6','#f2b632','#3fa765','#8a56c9','#e8e4da','#d9447a','#2aa6a0'];
const pick=(a,i)=>a[((i%a.length)+a.length)%a.length];
const P:Record<string,Function>={ // small props
 tree(g,x,z,s=1){g.add((x*7+z*3|0)&1?'maple':'oak',x,0,z,x+z,s)},
 pine(g,x,z,s=1){g.add('pine',x,0,z,x,s)},
 bush(g,x,z,s=1){g.add('bush',x,0,z,x*3+z,s*1.25)},
 planter(g,x,z,w=2,d=.9){g.box(x,0,z,w,.5,d,'#efe7d8').box(x,.5,z,w*.85,.35,d*.7,'#57b653')},
 cont(g,x,y,z,c,ry=0,L=6){g.at(x,y,z,ry,g=>{const e=new THREE.Color(c).multiplyScalar(.6).getStyle();g.tex(SF.ribbed,g=>g.box(0,.1,0,2.26,2.2,L-.24,c));
  for(const q of[-1,1]){g.box(0,0,q*(L/2-.06),2.34,.14,.14,e).box(0,2.28,q*(L/2-.06),2.34,.14,.14,e);for(const s of[-1,1])g.box(s*1.1,0,q*(L/2-.06),.14,2.42,.14,e)}for(const s of[-.45,.45])g.box(s,.25,L/2-.08,.06,1.9,.05,'#dfe3e4')})},
 stack(g,x,z,nx,nz,h,seed,L=6){let q=seed;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){q=(q*7+3+i*5+j*11)%97;const n=Math.max(1,Math.min(h,1+q%h+(i+j)%2));for(let k=0;k<n;k++)P.cont(g,x+i*2.7,k*2.45,z+j*(L+.7),pick(CCOL,q+k*3),0,L)}},
 flag(g,x,z,h,c){g.cyl(x,0,z,.12,.08,h,'#dfe5e6',{n:5}).box(x+1.1,h-1.4,z,2.1,1.2,.08,c,{bot:1})},
 tank(g,x,y,z){g.cyl(x,y+.8,z,1,1,1.6,'#b9c4c6',{n:8}).cyl(x,y+2.4,z,1.1,0,.7,'#8b9a9e',{n:8}).box(x,y,z,1.3,.8,1.3,'#7d8b8f')},
 ac(g,x,y,z){g.box(x,y,z,1.4,.8,1.2,'#c9d2d3').cyl(x,y+.8,z,.42,.42,.07,'#3c474d',{n:10}).box(x,y+.25,z+.62,1.1,.3,.05,'#6b767c')},
 /* a flat roof at height y: parapet round the edge and the usual clutter */
 roof(g,x,y,z,w,d,seed,col='#e9e4d8'){const X=w/2-.1,Z=d/2-.1;g.box(x,y,z-Z,w,.34,.2,col).box(x,y,z+Z,w,.34,.2,col).box(x-X,y,z,.2,.34,d-.4,col).box(x+X,y,z,.2,.34,d-.4,col);
  g.tex(SF.concrete,g=>g.box(x,y,z,w-.4,.03,d-.4,'#b4b0a6'));let q=seed*31+7;const r=()=>{q=(q*75+74)%65537;return q/65537};const n=Math.max(2,Math.min(6,w*d/16|0));
  for(let i=0;i<n;i++){const a=x-X+.9+(i+.5)/n*(w-2.4),b=z-Z+1+r()*Math.max(.2,d-2.6),k=r();if(k<.4)P.ac(g,a,y,b);else if(k<.65)g.cyl(a,y,b,.2,.2,.7,'#8d979c',{n:8}).cyl(a,y+.7,b,.34,.34,.12,'#6b767c',{n:8});else if(k<.85)g.box(a,y,b,1.3,.16,1,'#59666c').box(a,y+.16,b,1.1,.1,.84,'#86bccf',{m:'glass'});else g.box(a,y,b,.9,.55,.9,'#9aa3a7')}}};
P.wheels=(g,w,zs,r=.36)=>{for(const z of zs)for(const s of[-1,1])g.at(s*w,0,z,1.5708,g=>{const p=[];for(let i=0;i<8;i++){const a=i/8*6.28319;p.push([Math.cos(a)*r,r+Math.sin(a)*r])}g.ext(p,0,.3,'#23282c')})};

const B={
 shop1(g,l,s){const w=6+l*.9,d=5.5+l*.7,h=3+(l>2?2.6:0)+(l>4?2.4:0),c=pick(['#f6d9a8','#f3b8a0','#bfe0cf','#f7ecc9','#c9d9f0'],s),a=pick(['#e2542c','#1f8a70','#2f6fc4','#c93a5b'],s);
  g.box(0,0,-1,w,h,d,c).box(0,h,-1,w+.7,.5,d+.7,a,{top:'#e9e2d2'});g.win(0,.3,-1,w*.9,2,d,3,1,2,{fy:.95,fx:.82});if(l>2)g.win(0,3,-1,w*.9,h-3,d,3+(+(l>3)),l>4?2:1,2);
  const z=-1+d/2;for(let i=0;i<8;i++){const x=-w/2+w*(i+.5)/8;g.quad([x-w/16,2.3,z+1.7],[x+w/16,2.3,z+1.7],[x+w/16,3,z],[x-w/16,3,z],i%2?'#fff':a).quad([x-w/16,3,z],[x+w/16,3,z],[x+w/16,2.3,z+1.7],[x-w/16,2.3,z+1.7],i%2?'#fff':a)}
  g.box(0,0,z+.05,1.3,2.1,.15,'#6b4630');P.roof(g,0,h+.5,-1.5,w+.5,d-.5,s);g.box(0,h+.5,z-.3,w*.62,1.3,.3,a).box(0,h+.75,z-.1,w*.5,.75,.1,'#fff6dc',{m:'light'});
  if(l>1){P.planter(g,-w/2+.8,z+2.4);P.planter(g,w/2-.8,z+2.4)}if(l>3){P.tree(g,-6,5,.8);P.tree(g,6,5,.8)}if(l>4){P.flag(g,6,-5,h+4,a);g.cyl(-w/2+1.2,h+.5,-2.6,1.2,1,2,'#fff',{n:8}).cyl(-w/2+1.2,h+2.5,-2.6,1.4,0,1.6,a,{n:8})}},
 shop2(g,l,s){const h=3.8+l*.9,c=pick(['#fbf4e6','#eaf1ee','#f7e6d4'],s),a=pick(['#1f8a70','#d8432e','#2f6fc4','#e08a1c'],s);
  g.box(-1.6,0,-1.6,9.4,h,8.4,c).box(4.4,0,-2.8,3.4,h*.72,6,a,{top:'#dfe5e2'}).box(-1.6,h,-1.6,9.8,.5,8.8,a,{top:'#e8e6de'});
  g.win(-1.6,.3,-1.6,9,2.6,8.4,4,1,3,{fx:.85,fy:.95});if(l>2)g.win(-1.6,3.4,-1.6,9,h-3.6,8.4,6,1,4);
  g.arch(-1.6,2.7,3.6,8.6,1.3,2.6,a,{n:6});for(const x of[-5.4,2.2])g.cyl(x,0,4.6,.18,.18,2.8,'#fff',{n:6});
  g.cyl(5.6,0,4.8,.2,.2,6+l*.5,'#7d8b8f',{n:6}).box(5.6,6+l*.5,4.8,3,1.8,.5,a).box(5.6,6.4+l*.5,5.08,2.3,1,.06,'#fff6dc',{m:'light'});
  P.roof(g,-1.6,h+.5,-1.6,9.6,8.6,s+l);P.roof(g,4.4,h*.72,-2.8,3.4,6,s+9,'#c9cfcc');if(l>3)P.tank(g,1,h+.5,-4),P.tree(g,-6.6,5.4,.8);if(l>4)g.box(-1.6,h+.5,-1.6,5,2.4,4.6,'#bfe3ee',{m:'glass',t:.7}),P.planter(g,-3,6.2,3)},
 shop3(g,l,s){const f=2+l,h=f*2.3,a=pick(['#b9862f','#7a3f8f','#1c6e8c','#b23a48'],s),c=pick(['#fff3dc','#f3ece4','#f0e6ea'],s);
  g.box(-.6,0,-.8,11.6,h,10,c).win(-.6,2.7,-.8,11.2,h-3,9.6,7,f-1,6,{fx:.55,fy:.68}).win(-.6,.3,-.8,11,2.2,9.6,5,1,4,{fx:.86,fy:.95});
  for(let i=1;i<f;i++)g.box(-.6,i*2.3+.1,-.8,11.9,.25,10.3,a);g.box(-.6,h,-.8,12.1,.6,10.5,a,{top:'#ddd5c6'});
  P.roof(g,-.6,h+.6,-.8,11.8,10.2,s+l);g.cyl(4.6,0,3.8,2.6,2.6,h+1.6,c,{n:14});for(let i=0;i<f;i++)g.cyl(4.6,i*2.3+.5,3.8,2.68,2.68,1.5,'#8fd0e6',{n:14,m:'glass'});
  g.cyl(4.6,h+1.6,3.8,2.9,2.9,.4,a,{n:14}).dome(4.6,h+2,3.8,2.5,2.2,a,{n:14}).cyl(4.6,h+4.1,3.8,.15,.05,2,'#f5e3ae',{n:5});
  g.box(-2,2.5,4.7,6,.3,1.8,a).box(-2,2.9,4.6,4.6,1.1,.2,'#fff1c4',{m:'light'});
  if(l>1)P.planter(g,-5,6.4),P.planter(g,-1,6.4);if(l>2)g.box(-3,h+.6,-2,5,2.2,5,c).win(-3,h+.6,-2,5,2.2,5,3,1,3);if(l>3)P.flag(g,-6.6,4.2,h+3,a),P.tree(g,6.9,-5,.8);if(l>4)g.box(-3,h+2.8,-2,3.6,2,3.6,'#bfe3ee',{m:'glass',t:.3}),P.bush(g,.8,6.4)},
 mall(g,l){const h=5+l*1.1,c='#fdf6ea',a='#d8432e';g.box(0,0,3,30,.12,24,'#6f7a7e');
  g.box(-9,0,-8,11,h,13,c).box(9,0,-8,11,h,13,c).box(-9,h,-8,11.5,.5,13.5,a,{top:'#e6ded0'}).box(9,h,-8,11.5,.5,13.5,'#1f8a70',{top:'#e6ded0'});
  P.roof(g,-9,h+.5,-8,11.3,13.3,l);P.roof(g,9,h+.5,-8,11.3,13.3,l+5);g.win(-9,.4,-8,10.6,h-1,13,6,2+(+(l>2)),6,{fx:.8}).win(9,.4,-8,10.6,h-1,13,6,2+(+(l>2)),6,{fx:.8});
  g.cyl(0,0,-6.5,7,7,h+1,'#f7ebd6',{n:20}).cyl(0,.6,-6.5,7.08,7.08,h-1.2,'#8fd0e6',{n:20,m:'glass'}).cyl(0,h+1,-6.5,7.3,7.3,.5,'#d8a52f',{n:20}).dome(0,h+1.5,-6.5,6.6,3.6+l*.5,'#a4dbec',{n:20,m:'glass',s:5}).cyl(0,h+5+l*.5,-6.5,.2,.05,3,'#d8a52f',{n:5});
  g.arch(0,0,1.2,7,4.6,3.4,'#d8a52f',{n:10}).arch(0,0,3,5.6,3.8,.3,'#8fd0e6',{n:10,m:'glass'});
  g.cyl(12.6,0,12.6,.35,.35,9,'#5d696d',{n:6}).box(12.6,6,12.6,4.4,4.6,.8,a).box(12.6,6.5,13.05,3.4,1.4,.06,'#fff6dc',{m:'light'}).box(12.6,8.3,13.05,3.4,1.6,.06,'#ffe08a',{m:'light'});
  for(let i=0;i<8;i++)for(const z of[6.4,11.8]){g.box(-12.3+i*3,.12,z,.12,.02,4,'#fff');}
  for(const x of[-14,14])for(let i=0;i<3;i++)P.tree(g,x,1+i*4.4,.8);if(l>2)for(const x of[-9,9])g.arch(x,h+.5,-8,5,2.4,11,'#a4dbec',{m:'glass',n:8});if(l>4)for(const x of[-13,-5,5,13])P.flag(g,x,-1,h+5,'#d8a52f')},
 off1(g,l,s){const f=1+l,h=f*2.3,c=pick(['#c86f4a','#b9674e','#d39a6a'],s);g.box(0,0,-1,7.6,h,7,c).win(0,.3,-1,7.2,h-.3,6.6,4,f,3,{fx:.5});
  if(l<4)g.gable(0,h,-1,8.4,2.6,7.6,'#5a4a4f',c);else g.box(0,h,-1,8.2,.6,7.6,'#f4ead8').box(1.4,h+.6,-2,3,2,3,c),P.roof(g,0,h+.6,-1,8,7.4,s+l);
  g.box(0,0,2.7,1.5,2.2,.3,'#f4ead8').box(0,0,3.3,2.4,.3,1.4,'#d8d2c4').box(0,2.4,3.2,2.6,.25,1.6,'#5a4a4f');if(l>1)P.bush(g,-3,4),P.bush(g,3,4);if(l>2)P.tree(g,5.6,4.6,.8);if(l>4)P.flag(g,-5.6,4,8,'#1f8a70'),P.tree(g,-5.8,-4,.9)},
 off2(g,l,s){const f=5+l*2,h=f*2,c=pick(['#e9eef0','#d9e2ea','#f1ece2'],s);g.box(0,0,0,11.4,2.6,11,'#46555c').win(0,.2,0,11,2.2,10.6,5,1,5,{fx:.88,fy:.9});
  g.box(0,2.6,0,9.2,h,8.6,'#6fb3cc',{m:'glass'});for(let i=0;i<=f;i++)g.box(0,2.6+i*2-.2,0,9.6,.4,9,c);for(const x of[-4.7,-1.6,1.6,4.7])for(const z of[-4.45,4.45])g.box(x,2.6,z,.35,h,.35,c);
  g.box(0,h+2.8,0,5,1.8,5,'#46555c').box(0,.1,6,3.4,.2,2,'#d8d2c4').box(0,2.6,6,4.4,.25,2.2,c);if(l>1)P.planter(g,-4.6,6.6,2.4),P.planter(g,4.6,6.6,2.4);P.roof(g,0,h+2.8,0,9.6,9,s+l,c);if(l>3)g.cyl(0,h+4.6,0,.2,.05,5,'#dfe5e6',{n:5}),g.box(0,h+9.4,0,.5,.5,.5,'#ff5a4a',{m:'light'});if(l>4)g.box(0,h+4.6,0,8,.4,7.4,c)},
 off3(g,l){const H=16+l*6;g.box(0,0,0,29,.4,29,'#d9d3c6').box(0,.4,0,20,4,18,'#3f4f57').win(0,.6,0,19.6,3.4,17.6,8,1,7,{fx:.88,fy:.9});let y=4.4,w=15;
  for(let i=0;i<4;i++){const h=H*[.4,.28,.2,.12][i];g.at(0,0,0,i*.12,g=>{g.box(0,y,0,w,h,w*.86,'#5fa3c0',{m:'glass'});const n=Math.round(h/2);for(let k=0;k<=n;k++)g.box(0,y+k*h/n-.15,0,w+.3,.3,w*.86+.3,'#eef2f3');for(const s of[-1,1])g.box(s*w/2,y,0,.6,h+1.2,3,'#d8a52f')});y+=h;w*=.78}
  g.cyl(0,y,0,1.4,.2,5+l,'#eef2f3',{n:8}).box(0,y+5+l,0,.7,.7,.7,'#ff5a4a',{m:'light'});for(const[x,z]of[[-12,12],[12,12],[-12,-12],[12,-12]])P.tree(g,x,z,1);for(const x of[-6,6])P.planter(g,x,12,5,1.6);g.cyl(0,.4,12,2.4,2.4,.6,'#efe7d8',{n:12}).cyl(0,1,12,2,2,.1,'#6fc7e0',{n:12});if(l>4)g.cyl(8,4.4,6,1.8,1.8,.3,'#46555c',{n:10})},
 garage(g,l){const h=4+l*.35,n=3;g.box(0,0,-1.5,12.6,h,8.6,'#dce4e2');for(let i=0;i<n;i++){const x=-4.2+i*4.2;g.ext([[x-2.1,h],[x+2.1,h],[x+2.1,h+2]],-1.5,8.8,'#3d7ea6',{end:'#8fd0e6'}).box(x,0,2.85,3.2,3,.12,i<l?'#e08a1c':'#a9b4b6');for(let k=0;k<4;k++)g.box(x,.5+k*.65,2.95,3,.08,.05,'#fff')}
  g.box(0,3.3,3,12,.5,.2,'#23282c');for(let i=0;i<3;i++)g.box(-4.2+i*4.2,h+.02,-3.6,1.4,.3,1.2,'#9aa3a7');if(l>3)g.cyl(5.6,0,5.6,.5,.5,2.2,'#d8432e',{n:8}).box(5.6,2.2,5.6,1.4,.3,1.4,'#fff');if(l>4)g.box(4,h+2,-2,3,2,3,'#dce4e2').win(4,h+2,-2,3,2,3,2,1,2)},
 ware(g,l){const h=3.6+l*.5,d=9+l*.6;g.box(0,0,-1,12.6,h,d,'#c9d6d8').arch(0,h,-1,13,2.8,d+.4,'#8b5f3d',{n:8,end:'#e4dccb'});for(let i=0;i<3;i++)g.box(-4+i*4,.8,d/2-1,2.6,2.4,.25,'#46555c').box(-4+i*4,0,d/2-.5,2.8,.8,1.2,'#8b979a');
  g.win(0,h-1.2,-1,12,1,d,6,1,5);P.cont(g,-4.6,0,6,pick(CCOL,l),1.57,4.4);if(l>1)P.cont(g,4.4,0,6,pick(CCOL,l+2),1.57,4.4);if(l>2)P.cont(g,4.4,2.4,6,pick(CCOL,l+4),1.57,4.4);if(l>3)for(const z of[-3,1])g.cyl(0,h+2.6,z,.7,.7,.9,'#dfe5e6',{n:8});if(l>4)g.box(-5,h,2,2.6,4,2.6,'#e2542c').win(-5,h+2,2,2.6,2,2.6,2,1,2)},
 yard(g,l){g.box(0,0,0,30,.12,30,'#9aa5a6');P.stack(g,-12.6,-10,5,3+(+(l>2)),Math.min(4,1+l),l*3+1);P.stack(g,4,-10,4,3+(+(l>3)),Math.min(4,l),l*5+2);
  const z=6;for(const x of[-14.4,1.4]){g.box(x,0,z-2,.8,10,.8,'#f2b632').box(x,0,z+2,.8,10,.8,'#f2b632').box(x,9.4,z,.9,.8,5,'#f2b632')}g.box(-6.5,10,z,17,1,1.4,'#f2b632').box(-5,8.6,z,1.8,1.6,1.8,'#46555c');P.cont(g,-5,5.4,z,'#e2542c');g.box(-5,7.8,z,.12,1,.12,'#23282c');
  g.box(10,0,11.5,6,3,4,'#e9eef0').win(10,.4,11.5,6,2.4,4,3,1,2)},
 term(g,l){const L=17+l*2;g.box(0,0,0,30,.5,26,'#c3beb2');for(const x of[-9,0,9].slice(0,l>2?3:2)){g.arch(x+(l>2?0:4.5),4,-2,9,3.6,L,'#8fd0e6',{m:'glass',n:8});for(let i=0;i<5;i++)g.arch(x+(l>2?0:4.5),4.05,-2-L/2+L*i/4,9.4,3.9,.4,'#e9eef0',{n:8});for(const s of[-4.4,4.4])for(let i=0;i<4;i++)g.box(x+(l>2?0:4.5)+s,.5,-2-L/2+1+(L-2)*i/3,.5,3.6,.5,'#e9eef0')}
  for(const x of[-6,6]){g.box(x,.5,-2,5,.4,L,'#8b979a');for(let i=0;i<3;i++)P.cont(g,x,.9,-8+i*6.6,pick(CCOL,i+x),0,5)}
  g.box(0,.5,11,16,4,4.4,'#c86f4a').gable(0,4.5,11,17,2.2,5,'#46555c','#c86f4a').win(0,.7,11,15.6,3.4,4.4,7,1,2);g.box(0,.5,11,4,8+l,4.6,'#c86f4a').cyl(0,6.6+l,13.35,1.2,1.2,.1,'#fff',{n:12,m:'light'}).box(0,5.6+l,13.35,2,2,.1,'#fff6dc',{m:'light'});g.box(0,8.5+l,11,4.6,2.6,5.2,'#46555c',{t:.1})},
 port(g,l){g.box(0,0,0,31,.12,31,'#a7afae');for(const x of[-9.6,3]){g.box(x,0,-9,11.6,4.4,9,'#dce4e2').gable(x,4.4,-9,12.4,2.2,9.4,'#1c6e8c','#dce4e2');for(let i=0;i<3;i++)g.box(x-3.6+i*3.6,.2,-4.4,2.4,2.8,.15,'#46555c')}
  P.stack(g,-13,2,4+(+(l>2)),2,Math.min(5,1+l),l+4);P.stack(g,3,2,3+(+(l>3))*2,2,Math.min(4,l),l+7);
  const h=9+l*1.4;g.cyl(12.4,0,-8,1.7,1.3,h,'#f4f1e8',{n:10}).cyl(12.4,h,-8,2,3,1.6,'#6fb3cc',{n:10,m:'glass'}).cyl(12.4,h+1.6,-8,3.2,3,.5,'#e2542c',{n:10}).cyl(12.4,h+2.1,-8,.12,.05,4,'#dfe5e6',{n:4}).box(12.4,h+6,-8,.5,.5,.5,'#ff5a4a',{m:'light'})},
};
/* Headquarters, one design per stage. The company name sign is added by the world. */
const HQ=[
 g=>{g.box(0,0,0,12,.3,12,'#d9d3c6').box(0,.3,-1,9,5.4,7,'#f6ecd8').win(0,.7,-1,8.6,4.8,6.6,4,2,3).gable(0,5.7,-1,10,2.6,8,'#c0492f','#f6ecd8').box(0,.3,2.7,1.8,2.6,.3,'#6b4630').box(0,3.1,3.4,3,.3,1.8,'#c0492f');P.flag(g,6,4,8,'#c0492f');P.tree(g,-7,3);P.tree(g,-9,-4,1.1);P.tree(g,9,-5,1.1);P.bush(g,-3,4.4);P.bush(g,3,4.4)},
 g=>{g.box(0,0,0,26,.3,24,'#d9d3c6').box(-3,.3,-2,13,20,11,'#f4f1e8').win(-3,.8,-2,12.6,19,10.6,6,8,5,{fx:.7}).box(6.5,.3,-1,7,11,9,'#c0492f').win(6.5,.8,-1,6.6,10,8.6,3,4,4).box(-3,20.3,-2,13.6,.7,11.6,'#c0492f').box(0,.3,5,8,3.4,3.4,'#6fb3cc',{m:'glass'}).box(0,3.7,5.2,9,.4,4.4,'#c0492f');P.ac(g,-5,21,-3);P.ac(g,-2,21,-3);for(const x of[-11,11])for(const z of[-8,0,8])P.tree(g,x,z,1);P.planter(g,-5,9,4);P.planter(g,5,9,4)},
 g=>{g.box(0,0,0,30,.4,30,'#d9d3c6').box(0,.4,-2,20,5,16,'#34444c').win(0,.8,-2,19.6,4,15.6,8,1,6,{fx:.88,fy:.9});for(const[x,h]of[[-5,34],[5,27]]){g.box(x,5.4,-2,7.6,h,10,'#5fa3c0',{m:'glass'});for(let i=0;i<=h/2;i++)g.box(x,5.2+i*2,-2,7.9,.3,10.3,'#f4f1e8');for(const s of[-1,1])g.box(x+s*3.9,5.4,-2,.5,h+1.5,2.6,'#c0492f')}
  g.box(0,18,-2,4,3,5,'#8fd0e6',{m:'glass'}).cyl(-5,39.4,-2,.3,.05,8,'#fff',{n:5}).box(-5,47,-2,.6,.6,.6,'#ff5a4a',{m:'light'});g.cyl(0,.4,10,3.2,3.2,.7,'#efe7d8',{n:16}).cyl(0,1.1,10,2.7,2.7,.1,'#6fc7e0',{n:16}).cyl(0,1.1,10,.3,.1,2.4,'#dff5fb',{n:6});for(const x of[-13,13])for(const z of[-11,-4,3,10])P.tree(g,x,z,1)},
 g=>{g.box(0,0,0,31,.4,31,'#e6e0d3').cyl(0,.4,-1,12.5,11.5,5,'#34444c',{n:24}).cyl(0,1,-1,12.55,12,3.6,'#8fd0e6',{n:24,m:'glass'});let y=5.4;for(const[r,R,h]of[[8.6,8,22],[7.4,6.6,18],[6,5,14]]){g.cyl(0,y,-1,r,R,h,'#5fa3c0',{n:20,m:'glass'});for(let i=0;i<=h/2;i++){const q=r+(R-r)*i*2/h+.15;g.cyl(0,y+i*2-.15,-1,q,q,.3,'#f4f1e8',{n:20})}y+=h;g.cyl(0,y,-1,R+1.4,R+1.4,.6,'#d8a52f',{n:20});y+=.6}
  g.dome(0,y,-1,4.6,4,'#a4dbec',{n:16,m:'glass'}).cyl(0,y+4,-1,.35,.05,10,'#d8a52f',{n:6}).box(0,y+13.6,-1,.8,.8,.8,'#ff5a4a',{m:'light'});for(let i=0;i<4;i++)g.at(0,0,-1,i*1.5708+.785,g=>g.box(9.3,.4,0,2,44,1,'#f4f1e8',{t:.4}));for(const x of[-14,14])for(const z of[-13,-6,1,8,13])P.pine(g,x,z,1);for(const x of[-7,7]){g.cyl(x,.4,12.5,1.8,1.8,.6,'#efe7d8',{n:12}).cyl(x,1,12.5,1.5,1.5,.1,'#6fc7e0',{n:12})}},
 g=>{ // Rocket HQ: a tower shaped like a launch vehicle beside its service gantry
  g.cyl(0,0,0,16,15.4,1,'#dfe3e2',{n:32}).cyl(0,1,0,12.5,12.2,.8,'#46555c',{n:32}).cyl(0,1.8,0,9.4,9.4,.15,'#f2b632',{n:32}).cyl(0,1.95,0,8.8,8.8,.1,'#46555c',{n:32});for(let i=0;i<24;i++){const a=i/24*6.283;g.box(Math.cos(a)*14,1,Math.sin(a)*14,.7,.5,.7,i%2?'#ffb03a':'#7fe3ff',{m:'light'})}
  for(let i=0;i<4;i++)g.at(0,1.8,0,i*1.5708+.785,g=>{g.ext([[4,0],[11,0],[10.4,5],[4,24]],0,1.4,'#e2542c').box(8.6,0,0,3.4,.8,3.4,'#fff')});
  let y=1.8;for(const[r,R,h,c]of([[3.6,4.8,3,'#46555c'],[4.8,5.6,26,'#f7f7f3'],[5.6,5.6,22,'#f7f7f3'],[5.6,4.6,16,'#f7f7f3'],[4.6,2.6,10,'#f7f7f3'],[2.6,.15,9,'#e2542c']] as [number,number,number,string][])){g.cyl(0,y,0,r,R,h,c,{n:20});const n=Math.floor(h/2.6);if(c==='#f7f7f3')for(let i=0;i<n;i++){const t=(i+.3)/n,q=r+(R-r)*t+.12;g.cyl(0,y+h*t,0,q,q+(R-r)/n*.45,1.3,'#7cc7e0',{n:20,m:'glass'})}y+=h;if(h>12)g.cyl(0,y-.4,0,R+.5,R+.5,.8,'#e2542c',{n:20})}
  g.cyl(0,y,0,.12,.03,6,'#fff',{n:4});
  g.at(-11.5,1,0,0,g=>{for(const x of[-1.6,1.6])for(const z of[-1.6,1.6])g.box(x,0,z,.45,64,.45,'#d1462b');for(let i=0;i<16;i++){g.box(0,i*4,0,3.6,.3,3.6,'#d1462b');if(i%2)g.box(0,i*4+.3,0,.5,.5,.5,'#ffb03a',{m:'light'})}for(const h of[18,36,54])g.box(4,h,0,6,1.5,1.6,'#f4f1e8').box(4,h+.4,.85,5,.7,.06,'#7fe3ff',{m:'light'});g.box(0,64,0,.8,.8,.8,'#ff5a4a',{m:'light'})});
  for(const[x,z]of[[-13,-13],[13,-13],[13,13],[-13,13]]){P.pine(g,x,z,1.1);P.bush(g,x*.93,z*1.1)}},
];
/* vehicles face +z */
const VM={
 van:g=>{g.add('van')},
 box:g=>{g.add('boxtruck')},
 cab:(g,c)=>{g.add('tractor',0,0,0,0,1,c)},
 semi:g=>{VM.cab(g,'#2f6fc4');g.add('trailer')},
 cont:g=>{VM.cab(g,'#d8432e')},
 exec:g=>{g.add('sedan')},
 hover:g=>{g.box(0,.2,0,1.8,.5,4,'#f7f7f3',{t:.7}).box(0,.7,-.1,1.2,.5,2,'#7cc7e0',{t:.6,m:'glass'}).box(0,0,0,1.5,.2,3.4,'#7fe3ff',{m:'light',bot:1})},
 loco:g=>{g.add('engine')},
 wagon:g=>{g.box(0,.75,0,2.2,.3,6.6,'#46555c');P.wheels(g,.9,[-2.4,2.4],.42)},
 feeder:(g,c)=>(hull as Function)(g,26,6,'#1c6e8c',2,c),freight:(g,c)=>(hull as Function)(g,40,8,'#b23a48',3,c),mega:(g,c)=>(hull as Function)(g,58,11,'#23394a',4,c),
 sail:g=>{g.ext([[-.9,.6],[-.5,-.2],[.5,-.2],[.9,.6]],0,4,'#fff').cyl(0,.6,.3,.08,.05,6,'#8a5a3a',{n:4});g.tri([0,6.2,.2],[0,1,.2],[0,1,-2.4],'#fff').tri([0,6.2,.2],[0,1,-2.4],[0,1,.2],'#fff').tri([0,5.4,.5],[0,1,2.2],[0,1,.5],'#e2542c').tri([0,5.4,.5],[0,1,.5],[0,1,2.2],'#e2542c')},
};
function hull(g,L,W,c,h){const H=2.2+h*.5,w=W/2,q=w*.8,Z=L/2;for(const[y0,y1,a,b,col]of[[-1,.5,q,w*.95,'#c0492f'],[.5,H,w*.95,w,c]]){const s=(y,k,f)=>[[-k,y,-Z],[k,y,-Z],[k,y,Z*.6],[0,y,Z*(f)],[-k,y,Z*.6]];const A=s(y0,a,.95),E=s(y1,b,1.05);for(let i=0;i<5;i++){const j=(i+1)%5;g.quad(A[j],A[i],E[i],E[j],col)}g.tri(E[4],E[3],E[2],'#8b979a').quad(E[0],E[4],E[2],E[1],'#8b979a')}
 g.box(0,H,-Z+4,W*.8,3+h*1.6,4,'#f7f7f3').win(0,H+1+h,-Z+4,W*.8,1.6+h*.4,4,4,1,2,{fx:.8}).box(0,H+3+h*1.6,-Z+4,W+.6,.5,3,'#f7f7f3').cyl(0,H+3.5+h*1.6,-Z+3,.9,.7,2,'#e08a1c',{n:8}).box(0,H+5+h*1.6,-Z+5,.4,.4,.4,'#ff5a4a',{m:'light'});
 const nx=Math.floor((W-.6)/2.5),nz=Math.floor((L-15)/6.6);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)for(let k=0;k<1+(i*3+j*5+h)%h;k++)P.cont(g,(i-(nx-1)/2)*2.5,H+k*2.4,-Z+10.5+j*6.5,pick(CCOL,i*3+j*2+k*5))}

/* ---------- industry: raw producers, processors and the three big factories ---------- */
const pile=(g,x,z,r,c)=>g.cyl(x,.1,z,r,0,r*.85,c,{n:9});
const chimney=(g,x,z,h)=>{g.cyl(x,.1,z,.75,.55,h,'#b9674e',{n:9}).cyl(x,h*.8,z,.66,.63,.5,'#fff',{n:9}).cyl(x,h+.1,z,.62,.62,.35,'#3a4448',{n:9})};
const saw=(g,x,y,z,w,d,n,c)=>{const s=w/n;for(let i=0;i<n;i++){const a=x-w/2+i*s;g.ext([[a,y],[a+s,y],[a+s,y+1.8]],z,d,c,{end:'#8fd0e6'})}};
const goodsStack=(g,x,z,n,c)=>{for(let i=0;i<n;i++)g.box(x+(i%3)*1.25,.1+Math.floor(i/3)*.9,z,1,.8,1,c).box(x+(i%3)*1.25,.45+Math.floor(i/3)*.9,z,1.04,.14,1.04,'#fff')};
Object.assign(B,{
 farm(g,l){g.box(0,0,0,13.6,.14,13.6,'#8a6a45');for(let i=0;i<7;i++)g.box(-2,.14,-5.4+i*1.5,8.4,.3+l*.07,.75,i%2?'#e3b93c':'#c9a22c');g.box(4.6,0,-4,3.6,2.6,4,'#c0492f').gable(4.6,2.6,-4,4.2,1.8,4.6,'#5a4a4f','#c0492f').box(4.6,0,-1.95,1.2,1.6,.12,'#fff');for(let i=0;i<Math.min(3,1+(l>2?2:l>1?1:0));i++){g.cyl(4.6,0,.8+i*2.3,1,1,3.4+l*.3,'#dce4e2',{n:12}).cyl(4.6,3.4+l*.3,.8+i*2.3,1.05,0,.9,'#8b979a',{n:12})}},
 timber(g,l){g.box(0,0,0,13.6,.14,13.6,'#7a8a4f').box(-3,0,-3.5,6,3,4.4,'#9a6a3c').gable(-3,3,-3.5,6.8,1.9,5,'#1f5a3a','#9a6a3c');for(let s=0;s<Math.min(3,l);s++)for(let j=0;j<3;j++)for(let i=0;i<4-j;i++)g.box(-4.6+i*1.1+j*.55,.14+j*.85,1+s*2.1,.95,.85,1.8,j%2?'#a8743f':'#8a5a33').box(-4.6+i*1.1+j*.55,.34+j*.85,1.92+s*2.1,.55,.45,.08,'#e2bd87');for(const[x,z]of[[3,-4.5],[5.2,-1.8],[3.4,1.2],[5.4,4.2],[1.4,-5.4]])P.tree(g,x,z,1.2,'#2f7a46')},
 quarry(g,l){g.box(0,0,0,13.6,.14,13.6,'#c2a873');for(let i=0;i<2+Math.min(3,l);i++)pile(g,-4+(i%3)*3.4,-3.4+Math.floor(i/3)*3.6,2.1,'#e6d29a');g.box(3.2,.1,3.4,4,1,2.6,'#3a4448').box(2.6,1.1,3.4,2.4,1.8,2.2,'#f2b632').box(2.6,1.8,4.55,1.6,.8,.08,'#5b8ea6').box(5.2,2.2,3.4,3,.5,.6,'#f2b632').box(6.3,.7,3.4,.5,1.8,1.2,'#8b979a')},
 mine(g,l){g.box(0,0,0,13.6,.14,13.6,'#8c8578');pile(g,-3,-3,4.2,'#6f645c');pile(g,3.6,-4,3,'#81746a');const h=6+l*.7;for(const x of[-2,2])for(const z of[1.4,4.4])g.box(x,0,z,.4,h,.4,'#c0492f');g.box(0,h,2.9,4.8,.5,3.6,'#c0492f').cyl(0,h+.5,2.9,1.3,1.3,.4,'#3a4448',{n:12}).box(0,0,2.9,2.4,1.8,2,'#46555c');for(let i=0;i<Math.min(4,l);i++)g.box(4.8,.14,1+i*1.6,1.6,.9,1.3,'#3a4448').box(4.8,1.04,1+i*1.6,1.3,.35,1,'#b9674e')},
 well(g,l){g.box(0,0,0,13.6,.14,13.6,'#d3b77c');for(let i=0;i<Math.min(3,1+Math.floor(l/2));i++){const z=-4+i*4;g.box(-3.4,.1,z,4.2,.3,1.6,'#3a4448').box(-3.4,.4,z,.4,3,.4,'#f2b632').box(-3.4,3.4,z,5,.45,.5,'#f2b632').box(-5.8,2.4,z,.7,1.7,.7,'#2f3b40').box(-1,.4,z,1.1,1.4,1.1,'#46555c')}for(const z of[-3.2,3.2])g.cyl(3.6,0,z,2.5,2.5,2.6+l*.35,'#e9e4d8',{n:14}).cyl(3.6,2.6+l*.35,z,2.55,.3,.6,'#c0492f',{n:14})},
});
const works=(col,roof,good,chim?:number)=>(g,l)=>{const h=3.4+l*.35;g.box(0,0,0,13.6,.1,13.6,'#bdb9ab').box(-1.4,0,-2,9.4,h,7.6,col).win(-1.4,.9,-2,9.4,h-1.2,7.6,5,1,3);saw(g,-1.4,h,-2,9.4,7.6,3,roof);g.box(-3,0,1.85,2.4,2.4,.15,'#46555c');for(let i=0;i<(chim?Math.min(3,1+Math.floor(l/2)):1);i++)chimney(g,5,-4.6+i*2.6,h+3.2+l*.3);goodsStack(g,-4.6,4.6,Math.min(9,2+l*1.5|0),GOODS[good].c);g.box(3.6,.1,4.4,1.6,1.4,3,'#2f86d6').box(3.6,1.5,3.6,1.5,.9,1.3,'#8fd0e6')};
const plant=(col,roof,good)=>(g,l)=>{const h=5+l*.6;g.box(0,0,0,30,.1,30,'#bdb9ab').box(-3,0,-4,21,h,15,col).win(-3,1.2,-4,21,h-1.8,15,9,2,6);saw(g,-3,h,-4,21,15,5,roof);for(let i=0;i<Math.min(4,1+l);i++)chimney(g,11.5,-11+i*3.6,h+4+l*.5);for(let i=0;i<3;i++)g.box(-9+i*6,0,3.6,3.4,3,.2,'#46555c');for(let i=0;i<Math.min(8,2+l*1.5|0);i++){const x=-11.5+(i%4)*3.6,z=8+Math.floor(i/4)*4;if(good==='car')g.box(x,.45,z,2.6,.8,1.5,pick(CCOL,i)).box(x-.2,1.25,z,1.4,.65,1.4,'#8fd0e6').box(x-.8,.1,z,.55,.55,1.7,'#22282b').box(x+.8,.1,z,.55,.55,1.7,'#22282b');else goodsStack(g,x-1,z,6,GOODS[good].c)}g.cyl(11,0,7,2.4,2.4,4+l*.4,'#dce4e2',{n:14}).cyl(11,4+l*.4,7,2.5,0,1.2,'#8b979a',{n:14})};
const drone=(g,x,y,z)=>{g.box(x,y,z,.9,.35,.9,'#2f3b40').box(x,y+.12,z,2.6,.1,.16,'#8b979a').box(x,y+.12,z,.16,.1,2.6,'#8b979a');for(const[a,b]of[[1.3,0],[-1.3,0],[0,1.3],[0,-1.3]])g.cyl(x+a,y+.3,z+b,.55,.55,.05,'#cfd6d8',{n:8})};
const droneWorks=(g,l)=>{const h=4+l*.5;g.box(0,0,0,30,.1,30,'#bdb9ab').box(-5,0,-5,17,h,13,'#eef3f4').win(-5,.8,-5,17,h-1.2,13,7,2,5).box(-5,h,-5,17.4,.4,13.4,'#1c6e8c');
 g.box(8,0,-7,8,h+3+l,8,'#cfe3e8').win(8,.8,-7,8,h+1.6+l,8,3,3,3).box(8,h+3+l,-7,8.4,.4,8.4,'#1c6e8c');
 for(let i=0;i<Math.min(6,2+l);i++){const x=-11+(i%3)*5,z=5+Math.floor(i/3)*5;g.cyl(x,.1,z,1.9,1.9,.06,'#f2b632',{n:14});drone(g,x,.5,z)}
 drone(g,-5,h+2.2,-5);drone(g,8,h+6+l,-7);g.box(9,0,7,6,2.6,7,'#2f6fc4').box(9,0,10.6,3,2,.2,'#46555c')};
const oilTerminal=(g,l)=>{g.box(0,0,0,30,.1,30,'#a7afae');
 for(const[x,z]of[[-9,-8],[-1,-8]])g.cyl(x,.1,z,3.6,3.6,4+l*.4,'#e9e4d8',{n:16}).cyl(x,4.1+l*.4,z,3.7,.4,1,'#e2542c',{n:16});
 for(let i=0;i<Math.min(3,1+Math.floor(l/2));i++){const x=6+i*3.2,h=11+l-i*1.6;g.cyl(x,.1,-7,1.1,1.1,h,'#cfd6d8',{n:10}).cyl(x,h*.45,-7,1.3,1.3,.3,'#46555c',{n:10}).cyl(x,h*.8,-7,1.3,1.3,.3,'#46555c',{n:10}).cyl(x,h+.1,-7,1.1,.3,.8,'#8b979a',{n:10})}
 for(const[x,z]of[[-8,4],[-1,4]])g.ball(x,3.4,z,3,'#f7f7f3',{n:12}).cyl(x,.1,z,1.4,1.4,1.2,'#7d8b8f',{n:8});
 for(const z of[-2,-.8])g.box(1,1.4,z,24,.35,.35,'#f2b632');for(const x of[-10,-4,2,8,12])g.box(x,0,-1.4,.25,1.4,1.8,'#7d8b8f');
 g.box(8,0,6,7,3,5,'#1c6e8c').win(8,.6,6,7,2,5,3,1,2).cyl(12,.1,11,.35,.25,12+l,'#9aa5a6',{n:8}).cyl(12,12.1+l,11,.5,0,1.6,'#ff8a2a',{n:8,m:'light'});
 g.box(-6,.1,11.5,12,.5,3,'#8a6a45');for(const x of[-10,-6,-2])g.cyl(x,.6,11.5,.3,.3,1,'#2f3b40',{n:6})};
Object.assign(B,{foodp:works('#eee6d4','#3fa765','food'),furnw:works('#d39a6a','#8b5f3d','furn'),glassw:works('#cfe3e8','#2aa6a0','glass',1),mill:works('#9aa5a6','#6d5140','steel',1),refin:works('#e9e4d8','#d9447a','plastic',1),
 dronef:droneWorks,oilgas:oilTerminal,
 machf:plant('#e8c9a0','#e2542c','mach'),elecf:plant('#dbe6ea','#2f86d6','elec'),carf:plant('#d8d4ea','#8a56c9','car')});

/* what surrounds a building on its lot: paving and a path for shops and offices, a fence for industry */
function lotDetails(g:Geo,cat:string,size:number,seed:number){const half=size/2-.45,walls=g.walls.slice();if(!walls.length)return;
 const x0=Math.max(-half,Math.min(...walls.map(w=>w[0]-w[2]/2))-1.1),x1=Math.min(half,Math.max(...walls.map(w=>w[0]+w[2]/2))+1.1),
  z0=Math.max(-half,Math.min(...walls.map(w=>w[1]-w[3]/2))-1.1),z1=Math.min(half,Math.max(...walls.map(w=>w[1]+w[3]/2))+1.1);
 const clear=(x:number,z:number)=>!walls.some(w=>Math.abs(x-w[0])<w[2]/2+.9&&Math.abs(z-w[1])<w[3]/2+.9);
 if(cat==='Commercial'||cat==='Office'){
  g.tex(SF.paving,g=>{g.box((x0+x1)/2,0,(z0+z1)/2,x1-x0,.045,z1-z0,'#d9d3c6');if(half-z1>.3)g.box(0,0,(z1+half)/2,2.6,.05,half-z1+.2,'#efe3c4')});
  /* parking bays beside the building, where the lot has room */
  if(half-x1>3.2){const w=Math.min(4,half-x1-.3),x=x1+.2+w/2;g.tex(SF.asphalt,g=>g.box(x,0,0,w,.05,size*.55,'#565c60'));for(let i=0;i<=4;i++)g.box(x,.055,-size*.26+i*size*.13,w-.5,.01,.12,'#e8e6de')}
  /* a low clipped hedge round the lot, open at the front */
  const n=Math.round(half*2/1.6),step=half*2/n;for(let i=0;i<n;i++){const t=-half+step*(i+.5);for(const[x,z,along]of[[-half,t,0],[half,t,0],[t,-half,1],[t,half,1]])
   if(clear(x,z)&&!(z===half&&Math.abs(x)<2.2))g.box(x,0,z,along?step:.34,.36,along?.34:step,(i+seed)&1?'#3d8a45':'#418f49',{t:along?1:.8,tz:along?.8:1})}}
 else if(cat==='Industry'){for(let t=-half;t<=half+.01;t+=2.4)for(const[x,z]of[[-half,t],[half,t],[t,-half],[t,half]])if(clear(x,z)&&!(z===half&&Math.abs(x)<2.6))
   {g.box(x,0,z,.2,.9,.2,'#7d8b8f');if(z===t){if(t+2.4<=half+.01)g.box(x,.55,z+1.2,.07,.1,2.4,'#9aa5a6')}else if(t+2.4<=half+.01&&!(z===half&&Math.abs(x+1.2)<3.6))g.box(x+1.2,.55,z,2.4,.1,.07,'#9aa5a6')}}
}
/* soft darkening where walls meet the ground */
function contactShade(o:Group3,g:Geo){for(const[x,z,w,d]of g.walls){const s=blob(w,d);s.scale.set(w*1.6+1,1,d*1.6+1);s.position.set(x,.07,z);o.add(s)}}
