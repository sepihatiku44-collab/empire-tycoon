/* ---------- ASTRA: the launch complex, its rocket, and the physics of the flight ---------- */
/* the launch island lies north of the Global Business District */
let pad: any = null, launchT = -1;
const PADZ = -190, PADX = 10, DECK = 4.5;

/** One side booster, engine at the bottom. For the way home it also gets legs and grid fins. */
function makeBooster(col: string, s: number, home = false) {
  const b = new THREE.Group, q = new Soft, dark = '#25292c', white = '#eceeec', prof: number[][] = [[1.02, 1.1]]; for (let y = 1.3; y <= 17; y += .35) prof.push([1.12, y]); for (let i = 1; i <= 10; i++) { const k = i / 10; prof.push([1.12 * Math.sqrt(1 - k * k), 17 + k * 2.9]) }
  q.lathe(0, 0, 0, [[.82, 0], [.82 * .92, .375], [.82 * .7, .9], [.82 * .42, 1.35], [.82 * .38, 1.65]], '#6b6460', 20); q.lathe(0, 0, 0, [[.82 * .38, 1.5], [.82 * .8, .45], [.82 * .95, .02]], '#1a1715', 20);
  q.lathe(0, 0, 0, prof, (_, j, p) => p[1] < (home ? 5.2 : 1.9) ? home && p[1] > 1.9 ? '#8f8b85' : dark : Math.abs(p[1] - 6.4) < .3 || Math.abs(p[1] - 11.8) < .3 ? dark : p[1] > 15.2 && p[1] < 16 ? col : p[1] > 17.2 ? '#d5d9d8' : home && p[1] < 9 && j % 5 === 0 ? '#c4c1ba' : white, 30); q.disc(0, 1.1, 0, 1.02, '#33302d', -1); b.add(q.mesh());
  const f = new Geo; for (const y of [3, 15.4]) f.box(0, y, -s * 1.35, .5, .35, .9, '#59636a', { bot: 1 });
  if (home) for (let i = 0; i < 4; i++) f.at(0, 0, 0, i * 1.571 + .785, g => { g.box(1.65, 16.6, 0, 1, .1, 1, '#3b4144', { bot: 1 }); for (const k of [-.3, 0, .3]) g.box(1.65, 16.7, k, .95, .09, .05, '#7b8386').box(1.65 + k, 16.7, 0, .05, .09, .95, '#7b8386') });
  b.add(f.mesh(false, false));
  if (home) b.userData.legs = [0, 1, 2, 3].map(i => { const a = new THREE.Group, l = new THREE.Group, g = new Geo; g.box(0, 0, 0, .3, 5.6, .8, '#2f3538', { t: .8 }).box(0, -.2, 0, 1.1, .3, 1.2, '#59636a', { bot: 1 }); const m = g.mesh(false, false); m.position.y = -5.6; l.add(m); l.position.set(1.15, 3.3, 0); a.rotation.y = i * 1.571; a.add(l); b.add(a); return l });
  return b;
}
/** The rocket in parts: core, two boosters that come away, and the plumes. The base of the engines is at y = 0. */
function makeRocket(col: string) {
  const o = new THREE.Group, white = '#eceeec', dark = '#25292c', grey = '#9ea5a7', core = new Soft;
  const nozzle = (s: Soft, x: number, z: number, r: number, h: number) => { s.lathe(x, 0, z, [[r, 0], [r * .92, h * .25], [r * .7, h * .6], [r * .42, h * .9], [r * .38, h * 1.1]], '#6b6460', 20); s.lathe(x, 0, z, [[r * .38, h], [r * .8, h * .3], [r * .95, .02]], '#1a1715', 20) };
  for (const [x, z] of [[0, 0], [.95, .95], [-.95, .95], [.95, -.95], [-.95, -.95]]) nozzle(core, x, z, .52, 1.5);
  // tank walls: weld lines every few metres, a band of frost where the cold tank is
  const seam = (_: number, __: number, p: P3) => { const y = p[1]; return y < 2.6 ? dark : y > 20.4 && y < 22 ? dark : Math.abs(y % 3.1 - 1.5) < .06 ? '#c9cecd' : y > 9 && y < 18 ? '#e6ecef' : white };
  const wall: number[][] = [[1.9, 1.3]]; for (let y = 1.5; y <= 27.3; y += .15) wall.push([2, y]); core.lathe(0, 0, 0, wall, seam, 44); core.disc(0, 1.3, 0, 1.9, '#33302d', -1);
  // payload fairing, wider than the stage, closing in a rounded nose
  const fair: number[][] = [[2, 27.3], [2.42, 28.2]]; for (let i = 0; i <= 6; i++) fair.push([2.42, 28.4 + i * .6]); for (let i = 1; i <= 16; i++) { const t = i / 16; fair.push([2.42 * Math.sqrt(1 - t * t * .97) * (1 - t * .16), 32 + t * 5.6]) } fair.push([0, 37.75]);
  core.lathe(0, 0, 0, fair, (i, j, p) => p[1] < 28.2 ? grey : p[1] > 29.4 && p[1] < 30.2 ? col : j % 22 === 0 && p[1] < 34 ? '#c5cac9' : white, 44);
  o.add(core.mesh());
  // cable duct, grid fins and the name down the side
  const g = new Geo; for (const a of [.6, 3.74]) g.at(0, 0, 0, a, q => q.box(2.06, 2.6, 0, .2, 24.4, .34, '#d3d7d6'));
  for (let i = 0; i < 4; i++) g.at(0, 0, 0, i * 1.5708 + .785, q => { q.box(2.75, 21, 0, 1.3, .12, 1.3, '#3b4144', { bot: 1 }); for (const k of [-.4, 0, .4]) q.box(2.75, 21.1, k, 1.2, .1, .05, '#7b8386').box(2.75 + k, 21.1, 0, .05, .1, 1.2, '#7b8386') });
  o.add(g.mesh(false, false));
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#2a3236'; x.font = '800 150px Lexend,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; (x as any).letterSpacing = '26px'; x.fillText('ASTRA', 524, 88);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.center.set(.5, .5); t.rotation = Math.PI / 2;
  const name = new THREE.Mesh(new THREE.CylinderGeometry(2.015, 2.015, 10.5, 14, 1, true, -.4, .8), new THREE.MeshLambertMaterial({ map: t, transparent: true })); name.position.y = 13.6; name.rotation.y = .75; o.add(name);
  // boosters
  const boosters = [-1, 1].map(s => { const b = makeBooster(col, s); b.position.z = s * 3.42; b.userData.s = s; o.add(b); return b });
  const plume = (x: number, z: number, r: number, len: number, into: any, hot: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.9, len, 22, 14, true), plumeMat(hot)); m.position.set(x, -len / 2 + .1, z); m.visible = false; m.renderOrder = 1; into.add(m); return m };
  const plumes = [plume(0, 0, 1.4, 16, o, 0), ...boosters.map(b => plume(0, 0, .8, 21, b, 1))];
  return { o, boosters, plumes };
}
const plumeMats: any[] = [];
function plumeMat(hot: number) {
  return plumeMats[hot] || (plumeMats[hot] = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: { uTime: U.time, uNoise: U.noise, hot: { value: hot }, power: { value: 1 } },
    vertexShader: 'varying vec2 vUv2;varying vec3 vN,vV;uniform float uTime,power;void main(){vUv2=uv;vec3 p=position;float k=1.-uv.y;p.xz*=1.+k*(.25*sin(uTime*47.+k*9.)*.3+.12*sin(uTime*31.));p.y*=1.;vec4 m=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform sampler2D uNoise;uniform float uTime,hot,power;varying vec2 vUv2;varying vec3 vN,vV;
     void main(){float k=1.-vUv2.y;float rim=pow(abs(dot(normalize(vN),normalize(vV))),2.4);float n=texture2D(uNoise,vec2(vUv2.x*2.,k*1.3-uTime*2.6)).g;
      float diamonds=hot>.5?1.:.8+.45*pow(.5+.5*cos(k*34.),4.)*max(0.,1.-k);
      vec3 c=mix(vec3(1.,.97,.86),mix(vec3(1.,.55,.18),vec3(1.,.72,.34),hot),smoothstep(.02,.3,k));c=mix(c,vec3(.85,.2,.04),smoothstep(.4,.95,k+(1.-rim)*.35));
      float a=rim*pow(max(0.,1.-k),1.25)*(.35+n*1.1)*diamonds*power*.95;a=min(a*1.5,1.);gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*a,a*.8);
     }` }));
}

/** A lettered panel lit like the wall behind it. */
function lettering(text: string, w: number, h: number, col: string) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const x = c.getContext('2d'); x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${c.height * .86}px Lexend,system-ui,sans-serif`; (x as any).letterSpacing = c.height * .12 + 'px'; x.fillText(text, 512 + c.height * .06, c.height * .54, 1000);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, transparent: true }));
}

