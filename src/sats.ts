/* ---------- SATELLITES ON THE GLOBE: an orbit for each kind, trails, coverage, following one, and steering the watchers ---------- */
/* up: height above the sea on the globe. tilt: angle to the equator. w: speed. km: what the card says */
const ORBITS: Record<string, { c: string; up: number; tilt: number; w: number; km: string; way: string }> = {
  com: { c: '#5cc8ff', up: 4.4, tilt: 0, w: .25, km: '35,800', way: 'Hangs high above one region' }, nav: { c: '#ffd257', up: 3.5, tilt: 55, w: .1, km: '20,200', way: 'Wide, slow orbit' },
  biz: { c: '#c79bff', up: 2.7, tilt: 32, w: .15, km: '1,200', way: 'Circles near the equator' }, met: { c: '#f4f7fa', up: 2.3, tilt: 97, w: .19, km: '850', way: 'Crosses both poles' },
  geo: { c: '#ff9a4d', up: 1.7, tilt: 72, w: .28, km: '500', way: 'Low and fast' }, sea: { c: '#38e0c0', up: 2.1, tilt: 42, w: .2, km: '1,300', way: 'Sweeps the shipping lanes' }, scan: { c: '#5dff9d', up: 2.5, tilt: 27, w: .16, km: '700', way: 'Sweeps the shipping lanes' } };
interface Bird { id: string; k: string; i: number; o: any; mix: number; from: any; aim: number; p: any; beam: any; th: number }
const BIRDS: Bird[] = [], LURK: { o: any; ring: any; seen: number; p: any }[] = [];
const watcher = (k: string) => k === 'scan' || k === 'sea';
const isBig = (k: string) => k !== 'scan' && !!S.space.big[k];
const birdName = (k: string, i: number) => k === 'scan' ? 'Pirate scanner ' + (i + 1) : isBig(k) ? 'Large ' + SATS[k].n.toLowerCase() : SATS[k].n + ' ' + (i + 1);
const birdIds = () => [...Array.from({ length: S.sea.scan }, (_, i) => 'scan' + i), ...Object.keys(SATS).flatMap(k => Array.from({ length: birdCount(k) }, (_, i) => k + i))];
const birdSig = () => birdIds().join() + Object.keys(SATS).filter(isBig).join('');
const TRAIL = 40, _b2 = new THREE.Vector3, _b1 = new THREE.Vector3, _b3 = new THREE.Vector3, _b4 = new THREE.Vector3, _b5 = new THREE.Vector3;

