/* ---------- MODELS: every object is merged into at most 3 meshes (solid, glass, light) ---------- */
const HI=()=>S.set.hi??!matchMedia('(pointer:coarse)').matches;
const _v=new THREE.Vector3,_c=new THREE.Color,_m=new THREE.Matrix4,_q=new THREE.Quaternion,_e=new THREE.Euler;
/* colours that get a surface texture in the shader */
const SURF:Record<string,number>={};
const surfOf=(type:number,...cols:string[])=>{for(const c of cols)SURF[c]=type};
surfOf(SF.asphalt,'#565c60','#636a6e','#a99f8d');
surfOf(SF.paving,'#d9d3c6','#efe3c4','#d8d2c4');
surfOf(SF.concrete,'#bdb9ab','#b7bdbb','#9aa5a6','#a7afae','#c3beb2');
surfOf(SF.brick,'#c86f4a','#b9674e','#d39a6a','#9a6b50','#87634f','#a5785c');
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

const LEAFY=new Set(['oak','maple','pine','bush','palm','blossom']);
class Geo{
 b:Record<string,[number[],number[],number[],number[]]>; m:Mat4; st:Mat4[]; surf=0; walls:number[][]=[]; pn:number[]=[]; vents:number[][]=[]; sea=false; solids:number[][]=[];
 constructor(){this.b={solid:[[],[],[],[]],glass:[[],[],[],[]],light:[[],[],[],[]],metal:[[],[],[],[]]};this.m=new THREE.Matrix4;this.st=[]}
 /** run f with every solid face given one surface texture */
 tex(type:number,f:(g:Geo)=>void){const was=this.surf;this.surf=type;f(this);this.surf=was;return this}
 /** one sheet of window glass, corners anticlockwise from bottom left. A single window keeps its half size in (a,b);
     a curtain wall (SF.grid) keeps its cell size there, and the shader draws every pane in it. */
 pane(p:P3[],u0:number,v0:number,u1:number,v1:number,a:number,b:number,col:string,kind=SF.pane){const was=this.surf;this.surf=kind;const n=this.b.glass[0].length/3*4;while(this.pn.length<n)this.pn.push(0);
  this.quad(p[0],p[1],p[2],p[3],col,'glass');for(const[u,v]of[[u0,v0],[u1,v0],[u1,v1],[u0,v0],[u1,v1],[u0,v1]])this.pn.push(u,v,a,b);this.surf=was;return this}
 /** place a Python-made mesh; `tint` colours the parts marked for it */
 add(name:string,x=0,y=0,z=0,ry=0,s=1,tint?:string){const d=meshData(name);this.at(x,y,z,ry,()=>{const e=this.m.elements,k=1/Math.hypot(e[0],e[1],e[2]);_c.set(tint||'#ffffff');const tr=_c.r,tg=_c.g,tb=_c.b;
  for(const mat in d){const{P,N,C,T}=d[mat],o=this.b[mat];for(let i=0;i<T.length;i++){const j=i*3,px=P[j],py=P[j+1],pz=P[j+2],nx=N[j],ny=N[j+1],nz=N[j+2],t=T[i]&&!!tint;
   o[0].push(e[0]*px+e[4]*py+e[8]*pz+e[12],e[1]*px+e[5]*py+e[9]*pz+e[13],e[2]*px+e[6]*py+e[10]*pz+e[14]);
   o[1].push((e[0]*nx+e[4]*ny+e[8]*nz)*k,(e[1]*nx+e[5]*ny+e[9]*nz)*k,(e[2]*nx+e[6]*ny+e[10]*nz)*k);
   o[2].push(t?C[j]*tr:C[j],t?C[j+1]*tg:C[j+1],t?C[j+2]*tb:C[j+2]);o[3].push(LEAFY.has(name)?SF.leaf:0)}}},s);return this}
 at(x,y,z,ry,f,s=1){this.st.push(this.m.clone());this.m.multiply(_m.compose(new THREE.Vector3(x,y,z),_q.setFromEuler(_e.set(0,ry,0)),new THREE.Vector3(s,s,s)));f(this);this.m.copy(this.st.pop());return this}
 tri(a:P3,b:P3,c:P3,col:string,m:MatKey='solid'){const[P,N,C,S_]=this.b[m];_c.set(col);
  _v.set(a[0],a[1],a[2]).applyMatrix4(this.m);const ax=_v.x,ay=_v.y,az=_v.z;_v.set(b[0],b[1],b[2]).applyMatrix4(this.m);const bx=_v.x,by=_v.y,bz=_v.z;_v.set(c[0],c[1],c[2]).applyMatrix4(this.m);const cx=_v.x,cy=_v.y,cz=_v.z;
  const ux=cx-bx,uy=cy-by,uz=cz-bz,vx=ax-bx,vy=ay-by,vz=az-bz;let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  const f=this.surf||SURF[col]||0;P.push(ax,ay,az,bx,by,bz,cx,cy,cz);for(let i=0;i<3;i++){N.push(nx,ny,nz);C.push(_c.r,_c.g,_c.b);S_.push(f)}return this}
 quad(a:P3,b:P3,c:P3,d:P3,col:string,m?:MatKey){return this.tri(a,b,c,col,m).tri(a,c,d,col,m)}
 /* box standing on y. t / tz shrink its top */
 box(x:number,y:number,z:number,w:number,h:number,d:number,col:string,o:{t?:number;tz?:number;m?:MatKey;top?:string;bot?:number}={}){if(h>=2&&w>=3&&d>=3){this.foot(x,y,z,w,d);if(!o.t&&!o.m)this.solids.push([x,y,z,w,h,d,this.st.length])}const X=w/2,Z=d/2,T=X*(o.t??1),U=Z*(o.tz??o.t??1),Y=y+h,m=o.m;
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
 /* windows on all four walls of a box. The glass snaps to the wall it was meant for, so it is never buried inside it. */
 win(x:number,y:number,z:number,w:number,h:number,d:number,nx:number,ny:number,nz:number,o:{fx?:number;fy?:number;c?:string[];frame?:string|null}={}){
  const fx=o.fx||.62,fy=o.fy||.6,fc=o.frame||'#4a5358',on=this.solids.filter(b=>b[6]===this.st.length&&y+h/2>=b[1]&&y+h/2<=b[1]+b[4]&&Math.abs(b[0]-x)<.01&&Math.abs(b[2]-z)<.01&&b[3]>=w-.01&&b[5]>=d-.01&&b[3]-w<1.4&&b[5]-d<1.4).pop();
  const X=(on?on[3]:w)/2+.05,Z=(on?on[5]:d)/2+.05,H=h/ny*fy/2;
  for(let j=0;j<ny;j++){const Y=y+h*(j+.5)/ny;
   for(let f=0;f<4;f++){const side=f%2,n=side?nz:nx,L=side?d:w,q=L/n*fx/2,out=side?X:Z,[tx,tz,ox,oz]=[[1,0,0,1],[0,-1,1,0],[-1,0,0,-1],[0,1,-1,0]][f];
    for(let i=0;i<n;i++){const c=-L/2+L*(i+.5)/n,k=(u:number,v:number)=>[x+tx*(c+u)+ox*out,Y+v,z+tz*(c+u)+oz*out];
     this.pane([k(-q,-H),k(q,-H),k(q,H),k(-q,H)],-q,-H,q,H,q,H,fc);
     if(o.frame!==null)this.box(x+tx*c+ox*(out+.03),Y-H-.13,z+tz*c+oz*(out+.03),side?.2:q*2+.2,.12,side?q*2+.2:.2,'#b9b5aa',{bot:1})}}}
  return this}
 geoms(){const o:Record<string,Geom3>={};for(const k in this.b){const[P,N,C,S_]=this.b[k];if(!P.length)continue;const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('surf',new THREE.Float32BufferAttribute(S_,1));if(k==='glass'){while(this.pn.length<S_.length*4)this.pn.push(0);g.setAttribute('pane',new THREE.Float32BufferAttribute(this.pn,4))}o[k]=g}return o}
 mesh(cast=true,recv=true):Group3{const g=new THREE.Group,q=this.geoms();for(const k in q){const m=new THREE.Mesh(q[k],MAT[k]);m.castShadow=cast&&k!=='light';m.receiveShadow=recv&&(k==='solid'||k==='metal');g.add(m)}return g}}
const free=o=>{o.traverse(c=>{if(c.geometry&&!c.geometry.keep)c.geometry.dispose();if(c.isInstancedMesh)c.dispose()});o.parent&&o.parent.remove(o)};

const CCOL=['#b04a30','#2f618f','#bf8c34','#41775a','#6b5145','#cbc6b8','#8a343a','#357b7a'];
const pick=(a,i)=>a[((i%a.length)+a.length)%a.length];
const P:Record<string,Function>={ // small props
 tree(g,x,z,s=1){g.add((x*7+z*3|0)&1?'maple':'oak',x,0,z,x+z,s)},
 pine(g,x,z,s=1){g.add('pine',x,0,z,x,s)},
 bush(g,x,z,s=1){g.add('bush',x,0,z,x*3+z,s*1.25)},
 planter(g,x,z,w=2,d=.9){g.box(x,0,z,w,.5,d,'#efe7d8').box(x,.5,z,w*.85,.35,d*.7,'#5b7a41')},
 cont(g,x,y,z,c,ry=0,L=6){g.at(x,y,z,ry,g=>{const e=new THREE.Color(c).multiplyScalar(.6).getStyle();g.tex(SF.ribbed,g=>g.box(0,.1,0,2.26,2.2,L-.24,c));
  for(const q of[-1,1]){g.box(0,0,q*(L/2-.06),2.34,.14,.14,e).box(0,2.28,q*(L/2-.06),2.34,.14,.14,e);for(const s of[-1,1])g.box(s*1.1,0,q*(L/2-.06),.14,2.42,.14,e)}for(const s of[-.45,.45])g.box(s,.25,L/2-.08,.06,1.9,.05,'#dfe3e4')})},
 stack(g,x,z,nx,nz,h,seed,L=6){let q=seed;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){q=(q*7+3+i*5+j*11)%97;const n=Math.max(1,Math.min(h,1+q%h+(i+j)%2));for(let k=0;k<n;k++)P.cont(g,x+i*2.7,k*2.45,z+j*(L+.7),pick(CCOL,q+k*3),0,L)}},
 flag(g,x,z,h,c){g.cyl(x,0,z,.12,.08,h,'#dfe5e6',{n:5});/* cloth in seven strips; the fraction in `surf` says how far each edge is from the pole */
  const N=7,S_=g.b.solid[3];for(let i=0;i<N;i++){const a=i/N,b=(i+1)/N,X=(t:number)=>x+.08+t*2.1,y0=h-1.4,y1=h-.2,put=(q:number[])=>{const n=S_.length;q.forEach((t,j)=>S_[n-6+j]=SF.cloth+t*.45)};
   g.quad([X(a),y0,z],[X(b),y0,z],[X(b),y1,z],[X(a),y1,z],c);put([a,b,b,a,b,a]);g.quad([X(b),y0,z],[X(a),y0,z],[X(a),y1,z],[X(b),y1,z],c);put([b,a,a,b,a,b])}},
 tank(g,x,y,z){g.cyl(x,y+.8,z,1,1,1.6,'#b9c4c6',{n:8}).cyl(x,y+2.4,z,1.1,0,.7,'#8b9a9e',{n:8}).box(x,y,z,1.3,.8,1.3,'#7d8b8f')},
 ac(g,x,y,z){g.box(x,y,z,1.4,.8,1.2,'#c9d2d3').cyl(x,y+.8,z,.42,.42,.07,'#3c474d',{n:10}).box(x,y+.25,z+.62,1.1,.3,.05,'#6b767c')},
 /* a flat roof at height y: parapet round the edge and the usual clutter */
 roof(g,x,y,z,w,d,seed,col='#e9e4d8'){const X=w/2-.1,Z=d/2-.1;g.box(x,y,z-Z,w,.34,.2,col).box(x,y,z+Z,w,.34,.2,col).box(x-X,y,z,.2,.34,d-.4,col).box(x+X,y,z,.2,.34,d-.4,col);
  g.tex(SF.concrete,g=>g.box(x,y,z,w-.4,.03,d-.4,'#b4b0a6'));let q=seed*31+7;const r=()=>{q=(q*75+74)%65537;return q/65537};const n=Math.max(2,Math.min(6,w*d/16|0));
  for(let i=0;i<n;i++){const a=x-X+.9+(i+.5)/n*(w-2.4),b=z-Z+1+r()*Math.max(.2,d-2.6),k=r();if(k<.4)P.ac(g,a,y,b);else if(k<.65)g.cyl(a,y,b,.2,.2,.7,'#8d979c',{n:8}).cyl(a,y+.7,b,.34,.34,.12,'#6b767c',{n:8});else if(k<.85)g.box(a,y,b,1.3,.16,1,'#59666c').box(a,y+.16,b,1.1,.1,.84,'#86bccf',{m:'glass'});else g.box(a,y,b,.9,.55,.9,'#9aa3a7')}}};