const HQ_TINT = () => HQ_COLORS[S.hqs.color] || HQ_COLORS.coral;
function buildPad() {
  if (pad) { free(pad.o); pad = null } if (W.id !== 5) return;
  const o = new THREE.Group; o.position.set(0, 0, PADZ); W.g.add(o); const n = S.space.built, g = new Geo, T = THEME[5], steel = '#8c9497', rust = '#a5563c', conc = '#b7bdbb', road = '#565c60';
  // the island, its causeway and roads
  g.cyl(0, -4, 0, 49, 45, 3.7, T.s, { n: 40 }).cyl(0, -.5, 0, 44, 43, .65, T.g, { n: 40 });
  const L = -W.hd - 21 - PADZ; g.box(0, -.6, (40 + L) / 2, 7, .92, L - 34, road); for (const q of [-3.4, 3.4]) g.box(q, .3, (40 + L) / 2, .25, .5, L - 34, conc); for (let z = 44; z < L; z += 9) g.box(0, -4, z, 3, 3.4, 1.6, '#a7afae');
  g.box(0, .15, 32, 7, .06, 18, road).box(-9, .14, 17.5, 25, .06, 4.4, road).box(-18.6, .14, 9, 4.4, .06, 21, road);
  // the pad: two concrete banks with the flame trench between them
  g.tex(SF.concrete, () => {
    g.ext([[-5.5, .1], [7.4, .1], [7.4, 2.7], [-1, 2.7]], 0, 25, conc).ext([[12.6, .1], [26, .1], [21.5, 2.7], [12.6, 2.7]], 0, 25, conc);
    g.box(PADX, .12, 0, 5.4, .05, 34, '#77736c').ext([[7.4, .15], [12.6, .15], [10, 2.1]], 0, 5, '#6a5f55');
    for (const s of [-1, 1]) g.box(PADX, .13, s * 19, 9, .05, 9, '#86827a');
  });
  for (const s of [-1, 1]) for (const x of [7.3, 12.7]) g.box(x, 2.7, s * 9, .1, .7, 7, '#c79a2e');
  // launch table: four beams round the opening, clamps and hoses
  for (const s of [-1, 1]) g.box(PADX + s * 4.6, 2.7, 0, 2.6, 1.6, 12.4, steel).box(PADX, 2.7, s * 5.2, 6.8, 1.6, 2, steel);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.box(PADX + s * 5.93, 2.9, -5 + i * 2, .06, 1.1, .1, '#5f686b');
  // crawlerway: two gravel tracks from the assembly building to the pad
  for (const q of [-2.6, 2.6]) g.tex(SF.asphalt, () => g.box(-10.5, .12, q, 11, .08, 3.2, '#a99f8d')); g.box(-10.5, .12, 0, 11, .05, 1.8, T.g);
  const lot = (x: number, z: number, w: number, d: number) => { for (const q of [-1, 1]) g.box(x + q * w / 2, .15, z, .3, .12, d, '#d8d8d2').box(x, .15, z + q * d / 2, w, .12, .3, '#d8d8d2') };

  if (n > 0) { // vehicle assembly building: 27 tall, with a door the full height of a rocket
    const x = -25.5, w = 17, d = 18, h = 41;
    g.tex(SF.clad, () => g.box(x, .15, 0, w, h, d, '#cdd0cd')); g.box(x, .15, 0, w + .3, 2.2, d + .3, '#8d9190').box(x, h + .1, 0, w + .5, .5, d + .5, '#8d9190');
    for (const s of [-1, 1]) { for (let i = 0; i <= 5; i++) g.box(x - w / 2 + i * w / 5, .15, s * (d / 2 + .1), .4, h, .3, '#b4b8b6'); for (const y of [13.5, 27]) g.box(x, y, s * (d / 2 + .08), w, .35, .2, '#a5aaa8') }
    const door = x + w / 2; g.box(door + .1, .15, 0, .3, 37.5, 10.6, '#5b6468'); for (let i = 0; i < 15; i++) g.box(door + .28, .4 + i * 2.46, 0, .12, 2.3, 9.6, i % 2 ? '#3d464a' : '#444d51'); for (const q of [-5.6, 5.6]) g.box(door + .35, .15, q, .7, 38, .5, '#8d9497');
    P.roof(g, x, h + .6, 0, w + .2, d + .2, 7, '#aeb2b0'); plantRoom(g, x, h + .6, 0, w, d, 3); g.cyl(x + 5, h + .6, 5, .12, .05, 7, '#c3c7c5', { n: 6 }).box(x + 5, h + 7.6, 5, .25, .25, .25, '#ff5a4a', { m: 'light' });
    block(g, [x - .5, .15, -14.2, 15, 10.4], 2, 3, '#c4c7c3', SF.clad, (f, s) => ({ bay: 2, sill: .9, head: .7, pier: .8 })); P.roof(g, x - .5, 6.2, -14.2, 15, 10.4, 5, '#aeb2b0');
    const t = lettering('ASTRA', 13, 3.4, '#2b3b45'); t.position.set(x, 33.5, d / 2 + .3); o.add(t); const band = new Geo; band.box(x, 30.4, d / 2 + .1, w - .6, .7, .12, HQ_TINT()); o.add(band.mesh(false, false));
    for (let i = 0; i < 5; i++) if (i !== 2) g.add('sedan', -21.4 + i * 2.2, .15, 12.6, 0, .62, pick(CCOL, i + 3)); g.add('boxtruck', -12, .15, 17.4, 1.57, .8);
  } else lot(-25.5, 0, 17, 18);

  if (n > 1) { // umbilical tower, its arms, lightning masts, water tower and fuel tanks
    const x = 3.1, w = 3.6, top = 44; lattice(g, x, 2.7, 0, top, w, w, 4, steel, .34, .14); g.box(x, 2.7, 0, 1.5, top, 1.5, '#6f787b');
    for (let i = 1; i <= 11; i++) { const y = 2.6 + i * 4; g.box(x, y, 0, w + 1.1, .12, w + 1.1, '#9ba2a4', { bot: 1 }); for (const s of [-1, 1]) g.box(x + s * (w / 2 + .5), y + .8, 0, .05, .06, w + 1.1, '#c79a2e').box(x, y + .8, s * (w / 2 + .5), w + 1.1, .06, .05, '#c79a2e'); if (i % 2) g.box(x + .9, y - .25, w / 2 + .2, .3, .14, .2, '#fff0cf', { m: 'light', bot: 1 }) }
    for (const [y, l] of [[12, 3.4], [22, 3.4], [31, 3.3], [37.4, 2.9]]) { for (const q of [-.55, .55]) { strut(g, [x + w / 2, y, q], [x + w / 2 + l, y, q], .16, steel); strut(g, [x + w / 2, y + 1.3, q], [x + w / 2 + l, y + .7, q], .13, steel) } for (let i = 0; i < 4; i++) strut(g, [x + w / 2 + l * i / 4, y, -.55], [x + w / 2 + l * (i + 1) / 4, y, .55], .1, steel); g.box(x + w / 2 + l - .2, y - .2, 0, .5, 1.3, 1.5, '#e3e5e2', { bot: 1 }); strut(g, [x + w / 2, y + .4, .8], [x + w / 2 + l, y + .1, .7], .22, '#d8d3c8') }
    strut(g, [x - 5, top + 5.2, 0], [x + 7, top + 5.2, 0], .4, rust); strut(g, [x, top + 7.4, 0], [x + 7, top + 5.2, 0], .1, steel); strut(g, [x, top + 7.4, 0], [x - 5, top + 5.2, 0], .1, steel); g.box(x, top + 2.7, 0, .8, 4.8, .8, rust).box(x - 4.4, top + 4.6, 0, 1.6, 1, 1.2, '#6f787b').cyl(x, top + 7.4, 0, .1, .04, 6, '#dfe3e2', { n: 6 }).box(x, top + 13.4, 0, .3, .3, .3, '#ff5a4a', { m: 'light' });
    const masts = [[PADX + 17, -15], [PADX + 17, 15], [-7.5, -17.5]]; for (const [a, b] of masts) { lattice(g, a, .15, b, 44, 2.2, .7, 4, steel, .2, .09); g.cyl(a, 44, b, .1, .05, 6, '#e8e8e4', { n: 6 }) }
    for (let m = 0; m < 3; m++) { const [a, b] = masts[m], [c, d] = masts[(m + 1) % 3]; let p = [a, 49, b]; for (let i = 1; i <= 10; i++) { const k = i / 10, q = [a + (c - a) * k, 49 - 4.5 * 4 * k * (1 - k), b + (d - b) * k]; strut(g, p, q, .07, '#4a5356'); p = q } }
    lattice(g, 28, .15, -20, 17, 4.6, 3, 4.2, '#c9cdcb', .3, .12); g.cyl(28, .15, -20, .45, .45, 17, '#c9cdcb', { n: 10 });
    const tank = new Soft; const ball = (x: number, y: number, z: number, r: number, c: string) => { const p: number[][] = []; for (let i = 0; i <= 18; i++) { const a = -1.5708 + i / 18 * 3.14159; p.push([Math.cos(a) * r, Math.sin(a) * r]) } tank.lathe(x, y, z, p, (_, __, q) => Math.abs(q[1] - y) < .28 ? '#b9bfbd' : c, 30) };
    ball(28, 20.4, -20, 3.9, '#e3e6e3'); ball(29, 4.6, 24.5, 3.2, '#eceeec'); ball(20.5, 4.1, 30, 2.7, '#eceeec'); o.add(tank.mesh(MAT.skin, true));
    for (const [a, b, r] of [[29, 24.5, 3.2], [20.5, 30, 2.7]]) { for (let i = 0; i < 8; i++) { const t = i / 8 * 6.283; strut(g, [a + Math.cos(t) * r * .96, .15, b + Math.sin(t) * r * .96], [a + Math.cos(t) * r * .97, r + 1.4, b + Math.sin(t) * r * .97], .2, steel) } g.tex(SF.concrete, () => g.cyl(a, .12, b, r + 1.6, r + 1.6, .15, '#a7afae', { n: 24 })) }
    for (const q of [0, .5]) { strut(g, [26, 1 + q, 22], [16.5, 1 + q, 13.5], .22, '#dfe2df'); strut(g, [16.5, 1 + q, 13.5], [16, 3.1 + q, 6], .22, '#dfe2df') }
    for (const [a, b] of [[-3, 15], [24, -3], [24, 9]]) { g.cyl(a, .15, b, .16, .1, 9, '#7f8789', { n: 8 }).box(a, 9.1, b, 1.7, .9, .3, '#4d565a'); g.box(a - .4, 9.3, b + (b > 0 ? -.2 : .2), .6, .5, .06, '#fff6dc', { m: 'light' }).box(a + .4, 9.3, b + (b > 0 ? -.2 : .2), .6, .5, .06, '#fff6dc', { m: 'light' }) }
  } else lot(3.1, 0, 5, 5);

  if (n > 2) { // mission control: a low glazed building with dishes on the roof
    g.tex(SF.paving, () => g.box(-10, .14, 28.5, 22, .06, 14, '#bdb8ab'));
    block(g, [-10, .2, 29, 18, 9], 1, 3, '#8f8a7e', SF.clad, (_, s) => ({ bay: 2.1, sill: .3, head: .6, pier: .5, door: s ? -1 : 4, frame: '#1d2224' })); g.box(-10, 3.2, 29, 19, .3, 10, '#d2cfc5', { bot: 1 }); curtain(g, -10, 3.5, 29, 16, 8, 2.8, '#4f6872', { ch: 2.8, cw: 1.3, fins: 1 }); g.box(-10, 6.3, 29, 17.4, .4, 9.4, '#d2cfc5', { bot: 1 }); P.roof(g, -10, 6.7, 29, 17, 9, 4, '#d2cfc5');
    const dish = new Soft; for (const [x, z, r, y] of [[-15, 28, 2.1, 8.6], [-4.6, 30.6, 1.3, 7.9]]) { g.cyl(x, 6.7, z, .4, .28, y - 6.7, '#c9cdcb', { n: 10 }); const p: number[][] = []; for (let i = 0; i <= 7; i++) p.push([r * i / 7, r * .42 * (i / 7) ** 2]); const tilt = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.7, 0, -.4)), put = (q: number[]) => { _v.set(q[0], q[1], q[2]).applyMatrix4(tilt); return [x + _v.x, y + _v.y, z + _v.z] }; const ring = (off: number) => p.map(([a, b]) => Array.from({ length: 24 }, (_, j) => put([Math.cos(j / 24 * 6.283) * a, b + off, Math.sin(j / 24 * 6.283) * a]))); dish.loft(ring(0), '#e6e8e5'); dish.loft(ring(.05).reverse(), '#d5d9d6'); for (const t of [0, 2.1, 4.2]) strut(g, put([Math.cos(t) * r * .9, r * .36, Math.sin(t) * r * .9]), put([0, r * .95, 0]), .07, '#8c9497') } o.add(dish.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), true));
    for (let i = 0; i < 5; i++) if (i !== 1) g.add('sedan', -16 + i * 2.4, .2, 21.6, 0, .62, pick(CCOL, i)); P.planter(g, -13.5, 24, 3); P.planter(g, -6.5, 24, 3); P.flag(g, .4, 24.4, 6, HQ_TINT());
  } else lot(-10, 29, 18, 9);

  const home: any[] = []; if (n > 2) { // two steel platforms at sea, where the boosters come down
    HOMES.forEach(([x, z], i) => { g.cyl(x, 1.6, z, 8.6, 8.6, .8, '#6f787b', { n: 28 }).cyl(x, 2.4, z, 8.2, 8.2, .06, '#4d555a', { n: 28 }); for (const [r, w, c] of [[6.6, .3, '#f2f2ec'], [3.2, .3, '#f2b632']] as [number, number, string][]) for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283; g.at(x, 2.47, z, -a, q => q.box(r, 0, 0, w, .02, r * .23, c)) } for (const q of [-1, 1]) g.at(x, 2.48, z, q * .785, w => w.box(0, 0, 0, .35, .02, 5, '#f2b632'));
      for (let k = 0; k < 6; k++) { const a = k * 1.047; g.cyl(x + Math.cos(a) * 6.8, -5, z + Math.sin(a) * 6.8, .55, .55, 6.7, '#8a9294', { n: 10 }); strut(g, [x + Math.cos(a) * 6.8, -1.5, z + Math.sin(a) * 6.8], [x + Math.cos(a + 1.047) * 6.8, 1.6, z + Math.sin(a + 1.047) * 6.8], .3, '#8a9294') } for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; g.box(x + Math.cos(a) * 8.3, 2.4, z + Math.sin(a) * 8.3, .25, .3, .25, k % 2 ? '#fff3d0' : '#ff5a4a', { m: 'light' }) }
      g.box(x + (i ? 9.8 : -9.8), 1.7, z, 3.4, .6, 5, '#6f787b').box(x + (i ? 10 : -10), 2.3, z, 2.4, 2.2, 3, '#e4e6e2').box(x + (i ? 10 : -10), 3.1, z + 1.52, 1.6, .7, .06, '#22323a', { m: 'glass' }).cyl(x + (i ? 10.6 : -10.6), 4.5, z - .8, .1, .06, 4, '#c9cfcd', { n: 6 });
      const b = makeBooster(HQ_TINT(), 1, true), fire = new THREE.Mesh(new THREE.CylinderGeometry(.75, 1.7, 13, 22, 14, true).translate(0, -6.4, 0), plumeMat(1)); fire.renderOrder = 1; fire.visible = false; b.add(fire); b.visible = false; o.add(b);
      home.push({ b, x, y: 3.55, z, fire, owed: 0, down: false, legs: (k: number) => b.userData.legs.forEach((l: any) => l.rotation.z = 3.08 - k * 2.33) }) }) }

  if (S.space.lab) { // orbital research centre: a white laboratory block, a glass wing and a telescope dome
    const x = 9, z = -31; g.tex(SF.paving, () => g.box(x, .14, z, 21, .06, 13, '#bdb8ab')); block(g, [x - 3.4, .2, z, 11, 9], 2, 2.7, '#cfd2cf', SF.clad, (f, s) => ({ bay: 1.8, sill: f ? .7 : .3, head: .5, pier: .5, door: !f && !s ? 2 : -1, frame: '#22282b' })); P.roof(g, x - 3.4, 5.6, z, 11, 9, 6, '#cfd2cf');
    curtain(g, x + 5.6, .2, z, 7, 7, 4.2, '#4f6872', { ch: 2.1, cw: 1.1, fins: 1 }); g.box(x + 5.6, 4.4, z, 7.6, .35, 7.6, '#d2cfc5', { bot: 1 }).cyl(x + 5.6, 4.7, z, 2.5, 2.5, 1, '#e3e6e3', { n: 28 });
    const d = new Soft, p: number[][] = []; for (let i = 0; i <= 9; i++) { const a = i / 9 * 1.5708; p.push([Math.cos(a) * 2.5, 5.7 + Math.sin(a) * 2.4]) } d.lathe(x + 5.6, 0, z, p, (_, j) => j % 36 < 3 ? '#39444a' : '#eceeec', 36); o.add(d.mesh(MAT.skin, true)); P.flag(g, x - 9.6, z + 5, 6, HQ_TINT());
  }

  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = 38.5 + (i * 7 % 5) * .7; if (Math.abs(Math.sin(a) - 1) < .14 || (Math.cos(a) > .3 && Math.abs(Math.sin(a)) < .85)) continue; i % 3 ? P.tree(g, Math.cos(a) * r, Math.sin(a) * r, .75 + i % 4 * .12) : P.bush(g, Math.cos(a) * r, Math.sin(a) * r, 1) }
  o.add(g.mesh(true, true)); if (!n) { const s = sprite('astra', ['ASTRA'], '#23345c', '#fff', 6); s.position.set(-22, 6, 2); o.add(s) }
  const r = makeRocket(HQ_TINT()); r.o.position.set(PADX, DECK, 0); o.add(r.o);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffb45e', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); glow.visible = false; glow.scale.setScalar(30); o.add(glow);
  pad = { home: home.length ? home : null, o, rk: r.o, r, glow, last: elapsed, owed: 0, vent: 0 }; R.shadowMap.needsUpdate = true;
}
let _glow: any = null;
function glowTex() { if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,230,190,.5)'); g.addColorStop(1, 'rgba(255,190,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return _glow = new THREE.CanvasTexture(c) }

