/* ---------- THE GLOBE: the Map screen. Islands, shipping lanes, your ships, pirates and scanner satellites ---------- */
/* R6B: conservative scene construction budgets; visual-only and never saved.
   Low-power devices receive fewer globe triangles, island tessellation and stars. */
const globeQualityProfile=(width:number,coarse:boolean,reducedMotion:boolean)=>{
 const mobile=width<=760||coarse;
 return {mobile,lat:mobile?48:80,lon:mobile?72:120,
  islandRows:mobile?12:20,islandSegments:mobile?40:72,
  stars:mobile?520:1200,cloudOpacity:mobile?.57:.68,
  animateClouds:!reducedMotion};
};
const globeReduceMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const globeQuality=globeQualityProfile(innerWidth,typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches,globeReduceMotion());
const GR = 10, GL: any = { on: false, sc: null, sel: 1, yaw: 0, pit: .2, tyaw: 0, tpit: .2, d: 1, td: 1, cx: 0, cy: 0, vy: 0, vp: 0, fly: null, spin: 0, lanes: '', ships: new Map };
const onGlobe = (m: number) => { const [a, o] = WHERE[m].map(v => v * Math.PI / 180); return new THREE.Vector3(Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)) };
/* R7A survey is separate from live WHERE/MAPS, routes, cloud saves, and island shader. */
const futureGlobeVector=(id:number)=>{const site=futureWorldSite(id);if(!site)return null;const [x,y,z]=futureWorldCoordinates(site);return new THREE.Vector3(x,y,z)};
/* R7B concept preview: drawn as DOM grid; no land purchase, build actions, or world mesh. */
const ecotechConceptPreview=()=>{
 const gate=ecotechArchitectureGate(),counts=ecotechCounts();
 if(!gate.planningOnly||gate.liveMap)return '';
 const tiles=ECOTECH_PLAN.map((line,r)=>Array.from(line).map((key,c)=>{
  const type=ECOTECH_ZONE_INFO[key as EcoTechZone];
  return `<span class="eco-plot eco-zone-${key}" title="${esc(type.name)}" aria-label="Row ${r+1}, column ${c+1}: ${esc(type.name)}"></span>`;
 }).join('')).join('');
 const legend=(Object.keys(ECOTECH_ZONE_INFO) as EcoTechZone[]).map(k=>`<span class="eco-legend-item"><i class="eco-legend-swatch eco-zone-${k}" aria-hidden="true"></i>${esc(ECOTECH_ZONE_INFO[k].name)}</span>`).join('');
 const projects=ECOTECH_BUILDINGS.map(b=>{const mesh=ecoAssetSpec(b.id);return `<div class="eco-project"><span class="eco-model-chip" aria-hidden="true">3D prototype</span><b>${esc(b.name)}</b><small>${esc(b.purpose)}</small><small>${mesh?esc(mesh.detail):'Model specification pending'}</small><small>Concept scale: ${mesh?mesh.span+' × '+mesh.span+' footprint · '+mesh.height+' height':'Not specified'}</small><small>Requires: ${esc(b.dependency)}</small><button type="button" class="eco-view-model" data-a="ecoview|${b.id}" aria-label="View 3D concept of ${esc(b.name)}">View 3D model</button></div>`}).join('');
 return `<section class="eco-concept" aria-label="EcoTech Island, non-playable development concept">
 <div class="eco-concept-head"><h4>EcoTech Island — development concept</h4><span>DESIGN ONLY</span></div>
 <p class="note">Illustrative zone plan, not the final buildable plot layout or live game prices.</p>
 <div class="eco-map-grid" role="img" aria-label="8 by 8 EcoTech Island proposed zoning plan">${tiles}</div>
 <div class="eco-zone-legend">${legend}</div>
 <p class="note">Concept footprint: ${counts.total} cells · ${counts.buildable} potential development cells · ${counts.zones.N} nature reserve cells · ${counts.zones.W} water cells. No land is unlocked.</p>
 <h4>Concept buildings · geometry prototypes</h4>
 <div class="eco-viewer" aria-label="3D prototype inspection panel"><div class="eco-viewer-title"><b>3D Asset Inspection</b><span>PREVIEW ONLY</span></div>
 <div id="eco-viewer-stage" class="eco-viewer-stage" role="region" aria-label="EcoTech interactive 3D model preview">Choose a building below to inspect its 3D geometry.</div>
 <div class="eco-viewer-controls" role="group" aria-label="3D preview controls">
 <button type="button" data-a="ecorotate|left" aria-label="Rotate model left">↶</button>
 <button type="button" data-a="ecorotate|right" aria-label="Rotate model right">↷</button>
 <button type="button" data-a="ecorotate|in" aria-label="Zoom in">+</button>
 <button type="button" data-a="ecorotate|out" aria-label="Zoom out">−</button>
 <button type="button" data-a="ecorotate|reset" aria-label="Reset 3D view">Reset</button>
 <button type="button" data-a="ecoclose" aria-label="Close 3D preview">Close</button>
 </div><p class="note">Drag horizontally to rotate. Zoom with controls or mouse wheel. Preview does not buy, place, sell or save buildings.</p></div>
 <div class="eco-project-grid">${projects}</div>
 <p class="note">Eight procedural 3D geometry prototypes are defined but are not loaded into the playable world. Select View 3D model to open a temporary interactive preview; it is not placed in the playable world. Economy, power balancing, environmental impact, Cloud Save and Diamonds need separate approval and validation.</p>
 </section>`;
};
const futureWorldOverview=()=>{
 const sites=FUTURE_WORLD_SITES.map(site=>`<button type="button" class="future-world-site" data-a="future|${site.id}" aria-label="Preview planned Region ${site.id}, ${esc(site.name)}. Unavailable"><span class="future-site-number">${site.id}</span><span><b>${esc(site.name)}</b><small>${esc(site.category)} · ${esc(site.biome)}</small></span><span class="future-site-lock" aria-hidden="true">◇</span></button>`).join('');
 const selected=futureWorldSite(GL.futureSel);
 return `<section class="future-world-roadmap" aria-label="Future world survey, planning only">
 <div class="future-world-title"><div><h3>Future world survey</h3><p>8 proposed sites · planning only</p></div><span>LOCKED</span></div>
 <p class="note">Tap a survey marker to inspect its position. No land purchase, expedition, new buildings or Cloud Save changes are available.</p>
 ${selected?`<div class="future-world-preview" role="status"><b>Survey ${selected.id}: ${esc(selected.name)}</b><span>${esc(selected.category)} · ${esc(selected.biome)}</span><small>Preview location only. Gameplay unavailable.</small></div>`:''}
 ${selected?.id===17?ecotechConceptPreview():''}
 <div class="future-world-grid">${sites}</div>
 <p class="note">Region 18 remains NO GO. Regions 1–16 are unaffected.</p>
 </section>`;
};

