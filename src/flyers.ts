/* ---------- FLYERS: the private helicopter and the flying cars of Rocket HQ ---------- */
/* a part that spins on its own: blades with a faint disc behind them */
function spinner(r: number, blades: number, chord: number, col = '#2b3236') {
  const g = new Geo;
  for (let i = 0; i < blades; i++) g.at(0, 0, 0, i * 6.28319 / blades, q => q.box(r / 2, 0, 0, r, .07, chord, col, { bot: 1 }).box(r * .93, .005, 0, r * .14, .08, chord, '#f2c14e', { bot: 1 }));
  g.cyl(0, -.05, 0, r * .08, r * .06, .3, '#59666c', { n: 8 });
  const o = g.mesh(false, false);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: '#9fb0b8', transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = .08; o.add(disc);
  return o;
}
/* a side view (length, height) given width w, so bodies can have a real nose and tail */
const profile = (g: Geo, pts: number[][], w: number, col: string, m?: MatKey) => g.at(0, 0, 0, -Math.PI / 2, q => q.ext(pts, 0, w, col, m ? { m } : {}));

function makeHeli(col: string) {
  const g = new Geo;
  profile(g, [[-1.8, -.55], [1.9, -.75], [3.1, -.35], [3.3, .15], [2.4, .85], [.9, 1.25], [-1.2, 1.2], [-2.2, .55]], 2.2, col);
  profile(g, [[1.35, .15], [3.34, .15], [2.45, .9], [1.35, 1.15]], 2.04, '#3f6f86', 'glass');   // windscreen
  profile(g, [[-.6, .2], [.9, .2], [.9, .95], [-.6, .95]], 2.26, '#3f6f86', 'glass');           // cabin windows
  profile(g, [[-1.8, -.2], [2.9, -.38], [2.9, -.2], [-1.8, 0]], 2.3, '#f7f7f3');                  // stripe
  profile(g, [[-7, .55], [-2, .05], [-2, .8], [-7, .85]], .55, col);                              // tail boom
  profile(g, [[-7.6, .6], [-6.6, .6], [-7.1, 2.4], [-7.75, 2.4]], .16, '#f7f7f3');                // fin
  g.box(0, .68, -6.2, 2.6, .1, .55, col, { bot: 1 });                                             // stabiliser
  g.box(0, 1.2, -.2, 1.4, .5, 2, '#d7dcde', { t: .7 }).cyl(0, 1.7, 0, .16, .12, .65, '#3a4448', { n: 8 });
  for (const s of [-1.15, 1.15]) {                                                                // skids
    g.box(s, -1.5, .2, .16, .14, 4.4, '#3a4448', { bot: 1 }).box(s, -1.38, 2.5, .16, .24, .3, '#3a4448');
    for (const z of [-.8, 1.3]) g.box(s * .9, -1.4, z, .12, .85, .14, '#3a4448');
  }
  g.box(0, -.85, 2.2, .3, .12, .3, '#fff6dc', { m: 'light', bot: 1 }).box(0, 2.42, -7.45, .18, .18, .18, '#ff4a3d', { m: 'light' });
  const o = g.mesh(true, false), main = spinner(5.6, 4, .34), tail = spinner(1.05, 3, .16), hub = new THREE.Group;
  main.position.y = 2.36; o.add(main);
  hub.position.set(.38, .9, -7.15); hub.rotation.z = -Math.PI / 2; hub.add(tail); o.add(hub);
  return { o, spin: (t: number) => { main.rotation.y = t * 19; tail.rotation.y = t * 31; } };
}

/* flies from spot to spot: leans forward to speed up, flares to stop, hovers, then turns for the next */
function heliFly(o: Group3, t: number) {
  const P = [[-.55, -.4, 24], [.45, -.55, 30], [.6, .35, 22], [-.2, .6, 34], [-.65, .2, 26]];
  const LEG = 16, HOVER = 5, u = t / LEG, i = Math.floor(u) % P.length, f = (u - Math.floor(u)) * LEG;
  const a = P[i], b = P[(i + 1) % P.length], k = Math.max(0, (f - HOVER) / (LEG - HOVER));
  const e = k * k * k * (k * (k * 6 - 15) + 10), acc = k > 0 ? 60 * k * (2 * k * k - 3 * k + 1) : 0;
  const yawOf = (p: number[], q: number[]) => Math.atan2((q[0] - p[0]) * W.hw, (q[1] - p[1]) * W.hd);
  const prev = yawOf(P[(i + P.length - 1) % P.length], a), next = yawOf(a, b), turn = Math.atan2(Math.sin(next - prev), Math.cos(next - prev));
  const h = Math.min(1, f / HOVER), bank = f < HOVER ? -turn * Math.sin(h * Math.PI) * .06 : 0;
  o.position.set((a[0] + (b[0] - a[0]) * e) * W.hw, a[2] + (b[2] - a[2]) * e + Math.sin(t * 1.7) * .35, (a[1] + (b[1] - a[1]) * e) * W.hd);
  o.rotation.order = 'YXZ';
  o.rotation.set(acc * .032 + Math.sin(t * 1.3) * .012, prev + turn * h * h * (3 - 2 * h), bank + Math.sin(t * .9) * .015);
}