P.wheels=(g,w,zs,r=.36)=>{for(const z of zs)for(const s of[-1,1])g.at(s*w,0,z,1.5708,g=>{const p=[];for(let i=0;i<8;i++){const a=i/8*6.28319;p.push([Math.cos(a)*r,r+Math.sin(a)*r])}g.ext(p,0,.3,'#23282c')})};

const B:Record<string,Function>={
 yard(g,l){g.box(0,0,0,30,.12,30,'#9aa5a6');P.stack(g,-12.6,-10,5,3+(+(l>2)),Math.min(4,1+l),l*3+1);P.stack(g,4,-10,4,3+(+(l>3)),Math.min(4,l),l*5+2);
  const z=6;for(const x of[-14.4,1.4]){g.box(x,0,z-2,.8,10,.8,'#f2b632').box(x,0,z+2,.8,10,.8,'#f2b632').box(x,9.4,z,.9,.8,5,'#f2b632')}g.box(-6.5,10,z,17,1,1.4,'#f2b632').box(-5,8.6,z,1.8,1.6,1.8,'#46555c');P.cont(g,-5,5.4,z,'#e2542c');g.box(-5,7.8,z,.12,1,.12,'#23282c');
  g.box(10,0,11.5,6,3,4,'#e9eef0').win(10,.4,11.5,6,2.4,4,3,1,2)},
 term(g,l){const L=17+l*2;g.box(0,0,0,30,.5,26,'#c3beb2');for(const x of[-9,0,9].slice(0,l>2?3:2)){g.arch(x+(l>2?0:4.5),4,-2,9,3.6,L,'#8fd0e6',{m:'glass',n:8});for(let i=0;i<5;i++)g.arch(x+(l>2?0:4.5),4.05,-2-L/2+L*i/4,9.4,3.9,.4,'#e9eef0',{n:8});for(const s of[-4.4,4.4])for(let i=0;i<4;i++)g.box(x+(l>2?0:4.5)+s,.5,-2-L/2+1+(L-2)*i/3,.5,3.6,.5,'#e9eef0')}
  for(const x of[-6,6]){g.box(x,.5,-2,5,.4,L,'#8b979a');for(let i=0;i<3;i++)P.cont(g,x,.9,-8+i*6.6,pick(CCOL,i+x),0,5)}
  g.box(0,.5,11,16,4,4.4,'#9a6b50').gable(0,4.5,11,17,2.2,5,'#50585c','#9a6b50').win(0,.7,11,15.6,3.4,4.4,7,1,2);g.box(0,.5,11,4,8+l,4.6,'#9a6b50').cyl(0,6.6+l,13.35,1.2,1.2,.1,'#fff',{n:12,m:'light'}).box(0,5.6+l,13.35,2,2,.1,'#fff6dc',{m:'light'});g.box(0,8.5+l,11,4.6,2.6,5.2,'#46555c',{t:.1})},
 port(g,l){g.box(0,0,0,31,.12,31,'#a7afae');for(const x of[-9.6,3]){g.tex(SF.ribbed,g=>g.box(x,0,-9,11.6,4.4,9,'#b9bfbd')).gable(x,4.4,-9,12.4,1.7,9.4,'#64777f','#b9bfbd');for(let i=0;i<3;i++)shutter(g,x-3.6+i*3.6,.1,-4.45,2.4,2.8)}
  P.stack(g,-13,2,4+(+(l>2)),2,Math.min(5,1+l),l+4);P.stack(g,3,2,3+(+(l>3))*2,2,Math.min(4,l),l+7);
  const h=9+l*1.4;g.cyl(12.4,0,-8,1.7,1.3,h,'#f4f1e8',{n:10}).cyl(12.4,h,-8,2,3,1.6,'#6fb3cc',{n:10,m:'glass'}).cyl(12.4,h+1.6,-8,3.2,3,.5,'#8a4a3a',{n:16}).cyl(12.4,h+2.1,-8,.12,.05,4,'#dfe5e6',{n:4}).box(12.4,h+6,-8,.5,.5,.5,'#ff5a4a',{m:'light'})},
};
/* vehicles face +z */
const VM={
 van:g=>{g.add('van')},
 box:g=>{g.add('boxtruck')},
 cab:(g,c)=>{g.add('tractor',0,0,0,0,1,c)},
 semi:g=>{VM.cab(g,'#2f6fc4');g.add('trailer')},
 cont:g=>{VM.cab(g,'#d8432e')},
 exec:g=>{g.add('sedan')},
 hover:g=>{g.box(0,.2,0,1.8,.5,4,'#f7f7f3',{t:.7}).box(0,.7,-.1,1.2,.5,2,'#7cc7e0',{t:.6,m:'glass'}).box(0,0,0,1.5,.2,3.4,'#7fe3ff',{m:'light',bot:1})},
 loco:(g,l=trainEvolutionLevel())=>{
  if(l===1){g.add('engine');return}
  const d=TRAIN_EVOLUTION[l-1],modern=l>=5,maglev=l>=8;
  const body=d.color,trim=d.stripe;
  // Lightweight procedural silhouettes; each tier progressively streamlines.
  if(!maglev)P.wheels(g,.9,[-2.55,2.55],.43);
  g.box(0,.85,0,2.45,1.5,6.5,body);
  g.box(0,1.82,-.5,2.28,.65,modern?4.6:4.1,body);
  g.box(0,2.15,-.8,2.06,.15,3.8,modern?'#e3edf1':'#3b515a');
  g.box(0,1.2,-2.8,2.48,.21,.35,trim);
  for(const side of[-1,1]){
   g.box(side*1.238,1.02,0,.05,.2,5.8,trim);
   g.box(side*1.15,1.74,-1.25,.05,.35,1.55,'#24495e',{m:'glass'});
   if(l>=3)g.box(side*1.235,.45,0,.045,.13,5.9,trim);
   if(maglev)g.box(side*1.18,.3,0,.2,.17,6.6,'#4fe5ef',{m:'light'});
  }
  if(modern){
   // Three tapering segments form the distinctive bullet-train front.
   g.box(0,.92,2.92,2.05,1.12,1.28,body);
   g.box(0,.74,3.72,1.45,.78,.85,body);
   g.box(0,.59,4.25,.84,.46,.52,body);
   g.box(0,1.54,2.95,1.72,.35,.09,'#276685',{m:'glass'});
   g.box(0,.8,4.52,.58,.11,.07,trim,{m:'light'});
   if(l>=7)g.box(0,2.3,-1.2,1.25,.12,3.5,trim);
  }else{
   g.box(0,1.45,3.18,2.28,.74,.23,'#334f60',{m:'glass'});
   g.box(0,1,3.45,1.7,.22,.15,trim);
   g.box(0,1.92,-2.5,1.65,.35,.7,'#253948');
  }
  if(l>=3&&l<=7){
   // Pantograph-like lightweight outline for electrified stock.
   for(const x of[-.5,.5])g.box(x,2.3,-1.2,.12,.43,.12,'#586974');
   g.box(0,2.57,-1.2,1.55,.08,.15,'#46535c');
  }
  if(maglev){
   g.box(0,.22,0,2.65,.17,6.9,'#31485e');
   g.box(0,.32,0,2.12,.07,6.4,trim,{m:'light'});
   if(l>=9)g.box(0,2.37,-1.1,1.6,.12,3.8,trim);
   if(l>=10){g.box(0,2.53,-1.1,1.1,.12,3.3,'#bce7ef');g.box(0,.35,-3.1,2.38,.1,.4,'#50e7ff',{m:'light'})}
  }
 },
 wagon:(g,l=trainEvolutionLevel(),cargoColor='#d3e5ec')=>{
  if(l<5){g.box(0,.75,0,2.2,.3,6.6,'#46555c');P.wheels(g,.9,[-2.4,2.4],.42);return}
  const d=TRAIN_EVOLUTION[l-1],maglev=l>=8;
  if(!maglev)P.wheels(g,.9,[-2.4,2.4],.38);
  g.box(0,.82,0,2.26,1.4,6.55,d.color);
  g.box(0,1.6,0,2.1,.23,6.25,'#eff3f2');
  g.box(0,.94,-2.9,2.31,.14,.3,d.stripe);
  for(const side of[-1,1]){
   g.box(side*1.14,.88,0,.06,.2,5.9,d.stripe);
   g.box(side*1.15,1.28,0,.07,.35,3.4,cargoColor);
   if(maglev)g.box(side*1.12,.28,0,.1,.12,6.2,'#4fe5ef',{m:'light'});
  }
  if(maglev)g.box(0,.2,0,2.5,.14,6.7,'#374d60');
 },
 sail:g=>{g.ext([[-.9,.6],[-.5,-.2],[.5,-.2],[.9,.6]],0,4,'#fff').cyl(0,.6,.3,.08,.05,6,'#8a5a3a',{n:4});g.tri([0,6.2,.2],[0,1,.2],[0,1,-2.4],'#fff').tri([0,6.2,.2],[0,1,-2.4],[0,1,.2],'#fff').tri([0,5.4,.5],[0,1,2.2],[0,1,.5],'#e2542c').tri([0,5.4,.5],[0,1,.5],[0,1,2.2],'#e2542c')},
};