/* thrust barely beats the weight at first; as fuel burns off, the climb quickens */
const climb = (t: number) => t <= 0 ? 0 : .9 * t * t + .16 * t * t * t;
const rocketY = () => climb(launchT - 10), rocketX = () => { const t = Math.max(0, launchT - 12); return .16 * t * t * t };
let shake = 0;
const ORBIT_AT = 21, STAGE_TIME = 6.5, HOME_AT = ORBIT_AT + 5.6, HOME_TIME = 9, LAUNCH_END = ORBIT_AT + STAGE_TIME + HOME_TIME + 17;
/* while the second stage burns, the picture cuts back to ASTRA to watch the boosters land */
const homing = () => launchT >= HOME_AT && launchT < HOME_AT + HOME_TIME, inOrbit = () => launchT >= ORBIT_AT && !homing();
const orbitTime = () => launchT - ORBIT_AT - (launchT < HOME_AT ? 0 : Math.min(HOME_TIME, launchT - HOME_AT));
/* what mission control reads out: scene time, then seconds since lift-off, height in km and speed in km/h */
const FLIGHT = [[10, 0, 0, 0], [16.2, 118, 58, 5400], [21, 158, 92, 8200], [23.2, 166, 104, 8900], [25.2, 176, 117, 8850], [HOME_AT, 230, 168, 12100], [HOME_AT + HOME_TIME, 430, 395, 23400], [30.8 + HOME_TIME, 512, 478, 27200], [LAUNCH_END, 900, 500, 27560]];
function telemetry() {
  const T = launchT; if (T <= 10) return { t: 'T−' + clock(Math.ceil(10 - T)), km: 0, v: 0 }; let i = 1; while (i < FLIGHT.length - 1 && T > FLIGHT[i][0]) i++; const a = FLIGHT[i - 1], b = FLIGHT[i], k = Math.min(1, (T - a[0]) / (b[0] - a[0])), mix = (j: number, p = 1) => a[j] + (b[j] - a[j]) * k ** p;
  if (homing()) { const q = Math.max(0, 1 - (T - HOME_AT) / HOME_FALL); return { t: 'T+' + clock(Math.floor(mix(1))), km: q * q * 2.8, v: 1150 * q } }
  return { t: 'T+' + clock(Math.floor(mix(1))), km: mix(2, i === 1 ? 2.2 : 1), v: mix(3, i === 1 ? 1.3 : 1) };
}
/** The big word and the line under it, for each part of the flight. */
function flightWords(): [string, string] {
  const T = launchT, o = T < ORBIT_AT ? T - ORBIT_AT : orbitTime(), p = o - STAGE_TIME; if (T < 10) return [String(Math.max(0, Math.ceil(10 - T))), T < 8.6 ? SATS[S.space.m.k].n : 'Ignition'];
  if (homing()) { const n = (S.space.m.land || []).filter(q => q).length; return ['Landing', T < HOME_AT + HOME_FALL + 1.1 ? 'Boosters coming home' : n === 2 ? 'Both boosters are down' : n ? 'One down, one lost' : 'Both boosters lost'] }
  if (o < 0) return ['Lift-off', T < 16.2 ? 'Climbing' : 'Boosters away']; if (o < 2.2) return ['Boost', 'First stage burning']; if (o < 3.9) return ['Separation', 'First stage falls away']; if (p < 3) return ['Boost', 'Second stage burning'];
  return ['Orbit', p < 4.2 ? 'Engine off' : p < 8.2 ? 'Fairing open' : p < 11 ? 'Satellite released' : p < 13.5 ? 'Wings unfolding' : 'In orbit'];
}
function animPad(t: number) {
  if (!pad) return; const dt = Math.min(.1, Math.max(0, t - pad.last)), T = launchT, y = rocketY(), k = pad.r; pad.last = t;
  const quiet = T >= 0; if (quiet !== pad.quiet) { pad.quiet = quiet; for (const c of W.g.children as any[]) if (c.isSprite) c.visible = !quiet }   // no signs in the way of the view
  const HL = pad.home; if (HL && T < HOME_AT) HL.forEach((h: any, i: number) => { h.b.visible = !S.space.m && T < 0 && i < (S.space.re || 0); if (h.b.visible) { h.b.position.set(h.x, h.y, h.z); h.b.rotation.set(0, 0, 0); h.legs(1); h.fire.visible = false } });
  pad.rk.visible = S.space.built > 1 && (!!S.space.m || T >= 0); if (!pad.rk.visible) { shake = 0; return }
  pad.rk.visible = pad.rk.visible && !homing();
  const lit = T >= 8.6 && !homing(), power = lit ? Math.min(1, (T - 8.6) / .9) * (.94 + .06 * Math.sin(t * 53)) : 0, tail = y + DECK;
  shake = lit ? power * .32 * Math.exp(-Math.max(0, y - 20) / 60) : 0;
  pad.rk.position.set(PADX + rocketX() + (T > 8.6 && T < 10.4 ? Math.sin(t * 61) * .035 : 0), tail, 0); pad.rk.rotation.z = -Math.min(.42, Math.max(0, T - 12) ** 2 * .0085);
  k.plumes.forEach((p: any, i: number) => { p.visible = lit && (i === 0 || T < 16); p.scale.set(1, power * (.92 + .08 * Math.sin(t * 41 + i)), 1); p.position.y = -p.geometry.parameters.height / 2 * p.scale.y + .1 }); for (const m of plumeMats) if (m) m.uniforms.power.value = power;
  homeStep(dt);
  // spent boosters: springs push them off, then they fall behind and tumble
  k.boosters.forEach((b: any) => { const s = b.userData.s, d = Math.max(0, T - 16.2); b.position.set(-d * d * .5, -d * d * 3.4, s * (3.42 + d * 2.4 + d * d * .6)); b.rotation.set(s * d * d * .16, 0, d * .12) });
  pad.glow.visible = lit; if (lit) { pad.glow.position.set(PADX + rocketX(), Math.max(3, tail - 4), 0); pad.glow.scale.setScalar(17 + 26 * night + 2 * Math.sin(t * 37)); pad.glow.material.opacity = power * (.32 + .5 * night) }
  if (!T || T < 0) { // cold tanks vent wisps of vapour while it waits
    pad.vent -= dt; if (pad.vent <= 0) { pad.vent = .22; const a = Math.random() < .5; puff(PADX + 2.3, PADZ * 0 + DECK + (a ? 19.6 : 8.6), PADZ + (a ? .6 : -.5), { vx: 2.2, vy: -.5, r: .5, grow: 1.5, life: 1.7, a: .36, c: [.9, .92, .94] }) } return;
  }
  if (!lit) return;
  // the deluge turns to steam and leaves by both ends of the trench, then the smoke trail follows it up
  const near = Math.exp(-y / 26); pad.owed += dt * (HI() ? 62 : 30);
  while (pad.owed > 1) { pad.owed--; const s = Math.random() < .16 ? 1 : -1, q = Math.random();   // nearly all of it leaves by the far end, so the engines stay in view
    if (q < near) puff(PADX + (Math.random() - .5) * 4, 1.2 + Math.random() * 1.6, PADZ + s * (11 + Math.random() * 4), { vx: (Math.random() - .5) * 9 + (s > 0 ? (Math.random() < .5 ? -24 : 24) : (Math.random() - .5) * 26), vz: s * (s > 0 ? 3 + Math.random() * 3 : 18 + Math.random() * 16), vy: s > 0 ? 0 : 1.5 + Math.random() * 4, lift: s > 0 ? .4 : 3.5, r: s > 0 ? 1.6 : 3 + Math.random() * 2.5, grow: s > 0 ? 1.8 : 4.6, life: 4.4 + Math.random() * 2.6, a: s > 0 ? .4 : .7, c: Math.random() < .3 ? [.84, .74, .6] : [.88, .87, .85] });
    else puff(PADX + rocketX() + (Math.random() - .5) * 2, Math.max(2, tail - 9 - Math.random() * 7), PADZ - 4 - Math.random() * 6, { vx: (Math.random() - .5) * 5, vy: -7, vz: -2 - Math.random() * 5, r: 2.4 + Math.random() * 1.6, grow: 2.3, life: 5.5, a: .55, c: [.88, .86, .83] }) }
}

