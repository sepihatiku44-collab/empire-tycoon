/* ---------- PHYSICS: gravity, collisions, springs, pendulums, buoyancy and wind ----------
   Only for show: nothing here touches money or time. Units: 1 is about 1.3 m, G is a little strong so that it reads at city scale. */
const G = 12, SEA = -1.5;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const physOn = () => (S.set.phys ?? !calm) && !S.set.saver;

/* wind: a steady breeze with gusts, much stronger in a storm */
const WIND = { x: 1, z: 0, f: .35 };
function stepWind(t: number) {
  const gust = .5 + .5 * Math.sin(t * .37) * Math.sin(t * .83 + 1.7), a = .5 + Math.sin(t * .05) * .5;
  WIND.f = (.25 + .35 * gust) * (1 - storm) + (1.1 + .7 * gust) * storm; WIND.x = Math.cos(a); WIND.z = Math.sin(a);
  U.wind.value.set(WIND.x * WIND.f, WIND.z * WIND.f, WIND.f); waterU.swell.value = 1 + storm * 1.5;
}
/** Height of the sea at a point: the same sum of waves as the water shader. */
const waveAt = (x: number, z: number, t: number) => SEA + (Math.sin(x * .09 + t * .9) * .3 + Math.sin(z * .13 - t * 1.1 + x * .05) * .25) * waterU.swell.value;
/** Ground height, or null over open water. */
const groundAt = (x: number, z: number) => Math.abs(x) < W.hw + 24 && Math.abs(z) < W.hd + 22 || (z > 0 && z < W.hd + 40 && x > W.quay.x0 - 3 && x < W.quay.x1 + 3) ? .22 : null;