/* ---------- industry: raw producers, processors and the three big factories ---------- */
const pile=(g,x,z,r,c)=>g.cyl(x,.1,z,r,0,r*.85,c,{n:9});
const chimney=(g,x,z,h)=>{g.tex(SF.brick,g=>g.cyl(x,.1,z,.62,.44,h,'#8d5a45',{n:12})).cyl(x,h*.9,z,.52,.52,.22,'#9b9184',{n:12}).cyl(x,h+.1,z,.54,.54,.3,'#4a4d4e',{n:12}).box(x,0,z,1.6,.5,1.6,'#a7afae');_v.set(x,h+.5,z).applyMatrix4(g.m);g.vents.push([_v.x,_v.y,_v.z])};
/* a sawtooth roof: sheet metal slopes with glass facing the light */
const saw=(g,x,y,z,w,d,n,c)=>{const s=w/n;for(let i=0;i<n;i++){const a=x-w/2+i*s;g.tex(SF.ribbed,g=>g.ext([[a,y],[a+s,y],[a+s,y+1.8]],z,d,c,{end:'#b8b4a8'}));
 g.pane([[a+s+.04,y+.35,z+d/2-.3],[a+s+.04,y+.35,z-d/2+.3],[a+s+.04,y+1.6,z-d/2+.3],[a+s+.04,y+1.6,z+d/2-.3]],0,.6,d-.6,1.85,1.1,2,'#5f7680',SF.grid)}};
