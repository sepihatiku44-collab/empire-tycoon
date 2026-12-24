/* ---------- SMOOTH SHAPES: rounded skins for rockets and aircraft, with true curved shading ---------- */
type Paint = string | ((i: number, j: number, p: P3) => string);
class Soft {
  p: number[] = []; n: number[] = []; c: number[] = [];
  /** A skin stretched over closed rings of points. Normals follow the curve; the way out is found by itself. */
  loft(rings: P3[][], paint: Paint) {
    const R = rings.length, K = rings[0].length, N: number[][][] = [], mid = rings.map(r => [0, 1, 2].map(a => r.reduce((s, q) => s + q[a], 0) / K));
    let out = 0;
    for (let i = 0; i < R; i++) { N.push([]); for (let j = 0; j < K; j++) {
      let u = [0, 0, 0], a = i; // a ring that has shrunk to a point borrows the direction of its neighbour
      for (const k of [i, i + 1, i - 1]) if (rings[k]) { const r = rings[k]; u = [0, 1, 2].map(x => r[(j + 1) % K][x] - r[(j + K - 1) % K][x]); a = k; if (Math.hypot(u[0], u[1], u[2]) > 1e-5) break }
      const lo = rings[Math.max(0, i - 1)][j], hi = rings[Math.min(R - 1, i + 1)][j], v = [0, 1, 2].map(x => hi[x] - lo[x]);
      const m = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = Math.hypot(m[0], m[1], m[2]) || 1;
      const w = m.map(x => x / l), q = rings[a][j], o = mid[a]; out += w[0] * (q[0] - o[0]) + w[1] * (q[1] - o[1]) + w[2] * (q[2] - o[2]); N[i].push(w);
    } }
    const s = out < 0 ? -1 : 1;
    const put = (i: number, j: number) => { const q = rings[i][j % K], w = N[i][j % K]; this.p.push(q[0], q[1], q[2]); this.n.push(w[0] * s, w[1] * s, w[2] * s); this.c.push(_c.r, _c.g, _c.b) };
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < K; j++) {
      const q = rings[i][j], q2 = rings[i + 1][(j + 1) % K]; _c.set(typeof paint === 'string' ? paint : paint(i, j, [(q[0] + q2[0]) / 2, (q[1] + q2[1]) / 2, (q[2] + q2[2]) / 2]));
      const f = s > 0 ? [[i, j], [i + 1, j + 1], [i, j + 1], [i, j], [i + 1, j], [i + 1, j + 1]] : [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]];
      for (const [a, b] of f) put(a, b);
    }
    return this;
  }
  /** A turned shape: pairs of radius and height round a vertical axis, or along z. */
  lathe(x: number, y: number, z: number, prof: number[][], paint: Paint, n = 32, along: 'y' | 'z' = 'y') {
    return this.loft(prof.map(([r, h]) => Array.from({ length: n }, (_, j) => { const a = j / n * 6.28319, c = Math.cos(a) * r, s = Math.sin(a) * r; return along === 'y' ? [x + c, y + h, z + s] : [x + c, y + s, z + h] })), paint);
  }
  /** A flat lid, facing dir along the axis. */
  disc(x: number, y: number, z: number, r: number, col: string, dir = 1, along: 'y' | 'z' = 'y', n = 24) {
    _c.set(col); for (let j = 0; j < n; j++) { const a = j / n * 6.28319, b = (j + 1) / n * 6.28319, at = (t: number) => along === 'y' ? [x + Math.cos(t) * r, y, z + Math.sin(t) * r] : [x + Math.cos(t) * r, y + Math.sin(t) * r, z];
      const t = [[x, y, z], at(a), at(b)]; if ((along === 'y') === (dir > 0)) t.reverse(); for (const q of t) { this.p.push(q[0], q[1], q[2]); this.n.push(0, along === 'y' ? dir : 0, along === 'z' ? dir : 0); this.c.push(_c.r, _c.g, _c.b) } }
    return this;
  }
  /** A wing: airfoil sections from root to tip, each [x, y, z of the leading edge, chord, thickness]. `up` stands it on end as a fin. */
  wing(sections: number[][], paint: Paint, up = false) {
    const foil = [[1, 0], [.8, .04], [.55, .075], [.3, .085], [.12, .062], [.03, .03], [0, 0], [.03, -.022], [.12, -.04], [.3, -.05], [.55, -.045], [.8, -.022]];
    const rings = sections.map(([x, y, z, ch, th]) => foil.map(([a, b]) => up ? [x + b * ch * th, y, z - a * ch] : [x, y + b * ch * th, z - a * ch]));
    const end = sections[sections.length - 1]; rings.push(foil.map(([a]) => [end[0], end[1], end[2] - a * end[3]]));
    return this.loft(rings, paint);
  }
  mesh(mat: any = MAT.skin, cast = false) {
    const g = new THREE.BufferGeometry; g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('surf', new THREE.Float32BufferAttribute(new Float32Array(this.p.length / 3), 1));
    const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = false; return m;
  }
}
/** A steel member between two points. */
function strut(g: Geo, a: P3, b: P3, w: number, col: string) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), u = Math.abs(d.y) > .9 * d.length() ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), s = new THREE.Vector3().crossVectors(d, u).setLength(w / 2), t = new THREE.Vector3().crossVectors(s, d).setLength(w / 2);
  const k = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => [s.x * p + t.x * q, s.y * p + t.y * q, s.z * p + t.z * q]), at = (e: P3, i: number) => [e[0] + k[i][0], e[1] + k[i][1], e[2] + k[i][2]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.quad(at(a, i), at(b, i), at(b, j), at(a, j), col) }
}
/** A lattice tower: four legs, a ring and crossed braces at every bay, narrowing from w to top. */
function lattice(g: Geo, x: number, y: number, z: number, h: number, w: number, top: number, bay: number, col: string, leg = .3, brace = .13) {
  const n = Math.round(h / bay), at = (i: number, c: number) => { const k = (w + (top - w) * i / n) / 2, [a, b] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][c % 4]; return [x + a * k, y + h * i / n, z + b * k] };
  for (let c = 0; c < 4; c++) { strut(g, at(0, c), at(n, c), leg, col); for (let i = 0; i < n; i++) { strut(g, at(i + 1, c), at(i + 1, c + 1), brace, col); strut(g, at(i, c), at(i + 1, c + 1), brace, col); strut(g, at(i, c + 1), at(i + 1, c), brace, col) } }
}
