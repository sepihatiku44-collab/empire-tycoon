/* ---------- MATERIALS: textures are made in code; shaders add surface detail in world space ---------- */
const U = { time: { value: 0 }, noise: { value: null as any }, wave: { value: null as any } };

/* surface types, read by the shader from the `surf` vertex attribute */
const SF = { plain: 0, asphalt: 1, grass: 2, paving: 3, sand: 4, brick: 5, roof: 6, concrete: 7, ribbed: 8, wood: 9, pane: 10 };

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

const VERT_HEAD = 'attribute float surf;\nvarying float vSurf;\nvarying vec3 vWp;\nvarying vec3 vWn;\n';
const VERT_BODY = `#include <begin_vertex>
 { vec4 wp = vec4(transformed, 1.); vec3 wn = objectNormal;
   #ifdef USE_INSTANCING
     wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;
   #endif
   vWp = (modelMatrix * wp).xyz; vWn = normalize(mat3(modelMatrix) * wn); vSurf = surf; }`;
const FRAG_HEAD = 'uniform sampler2D uNoise;\nuniform float uTime;\nvarying float vSurf;\nvarying vec3 vWp;\nvarying vec3 vWn;\n';

/* matte surfaces: ground and wall textures, darkening near the ground, drifting cloud shadows.
   Kept to two texture reads per pixel so that phones can keep up. */
const SOLID_COLOR = `#include <color_fragment>
 {
  int k = int(vSurf + .5);
  vec3 n = normalize(vWn);
  bool flatTop = abs(n.y) > .5;
  vec2 uv = flatTop ? vWp.xz : vec2(abs(n.x) > abs(n.z) ? vWp.z : vWp.x, vWp.y);
  float scale = k == 5 ? .12 : k == 6 ? .21 : k == 3 ? .16 : k == 7 ? .085 : .014;
  vec4 pat = texture2D(uNoise, uv * scale);
  vec4 nz = texture2D(uNoise, uv * .047);
  float grain = nz.r - .5, soft = nz.g - .5;
  float f = 1. + grain * .1 + soft * .1;                        // painted plaster
  if (k == 1) f = 1. + grain * .36 + soft * .2 + (pat.g - .5) * .3;          // asphalt
  else if (k == 2) {                                            // grass
    f = 1. + grain * .3 + soft * .34;
    diffuseColor.rgb *= mix(vec3(1.), vec3(1.2, 1.03, .72), smoothstep(.5, .74, pat.g));
  }
  else if (k == 3) f = pat.a * 1.28 + grain * .14 + soft * .1;  // paving slabs
  else if (k == 4) f = 1. + grain * .24 + (pat.g - .5) * .3;    // sand
  else if (k == 5) f = pat.b * 1.24 + grain * .12;              // brickwork
  else if (k == 6) f = pat.b * 1.2 + soft * .18;                // roof tiles
  else if (k == 7) f = (.5 + pat.a * .64) + grain * .2 + soft * .2;          // concrete
  else if (k == 8 || k == 9) {                                  // ribbed steel / planks
    float t = (flatTop ? uv.y : uv.x) * (k == 8 ? 8.5 : 4.2);
    float fade = clamp(1.6 - fwidth(t), 0., 1.);
    f = 1. + fade * .2 * (k == 8 ? sin(t) : step(.86, fract(t / 6.2832)) * -2.2) + grain * .1;
  }
  if (abs(n.y) < .6) f *= mix(.66, 1., smoothstep(.2, 2.6, vWp.y));
  float cloud = sin(vWp.x * .031 + uTime * .06) * sin(vWp.z * .043 - uTime * .024) + .55 * sin((vWp.x + vWp.z) * .019 + uTime * .031);
  f *= 1. - .14 * smoothstep(.35, 1.05, cloud);
  diffuseColor.rgb *= f;
 }`;

function patch(m: any, key: string, colorCode: string, emissive?: string) {
  m.onBeforeCompile = (s: any) => {
    s.uniforms.uNoise = U.noise;
    s.uniforms.uTime = U.time;
    s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <begin_vertex>', VERT_BODY);
    s.fragmentShader = FRAG_HEAD + s.fragmentShader.replace('#include <color_fragment>', colorCode);
    if (emissive) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= ' + emissive + ';');
  };
  m.customProgramCacheKey = () => key;
  return m;
}

/* matte things use the cheap Lambert shading; only glass and paint pay for reflections */
const std = (o: any) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const flat = (o: any) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
const MAT: Record<MatKey, any> = {
  solid: patch(flat({}), 'solid', SOLID_COLOR),
  metal: std({ roughness: 0.3, metalness: 0.38 }),
  glass: patch(std({ roughness: 0.07, metalness: 0.72, emissive: '#ffa93a', emissiveIntensity: 0 }), 'glass',
    `#include <color_fragment>
     diffuseColor.rgb *= .72 + .62 * texture2D(uNoise, vec2(vWp.x + vWp.z, vWp.y * 2.) * .013).g;
     float lit = 1.;
     if (vSurf < 9.5) {
       vec3 n = normalize(vWn);
       float a = (abs(n.x) > abs(n.z) ? vWp.z : vWp.x) / 1.3;
       float fw = fwidth(a), d = abs(fract(a + .5) - .5);
       float line = (1. - smoothstep(.04, .04 + fw * 1.5, d)) * clamp(1.4 - fw * 3., 0., 1.) * step(abs(n.y), .7);
       diffuseColor.rgb *= 1. - .5 * line;
       vec2 cell = vec2(floor(a), floor((vWp.y - .45) / 2.));
       lit = mix(.1, .85, step(.45, fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.55))) * (1. - line);
     }`,
    'smoothstep(.1, .55, vColor.b) * lit'),
  light: patch(flat({ emissive: '#ffffff', emissiveIntensity: 0 }), 'light', '#include <color_fragment>', 'vColor.rgb'),
};
/* how strongly each material reflects the sky by day */
const ENV_LEVEL: Partial<Record<MatKey, number>> = { metal: 0.6, glass: 1.05 };
function envLevels(day: number) { for (const k in ENV_LEVEL) MAT[k as MatKey].envMapIntensity = ENV_LEVEL[k as MatKey] * day; }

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
