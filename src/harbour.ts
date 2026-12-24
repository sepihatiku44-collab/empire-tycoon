/* ---------- HARBOUR: ships with real hulls, a kind of ship for each cargo, gantry cranes, the container yard and wakes ---------- */
type ShipKind = 'box' | 'tank' | 'bulk' | 'cars';
/* length, beam, deck above the ship's origin; the waterline lies near .1 */
const HULLS: Record<string, { L: number; B: number; D: number; fl: number; hi: number }> = { feeder: { L: 26, B: 6.6, D: 3.3, fl: 2, hi: 2 }, freight: { L: 40, B: 8.6, D: 4.1, fl: 3, hi: 3 }, mega: { L: 58, B: 11.6, D: 5.2, fl: 4, hi: 4 } };
/* what the company's own cargo travels in, and what each good travels in on the globe */
const kindOfCargo = (c: string): ShipKind => c === 'auto' ? 'cars' : c === 'mach' ? 'bulk' : 'box';
const kindOfGood = (g: string): ShipKind => g === 'oil' || g === 'fuel' ? 'tank' : g === 'car' || g === 'ev' ? 'cars' : goodsGroups()[0][1].includes(g) ? 'bulk' : 'box';
const visitorKind = (m: number, i: number): ShipKind => m === 8 || m === 11 ? 'tank' : m === 7 || m === 9 || m === 10 || m > 11 ? (i ? 'bulk' : 'box') : m === 4 && i === 1 ? 'cars' : m === 6 ? 'bulk' : i === 2 ? 'bulk' : 'box';

