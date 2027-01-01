/* ---------- BUILDINGS: shops, offices, sheds and headquarters, built from real wall parts ----------
   Walls have openings with depth: the glass sits back from the face, so the sun draws shadows in every window.
   One unit is about 1.3 m; an ordinary floor is 2.3 units. */
const STONE = '#c9c2b2', STONE_DARK = '#8f897c', STEEL = '#4d565a', DARK = '#23292c', PALE = '#d6d2c6';
const BRICKS = ['#99604b', '#a87a5c', '#835a4c', '#b0977a'], RENDERS = ['#d4cab4', '#c4bfb2', '#c9b79c', '#b9bfbd'];

/* the four sides of a box, seen from outside: 0 front (+z), 1 right (+x), 2 back, 3 left */
const SIDES = [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0]];
type Box6 = [number, number, number, number, number]; // x, y, z, width, depth
interface Bays { n?: number; bay?: number; sill: number; head: number; pier: number; corner?: number; door?: number; frame?: string; rec?: number; reveal?: string }

/** One storey of one side: solid wall with openings, their reveals, and glass set back in them. */
function storey(g: Geo, side: number, [x, y, z, w, d]: Box6, h: number, col: string, surf: number, o: Bays | null) {
  const [tx, tz, ox, oz] = SIDES[side], L = side % 2 ? d : w, out = side % 2 ? w / 2 : d / 2;
  const at = (u: number, v: number, dep = 0) => [x + tx * u + ox * (out - dep), y + v, z + tz * u + oz * (out - dep)];
  const flat = (u0: number, v0: number, u1: number, v1: number) => { if (u1 - u0 > .001 && v1 - v0 > .001) g.quad(at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), col) };
  g.tex(surf, () => {
    if (!o) return flat(-L / 2, 0, L / 2, h);
    const corner = o.corner ?? o.pier, U = L - corner * 2 + o.pier, n = o.n || Math.max(1, Math.round(U / (o.bay || 2))), bw = U / n, half = (bw - o.pier) / 2, top = h - o.head, r = o.rec ?? .24;
    flat(-L / 2, top, L / 2, h);
    let edge = -L / 2;
    for (let i = 0; i < n; i++) {
      const c = -U / 2 + bw * (i + .5), a = c - half, b = c + half, sill = i === o.door ? .06 : o.sill;
      flat(edge, 0, a, top); flat(a, 0, b, sill); edge = b;
      const rv = o.reveal || col;
      g.quad(at(a, sill), at(b, sill), at(b, sill, r), at(a, sill, r), rv);           // sill
      g.quad(at(a, top, r), at(b, top, r), at(b, top), at(a, top), rv);               // under the lintel
      g.quad(at(a, sill), at(a, sill, r), at(a, top, r), at(a, top), rv);             // jambs
      g.quad(at(b, sill, r), at(b, sill), at(b, top), at(b, top, r), rv);
      const hw = half, hh = (top - sill) / 2;
      g.pane([at(a, sill, r), at(b, sill, r), at(b, top, r), at(a, top, r)], -hw, -hh, hw, hh, hw, hh, o.frame || DARK);
    }
    flat(edge, 0, L / 2, top);
  });
}
/** Several storeys. `pick` chooses the openings for each floor and side; null leaves that wall blank. */
function block(g: Geo, box: Box6, floors: number, fh: number, col: string, surf: number, pick: (floor: number, side: number) => Bays | null) {
  const [x, y, z, w, d] = box, H = floors * fh;
  if (y < .6) g.foot(x, y, z, w, d);
  for (let f = 0; f < floors; f++) for (let s = 0; s < 4; s++) storey(g, s, [x, y + f * fh, z, w, d], fh, col, surf, pick(f, s));
  if (floors >= 2 && surf !== SF.grid) facadeBands(g, x, y, z, w, d, floors, fh, '#b0aaa0');
  g.quad([x - w / 2, y + H, z + d / 2], [x + w / 2, y + H, z + d / 2], [x + w / 2, y + H, z - d / 2], [x - w / 2, y + H, z - d / 2], '#a9a59a');
  return y + H;
}
/** A moulded band round a building: two steps, the upper one further out. */
const cornice = (g: Geo, x: number, y: number, z: number, w: number, d: number, col: string, out = .28) =>
  g.box(x, y, z, w + out, .16, d + out, col, { bot: 1 }).box(x, y + .16, z, w + out * 2, .22, d + out * 2, col, { bot: 1 });
/** Flat glass skin on all four sides, one cell per pane, with slim aluminium fins for depth. */
function curtain(g: Geo, x: number, y: number, z: number, w: number, d: number, h: number, tint: string, o: { cw?: number; ch?: number; fins?: number; fin?: string } = {}) {
  const ch = h / Math.max(1, Math.round(h / (o.ch || 2))), fin = o.fin || '#9aa3a6';
  if (y < .6) g.foot(x, y, z, w, d);
  for (let s = 0; s < 4; s++) {
    const [tx, tz, ox, oz] = SIDES[s], L = s % 2 ? d : w, out = s % 2 ? w / 2 : d / 2, n = Math.max(1, Math.round(L / (o.cw || 1.15))), cw = L / n;
    const at = (u: number, v: number) => [x + tx * u + ox * out, y + v, z + tz * u + oz * out];
    g.pane([at(-L / 2, 0), at(L / 2, 0), at(L / 2, h), at(-L / 2, h)], 0, 0, L, h, cw, ch, tint, SF.grid);
    if (o.fins) for (let i = 0; i <= n; i += o.fins) { const u = -L / 2 + i * cw; g.box(x + tx * u + ox * (out + .1), y, z + tz * u + oz * (out + .1), s % 2 ? .22 : .09, h, s % 2 ? .09 : .22, fin) }
  }
  g.quad([x - w / 2, y + h, z + d / 2], [x + w / 2, y + h, z + d / 2], [x + w / 2, y + h, z - d / 2], [x - w / 2, y + h, z - d / 2], '#8f9290');
  return y + h;
}
/** The same skin on a drum. */
function curtainDrum(g: Geo, x: number, y: number, z: number, r: number, R: number, h: number, tint: string, n = 20, chWant = 2) {
  const ch = h / Math.max(1, Math.round(h / chWant)), arc = r * 6.28319 / n, k = Math.max(1, Math.round(arc / 1.2));
  if (y < .6) g.foot(x, y, z, r * 1.8, r * 1.8);
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, p = (t: number, q: number, Y: number) => [x + Math.cos(t) * q, Y, z + Math.sin(t) * q];
    g.pane([p(b, r, y), p(a, r, y), p(a, R, y + h), p(b, R, y + h)], -(i + 1) * arc, 0, -i * arc, h, arc / k, ch, tint, SF.grid);
  }
  g.cyl(x, y + h - .02, z, R, R, .02, '#8f9290', { n });
  return y + h;
}
/** Visual-only detail tier: mobile keeps primary silhouettes and gameplay geometry. */
const buildingDetailHigh = () => HI();
/** Facade belt courses add shadow-catching depth without changing the footprint. */
function facadeBands(g: Geo, x: number, y: number, z: number, w: number, d: number, floors: number, fh: number, col: string) {
  if (!buildingDetailHigh()) return;
  for (let i = 1; i < floors; i++) {
    const yy = y + i * fh - .08;
    g.box(x, yy, z + d / 2 + .035, w + .12, .095, .12, col, { bot: 1 });
    g.box(x, yy, z - d / 2 - .035, w + .12, .095, .12, col, { bot: 1 });
  }
}
/** A shop sign: a dark board with lit letters of uneven width. */
function signboard(g: Geo, x: number, y: number, z: number, w: number, h: number, board: string, seed: number, lit = '#fff0cf') {
  // Layered illuminated fascia: architectural depth without extra real-time lights.
  g.box(x, y - .08, z - .065, w + .18, h + .16, .12, '#30383b', { bot: 1 });
  g.box(x, y, z, w, h, .16, board, { bot: 1 });
  g.box(x, y + h - .08, z + .105, w - .16, .035, .045, '#ffe0a0', { m: 'light', bot: 1 });
  const n = 5 + seed % 4, unit = w * .62 / n; let q = seed * 7 + 3;
  for (let i = 0; i < n; i++) { q = (q * 13 + 7) % 31; g.box(x - w * .31 + unit * (i + .5), y + h * .26, z + .1, unit * (.45 + q % 4 * .1), h * (q % 3 ? .36 : .5), .06, lit, { m: 'light' }) }
}
/** A canvas awning on the front, sagging out over the pavement. */
function awning(g: Geo, x: number, y: number, z: number, w: number, out: number, col: string) {
  const a = x - w / 2, b = x + w / 2, dark = new THREE.Color(col).multiplyScalar(.55).getStyle();
  g.quad([a, y - .8, z + out], [b, y - .8, z + out], [b, y, z], [a, y, z], col).quad([a, y, z], [b, y, z], [b, y - .8, z + out], [a, y - .8, z + out], dark);
  g.quad([a, y - 1.08, z + out], [b, y - 1.08, z + out], [b, y - .8, z + out], [a, y - .8, z + out], col);
  g.tri([a, y, z], [a, y - .8, z], [a, y - .8, z + out], col).tri([b, y, z], [b, y - .8, z + out], [b, y - .8, z], col);
}
/** Things that end up on the side of a building: a downpipe and air conditioners. */
function sideKit(g: Geo, x: number, z: number, side: number, h: number, n: number) {
  g.cyl(x + side * .1, 0, z, .07, .07, h, '#7f8587', { n: 6 });
  for (let i = 0; i < n; i++) g.box(x + side * .28, 1.9 + i * 2.3, z + 1.1, .5, .55, .85, '#c3c7c5', { bot: 1 }).box(x + side * .54, 1.98 + i * 2.3, z + 1.1, .02, .4, .5, '#5d6568');
}
/** Plant on a roof: lift housing, chillers on a frame, ducts and a water tank. */
function plantRoom(g: Geo, x: number, y: number, z: number, w: number, d: number, seed: number) {
  g.tex(SF.concrete, () => g.box(x - w * .16, y, z - d * .1, w * .3, 1.7, d * .34, '#a8a79f')).box(x - w * .16, y + 1.7, z - d * .1, w * .33, .14, d * .37, '#7d8081');
  g.box(x - w * .16, y, z + d * .075, .75, 1.35, .06, STEEL);
  for (let i = 0; i < (buildingDetailHigh() ? 2 + seed % 2 : 1); i++) { const a = x + w * .16, b = z - d * .26 + i * 1.75; g.box(a, y + .28, b, 1.9, .95, 1.35, '#b9bfbf').box(a, y, b, 1.7, .28, .12, STEEL); for (const s of [-.45, .45]) g.cyl(a + s, y + 1.23, b, .36, .36, .1, '#3a4043', { n: 10 }) }
  g.box(x + w * .02, y + .3, z + d * .22, w * .5, .42, .5, '#aeb4b4', { bot: 1 }).box(x + w * .26, y, z + d * .22, .5, .74, .5, '#aeb4b4');
  // Roof service detail: duct joints, ventilation grille and safety marker.
  if (buildingDetailHigh()) for (let j = 0; j < 3; j++) g.box(x - w * .17 + j * .27, y + .48, z + d * .22, .055, .16, .53, '#687276', { bot: 1 });
  g.box(x + w * .26, y + .5, z + d * .22, .54, .09, .54, '#596469', { bot: 1 });
  g.box(x - w * .16, y + 1.78, z - d * .1, w * .32, .035, d * .36, '#d5d9d4', { bot: 1 });
}
/** An iron fire escape down one side: landings, rails and ladders. */
function fireEscape(g: Geo, x: number, z: number, y0: number, floors: number, fh: number) {
  const c = '#2b2f31';
  for (let i = 0; i < floors; i++) {
    const y = y0 + i * fh; g.box(x + .55, y, z, 1.1, .07, 3, c, { bot: 1 }).box(x + 1.08, y + .75, z, .05, .05, 3, c, { bot: 1 }).box(x + 1.08, y + .4, z, .04, .04, 3, c, { bot: 1 });
    for (const s of [-1.48, 0, 1.48]) g.box(x + 1.08, y, z + s, .05, .8, .05, c);
    if (i < floors - 1) for (const q of [-.17, .17]) { const s = i % 2 ? 1 : -1, a = [x + .5 + q, y + .05, z - s * 1.1], b = [x + .5 + q, y + fh, z + s * .5]; g.quad([a[0] - .04, a[1], a[2]], [a[0] + .04, a[1], a[2]], [b[0] + .04, b[1], b[2]], [b[0] - .04, b[1], b[2]], c).quad([b[0] - .04, b[1], b[2]], [b[0] + .04, b[1], b[2]], [a[0] + .04, a[1], a[2]], [a[0] - .04, a[1], a[2]], c) }
  }
}
/** A low pitched roof of standing-seam sheet, ridge along z. */
const metalRoof = (g: Geo, y: number, z: number, w: number, h: number, d: number, col: string, end: string) => {
  g.tex(SF.ribbed, () => g.ext([[-w / 2, y], [w / 2, y], [w / 2, y + .14], [0, y + h], [-w / 2, y + .14]], z, d, col, { end })).box(0, y + h - .05, z, .5, .12, d + .1, '#6a7072', { bot: 1 });
};
const benches = (g: Geo, x: number, z: number) => g.box(x, .28, z, 1.7, .08, .5, '#7a5a40', { bot: 1 }).box(x - .6, 0, z, .1, .28, .42, STEEL).box(x + .6, 0, z, .1, .28, .42, STEEL);