/* the way home: a hard brake all the way down, so the speed runs out exactly at the deck. A lost one tips over and goes into the sea */
const HOMES = [[62, 12], [80, -14]], HOME_FALL = 6;
function homeStep(dt: number) {
  const H = pad && pad.home; if (!H || launchT < HOME_AT) return; const land = (S.space.m && S.space.m.land) || [true, true];
  H.forEach((h: any, i: number) => {
    const u = launchT - HOME_AT - i * .9, q = Math.max(0, 1 - u / HOME_FALL), high = 125 * q * q, ok = land[i]; if (!homing()) { h.b.visible = false; return } h.b.visible = true; let x = h.x + Math.sin(u * 1.3 + i) * 1.6 * q, y = h.y + high, z = h.z, tilt = Math.sin(u * 1.7 + i) * .05 * q + q * .12;
    const fall = ok ? 0 : Math.max(0, u - 4.7); if (fall) { x += fall * fall * 3.4; tilt -= fall * fall * .42; if (u > HOME_FALL - .2) y -= (u - HOME_FALL + .2) ** 2 * 9; y = Math.max(-14, y) }
    const on = u > .3 && u < HOME_FALL + .15 && !(fall > .5), p = on ? Math.min(1, (u - .3) / .5) * (.9 + .1 * Math.sin(launchT * 47 + i)) * (q < .25 ? .6 + q * 1.6 : 1) : 0; h.fire.visible = p > .02; h.fire.scale.set(1, Math.max(.01, Math.min(p, (high + 1.4) / 12)), 1); if (plumeMats[1]) plumeMats[1].uniforms.power.value = 1;
    const bounce = u > HOME_FALL && ok ? Math.sin((u - HOME_FALL) * 14) * .16 * Math.exp(-(u - HOME_FALL) * 5) : 0; h.b.position.set(x, y + bounce, z); h.b.rotation.set(0, 0, tilt); h.legs(Math.max(0, Math.min(1, (u - 3.4) / 1.1)));
    if (u > 0 && u < HOME_FALL + .3) { h.owed += dt * (HI() ? 34 : 18); while (h.owed > 1) { h.owed--; if (high < 26) { const a = Math.random() * 6.283, v = 10 + Math.random() * 9; puff(x + Math.cos(a) * 2, 3, PADZ + z + Math.sin(a) * 2, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: .6, lift: 1.4, r: 1.1, grow: 2.6, life: 2.4, a: .42, c: [.86, .85, .83] }) } } }
    if (!h.down && u > HOME_FALL) { h.down = true; if (ok) thud(.22); else { thud(.3); for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, v = 4 + Math.random() * 9; puff(x + 4, 0, PADZ + z, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 7 + Math.random() * 12, r: 1.3, grow: 2.2, life: 2.3, a: .6, c: [.9, .95, .98] }) } } }
  });
}
function homeCam() {
  const u = launchT - HOME_AT, q = Math.max(0, 1 - (u - .5) / HOME_FALL), tall = cam.aspect < .8, x = (HOMES[0][0] + HOMES[1][0]) / 2, fov = tall ? 60 : 44; if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix() }
  cam.position.set(x - 6, 13, Math.min(PADZ + 66, -W.hd - 25)); cam.lookAt(x - 1, 12 + 92 * q * q, PADZ); cam.clearViewOffset();
}