/** Pour a smooth skin into a Geo, so hull and deckhouse draw in one go. */
function pour(g: Geo, s: Soft) { const o = g.b.solid, e = g.m.elements, k = 1 / Math.hypot(e[0], e[1], e[2]); for (let i = 0; i < s.p.length; i += 3) { const [x, y, z] = [s.p[i], s.p[i + 1], s.p[i + 2]], [a, b, c] = [s.n[i], s.n[i + 1], s.n[i + 2]]; o[0].push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); o[1].push((e[0] * a + e[4] * b + e[8] * c) * k, (e[1] * a + e[5] * b + e[9] * c) * k, (e[2] * a + e[6] * b + e[10] * c) * k); o[2].push(s.c[i], s.c[i + 1], s.c[i + 2]); o[3].push(0) } }
const beamAt = (s: number, B: number) => B / 2 * (s < .1 ? .88 + s * 1.2 : s < .72 ? 1 : Math.sqrt(Math.max(0, 1 - ((s - .72) / .28) ** 2.2)));
/** The hull: fine at the waterline forward, flared and raked at the bow, a raised forecastle, red below the water and a bulwark all round. */
function hullSkin(g: Geo, L: number, B: number, D: number, col: string, deck: string) {
  const s = new Soft, N = 30, rings: P3[][] = [], ease = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) };
  for (let i = 0; i <= N; i++) {
    const u = i / N < .7 ? i / N : .7 + .3 * (1 - Math.max(0, 1 - (i / N - .7) / .3) ** 1.5), bow = Math.max(0, (u - .72) / .28), top = D + .55 + bow * bow * D * .34, hd = Math.max(.05, beamAt(u, B)), hw_ = Math.max(.03, B / 2 * (u < .2 ? .45 + .55 * ease(u / .2) : u < .6 ? 1 : Math.max(0, 1 - ((u - .6) / .36) ** 1.8)));
    const ys = [top, .75 * (top - .5) + .5, .5 * (top - .5) + .5, .25 * (top - .5) + .5, .55, .4, .1, -.5, -1.1, -1.5];
    const at = (y: number, side: number): P3 => { const f = Math.max(0, (y - .1) / (top - .1)), h = y >= .1 ? hw_ + (hd - hw_) * f ** 1.5 : hw_ * (1 - ((.1 - y) / 1.6) ** 3 * .8); return [side * h, y, -L / 2 + u * L + bow * f * L * .05 + (u < .12 ? (1 - u / .12) * (1 - Math.min(1, Math.max(0, y) / 1.4)) * L * .05 : 0)] };
    const z = at(top, 1)[2], inn = Math.max(.02, hd - .17), floor = top - .55, r = [...ys.map(y => at(y, 1)), ...ys.slice().reverse().map(y => at(y, -1))];
    r.push([-hd, top, z], [-inn, top, z], [-inn, top, z], [-inn, floor, z], [-inn, floor, z], [inn, floor, z], [inn, floor, z], [inn, top, z], [inn, top, z], [hd, top, z]); rings.push(r);
  }
  const close_ = (r: P3[]) => r.map(q => [0, q[1], q[2]] as P3); rings.unshift(close_(rings[0]), rings[0].map(q => [...q] as P3)); rings.push(close_(rings[rings.length - 1]));
  s.loft(rings, (_, j, p) => j < 19 ? (p[1] < .4 ? '#8f2f28' : p[1] < .55 ? '#e9e9e4' : col) : j === 24 ? deck : '#dfe2df'); pour(g, s);
}
function lifeboat(g: Geo, x: number, y: number, z: number) { const s = new Soft; s.lathe(x, y, z, [[0, -1.5], [.34, -1.35], [.55, -.9], [.6, 0], [.55, .9], [.34, 1.35], [0, 1.5]], (_, __, p) => p[1] > y - .08 ? '#f07a22' : '#e9e9e4', 14, 'z'); pour(g, s); for (const q of [-1, 1]) g.box(x, y - .9, z + q, .12, 1.9, .12, '#c9cfcd'); }
/** The deckhouse with its bridge, funnel, mast and boats. */
function deckhouse(g: Geo, z: number, w: number, d: number, floors: number, D: number, B: number, col: string, base = D, funnel = true) {
  const white = '#f1f2ee', H = 2;
  for (let i = 0; i < floors; i++) { const y = base + i * H, a = w - i * .3, b = d - i * .2; g.box(0, y, z, a, H - .14, b, white).win(0, y + .5, z, a, .75, b, Math.max(3, Math.round(a / 1.3)), 1, Math.max(2, Math.round(b / 1.4)), { fx: .55, frame: null }).box(0, y + H - .14, z, a + .7, .14, b + .7, '#cfd4d1', { bot: 1 }); for (const q of [-1, 1]) g.box(q * (a / 2 + .32), y + H + .42, z, .05, .05, b + .7, '#e4e6e2') }
  const y = base + floors * H, bw = B + .5; g.box(0, y, z + .2, bw, .75, d * .62, white, { bot: 1 }).box(0, y + .75, z + .2, w * .92, .85, d * .56, '#1c2a32', { m: 'glass' }).box(0, y + 1.6, z + .2, w + .5, .22, d * .72, white, { bot: 1 }); for (const q of [-1, 0, 1]) g.box(q * w * .3, y + .75, z + .2 + d * .285, .1, .85, .06, white);
  const m = y + 1.8; g.cyl(0, m, z + .3, .16, .09, 3.2, '#e4e6e2', { n: 8 }).box(0, m + 1.5, z + .3, 2.4, .1, .1, '#e4e6e2').box(0, m + 1.95, z + .5, 1.7, .16, .28, '#f1f2ee').box(0, m + 3.1, z + .3, .2, .2, .2, '#ff5a4a', { m: 'light' }); g.dome(w * .28, m, z, .42, .55, white, { n: 12 });
  if (funnel) { const f = z - d / 2 - 1.1; g.box(0, base, f, 2.4, floors * H - .4, 2.1, white).box(0, base + floors * H - .4, f, 2, 2.1, 1.9, col, { t: .9 }).box(0, base + floors * H + .4, f, 2.06, .4, 1.96, '#f1f2ee').box(0, base + floors * H + 1.7, f, 1.86, .5, 1.76, '#23282b'); for (const q of [-.4, .4]) g.cyl(q, base + floors * H + 2.1, f, .2, .2, .7, '#3a4043', { n: 8 }) }
  for (const q of [-1, 1]) lifeboat(g, q * (w / 2 + .85), base + (floors > 2 ? 3.4 : 2.9), z);
}
/** Everything on one ship. Bow towards +z. */
function vessel(g: Geo, size: string, col: string, kind: ShipKind = 'box', ore = '#8d6a62') {
  const { L, B, D, fl, hi } = HULLS[size], paint = kind === 'tank' ? '#2b2f33' : kind === 'bulk' ? '#6d2f2a' : kind === 'cars' ? '#1d4e73' : size === 'mega' ? '#2b4b63' : size === 'freight' ? '#9f2f3d' : '#1c6e8c', aft = -L / 2, big = size === 'mega';
  hullSkin(g, L, B, D, paint, kind === 'box' ? '#7a4a40' : kind === 'tank' ? '#9b4a3c' : '#5f6f69');
  // forecastle: anchors, windlass, foremast; mooring winches and rails
  const fz = aft + L * .87, fy = D * 1.12, side = B / 2; for (const q of [-1, 1]) { g.box(q * (beamAt(.86, B) * .93 + .02), D * .92, aft + L * .875, .3, .9, .7, '#33393c').cyl(q * .8, fy, fz, .3, .3, .6, '#59636a', { n: 10 }); for (const s of [.16, .7]) g.cyl(q * (side - .7), D, aft + L * s, .16, .2, .5, '#2a3033', { n: 8 }) }
  g.cyl(0, fy, fz + 1.4, .14, .08, big ? 5 : 3.6, '#e4e6e2', { n: 8 }).box(0, fy + (big ? 5 : 3.6), fz + 1.4, .16, .16, .16, '#fff3c9', { m: 'light' });
  for (const q of [-1, 1]) { const z0 = aft + L * .12, z1 = aft + L * .7; for (const y of [.3, .6]) g.box(q * (side - .08), D + .55 + y, (z0 + z1) / 2, .05, .05, z1 - z0, '#dfe2df'); for (let z = z0; z <= z1; z += 2.4) g.box(q * (side - .08), D + .55, z, .06, .62, .06, '#dfe2df') }
  if (kind === 'cars') { // a tall white box with a sloping front, vents and a bridge at the bow end
    const h = [6, 8, 10][['feeder', 'freight', 'mega'].indexOf(size)], a = aft + .8, b = aft + L * .8; g.at(0, 0, 0, -Math.PI / 2, q => { q.ext([[a, D + .3], [b, D + .3], [b, D + h * .45], [b - h * .4, D + h], [a + .6, D + h], [a, D + h - .6]], 0, B - .14, '#eef0ec').ext([[a - .02, D + .5], [b + .02, D + .5], [b + .02, D + 1.7], [a - .02, D + 1.7]], 0, B - .06, col) });
    for (const q of [-1, 1]) for (let i = 0; i < Math.floor(L / 3.4) - 3; i++) for (let k = 0; k < (h > 7 ? 2 : 1); k++) g.box(q * (side - .06), D + 3 + k * 2.6, a + 3 + i * 3.4, .06, .8, 1.7, '#8d989b');
    for (let i = 0; i < L / 9; i++) g.cyl(i % 2 ? 1.6 : -1.6, D + h, a + 4 + i * 6.6, .4, .4, .7, '#d9dcd8', { n: 10 }); deckhouse(g, aft + L * .6, B * .7, 4, 1, D, B, col, D + h, false); g.box(0, D + h, a + 2.4, 2.2, 2.6, 2.4, col, { t: .9 }).box(0, D + h + 2.6, a + 2.4, 1.9, .4, 2.1, '#23282b'); return;
  }
  const hz = aft + L * .17, dd = big ? 5.4 : 4.2; deckhouse(g, hz, B * .8, dd, fl, D, B, col);
  const z0 = hz + dd / 2 + 1, z1 = aft + L * .83;
  if (kind === 'tank') { for (const [x, y] of [[-.9, .7], [-.3, .7], [.3, .7], [.9, .7], [0, 1.25]]) g.box(x, D + y, (z0 + z1) / 2, .22, .22, z1 - z0 - 1, y > 1 ? '#c9cfcd' : ['#c9b23a', '#b8bfbd', '#4f7f5a'][Math.round((x + .9) / .6) % 3]);
    const mid = 0; for (const q of [-1.2, -.4, .4, 1.2]) { g.box(0, D + .95, mid + q, B - .6, .26, .26, '#b8bfbd'); for (const s of [-1, 1]) g.cyl(s * (side - .5), D + .8, mid + q, .24, .24, .5, '#c8502f', { n: 8 }) } for (let z = z0 + 1.5; z < z1 - 1; z += 4.6) { g.box(0, D, z, 2.6, .7, .2, '#8a9290'); for (const s of [-1, 1]) g.cyl(s * B * .28, D, z + 1.6, .7, .7, .55, '#b06a58', { n: 14 }).cyl(s * B * .28, D + .55, z + 1.6, .5, .3, .2, '#d9dcd8', { n: 12 }) }
    g.box(1.9, D + 1.6, (z0 + z1) / 2, .8, .08, z1 - z0 - 2, '#c9cfcd', { bot: 1 }); return }
  if (kind === 'bulk') { const n = Math.floor((z1 - z0) / 6.6), p = (z1 - z0) / n; for (let i = 0; i < n; i++) { const z = z0 + p * (i + .5), w = Math.min(B * .68, beamAt((z - aft) / L, B) * 1.35), open_ = i === (n >> 1); g.box(0, D, z, w, 1, p - 1.7, '#7d8a84'); if (open_) { g.box(0, D + 1, z, w - .5, .02, p - 2.2, '#2a2422').cyl(0, D + .7, z, w * .42, .4, 1.1, ore, { n: 12 }); for (const q of [-1, 1]) g.box(q * (w / 2 + .35), D + 1, z, .5, .5, p - 1.8, '#4f7f5a') } else { g.tex(SF.ribbed, () => g.box(0, D + 1, z, w + .2, .45, p - 1.5, '#4f7f5a')) }
      if (size !== 'feeder' && i < n - 1) { const c = z + p / 2, y = D + 5.6; g.cyl(side * .62, D, c, .5, .42, 5.6, '#e8b23a', { n: 12 }).box(side * .62, y, c, 1.2, 1.5, 1.3, '#f1f2ee'); strut(g, [side * .62, y + .6, c], [side * .62, y + 2.6, c + p * .92], .26, '#e8b23a'); strut(g, [side * .62, y + 1.5, c], [side * .62, y + 2.7, c + p * .9], .07, '#3a4043') } }
    return }
  // containers: bays forward of the house. The bay at the middle is low, because that is where the crane is working
  const cols = [col, col, ...CCOL]; let q = L; for (let j = Math.ceil((z0 + 3 - 0) / 6.5); j * 6.5 + 3 <= z1; j++) { const z = j * 6.5, half = Math.min(beamAt((z + 3 - aft) / L, B), B / 2), nx = Math.floor((half * 2 - .3) / 2.45); for (let i = 0; i < nx; i++) { q = (q * 7 + 3 + i * 5 + (j + 9) * 11) % 97; const h = j === 0 ? 1 : Math.max(1, hi - (q % 3 === 0 ? 1 : 0) - (z > L * .22 ? 1 : 0)); for (let k = 0; k < h; k++) P.cont(g, (i - (nx - 1) / 2) * 2.45, D + .25 + k * 2.42, z, cols[(q + k * 5) % cols.length]) } if (j) { const t = 2.42 * (hi - 1); for (let i = 0; i <= nx; i++) g.box((i - nx / 2) * 2.45, D + .25, z + 3.25, .14, t, .14, '#8d9698'); g.box(0, D + .25 + t, z + 3.25, nx * 2.45, .16, .3, '#8d9698', { bot: 1 }) } }
}
Object.assign(VM, { feeder: (g, c, k) => vessel(g, 'feeder', c, k), freight: (g, c, k) => vessel(g, 'freight', c, k), mega: (g, c, k) => vessel(g, 'mega', c, k) });