Object.assign(B, {
  /* corner store: shopfront under an awning, flats above */
  shop1(g: Geo, l: number, s: number) {
    const w = 6.2 + l * .85, d = 5.6 + l * .7, up = (l > 2 ? 1 : 0) + (l > 4 ? 1 : 0), z = -1, brick = s % 3 !== 1;
    const wall = brick ? pick(BRICKS, s) : pick(RENDERS, s), surf = brick ? SF.brick : SF.plain, trim = brick ? STONE : '#e0dbcd', brand = pick(['#5b2b26', '#23463c', '#263a52', '#4a3a28'], s);
    block(g, [0, 0, z, w, d], 1, 3, wall, surf, (_, side) => side === 0 ? { n: 3, sill: .5, head: .95, pier: .22, corner: .5, door: 1, frame: '#1d2224', reveal: '#2a2f31' } : side === 2 ? { n: 2, sill: 1.1, head: .8, pier: 1.4 } : null);
    signboard(g, 0, 2.2, z + d / 2 + .08, w - .5, .62, brand, s);
    awning(g, 0, 2.18, z + d / 2 + .05, w - .8, 1.5, brand);
    let h = 3;
    if (up) h = block(g, [0, 3, z, w, d], up, 2.4, wall, surf, (_, side) => ({ n: side % 2 ? 2 : 3, sill: .7, head: .45, pier: side % 2 ? 1.7 : 1, frame: '#e2ded2', reveal: trim }));
    for (let i = 0; i < up; i++) g.box(0, 3 + i * 2.4 + .58, z, w + .12, .12, d + .12, trim, { bot: 1 });
    if (up) g.box(0, 2.92, z, w + .2, .16, d + .2, trim, { bot: 1 });
    cornice(g, 0, h, z, w, d, trim); P.roof(g, 0, h + .38, z, w + .3, d + .3, s, trim);
    sideKit(g, w / 2, z - d / 2 + .5, 1, h, 1 + up); sideKit(g, -w / 2, z - d / 2 + .5, -1, h, 0);
    if (l > 1) { P.planter(g, -w / 2 + .9, z + d / 2 + 2.3, 1.6); P.planter(g, w / 2 - .9, z + d / 2 + 2.3, 1.6) }
    if (l > 3) { P.tree(g, -6, 5, .8); P.tree(g, 6, 5, .8) }
    if (l > 4) { g.box(-w * .2, h + .4, z - .6, 2.6, .1, 2, '#8a6a4a', { bot: 1 }); for (const a of [-1.2, 1.2]) for (const b of [-.9, .9]) g.box(-w * .2 + a, h + .4, z - .6 + b, .1, 1.9, .1, '#6b5038'); for (let i = 0; i < 6; i++) g.box(-w * .2, h + 2.3, z - 1.5 + i * .36, 2.8, .1, .1, '#6b5038') }
  },
  /* supermarket: a long glazed front, a flat canopy on posts, a pylon sign */
  shop2(g: Geo, l: number, s: number) {
    const h = 3.9 + l * .8, c = pick(['#cdc8bb', '#b9bfbf', '#c7baa4'], s), a = pick(['#2c5a4a', '#7d3329', '#2d4a6b', '#8a5a26'], s), z = -1.6, x = -1.4, w = 9.8, d = 8.6;
    storey(g, 0, [x, 0, z, w, d], h, c, SF.clad, { n: 4, sill: .3, head: h - 2.75, pier: .2, corner: .5, door: 1, frame: '#22282b', reveal: '#30373a' });
    for (const k of [1, 2, 3]) storey(g, k, [x, 0, z, w, d], h, c, SF.clad, k === 3 ? { n: 3, sill: h - 1.5, head: .5, pier: 1 } : null);
    g.foot(x, 0, z, w, d);
    g.box(x, h, z, w + .3, .4, d + .3, '#5a6062', { bot: 1 }); P.roof(g, x, h + .4, z, w + .2, d + .2, s + l, '#8b9091');
    g.tex(SF.ribbed, () => g.box(4.7, 0, -2.8, 3, h * .72, 6, '#8f989a')); P.roof(g, 4.7, h * .72, -2.8, 3, 6, s + 9, '#7d8587'); shutter(g, 4.7, 0, .22, 2, 2.2);
    g.box(x, 2.78, z + d / 2 + 1.05, w - .2, .24, 2.1, '#dcdad2', { bot: 1 }).box(x, 2.84, z + d / 2 + 2.12, w - .1, .2, .05, a, { bot: 1 });
    for (let i = 0; i < 4; i++) g.box(x, 2.765, z + d / 2 + .5 + i * .4, w - 1.4, .015, .08, '#fff4dc', { m: 'light', bot: 1 });
    for (const q of [-4.2, 1.4]) g.cyl(q, 0, z + d / 2 + 1.8, .09, .09, 2.78, '#9aa1a3', { n: 8 });
    signboard(g, x, h - .95 + .1, z + d / 2 + .1, w * .62, .72, a, s + 2);
    for (const q of [-.55, .55]) g.box(5.7 + q, 0, 4.9, .16, 5.4 + l * .4, .16, STEEL); signboard(g, 5.7, 3.6 + l * .4, 5, 2.1, 1.7, a, s);
    for (let i = 0; i < 3; i++) g.box(-6 + i * .42, .1, 3.9, .3, .55, .7, '#9ba2a4', { t: .8 });   // trolleys
    if (l > 2) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.quad([-4.8 + i * 2.1, h + .5, z + 2.2 - j * 1.6], [-3 + i * 2.1, h + .5, z + 2.2 - j * 1.6], [-3 + i * 2.1, h + 1.05, z + 1.1 - j * 1.6], [-4.8 + i * 2.1, h + 1.05, z + 1.1 - j * 1.6], '#1f2f45', 'metal');
    if (l > 3) P.tree(g, -6.6, 5.6, .8);
    if (l > 4) { block(g, [x + .6, h + .4, z - 1.6, 5, 3.6], 1, 2, c, SF.clad, () => ({ bay: 1.2, sill: .6, head: .4, pier: .25 })); g.box(x + .6, h + 2.4, z - 1.6, 5.3, .2, 3.9, '#5a6062', { bot: 1 }) }
  },
  /* department store: stone front with pilasters and a glass drum on the corner */
  shop3(g: Geo, l: number, s: number) {
    const f = 1 + l, gh = 3.2, fh = 2.35, x = -.6, z = -.8, w = 11.4, d = 10, c = pick(['#cbc3b0', '#bfb8a9', '#c8bda6'], s), a = pick(['#4b3a24', '#39294a', '#1f3f4d', '#5a2329'], s), top = gh + f * fh;
    block(g, [x, 0, z, w, d], 1, gh, '#6e6a62', SF.clad, (_, side) => side === 0 || side === 1 ? { n: side ? 4 : 5, sill: .35, head: .75, pier: .5, door: side ? -1 : 2, frame: '#2b2620' } : side === 3 ? { n: 3, sill: .35, head: .75, pier: 1.2, frame: '#2b2620' } : null);
    block(g, [x, gh, z, w, d], f, fh, c, SF.clad, () => ({ bay: 1.75, sill: .5, head: .3, pier: .62, corner: .8, frame: '#3a3f40', rec: .3 }));
    for (const side of [0, 1, 2, 3]) { const [tx, tz, ox, oz] = SIDES[side], L = side % 2 ? d : w, out = side % 2 ? w / 2 : d / 2, U = L - .98, n = Math.round(U / 1.75); for (let i = 0; i <= n; i++) { const u = -U / 2 + U / n * i; g.tex(SF.clad, () => g.box(x + tx * u + ox * (out + .07), gh, z + tz * u + oz * (out + .07), side % 2 ? .18 : .42, f * fh - .1, side % 2 ? .42 : .18, c)) } }
    cornice(g, x, gh - .2, z, w, d, STONE, .2); cornice(g, x, top, z, w, d, c, .42); P.roof(g, x, top + .38, z, w + .5, d + .5, s + l, c);
    const cx = 4.4, cz = 3.5; g.cyl(cx, 0, cz, 2.55, 2.55, .4, '#6e6a62', { n: 20 }); const y = curtainDrum(g, cx, .4, cz, 2.5, 2.5, top + 1.2, '#5a7078', 20, fh);
    g.cyl(cx, y, cz, 2.75, 2.75, .3, '#7d8486', { n: 20 }).cyl(cx, y + .3, cz, 2.2, 2.2, .7, '#6a7072', { n: 20 }).cyl(cx, y + 1, cz, .07, .03, 3, '#b9bdbd', { n: 6 });
    g.box(x - 1.6, 2.55, z + d / 2 + .85, 6.2, .16, 1.7, a, { bot: 1 }); for (const q of [-4, 0]) g.quad([x + q - .03, 3.6, z + d / 2], [x + q + .03, 3.6, z + d / 2], [x + q + .03, 2.7, z + d / 2 + 1.6], [x + q - .03, 2.7, z + d / 2 + 1.6], STEEL);
    signboard(g, x - 1.6, 2.74, z + d / 2 + .12, 5.6, .78, a, s + 3);
    if (l > 1) { P.planter(g, -5.2, 6.4); P.planter(g, -1.2, 6.4) }
    if (l > 2) { const q = block(g, [-3, top + .4, -2.2, 5.4, 5], 1, 2.2, '#8d9292', SF.clad, () => ({ bay: 1.3, sill: .3, head: .35, pier: .16 })); g.box(-3, q, -2.2, 5.9, .2, 5.5, '#6a7072', { bot: 1 }) }
    if (l > 3) P.tree(g, 6.9, -5, .8), benches(g, -3.2, 6.4);
    if (l > 4) plantRoom(g, -3, top + 2.8, -2.2, 5, 4.6, s);
  },
  /* mall: two clad wings with big windows either side of a glass rotunda */
  mall(g: Geo, l: number) {
    const f = 2 + (l > 2 ? 1 : 0), fh = 2.7, h = f * fh + .4, c = '#c4bdae';
    g.tex(SF.asphalt, () => g.box(0, 0, 3, 30, .1, 24, '#565c60'));
    for (const [x, s] of [[-9.2, 1], [9.2, 4]]) {
      block(g, [x, .1, -8, 11, 13], f, fh, c, SF.clad, (i, side) => side === 0 ? { n: 4, sill: i ? .5 : .25, head: .5, pier: .3, corner: .7, frame: '#2b3134' } : side === (x < 0 ? 3 : 1) ? { n: 5, sill: .8, head: .6, pier: 1.1, frame: '#2b3134' } : null);
      cornice(g, x, h - .3, -8, 11, 13, '#9a958a', .24); P.roof(g, x, h + .08, -8, 11.2, 13.2, s + l, '#a9a497');
      signboard(g, x, fh - .28 + .1, -1.35, 5, .7, s === 1 ? '#6b2f28' : '#264a42', s + 2); awning(g, x - 2.6, 2.3, -1.45, 2.3, 1.1, '#6b2f28'); awning(g, x + 2.6, 2.3, -1.45, 2.3, 1.1, '#3a4a52');
      if (l > 2) { g.arch(x, h + .4, -8, 4.4, 1.7, 10, '#a9c4cc', { m: 'glass', n: 8 }); for (let i = 0; i < 6; i++) g.arch(x, h + .4, -12.9 + i * 1.96, 4.5, 1.76, .1, '#e3e3dd', { n: 8 }) }
      if (l > 3) plantRoom(g, x, h + .1, -11.5, 9, 5, s);
    }
    g.cyl(0, .1, -6.5, 6.9, 6.9, .4, '#8f897c', { n: 28 }); const y = curtainDrum(g, 0, .5, -6.5, 6.7, 6.7, h + .8, '#5f7a82', 28, 2.7);
    g.cyl(0, y, -6.5, 7.1, 7.1, .45, '#d2cfc5', { n: 28 }); g.dome(0, y + .45, -6.5, 6.5, 2.6 + l * .25, '#9dbcc6', { n: 28, m: 'glass', s: 5 });
    for (let i = 0; i < 14; i++) g.at(0, y + .45, -6.5, i * .4488, q => { const H = 2.6 + l * .25; for (let k = 0; k < 5; k++) { const a = k / 5 * 1.5708, b = (k + 1) / 5 * 1.5708, p = (t: number, e: number) => [Math.cos(t) * 6.56, Math.sin(t) * H + .04, e]; q.quad(p(a, .07), p(a, -.07), p(b, -.07), p(b, .07), '#dcdcd4') } });
    g.cyl(0, y + 3 + l * .25, -6.5, .5, .5, .3, '#dcdcd4', { n: 12 });
    // glazed porch
    g.box(0, 3.5, 1.5, 7.4, .3, 4.2, '#d2cfc5', { bot: 1 }).box(0, 3.42, 1.5, 6.4, .06, .14, '#fff4dc', { m: 'light', bot: 1 }); for (const x of [-3.2, 3.2]) for (const z of [.2, 3.2]) g.cyl(x, .1, z, .16, .16, 3.4, '#9aa1a3', { n: 10 });
    curtain(g, 0, .1, .1, 5.4, 1.6, 3.3, '#5f7a82', { ch: 3.3, cw: 1.1 }); signboard(g, 0, 3.8, 3.4, 5.4, 1, '#2b3134', 6);
    // pylon sign
    for (const q of [-1, 1]) g.box(12.6 + q, 0, 12.6, .22, 9.4, .22, STEEL); signboard(g, 12.6, 7.2, 12.72, 2.6, 1.5, '#6b2f28', 3); signboard(g, 12.6, 5.5, 12.72, 2.6, 1.3, '#264a42', 5); signboard(g, 12.6, 4, 12.72, 2.6, 1.2, '#2d3b4c', 8);
    for (let i = 0; i < 8; i++) for (const z of [6.4, 11.8]) g.box(-12.3 + i * 3, .1, z, .1, .02, 4, '#d8d8d2');
    for (let i = 0; i < 9; i++) { const q = (i * 7 + l * 3) % 14, x = -10.8 + (q % 7) * 3, z = q < 7 ? 6.4 : 11.8; if (Math.abs(x - 12.6) > 2) g.add('sedan', x, .1, z, q % 2 ? 0 : 3.1416, .72) }
    for (const x of [-14, 14]) for (let i = 0; i < 3; i++) P.tree(g, x, 1 + i * 4.4, .8);
    if (l > 4) for (const x of [-6.4, 6.4]) P.flag(g, x, 1.2, 7, '#7d3329');
  },
  /* brick office: sash windows, stone trim and an iron fire escape */
  off1(g: Geo, l: number, s: number) {
    const f = 1 + l, gh = 2.6, fh = 2.25, z = -1, w = 7.8, d = 7.2, c = pick(BRICKS, s), top = gh + (f - 1) * fh;
    block(g, [0, 0, z, w, d], 1, gh, l > 2 ? STONE : c, l > 2 ? SF.clad : SF.brick, (_, side) => side === 0 ? { n: 3, sill: .75, head: .5, pier: 1, corner: .8, door: 1, frame: '#20302a', reveal: STONE } : { n: 3, sill: .9, head: .5, pier: 1.1, frame: '#d9d5c9', reveal: STONE });
    if (f > 1) block(g, [0, gh, z, w, d], f - 1, fh, c, SF.brick, (_, side) => ({ n: side % 2 ? 3 : 4, sill: .62, head: .42, pier: .92, corner: .75, frame: '#d9d5c9', reveal: STONE }));
    g.box(0, gh - .1, z, w + .2, .2, d + .2, STONE, { bot: 1 });
    for (let i = 1; i < f; i++) for (const side of [0, 2]) { const sg = side ? -1 : 1, U = w - .58; for (let k = 0; k < 4; k++) { const x = -U / 2 + U / 4 * (k + .5), y = gh + (i - 1) * fh; g.box(x, y + .5, z + sg * (d / 2 + .05), 1.05, .12, .18, STONE, { bot: 1 }).box(x, y + fh - .42, z + sg * (d / 2 + .03), 1.15, .2, .1, STONE, { bot: 1 }) } }
    cornice(g, 0, top, z, w, d, STONE, .34);
    for (let i = 0; i < 9; i++) for (const q of [-1, 1]) g.box(-w / 2 + .3 + i * (w - .6) / 8, top - .24, z + q * (d / 2 + .12), .2, .24, .22, STONE, { bot: 1 });
    P.roof(g, 0, top + .38, z, w + .5, d + .5, s + l, l > 3 ? STONE : c);
    g.box(0, 0, z + d / 2 + .5, 2, .2, 1, STONE_DARK).box(0, .2, z + d / 2 + .3, 1.7, .18, .6, STONE_DARK).box(0, 2.15, z + d / 2 + .45, 1.9, .16, .9, STONE, { bot: 1 });
    for (const q of [-.75, .75]) g.box(q, .38, z + d / 2 + .62, .16, 1.78, .16, STONE);
    if (f > 2) fireEscape(g, w / 2, z, gh, f - 1, fh); sideKit(g, -w / 2, z - d / 2 + .5, -1, top, Math.min(3, f - 1));
    if (l > 1) { P.bush(g, -3, 4.1); P.bush(g, 3, 4.1) } if (l > 2) P.tree(g, 6, 5, .8);
    if (l > 3) g.tex(SF.brick, () => g.box(1.7, top + .4, -2.6, 2.6, 1.8, 2.6, c)).box(1.7, top + 2.2, -2.6, 2.9, .16, 2.9, STONE_DARK, { bot: 1 });
    if (l > 4) { g.cyl(-1.9, top + 1.5, -2.8, 1, 1, 1.9, '#7b5c42', { n: 14 }).cyl(-1.9, top + 3.4, -2.8, 1.1, .05, .7, '#55504a', { n: 14 }); for (const a of [-.65, .65]) for (const b of [-.65, .65]) g.box(-1.9 + a, top + .4, -2.8 + b, .12, 1.1, .12, STEEL); P.tree(g, -5.9, -4, .9) }
  },
  /* mid-rise: a concrete frame with deep windows, or a glass skin with fins */
  off2(g: Geo, l: number, s: number) {
    const f = 5 + l * 2, fh = 2, gh = 3.2, w = 9.6, d = 9, H = f * fh, glassy = s % 2, c = pick(['#b7b4aa', '#a9adad', '#beb4a2'], s), tint = pick(['#4f6872', '#59696a', '#4b5f70'], s);
    block(g, [0, 0, 0, 10.6, 10], 1, gh, '#5b5f60', SF.clad, (_, side) => side === 2 ? { n: 2, sill: .4, head: .7, pier: 2 } : { n: 4, sill: .12, head: .75, pier: .34, corner: .4, door: side ? -1 : 1, frame: '#1d2224' });
    g.box(0, gh, 0, 11, .3, 10.4, '#8d908c', { bot: 1 });
    let y = gh + .3;
    if (glassy) { y = curtain(g, 0, y, 0, w, d, H, tint, { fins: 2, ch: fh, cw: 1.2, fin: '#a7adad' }); g.box(0, y, 0, w + .3, .7, d + .3, '#8d9394', { bot: 1 }); y += .7 }
    else {
      block(g, [0, y, 0, w, d], f, fh, c, SF.concrete, () => ({ n: 4, sill: .5, head: .28, pier: .5, corner: .55, frame: '#2b3134', rec: .38 }));
      for (let i = 0; i <= f; i++) g.box(0, y + i * fh - .1, 0, w + .22, .2, d + .22, c, { bot: 1 });
      y += H; g.box(0, y, 0, w + .1, .5, d + .1, c); y += .5;
    }
    P.roof(g, 0, y, 0, w, d, s + l, c); plantRoom(g, 0, y, -.3, w, d, s);
    g.box(0, 2.6, 5.9, 4.2, .18, 1.9, '#8d908c', { bot: 1 }).box(0, 2.58, 5.9, 3.4, .03, .12, '#fff4dc', { m: 'light', bot: 1 }).box(0, .05, 6, 4, .08, 2, STONE_DARK); signboard(g, 0, 2.8, 6.8, 2.6, .5, '#2b3134', s + 1);
    if (l > 1) { P.planter(g, -4.6, 6.5, 2.4); P.planter(g, 4.6, 6.5, 2.4) }
    if (l > 3) g.cyl(-2.8, y, -2.6, .1, .04, 5.4, '#b9bdbd', { n: 6 }).box(-2.8, y + 5.4, -2.6, .22, .22, .22, '#ff5a4a', { m: 'light' });
    if (l > 4) { for (const q of [-1, 1]) g.box(q * (w / 2 - .05), y, 0, .12, 2, d, '#7d8486').box(0, y, q * (d / 2 - .05), w, 2, .12, '#7d8486') }
  },
  /* corporate tower: a stone podium, then a glass shaft that steps back twice to an open crown */
  off3(g: Geo, l: number) {
    const H = 18 + l * 6, tint = '#4a6372', fin = '#a9afb0';
    g.tex(SF.paving, () => g.box(0, 0, 0, 29, .25, 29, '#bdb8ab'));
    block(g, [0, .25, 0, 20, 18], 1, 4, '#a29c8e', SF.clad, (_, side) => ({ n: side % 2 ? 6 : 7, sill: .1, head: .8, pier: .55, corner: 1, door: side ? -1 : 3, frame: '#1d2224', rec: .5 }));
    cornice(g, 0, 4.25, 0, 20, 18, '#a29c8e', .3); P.roof(g, 0, 4.6, 0, 20.2, 18.2, 3, '#a29c8e');
    let y = 4.6; const parts = [[15.4, 13.4, .46], [12.6, 11, .33], [9.6, 8.4, .21]];
    parts.forEach(([w, d, k], i) => {
      const h = Math.round(H * k / 2) * 2; curtain(g, 0, y, 0, w, d, h, tint, { fins: 2, ch: 2, cw: 1.12, fin });
      // solid corners and a dark service floor at the top of each step
      for (const a of [-1, 1]) for (const b of [-1, 1]) g.tex(SF.clad, () => g.box(a * (w / 2 - .22), y, b * (d / 2 - .22), .8, h + .6, .8, '#b4b2a8'));
      y += h; g.box(0, y, 0, w + .1, .9, d + .1, '#3b4448', { bot: 1 }).box(0, y + .9, 0, w + .5, .2, d + .5, fin, { bot: 1 }); y += 1.1;
      if (i < 2) { const [w2, d2] = parts[i + 1]; for (const q of [-1, 1]) g.box(q * (w + w2) / 4, y, 0, (w - w2) / 2 - .8, .3, d2 * .7, '#4f6a3c').box(0, y, q * (d + d2) / 4, w2 * .7, .3, (d - d2) / 2 - .8, '#4f6a3c') }
    });
    plantRoom(g, 0, y, 0, 8, 7, l);
    for (const side of [0, 1, 2, 3]) { const [tx, tz, ox, oz] = SIDES[side], L = side % 2 ? 8.4 : 9.6, o = side % 2 ? 4.8 : 4.2; for (let i = 0; i <= 8; i++) { const u = -L / 2 + L / 8 * i; g.box(tx * u + ox * o, y, tz * u + oz * o, .14, 3.4, .14, fin) } g.box(ox * o, y + 3.3, oz * o, side % 2 ? .24 : L + .2, .2, side % 2 ? L + .2 : .24, fin, { bot: 1 }) }
    g.cyl(0, y + 1.8, 0, .22, .05, 7 + l, '#c3c7c5', { n: 8 }).box(0, y + 8.8 + l, 0, .3, .3, .3, '#ff5a4a', { m: 'light' });
    g.box(0, 3.1, 10.4, 7, .2, 3, '#8d908c', { bot: 1 }); for (const q of [-3, 3]) g.cyl(q, .25, 11.6, .11, .11, 2.9, fin, { n: 8 }); signboard(g, 0, 3.35, 11.6, 4.4, .8, '#2b3134', l + 2);
    for (const [x, z] of [[-12, 12], [12, 12], [-12, -12], [12, -12], [-12, 0], [12, 0]]) P.tree(g, x, z, 1);
    for (const x of [-7.5, 7.5]) { P.planter(g, x, 12.4, 4, 1.4); benches(g, x, 11) }
  },
  /* garage: metal shed with roller shutters */
  garage(g: Geo, l: number) {
    const h = 4.2 + l * .3, z = -1.5;
    g.tex(SF.ribbed, () => g.box(0, .5, z, 12.6, h - .5, 8.6, '#aab0ae')).box(0, 0, z, 12.7, .5, 8.7, '#8d8c84'); g.foot(0, 0, z, 12.6, 8.6);
    metalRoof(g, h, z, 13, 1.3, 9, '#7b8487', '#aab0ae');
    for (let i = 0; i < 3; i++) { const x = -4.2 + i * 4.2; shutter(g, x, 0, 2.82, 3.1, 2.9, i < l ? '#c0c4c0' : '#8f989b'); g.box(x, 3.25, 2.95, .5, .12, .34, '#fff0cf', { m: 'light', bot: 1 }); for (const q of [-1.75, 1.75]) g.cyl(x + q, 0, 3.5, .09, .09, .85, '#c79a2e', { n: 8 }); g.box(x, .02, 5.2, .1, .02, 3.4, '#d8c25a') }
    g.box(0, h - .12, 2.95, 12.9, .16, .22, '#6a7072', { bot: 1 }); sideKit(g, 6.3, -5.3, 1, h, 1); signboard(g, 0, h + .12, 3.05, 3.4, .5, '#2b3134', l);
    if (l > 2) for (const x of [-3, 3]) g.cyl(x, h + .7, z, .34, .34, .7, '#9aa1a3', { n: 10 }).cyl(x, h + 1.4, z, .48, .1, .3, '#7d8587', { n: 10 });
    if (l > 3) { for (const q of [-.4, .4]) g.box(5.2 + q, 0, 5.6, .55, 1.5, .5, q < 0 ? '#8c3a2e' : '#d0cec5') }
    if (l > 4) { block(g, [-7 + 2.2, h, -4, 2.8, 3], 1, 2.3, '#aab0ae', SF.clad, () => ({ n: 2, sill: .7, head: .4, pier: .3 })); g.box(-4.8, h + 2.3, -4, 3.1, .16, 3.3, '#6a7072', { bot: 1 }) }
  },
  /* warehouse: tall ribbed walls, loading docks and a shallow metal roof with roof lights */
  ware(g: Geo, l: number) {
    const h = 4.4 + l * .45, d = 9 + l * .6, z = -1, c = '#a7afb0';
    g.tex(SF.ribbed, () => g.box(0, .9, z, 12.6, h - .9, d, c)).box(0, 0, z, 12.75, .9, d + .15, '#8d8c84'); g.foot(0, 0, z, 12.6, d);
    metalRoof(g, h, z, 13.1, 1.5, d + .5, '#838c8f', c);
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const a = q * 1.6, b = q * 4.8, zz = z - d / 2 + 1.4 + i * (d - 2.6) / 2, Y = (x: number) => h + 1.5 * (1 - Math.abs(x) / 6.55) + .05; const p = [[a, Y(a), zz + .45], [b, Y(b), zz + .45], [b, Y(b), zz - .45], [a, Y(a), zz - .45]]; if (q < 0) p.reverse(); g.quad(p[0], p[1], p[2], p[3], '#b5c4c6') }
    g.box(0, h - .1, z + d / 2 + .1, 13.2, .16, .24, '#6a7072', { bot: 1 }); g.box(0, h - .75, z + d / 2 + .06, 12.6, .36, .06, '#35566e');
    for (let i = 0; i < 3; i++) { const x = -4 + i * 4; shutter(g, x, .85, z + d / 2 + .02, 2.5, 2.3); g.box(x, 0, z + d / 2 + .55, 2.9, .85, 1.1, '#9a978d').box(x, .5, z + d / 2 + 1.13, 2.6, .2, .08, '#22282b'); g.box(x, 3.35, z + d / 2 + .5, 2.8, .1, 1, '#6a7072', { bot: 1 }) }
    P.cont(g, -4.6, 0, 6, pick(CCOL, l), 1.57, 4.4); if (l > 1) P.cont(g, 4.4, 0, 6, pick(CCOL, l + 2), 1.57, 4.4); if (l > 2) P.cont(g, 4.4, 2.4, 6, pick(CCOL, l + 4), 1.57, 4.4);
    if (l > 3) for (const q of [-3, 1]) g.cyl(0, h + 1.4, q, .5, .5, .5, '#9aa1a3', { n: 10 }).cyl(0, h + 1.9, q, .65, .15, .35, '#7d8587', { n: 10 });
    if (l > 4) { block(g, [-5, 0, z + d / 2 - 1, 2.9, 2.9], 3, 2.4, '#8f989a', SF.clad, () => ({ n: 2, sill: .7, head: .4, pier: .3 })); g.box(-5, 7.2, z + d / 2 - 1, 3.2, .18, 3.2, '#6a7072', { bot: 1 }) }
  },
});