/** The ground camera watches from the water; from the tower's top on it flies with the rocket. */
function launchCam(far: number) {
  if (homing()) return homeCam();
  const T = launchT, x = PADX + rocketX(), y = rocketY() + DECK, k = Math.max(0, Math.min(1, (T - 13) / 3.5)), e = k * k * (3 - 2 * k);
  // the ground camera hangs over the water between the city and the pad, so no building of the player's can ever stand in front; a wide lens makes up for being close
  const shore = -W.hd - 21, z0 = Math.min(PADZ + 64, shore - 4);
  const g = new THREE.Vector3(PADX + 9, 13 + y * .3, z0), c = new THREE.Vector3(x + 26 * far, y - 6, PADZ + 58 * far);
  const fov = (cam.aspect < .8 ? 54 : 52) * (1 - e) + 32 * e; if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix() }
  cam.position.copy(g).lerp(c, e); const lean = -pad.rk.rotation.z; cam.lookAt(x + Math.sin(lean) * 17 * e, y + 18 + 1.5 * e * Math.cos(lean), PADZ); cam.clearViewOffset();
}

/* ---------- in orbit: the last stage over the globe, the fairing opens and the satellite is let go ---------- */
let orb: any = null;
/** Crinkled gold foil: a box whose faces are broken into small tilted facets. */
function foil(g: Geo, x: number, y: number, z: number, w: number, h: number, d: number, n = 6) {
  const W2 = w / 2, D2 = d / 2, tone = ['#d9a43c', '#b9832a', '#e8bd5c', '#a8741f', '#cf9634'], bump = (a: number, b: number, k: number) => a === 0 || b === 0 || a === n || b === n ? 0 : (n2(a * 3.7 + k * 9.1, b * 2.9 + k * 4.3) - .5) * .13;
  const faces: ((u: number, v: number, o: number) => P3)[] = [(u, v, o) => [x - W2 + u * w, y + v * h, z + D2 + o], (u, v, o) => [x + W2 - u * w, y + v * h, z - D2 - o], (u, v, o) => [x + W2 + o, y + v * h, z + D2 - u * d], (u, v, o) => [x - W2 - o, y + v * h, z - D2 + u * d], (u, v, o) => [x - W2 + u * w, y + h + o, z + D2 - v * d], (u, v, o) => [x - W2 + u * w, y - o, z - D2 + v * d]];
  faces.forEach((f, k) => { for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const q = (i: number, j: number) => f(i / n, j / n, bump(i, j, k)), c = tone[(a * 7 + b * 3 + k * 5 + a * b) % 5]; g.tri(q(a, b), q(a + 1, b), q(a + 1, b + 1), c, 'metal').tri(q(a, b), q(a + 1, b + 1), q(a, b + 1), tone[(a * 3 + b * 5 + k) % 5], 'metal') } });
}
/** One of the six satellites; each kind carries its own instrument. Built round +y, the way it leaves the rocket. */
function makeSatellite(kind: string) {
  const o = new THREE.Group, g = new Geo, s = new Soft, white = '#dfe2df', grey = '#8d9698', dark = '#2a3033';
  foil(g, 0, -1, 0, 1.7, 2.2, 1.7); g.box(0, 1.2, 0, 1.82, .14, 1.82, white, { bot: 1 }).box(0, -1.16, 0, 1.82, .14, 1.82, white, { bot: 1 }); for (const a of [-.87, .87]) for (const b of [-.87, .87]) g.box(a, -1.05, b, .09, 2.3, .09, grey, { bot: 1 });
  // radiators, equipment boxes, star trackers, thrusters and whip antennas
  for (const q of [-1, 1]) { g.box(0, -.65, q * .93, 1.15, 1.35, .05, '#e9ebe7', { bot: 1 }); for (let i = 0; i < 5; i++) g.box(0, -.5 + i * .26, q * .965, 1.1, .02, .02, '#9aa3a5'); strut(g, [q * .8, 1.3, .8], [q * 1.25, 2.3, 1.2], .035, '#c9cfcd'); g.cyl(q * .55, .95, -q * 1.02, .13, .19, .3, dark, { n: 12 }) }
  for (const a of [-.68, .68]) for (const b of [-.68, .68]) g.cyl(a, -1.42, b, .15, .07, .28, '#6b6460', { n: 12 }); g.cyl(0, -1.62, 0, .34, .16, .48, '#6b6460', { n: 18 }).cyl(0, -1.2, 0, .6, .6, .06, grey, { n: 24 });
  const dish = (x: number, y: number, z: number, r: number) => { s.lathe(x, y, z, Array.from({ length: 9 }, (_, i) => [r * i / 8, r * .42 * (i / 8) ** 2]), (i, j) => i === 7 ? '#c2c8c6' : j % 7 === 0 ? '#d3d8d6' : '#eceeec', 42); for (let i = 0; i < 3; i++) { const a = i * 2.094; strut(g, [x + Math.cos(a) * r * .8, y + r * .27, z + Math.sin(a) * r * .8], [x, y + r * .95, z], Math.max(.025, r * .035), grey) } g.cyl(x, y + r * .8, z, r * .07, r * .11, r * .22, dark, { n: 10 }).cyl(x, y - r * .12, z, r * .16, r * .1, r * .14, grey, { n: 12 }) };
  if (kind === 'com') { dish(0, 1.55, 0, 1.5); for (const q of [-1, 1]) { dish(q * 1.75, .5, q * .5, .55); strut(g, [q * .85, .4, q * .4], [q * 1.75, .45, q * .5], .08, grey) } }
  else if (kind === 'met' || kind === 'geo') { const lens = kind === 'met' ? '#3f79b0' : '#4f9a6a'; s.lathe(0, 1.34, 0, [[.62, 0], [.62, .12], [.55, .14], [.55, 1.05], [.6, 1.07], [.6, 1.2], [.7, 1.5], [.64, 1.5], [.5, 1.2], [.5, .9]], (i, j) => i < 2 || i === 4 ? grey : i > 6 ? '#101416' : j % 9 === 0 ? '#4c555a' : '#30373a', 36); s.disc(0, 2.3, 0, .5, lens); s.disc(0, 2.31, 0, .2, '#14202a'); g.cyl(.72, 1.34, -.5, .2, .2, .6, '#30373a', { n: 14 }).cyl(.72, 1.94, -.5, .15, .15, .02, lens, { n: 14 }).box(-.68, 1.34, .4, .35, .4, .5, '#d9a43c', { m: 'metal' }) }
  else if (kind === 'sea') { for (const q of [-1, 1]) { g.box(q * 1.6, 1.42, 0, 2.9, .12, 1.15, '#c9cfcd', { bot: 1 }); for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) g.box(q * (.36 + i * .355), 1.545, -.36 + k * .36, .3, .012, .3, (i + k) % 2 ? '#e4e6e2' : '#d0a24a'); strut(g, [q * .7, 1, .5], [q * 2.2, 1.42, .4], .06, grey); strut(g, [q * .7, 1, -.5], [q * 2.2, 1.42, -.4], .06, grey) } }
  else if (kind === 'biz') { for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785; dish(Math.cos(a) * .62, 1.5, Math.sin(a) * .62, .48) } g.box(0, 1.34, 0, .3, 1, .3, white) }
  else { g.cyl(0, 1.34, 0, .84, .84, .1, white, { n: 28 }); for (let i = 0; i < 12; i++) { const r = i < 4 ? .3 : .66, a = i * (i < 4 ? 1.571 : .785); g.cyl(Math.cos(a) * r, 1.44, Math.sin(a) * r, .09, .065, .95, '#d9dcd8', { n: 10 }); for (let k = 0; k < 4; k++) g.cyl(Math.cos(a) * r, 1.58 + k * .2, Math.sin(a) * r, .1, .1, .03, '#b98d33', { n: 10 }) } }
  o.add(g.mesh(false, false)); if (s.p.length) o.add(s.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .05, envMapIntensity: .5, side: THREE.DoubleSide })));
  // wings of real cells: four panels a side, each a frame, a grid of blue cells and silver bus bars
  const wings = [-1, 1].map(q => {
    const w = new Geo; w.box(q * .5, -.05, 0, 1.1, .1, .12, '#c9cfcd', { bot: 1 }); strut(w, [q * .15, 0, 0], [q * 1.1, 0, .8], .06, grey); strut(w, [q * .15, 0, 0], [q * 1.1, 0, -.8], .06, grey);
    for (let i = 0; i < 4; i++) { const x = q * (2 + i * 1.75); w.box(x, -.04, 0, 1.68, .06, 1.98, '#b8bfbd', { bot: 1 }); for (let a = 0; a < 6; a++) for (let b = 0; b < 7; b++) w.box(x + (a - 2.5) * .265, -.054, (b - 3) * .272, .25, .012, .256, ['#1f3a80', '#294a9a', '#1a3070'][(a * 5 + b * 3 + i) % 3], { bot: 1 }); for (const b of [-.95, .95]) w.box(x + b * .84, -.05, 0, .05, .09, 1.9, '#dfe2df'); if (i < 3) w.box(x + q * .875, -.02, 0, .09, .06, .5, dark) }
    const m = w.mesh(false, false); m.position.x = q * .9; o.add(m); return m });
  const lamps = ([[.95, 1.28, .95, '#ff4a3a'], [-.95, -1.2, -.95, '#5dff9d'], [-.95, 1.28, -.95, '#ffffff']] as [number, number, number, string][]).map(([x, y, z, c]) => { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); l.position.set(x, y, z); l.scale.setScalar(.9); o.add(l); return l });
  return { o, wings, lamps };
}
function orbitStart() {
  if (!GL.sc) globeBuild();
  /* the last stage lies along +z. Painted like the rocket on the pad: weld lines, frost on the cold tank, black interstage, company band and the name */
  const o = new THREE.Group, col = HQ_TINT(), white = '#d3d7d6', stage = new Soft, mat = (rough: number, metal: number) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, envMapIntensity: .45, side: THREE.DoubleSide });
  const wall: number[][] = [[1.86, -7.4], [2, -7.15]]; for (let z = -7; z <= .1; z += .1) wall.push([2, z]); wall.push([2.1, .3]);
  const paint = (z: number, j: number) => z < -6.1 ? '#23282b' : z < -5.7 ? col : z > -.25 ? '#8d9698' : z > -.85 ? col : Math.abs(((z + 20) % 1.35) - .67) < .055 ? '#aeb5b4' : z < -3.4 ? (j % 11 === 0 ? '#bcc3c3' : '#c4ccd0') : j % 22 === 0 ? '#b4bab9' : white;
  stage.lathe(0, 0, 0, wall, (_, j, p) => paint(p[2], j), 44, 'z'); stage.disc(0, 0, -7.4, 1.86, '#2a2725', -1, 'z'); stage.disc(0, 0, .3, 2.1, '#4c555a', 1, 'z');
  stage.lathe(0, 0, 0, [[.36, -7.3], [.52, -7.9], [.85, -8.7], [1.14, -9.5], [1.34, -10.3]], (_, j, p) => p[2] < -9.9 ? '#3b3532' : j % 4 === 0 ? '#6f6059' : '#8a7a70', 32, 'z'); stage.lathe(0, 0, 0, [[1.32, -10.28], [1, -9.3], [.36, -7.6]], '#161210', 32, 'z');
  o.add(stage.mesh(mat(.42, .1)));
  const bits = new Geo, dark = '#33393c'; bits.box(0, 1.98, -3.5, .3, .2, 6.2, '#9aa2a3', { bot: 1 }); // cable duct, thruster pods, gold tanks round the engine, payload adapter
  for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .785, x = Math.cos(a), y = Math.sin(a); bits.box(x * 2.08, y * 2.08 - .2, -1.7, .45, .4, .8, dark, { bot: 1 }); for (const q of [-.3, .3]) bits.box(x * 2.32, y * 2.32 - .08, -1.7 + q, .16, .16, .16, '#8a7a70', { bot: 1 }); strut(bits, [x * 1.3, y * 1.3, .3], [x * .8, y * .8, 1.25], .1, '#9aa2a3'); strut(bits, [Math.cos(a + .6) * 1.3, Math.sin(a + .6) * 1.3, .3], [x * .8, y * .8, 1.25], .1, '#9aa2a3') }
  o.add(bits.mesh(false, false)); const tanks = new Soft; for (let i = 0; i < 6; i++) { const a = i * 1.047, x = Math.cos(a) * 1.25, y = Math.sin(a) * 1.25; tanks.lathe(x, y, -7.75, Array.from({ length: 9 }, (_, k) => { const b = -1.5708 + k / 8 * 3.1416; return [Math.cos(b) * .38, Math.sin(b) * .38] }), i % 2 ? '#b98d33' : '#8d9698', 16, 'z') } tanks.lathe(0, 0, 0, [[.95, 1.15], [.95, 1.35], [.8, 1.36]], '#8d9698', 28, 'z'); o.add(tanks.mesh(mat(.3, .55)));
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#232b30'; x.font = '800 190px Lexend,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; (x as any).letterSpacing = '22px'; x.fillText('ASTRA', 520, 136); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    for (const h of [0, Math.PI]) { const L = 4.2, g = new THREE.PlaneGeometry(L, 1.05, 1, 10), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const l = P.getX(i), b = P.getY(i) / 2.02; P.setXYZ(i, Math.cos(h + b) * 2.02, Math.sin(h + b) * 2.02, -3 + (h ? l : l) * -1) } g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, envMapIntensity: .4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); o.add(m) } }
  const shell = [0, 1].map(h => { const s = new Soft, rings: P3[][] = []; for (let i = 0; i <= 44; i++) { const z = i < 24 ? .3 + i * .1875 : 4.8 + (i - 24) / 20 * 5.4, t = Math.max(0, (z - 4.8) / 5.4), r = 2.45 * Math.sqrt(Math.max(0, 1 - t * t * .985)); const a: P3[] = []; for (let j = 0; j <= 16; j++) { const b = h * Math.PI + j / 16 * Math.PI; a.push([Math.cos(b) * r, Math.sin(b) * r, z]) } for (let j = 16; j >= 0; j--) { const b = h * Math.PI + j / 16 * Math.PI; a.push([Math.cos(b) * r * .96, Math.sin(b) * r * .96, z]) } rings.push(a) }
    s.loft(rings, (_, j, p) => j > 16 ? (Math.abs(p[2] % 1.5 - .75) < .1 || j === 25 ? '#8f7d52' : '#b39c66') : j === 16 ? '#59636a' : p[2] < .75 ? '#7f898b' : p[2] > 1.7 && p[2] < 2.5 ? col : p[2] > 9.6 ? '#4c555a' : j === 8 || Math.abs(p[2] - 4.8) < .1 ? '#aeb5b4' : white); const m = s.mesh(mat(.46, .06)); o.add(m); return m });
  const sat = makeSatellite(S.space.m ? S.space.m.k : 'com'); sat.o.rotation.x = Math.PI / 2; sat.o.position.z = 2.4; o.add(sat.o);
  /* the spent first stage: hollow black interstage in front, grid fins, five engines behind */
  const first = new THREE.Group, f1 = new Soft, w1: number[][] = []; for (let z = -25.8; z <= -7.45; z += .2) w1.push([2, z]); f1.lathe(0, 0, 0, w1, (_, j, p) => { const z = p[2]; return z > -10.7 ? (z > -7.7 ? '#8d9698' : '#23282b') : z > -11.2 ? col : z < -24.6 ? '#23282b' : Math.abs(((z + 40) % 1.9) - .95) < .1 ? '#aeb5b4' : z < -15 && z > -21 ? (j % 11 === 0 ? '#bcc3c3' : '#c4ccd0') : white }, 44, 'z'); f1.disc(0, 0, -11, 1.96, '#30373a', 1, 'z'); f1.disc(0, 0, -25.8, 1.98, '#2a2725', -1, 'z');
  for (const [x, y] of [[0, 0], [.95, .95], [-.95, .95], [.95, -.95], [-.95, -.95]]) { f1.lathe(x, y, 0, [[.2, -25.8], [.28, -26.3], [.45, -26.9], [.54, -27.4]], '#7a6b62', 18, 'z'); f1.disc(x, y, -27.2, .46, '#161210', -1, 'z', 16) } first.add(f1.mesh(mat(.45, .08)));
  const g1 = new Geo; for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785; for (const k of [-.45, -.15, .15, .45]) { strut(g1, [Math.cos(a) * 2.1 - Math.sin(a) * k, Math.sin(a) * 2.1 + Math.cos(a) * k, -12.4], [Math.cos(a) * 3.3 - Math.sin(a) * k, Math.sin(a) * 3.3 + Math.cos(a) * k, -12.4], .1, '#59636a'); const r = 2.7 + k * 1.2; strut(g1, [Math.cos(a) * r - Math.sin(a) * .55, Math.sin(a) * r + Math.cos(a) * .55, -12.4], [Math.cos(a) * r + Math.sin(a) * .55, Math.sin(a) * r - Math.cos(a) * .55, -12.4], .1, '#59636a') } } g1.box(0, 1.98, -18, .3, .2, 13, '#9aa2a3', { bot: 1 }); first.add(g1.mesh(false, false)); o.add(first);
  const fire1 = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 4.4, 26, 26, 14, true).rotateX(Math.PI / 2).translate(0, 0, -40), plumeMat(1)); fire1.renderOrder = 3; first.add(fire1);
  const gas = Array.from({ length: 14 }, (_, i) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#dfe8f2', transparent: true, opacity: 0, depthWrite: false })); p.userData.a = i / 14 * 6.283; o.add(p); return p });
  /* towns on the night side of the islands you have opened */
  const spots: number[] = []; for (const m of S.maps) { const u = onGlobe(m), e = new THREE.Vector3(u.z, 0, -u.x).normalize(), n = new THREE.Vector3().crossVectors(u, e), city = MAPS[m].m > 5 || m === 1 ? 150 : 60; for (let i = 0; i < city; i++) { const a = i * 2.4, r = LAND(m) * .085 * Math.sqrt(((i * 37) % city) / city), gx = Math.round(Math.cos(a) * r / .0065) * .0065 + n2(i, m) * .002, gz = Math.round(Math.sin(a) * r / .0065) * .0065 + n2(m, i) * .002, v = u.clone().addScaledVector(e, gx).addScaledVector(n, gz).setLength(GR + .075); spots.push(v.x, v.y, v.z) } }
  const lg = new THREE.BufferGeometry; lg.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3)); const towns = new THREE.Points(lg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { sun: GL.sunDir, px: { value: 1 } }, vertexShader: 'uniform vec3 sun;uniform float px;varying float a,k;void main(){vec3 n=normalize(position);a=smoothstep(.22,-.06,dot(n,sun));k=fract(sin(dot(position,vec3(12.9,78.2,37.7)))*4375.5);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(px*(.018+.02*k)/-m.z,1.5,9.);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float a,k;void main(){float r=length(gl_PointCoord-.5)*2.;float g=smoothstep(1.,.0,r);gl_FragColor=vec4(mix(vec3(1.,.62,.25),vec3(1.,.9,.7),k)*g*a*1.3,1.);}' })); towns.frustumCulled = false; GL.sc.add(towns);
  const fire = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.6, 13, 22, 14, true).rotateX(Math.PI / 2).translate(0, 0, -16.6), plumeMat(0)); fire.renderOrder = 3; o.add(fire);
  o.scale.setScalar(.05); GL.sc.add(o); const cam_ = new THREE.PerspectiveCamera(38, 1, .02, 400);
  // hard sunlight, little fill: in space the shadow side of a ship is nearly black
  const sky_ = GL.sc.children.find((c: any) => c.isHemisphereLight); const fill = [sky_.intensity, GL.sun.intensity]; sky_.intensity = .3; GL.close.value = 1; GL.sun.intensity = 2.5;
  orb = { first, fire1, gas, towns, sky: sky_, fill, o, shell, sat, fire, cam: cam_, hid: [GL.tags, GL.ring, GL.lane, GL.fleet, GL.sats, GL.alarm, ...Object.values(GL.isle).map((g: any) => g.children[1]), ...Object.keys(GL.isle).filter(m => !known(+m)).map(m => GL.isle[m]), ...Object.values(GL.fog)].map((x: any) => { const v = x.visible; x.visible = false; return [x, v] }) };
}
function orbitStep(dt: number) {
  if (!orb) orbitStart(); const T0 = orbitTime(), T = T0 - STAGE_TIME, q = orb, ease = (a: number, b: number) => { const k = Math.max(0, Math.min(1, (T - a) / (b - a))); return k * k * (3 - 2 * k) }, ease0 = (a: number, b: number) => { const k = Math.max(0, Math.min(1, (T0 - a) / (b - a))); return k * k * (3 - 2 * k) };
  // flying east round the globe, nose along the track, a gentle roll before release
  const a = -.86 + T0 * .02, R_ = GR + 2.1, up = new THREE.Vector3(Math.sin(a), .42, Math.cos(a)).normalize(), fwd = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), side = new THREE.Vector3().crossVectors(up, fwd).normalize(); fwd.crossVectors(side, up);
  q.o.position.copy(up).multiplyScalar(R_); q.o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, fwd)); q.o.rotateZ(.6 + T * .02);
  // the first stage burns out, falls away and tumbles; then the upper engine lights
  const burn1 = 1 - ease0(1.8, 2.3), off = Math.max(0, T0 - 2.8); q.fire1.visible = burn1 > .01; q.fire1.scale.set(burn1, burn1, burn1); if (plumeMats[1]) plumeMats[1].uniforms.power.value = burn1 * .8; q.first.visible = off < 7; q.first.position.set(0, -off * off * .12, -off * 1.5 - off * off * .75); q.first.rotation.set(off * off * .012, off * .03, off * .05);
  q.gas.forEach((p: any, i: number) => { const g = off * 1.4, a = p.userData.a; p.visible = off > 0 && g < 1.6; const r = 2 + g * (3 + i % 3); p.position.set(Math.cos(a) * r, Math.sin(a) * r, -7.5 - g * 1.2); p.scale.setScalar(1.2 + g * 3); p.material.opacity = Math.max(0, .5 - g * .32) });
  const burn = ease0(3.9, 4.5) * (1 - ease(2.6, 3.4)); q.fire.visible = burn > .01; q.fire.scale.set(burn, burn, burn); if (plumeMats[0]) plumeMats[0].uniforms.power.value = burn;
  const open_ = Math.max(0, T - 4.2); q.shell.forEach((m: any, i: number) => { const s = i ? -1 : 1; m.position.set(0, s * (open_ * .9 + open_ * open_ * .22), -open_ * .5); m.rotation.x = -s * Math.min(1.9, open_ * .32); m.visible = open_ < 9 });
  const go = Math.max(0, T - 8.2); q.sat.o.position.z = 2.4 + go * .85 + ease(8.2, 10) * 1.2; q.sat.o.rotation.z = go * .1; const wing = ease(9.6, 13); q.sat.wings.forEach((w: any) => { w.scale.set(.06 + .94 * wing, 1, .5 + .5 * Math.min(1, wing * 3)); w.visible = T > 5 }); q.sat.lamps.forEach((l: any, i: number) => { const on = T > 11 && (T * (i === 2 ? .7 : .9) + i * .33) % 1 < (i === 2 ? .1 : .35); l.visible = on });
  // the camera circles slowly, then moves in on the satellite
  const c = q.cam, wide = 1 - ease0(3.4, 6.6), focus = new THREE.Vector3(0, 0, -2 - 8.5 * wide + ease(7, 12) * (4.5 + go * .85)).applyMatrix4(q.o.matrixWorld.compose(q.o.position, q.o.quaternion, q.o.scale)), narrow = innerWidth < innerHeight ? 1.5 : 1, d = (1.75 + .85 * wide - .55 * ease(9, 14)) * narrow, w = 1.05 - T * .035;
  c.position.copy(focus).addScaledVector(side, Math.cos(w) * d).addScaledVector(fwd, Math.sin(w) * d * .75).addScaledVector(up, d * .42); c.up.copy(up); c.aspect = innerWidth / innerHeight; c.setViewOffset(innerWidth, innerHeight, 0, innerHeight * (innerWidth > innerHeight ? .09 : .02), innerWidth, innerHeight); c.lookAt(focus);
  GL.sunDir.value.copy(up).multiplyScalar(.36).addScaledVector(side, .82).addScaledVector(fwd, -.3).normalize(); GL.sun.position.copy(GL.sunDir.value).multiplyScalar(60);
  q.towns.material.uniforms.px.value = innerHeight * R.getPixelRatio() / Math.tan(c.fov * Math.PI / 360) * .5; const keep = GL.cam; GL.cam = c; globeRender(); GL.cam = keep;
}
function orbitEnd() { if (!orb) return; GL.close.value = 0; GL.sc.remove(orb.towns); orb.towns.geometry.dispose(); orb.sky.intensity = orb.fill[0]; GL.sun.intensity = orb.fill[1]; for (const [x, v] of orb.hid) x.visible = v; GL.sc.remove(orb.o); orb.o.traverse((m: any) => { if (m.geometry) m.geometry.dispose() }); orb = null }