/* ---------- the quay ---------- */
/** Crane rails, the yard behind the cranes, floodlights and fenders. Part of the island's own mesh. */
function dressQuay(g: Geo, w: World, hd: number) {
  const { x0, x1, cx } = w.quay, len = x1 - x0 + 5;
  for (const z of [24, 37.3]) g.box(cx, .05, hd + z, len, .03, .9, '#8d9290').box(cx, .06, hd + z, len, .1, .16, '#4d5558'); g.box(cx, .055, hd + 39.5, len, .02, .35, '#f2b632');
  for (const z of [25.3, 27.8]) for (let x = x0; x < x1; x += 4) g.box(x, .055, hd + z, 2.2, .02, .16, '#eceae0');
  for (let x = x0 + 4; x < x1; x += 7) g.cyl(x, -1.7, hd + 40.75, .5, .5, 1.5, '#23282b', { n: 10 });
  let q = w.id * 7 + 5; for (let x = x0 + 3.4; x < x1 - 2; x += 6.5) { if (Math.abs(x - w.spurX) < 8.5) continue; for (let r = 0; r < 2; r++) { q = (q * 7 + 3 + r * 11) % 97; const n = q % 9 === 0 ? 0 : 1 + q % (r ? 3 : 4); for (let k = 0; k < n; k++) P.cont(g, x, .05 + k * 2.42, hd + 16.4 + r * 2.7, pick(CCOL, q + k * 3), Math.PI / 2) } }
  for (const f of [.03, .35, .65, .97]) { const x = x0 + (x1 - x0) * f; g.cyl(x, 0, hd + 21.8, .3, .18, 17, '#8f979a', { n: 8 }).box(x, 17, hd + 21.8, 3.2, .16, .5, '#59636a', { bot: 1 }); for (const s of [-1.2, -.4, .4, 1.2]) g.box(x + s, 16.6, hd + 22, .6, .36, .3, '#fff3d0', { m: 'light' }) }
  // the harbour master's office
  const ox = Math.abs(x1 - 7 - w.spurX) > 12 ? x1 - 7 : x0 + 7; g.box(ox, 0, hd + 30.5, 6, 3, 4.6, '#eef0ec').win(ox, .7, hd + 30.5, 6, 1.5, 4.6, 4, 1, 3).box(ox, 3, hd + 30.5, 6.6, .3, 5.2, '#1c6e8c').box(ox, 3.3, hd + 30.5, 3.4, 2, 3, '#22323a', { m: 'glass' }).box(ox, 5.3, hd + 30.5, 4, .25, 3.6, '#eef0ec', { bot: 1 }).cyl(ox, 5.5, hd + 30.5, .1, .06, 3, '#c9cfcd', { n: 6 });
}
/** A ship-to-shore gantry crane. The trolley and spreader are moved by hand; the frame stays put on its berth. */
function gantry(col: string) {
  const g = new Geo, x = 5.6, back = -6, front = 7.3, top = 23, dark = '#59636a';  // z is measured from hd + 30
  for (const s of [-1, 1]) { for (const z of [back, front]) { g.box(s * x, 1.2, z, 1, top, 1, col, { t: .8 }); for (const q of [-1.6, 1.6]) g.box(s * x + q * .9, .15, z, 1.2, .9, .8, dark) } g.box(s * x, 12.6, (back + front) / 2, .9, 1, front - back, col); strut(g, [s * x, 13, back], [s * x, top, front], .4, col); g.box(s * x, top, (back + front) / 2, .9, 1, front - back + 1, col) }
  for (const z of [back, front]) g.box(0, 1.1, z, x * 2 + 4.4, .8, .9, col).box(0, 13.4, z, x * 2, .9, .8, col).box(0, top, z, x * 2, 1, .9, col);
  for (const s of [-1.5, 1.5]) { g.box(s, top + 1, 7, .7, 1.3, 47, col); for (let z = -15; z < 30; z += 3) g.box(s * 1.5, top + 2.2, z, .05, .9, .05, '#dfe2df'); g.box(s * 1.5, top + 3.1, 7, .06, .06, 47, '#dfe2df') } for (let z = -15; z <= 30; z += 5) g.box(0, top + 1.3, z, 3.4, .4, .4, col);
  const ap = top + 12; for (const s of [-1, 1]) { strut(g, [s * x, top + .6, front], [s * 1.2, ap, front], .7, col); strut(g, [s * x, top + .6, back], [s * 1.2, ap, front], .4, col); strut(g, [s * 1.2, ap, front], [s * 1.5, top + 2.2, 28.5], .16, dark); strut(g, [s * 1.2, ap, front], [s * 1.5, top + 2.2, 18], .16, dark); strut(g, [s * 1.2, ap, front], [s * 1.5, top + 2.2, -14], .16, dark) } g.box(0, ap - .3, front, 3.2, .6, .6, col).box(0, ap + .3, front, .3, .3, .3, '#ff5a4a', { m: 'light' }).box(0, top + 1.8, 30.3, .3, .3, .3, '#ff5a4a', { m: 'light' });
  g.box(0, top + 2.3, -9.5, 4.6, 3, 7, '#eef0ec').box(0, top + 5.3, -9.5, 5, .3, 7.4, '#8d9698'); for (let i = 0; i < 6; i++) g.box(-x - .8, 1.6 + i * 3.6, back + (i % 2 ? 1 : 0), .5, .12, 2.6, '#c9cfcd', { bot: 1 });
  const o = g.mesh(true, true), t = new Geo; t.box(0, top + .2, 0, 3.4, .7, 2.6, dark, { bot: 1 }).box(2.4, top - 2.2, .6, 1.6, 1.9, 1.7, '#eef0ec', { bot: 1 }).box(2.4, top - 1.7, 1.46, 1.4, 1, .06, '#22323a', { m: 'glass' });
  const tr = t.mesh(false, false), c = new Geo; for (const a of [-1.6, 1.6]) for (const b of [-.7, .7]) c.box(a, -1, b, .07, 1, .07, '#23282c'); const cable = c.mesh(false, false), h = new Geo; h.box(0, 0, 0, 5.2, .3, .5, '#f2b632', { bot: 1 }); for (const a of [-2.4, 2.4]) h.box(a, -.1, 0, .35, .4, 2.3, '#f2b632', { bot: 1 }); h.box(0, .3, 0, 3.4, .5, 1.6, '#d39a1e');
  const hook = h.mesh(false, false), all = new THREE.Group; all.add(o, tr, cable, hook); return { o: all, tr, cable, hook, top: top + .2 };
}
const CRANE_COLS = ['#d8492b', '#1c6e8c', '#d8492b'];
const berthX = (i: number) => W.quay.cx + [0, -1, 1][i] * ((W.quay.x1 - W.quay.x0) / 2 - 16);
function cranes() {
  if (W.cr) W.cr.forEach(c => free(c.o)); W.cr = [];
  for (let i = 0; i < (S.dock > 2 ? 4 : 3); i++) {
    const c: any = gantry(S.dock > 4 ? (i % 2 ? '#e0a92e' : '#eceeea') : CRANE_COLS[i % 3]); c.o.position.set(i < 3 ? berthX(i) : berthX(0) - 16, 0, W.hd + 30); W.g.add(c.o); c.z = -2; c.y = 14; c.sw = new Sway; W.cr.push(c);
    if (i === 3) { const g = new Geo; P.cont(g, 0, -2.4, 0, CCOL[1], Math.PI / 2, 5); c.box = g.mesh(false, true); c.box.visible = false; c.hook.add(c.box) }
  } R.shadowMap.needsUpdate = true;
}
/** What the dock's level adds to the quay: lights, berth numbers, a waiting stack, the control tower. */
function buildDock() {
  if (W.dock) free(W.dock); const o = W.dock = new THREE.Group, g = new Geo, l = S.dock, { x0, x1 } = W.quay; W.g.add(o); yardTrucks(); if (l < 2) return;
  for (let x = x0 + 1; x < x1; x += 3) g.box(x, .05, W.hd + 39.9, .7, .12, .16, l > 4 ? '#ffd98a' : '#bfe6ff', { m: 'light' });
  for (let i = 0; i < 3; i++) { const n = lettering(String(i + 1), 5, 5, '#f2b632'); n.rotation.x = -Math.PI / 2; n.position.set(berthX(i) + 9.4, .09, W.hd + 33); o.add(n) }
  if (l > 2) for (let k = 0; k < 3; k++) P.cont(g, berthX(0) - 16, .05 + (k > 1 ? 2.42 : 0), W.hd + (k % 2 ? 32.3 : 29.6), CCOL[k + 1], Math.PI / 2);
  if (l > 4) { const x = Math.abs(x1 - 7 - W.spurX) > 12 ? x0 + 4.4 : x1 - 4.4, z = W.hd + 32; g.tex(SF.concrete, () => g.cyl(x, 0, z, 2.3, 1.5, 24, '#d5d8d3', { n: 22 })); g.cyl(x, 24, z, 1.6, 3.6, 1.6, '#eceeea', { n: 22 }).cyl(x, 25.6, z, 3.5, 3.9, 2.4, '#22323a', { n: 22, m: 'glass' }).cyl(x, 28, z, 4.2, 4, .5, '#e0a92e', { n: 22 }).cyl(x, 28.5, z, 1.2, 1, 1, '#eceeea', { n: 14 }).cyl(x, 29.5, z, .14, .06, 6, '#c9cfcd', { n: 6 }).box(x, 35.5, z, .35, .35, .35, '#ff5a4a', { m: 'light' }).box(x, 30.4, z, 3, .5, .3, '#eceeea'); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; g.box(x + Math.cos(a) * 3.75, 25.6, z + Math.sin(a) * 3.75, .12, 2.4, .12, '#eceeea') } }
  o.add(g.mesh(true, true)); R.shadowMap.needsUpdate = true;
}
/** Bring a crane's hook to a height and a distance out from the frame, cables, sway and all. */
function reachTo(c: any, z: number, y: number, dt: number) {
  c.z = z; c.y = y; c.tr.position.z = z; const L = c.top - y; if (physOn()) { c.sw.step(dt, 0, z, L); c.sw.hang(c.hook, 0, c.top, z, L) } else { c.hook.position.set(0, y, z); c.hook.rotation.set(0, 0, 0) } c.cable.position.set(0, c.top, z); c.cable.rotation.copy(c.hook.rotation); c.cable.scale.y = L;
}