const NOISE3 = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fbm(vec3 p){return n3(p)*.5+n3(p*2.1)*.27+n3(p*4.3)*.15+n3(p*8.7)*.08;}`;
/* the same kind of noise for shaping islands */
const _h = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v) };
const n2 = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (_h(i, j) * (1 - a) + _h(i + 1, j) * a) * (1 - b) + (_h(i, j + 1) * (1 - a) + _h(i + 1, j + 1) * a) * b };

/** One island: terrain wrapped on the sphere, with a miniature of what it is known for. */
function islandMesh(m: number) {
  const up = onGlobe(m), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up), o = new THREE.Group, T = THEME[m];
  const N = globeQuality.islandRows, K = globeQuality.islandSegments, P1: number[] = [], C1: number[] = [], I: number[] = [], R = LAND(m), digK: Record<number, string> = { 12: 'digco', 13: 'digba', 14: 'digau', 15: 'digre', 16: 'digdi' };
  const peak = m === 7 ? .5 : m === 6 ? .2 : m === 8 ? .1 : m === 9 ? .34 : m === 10 ? .03 : m === 14 ? .45 : m === 16 ? .38 : m > 11 ? .22 : .07, sand = new THREE.Color(T.s), grass = new THREE.Color(T.g).multiplyScalar(.82), rock = new THREE.Color('#6f675e'), snow = new THREE.Color('#e9edf0'), shore = new THREE.Color('#e8d7aa'), c = new THREE.Color;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) {
    const t = (j % K) / K * 6.28319, edge = R * (.78 + .34 * n2(Math.cos(t) * 1.6 + m * 9, Math.sin(t) * 1.6 + 4) + .1 * n2(Math.cos(t) * 5 + m, Math.sin(t) * 5)), k = i / N * 1.12, r = edge * k, x = Math.cos(t) * r, z = Math.sin(t) * r;
    const inland = Math.max(0, 1 - k), hill = n2(x * 2.6 + m * 7, z * 2.6) * .65 + n2(x * 6 + 3, z * 6 + m) * .35, ridge = Math.pow(Math.max(0, hill - .25), 1.3);
    const h = k >= 1 ? -.06 * (k - 1) / .12 - .004 : Math.min(.05, inland * .34) + ridge * peak * Math.min(1, inland * 2.4) * 2;
    const a = r / GR, v = new THREE.Vector3(Math.cos(t) * Math.sin(a), Math.cos(a), Math.sin(t) * Math.sin(a)).multiplyScalar(GR + h).applyQuaternion(q); P1.push(v.x, v.y, v.z);
    const speck = .86 + .28 * n2(x * 14, z * 14 + m); c.copy(sand).lerp(grass, Math.min(1, Math.max(0, (inland - .09) * 14))); if(k>=.94&&k<1.03)c.lerp(shore,.32); if (h > .16) c.lerp(rock, Math.min(1, (h - .16) * 9)); if (m === 7 && h > .4) c.lerp(snow, Math.min(1, (h - .4) * 9)); if (m === 8 || m === 10) c.lerp(sand, .65); if (m === 9) c.lerp(rock, .3); C1.push(c.r * speck, c.g * speck, c.b * speck);
    if (i < N && j < K) { const e = i * (K + 1) + j, f = e + K + 1; I.push(e, e + 1, f, e + 1, f + 1, f) }
  }
  const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute(P1, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C1, 3)); g.setIndex(I); g.computeVertexNormals();
  // Emphasize the shoreline without an extra mesh or additional draw call.
  o.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  // the models from the game, shrunk to fit
  const w = new Geo, put = (x: number, z: number, f: (g: Geo) => void, s = 1, ry = 0) => w.at(x, 0, z, ry, f, s), wood = (n: number, r0: number, r1: number, s = 1.7) => { for (let i = 0; i < n; i++) { const a = i * 2.4, r = r0 + (r1 - r0) * ((i * 7 % 11) / 11); P.tree(w, Math.cos(a) * r, Math.sin(a) * r, s * (.8 + i % 3 * .15)) } };
  if (m === 1) { put(0, 0, g => B.off2(g, 2, 1)); put(14, 4, g => B.shop3(g, 3, 0)); put(-13, 5, g => B.off1(g, 3, 2)); put(1, 15, g => B.shop2(g, 2, 1)); put(-3, -15, g => B.off1(g, 4, 0)); wood(14, 20, 29) }
  if (m === 2) { put(-9, -4, g => B.mill(g, 4, 0)); put(9, -6, g => B.foodp(g, 3, 1)); put(0, 13, g => B.ware(g, 3, 1)); put(17, 9, g => B.glassw(g, 3, 1)); wood(7, 22, 28) }
  if (m === 3) { put(0, 0, g => B.off3(g, 3)); put(-20, 6, g => B.off2(g, 4, 1)); put(18, 10, g => B.off2(g, 3, 2)); put(8, -20, g => B.shop3(g, 4, 1)); put(-10, -19, g => B.off2(g, 2, 3)); wood(8, 27, 33) }
  if (m === 4) { put(0, -6, g => B.port(g, 4), .8); put(0, 17, g => { P.stack(g, -12, -4, 8, 1, 4, 3) }); for (const x of [-12, 12]) { w.box(x, 0, 23, 5, 11, 1, '#b04a30').box(x, 11, 24, 1.4, 1.2, 18, '#b04a30') } wood(7, 22, 28) }
  if (m === 5) { put(0, -2, g => HQ[3](g), .85); put(-21, 8, g => B.off2(g, 5, 1)); put(21, 6, g => B.off2(g, 5, 3)); put(7, 23, g => B.off2(g, 3, 1)); put(-9, 22, g => B.off2(g, 4, 5)); wood(8, 28, 34) }
  if (m === 6) { wood(42, 3, 27, 2.3); put(-2, 3, g => B.timber(g, 3, 0)) }
  if (m === 7) { put(12, 14, g => B.mine(g, 4, 0), .9); put(-14, 13, g => B.mine(g, 3, 0), .8); for (let i = 0; i < 16; i++) { const a = i * .39; P.pine(w, Math.cos(a) * 25, Math.sin(a) * 25, 2) } }
  if (m === 8) { put(-9, 0, g => B.well(g, 5, 0)); put(10, -6, g => B.well(g, 3, 0)); put(5, 13, g => { lattice(g, 0, 0, 0, 16, 5, 1.4, 4, '#4d565a', .4, .2) }); for (let i = 0; i < 6; i++) w.add('palm', Math.cos(i * 1.05) * 24, 0, Math.sin(i * 1.05) * 24, i, 2) }
  if (m === 9) { put(-9, -2, g => B.digcu(g, 5, 0)); put(10, 6, g => B.digcu(g, 3, 1)); put(2, -16, g => B.digcu(g, 2, 1)); wood(7, 22, 27) }
  if (m === 10) { put(-9, 0, g => B.digli(g, 5, 0)); put(8, 4, g => B.digli(g, 4, 1)); put(0, -16, g => B.digli(g, 3, 1)); put(1, 17, g => B.digli(g, 3, 2)) }
  if (m === 11) { put(0, 0, g => B.ware(g, 3, 1)); wood(6, 8, 13, 1.4); for (const [x, z] of [[-34, -30], [6, -44], [42, -24]]) put(x, z, g => B.rig(g, 3, 1), .8) }
  if (digK[m]) { put(-9, 0, g => B[digK[m]](g, 5, 0)); put(9, 5, g => B[digK[m]](g, 3, 1)); put(1, -16, g => B[digK[m]](g, 2, 2)); for (let i = 0; i < 9; i++) { const a = i * .7, q = 22 + i % 3 * 1.5; m === 16 || m === 14 ? P.pine(w, Math.cos(a) * q, Math.sin(a) * q, 1.9) : P.tree(w, Math.cos(a) * q, Math.sin(a) * q, 1.5) } }
  const s = w.mesh(false, false); s.scale.setScalar(.031); s.position.copy(up).multiplyScalar(GR + .035); s.quaternion.copy(q); o.add(s);
  return o;
}

const _lanes = new Map<string, any[]>;
/** A shipping lane from one island's shore to the other's. It starts as the shortest way and is pushed out round every island in between. */
function lanePoints(a: number, b: number, n = 64) {
  const key = Math.min(a, b) + '-' + Math.max(a, b), have_ = _lanes.get(key); if (have_) return a < b ? have_ : have_.slice().reverse(); if (a > b) return lanePoints(b, a, n), _lanes.get(key).slice().reverse();
  const u = onGlobe(a), v = onGlobe(b), w = u.angleTo(v), s = Math.sin(w), side = new THREE.Vector3().crossVectors(u, v).normalize(), ca = shoreOf(a) / w, cb = shoreOf(b) / w;
  const isl = Object.keys(WHERE).map(Number).map(m => [onGlobe(m), shoreOf(m) + .012] as [any, number]);
  const p = Array.from({ length: n + 1 }, (_, i) => { const k = ca + (1 - ca - cb) * i / n; return u.clone().multiplyScalar(Math.sin((1 - k) * w) / s).addScaledVector(v, Math.sin(k * w) / s).addScaledVector(side, Math.sin(i / n * Math.PI) * .012).normalize() });
  const clear_ = () => { for (let i = 1; i < n; i++) for (const [o, r] of isl) { const d = p[i].angleTo(o); if (d < r) { const t = p[i].clone().addScaledVector(o, -p[i].dot(o)).normalize(); p[i].copy(o).multiplyScalar(Math.cos(r)).addScaledVector(t, Math.sin(r)) } } };
  for (let k = 0; k < 160; k++) { clear_(); const q = p.map(x => x.clone()); for (let i = 1; i < n; i++) p[i].copy(q[i - 1]).add(q[i + 1]).addScaledVector(q[i], .5).normalize() }
  clear_(); for (const q of p) q.setLength(GR + .02); _lanes.set(key, p); return p;
}
const laneMat = (col: string, busy: number) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.time, col: { value: new THREE.Color(col) }, busy: { value: busy } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform float uTime,busy;uniform vec3 col;varying vec2 u;void main(){float d=fract(u.x*2.6-uTime*.5*busy);float a=smoothstep(0.,.12,d)*(1.-smoothstep(.5,.62,d));a*=smoothstep(.5,.2,abs(u.y-.5))*mix(.4,.95,busy);if(a<.02)discard;gl_FragColor=vec4(col,a);\n#include <colorspace_fragment>\n}' });
function lane(a: number, b: number, col: string, busy: number) {
  const p = lanePoints(a, b), P1: number[] = [], V1: number[] = [], I: number[] = []; let L = 0;
  p.forEach((q, i) => { const d = p[Math.min(i + 1, p.length - 1)].clone().sub(p[Math.max(0, i - 1)]), w = d.cross(q).setLength(busy ? .05 : .035); if (i) L += q.distanceTo(p[i - 1]); P1.push(q.x + w.x, q.y + w.y, q.z + w.z, q.x - w.x, q.y - w.y, q.z - w.z); V1.push(L, 0, L, 1); if (i) { const e = i * 2; I.push(e - 2, e - 1, e, e - 1, e + 1, e) } });
  const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute(P1, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V1, 2)); g.setIndex(I); return new THREE.Mesh(g, laneMat(col, busy));
}
/** Lay an object on the sea at a point of a lane, bow forward. */
function sailOn(o: any, pts: any[], k: number, t: number, off = 0) {
  const f = Math.max(0, Math.min(.9999, k)) * (pts.length - 1), i = Math.floor(f), p = pts[i].clone().lerp(pts[i + 1], f - i), up = p.clone().normalize(), d = pts[i + 1].clone().sub(pts[i]).normalize(), side = new THREE.Vector3().crossVectors(up, d).normalize(); d.crossVectors(side, up);
  o.position.copy(p).addScaledVector(side, off).addScaledVector(up, .012 + Math.sin(t * 1.4 + p.x * 3) * .006); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, d)); o.rotateZ(Math.sin(t * 1.1 + p.x) * .05); o.rotateX(Math.sin(t * .9 + p.z) * .03);
}
function smallShip(col: string, pirate = false, kind: ShipKind = 'box') {
  const g = new Geo; if (pirate) { g.ext([[-2.6, 1.6], [-1.5, -1], [1.5, -1], [2.6, 1.6]], 0, 15, '#2a2422').box(0, 1.6, -4.5, 4, 2.4, 4, '#4a2f25').cyl(0, 1.6, 1, .24, .16, 12, '#6b4a33', { n: 6 }).box(0, 1.6, 7.6, .3, .3, 3.4, '#6b4a33'); for (const [y, h, w] of [[4, 5, 8], [9.4, 3.2, 6]]) g.quad([-w / 2, y, 1.4], [w / 2, y, 1.4], [w / 2 - .5, y + h, .9], [-w / 2 + .5, y + h, .9], '#1c1c1e').quad([w / 2, y, 1.4], [-w / 2, y, 1.4], [-w / 2 + .5, y + h, .9], [w / 2 - .5, y + h, .9], '#1c1c1e'); g.box(0, 5.4, 1.35, 1.7, 1.6, .3, '#e8e4da').box(0, 13.6, .4, .1, 1, 2.2, '#b0201c') }
  else vessel(g, 'freight', col, kind);
  const o = g.mesh(false, false), k = new THREE.Group; o.scale.setScalar(pirate ? .034 : .017); k.add(o);
  // the wake
  const w = new THREE.Mesh(new THREE.PlaneGeometry(.26, .9).rotateX(-Math.PI / 2).translate(0, 0, -.62), wakeMat()); k.add(w); return k;
}
let _wake: any = null;
const wakeMat = () => _wake || (_wake = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.time }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime;varying vec2 u;void main(){float k=u.y,x=abs(u.x-.5)*2.,e=mix(.95,.28,k);float a=(1.-smoothstep(0.,.22,abs(x-e)))*k*.8+(1.-smoothstep(0.,e,x))*k*k*.45;gl_FragColor=vec4(.93,.97,1.,a*(.8+.2*sin(k*40.+uTime*9.)));}' }));

function globeBuild() {
  const sc = GL.sc = new THREE.Scene; sc.background = new THREE.Color('#060d18'); sc.environment = scene.environment;
  GL.cam = new THREE.PerspectiveCamera(32, 1, .5, 400);
  GL.sun = new THREE.DirectionalLight('#fff0d8', 3); sc.add(GL.sun, GL.sun.target, new THREE.HemisphereLight('#cfe2ff', '#6f7f8c', 1.15));
  const isles = Object.keys(WHERE).map(m => { const v = onGlobe(+m); return new THREE.Vector4(v.x, v.y, v.z, 1.5) }), close_ = GL.close = { value: 0 }, sunDir = GL.sunDir = { value: new THREE.Vector3(1, 1, 1) };
  const sphereGeometry = new THREE.SphereGeometry(1, globeQuality.lon, globeQuality.lat);
  const sphere = (r: number, frag: string, o: any = {}) => { const m = new THREE.Mesh(sphereGeometry, new THREE.ShaderMaterial({ uniforms: { uTime: U.time, sun: sunDir, close: close_, isles: { value: isles } }, vertexShader: 'uniform vec4 isles[16];varying float near;varying vec3 p,w;void main(){p=normalize(position);near=9.;for(int i=0;i<16;i++)near=min(near,acos(clamp(dot(p,isles[i].xyz),-1.,1.))*10.-isles[i].w);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: `uniform float uTime,close;uniform vec3 sun;varying float near;varying vec3 p,w;${NOISE3}\n${frag}`, ...o })); m.scale.setScalar(r); sc.add(m); return m };
  sphere(GR, `void main(){vec3 n=normalize(p),v=normalize(cameraPosition-w);
    float deep=fbm(n*3.1+4.),shelf=1.-smoothstep(-.35,1.05,near+(n3(n*9.)-.5)*.5);\n    float coast=1.-smoothstep(-.22,.12,near);
    vec3 c=mix(vec3(.012,.085,.19),vec3(.02,.17,.29),smoothstep(.3,.72,deep));c=mix(c,vec3(.05,.4,.45),shelf*.85);c=mix(c,vec3(.55,.72,.68),coast*.44);c=mix(c,vec3(.26,.62,.58),shelf*(1.-coast)*.16);
    vec3 b=vec3(n3(n*60.+uTime*.25),n3(n*60.+17.-uTime*.21),n3(n*60.+31.+uTime*.17))-.5;vec3 m=normalize(n+b*.07);if(close>0.){float r=n3(n*34.)*.55+n3(n*95.)*.45;c*=.8+.4*r;c=mix(c,vec3(.1,.5,.52),shelf*smoothstep(.45,.8,r)*.3);}
    float day=smoothstep(-.18,.3,dot(n,sun)),spec=pow(max(dot(reflect(-sun,m),v),0.),70.);
    c*=.16+1.15*max(dot(m,sun),0.)+.12*day;c+=vec3(1.,.93,.8)*spec*.85*day;
    float ice=smoothstep(.87,.93,abs(n.y)+(fbm(n*7.)-.5)*.17);c=mix(c,vec3(.86,.91,.95)*(.14+.95*max(dot(n,sun),0.)),ice);
    float f=pow(1.-max(dot(n,v),0.),3.2);c=mix(c,vec3(.34,.62,.95)*(.12+.95*day),f*(.8-.35*close));
    gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`);
  GL.clouds = sphere(GR + .55, `void main(){vec3 n=normalize(p);float t=uTime*.004*${globeQuality.animateClouds?1:0},c=cos(t),s=sin(t);vec3 q=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);
    vec3 warp=vec3(n3(q*2.6),n3(q*2.6+9.),n3(q*2.6+21.))*1.4;float d=fbm(q*2.3+warp);if(close>0.)d+=(n3(q*19.+warp)-.5)*.17+(n3(q*47.+warp*2.)-.5)*.1;d=smoothstep(.52,.76,d+.05*abs(n.y))*mix(.12,1.,smoothstep(-.2,1.4,near));
    float lit=.12+1.*max(dot(n,sun)*.9+.1,0.);gl_FragColor=vec4(vec3(lit)*vec3(1.,.99,.97),d*${globeQuality.cloudOpacity});\n#include <colorspace_fragment>\n}`, { transparent: true, depthWrite: false });
  sphere(GR + 1.5, `void main(){vec3 n=normalize(p),v=normalize(cameraPosition-w);float f=pow(max(0.,dot(-n,v)),2.6)*3.2;float day=smoothstep(-.4,.5,dot(n,sun));gl_FragColor=vec4(vec3(.25,.55,1.)*f*day,1.);}`, { side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  { const s: number[] = [], c: number[] = []; for (let i = 0; i < globeQuality.stars; i++) { const z = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - z * z), b = .3 + Math.random() ** 4 * .9; s.push(r * Math.cos(a) * 180, z * 180, r * Math.sin(a) * 180); c.push(b, b * .97, b * (.9 + Math.random() * .25)) } const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute(s, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); sc.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, vertexColors: true, toneMapped: false }))) }
  GL.isle = {}; for (const m of Object.keys(WHERE)) sc.add(GL.isle[m] = islandMesh(+m));
  // unexplored islands lie under a bank of fog
  GL.fog = {}; for (const m of Object.keys(WHERE).map(Number)) if ((MAPS as any)[m].hide) { const u = onGlobe(m), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u), f = new THREE.Group; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 1.5 * Math.sqrt(i / 16), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#dfe8ee', transparent: true, opacity: .85, depthWrite: false })); s.position.set(Math.cos(a) * r, .22 + (i % 3) * .06, Math.sin(a) * r); s.scale.setScalar(1.7 + i % 4 * .25); f.add(s) } f.position.copy(u).multiplyScalar(GR); f.quaternion.copy(q); sc.add(f); GL.fog[m] = f }
  // R7A: lightweight non-playable survey markers, not island meshes.
  GL.futureMarkers=new THREE.Group;
  const futureRingGeo=new THREE.RingGeometry(.16,.23,24);
  const futureRingMat=new THREE.MeshBasicMaterial({color:'#d2b279',side:THREE.DoubleSide,transparent:true,opacity:.8,depthWrite:false,depthTest:true});
  for(const site of FUTURE_WORLD_SITES){
   const u=futureGlobeVector(site.id),ring=new THREE.Mesh(futureRingGeo,futureRingMat);
   ring.position.copy(u).multiplyScalar(GR+.17);
   ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),u);
   ring.userData.siteId=site.id;GL.futureMarkers.add(ring);
  }
  sc.add(GL.futureMarkers);
  GL.lane = new THREE.Group; GL.fleet = new THREE.Group; GL.tags = new THREE.Group; GL.sats = new THREE.Group; sc.add(GL.lane, GL.fleet, GL.tags, GL.sats);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.62, 1.74, 64), new THREE.MeshBasicMaterial({ color: '#ffd23d', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); GL.ring = ring; sc.add(ring);
  const alarm = GL.alarm = new THREE.Mesh(new THREE.RingGeometry(.46, .54, 48), new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); alarm.visible = false; sc.add(alarm);
}