/* Hybrid HQ identity: geometric facade upgrades only, no gameplay or save state changes. */
function hqIdentity(g: Geo, tier: number, width: number, front: number, roof: number) {
  const premium = tier >= 2, metal = premium ? '#9caeb7' : '#b9b4a8';
  // Continuous entrance canopy and architectural ribs keep the HQ readable at game zoom.
  g.box(0, 3.55, front, Math.min(width, 8), .2, 1.5, metal, { bot: 1 });
  if (!buildingDetailHigh()) return;
  for (const side of [-1, 1]) {
    g.box(side * Math.min(width * .38, 7), .25, front - .5, .16, 3.3, .16, metal);
    g.box(side * Math.min(width * .38, 7), 3.45, front - .5, .38, .14, 1.6, '#b7d2dd', { m: 'metal' });
  }
  if (premium) {
    // Emissive material uses the existing day/night pipeline; no dynamic lights.
    g.box(0, roof, front - 2.2, Math.min(width * .62, 10), .13, .16, '#77b9e3', { m: 'light' });
  }
}

/* Executive podium treatment: geometry-only, built into the existing HQ mesh batches. */
function hqExecutivePodium(g: Geo, tier: number, width: number, front: number) {
  const luxury = tier >= 2, stone = luxury ? '#b9c4c7' : '#c7c0b2';
  // Low-profile approach paving and symmetrical planters stay inside existing HQ plots.
  g.tex(SF.paving, () => g.box(0, .22, front + .7, Math.min(width * .5, 7), .055, 1.1, '#a8a69e', { bot: 1 }));
  if (!buildingDetailHigh()) return;
  for (const side of [-1, 1]) {
    const x = side * Math.min(width * .32, 6.5);
    g.box(x, .25, front + .65, 1.6, .48, .75, stone, { bot: 1 });
    g.box(x, .74, front + .65, 1.28, .22, .54, '#64896e', { bot: 1 });
    g.box(x, 3.48, front, .12, .12, 1.25, luxury ? '#6a9dc2' : '#a8aaa7', { m: 'metal' });
  }
  if (luxury) g.box(0, 3.46, front + .68, Math.min(width * .5, 7), .075, .12, '#80b7e0', { m: 'light' });
}