/** Where a satellite is above the globe at time t. The globe stands still, so orbits slide west as the real ones seem to. */
function birdAt(k: string, i: number, aim: number, t: number, out: any) {
  const q = ORBITS[k], r = GR + q.up;
  if (aim || k === 'com') {   // a slow figure of eight over one place
    if (aim) _b2.copy(onGlobe(aim)); else { const o = (i * 120 - 75) * Math.PI / 180; _b2.set(Math.sin(o), .12, Math.cos(o)).normalize() }
    const a = t * (aim ? .42 : q.w) + i * 2.1 + (k === 'sea' ? 1 : 0), tall = aim ? .34 : .13, wide = aim ? .17 : .05;
    _b1.set(_b2.z, 0, -_b2.x).normalize(); _b3.crossVectors(_b2, _b1);
    return out.copy(_b2).addScaledVector(_b1, Math.sin(2 * a) * wide).addScaledVector(_b3, Math.sin(a) * tall).setLength(r);
  }
  const a = t * q.w + i * 2.094 + q.up * 3, tilt = q.tilt * Math.PI / 180, x = Math.cos(a), y = Math.sin(a) * Math.sin(tilt), z = Math.sin(a) * Math.cos(tilt), n = i * 1.05 + q.up * 5 - t * .012, c = Math.cos(n), s = Math.sin(n);
  return out.set(x * c + z * s, y, z * c - x * s).multiplyScalar(r);
}
const _birdMesh: Record<string, any> = {};
function birdMesh(k: string) {
  if (_birdMesh[k]) return _birdMesh[k].clone();
  const g = new Geo, gold = k === 'met' || k === 'com' ? '#dfe2df' : '#d9a441', blue = '#2b4f8c', white = '#eef0ee';
  g.box(0, -.35, 0, .7, .7, .9, gold, { bot: 1 });
  const wing = (from: number, n: number, w: number, d: number) => { for (const q of [-1, 1]) { g.box(q * (from / 2 + .2), -.03, 0, from, .05, .07, '#aab0b2', { bot: 1 }); for (let i = 0; i < n; i++) g.box(q * (from + .2 + w / 2 + i * (w + .06)), -.03, 0, w, .05, d, blue, { bot: 1 }).box(q * (from + .2 + w / 2 + i * (w + .06)), .021, 0, w, .01, .04, '#9fb4d8') } };
  if (k === 'com') { wing(.35, 3, .8, .9); for (const q of [-.7, .7]) g.cyl(0, -.55, q, .16, .48, .2, white, { n: 18 }); g.cyl(0, -.7, 0, .06, .1, .35, '#6b7276', { n: 8 }) }
  else if (k === 'nav') { wing(.25, 2, 1, .7); for (let i = 0; i < 6; i++) g.cyl(Math.cos(i * 1.05) * .22, -.62, Math.sin(i * 1.05) * .22, .05, .07, .3, white, { n: 7 }) }
  else if (k === 'met') { wing(.3, 2, .9, 1); g.cyl(0, -.8, 0, .3, .24, .46, '#30373a', { n: 16 }).cyl(0, -.82, 0, .2, .2, .04, '#5fa8ff', { n: 16 }).box(0, .35, -.2, .06, .6, .06, white) }
  else if (k === 'geo') { wing(.2, 1, 1.5, .8); g.cyl(0, -1, 0, .34, .3, .66, '#30373a', { n: 18 }).cyl(0, -1.02, 0, .24, .24, .04, '#6fd08a', { n: 18 }) }
  else if (k === 'biz') { wing(.25, 2, .8, .6); g.cyl(0, -.5, .2, .1, .34, .18, white, { n: 16 }).box(0, .35, 0, .3, .3, .3, white) }
  else { wing(.3, 2, .85, .8); g.box(0, -.48, 0, .34, .08, 2.6, white, { bot: 1 }).cyl(0, -.7, 0, .1, .3, .26, k === 'scan' ? '#5dff9d' : '#38e0c0', { n: 16 }) }
  return (_birdMesh[k] = g.mesh(false, false)).clone();
}
/** Light on the sea and a faint cone up to the satellite, in one mesh. uv.x runs outwards; position.x is 1 on the cone. */
let _beam: any = null;
function beamMesh(col: string) {
  if (!_beam) { const P1: number[] = [], V1: number[] = [], I: number[] = [], K = 56, N = 10; for (const cone of [0, 1]) { const b = P1.length / 3, n = cone ? 1 : N; for (let i = 0; i <= n; i++) for (let j = 0; j <= K; j++) { P1.push(cone, 0, 0); V1.push(i / n, j / K); if (i < n && j < K) { const e = b + i * (K + 1) + j; I.push(e, e + 1, e + K + 1, e + 1, e + K + 2, e + K + 1) } } } _beam = new THREE.BufferGeometry; _beam.setAttribute('position', new THREE.Float32BufferAttribute(P1, 3)); _beam.setAttribute('uv', new THREE.Float32BufferAttribute(V1, 2)); _beam.setIndex(I) }
  const m = new THREE.Mesh(_beam, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.time, th: { value: .3 }, top: { value: 12 }, a: { value: 1 }, col: { value: new THREE.Color(col) } },
    vertexShader: `uniform float th,top;varying vec2 u;varying float cone;void main(){u=uv;cone=position.x;float b=uv.y*6.28319,r=th*(cone>.5?1.:uv.x);vec3 p=vec3(sin(r)*cos(b),cos(r),sin(r)*sin(b))*${(GR + .13).toFixed(2)};if(cone>.5)p=mix(vec3(0.,top-.2,0.),p,uv.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: 'uniform float uTime,a;uniform vec3 col;varying vec2 u;varying float cone;void main(){float k;if(cone>.5)k=.035+.05*u.x;else{float d=fract(u.x-uTime*.35);k=.07+.6*smoothstep(.93,.985,u.x)+.2*smoothstep(.8,1.,1.-d)*u.x;}gl_FragColor=vec4(col*k*a,1.);}' }));
  m.frustumCulled = false; return m;
}
function birdsBuild() {
  const root = GL.sats, was = new Map(BIRDS.map(b => [b.id, b])); while (root.children.length) root.remove(root.children[0]); for (const b of BIRDS) if (b.beam) b.beam.material.dispose(); BIRDS.length = 0;
  for (const id of birdIds()) {
    const k = id.slice(0, -1), i = +id.slice(-1), old = was.get(id), o = new THREE.Group, m = birdMesh(k); m.scale.setScalar((k === 'com' ? .4 : .32) * (isBig(k) ? 1.55 : 1)); o.add(m); if (isBig(k)) { const x = birdMesh(k); x.scale.copy(m.scale).multiplyScalar(.86); x.rotation.y = Math.PI / 2; x.position.y = .06; o.add(x) } root.add(o);
    const b: Bird = { id, k, i, o, mix: old ? old.mix : 1, from: old ? old.from : new THREE.Vector3, aim: old ? old.aim : (S.sea.aim || {})[id] || 0, p: old ? old.p : new THREE.Vector3, beam: beamMesh(k === 'met' ? '#5f7f9c' : ORBITS[k].c), th: (watcher(k) ? .72 : .5) * Math.acos(GR / (GR + ORBITS[k].up)) }; root.add(b.beam); BIRDS.push(b);
  }
  const n = Math.max(1, BIRDS.length) * (TRAIL + 1), g = new THREE.BufferGeometry, I: number[] = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('col', new THREE.BufferAttribute(new Float32Array(n * 8), 4));
  BIRDS.forEach((_, b) => { for (let i = 0; i < TRAIL; i++) { const e = (b * (TRAIL + 1) + i) * 2; I.push(e, e + 1, e + 2, e + 1, e + 3, e + 2) } }); g.setIndex(I);
  if (GL.trail) { GL.trail.geometry.dispose(); GL.trail.geometry = g } else { GL.trail = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec4 col;varying vec4 c;void main(){c=col;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec4 c;void main(){gl_FragColor=c;\n#include <colorspace_fragment>\n}' })); GL.trail.frustumCulled = false }
  root.add(GL.trail); for (const l of LURK) root.add(l.o, l.ring);
  if (GL.follow && !BIRDS.some(b => b.id === GL.follow)) GL.follow = '';
}

/* pirates lie in wait where the risk is, and only a watching satellite can see them */
const lurkers = () => { const l = S.maps.map(m => [m, laneRisk(m, m)]).filter(q => q[1] > .01).sort((a, b) => b[1] - a[1]); return l.slice(0, Math.min(5, Math.ceil(seaRisk() / .03))).map(q => q[0]) };
function lurkStep(t: number, dt: number) {
  const at = lurkers(); while (LURK.length < at.length) { const o = smallShip('', true), ring = new THREE.Mesh(new THREE.RingGeometry(.4, .47, 40), new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); LURK.push({ o, ring, seen: 0, p: new THREE.Vector3 }); GL.sats.add(o, ring) }
  GL.spot = 0; LURK.forEach((l, i) => {
    const on = i < at.length; if (on) {
      const a = t * .05 + at[i] * 2.3 + i, w = .3 + .05 * Math.sin(t * .11 + i); _b2.copy(onGlobe(at[i])); _b1.set(_b2.z, 0, -_b2.x).normalize(); _b3.crossVectors(_b2, _b1);
      l.p.copy(_b2).multiplyScalar(Math.cos(w)).addScaledVector(_b1, Math.cos(a) * Math.sin(w)).addScaledVector(_b3, Math.sin(a) * Math.sin(w)).normalize();
      _b4.copy(_b1).multiplyScalar(-Math.sin(a)).addScaledVector(_b3, Math.cos(a)); _b5.crossVectors(l.p, _b4).normalize(); _b4.crossVectors(_b5, l.p); l.o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(_b5, l.p, _b4)); l.o.position.copy(l.p).multiplyScalar(GR + .03);
    }
    const see = on && BIRDS.some(b => watcher(b.k) && b.p.dot(l.p) / b.p.length() > Math.cos(b.th)); if (see) GL.spot++;
    l.seen = Math.max(0, Math.min(1, l.seen + (see ? dt * 3 : -dt * 1.2))); l.o.visible = l.ring.visible = l.seen > .02; l.o.scale.setScalar(Math.max(.01, l.seen)); const f = (t * .7 + i * .3) % 1; l.ring.position.copy(l.p).multiplyScalar(GR + .1); l.ring.lookAt(_b5.copy(l.p).multiplyScalar(40)); l.ring.scale.setScalar(.8 + f * .8); l.ring.material.opacity = l.seen * (1 - f * .8);
  });
}
function birdsStep(t: number, dt: number) {
  const tp = GL.trail && GL.trail.geometry.attributes.position.array, tc = GL.trail && GL.trail.geometry.attributes.col.array, c = new THREE.Color, prev = new THREE.Vector3, cur = new THREE.Vector3;
  BIRDS.forEach((b, bi) => {
    const aim = (S.sea.aim || {})[b.id] || 0; if (aim !== b.aim) { b.aim = aim; b.from.copy(b.p); b.mix = 0 }
    b.mix = Math.min(1, b.mix + dt / 3.5); const q = ORBITS[b.k], e = b.mix * b.mix * (3 - 2 * b.mix), r = GR + q.up; birdAt(b.k, b.i, b.aim, t, cur); if (b.mix < 1) { cur.lerp(b.from, 1 - e).addScaledVector(_b5.set(.01, .02, .015), 1 - e).setLength(r) }
    birdAt(b.k, b.i, b.aim, t - .2, prev); b.p.copy(cur); b.o.position.copy(cur);
    const up = _b2.copy(cur).normalize(), go = _b4.copy(cur).sub(prev), side = _b5.crossVectors(up, go).normalize(); go.crossVectors(side, up); b.o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, go));
    const pick = GL.follow === b.id; b.o.scale.setScalar(pick ? 1.25 : 1); b.beam.visible = pick || watcher(b.k); if (b.beam.visible) { const u = b.beam.material.uniforms; u.th.value = b.th; u.top.value = r; u.a.value = pick ? 1.25 : GL.follow ? .4 : .75; b.beam.quaternion.setFromUnitVectors(_b1.set(0, 1, 0), _b3.copy(cur).normalize()) }
    // the trail follows the path just flown, fading out behind
    c.set(q.c); const span = b.aim ? 9 : b.k === 'com' ? 16 : 1.25 / q.w, wide = pick ? .055 : .032, base = bi * (TRAIL + 1); birdAt(b.k, b.i, b.aim, t + span / TRAIL, prev);
    for (let i = 0; i <= TRAIL; i++) { birdAt(b.k, b.i, b.aim, t - span * i / TRAIL, cur); _b1.copy(prev).sub(cur).cross(cur).setLength(wide * (1 - i / TRAIL * .6)); const p = (base + i) * 6, k = (base + i) * 8, a = b.mix < 1 ? 0 : (1 - i / TRAIL) ** 1.4 * (pick ? .95 : GL.follow ? .28 : .6); tp[p] = cur.x + _b1.x; tp[p + 1] = cur.y + _b1.y; tp[p + 2] = cur.z + _b1.z; tp[p + 3] = cur.x - _b1.x; tp[p + 4] = cur.y - _b1.y; tp[p + 5] = cur.z - _b1.z; for (const j of [0, 4]) { tc[k + j] = c.r; tc[k + j + 1] = c.g; tc[k + j + 2] = c.b; tc[k + j + 3] = a } prev.copy(cur) }
  });
  if (BIRDS.length) GL.trail.geometry.attributes.position.needsUpdate = GL.trail.geometry.attributes.col.needsUpdate = true;
  lurkStep(t, dt); skyStep(t, dt);
}
/* ---------- meteors on their way, and satellites burning up ---------- */
const FALLS: { p: any; to: any; t: number; o: any; bits: any[]; done: boolean }[] = [];
const ember = (c: string, s: number) => { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); l.scale.setScalar(s); return l };
/** A satellite comes down: a fireball that sheds pieces along a curved path and dies out low over the sea. */
function burnUp(from: any, to: any) {
  if (!GL.sc) return; const o = new THREE.Group, bits = Array.from({ length: 26 }, (_, i) => { const s = ember(i < 3 ? '#fff2d0' : i < 12 ? '#ffb04a' : '#ff6a2a', i < 3 ? .9 : .5); o.add(s); return s }); GL.sc.add(o); FALLS.push({ p: from.clone(), to: to.clone().normalize(), t: 0, o, bits, done: false });
}
const fallAt = (f: any, t: number, out: any) => { const k = Math.min(1, Math.max(0, t / 7)), r0 = f.p.length(), up = _b2.copy(f.p).normalize(), w = Math.max(.01, up.angleTo(f.to)), s = Math.sin(w), j = 1 - (1 - k) ** 1.6; return out.copy(up).multiplyScalar(Math.sin((1 - j) * w) / s).addScaledVector(f.to, Math.sin(j * w) / s).setLength(r0 + (GR + .1 - r0) * k * k) };
function skyStep(t: number, dt: number) {
  for (const f of FALLS) { f.t += dt; const end = Math.max(0, 1 - Math.max(0, f.t - 6.4) / 1.6); f.bits.forEach((s, i) => { const lag = i * .075 * (1 + f.t * .05); fallAt(f, Math.min(7, f.t) - lag, s.position); const k = f.t < lag ? 0 : end * (1 - i / f.bits.length * .75); s.material.opacity = k * (.7 + .3 * Math.sin(t * 31 + i * 2)); if (i > 11) s.position.add(_b5.set(Math.sin(i * 7), Math.cos(i * 5), Math.sin(i * 3)).multiplyScalar(.02 * f.t * (i % 4))) }); if (f.t > 8) { GL.sc.remove(f.o); f.done = true } }
  for (let i = FALLS.length - 1; i >= 0; i--) if (FALLS[i].done) FALLS.splice(i, 1);
  zoneStep(t); junkStep(t);
  const r = S.space.rock, b = r && BIRDS.find(q => q.id === r.k + r.i);
  if (b && !GL.rock) { const g = new Geo; g.at(0, 0, 0, .4, q => q.ball(0, 0, 0, .5, '#6f6257', { n: 7 }).ball(.22, .12, .1, .34, '#574c44', { n: 6 }).ball(-.2, -.1, -.14, .32, '#7d7064', { n: 6 })); const o = new THREE.Group, m = g.mesh(false, false); m.scale.setScalar(.75); const tail = Array.from({ length: 8 }, (_, i) => { const s = ember('#ff9a4a', .9 - i * .08); o.add(s); return s }); o.add(m); o.userData = { m, tail }; GL.sc.add(o); GL.rock = o }
  if (GL.rock) { if (!b) { GL.sc.remove(GL.rock); GL.rock = null } else { const k = r.left / r.total, far = _b2.copy(b.p).normalize().addScaledVector(_b3.set(.5, .55, .3), 1).normalize(), o = GL.rock; o.position.copy(b.p).addScaledVector(far, .55 + k * 7); o.userData.m.rotation.set(t * .9, t * 1.3, 0); o.userData.tail.forEach((s: any, i: number) => { s.position.copy(far).multiplyScalar(.2 + i * .28); s.material.opacity = .5 * (1 - i / 8) * (1 - k * .5) }) } }
}
/** The red circle where something is about to come down. */
function zoneStep(t: number) {
  const s = S.space, to = s.drop ? s.drop.to : s.fall && s.fall.to; if (!to) { if (GL.zone) GL.zone.visible = false; return }
  if (!GL.zone) { const g = new THREE.Group, m = () => new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }); g.add(new THREE.Mesh(new THREE.RingGeometry(1.02, 1.12, 56), m()), new THREE.Mesh(new THREE.CircleGeometry(1.02, 48), m()), new THREE.Mesh(new THREE.RingGeometry(.94, 1, 56), m())); (g.children[1] as any).material.opacity = .16; GL.zone = g; GL.sc.add(g) }
  const u = _b5.set(to.u[0], to.u[1], to.u[2]), z = GL.zone; z.visible = true; z.position.copy(u).multiplyScalar(GR + (to.id ? .55 : .1)); z.lookAt(u.multiplyScalar(40)); const f = t * .7 % 1; z.children[2].scale.setScalar(1 - f * .9); z.children[2].material.opacity = f * .9; z.scale.setScalar(to.id ? 1.5 : .85);
}
/** Wreckage afloat, and the ship that fetches it. */
const JUNK: { q: any; o: any; ship: any; pts: any[]; ring: any }[] = [];
function junkStep(t: number) {
  for (let i = JUNK.length - 1; i >= 0; i--) if (!S.space.junk.includes(JUNK[i].q)) { GL.sc.remove(JUNK[i].o); if (JUNK[i].ship) GL.sc.remove(JUNK[i].ship); JUNK.splice(i, 1) }
  for (const q of S.space.junk) if (!JUNK.some(j => j.q === q)) {
    const o = new THREE.Group, g = new Geo, u = new THREE.Vector3(q.u[0], q.u[1], q.u[2]); g.at(0, 0, 0, .4, w => w.box(0, -.05, 0, .16, .14, .16, '#d9a43c', { bot: 1 }).box(.24, -.02, .06, .34, .03, .16, '#2b4f8c', { bot: 1 }).box(-.2, -.02, -.16, .26, .03, .14, '#2b4f8c', { bot: 1 }).box(-.08, -.03, .22, .1, .06, .1, '#dfe2df', { bot: 1 }).box(.1, -.03, -.24, .14, .04, .06, '#4c555a', { bot: 1 }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(.44, .5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#5cc8ff', transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); ring.position.y = .06; o.add(g.mesh(false, false), ring); o.position.copy(u).multiplyScalar(GR + .04); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u); GL.sc.add(o);
    const a = onGlobe(q.m), w = a.angleTo(u), s = Math.sin(w), k0 = shoreOf(q.m) / w; JUNK.push({ q, o, ring, ship: null, pts: Array.from({ length: 25 }, (_, i) => { const k = k0 + (.985 - k0) * i / 24; return a.clone().multiplyScalar(Math.sin((1 - k) * w) / s).addScaledVector(u, Math.sin(k * w) / s).setLength(GR + .02) }) });
  }
  for (const j of JUNK) { j.o.children[0].rotation.set(Math.sin(t * 1.1) * .09, 0, Math.cos(t * .9) * .09); const f = t * .6 % 1; j.ring.scale.setScalar(.8 + f * .6); j.ring.material.opacity = 1 - f;
    const T = j.q.trip; if (T !== undefined) { if (!j.ship) { j.ship = smallShip('#e8902e', false, 'bulk'); GL.sc.add(j.ship) } const k = 1 - T / SALVAGE_TIME; j.o.visible = k < .5; if (k < .5) sailOn(j.ship, j.pts, k * 2, t); else sailOn(j.ship, j.pts.slice().reverse(), k * 2 - 1, t) } }
}
/** Keep the followed satellite in view, seen a little from the side. */
function followStep() {
  const b = GL.follow && !GL.loose && BIRDS.find(q => q.id === GL.follow); if (!b) return;
  const y = Math.atan2(b.p.x, b.p.z) - .22, d = y - GL.tyaw; GL.tyaw += Math.atan2(Math.sin(d), Math.cos(d)); GL.tpit = Math.asin(b.p.y / b.p.length()) + (b.p.y > 0 ? -.06 : .14); GL.vy = GL.vp = 0;
}
/** The satellite under a finger, if it is nearer than d pixels and not behind the globe. */
function birdTap(x: number, y: number, d: number) {
  let best = ''; const c = GL.cam.position; for (const b of BIRDS) { _b4.copy(b.p).sub(c); const L = _b4.length(), k = -c.dot(_b4.normalize()); if (k > 0 && k < L && _b5.copy(c).addScaledVector(_b4, k).length() < GR) continue; const p = _b5.copy(b.p).project(GL.cam), e = Math.hypot((p.x + 1) / 2 * innerWidth - x, (1 - p.y) / 2 * innerHeight - y); if (e < Math.min(34, d)) { d = e; best = b.id } } return best;
}

/* ---------- its card ---------- */
const birdOver = (b: Bird) => { const u = b.p.clone().normalize(); let m = 0, d = .3; for (const i of Object.keys(WHERE).map(Number)) { const a = u.angleTo(onGlobe(i)); if (a < d) { d = a; m = i } } if (m) return known(m) ? MAPS[m].n : 'Land under the fog'; const la = Math.round(Math.asin(u.y) * 57.3), lo = Math.round(Math.atan2(u.x, u.z) * 57.3); return `Sea, ${Math.abs(la)}°${la < 0 ? 'S' : 'N'} ${Math.abs(lo)}°${lo < 0 ? 'W' : 'E'}` };
(LIVE as any).over = () => { const b = BIRDS.find(q => q.id === GL.follow); return b && b.p.lengthSq() ? birdOver(b) : '' };
(LIVE as any).spot = () => String(GL.spot || 0);
const dotOf = (k: string) => `<i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${ORBITS[k].c};box-shadow:0 0 0 1px rgba(0,0,0,.35);margin-right:6px"></i>`;
const fuelBar = (k: string, i: number) => { const f = fuelLeft(k, i); return `<i class="bar"><i style="width:${Math.round(f * 100)}%;${f < .2 ? 'background:#d8432e' : ''}"></i></i>` };
const fuelWords = (k: string, i: number) => { const e = (S.space.fuel[k] || [])[i], fl = S.space.fall; return fl && fl.k === k && fl.i === i ? `Falling, ${clock(fl.left)} left to save it` : !CLOCK.ready || !e ? 'Fuel is read when you are online' : `Fuel for ${dur((e - CLOCK.now()) / 1000)}` };
(LIVE as any).fuel = (id: string) => fuelWords(id.slice(0, -1), +id.slice(-1)); (LIVE as any).rock = () => S.space.rock ? clock(S.space.rock.left) : ''; (LIVE as any).fall = () => S.space.fall ? clock(S.space.fall.left) : ''; (LIVE as any).drop = () => S.space.drop ? clock(S.space.drop.left) : ''; (LIVE as any).junk = (i: string) => { const q = S.space.junk[+i]; return !q ? '' : q.trip !== undefined ? clock(q.trip) : clock(q.left) };
const zoneText = (to: Spot) => to.id && S.b[to.id] ? `It will hit <b>${KINDS[S.b[to.id].k].n.toLowerCase()}</b> on <b>${MAPS[to.m].n}</b>, ${pName(PLOT[to.id])}. The building survives, badly damaged${insured() ? ', and your insurance repairs most of it' : ''}.` : `It will come down in the sea near ${MAPS[to.m].n}, clear of everyone.`;
const divertBtn = () => aimed() ? btn('divert', 'Push it out to sea', divertCost()) : '';
/** What is wrong up there right now, with the buttons to deal with it. */
function skyCard() {
  const r = S.space.rock, f = S.space.fall;
  return (r ? `<div class="box bad"><div class="top"><h3>☄️ Meteor!</h3><b>${live('rock')}</b></div><p>It is heading for <b>${birdName(r.k, r.i)}</b>. ${Math.round(ROCK_HIT * 100)}% chance that it hits${isBig(r.k) ? ', and a third of the satellite is lost' : ' and the satellite is lost'}.</p><div class="act" style="display:grid;gap:8px">${btn('dodge', 'Move it out of the way', dodgeCost())}<button class="b alt" data-a="sat|${r.k}${r.i}">Watch it</button></div></div>` : '')
    + (f ? `<div class="box bad"><div class="top"><h3>🔥 Out of fuel</h3><b>${live('fall')}</b></div><p><b>${birdName(f.k, f.i)}</b> is falling. Refuel it now or it burns up. ${f.to ? zoneText(f.to) : ''}</p><div class="act" style="display:grid;gap:8px">${btn(`refuel|${f.k}|${f.i}`, 'Send a tanker', refuelCost(f.k, f.i))}${divertBtn()}<button class="b alt" data-a="sat|${f.k}${f.i}">Watch it</button></div></div>` : '')
    + (S.space.drop ? `<div class="box bad"><div class="top"><h3>💥 Coming down</h3><b>${live('drop')}</b></div><p>What is left of a ${SATS[S.space.drop.k].n.toLowerCase()} is falling. ${zoneText(S.space.drop.to)}</p><div class="act" style="display:grid;gap:8px">${divertBtn()}<button class="b alt" data-a="seezone">Show me where</button></div></div>` : '')
    + S.space.junk.map((q, i) => `<div class="box"><div class="top"><h3>🛟 Wreckage at sea</h3><b>${live('junk', String(i))}</b></div><p>${q.trip !== undefined ? `A ship is fetching it, for <b>${fmt(q.val)}</b>.` : `Near ${MAPS[q.m].n}. Bring it in for <b>${fmt(q.val)}</b> before it sinks.`}</p><div class="act" style="display:grid;gap:8px">${q.trip !== undefined ? '' : shipCount() ? `<button class="b" data-a="salvage|${i}">Send a ship<small>back in ${clock(SALVAGE_TIME)}</small></button>` : '<button class="b off" data-a="say|You need a cargo ship">Needs a cargo ship</button>'}<button class="b alt" data-a="seejunk|${i}">Show me where</button></div></div>`).join('');
}
const birdChips = () => { const ids = birdIds(); return `<h3 class="sec">Satellites</h3>${ids.length ? `<div class="cities">${ids.map(id => { const k = id.slice(0, -1); return `<button data-a="sat|${id}" aria-pressed="${GL.follow === id}">${dotOf(k)}${birdName(k, +id.slice(-1))}</button>` }).join('')}</div>` : '<p class="note">None in orbit yet. Buy a scanner above, or launch satellites from Rocket HQ.</p>'}` };
function birdPage(id: string) {
  const k = id.slice(0, -1), i = +id.slice(-1), q = ORBITS[k], aim = (S.sea.aim || {})[id], cost = steerCost(), gain = k === 'scan' ? 'Watches the sea for pirates' : SATS[k].t;
  return { t: birdName(k, i), s: q.way, h: `${skyCard()}${raidCard()}<div class="st"><div>Now over<b style="white-space:normal">${live('over')}</b></div><div>Height<b class="num">${q.km} km</b></div></div><p class="note">${gain}${isBig(k) ? ', three times over' : ''}.</p>${k === 'scan' ? '' : `<div class="box"><div class="top"><h3>${live('fuel', id)}</h3></div>${fuelBar(k, i)}${fuelLeft(k, i) < .98 && CLOCK.ready ? `<div class="act">${btn(`refuel|${k}|${i}`, 'Refuel', refuelCost(k, i))}</div>` : '<p class="note" style="margin:6px 0 0">The tank is full.</p>'}</div>`}
    ${watcher(k) ? `<h3 class="sec">Guard an island</h3><p>${aim ? `Guarding <b>${MAPS[aim].n}</b>. Shipments to and from it are stopped half as often.` : 'Move this satellite over one island and pirates stop half as many ships going to or from it.'}</p>${S.maps.map(m => `<div class="row"><span class="n">${m === aim ? '🛡️' : '🏝️'}</span><span><b>${MAPS[m].n}</b><br><small>${m === aim ? 'Guarded now' : `Risk ${pct(laneRisk(m, m))} → ${pct(laneRisk(m, m) / 2)}`}</small></span>${m === aim ? `<button class="b alt" data-a="steer|${id}|0">Release</button>` : laneRisk(m, m) ? btn(`steer|${id}|${m}`, 'Guard', cost) : '<span class="note" style="margin:0">Safe</span>'}</div>`).join('')}` : ''}${birdChips()}`, f: '<button class="b alt" data-a="sat|">Back to the islands</button>' };
}
const pct = (v: number) => (v < .1 && v > 0 ? (v * 100).toFixed(1).replace(/\.0$/, '') : Math.round(v * 100)) + '%';
const mapPage = (V as any).map, baseIsle = (ACT as any).isle;
(V as any).map = () => { if (GL.follow && birdIds().includes(GL.follow)) return birdPage(GL.follow); GL.follow = ''; return mapPage() };
Object.assign(ACT, {
  isle: (m: string) => { GL.follow = ''; baseIsle(m) },
  sat: (id: string) => { sfx.tap(); GL.follow = id || ''; GL.loose = false; if (id) GL.td = innerWidth > 760 ? .72 : .62; else { GL.td = innerWidth > 760 ? .92 : .8; aimAt(onGlobe(GL.sel)) } render(false) },
  refuel: (k: string, i: string) => { const c = refuelCost(k, +i); spend(refuel(k, +i), c, () => { sfx.big(); toast(birdName(k, +i) + ' is full again', 'good') }) },
  fuelall: () => { const c = refuelAllCost(); const n = refuelAll(); spend(!!n, c, () => { sfx.big(); toast(`${n} satellite${n > 1 ? 's' : ''} refuelled`, 'good') }) },
  joinsat: (k: string) => spend(joinSats(k), JOIN_COST, () => { sfx.big(); toast(`Three became one: ${birdName(k, 0)}`, 'good') }),
  divert: () => { const c = divertCost(); spend(divert(), c, () => { sfx.big(); toast('A tug is pushing it out to sea', 'good'); seeSpot((S.space.drop || S.space.fall).to.u) }) },
  salvage: (i: string) => { if (!salvage(+i)) return sfx.no(); sfx.big(); toast('A ship is on its way to the wreckage', 'good'); save(); render(); seeSpot(S.space.junk[+i].u) },
  seezone: () => { sfx.tap(); const d = S.space.drop || S.space.fall; if (d && d.to) seeSpot(d.to.u) }, seejunk: (i: string) => { sfx.tap(); const q = S.space.junk[+i]; if (q) seeSpot(q.u) },
  dodge: () => { const c = dodgeCost(); spend(dodge(), c, () => { sfx.coin(); toast('It moved aside. The meteor flies on', 'good') }) },
  steer: (id: string, m: string) => { const c = +m ? steerCost() : 0; spend(steer(id, +m), c, () => { sfx.big(); GL.loose = false; toast(+m ? `${birdName(id.slice(0, -1), +id.slice(-1))} is moving over ${MAPS[+m].n}` : 'Back on its own orbit', 'good') }) },
});
/** Turn the globe to a point, opening the map first if need be. */
function seeSpot(u: number[]) { if (!GL.on) open('map'); GL.follow = ''; GL.td = innerWidth > 760 ? .8 : .68; aimAt(_b5.set(u[0], u[1], u[2]).clone()) }
/* what happens to the satellites while you play */
let skyWait = 0, dropShown: any = null, lastBird: any = null, scorch: { id: string; t: number } | null = null;
HOOKS.push(dt => {
  if (!playing || launchT >= 0) return; const d = S.space.drop;
  // the last seconds: a fireball over the globe, or right over the city if that is where you are looking
  if (d && d !== dropShown && d.left <= 7.2) { dropShown = d; if (GL.on) { const to = new THREE.Vector3(...d.to.u), from = lastBird || new THREE.Vector3(to.z, .3, -to.x).normalize().multiplyScalar(.8).add(to).setLength(GR + 2.6); burnUp(from, to) } }
  if (d && d.to.id && d.left < 3.2 && !GL.on && PLOT[d.to.id].map === W.id && physOn()) { const p = PLOT[d.to.id], k = d.left / 3.2; for (let i = 0; i < 3; i++) puff(p.x + 70 * k + Math.random() * 2, 6 + 95 * k + Math.random() * 2, p.z - 50 * k + Math.random() * 2, { r: 1.6, grow: 1.4, life: 1.1, a: .9, c: i ? FLAME : SOOT }) }
  if (scorch) { scorch.t -= dt; const p = PLOT[scorch.id], e: any = W.plots[scorch.id]; if (scorch.t < 0 || !e || !S.b[scorch.id]) scorch = null; else if (physOn() && Math.random() < dt * 14) puff(p.x + (Math.random() - .5) * 6, e.top * .8 + 1, p.z + (Math.random() - .5) * 6, { vy: 4, lift: 3, r: 1.4, grow: 2, life: 3, a: .5, c: SOOT }) }
  skyWait += dt; if (skyWait < .2) return; const watched = S.space.fall || S.space.rock, w0 = watched && BIRDS.find(q => q.id === watched.k + watched.i); if (w0) lastBird = w0.p.clone(); const e = stepSats(skyWait); skyWait = 0; if (!e) return;
  const n = SATS[e.k].n, name = n.toLowerCase(), city = S.space.drop && S.space.drop.to.id ? ` It is heading for ${MAPS[S.space.drop.to.m].n}!` : '';
  if (e.t === 'rock' && !minded('rock')) { sfx.no(); toast(`Meteor heading for a ${name}! Open Map`, 'bad') }
  if (e.t === 'fall' && !minded('fuel')) { sfx.no(); toast(`${n} is out of fuel and falling! Open Map`, 'bad') }
  if (e.t === 'miss') { sfx.coin(); toast('The meteor missed', 'good') }
  if (e.t === 'burn' || e.t === 'hit') { sfx.no(); toast(e.t === 'hit' ? `Hit! The ${name} is coming down.${city}` : `${n} burns up in the atmosphere.${city}`, 'bad'); hud(); if (GL.on) seeSpot(S.space.drop.to.u) }
  if (e.t === 'sea' && !minded('junk')) { toast('Wreckage is afloat. Send a ship to bring it in: open Map') }
  if (e.t === 'salvage') { sfx.big(); toast(`Wreckage brought in: +${fmt(e.val)}`, 'good'); hud() }
  if (e.t === 'city') { const p = PLOT[e.id], here = p.map === W.id && !GL.on; sfx.no(); toast(`Wreckage hit your ${KINDS[S.b[e.id].k].n.toLowerCase()} on ${MAPS[p.map].n}. ${e.saved ? 'Insurance repaired most of it' : 'Tap it to repair'}`, 'bad'); hud();
    if (here) { thud(.5); bump(.5); const q: any = W.plots[e.id]; dustRing(p.x, p.z, p.size === 2 ? 15 : 7, 9); if (physOn()) for (let i = 0; i < 40; i++) puff(p.x + (Math.random() - .5) * 8, q.top * .8 + Math.random() * 3, p.z + (Math.random() - .5) * 8, { vx: (Math.random() - .5) * 14, vz: (Math.random() - .5) * 14, vy: 5 + Math.random() * 9, r: 1.8, grow: 2, life: 1.4, a: .9, c: i % 3 ? FLAME : SOOT }); scorch = { id: e.id, t: 14 }; if (!ui && !placing) goTo(p.x, p.z, Math.min(C.td, 120)) } }
  save(); if (ui && (ui.v === 'map' || ui.v === 'space' || ui.v === 'bld')) redraw();
});