/* ships and lanes: every shipment is drawn where it really is; the company's own ships ply between the open islands */
function voyages() {
  const v: { key: string; a: number; b: number; k: number; col: string; own: number; raid: boolean; kind: ShipKind }[] = [], r = S.sea.raid;
  S.orders.forEach((o, i) => { const a = o.from || 1, b = o.m === a ? (a === 1 ? 6 : 1) : o.m; v.push({ key: 'o' + i + a + b + o.g, a, b, k: 1 - o.left / o.total, col: GOODS[o.g].c, own: 0, raid: !!o.held, kind: kindOfGood(o.g) }) });
  units.filter(u => u.mode === 'ship').slice(0, 8).forEach((u, i) => { const [a, b] = homeTo(i), f = u.t / u.def.t, back = f > .5, hit = !!r && r.kind === 'fleet' && r.key === u.key; v.push({ key: 'u' + u.key + a + b + S.cargo.ship, a: back ? b : a, b: back ? a : b, k: hit ? .5 : (f * 2) % 1, col: CARGO[S.cargo.ship].c, own: 1, raid: hit, kind: kindOfCargo(S.cargo.ship) }) });
  const e = S.exp.trip; if (e && CLOCK.ready) v.push({ key: 'x' + e.m, a: e.from === e.m ? 1 : e.from, b: e.m, k: Math.min(1, (CLOCK.now() - e.at) / (e.end - e.at)), col: '#e8e4da', own: 1, raid: false, kind: 'box' });
  return v;
}
function globeSync(t: number) {
  const v = voyages(), sig = v.map(q => [Math.min(q.a, q.b), Math.max(q.a, q.b)].join()).sort().join('|') + S.maps.join() + birdSig() + S.deep.st + S.exp.known.join();
  if (sig !== GL.lanes) {
    GL.lanes = sig; const wipe = (g: any) => { while (g.children.length) { const c = g.children[0]; free(c) } }; wipe(GL.lane);
    const drawn = new Set<string>; for (const q of v) { const k = Math.min(q.a, q.b) + '-' + Math.max(q.a, q.b); if (!drawn.has(k)) { drawn.add(k); GL.lane.add(lane(q.a, q.b, '#ffe08a', 1)) } }
    for (let i = 1; i < S.maps.length; i++) { const a = S.maps[0], b = S.maps[i], k = Math.min(a, b) + '-' + Math.max(a, b); if (!drawn.has(k)) { drawn.add(k); GL.lane.add(lane(a, b, '#cfe6f2', 0)) } }
    while (GL.tags.children.length) GL.tags.remove(GL.tags.children[0]);
    for (const m of Object.keys(WHERE).map(Number)) { const open_ = S.maps.includes(m), seen_ = known(m); if (GL.fog[m]) { GL.fog[m].visible = !seen_; GL.isle[m].visible = seen_ } const s = sprite('globe' + m + open_ + seen_ + (m === S.map), !seen_ ? ['Unknown island', 'Explore'] : [MAPS[m].n, m === S.map ? 'You are here' : open_ ? 'Open' : fmt(MAPS[m].cost)], open_ ? '#12805a' : seen_ ? '#16343c' : '#6a4a1f', '#fff', .92); s.material = s.material.clone(); s.material.depthTest = false; s.material.transparent = true; s.position.copy(onGlobe(m)).multiplyScalar(GR + 2.25); s.userData.m = m; s.renderOrder = 5; GL.tags.add(s) }
    birdsBuild();
  }
  // move the ships, keeping each one between frames
  const seen = new Set<string>; let hunted: any = null;
  for (const q of v) { seen.add(q.key); let s = GL.ships.get(q.key); if (!s) { s = { o: smallShip(q.col, false, q.kind), pts: lanePoints(q.a, q.b), a: q.a }; GL.ships.set(q.key, s); GL.fleet.add(s.o) } if (s.a !== q.a) { s.pts = lanePoints(q.a, q.b); s.a = q.a } s.k = s.k === undefined || Math.abs(s.k - q.k) > .2 ? q.k : s.k + (q.k - s.k) * .15; sailOn(s.o, s.pts, s.k, t); if (q.raid) hunted = s }
  for (const [k, s] of GL.ships) if (!seen.has(k)) { free(s.o); GL.ships.delete(k) }
  if (hunted) { if (!GL.pirate) { GL.pirate = smallShip('', true); GL.pirate.userData.t = t; GL.fleet.add(GL.pirate); const s = sprite('pirates', ['PIRATES'], '#c0281f', '#fff', .6); s.material = s.material.clone(); s.material.depthTest = false; s.position.set(0, .95, 0); s.renderOrder = 6; GL.pirate.add(s) } const k = Math.min(1, (t - GL.pirate.userData.t) / 3); sailOn(GL.pirate, hunted.pts, hunted.k - .16 * (1 - k) * (1 - k), t, .2 + .5 * (1 - k)); GL.alarm.visible = true; const f = t * .8 % 1; GL.alarm.position.copy(hunted.o.position).multiplyScalar(1.004); GL.alarm.lookAt(hunted.o.position.clone().multiplyScalar(3)); GL.alarm.scale.setScalar(.6 + f * 1.5); GL.alarm.material.opacity = 1 - f }
  else { if (GL.pirate) { free(GL.pirate); GL.pirate = null } GL.alarm.visible = false }
}
function globeStep(dt: number) {
  const t = elapsed, c = GL.cam, f = 1 - Math.exp(-dt * 7);
  if (!ptr.size) { GL.tyaw += GL.vy * dt; GL.tpit += GL.vp * dt; const e = Math.exp(-dt * 3); GL.vy *= e; GL.vp *= e }
  followStep();
  if (GL.fly) { GL.fly.t += dt; const u = onGlobe(GL.fly.m); aimAt(u); GL.td = .1; if (GL.fly.t > .95) { const m = GL.fly.m; GL.fly = null; close(); globeSwitch(); sail(m); return } }
  GL.tpit = Math.max(-1.1, Math.min(1.1, GL.tpit)); GL.td = Math.max(GL.fly ? .1 : .5, Math.min(1.25, GL.td)); GL.yaw += (GL.tyaw - GL.yaw) * f; GL.pit += (GL.tpit - GL.pit) * f; GL.d += (GL.td - GL.d) * (GL.fly ? 1 - Math.exp(-dt * 4) : f);
  // stand back just far enough for the globe to fill the space the panel leaves, and centre it there
  const w = innerWidth, h = innerHeight, box = $('panel') as HTMLElement, wide = w > 760, left = wide && box.offsetWidth ? box.offsetLeft : w, base = !wide && box.offsetHeight ? Math.max(h * .3, box.offsetTop) : h - 60, tan = Math.tan(c.fov * Math.PI / 360);
  const rad = Math.min(left, base - 72) * .5 * (wide ? .97 : 1.12), far = Math.sqrt(100 + (GR * h / 2 / (tan * rad)) ** 2), d = Math.max(12.4, far * GL.d), p = Math.cos(GL.pit);
  const ox = GL.fly ? 0 : w / 2 - left / 2, oy = GL.fly ? 0 : h / 2 - (72 + base) / 2; GL.cx += (ox - GL.cx) * f; GL.cy += (oy - GL.cy) * f; c.aspect = w / h;
  c.position.set(Math.sin(GL.yaw) * p * d, Math.sin(GL.pit) * d, Math.cos(GL.yaw) * p * d); c.lookAt(0, 0, 0);
  c.setViewOffset(w, h, GL.cx, GL.cy, w, h); c.updateMatrixWorld();
  const side = GL.yaw - .85; GL.sunDir.value.set(Math.sin(side) * .82, .5, Math.cos(side) * .82).normalize(); GL.sun.position.copy(GL.sunDir.value).multiplyScalar(60);
  globeSync(t);
  const look = c.position.clone().normalize();
  // name plates keep one size on screen and hang just below their island
  const down = new THREE.Vector3(0, -1, 0).applyQuaternion(c.quaternion), px = 2 * tan / h, plate = (s: any, tall: number) => { const q = c.position.distanceTo(s.getWorldPosition(new THREE.Vector3)) * px * tall / (s.parent.scale.x || 1); s.scale.set(q * 2, q, 1); return q };
  for (const s of GL.tags.children) { const u = onGlobe(s.userData.m), v = u.dot(look), here = s.userData.m === GL.sel; s.material.opacity = Math.max(0, Math.min(1, (v - .35) * 6)) * (GL.fly ? 0 : 1); s.visible = v > .35; const q = plate(s, (wide ? 44 : 33) * (here ? 1.18 : 1)); s.renderOrder = here ? 6 : 5; s.position.copy(u).multiplyScalar(GR + .1).addScaledVector(down, 1.35 + q * .5) }
  // R6A: keep the selected island visible, then hide overlapping labels.
  // O(n²) at most 16 small sprites, without creating DOM or GPU resources each frame.
  const occupied:{x:number;y:number}[]=[];
  const topLimit=wide?86:100,bottomLimit=wide?h-55:Math.min(h-80,box.offsetTop||h-80);
  const labels=GL.tags.children.slice().sort((a:any,b:any)=>Number(b.userData.m===GL.sel)-Number(a.userData.m===GL.sel));
  for(const s of labels){
   if(!s.visible)continue;
   const p=s.position.clone().project(c),x=(p.x+1)*w*.5,y=(1-p.y)*h*.5;
   const selected=s.userData.m===GL.sel;
   if(!selected&&(x<64||x>w-64||y<topLimit||y>bottomLimit||occupied.some(q=>Math.abs(q.x-x)<(wide?150:125)&&Math.abs(q.y-y)<(wide?54:47)))){s.visible=false;continue}
   occupied.push({x,y});
  }
  // Hide R7A markers on the far side or beneath the touch sheet.
  if(GL.futureMarkers)for(const marker of GL.futureMarkers.children){
   const u=futureGlobeVector(marker.userData.siteId),v=u.dot(look);
   const p=marker.position.clone().project(c),x=(p.x+1)*w*.5,y=(1-p.y)*h*.5;
   marker.visible=v>.31&&x>25&&x<w-25&&y>topLimit&&y<bottomLimit;
   marker.scale.setScalar(marker.userData.siteId===GL.futureSel?1.3:1);
  }
  if (GL.pirate) { const s = GL.pirate.children[GL.pirate.children.length - 1]; plate(s, wide ? 40 : 32) }
  GL.ring.position.copy(onGlobe(GL.sel)).multiplyScalar(GR + .05); GL.ring.lookAt(onGlobe(GL.sel).multiplyScalar(40)); GL.ring.scale.setScalar(1 + Math.sin(t * 3) * .03);
  birdsStep(t, dt);
}
/** Turn the globe the short way round until a point faces us. */
function aimAt(u: any) { const y = Math.atan2(u.x, u.z), d = y - GL.tyaw; GL.tyaw += Math.atan2(Math.sin(d), Math.cos(d)); GL.tpit = Math.asin(u.y) + .12; GL.vy = GL.vp = 0 }
function globeRender() { const w = U.wind.value, x = w.x, y = w.y, z = w.z; w.set(0, 0, 0); envLevels(.85); const e = MAT.glass.emissiveIntensity; MAT.glass.emissiveIntensity = 0; R.render(GL.sc, GL.cam); MAT.glass.emissiveIntensity = e; w.set(x, y, z) }
function globeSwitch() {
  const want = playing && !!ui && ui.v === 'map' || !!GL.fly; if (want === GL.on) return;
  GL.on = want; GL.follow = ''; document.body.classList.toggle('globe', want); $('pops').hidden = want;
  if (!want) $('panel').classList.remove('map-peek');
  if (want) { if (!GL.sc) globeBuild(); GL.sel = ui && ui.a ? +ui.a : S.map; const u = onGlobe(GL.sel); GL.yaw = GL.tyaw = Math.atan2(u.x, u.z) - 1.3; GL.pit = .5; GL.d = 1.5; GL.td = innerWidth > 760 ? .92 : .8; aimAt(u); if (S.sea.raid) { const v = voyages().find(q => q.raid); if (v) aimAt(onGlobe(v.a).lerp(onGlobe(v.b), v.k).normalize()) } }
}
/* fingers and mouse on the globe */
function globeDrag(dx: number, dy: number, now = performance.now()) { GL.loose = true; const k = .0046 * GL.d * (innerWidth > 760 ? 1 : 1.5); GL.tyaw -= dx * k; GL.tpit += dy * k; const h = Math.max(.008, Math.min(.05, (now - (GL.at || 0)) / 1000)); GL.at = now; GL.vy = -dx * k / h * .5; GL.vp = dy * k / h * .5; GL.vy = Math.max(-4, Math.min(4, GL.vy)) }
function globeTap(x: number, y: number) {
  let best = 0, bd = 46; const look = GL.cam.position.clone().normalize();
  for (const m of Object.keys(WHERE).map(Number)) for (const h of [GR, GR + 2.25]) { const u = onGlobe(m); if (u.dot(look) < .25) continue; const p = u.multiplyScalar(h).project(GL.cam), d = Math.hypot((p.x + 1) / 2 * innerWidth - x, (1 - p.y) / 2 * innerHeight - y) / (GL.d < .7 ? 1.4 : 1); if (d < bd) { bd = d; best = m } }
  let future=0,fd=Math.min(bd,32);
  if(GL.futureMarkers)for(const marker of GL.futureMarkers.children){
   if(!marker.visible)continue;
   const p=marker.position.clone().project(GL.cam);
   const d=Math.hypot((p.x+1)*innerWidth*.5-x,(1-p.y)*innerHeight*.5-y);
   if(d<fd){fd=d;future=marker.userData.siteId;}
  }
  const b=birdTap(x,y,Math.min(bd,fd));
  if(b)(ACT as any).sat(b);else if(future)(ACT as any).future(future);else if(best)(ACT as any).isle(best);
}