/* ---------- water round a moving ship ---------- */
function wakeMesh(L: number, B: number) {
  const w = B * 4.6, len = L * 2.5, g = new THREE.PlaneGeometry(w, len, 18, 48).rotateX(-Math.PI / 2).translate(0, 0, L * .53 - len / 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: waterU.t, swell: waterU.swell, uNoise: U.noise, uDay: U.day, a: { value: 0 }, hull: { value: 1 / 4.6 } },
    vertexShader: 'uniform float t,swell;varying vec2 u;varying vec2 q;void main(){u=vec2((uv.x-.5)*2.,uv.y);vec4 w=modelMatrix*vec4(position,1.);q=w.xz;float h=sin(w.x*.09+t*.9)*.3+sin(w.z*.13-t*1.1+w.x*.05)*.25;w.y+=h*swell+.42;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D uNoise;uniform float a,uDay,hull,t;varying vec2 u;varying vec2 q;void main(){float d=abs(u.x),v=u.y,n=texture2D(uNoise,q*.05+vec2(t*.01,0.)).g*.6+texture2D(uNoise,q*.17).g*.5;
     float arm=hull*(.35+min(1.,v*5.)*.75)+v*.62,w1=.035+v*.05,s=exp(-pow((d-arm)/w1,2.))*pow(1.-v,1.3)*.95;
     float side=smoothstep(hull*1.55,hull*.85,d)*smoothstep(.46,.34,v)*.55*smoothstep(0.,.05,v);float wash=smoothstep(hull*(1.+v*.9),hull*.25,d)*smoothstep(.38,.44,v)*pow(1.-v,1.2)*1.1;
     float bow=smoothstep(.1,0.,v)*smoothstep(hull*1.3,0.,d)*.8;float k=(s+side+wash+bow)*smoothstep(.2,.6,n+(s+wash+bow)*.4);gl_FragColor=vec4(vec3(.93,.97,1.)*mix(.35,1.,uDay),min(.9,k)*a);\n#include <colorspace_fragment>\n}` }));
  m.position.y = -1.5; m.visible = false; m.renderOrder = 1; return m;
}
const VISITORS = ['Blue Pearl', 'Sea Falcon', 'Nusantara Star', 'Harbour Queen', 'Golden Strait', 'Monsoon Bay'];
const ORE_ON: Record<number, string> = { 7: '#8d6a62', 9: '#b8693d', 10: '#dfe0d4', 12: '#33383b', 13: '#b5573a', 14: '#a98a3a', 15: '#7f8f6a', 16: '#aebfc6', 6: '#9a6a3c' };
function buildShips() {
  (W.sh || []).forEach(s => { free(s.o); free(s.quay); free(s.wake) }); document.querySelectorAll('.shiptag').forEach(e => e.remove()); W.sh = [];
  // one of each size at the most, biggest in the middle: two mega carriers would not fit side by side
  const own = units.filter(u => u.mode === 'ship').sort((a, b) => b.def.cost - a.def.cost), mine = own.filter((u, i) => own.findIndex(q => q.k === u.k) === i).slice(0, 3), total = Math.min(3, mine.length + 2), q = W.quay;
  for (let i = 0; i < total; i++) {
    const u = mine[i] || null, k = u ? u.k : i % 2 ? 'feeder' : 'freight', col = u ? CARGO[S.cargo.ship].c : pick(CCOL, i * 3 + W.id), kind = u ? kindOfCargo(S.cargo.ship) : visitorKind(W.id, i), H = HULLS[k], ore = ORE_ON[W.id] || '#8d6a62';
    const g = new Geo; vessel(g, k, col, kind, ore); const o = g.mesh(true, true); o.traverse(c => c.castShadow = false); if (u) for (const s of [-1, 1]) { const n = lettering(S.name.toUpperCase().slice(0, 14), H.L * .3, H.D * .34, '#ffffff'); n.position.set(s * (H.B / 2 + .04), H.D * .6, -H.L * .02); n.rotation.y = s * Math.PI / 2; o.add(n) } W.g.add(o);
    const x = berthX(i), z = q.z + H.B / 2 + 1, far = 150 + i * 34, quay = new THREE.Group, load = new Geo; let ramp: any = null, arm: any = null;
    /* one piece at a time goes over, the others wait on the quay */
    if (kind === 'cars') load.add('sedan', 0, 0, 0, 0, .8, col); else if (kind === 'bulk') load.box(0, -1.5, 0, 2.6, 1.5, 2, '#59636a', { t: 1.15, bot: 1 }).cyl(0, 0, 0, 1.15, .3, .5, ore, { n: 10 }); else if (kind === 'box') P.cont(load, 0, -2.4, 0, col, Math.PI / 2, 5);
    const item = load.mesh(false, true), stack = []; quay.add(item);
    for (let n = 0; n < 6; n++) { let b; if (kind === 'bulk') { const p = new Geo; p.cyl(0, 0, 0, 1.7, .15, 1.5, ore, { n: 12 }); b = p.mesh(false, true) } else b = item.clone(); kind === 'cars' ? b.position.set(x + H.L * .3 - 4 - n * 2.4, .06, W.hd + 32.4) : kind === 'bulk' ? b.position.set(x - 2.4 + (n % 3) * 2.4, .05, W.hd + 31 + Math.floor(n / 3) * 3) : b.position.set(x, 2.45 + Math.floor(n / 3) * 2.42, W.hd + 29.6 + (n % 3) * 2.7); if (kind === 'tank') b.visible = false; quay.add(b); stack.push(b) }
    if (kind === 'cars') { const r = new Geo, zz = H.B / 2 + 1; r.quad([-1.6, 1.4, 0], [1.6, 1.4, 0], [1.6, .12, -zz - 1.4], [-1.6, .12, -zz - 1.4], '#59636a').quad([1.6, 1.3, 0], [-1.6, 1.3, 0], [-1.6, .04, -zz - 1.4], [1.6, .04, -zz - 1.4], '#3a4043'); ramp = r.mesh(false, false); ramp.position.set(x + H.L * .3, 0, q.z + .9); quay.add(ramp); const door = new Geo; door.box(-H.B / 2 + .02, 2.2, -H.L * .3, .1, 2.6, 3.4, '#23282b'); o.add(door.mesh(false, false)) }
    if (kind === 'tank') { const r = new Geo; for (const s of [-1, 1]) { r.box(x + s, 0, W.hd + 38.2, .7, 1, .7, '#8d9698').cyl(x + s, 1, W.hd + 38.2, .24, .2, 7, '#c9cfcd', { n: 8 }); strut(r, [x + s, 8, W.hd + 38.2], [x + s, 9.4, z - H.B * .32], .3, '#c9cfcd'); strut(r, [x + s, 9.4, z - H.B * .32], [x + s, H.D - .3, z - H.B / 2 + .6], .24, '#c8502f'); strut(r, [x + s, 1, W.hd + 38.2], [x + s, .6, W.hd + 30], .3, '#c9cfcd') } arm = r.mesh(false, true); quay.add(arm) }
    W.g.add(quay); const wake = wakeMesh(H.L, H.B); W.g.add(wake);
    const tag = document.createElement('div'); tag.className = 'shiptag'; $('pops').append(tag);
    W.sh.push({ o, u, x, z, quay, item, stack, tag, wake, kind, ramp, arm, len: H.L, beam: H.B, deck: H.D - 1.3 + .25 + 2.42, stackAt: H, off: [0, .37, .69][i], puff: 0, name: u ? SHIPS[k].n : VISITORS[(i + W.id * 2) % VISITORS.length],
      inn: new THREE.CatmullRomCurve3([[x + 430, far - 60], [x + 230, far + W.hd - 40], [x + 90, W.hd + 72 + i * 8], [x + 34, z + 7], [x, z]].map(p => new THREE.Vector3(p[0], 0, p[1]))), out: new THREE.CatmullRomCurve3([[x, z], [x - 34, z + 7], [x - 90, W.hd + 76 + i * 8], [x - 250, far + W.hd - 30], [x - 430, far - 120]].map(p => new THREE.Vector3(p[0], 0, p[1]))) });
  }
}
/* One trip as a fraction f. Berthed from .68 round to .24 (unloading, then loading), sailing out until .46, sailing in until .68.
   Your ships are paid when f wraps to 0, which is while they are alongside. */
