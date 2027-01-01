/* ---------- MATERIALS: textures are made in code; shaders add surface detail in world space ---------- */
const U = { time: { value: 0 }, noise: { value: null as any }, wave: { value: null as any }, day: { value: 1 }, rooms: { value: 1 }, wind: { value: new THREE.Vector3(.3, .1, .3) } };

/* surface types, read by the shader from the `surf` vertex attribute */
const SF = { plain: 0, asphalt: 1, grass: 2, paving: 3, sand: 4, brick: 5, roof: 6, concrete: 7, ribbed: 8, wood: 9, pane: 10, grid: 11, clad: 12, leaf: 13, cloth: 14 };

/** Value noise that tiles: `cells` random values per side, smoothly blended. */
function tileNoise(n: number, cells: number, seed: number) {
  let s = seed * 9301 + 49297;
  const g = Float32Array.from({ length: cells * cells }, () => ((s = (s * 9301 + 49297) % 233280) / 233280));
  const out = new Float32Array(n * n), k = cells / n, at = (x: number, y: number) => g[(y % cells) * cells + (x % cells)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fx = x * k, fy = y * k, ix = fx | 0, iy = fy | 0, u = fx - ix, v = fy - iy, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    out[y * n + x] = (at(ix, iy) * (1 - a) + at(ix + 1, iy) * a) * (1 - b) + (at(ix, iy + 1) * (1 - a) + at(ix + 1, iy + 1) * a) * b;
  }
  return out;
}

function dataTexture(n: number, data: any) {
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 1;
  t.needsUpdate = true;
  return t;
}

function makeTextures() {
  const n = 256, fine = tileNoise(n, 128, 1), mid = tileNoise(n, 64, 2), a = tileNoise(n, 8, 3), b = tileNoise(n, 16, 4), c = tileNoise(n, 32, 5);
  const d = new Uint8Array(n * n * 4), h = new Float32Array(n * n);
  const rand = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, row = y >> 4, bx = (x + (row % 2) * 16) % n;
    const brick = y % 16 < 2 || bx % 32 < 2 ? 0.66 : 0.84 + 0.3 * rand(row * 16 + (bx >> 5));
    const slab = y % 64 < 2 || x % 64 < 2 ? 0.74 : 0.93 + 0.14 * rand((y >> 6) * 4 + (x >> 6) + 99);
    d[i * 4] = (fine[i] * 0.65 + mid[i] * 0.35) * 255;
    d[i * 4 + 1] = (a[i] * 0.55 + b[i] * 0.3 + c[i] * 0.15) * 255;
    d[i * 4 + 2] = Math.min(255, brick * 200);
    d[i * 4 + 3] = Math.min(255, slab * 200);
    h[i] = a[i] * 0.2 + b[i] * 0.3 + c[i] * 0.3 + mid[i] * 0.2;
  }
  const w = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, dx = h[y * n + ((x + 1) % n)] - h[i], dy = h[((y + 1) % n) * n + x] - h[i];
    w[i * 4] = Math.max(0, Math.min(255, 128 + dx * 1100));
    w[i * 4 + 1] = Math.max(0, Math.min(255, 128 + dy * 1100));
    w[i * 4 + 2] = 255;
    w[i * 4 + 3] = h[i] * 255;
  }
  U.noise.value = dataTexture(n, d);
  U.wave.value = dataTexture(n, w);
}
makeTextures();
function textureDetail(hi: boolean) { for (const t of [U.noise.value, U.wave.value]) { t.anisotropy = hi ? 4 : 1; t.needsUpdate = true; } }

const VERT_HEAD = 'attribute float surf;\nuniform float uTime;\nuniform vec3 uWind;\nvarying float vSurf;\nvarying vec3 vWp;\nvarying vec3 vWn;\n';
const VERT_BODY = `#include <begin_vertex>
 { vec4 wp = vec4(transformed, 1.); vec3 wn = objectNormal;
   #ifdef USE_INSTANCING
     wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;
   #endif
   vWp = (modelMatrix * wp).xyz; vWn = normalize(mat3(modelMatrix) * wn); vSurf = surf; }`;