/* ---------- the panel under the globe ---------- */
(LIVE as any).trip = () => S.exp.trip && CLOCK.ready ? dur((S.exp.trip.end - CLOCK.now()) / 1000) : '';
/* the panel for an island nobody has charted yet */
function unknownPage(m: number) {
  const e = S.exp.trip, here = e && e.m === m;
  return { t: 'Unknown island', s: 'Not explored', h: `${raidCard()}${islandChips(m)}<p>Sailors tell of land under the fog here. Send an expedition to find out what lies in its ground.</p>${here ? `<div class="box good"><div class="top"><h3>Expedition at sea</h3><b>${live('trip')}</b></div><p>It sails on while you are away.</p></div>` : e ? '<p class="note">Your expedition ship is busy at another island.</p>' : `<div class="st"><div>Voyage<b>${dur(exploreTime(m) / 1000)}</b></div><div>Cost<b class="num">${fmt(exploreCost(m))}</b></div></div>`}`,
    f: here ? '<button class="b off" data-a="say|The expedition is on its way">On the way</button>' : e ? '<button class="b off" data-a="say|One expedition at a time">Ship is busy</button>' : !CLOCK.ready ? '<button class="b off" data-a="say|Connect to the internet to explore">Needs the server time</button>' : btn('explore|' + m, 'Send expedition', exploreCost(m)) };
}
/* R6A: a searchable, accessible region rail. Read-only; preserve fog and unlock rules. */
const islandChips = (m: number) => {
 const ids=Object.keys(MAPS).map(Number).sort((a,b)=>a-b);
 const owned=ids.filter(id=>S.maps.includes(id)).length;
 const buttons=ids.map(id=>{
  const seen=known(id),name=seen?MAPS[id].n:'Unknown island',state=S.maps.includes(id)?'Open':seen?'Locked':'Unexplored';
  return `<button type="button" data-a="isle|${id}" data-region-name="${esc(name.toLowerCase())}" aria-pressed="${id===m}" aria-label="Region ${id}: ${esc(name)}, ${state}"><span class="region-num">${String(id).padStart(2,'0')}</span><span class="region-name">${esc(name)}</span><span class="region-status">${state}</span></button>`;
 }).join('');
 const dots=ids.map(id=>`<button type="button" data-a="isle|${id}" class="${id===m?'selected ':''}${S.maps.includes(id)?'owned':known(id)?'charted':'hidden-island'}" aria-label="Select region ${id}: ${known(id)?esc(MAPS[id].n):'Unexplored'}" aria-current="${id===m?'location':'false'}"><span>${id}</span></button>`).join('');
 return `<section class="region-picker" aria-label="Explore world regions">
 <div class="region-picker-head"><b>World regions</b><span>${owned} of ${ids.length} opened</span></div>
 <div class="region-mini" role="group" aria-label="Region navigation">${dots}</div>
 <label class="region-search-label" for="region-search">Find an explored region</label>
 <input id="region-search" type="search" placeholder="Search region name" autocomplete="off" aria-controls="region-choices">
 <div id="region-choices" class="region-choices" role="group" aria-label="Available regions">${buttons}</div>
 <p class="region-search-empty" hidden>No matching regions. Undiscovered names remain hidden.</p>
 </section>`;
};
/* Filter only the currently rendered picker; never inspect or disclose hidden region names. */
document.addEventListener('input',e=>{
 const field=e.target as HTMLInputElement;
 if(field.id!=='region-search')return;
 const picker=field.closest('.region-picker');if(!picker)return;
 const q=field.value.trim().toLocaleLowerCase();
 let visible=0;
 picker.querySelectorAll<HTMLElement>('#region-choices [data-region-name]').forEach(button=>{
  const match=(button.dataset.regionName||'').includes(q);
  button.hidden=!match;if(match)visible++;
 });
 const empty=picker.querySelector<HTMLElement>('.region-search-empty');if(empty)empty.hidden=visible>0;
});
(LIVE as any).raid = () => S.sea.raid ? clock(S.sea.raid.end - S.t) : '0:00';
const districtList = () => `<h3 class="sec">Starter City districts</h3>` + Object.keys(DIST).map(d => { const D = DIST[d], o = S.dist.includes(d); return `<div class="row"><span class="n">${d}</span><span><b>${D.n}</b></span>${o ? '<span class="note" style="margin:0">Open</span>' : S.hq < D.hq ? `<button class="b off" data-a="say|Needs ${HQS[D.hq].n}">${fmt(D.cost)}<small>${HQS[D.hq].n}</small></button>` : btn('undist|' + d, 'Open', D.cost)}</div>` }).join('');
function raidCard() {
  const r = S.sea.raid; if (!r) return ''; const o = raidOrder(), what = r.kind === 'order' && o ? `${num(o.q)} ${GOODS[o.g].n.toLowerCase()} bound for ${MAPS[o.m].n}` : 'One of your cargo ships';
  return `<div class="box bad"><div class="top"><h3>☠️ Pirates!</h3><b>${live('raid')}</b></div><p>${what}. If you do nothing they take ${fmt(r.loss)}.</p><div class="act" style="display:grid;gap:8px">${btn('raid|pay', 'Pay the ransom', r.ransom)}<button class="b alt" data-a="raid|fight">Fight them off<small>${Math.round(fightOdds() * 100)}% chance. Lose and ${fmt(r.loss * 2)} is gone</small></button></div></div>`;
}
/* MAP-R5a: information-only world expansion readiness preview.
   This reads current registered MAPS / PLOTS and progression rules. Never adds
   future maps or mutates save data, purchase cost, unlock order or discovery. */