/* ---------- rigid bodies: boxes and coins ---------- */
interface Rigid { p: XYZ; v: XYZ; w: XYZ; q: any; hx: number; hy: number; hz: number; r: number; k: number; e: number; t: number; life: number; still: number; coin: boolean; c: any; skip: any }
type XYZ = { x: number; y: number; z: number };
let bodies: Rigid[] = [], bodyMesh: any = null, coinMesh: any = null, dropMesh: any = null;
const BODY_MAX = () => HI() ? 190 : 100;
const _p = new THREE.Vector3, _r = new THREE.Vector3, _s3 = new THREE.Vector3, _dq = new THREE.Quaternion;
function bodyMeshes() {
  if (bodyMesh) return;
  bodyMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshLambertMaterial, 190);
  coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 2, 18), new THREE.MeshStandardMaterial({ color: '#e0a92e', metalness: .75, roughness: .3 }), 190);
  dropMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0b1416', transparent: true, opacity: .28, depthWrite: false }), 190);
  for (const m of [bodyMesh, coinMesh, dropMesh]) { m.frustumCulled = false; m.count = 0; scene.add(m) }
}
function addBody(x: number, y: number, z: number, hx: number, hy: number, hz: number, v: XYZ, o: { c?: any; coin?: boolean; life?: number; skip?: any } = {}) {
  if (bodies.length >= BODY_MAX()) { const i = bodies.findIndex(b => b.still > 10); bodies.splice(Math.max(0, i), 1) }
  const n = () => Math.random() - .5;
  bodies.push({ p: { x, y, z }, v: { ...v }, w: { x: n() * 9, y: n() * 9, z: n() * 9 }, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(n() * 6, n() * 6, n() * 6)), hx, hy, hz, r: (hx + hy + hz) / 3 * 1.15, k: (hx * hx + hy * hy + hz * hz) * 2 / 9, e: o.coin ? .45 : .24, t: 0, life: o.life || 5, still: 0, coin: !!o.coin, c: o.c, skip: o.skip });
}
/** One contact at offset r from the centre, against a surface with an upward normal. */
function contact(b: Rigid, rx: number, ry: number, rz: number, depth: number) {
  const { v, w } = b, vx = v.x + w.y * rz - w.z * ry, vy = v.y + w.z * rx - w.x * rz, vz = v.z + w.x * ry - w.y * rx;
  b.p.y += depth * .35;
  if (vy >= 0) return;
  const j = -(1 + (vy < -1.2 ? b.e : 0)) * vy / (1 + (rx * rx + rz * rz) / b.k), slide = Math.hypot(vx, vz);
  let fx = 0, fz = 0;
  if (slide > 1e-3) { const stop = slide / (1 + (ry * ry) / b.k), f = Math.min(.55 * j, stop) / slide; fx = -vx * f; fz = -vz * f }
  v.x += fx; v.y += j; v.z += fz;
  w.x += (ry * fz - rz * j) / b.k; w.y += (rz * fx - rx * fz) / b.k; w.z += (rx * j - ry * fx) / b.k;
}
function stepBody(b: Rigid, h: number, t: number, walls: Box3D[]) {
  const { p, v, w } = b;
  v.y -= G * h;
  const air = Math.exp(-h * .12); v.x = v.x * air + WIND.x * WIND.f * h * .4; v.z = v.z * air + WIND.z * WIND.f * h * .4;
  p.x += v.x * h; p.y += v.y * h; p.z += v.z * h;
  const wl = Math.hypot(w.x, w.y, w.z);
  if (wl > 1e-4) { const a = Math.min(wl, 24) * h; _dq.set(w.x / wl * Math.sin(a / 2), w.y / wl * Math.sin(a / 2), w.z / wl * Math.sin(a / 2), Math.cos(a / 2)); b.q.premultiply(_dq).normalize() }
  // walls of standing buildings
  for (const a of walls) {
    if (a === b.skip || p.y > a.max.y || p.x < a.min.x + 1.6 - b.r || p.x > a.max.x - 1.6 + b.r || p.z < a.min.z + 1.6 - b.r || p.z > a.max.z - 1.6 + b.r) continue;
    const l = p.x - a.min.x - 1.6 + b.r, r = a.max.x - 1.6 + b.r - p.x, n = p.z - a.min.z - 1.6 + b.r, f = a.max.z - 1.6 + b.r - p.z, m = Math.min(l, r, n, f);
    if (m > 2) continue;
    if (m === l) { p.x -= l; v.x = -Math.abs(v.x) * .4 } else if (m === r) { p.x += r; v.x = Math.abs(v.x) * .4 } else if (m === n) { p.z -= n; v.z = -Math.abs(v.z) * .4 } else { p.z += f; v.z = Math.abs(v.z) * .4 }
  }
  const floor = groundAt(p.x, p.z);
  if (floor === null) { // afloat: push up by the depth under water, with heavy drag
    const under = waveAt(p.x, p.z, t) - p.y + b.hy;
    if (under > 0) { v.y += Math.min(1, under / (b.hy * 2)) * G * (b.coin ? .5 : 1.7) * h; const d = Math.exp(-h * 2.6); v.x *= d; v.y *= d; v.z *= d; w.x *= d; w.y *= d; w.z *= d }
    return;
  }
  if (p.y - floor < b.hx + b.hy + b.hz) {
    let touch = 0;
    for (let i = 0; i < 8; i++) {
      _r.set(i & 1 ? b.hx : -b.hx, i & 2 ? b.hy : -b.hy, i & 4 ? b.hz : -b.hz).applyQuaternion(b.q);
      const depth = floor - (p.y + _r.y); if (depth > 0) { contact(b, _r.x, _r.y, _r.z, depth); touch++ }
    }
    if (touch) { const d = Math.exp(-h * 1.6); w.x *= d; w.y *= d; w.z *= d; b.still = Math.hypot(v.x, v.y, v.z) + Math.hypot(w.x, w.y, w.z) * b.r < .55 ? b.still + 1 : 0 }
  }
}
function stepBodies(dt: number, t: number) {
  if (!bodies.length) { if (bodyMesh && (bodyMesh.count || coinMesh.count)) bodyMesh.count = coinMesh.count = dropMesh.count = 0; return }
  bodyMeshes();
  const walls = Object.values(W.plots).filter((e: any) => e.top > 4.5 && e.box).map((e: any) => e.box), n = Math.max(1, Math.min(6, Math.ceil(dt / .017))), h = dt / n;
  for (let s = 0; s < n; s++) {
    for (const b of bodies) if (b.still < 14) stepBody(b, h, t, walls);
    // bodies against each other, as spheres
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j]; if (a.still >= 14 && b.still >= 14) continue;
      const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z, R = a.r + b.r, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= R * R || d2 < 1e-6) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d, push = (R - d) * .25, ma = a.k ** 1.5, mb = b.k ** 1.5, ka = mb / (ma + mb), kb = 1 - ka;
      a.p.x -= nx * push * ka; a.p.y -= ny * push * ka; a.p.z -= nz * push * ka; b.p.x += nx * push * kb; b.p.y += ny * push * kb; b.p.z += nz * push * kb;
      const vn = (b.v.x - a.v.x) * nx + (b.v.y - a.v.y) * ny + (b.v.z - a.v.z) * nz; if (vn >= 0) continue;
      const j2 = -1.15 * vn; a.v.x -= nx * j2 * ka; a.v.y -= ny * j2 * ka; a.v.z -= nz * j2 * ka; b.v.x += nx * j2 * kb; b.v.y += ny * j2 * kb; b.v.z += nz * j2 * kb;
      if (vn < -1) a.still = b.still = 0;
    }
  }
  let nb = 0, nc = 0, nd = 0;
  for (const b of bodies) {
    b.t += dt; const k = Math.max(0, Math.min(1, (b.life - b.t) / .6));
    _m.compose(_p.set(b.p.x, b.p.y, b.p.z), b.q, _s3.set(b.hx * k, b.hy * k, b.hz * k));
    if (b.coin) coinMesh.setMatrixAt(nc++, _m); else { bodyMesh.setMatrixAt(nb, _m); bodyMesh.setColorAt(nb++, b.c) }
    const f = groundAt(b.p.x, b.p.z); if (f !== null && b.p.y < 14) { const r = b.r * 1.5 * k * (1 - Math.max(0, b.p.y - f) / 16); _m.compose(_p.set(b.p.x, f + .08, b.p.z), _q.identity(), _s3.set(r, 1, r)); dropMesh.setMatrixAt(nd++, _m) }
  }
  bodies = bodies.filter(b => b.t < b.life && b.p.y > -6);
  bodyMesh.count = nb; coinMesh.count = nc; dropMesh.count = nd;
  for (const m of [bodyMesh, coinMesh, dropMesh]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true }
}
/** Coins thrown up from a delivery; they fall, bounce and roll to a stop. */
function coinBurst(at: XYZ | null, n = 6) {
  if (!at || !physOn() || document.hidden) return;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = 1 + Math.random() * 2.4; addBody(at.x, at.y, at.z, .5, .08, .5, { x: Math.cos(a) * s, y: 6 + Math.random() * 3, z: Math.sin(a) * s }, { coin: true, life: 3.4 }) }
}