/* leaves bend with the wind, more the higher they are; flags ripple from the pole outwards */
const VERT_WIND = `if (surf > 12.5) {
   vec3 push = vec3(0.);
   if (surf < 13.5) {
     float bend = pow(clamp(vWp.y - .5, 0., 9.), 1.4) * .02, ph = vWp.x * .21 + vWp.z * .17;
     push = vec3(uWind.x, 0., uWind.y) * bend * (1. + .7 * sin(uTime * 1.9 + ph));
     push.xz += bend * .35 * uWind.z * vec2(sin(uTime * 5.3 + vWp.y * 2.1 + ph * 6.), cos(uTime * 4.7 + vWp.x * 2.3));
   } else {
     float s = (surf - 14.) / .45, wind = min(uWind.z, 1.3);
     push = vec3(-.1 * s, -.42 * s * s * (1. - min(wind, 1.)), sin(vWp.x * 2.8 - uTime * (4. + wind * 5.)) * s * (.16 + .26 * wind));
   }
   mvPosition.xyz += (viewMatrix * vec4(push, 0.)).xyz;
   gl_Position = projectionMatrix * mvPosition;
 }`;
const FRAG_HEAD = 'uniform sampler2D uNoise;\nuniform float uTime, uDay, uRooms;\nvarying float vSurf;\nvarying vec3 vWp;\nvarying vec3 vWn;\n';

/* matte surfaces: ground and wall textures, darkening near the ground, drifting cloud shadows.
   Kept to two texture reads per pixel so that phones can keep up. */
const SOLID_COLOR = `#include <color_fragment>
 {
  int k = int(vSurf + .5);
  vec3 n = normalize(vWn);
  bool flatTop = abs(n.y) > .5;
  vec2 uv = flatTop ? vWp.xz : vec2(abs(n.x) > abs(n.z) ? vWp.z : vWp.x, vWp.y);
  float scale = k == 5 ? .34 : k == 6 ? .3 : k == 3 ? .16 : k == 7 ? .085 : k == 12 ? .19 : .014;
  bool wall = !flatTop && (k == 0 || k == 8);
  vec4 pat = texture2D(uNoise, wall ? vec2(uv.x * .8, uv.y * .03) : uv * scale);
  /* real paint and stone are never as pure as a colour picker */
  diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))), diffuseColor.rgb, k == 5 ? .68 : .84);
  vec4 nz = texture2D(uNoise, uv * .047);
  if (k != 2) { // foliage and paint: pull hard greens towards olive
    float green = max(0., diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
    diffuseColor.rgb += vec3(.16, -.34, .02) * green;
  }
  float grain = nz.r - .5, soft = nz.g - .5;
  float f = 1. + grain * .1 + soft * .1;                        // painted plaster
  if (k == 1) f = 1. + grain * .36 + soft * .2 + (pat.g - .5) * .3;          // asphalt
  else if (k == 2) {                                            // grass
    f = 1. + grain * .3 + soft * .34;
    diffuseColor.rgb *= mix(vec3(1.), vec3(1.2, 1.03, .72), smoothstep(.5, .74, pat.g));
  }
  else if (k == 3) f = pat.a * 1.28 + grain * .14 + soft * .1;  // paving slabs
  else if (k == 4) f = 1. + grain * .24 + (pat.g - .5) * .3;    // sand
  else if (k == 5) {                                            // brickwork: each brick its own shade, pale mortar
    f = .34 + pat.b * .84 + grain * .14 + soft * .22;
    float mortar = 1. - smoothstep(.54, .63, pat.b);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .39, .35), mortar * .75); f = mix(f, 1., mortar);
  }
  else if (k == 12) f = .42 + pat.a * .74 + grain * .08 + soft * .16;        // stone or metal panels with joints
  else if (k == 6) f = pat.b * 1.2 + soft * .18;                // roof tiles
  else if (k == 7) f = (.5 + pat.a * .64) + grain * .2 + soft * .2;          // concrete
  else if (k == 8 || k == 9) {                                  // ribbed steel / planks
    float t = (flatTop ? uv.y : uv.x) * (k == 8 ? 8.5 : 4.2);
    float fade = clamp(1.6 - fwidth(t), 0., 1.);
    f = 1. + fade * .2 * (k == 8 ? sin(t) : step(.86, fract(t / 6.2832)) * -2.2) + grain * .1;
  }
  if (k == 14) f = 1. + .24 * cos(vWp.x * 2.8 - uTime * 6.5);     // folds in a flag
  if (wall) f *= 1. - .2 * smoothstep(.5, .82, pat.r) * smoothstep(.2, .7, nz.g);        // rain streaks
  if (abs(n.y) < .6) f *= mix(.66, 1., smoothstep(.2, 2.6, vWp.y));
  float cloud = sin(vWp.x * .031 + uTime * .06) * sin(vWp.z * .043 - uTime * .024) + .55 * sin((vWp.x + vWp.z) * .019 + uTime * .031);
  f *= 1. - .14 * smoothstep(.35, 1.05, cloud);
  diffuseColor.rgb *= f;
 }`;