/* a flying car: sleek body, glass canopy, four ducted fans, head and tail lights */
function makeCar(col: string) {
  const g = new Geo;
  profile(g, [[-2.3, 0], [-1.6, -.32], [1.7, -.32], [2.55, .02], [2.3, .3], [1.1, .55], [-1.9, .62], [-2.4, .4]], 1.75, col);
  profile(g, [[-1.25, .55], [1.05, .53], [.35, 1.12], [-.65, 1.15]], 1.45, '#35586b', 'glass');
  g.box(0, 1.12, -.2, 1.35, .09, .85, col, { bot: 1 }).box(0, .6, -2.05, 1.9, .08, .45, '#2b3236', { bot: 1 });
  for (const s of [-.55, .55]) g.box(s, .02, 2.45, .42, .14, .12, '#fff6dc', { m: 'light', bot: 1 }).box(s, .24, -2.4, .45, .14, .1, '#ff4a3d', { m: 'light', bot: 1 });
  g.box(0, -.36, 0, 1.2, .05, 2.8, '#7fe3ff', { m: 'light', bot: 1 });
  const fans: Group3[] = [];
  for (const x of [-1.45, 1.45]) for (const z of [-1.45, 1.45]) {
    g.box(x * .72, -.05, z, .7, .12, .3, '#3a4448', { bot: 1 });
    for (let i = 0; i < 12; i++) g.at(x, 0, z, i * .5236, q => q.box(0, -.16, .66, .37, .3, .12, col, { bot: 1 }));
    const fan = spinner(.6, 5, .17, '#aab6bb'); fan.position.set(x, -.04, z); fans.push(fan);
  }
  const o = g.mesh(true, false); for (const f of fans) o.add(f);
  return { o, spin: (t: number) => fans.forEach((f, i) => (f.rotation.y = (i % 2 ? -t : t) * 26)) };
}