/* R2B: readable architectural tower accents without adding per-window light sources. */
function hqTowerFacade(g: Geo, tier: number, towers: readonly [number, number, number, number, number][]) {
  if (!buildingDetailHigh()) return;
  const metallic = tier >= 3 ? '#b8cbd2' : '#a5b6bd';
  for (const [x, y, z, w, h] of towers) {
    const edge = w / 2 + .12;
    // Vertical mullions and restrained horizontal belt courses give a recognizable silhouette.
    for (const side of [-1, 1]) {
      g.box(x + side * edge, y, z, .14, h, .18, metallic);
    }
    const bands = Math.min(8, Math.max(2, Math.floor(h / 7)));
    for (let i = 1; i < bands; i++) {
      const elevation = y + i * h / bands;
      g.box(x, elevation, z + .15, w + .3, .12, .14, '#8199a6', { m: 'metal' });
    }
    if (tier >= 3) {
      g.box(x, y + h - .18, z + .18, w + .42, .2, .16, '#7bbce6', { m: 'light' });
    }
  }
}

/* R2C: compact rooftop amenities, using the existing detail tier and material batches. */
function hqRoofTerrace(g: Geo, x: number, y: number, z: number, w: number, d: number, premium: boolean) {
  // Parapet and terrace are bounded by the existing podium/roof footprint.
  g.box(x, y, z, w, .14, d, '#727f82', { bot: 1 });
  if (!buildingDetailHigh()) return;
  const edge = '#aab8b9', rail = '#667e87';
  for (const side of [-1, 1]) {
    g.box(x + side * (w / 2 - .14), y + .14, z, .2, .65, d, edge);
    g.box(x, y + .14, z + side * (d / 2 - .14), w, .65, .2, edge);
  }
  for (const side of [-1, 1]) {
    const px = x + side * (w * .27);
    g.box(px, y + .15, z, 1.25, .25, 1.5, '#68796e', { bot: 1 });
    g.box(px, y + .41, z, 1.08, .16, 1.3, '#64896e', { bot: 1 });
  }
  if (premium) {
    g.box(x, y + .85, z + d / 2 - .17, w * .65, .08, .12, rail, { m: 'metal' });
    g.box(x, y + .87, z + d / 2 - .16, w * .42, .055, .08, '#8bb9d9', { m: 'light' });
  }
}