/* ---------- dust and smoke: soft puffs that rise, spread and drift with the wind ---------- */
interface Puff { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; r: number; grow: number; a: number; c: number[]; lift: number }
const PUFFS = 420, puffCap = () => (autoQ() ? [1, .7, .4, .25][QL] : 1) * (launchT >= 0 ? (HI() ? 420 : 190) : HI() ? 260 : 130); let puffs: Puff[] = [], puffMesh: any = null;
function puffPoints() {
  if (puffMesh) return;
  const g = new THREE.BufferGeometry;
  for (const [k, n] of [['position', 3], ['tone', 3], ['look', 2]] as [string, number][]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(PUFFS * n), n));
  puffMesh = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uNoise: U.noise, uDay: U.day, px: { value: 1 }, sky: waterU.sky },
    vertexShader: 'attribute vec3 tone;attribute vec2 look;uniform float px;varying vec3 vC;varying float vA,vS,vD;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vC=tone;vA=look.y;vS=position.x*.37+position.z*.21;vD=-m.z;gl_PointSize=min(900.,look.x*px/-m.z);gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform sampler2D uNoise;uniform float uDay;uniform vec3 sky;varying vec3 vC;varying float vA,vS,vD;
     void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),n=texture2D(uNoise,gl_PointCoord*.32+vS).g;float a=smoothstep(1.,.15,r+(n-.5)*.75)*vA;if(a<.01)discard;
      vec3 c=vC*(.78+.34*(-p.y*.5+.5)+(n-.5)*.35)*mix(.22,1.,uDay);
      gl_FragColor=vec4(c,a);
      #include <tonemapping_fragment>
      gl_FragColor.rgb=mix(gl_FragColor.rgb,sky,smoothstep(330.,900.,vD));
      #include <colorspace_fragment>
     }`,
  }));
  puffMesh.frustumCulled = false; puffMesh.renderOrder = 2; scene.add(puffMesh);
}
const DUST = [.62, .56, .47], SMOKE = [.6, .6, .6];
function puff(x: number, y: number, z: number, o: Partial<Puff> = {}) { if (puffs.length < puffCap()) puffs.push({ x, y, z, vx: 0, vy: 0, vz: 0, t: 0, life: 2, r: 1, grow: 1.5, a: .5, c: DUST, lift: 0, ...o }) }
function dustRing(x: number, z: number, half: number, force: number, n = 22) {
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .3, c = Math.cos(a), s = Math.sin(a), k = half / Math.max(Math.abs(c), Math.abs(s)), f = force * (.6 + Math.random() * .7); puff(x + c * k, .6, z + s * k, { vx: c * f, vz: s * f, vy: .5 + Math.random(), r: .9 + Math.random(), grow: 2.2, life: 1 + Math.random() * .9, a: .42 }) }
}
function stepPuffs(dt: number) {
  if (!puffs.length && !(puffMesh && puffMesh.visible)) return;
  puffPoints(); puffMesh.visible = puffs.length > 0;
  const g = puffMesh.geometry, P0 = g.attributes.position, T0 = g.attributes.tone, L0 = g.attributes.look, drag = Math.exp(-dt * 2.2);
  puffMesh.material.uniforms.px.value = R.domElement.height / Math.tan(cam.fov * Math.PI / 360);
  let n = 0;
  for (const p of puffs) {
    // drag pulls each puff towards the speed of the air around it, which also rises if the smoke is warm
    const ax = WIND.x * WIND.f * 4.5, az = WIND.z * WIND.f * 4.5, up = p.lift * Math.exp(-p.t * .5);
    p.vx = ax + (p.vx - ax) * drag; p.vz = az + (p.vz - az) * drag; p.vy = up + (p.vy - up) * drag;
    p.x += p.vx * dt; p.y = Math.max(.4, p.y + p.vy * dt); p.z += p.vz * dt; p.t += dt;
    const k = p.t / p.life; P0.setXYZ(n, p.x, p.y, p.z); T0.setXYZ(n, p.c[0], p.c[1], p.c[2]); L0.setXY(n++, p.r + p.grow * p.t, p.a * Math.min(1, k * 8) * Math.max(0, 1 - k));
  }
  puffs = puffs.filter(p => p.t < p.life);
  g.setDrawRange(0, n); P0.needsUpdate = T0.needsUpdate = L0.needsUpdate = true;
}
/* working factories smoke from their chimneys */
let smokeWait = 0;
function stepSmoke(dt: number) {
  smokeWait -= dt; if (smokeWait > 0) return; smokeWait = .28;
  const v: number[][] = [];
  for (const id in W.plots) { const e: any = W.plots[id]; if (e.vents && S.b[id] && !S.b[id].done && factoryState[id] === 'Running') for (const q of e.vents) v.push(q) }
  v.sort((a, b) => Math.hypot(a[0] - C.x, a[2] - C.z) - Math.hypot(b[0] - C.x, b[2] - C.z));
  for (const [x, y, z] of v.slice(0, 9)) puff(x + (Math.random() - .5) * .3, y, z + (Math.random() - .5) * .3, { vy: 3, lift: 2.2, r: .7, grow: 1.25, life: 4.2, a: .34, c: SMOKE });
}

/* ---------- buildings: they drop into place on a spring, and collapse when sold ---------- */
function stepDrop(e: any, dt: number) {
  const o = e.o; if (!o) return void delete e.pop;
  if (!physOn()) { o.position.y = .25; o.scale.setScalar(1); delete e.pop; R.shadowMap.needsUpdate = true; return }
  const d = e.pop || (e.pop = { y: Math.min(9, 3.5 + e.top * .14), v: 0, s: 0, sv: 0, hit: false });
  for (let i = 0; i < 4; i++) { const h = dt / 4;
    if (!d.hit) { d.v += G * 1.6 * h; d.y -= d.v * h; if (d.y <= 0) { d.y = 0; d.hit = true; d.sv = -d.v * .17; dustRing(e.p.x, e.p.z, e.p.size === 2 ? 15 : 7.2, 5); bump(d.v * .02); thud(.09) } }
    else { d.sv += (-420 * d.s - 13 * d.sv) * h; d.s += d.sv * h }
  }
  o.position.y = .25 + d.y; o.scale.set(1 - d.s * .45, 1 + d.s, 1 - d.s * .45);
  if (d.hit && Math.abs(d.s) < .0015 && Math.abs(d.sv) < .03) { o.position.y = .25; o.scale.setScalar(1); delete e.pop; R.shadowMap.needsUpdate = true }
}
interface Falling { o: any; y: number; v: number; top: number; half: number; x: number; z: number; owed: number; tilt: number; bits: { at: any; c: any }[]; w: any; box: any }
let falling: Falling[] = [];
/** Take a sold building off its plot and let it fall. Call before the plot is redrawn. */
function collapse(id: string) {
  const e: any = W.plots[id]; if (!e || !e.o || !physOn()) return;
  const o = e.o, bits: Falling['bits'] = []; if (e.arrow) e.arrow.visible = false;
  // debris takes its colours from the walls it came from
  o.updateMatrixWorld(true);
  o.traverse((m: any) => { if (m.material !== MAT.solid || !m.geometry) return; const P1 = m.geometry.attributes.position, C1 = m.geometry.attributes.color; for (let i = 0; i < 60; i++) { const k = Math.random() * P1.count | 0; if (P1.getY(k) > Math.min(2.6, e.top * .3)) bits.push({ at: P1.getY(k), c: new THREE.Color(C1.getX(k), C1.getY(k), C1.getZ(k)) }) } });
  o.scale.setScalar(1); e.o = null; delete e.pop;
  falling.push({ o, y: 0, v: 0, top: e.top, half: e.p.size === 2 ? 11 : 5, x: e.p.x, z: e.p.z, owed: 0, tilt: (Math.random() - .5) * .16, bits, w: W, box: e.box });
  // the charges go off: dust bursts from the foot of every wall
  dustRing(e.p.x, e.p.z, e.p.size === 2 ? 10 : 4.8, 7, 30); for (const f of falling.slice(-1)) f.owed = 9;
  thud(.16, 1.1);
}
function stepFalling(dt: number) {
  for (const f of falling) {
    if (f.w !== W) { f.y = 1e9; continue }
    // each storey met on the way down takes some of the speed, so it falls slower than a stone
    f.v += G * .72 * dt; const dy = f.v * dt; f.y += dy;
    f.o.position.y = .25 - f.y; f.o.rotation.z = f.tilt * f.y / f.top; f.o.position.x = f.x + Math.sin(f.y * 9) * .07;
    const left = f.top - f.y; f.owed += dy / f.top * (f.half > 8 ? 105 : 55) + dt * 16; let first = true;
    while (f.owed > 1 && f.bits.length) { f.owed--;
      const b = f.bits[Math.random() * f.bits.length | 0], side = Math.random() * 6.283, c = Math.cos(side), s = Math.sin(side), k = f.half * (.35 + Math.random() * .65), out = 1.5 + Math.random() * 4.5, z = f.half > 8 ? 1.5 : 1;
      addBody(f.x + c * k, .8 + Math.random() * Math.max(2, Math.min(14, left * .5)), f.z + s * k, (.18 + Math.random() * .5) * z, (.12 + Math.random() * .22) * z, (.18 + Math.random() * .5) * z, { x: c * out, y: 1 + Math.random() * 4, z: s * out }, { c: b.c, life: 4.5 + Math.random() * 2, skip: f.box });
      for (let q = first ? 3 : 1; q--;) { const u = Math.random() * 6.283, cu = Math.cos(u), su = Math.sin(u); puff(f.x + cu * f.half, .6 + Math.random() * 1.6, f.z + su * f.half, { vx: cu * out * 1.3, vz: su * out * 1.3, vy: 1 + Math.random() * 3, r: 2.4 + Math.random() * 2.4, grow: 3, life: 1.8 + Math.random() * 1.6, a: .55 }) } first = false;
    }
    bump(Math.min(.012, f.v * .0016));
    if (f.y > f.top) { dustRing(f.x, f.z, f.half + 1, 6, 26); thud(.14, .7) }
  }
  const done = falling.filter(f => f.y > f.top); if (done.length) { for (const f of done) free(f.o); falling = falling.filter(f => f.y <= f.top); R.shadowMap.needsUpdate = true }
}
/* a jolt through the ground: the camera rides it out on a damped spring */
const JOLT = { y: 0, v: 0 };
function bump(k: number) { JOLT.v -= Math.min(.5, k) * 14 }
function stepJolt(dt: number) { for (let i = 0; i < 4; i++) { JOLT.v += (-520 * JOLT.y - 16 * JOLT.v) * dt / 4; JOLT.y += JOLT.v * dt / 4 } if (Math.abs(JOLT.y) > .002) cam.position.y += JOLT.y;
  if (quakeT > 0 && !calm) { const k = Math.min(1, quakeT / 1.5) * Math.min(1, (6 - quakeT) * 2); cam.position.x += Math.sin(elapsed * 47) * k * .5; cam.position.y += Math.sin(elapsed * 59 + 2) * k * .35 }
  if (shake > .002 && !calm) { const t = elapsed; cam.position.x += Math.sin(t * 71) * Math.sin(t * 23) * shake; cam.position.y += Math.sin(t * 83 + 1) * Math.sin(t * 31) * shake } }
const thud = (vol: number, len = .28) => { beep(58, len, vol, 'sine'); beep(41, len * 1.3, vol * .8, 'triangle') };

/* ---------- loads on cables ---------- */
/** A pendulum in two directions. The pivot moves; the load lags behind it, overshoots and swings. */
class Sway {
  a = 0; b = 0; va = 0; vb = 0; x = NaN; z = 0; ux = 0; uz = 0;
  step(dt: number, x: number, z: number, L: number) {
    if (!(dt > 0)) return;
    const ux = (x - this.x) / dt, uz = (z - this.z) / dt, jump = !(Math.hypot(x - this.x, z - this.z) < 4);
    let ax = jump ? 0 : (ux - this.ux) / dt, az = jump ? 0 : (uz - this.uz) / dt; const lim = (q: number) => Math.max(-14, Math.min(14, q));
    this.x = x; this.z = z; this.ux = jump ? 0 : ux; this.uz = jump ? 0 : uz; ax = lim(ax) - WIND.x * WIND.f * .9; az = lim(az) - WIND.z * WIND.f * .9;
    for (let i = 0; i < 3; i++) { const h = dt / 3; this.va += (-(G * Math.sin(this.a) + ax * Math.cos(this.a)) / L - this.va * .55) * h; this.vb += (-(G * Math.sin(this.b) + az * Math.cos(this.b)) / L - this.vb * .55) * h; this.a += this.va * h; this.b += this.vb * h }
    this.a = Math.max(-.7, Math.min(.7, this.a)); this.b = Math.max(-.7, Math.min(.7, this.b));
  }
  /** hang an object L below the pivot */
  hang(o: any, x: number, y: number, z: number, L: number) { o.position.set(x + Math.sin(this.a) * L, y - Math.cos(this.a) * Math.cos(this.b) * L, z + Math.sin(this.b) * L); o.rotation.set(-this.b, 0, this.a) }
}

/* ---------- vehicles: weight shifts on the springs ---------- */
function suspend(m: any, dt: number, accel: number, turn: number) {
  const s = m.sus || (m.sus = { p: 0, vp: 0, r: 0, vr: 0 }); m.o.rotation.order = 'YXZ';
  if (!physOn()) { m.o.rotation.x = m.o.rotation.z = 0; return }
  const pt = Math.max(-.05, Math.min(.05, -accel * .0045)), rt = Math.max(-.07, Math.min(.07, turn * .0055));
  for (let i = 0; i < 3; i++) { const h = dt / 3; s.vp += ((pt - s.p) * 90 - s.vp * 7) * h; s.p += s.vp * h; s.vr += ((rt - s.r) * 80 - s.vr * 6) * h; s.r += s.vr * h }
  m.o.rotation.x = s.p; m.o.rotation.z = s.r;
}

/* ---------- boats: lifted by the water under the bow, stern and both sides ---------- */
function floatBoat(o: any, len: number, beam: number, draft: number, dt: number, t: number, heel = 0) {
  const s = o.userData.sea || (o.userData.sea = { y: o.position.y, v: 0, p: 0, vp: 0, r: 0, vr: 0 }), { x, z } = o.position, a = o.rotation.y, fx = Math.sin(a), fz = Math.cos(a);
  const at = (l: number, b: number) => waveAt(x + fx * l + fz * b, z + fz * l - fx * b, t);
  const bow = at(len / 2, 0), stern = at(-len / 2, 0), left = at(0, beam / 2), right = at(0, -beam / 2);
  const y = (bow + stern + left + right) / 4 + draft, p = -Math.atan2(bow - stern, len), r = Math.atan2(left - right, beam) * .8 + heel * WIND.f;
  const k = 220 / (len + 4), d = Math.sqrt(k) * .7;  // a long hull is heavy and answers slowly
  for (let i = 0; i < 3; i++) { const h = dt / 3; s.v += ((y - s.y) * k - s.v * d) * h; s.y += s.v * h; s.vp += ((p - s.p) * k - s.vp * d) * h; s.p += s.vp * h; s.vr += ((-r - s.r) * k - s.vr * d) * h; s.r += s.vr * h }
  if (Math.abs(s.y - y) > 3) s.y = y;
  o.rotation.order = 'YXZ'; o.position.y = s.y; o.rotation.x = s.p; o.rotation.z = s.r;
}

function stepPhysics(dt: number, t: number) {
  if (dt <= 0) return;
  for (const [o, len, beam, draft, heel] of (W as any).boats || []) floatBoat(o, len, beam, draft, dt, t, heel);
  for (const id in W.plots) { const e: any = W.plots[id]; if (e.load) { const L = e.load.L + Math.sin(t * .4 + e.p.x) * e.load.L * .3; e.load.sw.step(dt, e.load.x + Math.sin(t * .6 + e.p.z) * .7, e.load.z, L); e.load.sw.hang(e.load.o, e.load.x + Math.sin(t * .6 + e.p.z) * .7, e.load.y, e.load.z, L); e.load.cable.scale.y = L } }
  if (physOn()) stepSmoke(dt); else if (launchT < 0 && (bodies.length || puffs.length || falling.length)) { bodies = []; puffs = []; falling.forEach(f => free(f.o)); falling = [] }
  stepFalling(dt); stepBodies(dt, t); stepPuffs(dt);
}