/* a business jet: lofted fuselage, swept wings with winglets, two engines at the tail and a T-tail. It faces +z. */
function makeJet(col: string) {
  const s = new Soft, white = '#eef0ef', belly = '#c3c8ca', trim = new THREE.Color(col).multiplyScalar(.8).getStyle();
  // fuselage stations: z, centre height, half width, half height
  const st = [[8.3, -.32, .02, .02], [8.15, -.3, .2, .17], [7.8, -.24, .4, .35], [7.2, -.12, .62, .58], [6.5, .02, .82, .8], [5.7, .12, .96, .97], [4.8, .16, 1.03, 1.05], [3, .16, 1.05, 1.07], [0, .16, 1.05, 1.07], [-2.4, .17, 1.04, 1.06], [-4.2, .26, .92, .95], [-5.8, .42, .7, .74], [-7.2, .62, .42, .46], [-8.3, .78, .17, .2], [-8.6, .82, .03, .03]];
  const curve = new THREE.CatmullRomCurve3(st.map(q => new THREE.Vector3(q[0], q[1], q[2]))), high = new THREE.CatmullRomCurve3(st.map(q => new THREE.Vector3(q[0], q[3], 0))), M = 64, K = 36;
  const rings: P3[][] = []; for (let i = 0; i <= M; i++) { const a = curve.getPoint(i / M), b = high.getPoint(i / M).y; rings.push(Array.from({ length: K }, (_, j) => { const t = (j + .5) / K * 6.28319; return [Math.cos(t) * a.z, a.y + Math.sin(t) * b, a.x] })) }
  s.loft(rings, (i, j, p) => {
    const t = Math.atan2(p[1] - .16, Math.abs(p[0]));
    if (p[2] > 5.75 && p[2] < 6.9 && t > .2 && p[1] > .3 + (6.9 - p[2]) * .1 && Math.abs(p[0]) > .05) return '#141c22';   // flight deck glass
    if (p[2] < 5.4 && t > -.38 - (5.4 - p[2]) * .012 && t < -.2 - (5.4 - p[2]) * .012) return trim;
    return t < -.55 ? belly : white;
  });
  for (const q of [-1, 1]) {
    // cabin windows, laid on the curve of the hull
    for (let i = 0; i < 7; i++) { const z = 4.1 - i * 1.12, f = .3, cx = Math.cos(f) * 1.062, cy = .16 + Math.sin(f) * 1.082, N = [Math.cos(f) * q, Math.sin(f), 0], U_ = [-Math.sin(f) * q, Math.cos(f), 0]; _c.set('#1a242b'); for (let k = 0; k < 14; k++) { const e = (a: number) => [cx * q + U_[0] * Math.sin(a) * .235, cy + U_[1] * Math.sin(a) * .235, z + Math.cos(a) * .16], a = k / 14 * 6.283, b = (k + 1) / 14 * 6.283, tr = [[cx * q, cy, z], e(a), e(b)]; if (q < 0) tr.reverse(); for (const v of tr) { s.p.push(...v); s.n.push(...N); s.c.push(_c.r, _c.g, _c.b) } } }
    // wing, winglet, tailplane; the tips carry the company colour
    s.wing([[q * .6, -.62, 2.3, 4.3, 1.25], [q * 2.4, -.5, .9, 2.9, 1.15], [q * 5, -.25, -.75, 1.95, 1.05], [q * 7.5, 0, -2.3, 1.25, .95]], (i, j, p) => Math.abs(p[0]) > 7.2 ? trim : j < 2 || j > 10 ? '#aab0b3' : white);
    s.wing([[q * 7.5, 0, -2.3, 1.25, .8], [q * 7.68, .25, -2.55, 1.1, .8], [q * 7.95, 1.25, -3.25, .55, .7]], trim, true);
    s.wing([[0, 3.32, -6.9, 1.75, .9], [q * 1.5, 3.36, -7.5, 1.35, .85], [q * 3, 3.4, -8.1, .85, .8]], white);
    // engine: cowling, dark intake with its spinner, hot exhaust, and the pylon that holds it
    const ex = q * 1.72, ey = .72; s.lathe(ex, ey, -4.6, [[.44, -1.75], [.56, -1.2], [.67, -.4], [.7, .5], [.66, 1.05], [.6, 1.24]], (i) => i === 4 ? '#9aa1a4' : i === 0 ? '#5c6265' : white, 28, 'z');
    s.lathe(ex, ey, -4.6, [[.6, 1.24], [.54, 1.1], [.52, .7]].reverse(), '#2a2f32', 28, 'z'); s.disc(ex, ey, -3.95, .53, '#15191b', 1, 'z'); s.lathe(ex, ey, -4.6, [[.17, .66], [.12, .85], [0, .98]], '#c3c8ca', 14, 'z'); s.disc(ex, ey, -6.33, .43, '#2b2220', -1, 'z');
    s.wing([[q * .7, .62, -3.7, 2.1, .7], [q * 1.2, .72, -3.75, 1.9, .7]], white);
  }
  s.wing([[0, .9, -4.6, 3.4, .95], [0, 1.6, -5.35, 2.75, .9], [0, 3.3, -6.7, 1.95, .85]], (i, j, p) => p[1] > 1.55 ? trim : white, true);
  const o = new THREE.Group, body = s.mesh(MAT.skin); body.material.side = THREE.DoubleSide; o.add(body);
  const lamp = (c: string, x: number, y: number, z: number) => { const g = new Geo; g.box(x, y, z, .16, .14, .2, c, { m: 'light', bot: 1 }); const m = g.mesh(false, false); o.add(m); return m };
  lamp('#ff3b30', 7.55, .05, -2.5); lamp('#36e07a', -7.55, .05, -2.5); const strobes = [lamp('#ffffff', 7.6, .16, -3.1), lamp('#ffffff', -7.6, .16, -3.1), lamp('#ff3b30', 0, 1.28, .4)];
  return { o, strobes };
}
/* the circuit: two long straights joined by wide half turns, flown at one steady speed.
   Heading follows the track exactly; bank comes from the turn (tan = v² / rg) and eases in over a couple of seconds. */
const JET_V = 31;
function jetFly(j: { o: any; strobes: any[] }, t: number) {
  const r = W.hd + 92, a = W.hw * .75, turn = Math.PI * r, L = 4 * a + 2 * turn, s0 = ((t * JET_V) % L + L) % L;
  const yawAt = (s: number) => { s = ((s % L) + L) % L; return s < 2 * a ? 0 : s < 2 * a + turn ? (s - 2 * a) / r : s < 4 * a + turn ? Math.PI : Math.PI + (s - 4 * a - turn) / r };
  const y0 = yawAt(s0), c = Math.cos(y0), d = Math.sin(y0);
  let x: number, z: number; if (s0 < 2 * a) { x = -a + s0; z = -r } else if (s0 < 2 * a + turn) { x = a + d * r; z = -c * r } else if (s0 < 4 * a + turn) { x = a - (s0 - 2 * a - turn); z = r } else { x = -a + d * r; z = -c * r }
  let bend = 0; for (const from of [2 * a, 4 * a + turn, -turn]) bend += Math.max(0, Math.min(s0 + 42, from + turn) - Math.max(s0 - 42, from)) / 84;
  bend = bend * bend * (3 - 2 * bend);
  const climbs = Math.sin(t * .11) * 3, rise = Math.cos(t * .11) * .33;
  j.o.position.set(x, 74 + climbs + Math.sin(t * .7) * .25, z); j.o.rotation.order = 'YXZ';
  // the track runs along +x at y0 = 0, and the model faces +z
  j.o.rotation.set(-Math.atan2(rise, JET_V) - .025 * bend, Math.PI / 2 - y0, Math.atan(JET_V * JET_V / (r * 7.5)) * bend + Math.sin(t * .9) * .008);
  const f = t % 1.3; j.strobes[0].visible = j.strobes[1].visible = f < .07 || (f > .16 && f < .22); j.strobes[2].visible = t % 1.1 < .12;
}