/* Headquarters, one design per stage. The company name sign is added by the world. */
const HQ: ((g: Geo) => void)[] = [
  g => { // a rendered villa with a tiled roof
    g.tex(SF.paving, () => g.box(0, 0, 0, 12, .2, 12, '#bdb8ab'));
    block(g, [0, .2, -1, 9, 7], 2, 2.7, '#d4cab4', SF.plain, (f, side) => ({ n: side % 2 ? 2 : 3, sill: f ? .8 : .7, head: .55, pier: 1.3, corner: 1, door: !f && !side ? 1 : -1, frame: '#e6e2d6', reveal: '#e0dbcd' }));
    g.box(0, 2.8, -1, 9.2, .16, 7.2, STONE, { bot: 1 }).gable(0, 5.6, -1, 10.2, 2.5, 8.2, '#7a4738', '#d4cab4');
    g.tex(SF.brick, () => g.box(3, 6, -2.6, 1, 2.6, 1, '#8e4f3b')).box(3, 8.6, -2.6, 1.2, .16, 1.2, STONE, { bot: 1 });
    g.box(0, 2.5, 3.4, 3.2, .18, 1.9, '#7a4738', { bot: 1 }).box(0, .2, 3.4, 2.6, .16, 1.6, STONE_DARK); for (const q of [-1.3, 1.3]) g.box(q, .2, 4.1, .18, 2.3, .18, '#e6e2d6');
    hqIdentity(g, 0, 9, 4.4, 5.6); hqExecutivePodium(g, 0, 9, 4.4); P.flag(g, 6, 4, 8, '#7d3329'); P.tree(g, -7, 3); P.tree(g, -9, -4, 1.1); P.tree(g, 9, -5, 1.1); P.bush(g, -3, 4.4); P.bush(g, 3, 4.4);
  },
  g => { // a brick and concrete office with a glass lobby
    g.tex(SF.paving, () => g.box(0, 0, 0, 26, .2, 24, '#bdb8ab'));
    block(g, [-3, .2, -2, 13, 11], 9, 2.3, '#b5b1a5', SF.concrete, () => ({ n: 6, sill: .55, head: .3, pier: .55, corner: .7, frame: '#2b3134', rec: .36 }));
    for (let i = 0; i <= 9; i++) g.box(-3, .1 + i * 2.3, -2, 13.2, .2, 11.2, '#c4c0b4', { bot: 1 });
    block(g, [6.6, .2, -1, 7, 9], 5, 2.3, '#8e4f3b', SF.brick, () => ({ bay: 1.7, sill: .6, head: .4, pier: .8, frame: '#d9d5c9', reveal: STONE }));
    cornice(g, 6.6, 11.7, -1, 7, 9, STONE); P.roof(g, 6.6, 12.1, -1, 7.3, 9.3, 4, STONE); cornice(g, -3, 20.9, -2, 13, 11, '#a9a599'); P.roof(g, -3, 21.3, -2, 13.3, 11.3, 2, '#a9a599'); plantRoom(g, -3, 21.3, -2, 12, 10, 1);
    curtain(g, 0, .2, 5, 8, 3.4, 3.6, '#5f7a82', { ch: 3.6, cw: 1.1, fins: 1 }); g.box(0, 3.8, 5.3, 9.4, .3, 4.8, '#8d908c', { bot: 1 });
    hqTowerFacade(g, 1, [[-3, .2, 3.55, 13, 20.7]]); hqIdentity(g, 1, 13, 7.3, 20.9); hqExecutivePodium(g, 1, 13, 7.3); for (const x of [-11, 11]) for (const z of [-8, 0, 8]) P.tree(g, x, z, 1); P.planter(g, -5.5, 9, 4); P.planter(g, 5.5, 9, 4); benches(g, -5.5, 10.6); benches(g, 5.5, 10.6);
  },
  g => { // twin glass towers on a stone podium
    g.tex(SF.paving, () => g.box(0, 0, 0, 30, .25, 30, '#bdb8ab'));
    block(g, [0, .25, -2, 20, 16], 1, 4.6, '#8f8a7e', SF.clad, (_, side) => ({ n: side % 2 ? 5 : 7, sill: .12, head: .9, pier: .6, corner: 1, door: side ? -1 : 3, frame: '#1d2224', rec: .5 })); cornice(g, 0, 4.85, -2, 20, 16, '#8f8a7e', .3); P.roof(g, 0, 5.2, -2, 20.2, 16.2, 6, '#8f8a7e');
    for (const [x, h] of [[-5, 34], [5, 26]]) {
      const y = curtain(g, x, 5.2, -2, 7.8, 10, h, '#466072', { fins: 2, cw: 1.1, ch: 2, fin: '#a9afb0' });
      for (const q of [-1, 1]) g.tex(SF.clad, () => g.box(x + q * 3.9, 5.2, -2, .5, h + 1.6, 3, '#b4b2a8')); g.box(x, y, -2, 8, .8, 10.2, '#3b4448', { bot: 1 }); plantRoom(g, x, y + .8, -2, 7, 9, 2);
    }
    curtain(g, 0, 18, -2, 2.4, 4.4, 2.8, '#6b8690', { ch: 2.8, cw: 1.1 }); g.box(0, 17.75, -2, 2.4, .25, 4.7, '#8d908c', { bot: 1 }).box(0, 20.8, -2, 2.4, .25, 4.7, '#8d908c', { bot: 1 });
    g.cyl(-5, 41, -2, .16, .05, 8, '#c3c7c5', { n: 8 }).box(-5, 49, -2, .3, .3, .3, '#ff5a4a', { m: 'light' });
    g.cyl(0, .25, 10, 3.2, 3.2, .5, STONE, { n: 24 }).cyl(0, .75, 10, 2.8, 2.8, .04, '#5d8791', { n: 24 }).cyl(0, .7, 10, .2, .08, 2, '#cfdadd', { n: 8 });
    hqRoofTerrace(g, 0, 5.55, 5, 9, 4, true); hqTowerFacade(g, 2, [[-5, 5.2, 3.1, 7.8, 34], [5, 5.2, 3.1, 7.8, 26]]); hqIdentity(g, 2, 20, 7.1, 5.2); hqExecutivePodium(g, 2, 20, 7.1); for (const x of [-13, 13]) for (const z of [-11, -4, 3, 10]) P.tree(g, x, z, 1); benches(g, -6, 11); benches(g, 6, 11);
  },
  g => { // a round tower that narrows in three steps
    g.tex(SF.paving, () => g.box(0, 0, 0, 31, .25, 31, '#c4bfb2')).cyl(0, .25, -1, 12.6, 12.6, .4, '#8f8a7e', { n: 32 }); curtainDrum(g, 0, .65, -1, 12.2, 12.2, 4.2, '#5c747c', 32, 4.2); g.cyl(0, 4.85, -1, 13, 13, .5, '#c9c2b2', { n: 32 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28319; g.cyl(Math.cos(a) * 12.6, .65, -1 + Math.sin(a) * 12.6, .2, .2, 4.2, '#b4b2a8', { n: 8 }) }
    let y = 5.35; for (const [r, R, h] of [[8.6, 8.2, 22], [7.2, 6.8, 18], [5.8, 5.2, 14]]) { const y0 = y; y = curtainDrum(g, 0, y, -1, r, R, h, '#466072', 28, 2); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28319, c = Math.cos(a), s = Math.sin(a); g.quad([c * (r + .28) - s * .07, y0, -1 + s * (r + .28) + c * .07], [c * (r + .28) + s * .07, y0, -1 + s * (r + .28) - c * .07], [c * (R + .28) + s * .07, y, -1 + s * (R + .28) - c * .07], [c * (R + .28) - s * .07, y, -1 + s * (R + .28) + c * .07], '#a9afb0') } g.cyl(0, y, -1, R + .2, R + .2, .8, '#3b4448', { n: 28 }).cyl(0, y + .8, -1, R + .8, R + .8, .25, '#b4b2a8', { n: 28 }); y += 1.05 }
    g.dome(0, y, -1, 4.6, 3, '#9dbcc6', { n: 20, m: 'glass' }).cyl(0, y + 2.9, -1, .26, .05, 10, '#c3c7c5', { n: 8 }).box(0, y + 12.8, -1, .35, .35, .35, '#ff5a4a', { m: 'light' });
    hqRoofTerrace(g, 0, 5.48, 9, 9, 4, true); hqTowerFacade(g, 3, [[0, 5.35, 7.6, 16, 22], [0, 28.4, 5.8, 13.6, 18], [0, 47.45, 4.1, 10.4, 14]]); hqIdentity(g, 3, 24, 11.4, 5.35); hqExecutivePodium(g, 3, 24, 11.4); for (const x of [-14, 14]) for (const z of [-13, -6, 1, 8, 13]) P.pine(g, x, z, 1); for (const x of [-7, 7]) g.cyl(x, .25, 12.8, 1.7, 1.7, .5, STONE, { n: 20 }).cyl(x, .75, 12.8, 1.45, 1.45, .04, '#5d8791', { n: 20 });
  },
  g => { // Rocket HQ: a supertall tower with rocket lines. Every bought storey block makes it higher
    const lv = S.tower.lv, white = '#e2e4e0', rib = '#cfd3d0', tint = '#3f5c70', z = -2, N = 32;
    g.tex(SF.paving, () => g.box(0, 0, 0, 31, .25, 31, '#c4bfb2')).cyl(0, .25, z, 13, 13, .35, STONE_DARK, { n: 40 }); curtainDrum(g, 0, .6, z, 11.6, 11.2, 5, '#55707c', 40, 5); g.cyl(0, 5.6, z, 12.6, 12.6, .5, white, { n: 40 }).cyl(0, 6.1, z, 11.4, 11.4, .3, '#5f7a4a', { n: 40 });
    for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28319; strut(g, [Math.cos(a) * 12.4, .6, z + Math.sin(a) * 12.4], [Math.cos(a) * 11.9, 5.7, z + Math.sin(a) * 11.9], .32, white) }
    // the shaft swells a little, then closes to a point: radius against height
    const H = 58 + lv * 7, R = (k: number) => k < .55 ? 6.9 + Math.sin(k / .55 * 1.5708) * .9 : 7.8 * Math.cos((k - .55) / .45 * 1.18), parts = 7 + lv, at = (k: number) => 6.4 + H * k; let y = 6.4;
    for (let i = 0; i < parts; i++) { const k0 = i / parts, k1 = (i + 1) / parts; curtainDrum(g, 0, at(k0), z, R(k0), R(k1), at(k1) - at(k0), tint, N, 2); if (i % 2 && i < parts - 1) g.cyl(0, at(k1) - .35, z, R(k1) + .16, R(k1) + .16, .7, '#2f3a40', { n: N }) } y = at(1);
    // eight white ribs run from flared feet to the crown, the way fins run up a rocket
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28319 + .3927, c = Math.cos(a), q = Math.sin(a), p = (r: number, Y: number) => [c * r, Y, z + q * r]; strut(g, p(11.4, .6), p(R(.12) + .5, at(.12)), .95, white); for (let j = 1; j < 14; j++) { const k0 = .12 + .88 * (j - 1) / 13, k1 = .12 + .88 * j / 13; strut(g, p(R(k0) + .3, at(k0)), p(R(k1) + .3, at(k1)), .62 - .3 * k0, i % 2 ? white : rib) } }
    g.cyl(0, y - .1, z, R(1) + .5, R(1) + .3, .9, white, { n: N }).cyl(0, y + .8, z, R(1), .3, 5, '#aebcc4', { n: 20, m: 'metal' }).cyl(0, y + 5.8, z, .28, .05, 9, '#c3c7c5', { n: 8 }).box(0, y + 14.6, z, .4, .4, .4, '#ff5a4a', { m: 'light' });
    // glass lift on the front, helipad terrace, entrance and plaza
    g.box(0, 6, z + 7.9, 2, H * .5, 1.1, '#8fb0bd', { m: 'glass' }); for (const x of [-1.1, 1.1]) g.box(x, 6, z + 8.3, .16, H * .5, .3, white); g.box(0, 6 + H * .22, z + 7.9, 1.7, 1.7, 1, '#fff0cf', { m: 'light' });
    g.box(9.6, 14, z, 7, .4, 2.4, white, { bot: 1 }).cyl(13, 14, z, 3.6, 3.6, .45, '#4f585b', { n: 28 }).cyl(13, 14.46, z, 2.7, 2.7, .03, '#e8e8e2', { n: 28 }).cyl(13, 14.5, z, 2.35, 2.35, .03, '#4f585b', { n: 28 }).box(12.2, 14.54, z, .35, .03, 2, '#e8e8e2').box(13.8, 14.54, z, .35, .03, 2, '#e8e8e2').box(13, 14.54, z, 1.3, .03, .35, '#e8e8e2'); strut(g, [13, 14, z], [8, 7, z], .5, white);
    g.box(0, 3.6, z + 12.6, 7, .3, 3.2, white, { bot: 1 }); for (const x of [-3, 3]) g.cyl(x, .25, z + 13.8, .14, .14, 3.4, '#9aa1a3', { n: 10 });
    for (let i = 0; i < 4 + lv * 2; i++) { const a = i / (4 + lv * 2) * 6.28319; g.box(Math.cos(a) * 12.9, .6, z + Math.sin(a) * 12.9, .35, .2, .35, '#fff0cf', { m: 'light' }) }
    hqIdentity(g, 4, 24, z + 13.2, 6.1); hqExecutivePodium(g, 4, 24, z + 13.2); for (const [x, q] of [[-13, -13], [13, -13], [-13, 8], [13, 9]]) P.tree(g, x, q, 1.05); P.planter(g, -8, 13, 4, 1.4); P.planter(g, 8, 13, 4, 1.4);
  },
];