function patch(m: any, key: string, colorCode: string, o: { emissive?: string; vert?: string; vertBody?: string; frag?: [string, string][] } = {}) {
  m.onBeforeCompile = (s: any) => {
    s.uniforms.uNoise = U.noise;
    s.uniforms.uTime = U.time;
    s.uniforms.uDay = U.day;
    s.uniforms.uRooms = U.rooms;
    s.uniforms.uWind = U.wind;
    s.vertexShader = VERT_HEAD + (o.vert || '') + s.vertexShader.replace('#include <begin_vertex>', VERT_BODY + (o.vertBody || '')).replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT_WIND);
    s.fragmentShader = FRAG_HEAD + (o.vert || '').replace(/attribute.*\n/, '') + s.fragmentShader.replace('#include <color_fragment>', colorCode);
    if (o.emissive) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= ' + o.emissive + ';');
    for (const [chunk, code] of o.frag || []) s.fragmentShader = s.fragmentShader.replace(chunk, chunk + '\n' + code);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

/* glass. Windows (surf 10) and curtain walls (surf 11) look into a room behind the pane: the shader follows the
   line of sight to a back wall, side walls, ceiling or floor, so the view shifts as the camera moves. */
const GLASS_COLOR = `#include <color_fragment>
 float gFrame = 0.; vec3 gGlow = vec3(0.); vec2 gTilt = vec2(0.); float gMirror = 0.; vec3 gSky = vec3(0.); vec3 gT = vec3(1., 0., 0.);
 {
  vec3 n = normalize(vWn);
  #define H1(v) fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453)
  if (vSurf > 9.5) {
    gT = normalize(vec3(n.z, 0., -n.x));
    vec3 V = normalize(vWp - cameraPosition);
    vec3 rd = vec3(dot(V, gT), V.y, max(-dot(V, n), .03));
    float fw = max(fwidth(vPane.x), fwidth(vPane.y)), plane = floor(dot(vWp, n) * 1.73 + .37);
    bool grid = vSurf > 10.5;
    vec2 p = vPane.xy, h = vPane.zw, id;
    if (grid) { vec2 c = p / h; id = floor(c); p = (c - id - .5) * h; h *= .5; id += plane * 7.; }
    else { vec3 c = vWp - gT * p.x; id = vec2(floor(dot(c, gT) * 1.73 + .37) + plane * 7., floor((c.y - p.y) * 1.73 + .37)); }
    float s1 = H1(id), s2 = H1(id + 17.3), s3 = H1(id + 41.7);
    float shop = !grid && vWp.y < 3.6 && h.y > .72 ? 1. : 0.;

    // the frame and its bars
    vec2 e = h - abs(p);
    float b = grid ? .04 : .07, d = min(e.x, e.y);
    if (!grid) {
      float bars = floor(h.x * 2. / 1.15 + .5);
      if (bars > 1.5) d = min(d, abs(fract((p.x + h.x) / (2. * h.x) * bars + .5) - .5) * 2. * h.x / bars + .035);
      if (h.y > .5) d = min(d, abs(p.y - h.y * (shop > .5 ? .55 : .12)) + .035);
    }
    gFrame = (1. - smoothstep(b, b + fw, d)) * clamp(1.6 - fw * 3.5, .3, 1.);
    float spandrel = grid ? 1. - smoothstep(-h.y * .42, -h.y * .42 + fw, p.y) : 0.;

    // the room
    rd.xy = mix(rd.xy, vec2(.002), step(abs(rd.xy), vec2(.002)));   // never quite level, or the maths divides by nothing
    vec3 lo = vec3(-h.x - .5 - s2, -h.y - .35, 0.), hi = vec3(h.x + .5 + s3, h.y + .18, 2.2 + s1 * 1.6);
    vec3 t3 = ((step(0., rd) * (hi - lo) + lo) - vec3(p, 0.)) / rd;
    float t = min(t3.x, min(t3.y, t3.z));
    vec3 q = vec3(p, 0.) + rd * t;
    vec3 tone = mix(vec3(.62, .57, .48), vec3(.5, .56, .6), s2), c;
    if (uRooms < .5) c = tone * .7;          // battery saver: a plain dim room
    else if (t3.z <= t) {
      c = tone * .8;
      float unit = floor(q.x * 1.7);
      if (shop > .5) c = mix(c, tone * (.3 + .9 * H1(vec2(floor(q.x * 3.1), floor(q.y * 3.4)))), .7 * step(.18, fract(q.y * 3.4)));
      else if (q.y < -h.y * (.1 + .5 * H1(vec2(unit, s1)))) c *= .42;
    } else if (t3.y <= t) c = rd.y > 0. ? tone * 1.05 + step(.72, fract(q.z * .8 + .3)) * .5 : vec3(.26, .2, .15);
    else c = tone * .62;
    c *= exp(-q.z * .24);
    c = mix(c, tone * .5, smoothstep(.12, .45, fw));
    float day = .36;
    // blinds in some windows, curtains in others
    if (shop < .5 && s1 > (grid ? .8 : .62)) { if (p.y > mix(-h.y, h.y, s3 * .85)) { c = vec3(.74, .71, .64) * (.92 + .08 * sin(p.y * 46.) * clamp(1. - fw * 9., 0., 1.)); day = grid ? .3 : .56; } }
    else if (shop < .5 && s1 < .2 && abs(p.x) > h.x * (.55 + .3 * s3)) { c = mix(vec3(.66, .6, .52), vec3(.45, .5, .55), s2) * (.85 + .15 * sin(p.x * 60.)); day = .55; }
    // the lintel shades the top of the glass
    float shade = grid ? 1. : mix(.5, 1., smoothstep(0., .42, h.y - p.y)) * mix(.75, 1., smoothstep(0., .2, e.x));

    vec3 tint = diffuseColor.rgb;
    vec3 room = c * day * shade * (grid ? mix(vec3(1.), tint * 2.2, .7) : vec3(.93, 1., 1.));
    diffuseColor.rgb = grid ? mix(mix(room, tint * .5, spandrel), vec3(.1, .115, .125), gFrame) : mix(room, tint, gFrame);
    /* what the glass mirrors: open sky with drifting cloud and a hazy roofline. The game looks down on its towers,
       so the reflection is turned upwards; a true one would show only street. */
    gTilt = (vec2(s1, s2) - .5) * (grid ? .07 : .03);
    vec3 r = reflect(V, normalize(n + gT * gTilt.x + vec3(0., gTilt.y, 0.)));
    r.y = abs(r.y);
    float cloud = smoothstep(.45, .72, texture2D(uNoise, r.xz * .3 + vec2(r.y * .4 + uTime * .0012, 0.)).g);
    gSky = mix(vec3(.72, .8, .88), vec3(.2, .38, .66), pow(r.y, .55));
    gSky = mix(gSky, vec3(.95, .97, 1.), cloud * .6);
    float facing = 1. - max(-dot(V, n), 0.);
    gMirror = (1. - gFrame) * (grid ? mix(.42, .26, spandrel) + .4 * pow(facing, 4.) : (.12 + .5 * pow(facing, 4.)) * shade);
    if (grid) gSky *= mix(vec3(1.), tint * 3.2, .45);
    // Stable per-room occupancy and warm/cool variation, no per-window light objects.
    // The existing uDay uniform drives the day/night transition; keep all changes visual-only.
    float occupancy = shop > .5 ? .96 : (grid ? .52 : .68);
    float on = step(1. - occupancy, s2) * (.55 + .45 * s3);
    float warmth = H1(id + vec2(91.7, 23.1));
    vec3 lampTint = mix(vec3(.66, .80, 1.), vec3(1., .75, .47), smoothstep(.25, .8, warmth));
    float night = 1. - smoothstep(.12, .75, uDay);
    float dusk = 1. - smoothstep(.48, .92, uDay);
    gGlow = c * lampTint * (1.15 * night + .38 * dusk) * on * (1. - gFrame) * (1. - spandrel);
  } else {
    // roof lights, canopies and car windows
    diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))), diffuseColor.rgb, .5) * .74;
    diffuseColor.rgb *= .72 + .62 * texture2D(uNoise, vec2(vWp.x + vWp.z, vWp.y * 2.) * .013).g;
    float a = (abs(n.x) > abs(n.z) ? vWp.z : vWp.x) / 1.3;
    float fw = fwidth(a), d = abs(fract(a + .5) - .5);
    float line = (1. - smoothstep(.04, .04 + fw * 1.5, d)) * clamp(1.4 - fw * 3., 0., 1.) * step(abs(n.y), .7);
    diffuseColor.rgb *= 1. - .5 * line;
    vec2 cell = vec2(floor(a), floor((vWp.y - .45) / 2.));
    gGlow = vec3(smoothstep(.1, .55, vColor.b) * mix(.1, .85, step(.45, H1(cell))) * (1. - line));
  }
 }`;

/* matte things use the cheap Lambert shading; only glass and paint pay for reflections */
const std = (o: any) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const flat = (o: any) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
const MAT: Partial<Record<MatKey, any>> = {
  solid: patch(flat({}), 'solid', SOLID_COLOR),
  metal: std({ roughness: 0.3, metalness: 0.38 }),
  glass: patch(std({ roughness: 0.07, metalness: 0.72, emissive: '#ffbe70', emissiveIntensity: 0 }), 'glass', GLASS_COLOR, {
    emissive: 'gGlow; totalEmissiveRadiance += gSky * gMirror * uDay', vert: 'attribute vec4 pane;\nvarying vec4 vPane;\n', vertBody: '\n vPane = pane;',
    frag: [
      ['#include <roughnessmap_fragment>', 'if (vSurf > 9.5) roughnessFactor = mix(.05, .6, gFrame);'],
      ['#include <metalnessmap_fragment>', 'if (vSurf > 9.5) metalnessFactor = 0.;'],
      /* no two panes hang quite true, which is what breaks up a reflection on a real tower */
      ['#include <normal_fragment_maps>', 'if (vSurf > 9.5) normal = normalize(normal + (viewMatrix * vec4(gT * gTilt.x + vec3(0., gTilt.y, 0.), 0.)).xyz);'],
      ['#include <lights_physical_fragment>', 'if (vSurf > 9.5) material.specularColor = vec3(.05);'],
    ],
  }),
  light: patch(flat({ emissive: '#ffffff', emissiveIntensity: 0 }), 'light', '#include <color_fragment>', { emissive: 'vColor.rgb' }),
};
/* how strongly each material reflects the sky by day */
MAT.skin = std({ roughness: 0.34, metalness: 0.08 });
const ENV_LEVEL: Partial<Record<MatKey, number>> = { metal: 0.6, glass: 1.05, skin: 0.75 };
function envLevels(day: number) { U.day.value = day; for (const k in ENV_LEVEL) MAT[k as MatKey].envMapIntensity = ENV_LEVEL[k as MatKey] * day; }

/** A procedural sky, pre-filtered so that glass and paint have something to reflect. */
function makeEnv(renderer: any) {
  const scene = new THREE.Scene;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;
     void main(){
      vec3 n = normalize(d);
      vec3 sky = mix(vec3(.86,.9,.95), vec3(.2,.4,.82), pow(max(n.y,0.), .55));
      vec3 ground = mix(vec3(.46,.44,.38), vec3(.2,.19,.16), clamp(-n.y*3., 0., 1.));
      vec3 c = n.y > 0. ? sky : ground;
      float cloud = smoothstep(.55,.95, .5 + .5*sin(n.x*7.+n.z*3.)*sin(n.z*9.-n.x*4.)) * smoothstep(.03,.2,n.y) * (1.-smoothstep(.45,.8,n.y));
      c = mix(c, vec3(1.15), cloud*.75);
      // a hazy skyline round the horizon, for towers to mirror
      float az = atan(n.z, n.x) * 9., bl = floor(az), hs = fract(sin(bl * 91.7) * 4375.5);
      float roofline = .03 + .2 * hs * hs;
      if (n.y > 0. && n.y < roofline) c = mix(vec3(.34,.38,.43), vec3(.6,.62,.64), fract(hs * 7.3)) * (.8 + .2 * step(.5, fract(n.y * 60.)));
      float sun = max(dot(n, normalize(vec3(-120.,190.,95.))), 0.);
      c += vec3(1.,.9,.72) * (pow(sun,500.)*12. + pow(sun,10.)*.3);
      gl_FragColor = vec4(c, 1.);
     }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), mat));
  const pm = new THREE.PMREMGenerator(renderer), tex = pm.fromScene(scene, 0.015).texture;
  pm.dispose();
  return tex;
}
