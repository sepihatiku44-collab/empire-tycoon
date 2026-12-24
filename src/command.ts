/* ---------- ROCKET HQ: taller tower, command centre for every island, and the Mars colony ---------- */
(LIVE as any).tower = () => S.tower.end && CLOCK.ready ? dur((S.tower.end - CLOCK.now()) / 1000) : '';
(LIVE as any).mars = () => S.mars.end && CLOCK.ready ? dur((S.mars.end - CLOCK.now()) / 1000) : '';
const redrawHQ = () => { const p = PLOTS[1].find(p => p.zone === 'H'); if (S.map === 1 && p) buildPlot(p.id, true) };
const hqBase = (V as any).hq;
(V as any).hq = () => {
  const r = hqBase(); if (S.hq < 4) return r;
  const t = S.tower, full = t.lv >= TOWER_MAX;
  const card = `<div class="${full ? 'good' : 'box'}"><div class="top"><h3>Tower level ${5 + t.lv} of 10</h3><b class="num">+${t.lv * 5}%</b></div><p>Each level makes the tower taller and adds 5% to all business income, for good.</p><div class="pips" aria-label="${t.lv} of 5 levels added">${[0, 1, 2, 3, 4].map(i => `<i class="${i < t.lv ? 'f' : ''}"></i>`).join('')}</div><div class="act">${full ? '<p><b>Tower complete ✓</b></p>' : t.end ? `<button class="b off" data-a="say|The builders are at work">Building <span>${live('tower')}</span></button>` : CLOCK.ready ? btn('tower', `Add level ${6 + t.lv}`, towerCost(), '', `takes ${dur(towerTime() / 1000)}`) : '<p class="note">Needs the server time.</p>'}</div></div>
    <div class="act" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 12px">${btn('open|command', 'Command centre', null, 'alt')}${btn('open|mars', 'Mars colony', null, 'alt')}</div>`;
  r.h = r.h.replace('<h3 class="sec">HQ ladder</h3>', () => card + '<h3 class="sec">HQ ladder</h3>'); return r;
};

/* everything that needs a hand, on all islands */
(V as any).command = () => {
  if (S.hq < 4) return { t: 'Command centre', s: 'Locked', h: '<p>Build the Rocket HQ to run every island from one room.</p>', f: '<button class="b" data-a="open|hq">Go to HQ</button>' };
  const fix = repairTotal(), worn = standing().filter(i => S.b[i].wear).length, mines = idleMines(), lost = canRebuild(), d = S.dis.now, raid = S.sea.raid;
  const job = (n: number, title: string, text: string, button: string) => `<div class="${n ? 'box' : 'good'}"><div class="top"><h3>${title}</h3><b class="num">${n || '✓'}</b></div><p style="margin:0">${n ? text : 'Nothing to do.'}</p>${n ? button : ''}</div>`;
  const alert = d ? btn('open|dis', d.fire ? 'Fire! Put it out' : DISASTERS[d.k].n + ' warning', null, 'red') : raid ? btn('open|map', 'Pirates have stopped a ship', null, 'red') : '';
  const rows = S.maps.slice().sort((a, b) => islandIncome(b) - islandIncome(a)).map(m => { const ids = standing().filter(i => PLOT[i].map === m), bad = ids.filter(i => S.b[i].wear > 25).length, idle = mines.filter(i => PLOT[i].map === m).length; return `<div class="row"><span style="flex:1"><b>${MAPS[m].n}</b><br><small>${ids.length} building${ids.length === 1 ? '' : 's'}${bad ? ` · ${bad} badly worn` : ''}${idle ? ` · ${idle} idle mine${idle > 1 ? 's' : ''}` : ''}</small></span><b class="num">${fmt(islandIncome(m))}/s</b>${m === S.map ? '' : `<button class="b alt" data-a="sail|${m}">Go</button>`}</div>` }).join('');
  return { t: 'Command centre', s: `${S.maps.length} islands · ${standing().length} buildings`, h: `${alert ? `<p>${alert}</p>` : ''}
    ${job(worn, 'Repairs', `Worn buildings earn less and fall first in an earthquake.`, btn('fixall', 'Repair everything', fix))}
    ${job(mines.length, 'Surveys', 'These mines have no deposit to dig.', btn('surveyall', 'Survey them all', surveyAllCost()))}
    ${job(lost.length, 'Rebuilding', `Lost to disasters. ${freeBuilders()} builder${freeBuilders() === 1 ? '' : 's'} free.`, btn('rebuildall', 'Rebuild them all', lost.reduce((a, q) => a + rebuildCost(q), 0)))}
    <h3 class="sec">Islands</h3>${rows}` };
};