/* ---------- mines and rigs ---------- */
/** Open pit: benches cut down through coloured rock, with a digger and a truck at work. */
const pit = (c: { ground: string; rock: string[]; floor: string; ore: string }) => (g: Geo, l: number, s: number) => {
    g.box(0, 0, 0, 14, .12, 14, c.ground); const n = 3 + (l > 2 ? 1 : 0);
    for (let i = 0; i < n; i++) { const r = 3 + i * .9, R_ = r + 1, h = .55 * (i + 1); for (const q of [-1, 1]) g.box(-1.8, .1, -1.6 + q * (r + R_) / 2, R_ * 2, h, 1, c.rock[i]).box(-1.8 + q * (r + R_) / 2, .1, -1.6, 1, h, r * 2, c.rock[i]) }
    g.box(-1.8, .12, -1.6, 5.8, .05, 5.8, c.floor).cyl(-3, .1, -3, 1.1, 0, .9, c.ore, { n: 9 }); digger(g, -1.6, .15, -.6, s % 2 ? .6 : 2.4, .72);
    for (let i = 0; i < Math.min(3, 1 + (l >> 1)); i++) g.cyl(-4.4 + i * 2.6, .1, 5.3, 1.25, 0, 1.1, i % 2 ? c.ore : c.rock[0], { n: 10 });
    g.add('boxtruck', 5.6, .1, 2.6, 0, .72); if (l > 1) { strut(g, [3.2, .5, -5], [6, 3.2, -5], .5, '#4d565a'); g.box(6, 0, -5, .4, 3.1, .4, STEEL).cyl(6.2, .1, -5, 1, 0, 1.3, c.ore, { n: 9 }) }
    if (l > 3) block(g, [5.2, .1, -1.4, 2.6, 2.6], 1, 2.2, '#a9b0ae', SF.clad, () => ({ n: 1, sill: .8, head: .5, pier: .8 }));
};
/** A tracked excavator, facing +x. */
const digger = (g: Geo, x: number, y: number, z: number, ry: number, s = 1) => g.at(x, y, z, ry, g => {
  for (const q of [-.75, .75]) g.box(0, 0, q, 2.7, .55, .5, '#2b2f31'); g.box(0, .55, 0, 1, .25, 1, '#3a4043').box(-.3, .8, 0, 2.1, .95, 1.7, '#d09a2a').box(-1.1, .85, 0, .5, .8, 1.5, '#4a5053').box(.45, .8, -.45, .95, 1.4, .75, '#d09a2a', { t: .85 }).box(.6, 1.25, -.45, .8, .75, .78, '#a9c4cc', { m: 'glass' });
  strut(g, [.6, 1.3, .3], [2.7, 3, .3], .32, '#d09a2a'); strut(g, [2.7, 3, .3], [3.8, 1.2, .3], .25, '#d09a2a'); g.box(3.7, .5, .3, .7, .75, .9, '#4a5053', { t: .7, bot: 1 });
}, s);
Object.assign(B, {
  digcu: pit({ ground: '#9a7f5e', rock: ['#7c5a45', '#96694a', '#a97a53', '#8d8f7a'], floor: '#6a4d3c', ore: '#b8693d' }),
  digco: pit({ ground: '#75705f', rock: ['#26292b', '#34373a', '#5c574c', '#7c7566'], floor: '#1d2022', ore: '#2b2f32' }),
  digba: pit({ ground: '#a8694a', rock: ['#8a3f2a', '#a4502f', '#b9653f', '#c98257'], floor: '#74321f', ore: '#b5573a' }),
  digau: pit({ ground: '#8f8052', rock: ['#5f5138', '#77643f', '#927a4a', '#9b9468'], floor: '#4c4230', ore: '#d2a23a' }),
  digre: pit({ ground: '#85907a', rock: ['#4f5a4c', '#667060', '#7f8a72', '#9a9f86'], floor: '#414b40', ore: '#7f9a78' }),
  digdi: pit({ ground: '#dfe6ea', rock: ['#4d5a63', '#66747d', '#8595a0', '#e3eaee'], floor: '#3c4850', ore: '#a9cfdd' }),
  /* brine ponds that pale as they dry, a wellhead and piles of salt */
  digli(g: Geo, l: number, s: number) {
    g.box(0, 0, 0, 14, .12, 14, '#d8d2bd'); const col = ['#3f8f96', '#5fa9a6', '#8fc3b4', '#c9d6bf'], n = Math.min(6, 2 + l);
    for (let i = 0; i < n; i++) { const x = -4.3 + (i % 3) * 4.1, z = -4.3 + Math.floor(i / 3) * 4.4; g.box(x, .1, z, 3.8, .35, 4, '#bfb79f').box(x, .44, z, 3.3, .04, 3.5, col[(i + s) % 4], { m: 'metal' }) }
    for (let i = 0; i < Math.min(4, l); i++) g.cyl(-5.2 + i * 2.1, .1, 5, .95, 0, 1.2, '#f0eee6', { n: 10 });
    digger(g, 3.8, .12, 4.6, 2.9, .72); g.cyl(5.6, .1, 1.2, .22, .22, 2.6, '#8c9497', { n: 8 }).box(5.6, 2.2, 1.2, 1.2, .2, .2, '#8c9497'); if (l > 2) g.cyl(5.4, .1, -1.6, 1, 1, 2.6, '#cfd3d0', { n: 16 }).cyl(5.4, 2.7, -1.6, 1.05, .2, .4, '#9aa1a3', { n: 16 });
  },
  /* offshore platform: braced legs in the sea, two decks, derrick, crane, quarters, helipad and flare */
  rig(g: Geo, l: number) {
    g.sea = true; const D = 7, red = '#a8482f', deck = '#8f989a';
    for (const x of [-9, 9]) for (const z of [-9, 9]) g.cyl(x, -6, z, 1.1, 1, D + 6, '#c79a2e', { n: 14 }).cyl(x, -2, z, 1.35, 1.35, 1, '#6b4630', { n: 14 });
    for (const q of [-9, 9]) for (const [a, b] of [[-9, 9], [9, -9]]) { strut(g, [a, -1, q], [b, D - .5, q], .45, '#c79a2e'); strut(g, [q, -1, a], [q, D - .5, b], .45, '#c79a2e') }
    g.box(0, D, 0, 24, .8, 24, deck, { bot: 1 }).box(0, D + .8, 0, 24.2, .1, 24.2, '#5d6668'); for (const q of [-12, 12]) g.box(q, D + 1.7, 0, .1, .1, 24, '#c79a2e').box(0, D + 1.7, q, 24, .1, .1, '#c79a2e'); for (let i = 0; i <= 8; i++) for (const q of [-12, 12]) g.box(-12 + i * 3, D + .9, q, .1, .9, .1, '#c79a2e').box(q, D + .9, -12 + i * 3, .1, .9, .1, '#c79a2e');
    lattice(g, 1, D + .9, -1, 18 + l * 2, 6, 1.6, 3.4, red, .32, .14); g.box(1, D + 18.6 + l * 2, -1, 2, .8, 2, '#4d565a').cyl(1, -6, -1, .3, .3, D + 10, '#4d565a', { n: 8 }).box(1, D + 19.6 + l * 2, -1, .4, .4, .4, '#ff5a4a', { m: 'light' });
    block(g, [-8, D + .9, -6.5, 6, 9], 3, 2.1, '#d3d6d2', SF.clad, () => ({ bay: 1.6, sill: .8, head: .5, pier: .8, frame: '#2b3134' }));
    g.cyl(-8, D + 7.4, -6.5, 5, 5, .4, '#4f585b', { n: 8 }).cyl(-8, D + 7.82, -6.5, 3.4, 3.4, .03, '#d9d9d2', { n: 24 }).cyl(-8, D + 7.86, -6.5, 3, 3, .03, '#4f585b', { n: 24 }).box(-8.8, D + 7.9, -6.5, .4, .03, 2.4, '#d9d9d2').box(-7.2, D + 7.9, -6.5, .4, .03, 2.4, '#d9d9d2').box(-8, D + 7.9, -6.5, 1.4, .03, .4, '#d9d9d2');
    for (let i = 0; i < Math.min(4, 1 + l); i++) g.cyl(-7.6 + i * 3.4, D + .9, 7.6, 1.35, 1.35, 3 + l * .2, '#dfe2df', { n: 18 }).cyl(-7.6 + i * 3.4, D + 3.9 + l * .2, 7.6, 1.4, .3, .5, '#9aa1a3', { n: 18 });
    for (const z of [2.6, 3.4]) strut(g, [-8, D + 1.7, z], [8, D + 1.7, z], .28, '#5b7d3f'); g.cyl(8.6, D + .9, 7, .7, .6, 5, '#c79a2e', { n: 12 }); strut(g, [8.6, D + 5.7, 7], [17, D + 12, 11], .45, '#c79a2e'); strut(g, [8.6, D + 8.4, 7], [17, D + 12, 11], .1, '#4d565a'); g.box(8.6, D + 5.6, 7, 1.8, 1.4, 1.8, '#d3d6d2').box(17, D + 6, 11, .06, 6, .06, '#2b2f31');
    strut(g, [11, D + 1, -10], [20, D + 8, -17], .5, '#7d8486'); strut(g, [11, D + 2.6, -10], [20, D + 8, -17], .16, '#7d8486'); g.cyl(20, D + 8, -17, .35, 0, 2.6, '#ff9a3a', { n: 8, m: 'light' }); _v.set(20, D + 10.4, -17).applyMatrix4(g.m); g.vents.push([_v.x, _v.y, _v.z]); g.box(9, D + .9, -5, 4, 2.6, 5, '#8f989a').box(9, D + .9, -1, 3, 1.8, 1.6, '#5b7d3f');
  },
  alumw(g: Geo, l: number) {
    const h = 4.4 + l * .4; g.box(0, 0, 0, 13.6, .1, 13.6, '#bdb9ab').box(-1.2, .1, -2, 10, .9, 8, '#8d8c84'); g.tex(SF.ribbed, () => g.box(-1.2, 1, -2, 9.8, h - 1, 7.8, '#a7b0b2')); g.foot(-1.2, 0, -2, 10, 8); saw(g, -1.2, h, -2, 9.8, 7.8, 3, '#7b878b'); for (const x of [-4, .6]) shutter(g, x, .1, 1.95, 2.5, 2.7);
    for (let i = 0; i < Math.min(3, 1 + (l >> 1)); i++) chimney(g, 5.2, -4.8 + i * 2.7, h + 3); goodsStack(g, -5, 4.7, Math.min(9, 2 + l), '#c3cbcf'); g.cyl(4.6, .1, 4.8, 1.3, 0, 1.1, '#b5573a', { n: 10 }).cyl(2.2, .1, 5, 1, 0, .9, '#2b2f32', { n: 10 });
  },
  jewel(g: Geo, l: number, s: number) {
    const f = 1 + (l > 2 ? 1 : 0); block(g, [0, 0, -1, 9, 7.4], 1, 3.4, '#4a463f', SF.clad, (_, k) => k === 0 ? { n: 4, sill: .35, head: .8, pier: .5, door: 1, frame: '#b08d4a' } : k === 2 ? null : { n: 3, sill: .9, head: .8, pier: 1 }); let y = block(g, [0, 3.4, -1, 9, 7.4], f, 2.5, '#cfc6b2', SF.clad, () => ({ bay: 1.8, sill: .5, head: .4, pier: .7, frame: '#b08d4a' }));
    cornice(g, 0, 3.3, -1, 9, 7.4, '#b8a06a', .16); cornice(g, 0, y, -1, 9, 7.4, '#cfc6b2'); P.roof(g, 0, y + .38, -1, 9.4, 7.8, s, '#cfc6b2'); signboard(g, 0, 2.55, 2.82, 4.6, .7, '#23292c', s + 2, '#ffe2a0'); P.planter(g, -3.4, 5, 2); P.planter(g, 3.4, 5, 2); g.add('sedan', 0, .05, 5.8, 1.57, .7, '#23282c');
  },
  chipf(g: Geo, l: number) {
    const h = 6 + l * .5; g.box(0, 0, 0, 30, .1, 30, '#bdb9ab'); block(g, [-2, .1, -5, 23, 15], 2, h / 2, '#dfe2e0', SF.clad, (f, k) => f && k === 2 ? null : ({ bay: 2.4, sill: h / 2 - 1.4, head: .5, pier: .3 })); g.box(-2, h, -5, 23.4, .4, 15.4, '#5a6062', { bot: 1 }); P.roof(g, -2, h + .4, -5, 23.2, 15.2, l, '#dfe2e0');
    curtain(g, 5, .1, 4, 10, 4, 5.2, '#4a6a78', { ch: 2.6, cw: 1.2, fins: 1 }); g.box(5, 5.3, 4, 10.6, .3, 4.6, '#5a6062', { bot: 1 }); signboard(g, 5, 5.7, 5.6, 5.4, .9, '#1f5a48', l + 1); for (let i = 0; i < 3 + l; i++) { g.cyl(-11 + i * 2.6, h + .4, -8, .8, .8, 1.6, '#c3c9ca', { n: 14 }).cyl(-11 + i * 2.6, h + 2, -8, .62, .62, .1, '#3a4043', { n: 14 }) }
    for (const x of [-10, -5.6]) shutter(g, x, .1, 2.6, 3.2, 3); for (let i = 0; i < 3; i++) g.cyl(12, .1, -10 + i * 4, 1.4, 1.4, 5, '#e3e6e3', { n: 18 }).dome(12, 5.1, -10 + i * 4, 1.4, .7, '#cfd4d2', { n: 18 }); for (let i = 0; i < 6; i++) g.add('sedan', -11 + i * 3.2, .1, 11, 0, .75, pick(CCOL, i)); for (const x of [-13, 13]) P.tree(g, x, 13, .9);
  },
  battw(g: Geo, l: number) {
    const h = 4 + l * .4; g.box(0, 0, 0, 13.6, .1, 13.6, '#bdb9ab'); block(g, [-1.4, .1, -2, 9.6, 7.8], 1, h, '#c9cecc', SF.clad, (_, s) => ({ bay: 1.9, sill: h - 1.7, head: .6, pier: .4 })); g.box(-1.4, h - .1, -2, 9.9, .35, 8.1, '#3f6b57', { bot: 1 }); P.roof(g, -1.4, h + .25, -2, 9.8, 8, l, '#c9cecc'); for (const x of [-4, .6]) shutter(g, x, .1, 1.98, 2.3, 2.3);
    for (let i = 0; i < Math.min(3, 1 + (l >> 1)); i++) g.cyl(5.2, .1, -5 + i * 2.6, 1, 1, 3.4 + l * .3, '#dfe2df', { n: 16 }).cyl(5.2, 3.5 + l * .3, -5 + i * 2.6, 1.05, .3, .45, '#9aa1a3', { n: 16 }); goodsStack(g, -5, 4.7, Math.min(9, 2 + l), '#3f7a5c'); g.add('boxtruck', 3.4, .1, 4.3, 0, .78);
  },
  evf(g: Geo, l: number) {
    const h = 5.4 + l * .5; g.box(0, 0, 0, 30, .1, 30, '#bdb9ab'); block(g, [-3, .1, -5, 22, 15], 1, h, '#d2d5d2', SF.clad, (_, s) => ({ bay: 2.2, sill: h - 2.3, head: .8, pier: .35 })); g.box(-3, h, -5, 22.4, .4, 15.4, '#5a6062', { bot: 1 }); P.roof(g, -3, h + .4, -5, 22.2, 15.2, l, '#d2d5d2'); curtain(g, -9, .1, 3.4, 9, 3, 4.4, '#4f6872', { ch: 2.2, cw: 1.2, fins: 1 }); g.box(-9, 4.5, 3.4, 9.6, .3, 3.6, '#5a6062', { bot: 1 }); signboard(g, -9, 4.9, 4.6, 5, .9, '#24506e', l + 2);
    for (const x of [1, 5.4]) shutter(g, x, .1, 2.6, 3.4, 3.2); for (let i = 0; i < 4 + l; i++) for (let j = 0; j < 2; j++) g.quad([-13 + i * 2.2, h + .6, -4 - j * 4], [-11.2 + i * 2.2, h + .6, -4 - j * 4], [-11.2 + i * 2.2, h + 1.5, -6.4 - j * 4], [-13 + i * 2.2, h + 1.5, -6.4 - j * 4], '#1f2f45', 'metal');
    for (let i = 0; i < Math.min(10, 3 + l * 1.5 | 0); i++) { const x = -11 + (i % 5) * 4, z = 8.6 + Math.floor(i / 5) * 4; g.add('sedan', x, .1, z, 1.5708, .78, pick(CCOL, i)); g.box(x + 1.9, .1, z, .3, 1.3, .3, '#e6e8e5').box(x + 1.9, 1, z + .16, .2, .2, .04, '#59d98a', { m: 'light' }) }
  },
});