const goodsStack=(g,x,z,n,c)=>{for(let i=0;i<n;i++)g.box(x+(i%3)*1.25,.1+Math.floor(i/3)*.9,z,1,.8,1,c).box(x+(i%3)*1.25,.45+Math.floor(i/3)*.9,z,1.04,.14,1.04,'#fff')};
Object.assign(B,{
 farm(g,l){g.box(0,0,0,13.6,.14,13.6,'#8a6a45');for(let i=0;i<7;i++)g.box(-2,.14,-5.4+i*1.5,8.4,.3+l*.07,.75,i%2?'#e3b93c':'#c9a22c');g.box(4.6,0,-4,3.6,2.6,4,'#c0492f').gable(4.6,2.6,-4,4.2,1.8,4.6,'#5a4a4f','#c0492f').box(4.6,0,-1.95,1.2,1.6,.12,'#fff');for(let i=0;i<Math.min(3,1+(l>2?2:l>1?1:0));i++){g.cyl(4.6,0,.8+i*2.3,1,1,3.4+l*.3,'#dce4e2',{n:12}).cyl(4.6,3.4+l*.3,.8+i*2.3,1.05,0,.9,'#8b979a',{n:12})}},
 timber(g,l){g.box(0,0,0,13.6,.14,13.6,'#7a8a4f').box(-3,0,-3.5,6,3,4.4,'#9a6a3c').gable(-3,3,-3.5,6.8,1.9,5,'#1f5a3a','#9a6a3c');for(let s=0;s<Math.min(3,l);s++)for(let j=0;j<3;j++)for(let i=0;i<4-j;i++)g.box(-4.6+i*1.1+j*.55,.14+j*.85,1+s*2.1,.95,.85,1.8,j%2?'#a8743f':'#8a5a33').box(-4.6+i*1.1+j*.55,.34+j*.85,1.92+s*2.1,.55,.45,.08,'#e2bd87');for(const[x,z]of[[3,-4.5],[5.2,-1.8],[3.4,1.2],[5.4,4.2],[1.4,-5.4]])P.tree(g,x,z,1.2,'#2f7a46')},
 quarry(g,l){g.box(0,0,0,13.6,.14,13.6,'#c2a873');for(let i=0;i<2+Math.min(3,l);i++)pile(g,-4+(i%3)*3.4,-3.4+Math.floor(i/3)*3.6,2.1,'#e6d29a');g.box(3.2,.1,3.4,4,1,2.6,'#3a4448').box(2.6,1.1,3.4,2.4,1.8,2.2,'#f2b632').box(2.6,1.8,4.55,1.6,.8,.08,'#5b8ea6').box(5.2,2.2,3.4,3,.5,.6,'#f2b632').box(6.3,.7,3.4,.5,1.8,1.2,'#8b979a')},
 mine(g,l){g.box(0,0,0,13.6,.14,13.6,'#8c8578');pile(g,-3,-3,4.2,'#6f645c');pile(g,3.6,-4,3,'#81746a');const h=6+l*.7;for(const x of[-2,2])for(const z of[1.4,4.4])g.box(x,0,z,.4,h,.4,'#c0492f');g.box(0,h,2.9,4.8,.5,3.6,'#c0492f').cyl(0,h+.5,2.9,1.3,1.3,.4,'#3a4448',{n:12}).box(0,0,2.9,2.4,1.8,2,'#46555c');for(let i=0;i<Math.min(4,l);i++)g.box(4.8,.14,1+i*1.6,1.6,.9,1.3,'#3a4448').box(4.8,1.04,1+i*1.6,1.3,.35,1,'#b9674e')},
 well(g,l){g.box(0,0,0,13.6,.14,13.6,'#d3b77c');for(let i=0;i<Math.min(3,1+Math.floor(l/2));i++){const z=-4+i*4;g.box(-3.4,.1,z,4.2,.3,1.6,'#3a4448').box(-3.4,.4,z,.4,3,.4,'#f2b632').box(-3.4,3.4,z,5,.45,.5,'#f2b632').box(-5.8,2.4,z,.7,1.7,.7,'#2f3b40').box(-1,.4,z,1.1,1.4,1.1,'#46555c')}for(const z of[-3.2,3.2])g.cyl(3.6,0,z,2.5,2.5,2.6+l*.35,'#e9e4d8',{n:14}).cyl(3.6,2.6+l*.35,z,2.55,.3,.6,'#c0492f',{n:14})},
});
/* a roller shutter in its frame, facing +z */
const shutter=(g,x,y,z,w,h,c='#8f989b')=>{g.box(x,y,z,w+.3,h+.18,.12,'#4d565a').box(x,y,z+.02,w,h,.1,'#5d6568');for(let i=0;i<9;i++)g.box(x,y+h*i/9,z+.08,w,h/9-.04,.1,c)};
const works=(col,roof,good,chim?:number)=>(g,l)=>{const h=3.4+l*.35;g.box(0,0,0,13.6,.1,13.6,'#bdb9ab').box(-1.4,0,-2,9.4,h,7.6,col).win(-1.4,.9,-2,9.4,h-1.2,7.6,5,1,3);saw(g,-1.4,h,-2,9.4,7.6,3,roof);shutter(g,-3.28,0,1.92,2.4,h-.55);g.box(-1.4,h-.3,-2,9.7,.35,7.9,'#8b8f8e');for(let i=0;i<(chim?Math.min(3,1+Math.floor(l/2)):1);i++)chimney(g,5,-4.6+i*2.6,h+3.2+l*.3);goodsStack(g,-4.6,4.6,Math.min(9,2+l*1.5|0),GOODS[good].c);g.add('boxtruck',3.6,.1,4.2,0,.8)};
const plant=(col,roof,good)=>(g,l)=>{const h=5+l*.6;g.box(0,0,0,30,.1,30,'#bdb9ab').box(-3,0,-4,21,h,15,col).win(-3,3.3,-4,21,h-3.7,15,9,1,6,{fy:.8,fx:.7});saw(g,-3,h,-4,21,15,5,roof);for(let i=0;i<Math.min(4,1+l);i++)chimney(g,11.5,-11+i*3.6,h+4+l*.5);for(let i=0;i<3;i++)shutter(g,-9+i*6,0,3.55,3.4,3);g.box(-3,h-.3,-4,21.3,.35,15.3,'#8b8f8e');for(let i=0;i<Math.min(8,2+l*1.5|0);i++){const x=-11.5+(i%4)*3.6,z=8+Math.floor(i/4)*4;if(good==='car')g.add('sedan',x,.1,z,1.5708,.75,pick(CCOL,i));else goodsStack(g,x-1,z,6,GOODS[good].c)}g.cyl(11,0,7,2.4,2.4,4+l*.4,'#dce4e2',{n:14}).cyl(11,4+l*.4,7,2.5,0,1.2,'#8b979a',{n:14})};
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
Object.assign(B,{foodp:works('#cfc7b4','#7d8f82','food'),furnw:works('#9a6b50','#75675a','furn'),glassw:works('#b9c3c4','#6f8688','glass',1),mill:works('#87634f','#5d5a58','steel',1),refin:works('#bfbcb2','#85797b','plastic',1),
 dronef:droneWorks,oilgas:oilTerminal,
 machf:plant('#a5785c','#7a6a60','mach'),elecf:plant('#c3cacc','#647a8a','elec'),carf:plant('#b9bab8','#6c6f78','car')});