const regionPlotCounts=(plots:Plot[])=>{
 const counts={total:0,commercial:0,industrial:0,port:0,other:0};
 for(const p of plots){
  if(p.zone==='H'||p.zone==='W')continue;
  counts.total++;
  if(p.zone==='C')counts.commercial++;
  else if(p.zone==='I'||p.zone==='F')counts.industrial++;
  else if(p.zone==='P')counts.port++;
  else counts.other++;
 }
 return counts;
};
const regionRequirement=(m:number,hq:number,unlocked:number[])=>{
 const meta=MAPS[m];
 if(!meta)return 'Region unavailable';
 if(unlocked.includes(m))return 'Already unlocked';
 if(hq<meta.hq)return 'Requires '+HQS[meta.hq].n;
 if(!meta.free&&!unlocked.includes(m-1))return 'Unlock '+MAPS[m-1].n+' first';
 return 'Eligible to unlock when you can pay the cost';
};
/* R6C: derived, read-only per-region dashboard. Never changes unlocks or saved data. */
const regionDashboardMetrics=(m:number)=>{
 const counts=regionPlotCounts(PLOTS[m]);
 const valid=PLOTS[m].filter(p=>p.zone!=='H'&&p.zone!=='W');
 const buildings=valid.filter(p=>!!S.b[p.id]);
 const construction=buildings.filter(p=>!!S.b[p.id].done);
 const revenue=buildings.reduce((sum,p)=>{
  const value=incOf(p.id);return sum+(Number.isFinite(value)?value:0);
 },0);
 return {counts,owned:buildings.length,constructing:construction.length,
  completed:buildings.length-construction.length,
  percent:counts.total?Math.min(100,Math.round(buildings.length/counts.total*1000)/10):0,
  revenue};
};
function regionPreview(m:number){
 // Unknown islands never reach this function; visibility remains controlled by known(m).
 const meta=MAPS[m],stats=regionDashboardMetrics(m),counts=stats.counts,own=S.maps.includes(m);
 const hqReady=S.hq>=meta.hq,orderReady=m===1||!!meta.free||S.maps.includes(m-1);
 const cashReady=own||S.cash>=meta.cost;
 const status=own?'Opened':!hqReady?'HQ upgrade required':!orderReady?'Previous region required':!cashReady?'More cash required':'Eligible to unlock';
 return `<section class="region-dashboard" aria-label="Region management">
  <div class="region-dashboard-top"><div><h3>Region management</h3><p>${esc(meta.n)} · ${own?'Your region':'Region locked'}</p></div><span class="region-state">${status}</span></div>
  <div class="region-stat-grid">
   <div><small>Developed plots</small><b class="num">${stats.owned} / ${counts.total}</b></div>
   <div><small>Region building income</small><b class="num">${own?fmt(stats.revenue)+'/s':'Not open'}</b></div>
   <div><small>Completed buildings</small><b class="num">${stats.completed}</b></div>
   <div><small>Under construction / upgrade</small><b class="num">${stats.constructing}</b></div>
  </div>
  <div class="region-progress-head"><b>Development progress</b><span>${stats.percent}%</span></div>
  <div class="region-progress" role="progressbar" aria-label="Region development progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${stats.percent}"><span style="width:${stats.percent}%"></span></div>
  <div class="region-zone-grid" aria-label="Region plot types">
   <span>Commercial <b class="num">${counts.commercial}</b></span>
   <span>Industry &amp; farms <b class="num">${counts.industrial}</b></span>
   <span>Port plots <b class="num">${counts.port}</b></span>
   <span>Other plots <b class="num">${counts.other}</b></span>
  </div>
  <h4>Region access</h4>
  <ul class="region-access">
   <li><span>${hqReady?'✓':'○'} Required HQ: ${esc(HQS[meta.hq].n)}</span><b>${hqReady?'Met':'Required'}</b></li>
   ${m===1||meta.free?'':`<li><span>${orderReady?'✓':'○'} Previous region: ${esc(MAPS[m-1].n)}</span><b>${orderReady?'Met':'Required'}</b></li>`}
   <li><span>${cashReady?'✓':'○'} Unlock cost: ${fmt(meta.cost)}</span><b>${own?'Paid / owned':cashReady?'Affordable':'Insufficient cash'}</b></li>
  </ul>
  <p class="note">Current access: ${regionRequirement(m,S.hq,S.maps)}. Income is a live estimate for existing buildings only, excluding transport, bonuses outside buildings and expenses. Plot completion does not unlock new regions automatically. Existing region preview only. Unlock rules and costs remain unchanged.</p>
 </section>`;
}
/* MAP-R6E: read-only global trade and calendar integration; never mutates economy or reveals hidden islands. */
const regionalTradeSummary=(m:number)=>{
 const orders=S.orders.filter(o=>o&&Number.isFinite(o.left)&&(o.from||1)===m||o&&Number.isFinite(o.left)&&o.m===m);
 const inbound=orders.filter(o=>o.m===m).length;
 const outbound=orders.filter(o=>(o.from||1)===m).length;
 const capacity=shipSlots();
 const demand=Object.keys(WANTS[m]||{}).filter(g=>!!GOODS[g]&&WANTS[m][g]>1).sort((a,b)=>WANTS[m][b]-WANTS[m][a]).slice(0,3);
 const supply=Object.keys(WANTS[m]||{}).filter(g=>!!GOODS[g]&&WANTS[m][g]<1).sort((a,b)=>WANTS[m][a]-WANTS[m][b]).slice(0,3);
 return {orders,inbound,outbound,capacity,used:S.orders.length,demand,supply};
};
const regionTradeEventsCard=(m:number)=>{
 if(!MAPS[m]||!known(m))return '';
 const v=regionalTradeSummary(m);
 const goodList=(ids:string[],empty:string)=>ids.length?ids.map(g=>`<span class="trade-goods-chip"><b>${esc(GOODS[g].n)}</b><small>Base demand ×${WANTS[m][g].toFixed(2)}</small></span>`).join(''):`<span class="note">${empty}</span>`;
 const routes=v.orders.map(o=>{
  const from=o.from||1;
  const fromName=MAPS[from]&&known(from)?MAPS[from].n:'Unknown island';
  const toName=MAPS[o.m]&&known(o.m)?MAPS[o.m].n:'Unknown island';
  const duration=o.total>0?o.total:0,progress=duration?Math.min(100,Math.max(0,Math.round((1-o.left/duration)*100))):0;
  const held=!!o.held,good=GOODS[o.g];
  return `<article class="trade-route"><div class="trade-route-top"><b>${esc(fromName)} → ${esc(toName)}</b><span>${held?'Paused · pirate incident':'Sailing'}</span></div>
   <p>${good?esc(good.n):'Goods'} · ${Math.max(0,Math.floor(o.q||0))} units · payout on arrival ${fmt(Math.max(0,o.pay||0))}</p>
   <div class="trade-route-progress" role="progressbar" aria-label="Shipment progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><span style="width:${progress}%"></span></div>
   <small>${held?'Shipment paused until pirate incident resolved':Math.max(0,Math.ceil(o.left))+'s remaining (game time)'}</small>
  </article>`;
 }).join('')||'<p class="note">No active shipments touching this region.</p>';
 const daily=CLOCK.ready?CAL_DAILY[CAL.daily(S.cal.d)]:null;
 const weekly=CLOCK.ready?CAL_WEEKLY[CAL.weekly(S.cal.w)]:null;
 const liveEvent=S.ev&&EVENTS[S.ev.k]&&S.ev.end>S.t?EVENTS[S.ev.k]:null;
 const events=CLOCK.ready?`<div class="trade-event"><b>Daily · ${daily?esc(daily.n):'No scheduled event'}</b><p>${daily?esc(daily.d):''}</p></div>
 <div class="trade-event"><b>Weekly · ${weekly?esc(weekly.n):'No scheduled event'}</b><p>${weekly?esc(weekly.d):''}</p></div>`:'<p class="note">Event schedule will appear after server clock verification.</p>';
 return `<section class="region-trade-events" aria-label="Global trade and regional events hub">
  <div class="trade-events-head"><div><h3>Global trade &amp; events</h3><p>${esc(MAPS[m].n)} · existing market and calendar data</p></div><span>${v.used} / ${v.capacity} slots used</span></div>
  <div class="trade-stats"><div><small>Incoming routes</small><b>${v.inbound}</b></div><div><small>Outgoing routes</small><b>${v.outbound}</b></div></div>
  <h4>Regional market signals</h4>
  <p class="note">Base demand only, not a sale quote. Live prices change with market pressure and events.</p>
  <div class="trade-signal-label">Higher local demand</div><div class="trade-goods">${goodList(v.demand,'No strong demand signals.')}</div>
  <div class="trade-signal-label">Lower local demand</div><div class="trade-goods">${goodList(v.supply,'No low-demand signals.')}</div>
  <h4>Active shipping routes</h4><div class="trade-routes">${routes}</div>
  <h4>Economic events</h4>
  ${liveEvent?`<div class="trade-event"><b>Active economy event · ${esc(liveEvent.n)}</b><p>${esc(liveEvent.d)}</p></div>`:''}
  ${events}
  <div class="trade-events-actions"><button type="button" class="b alt" data-a="open|trade|${m}">Open trade market</button><button type="button" class="b alt" data-a="go|cal">Event calendar</button></div>
  <p class="note">Events are global, not newly added region-specific bonuses. Shipments, prices, payouts, risk and event rules are unchanged.</p>
 </section>`;
};
(V as any).map = () => {
  const m = GL.sel = ui.a ? +ui.a : GL.sel && GL.on ? GL.sel : S.map; if (!known(m)) return unknownPage(m);
  const M = MAPS[m], own = S.maps.includes(m), n = Object.keys(S.b).filter(i => PLOT[i].map === m).length, goods = Object.keys(WANTS[m]).sort((a, b) => WANTS[m][a] - WANTS[m][b]), cheap = goods.filter(g => WANTS[m][g] < 1), dear = goods.filter(g => WANTS[m][g] > 1).reverse().slice(0, 4), names = (l: string[]) => l.map(g => GOODS[g].n).join(', ');
  const s = SCANS[S.sea.scan], next = SCANS[S.sea.scan + 1];
  const go = own ? (S.map === m ? '<button class="b off" data-a="close">You are here</button>' : btn('sail|' + m, 'Sail to ' + M.n)) : !M.free && !S.maps.includes(m - 1) ? `<button class="b off" data-a="say|Unlock ${MAPS[m - 1].n} first">${fmt(M.cost)}<small>Unlock ${MAPS[m - 1].n} first</small></button>` : S.hq < M.hq ? `<button class="b off" data-a="say|Needs ${HQS[M.hq].n}">${fmt(M.cost)}<small>Needs ${HQS[M.hq].n}</small></button>` : btn('unmap|' + m, 'Unlock', M.cost);
  const routes = S.orders.map(o => `<div class="good"><div class="top"><h3>${GOODS[o.g].n}</h3><b class="num">${fmt(o.pay)}</b></div><p style="margin:0">${MAPS[o.from || 1].n} → ${MAPS[o.m].n}${o.held ? ' · <b>stopped by pirates</b>' : `, ${clock(o.left)} left`}</p><i class="bar"><i style="width:${100 * (1 - o.left / o.total)}%"></i></i></div>`).join('') || '<p class="note">No shipments at sea. Send goods from Trade and follow them here.</p>';
  return { t: M.n, s: own ? `${n} buildings on this region` : 'Not open yet', h: `${skyCard()}${raidCard()}
    ${islandChips(m)}
    <div class="region-sheet-tools"><button type="button" class="b alt" data-a="mapview|peek">Toggle globe view</button></div>
    <p style="margin:0 0 8px">${M.d}. Prices and income ×${M.m}.</p>
    ${regionPreview(m)}${infrastructureEvolutionCard(m)}${regionTradeEventsCard(m)}${futureWorldOverview()}${cheap.length ? `<p class="note" style="margin:0">Cheap here: <b>${names(cheap)}</b></p>` : ''}${dear.length ? `<p class="note" style="margin:0 0 8px">Pays well for: <b>${names(dear)}</b></p>` : ''}
    <h3 class="sec">Shipping lanes</h3>${routes}
    <h3 class="sec">Pirate watch</h3><div class="${S.sea.scan ? 'good' : 'box'}"><div class="top"><h3>${s.n}</h3><b class="num">${Math.round(seaRisk() * 100)}%</b></div><p style="margin:0">${s.risk ? 'Chance that pirates stop each shipment.' : 'No pirate gets near your ships.'}${S.sea.scan || S.space.sats.sea ? ` Pirates in sight now: <b>${live('spot')}</b>.` : ''} ${S.sea.lost ? `Lost so far: ${fmt(S.sea.lost)}.` : ''}</p>${next ? btn('scan', next.n, next.cost, '', `Risk down to ${Math.round(seaRisk(S.sea.scan + 1) * 100)}%`) : ''}</div>
    ${birdChips()}
    ${m === S.map ? `<h3 class="sec">Island plan</h3>${miniKey()}${jumpChips()}` : ''}${m === 1 && S.map === 1 ? districtList() : ''}`, f: go };
};
const baseSail = ACT.sail;
Object.assign(ACT, {
  ecoview: id => {ecotechViewerOpen(String(id))},
  ecorotate: how => {ecotechViewerControl(String(how))},
  ecoclose: () => {ecotechViewerDispose();const host=document.getElementById('eco-viewer-stage');if(host)host.textContent='Preview closed. Select a building to inspect another model.'},
  mapview: (mode:string) => {if(ui?.v!=='map')return;const p=$('panel');if(mode==='peek'){p.classList.remove('full');p.classList.toggle('map-peek');frameInset()}},
  future: id => {const site=futureWorldSite(+id);if(!site||!GL.on||!ui||ui.v!=='map')return;
   sfx.tap();GL.futureSel=site.id;aimAt(futureGlobeVector(site.id));
   // Only camera orientation is changed. Never set GL.sel, ui.a, S.map or saved fields to planned IDs.
   render(false);
  },
  isle: m => { sfx.tap(); m = +m; GL.sel = m; aimAt(onGlobe(m)); if (ui && ui.v === 'map') { ui.a = m; render(false) } },
  sail: m => { if (!GL.on || calm) return baseSail(m); sfx.tap(); GL.fly = { m: +m, t: 0 }; ui.a = +m },
  explore: m => { const c = exploreCost(+m); spend(explore(+m), c, () => { sfx.big(); toast('The expedition has set sail', 'good') }) },
  scan: () => { const n = SCANS[S.sea.scan + 1]; if (n) spend(buyScan(), n.cost, () => { sfx.big(); toast(n.n + ' is watching the sea', 'good') }) },
  raid: how => { const r = S.sea.raid; if (how === 'pay' && r && S.cash < r.ransom) return short(r.ransom); raidNews(endRaid(how)) },
});
function raidNews(r: any) {
  if (!r) return; (r.won ? sfx.coin : sfx.no)();
  toast(r.how === 'pay' ? 'Ransom paid. The ship sails on' : r.won ? 'The pirates were beaten off!' : r.how === 'fight' && r.kind === 'order' ? 'The fight was lost, and the cargo with it' : `Pirates took ${fmt(r.lost)}`, r.won ? 'good' : 'bad'); save(); hud(); if (ui) render();
}
let raidSeen = false, seaWait = 0;
HOOKS.push(dt => {
  globeSwitch();
  const land = exploreStep(); if (land) { sfx.big(); toast(`Discovered: ${MAPS[land].n}! Open Map`, 'good'); save(); if (ui && ui.v === 'map') redraw() }
  seaWait += dt; if (seaWait > .5) { seaWait = 0; raidNews(stepSea()); if (GL.on && ui && ui.v === 'map') { if (S.orders.length && !held) redraw() } }
  const r = !!S.sea.raid || !!S.space.rock || !!S.space.fall || !!(S.space.drop && S.space.drop.to.id); if (r !== raidSeen) { raidSeen = r; document.querySelector('#nav [data-a="open|map"]').classList.toggle('alarm', r); if (r) { if (!stewOn()) sfx.no(); if (!GL.on && S.sea.raid && !minded('raid')) toast('Pirates have stopped a ship! Open Map', 'bad'); save() } if (GL.on) redraw() }
});