const tagAt = new THREE.Vector3, _ease = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) };
function stepShips(t: number, dt: number) {
  let working = false; const show = playing && !ui && !placing && launchT < 0 && C.d < 430;
  W.sh.forEach((s, bi) => {
    const period = s.u ? s.u.def.t : 80, f = s.u ? s.u.t / period : (elapsed / period + s.off) % 1, rate = s.u ? speedOf('ship') : 1, docked = f >= .68 || f < .24, c = W.cr[bi]; let status: string, left: number, home = true;
    if (s.arm) s.arm.visible = docked; if (s.ramp) s.ramp.visible = docked; s.item.visible = false;
    if (docked) {
      working = true; const g = (f >= .68 ? f - .68 : f + .32) / .56, unloading = g < .6; s.wake.visible = false; s.o.position.x = s.x; s.o.position.z = s.z; s.o.rotation.y = -Math.PI / 2; floatBoat(s.o, s.len, s.beam, .2, dt, t);
      /* six pieces go ashore, then four go back aboard. The hook carries one, then comes back empty */
      const step = unloading ? g / .6 * 6 : (g - .6) / .4 * 4, done = Math.min(5, Math.floor(step)), part = step - Math.floor(step), carry = unloading ? part < .6 : part >= .4, e = unloading ? (carry ? _ease(part / .6) : 1 - _ease((part - .6) / .4)) : carry ? 1 - _ease((part - .4) / .6) : _ease(part / .4);
      const to = s.stack[unloading ? done : 5 - done], n = unloading ? done + (carry ? 0 : 1) : 6 - done - (carry ? 1 : 0); s.stack.forEach((b, i) => b.visible = s.kind !== 'tank' && i < n);
      if (s.kind === 'cars') { const it = s.item; it.visible = carry; const x0 = s.x + s.len * .3, z0 = s.z - s.beam / 2, zq = W.hd + 36.4; if (e < .5) { const k = e * 2; it.position.set(x0, k < .12 ? 1.4 : Math.max(.06, 1.4 * (1 - (k - .12) / .6)), z0 + (zq - z0) * k); it.rotation.y = unloading ? Math.PI : 0 } else { const k = e * 2 - 1; it.position.set(x0 + (to.position.x - x0) * k, .06, zq + (to.position.z - zq) * k); it.rotation.y = k > .92 ? 0 : unloading ? -Math.PI / 2 : Math.PI / 2 } }
      else if (s.kind !== 'tank' && c) { home = false; const zs = s.z - W.hd - 30, zt = to.position.z - W.hd - 30, yt = to.position.y + (s.kind === 'bulk' ? 2.6 : 0), y = s.deck + (yt - s.deck) * e + Math.sin(e * Math.PI) * 8, k = Math.min(1, dt * 9); reachTo(c, c.z + (zs + (zt - zs) * e - c.z) * k, c.y + (y - c.y) * k, dt); s.item.visible = carry; s.item.position.copy(c.hook.position).add(c.o.position); s.item.rotation.copy(c.hook.rotation) }
      status = s.kind === 'tank' ? (unloading ? 'Pumping ashore' : 'Filling tanks') : unloading ? 'Unloading' : 'Loading'; left = (f >= .68 ? 1.24 - f : .24 - f) * period / rate;
    } else {
      const leaving = f < .46, raw = leaving ? (f - .24) / .22 : (f - .46) / .22, k = leaving ? raw * raw : 1 - (1 - raw) * (1 - raw), cv_ = leaving ? s.out : s.inn, p = cv_.getPoint(k), d = cv_.getTangent(k), way = Math.min(1, (leaving ? raw : 1 - raw) * 2.6);
      s.o.position.x = p.x; s.o.position.z = p.z; s.o.rotation.y = Math.atan2(d.x, d.z); floatBoat(s.o, s.len, s.beam, .2, dt, t); s.stack.forEach((b, n) => b.visible = s.kind !== 'tank' && !leaving && n < 2);
      s.wake.visible = way > .03; s.wake.position.x = p.x; s.wake.position.z = p.z; s.wake.rotation.y = s.o.rotation.y; s.wake.material.uniforms.a.value = way;
      s.puff -= dt; if (s.puff < 0 && physOn() && show && Math.hypot(p.x - C.x, p.z - C.z) < 190) { s.puff = .3; const q = s.o.localToWorld(tagAt.set(0, s.len * .27 + 5, -s.len * .42)); puff(q.x, q.y, q.z, { vx: -d.x * 1.5, vy: 1.6, vz: -d.z * 1.5, lift: 1.2, r: .5, grow: 1.1, life: 3.4, a: .26, c: [.42, .42, .43] }) }
      status = leaving ? 'Departing' : 'Arriving'; left = (.68 - f) * period / rate;
    }
    if (home && c) reachTo(c, c.z + (-2 - c.z) * Math.min(1, dt), c.y + (15 - c.y) * Math.min(1, dt), dt);
    tagAt.copy(s.o.position); tagAt.y = 15; tagAt.project(cam); const on = show && tagAt.z < 1 && Math.abs(tagAt.x) < .92 && Math.abs(tagAt.y) < .8; s.tag.hidden = !on; if (!on) return;
    const line = s.u ? `${CARGO[S.cargo.ship].n} · ${fmt(payOf(SHIPS[s.u.k], 'ship'))}` : 'Visiting merchant', when = docked ? `${status}, ${Math.ceil(left)}s` : status === 'Arriving' ? `Arriving in ${Math.ceil(left)}s` : 'Departing', html = `<b>${s.name}</b><span>${line}</span><span>${when}</span>`; if (s.html !== html) s.tag.innerHTML = s.html = html;
    s.tag.style.transform = `translate(${(tagAt.x + 1) / 2 * innerWidth}px,${(1 - tagAt.y) / 2 * innerHeight}px) translate(-50%,-100%)`;
  });
  for (let i = W.sh.length; i < 3; i++) if (W.cr[i]) reachTo(W.cr[i], -2, 15, dt);
  // the second crane on the middle berth: full one way, empty back, while a mega carrier with containers lies there
  const c = W.cr[3], m = W.sh[0]; if (c) { const at = m && m.u ? m.u.t / m.u.def.t : 0, on = !!m && m.kind === 'box' && m.len > 50 && (at >= .7 || at < .22), k = Math.min(1, dt * 5); if (on) { const p = t / 7 % 1, full = p < .55, e = full ? _ease(p / .55) : 1 - _ease((p - .55) / .45), zs = m.z - W.hd - 30, y0 = m.deck + 2.42 * 3, y = y0 + (4.9 - y0) * e + Math.sin(e * Math.PI) * 4; reachTo(c, c.z + (zs + (2.3 - zs) * e - c.z) * k, c.y + (Math.min(20, y) - c.y) * k, dt); c.box.visible = full } else { c.box.visible = false; reachTo(c, c.z + (-2 - c.z) * Math.min(1, dt), c.y + (15 - c.y) * Math.min(1, dt), dt) } }
  return working;
}
/** Yard trucks shuttle behind the stacks, on the side of the quay without the rail spur. From dock level 4 they are driverless and carry containers. */
function yardTrucks() {
  for (const q of W.yard || []) { free(q.o); W.anim = W.anim.filter(f => f !== q.run) } W.yard = [];
  const { x0, x1 } = W.quay, l = W.spurX - x0 > x1 - W.spurX ? [x0 + 4, W.spurX - 9] : [W.spurX + 9, x1 - 4], len = l[1] - l[0], auto = S.dock > 3, count = auto ? Math.max(3, Math.min(5, Math.round(len / 18))) : 2; if (len < 24) return;
  for (let i = 0; i < count; i++) {
    const g = new Geo, y = '#f2b632', d = '#2a3033', c = new Geo; let o, crate;
    if (auto) { g.box(0, .35, 0, 2.3, .55, 6, S.dock > 4 ? '#eceeea' : y, { bot: 1 }).box(0, .9, 2.8, 2.1, .1, .3, '#bfe6ff', { m: 'light' }).box(0, .9, -2.8, 2.1, .1, .3, '#ff5a4a', { m: 'light' }); for (const s of [-1, 1]) for (const z of [-2, 2]) g.box(s * .85, 0, z, .4, .75, .75, d); P.cont(c, 0, .9, 0, pick(CCOL, i * 3 + 2), 0, 5.2) }
    else { g.box(0, .45, -.2, 1.7, .9, 2.9, y).box(0, 1.35, -.9, 1.5, 1.4, 1.2, '#22323a', { m: 'glass' }).box(0, 2.75, -.9, 1.6, .15, 1.4, y).box(0, .5, 1.45, 1.5, 3.2, .2, d); for (const s of [-.45, .45]) g.box(s, .35, 2.3, .2, .12, 1.7, '#8d9698'); for (const s of [-.8, .8]) for (const z of [-1.1, .9]) g.box(s, 0, z, .35, .84, .84, d); c.box(0, .5, 2.4, 1.7, 1.3, 1.6, pick(['#b9905a', '#a87f4c'], i)) }
    o = g.mesh(false, true); crate = c.mesh(false, true); o.add(crate, blob(2, auto ? 5.4 : 3.4)); if (auto) o.scale.setScalar(.8); W.g.add(o); const D = auto ? .97 : 1.1, sp = auto ? 7 : 5.5;
    const run: any = (t: number) => { const lane = 2 * len + 5, s = (t * sp + i * lane / count) % lane, z = W.hd + 26.5; let x, r, dz; if (s < len) { x = l[0] + s; r = Math.PI / 2; dz = D } else if (s < len + 2.5) { const k = (s - len) / 2.5; x = l[1]; r = Math.PI / 2 + k * Math.PI; dz = D - 2 * D * k } else if (s < 2 * len + 2.5) { x = l[1] - (s - len - 2.5); r = -Math.PI / 2; dz = -D } else { const k = (s - 2 * len - 2.5) / 2.5; x = l[0]; r = -Math.PI / 2 + k * Math.PI; dz = -D + 2 * D * k } o.position.set(x, .06, z + dz); o.rotation.y = r; crate.visible = s < len + 1 };
    run.keep = 1; W.anim.push(run); W.yard.push({ o, run }); run(elapsed);
  }
}