/* a picture of the colony as it stands, drawn once for each stage */
function marsPicture(st: number) {
  const key = 'mars' + st; if (THUMB[key]) return THUMB[key];
  const sc = new THREE.Scene, g = new Geo, s = new Soft, white = '#e6e4de'; sc.background = new THREE.Color('#d9a679'); sc.fog = new THREE.Fog('#d9a679', 60, 190); sc.environment = scene.environment;
  const land = new THREE.PlaneGeometry(320, 320, 90, 90).rotateX(-Math.PI / 2), P1 = land.attributes.position, col: number[] = [], c = new THREE.Color; for (let i = 0; i < P1.count; i++) { const x = P1.getX(i), z = P1.getZ(i), far = Math.max(0, Math.hypot(x, z) - 34) / 60, h = (n2(x * .035 + 9, z * .035) - .4) * 26 * Math.min(1.6, far) + n2(x * .3, z * .3) * .35 * Math.min(1, far * 4 + .15); P1.setY(i, h - .2); c.set('#a8583a').lerp(new THREE.Color('#6f3a2a'), n2(x * .08, z * .08 + 5)).multiplyScalar(.85 + n2(x * .7, z * .7) * .3); col.push(c.r, c.g, c.b) }
  land.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); land.computeVertexNormals(); sc.add(new THREE.Mesh(land, new THREE.MeshLambertMaterial({ vertexColors: true })));
  const dome = (x: number, z: number, r: number, green = false) => { g.cyl(x, 0, z, r + .3, r + .2, .7, white, { n: 28 }).cyl(x, .7, z, r * .96, r * .96, .06, green ? '#5f8a45' : '#8d8478', { n: 28 }); if (green) for (let i = 0; i < 7; i++) P.bush(g, x + Math.cos(i * 2.4) * r * .55, z + Math.sin(i * 2.4) * r * .55, .8); else g.box(x, .7, z, r * .7, r * .34, r * .5, white).win(x, .7, z, r * .7, r * .3, r * .5, 3, 1, 2); for (let i = 0; i < 8; i++) { const a = i * .7854, p = (t: number) => [x + Math.cos(a) * Math.cos(t) * r, .7 + Math.sin(t) * r * .72, z + Math.sin(a) * Math.cos(t) * r]; for (let k = 0; k < 5; k++) strut(g, p(k * .314), p((k + 1) * .314), .13, white) } };
  if (st > 0) { g.cyl(-14, 0, 6, 6, 6, .25, '#7d7a75', { n: 28 }).cyl(-14, .26, 6, 4.4, 4.4, .03, '#d8b23c', { n: 28 }).cyl(-14, .3, 6, 4, 4, .03, '#7d7a75', { n: 28 }); s.lathe(-14, 2, 6, [[1.6, 0], [2, .3], [2, 7], [1.7, 9.4], [.9, 11.4], [0, 12.3]], (_, __, p) => p[1] < 3 ? '#33383b' : p[1] > 8.6 && p[1] < 9.3 ? HQ_TINT() : white, 32); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .6; strut(g, [-14 + Math.cos(a) * 1.9, 3.4, 6 + Math.sin(a) * 1.9], [-14 + Math.cos(a) * 3.4, .3, 6 + Math.sin(a) * 3.4], .26, '#59636a') } P.cont(g, -5, 0, 10, '#c9c4b6', .4); g.cyl(-7, 0, 1, .1, .06, 6, white, { n: 6 }).box(-7, 6, 1, .3, .3, .3, '#ff5a4a', { m: 'light' }) }
  if (st > 1) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = 15 + i * 3.6, z = 4 + j * 4.4; g.quad([x - 1.5, .6, z + 1.2], [x + 1.5, .6, z + 1.2], [x + 1.5, 2.1, z - .9], [x - 1.5, 2.1, z - .9], '#1f3355', 'metal').box(x, 0, z, .14, 1.3, .14, '#8c9497') }
  if (st > 2) { dome(0, -6, 5.5); dome(9.5, -11, 4); g.box(5.4, .1, -8.6, 5, 1.3, 1.3, white) }
  if (st > 3) { dome(-11, -13, 4.6, true); dome(-2, -18, 4, true); g.box(-6, .1, -9.6, 5, 1.3, 1.3, white) }
  if (st > 4) { block(g, [22, 0, -13, 14, 9], 2, 2.8, '#d2cec4', SF.clad, () => ({ bay: 2, sill: .9, head: .7, pier: .8 })); for (const x of [18, 22, 26]) g.cyl(x, 5.6, -13, .8, .7, 3.4, '#a9aeac', { n: 14 }); digger(g, 14, 0, -3, .5) }
  if (st > 5) { for (const [x, z, h] of [[-22, -24, 20], [-13, -30, 28], [-3, -33, 38], [8, -31, 30], [17, -28, 22]]) { curtainDrum(g, x, 0, z, 3.4, 2.6, h, '#55707c', 20, 2); g.cyl(x, h, z, 2.8, .4, 3, white, { n: 20 }) } dome(1, 9, 5, true) }
  sc.add(g.mesh(true, true), s.mesh()); sc.add(new THREE.HemisphereLight('#ffe3c4', '#8a4a32', 1.5)); const sun_ = new THREE.DirectionalLight('#fff0dc', 2.9); sun_.position.set(-40, 48, 40); sun_.castShadow = true; sun_.shadow.mapSize.set(1024, 1024); Object.assign(sun_.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, far: 160 }); sun_.shadow.normalBias = .3; sc.add(sun_);
  const cam_ = new THREE.PerspectiveCamera(34, 16 / 9, 1, 400), px = R.getPixelRatio(); cam_.position.set(-20, 17, 46); cam_.lookAt(1, 4, -6); const W0 = 704, H0 = 396; envLevels(.9); const night0 = MAT.glass.emissiveIntensity; MAT.glass.emissiveIntensity = 0; R.setPixelRatio(1); R.setSize(W0, H0, false); R.shadowMap.needsUpdate = true; R.render(sc, cam_);
  const cv = document.createElement('canvas'); cv.width = W0; cv.height = H0; cv.getContext('2d').drawImage(R.domElement, 0, 0); THUMB[key] = cv.toDataURL('image/jpeg', .85); free(sc); sun_.dispose(); MAT.glass.emissiveIntensity = night0; R.setPixelRatio(px); resize(); R.shadowMap.needsUpdate = true; return THUMB[key];
}
(V as any).mars = () => {
  const s = S.mars, m = MARS[s.st], hero = `<img class="hero" alt="The colony on Mars" src="${marsPicture(s.st)}">`;
  const steps = `<h3 class="sec">Stages</h3>${MARS.map((q, i) => `<div class="row"><span class="n">${i < s.st ? '✓' : i + 1}</span><span><b>${q.n}</b><br><small>${q.d}</small></span><b class="num">${i < s.st ? '+4%' : fmt(q.cost)}</b></div>`).join('')}`;
  if (!marsOpen()) return { t: 'Mars colony', s: 'Locked', h: `${hero}<p style="margin:12px 0">The last great project. It needs a space station with three modules first.</p>${steps}`, f: btn('open|space', 'Go to ASTRA', null, 'alt') };
  if (!m) return { t: 'Mars colony', s: 'Complete', h: `${hero}<div class="good" style="margin-top:12px"><h3>Mars City stands</h3><p>All business income is 24% higher, for good.</p></div>${steps}` };
  const ready = !marsShort().length;
  const goods = Object.keys(m.need).map(g => { const got = s.got[g] || 0; return `<div class="good"><div class="top"><h3>${GOODS[g].n}</h3><b class="num">${num(got)} <small>/ ${num(m.need[g])}</small></b></div><i class="bar"><i style="width:${got / m.need[g] * 100}%"></i></i><p style="margin:0">${got >= m.need[g] ? 'Loaded ✓' : `${num(have(g))} in storage`}</p></div>` }).join('');
  return { t: 'Mars colony', s: `Stage ${s.st + 1} of ${MARS.length}: ${m.n}`, h: `${hero}<p style="margin:12px 0">${m.d} Each stage adds 4% to all business income, for good.</p>${s.end ? `<div class="box good"><div class="top"><h3>On its way to Mars</h3><b>${live('mars')}</b></div><p>The crew travels on while you are away.</p></div>` : goods}${steps}`,
    f: s.end ? '<button class="b off" data-a="say|The ship is on its way">On its way</button>' : ready ? (CLOCK.ready ? btn('marsgo', 'Launch to Mars', m.cost, '', `takes ${dur(m.h * 3600 * tripShare())}`) : '<button class="b off" data-a="say|Connect to the internet to launch">Needs the server time</button>') : btn('marsload', 'Load from storage') + btn('open|trade', 'Trade', null, 'alt') };
};
const menuCommand = (V as any).menu;
(V as any).menu = () => { const r = menuCommand(); if (S.hq >= 4) r.h = r.h.replace('<div class="menu">', `<div class="menu"><button data-a="go|command"><svg class="i"><use href="#hq"/></svg><span>Command centre<small>Repair, survey and rebuild everywhere</small></span></button><button data-a="go|mars"><svg class="i"><use href="#flag"/></svg><span>Mars colony<small>${S.mars.st} of ${MARS.length} stages</small></span></button>`); return r };
Object.assign(ACT, {
  tower: () => { const c = towerCost(); spend(towerUp(), c, () => { sfx.big(); toast('Work on the tower has begun', 'good') }) },
  fixall: () => { const n = repairAll(); if (!n) { sfx.no(); return toast('Not enough cash to repair anything', 'bad') } sfx.coin(); toast(`${n} building${n > 1 ? 's' : ''} repaired`, 'good'); save(); hud(); render() },
  surveyall: () => { const n = surveyAll(); if (!n) { sfx.no(); return toast('Not enough cash for a survey', 'bad') } sfx.coin(); toast(`${n} survey crew${n > 1 ? 's' : ''} sent`, 'good'); save(); hud(); render() },
  rebuildall: () => { const l = rebuildAll(); if (!l.length) { sfx.no(); return toast(freeBuilders() ? 'Not enough cash to rebuild' : 'All builders are busy', 'bad') } sfx.up(); for (const id of l) if (PLOT[id].map === W.id) buildPlot(id, true); toast(`Rebuilding ${l.length}`, 'good'); save(); hud(); render() },
  marsload: () => { const n = marsLoad(); if (!n) { sfx.no(); return toast(`Storage has no ${marsShort().map(g => GOODS[g].n.toLowerCase()).join(' or ')}`, 'bad') } sfx.coin(); toast(`${num(n)} units loaded`, 'good'); save(); render() },
  marsgo: () => { const c = MARS[S.mars.st]?.cost; spend(marsGo(), c, () => { sfx.big(); toast('The crew is on its way to Mars', 'good') }) },
});
let cmdWait = 0;
HOOKS.push(dt => {
  cmdWait += dt; if (cmdWait < .5) return; cmdWait = 0;
  if (towerStep()) { sfx.big(); toast(`Rocket HQ reached level ${5 + S.tower.lv}`, 'good'); redrawHQ(); save(); if (ui && ui.v === 'hq') redraw() }
  const m = marsStep(); if (m) { sfx.big(); toast(`Mars: ${MARS[m - 1].n} complete. +4% income`, 'good'); save(); if (ui && ui.v === 'mars') redraw() }
});
