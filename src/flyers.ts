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