/* what surrounds a building on its lot: paving and a path for shops and offices, a fence for industry */
function lotDetails(g:Geo,cat:string,size:number,seed:number){if(g.sea)return;const half=size/2-.45,walls=g.walls.slice();if(!walls.length)return;
 const x0=Math.max(-half,Math.min(...walls.map(w=>w[0]-w[2]/2))-1.1),x1=Math.min(half,Math.max(...walls.map(w=>w[0]+w[2]/2))+1.1),
  z0=Math.max(-half,Math.min(...walls.map(w=>w[1]-w[3]/2))-1.1),z1=Math.min(half,Math.max(...walls.map(w=>w[1]+w[3]/2))+1.1);
 const clear=(x:number,z:number)=>!walls.some(w=>Math.abs(x-w[0])<w[2]/2+.9&&Math.abs(z-w[1])<w[3]/2+.9);
 if(cat==='Commercial'||cat==='Office'){
  g.tex(SF.paving,g=>{g.box((x0+x1)/2,0,(z0+z1)/2,x1-x0,.045,z1-z0,'#d9d3c6');if(half-z1>.3)g.box(0,0,(z1+half)/2,2.6,.05,half-z1+.2,'#efe3c4')});
  /* parking bays beside the building, where the lot has room */
  if(half-x1>3.2){const w=Math.min(4,half-x1-.3),x=x1+.2+w/2;g.tex(SF.asphalt,g=>g.box(x,0,0,w,.05,size*.55,'#565c60'));for(let i=0;i<=4;i++)g.box(x,.055,-size*.26+i*size*.13,w-.5,.01,.12,'#e8e6de')}
  /* a low clipped hedge round the lot, open at the front */
  const n=Math.round(half*2/1.6),step=half*2/n;for(let i=0;i<n;i++){const t=-half+step*(i+.5);for(const[x,z,along]of[[-half,t,0],[half,t,0],[t,-half,1],[t,half,1]])
   if(clear(x,z)&&!(z===half&&Math.abs(x)<2.2))g.box(x,0,z,along?step:.34,.36,along?.34:step,(i+seed)&1?'#4b6a3a':'#53743f',{t:along?1:.8,tz:along?.8:1})}}
 else if(cat==='Industry'){for(let t=-half;t<=half+.01;t+=2.4)for(const[x,z]of[[-half,t],[half,t],[t,-half],[t,half]])if(clear(x,z)&&!(z===half&&Math.abs(x)<2.6))
   {g.box(x,0,z,.2,.9,.2,'#7d8b8f');if(z===t){if(t+2.4<=half+.01)g.box(x,.55,z+1.2,.07,.1,2.4,'#9aa5a6')}else if(t+2.4<=half+.01&&!(z===half&&Math.abs(x+1.2)<3.6))g.box(x+1.2,.55,z,2.4,.1,.07,'#9aa5a6')}}
}
/* soft darkening where walls meet the ground */
function contactShade(o:Group3,g:Geo){for(const[x,z,w,d]of g.walls){const s=blob(w,d);s.scale.set(w*1.6+1,1,d*1.6+1);s.position.set(x,.07,z);o.add(s)}}
