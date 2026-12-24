/* ---------- DISASTERS ON SCREEN: shaking ground, a waterspout, fire; the Disaster centre, mine surveys and orbital research panels ---------- */
let quakeT = 0, gale: { t: number; x: number; z: number; dx: number; dz: number } | null = null;
const ruins: { t: number; id: string }[] = [];
const galeOn = () => !!gale || !!(S.dis.now && S.dis.now.k === 'typhoon' && S.dis.now.map === W.id && S.dis.now.at - S.t < 25);
const FLAME = [1.7, .42, .04], SOOT = [.1, .1, .1];
function stepDisaster(dt: number) {
  if (quakeT > 0) { quakeT -= dt; const k = Math.min(1, quakeT / 1.5) * Math.min(1, (6 - quakeT) * 2);
    let i = 0; for (const id in W.plots) { const e: any = W.plots[id]; if (!e.o || !S.b[id]) continue; e.o.rotation.z = physOn() ? Math.sin(elapsed * 13 + i++) * .012 * k : 0; if (quakeT <= 0) e.o.rotation.z = 0 }
    if (physOn() && Math.random() < dt * 12) puff((Math.random() - .5) * W.hw * 1.8, .5, (Math.random() - .5) * W.hd * 1.8, { r: 2, grow: 3, vy: 2, life: 2, a: .35 }) }
  if (gale) { const g = gale; g.t += dt; g.x += g.dx * dt; g.z += g.dz * dt; if (g.t > 13) gale = null;
    else if (physOn()) for (let i = 0; i < (HI() ? 8 : 3); i++) { const h = Math.random() ** 1.3 * 46, r = 1.6 + h * .24, a = elapsed * 7 + Math.random() * 6.283, v = 15 + r; puff(g.x + Math.cos(a) * r, h + .5, g.z + Math.sin(a) * r, { vx: -Math.sin(a) * v + g.dx, vz: Math.cos(a) * v + g.dz, vy: 5, r: 2 + h * .09, grow: 2, life: 1.3, a: .8, c: [.25, .27, .29] }); if (i === 0 && Math.random() < .2) addBody(g.x + Math.cos(a) * 3, 2, g.z + Math.sin(a) * 3, .5, .1, .7, { x: -Math.sin(a) * 9, y: 9, z: Math.cos(a) * 9 }, { c: new THREE.Color('#8a7a63'), life: 4 }) } }
  for (const r of ruins) r.t -= dt; for (let i = ruins.length - 1; i >= 0; i--) if (ruins[i].t <= 0) { const id = ruins[i].id; ruins.splice(i, 1); if (PLOT[id].map === W.id && !S.b[id]) { collapse(id); buildPlot(id, false) } }
  const n = S.dis.now; if (n && n.fire && n.map === W.id && W.plots[n.fire]) { const e: any = W.plots[n.fire], half = e.p.size === 2 ? 9 : 4; for (let i = 0; i < 2; i++) if (Math.random() < dt * 34) { const q = Math.random() < .5, u = Math.random() < .5 ? -1 : 1, v = Math.random() * 2 - 1, x = e.p.x + (q ? u : v) * half * 1.12, z = e.p.z + (q ? v : u) * half * 1.12, y = Math.random() ** 1.4 * e.top * .95 + 1; puff(x, y, z, { vy: 5, lift: 5, r: 1.3 + Math.random() * 1.8, grow: .8, life: .75, a: .95, c: Math.random() < .35 ? [2.4, 1.15, .16] : FLAME }); if (Math.random() < .5) puff(x, e.top + 1, z, { vy: 5, lift: 4, r: 2.5, grow: 2.6, life: 3.4, a: .5, c: SOOT }) } }
}
function strike(r: any) {
  const here = r.map === W.id, name = DISASTERS[r.k].n;
  if (here) { if (r.k === 'quake') { quakeT = 6; rumble() } if (r.k === 'typhoon') { const p = r.fell[0] ? PLOT[r.fell[0]] : { x: 0, z: 0 }, a = Math.random() * 6.283; gale = { t: 0, x: p.x - Math.cos(a) * 60, z: p.z - Math.sin(a) * 60, dx: Math.cos(a) * 11, dz: Math.sin(a) * 11 }; rumble() } r.fell.forEach((id: string, i: number) => ruins.push({ id, t: r.k === 'fire' ? .1 : r.k === 'quake' ? 1.4 + i * 1.1 : 4.5 + i * 1.6 })) }
  if (here && r.fell[0] && !ui && !placing) { const p = PLOT[r.fell[0]]; goTo(p.x, p.z, Math.min(C.td, 130)) }
  toast(r.fell.length ? `${name}: ${r.fell.length} building${r.fell.length > 1 ? 's' : ''} lost${r.paid ? `, insurance paid ${fmt(r.paid)}` : ''}. See ☰ → Disaster centre` : `${name}: nothing fell. ${r.hurt.length} building${r.hurt.length === 1 ? '' : 's'} damaged`, r.fell.length ? 'bad' : ''); cranes(); save(); hud(); if (ui) { if (ui.v === 'bld' && !S.b[ui.a]) close(); else redraw() }
}
(LIVE as any).dis = () => S.dis.now ? clock(S.dis.now.at - S.t) : '';
(V as any).dis = () => {
  const d = S.dis, n = d.now, D = n && DISASTERS[n.k], on = insured(), l = d.last;
  const now = !n ? `<div class="good"><h3>All quiet</h3><p>A disaster comes every 10 to 15 minutes of play. You always get a warning first, and nothing happens while you are away.</p></div>`
    : n.fire ? `<div class="box bad"><div class="top"><h3>Fire!</h3><b>${live('dis')}</b></div><p>${KINDS[S.b[n.fire].k].n}, ${pName(PLOT[n.fire])} burns down when the time runs out.</p><div class="act">${btn('douse', 'Send the fire brigade', douseCost())}</div></div>`
    : `<div class="box bad"><div class="top"><h3>${D.n} warning</h3><b>${live('dis')}</b></div><p>${MAPS[n.map].n}. ${D.d}</p><div class="act">${n.k === 'fire' ? '<p class="note">Have cash ready for the fire brigade.</p>' : n.prep ? '<p><b>Buildings are secured ✓</b></p>' : btn('prep', 'Secure the buildings', prepCost(), '', 'Cuts the damage by 60%')}</div></div>`;
  const last = l ? `<h3 class="sec">Last time</h3><div class="row"><span style="flex:1">${DISASTERS[l.k].n}, ${MAPS[l.map].n}<br><small>${l.fell} lost, ${l.hurt} damaged</small></span><b class="num">-${fmt(l.lost - l.paid)}</b></div>` : '';
  const lost = d.lost.length ? `<h3 class="sec">Rebuild</h3>${d.lost.map((q, i) => { const free_ = vacant(PLOT[q.id]); return `<div class="good"><div class="top"><h3>${KINDS[q.k].n}</h3><b>Level ${q.l + (q.p || 0)}</b></div><p style="margin:0">${pName(PLOT[q.id])}</p>${!free_ ? '<p class="note" style="margin:0">The lot has been taken.</p>' : !freeBuilders() ? '<button class="b off" data-a="say|All builders are busy">Builders busy</button>' : btn('rebuild|' + i, 'Rebuild as it was', rebuildCost(q))}</div>` }).join('')}` : '';
  return { t: 'Disaster centre', s: on ? 'Insured' : 'Not insured', h: `${now}
    <h3 class="sec">Insurance</h3><div class="${on ? 'good' : 'box'}"><div class="top"><h3>${on ? 'You are covered' : 'No cover'}</h3><b class="num">70%</b></div><p>${on ? `${span((d.ins - CLOCK.now()) / 1000)} left.` : 'Pays back 70% of the value of every building a disaster takes, for 24 hours.'}</p>${on ? '' : CLOCK.ready ? btn('insure', 'Insure everything', insureCost()) : '<p class="note">Needs the server time.</p>'}</div>${lost}${last}
    <h3 class="sec">Stay safe</h3>${Object.values(DISASTERS).map(q => `<div class="row"><span><b>${q.n}</b><br><small>${q.tip}</small></span></div>`).join('')}<p class="note">Weather satellites and quake-proof frames at ASTRA cut the losses.</p>` };
};
/* on a mine's panel */
(LIVE as any).dep = (id: string) => { const b = S.b[id]; return !b ? '' : b.sv ? clock(b.sv - S.t) : b.dep ? `${num(b.dep.left)} of ${num(b.dep.total)} left` : '' };
function digCard(id: string) {
  const b = S.b[id]; if (!digs(id) || b.fresh) return ''; const good = GOODS[KINDS[b.k].out].n.toLowerCase();
  if (b.sv) return `<div class="box"><div class="top"><h3>Surveying</h3><b>${live('dep', id)}</b></div><p>The crew is mapping what lies below.</p></div>`;
  if (b.dep && b.dep.left > 0) return `<div class="good"><div class="top"><h3>${GRADES[b.dep.g][2]} deposit</h3><b>${Math.ceil(b.dep.left / b.dep.total * 100)}%</b></div><p style="margin:0">${live('dep', id)}</p><i class="bar"><i style="width:${b.dep.left / b.dep.total * 100}%"></i></i></div>`;
  return `<div class="box"><h3>${b.dep ? 'The deposit is empty' : 'Survey the ground first'}</h3><p>A survey takes a minute and finds a new deposit of ${good}: ${GRADES.map(g => `${g[2].toLowerCase()} ${Math.round(g[0] * 100)}%`).join(', ')}.</p>${btn('survey|' + id, 'Survey', surveyCost(id))}</div>`;
}
/* the research centre, on the ASTRA panel */
const spaceDeep = (V as any).space;
(V as any).space = () => {
  const r = spaceDeep(); if (S.hq < 4 || S.space.built < 3) return r;
  const lab = !S.space.lab ? `<div class="box"><h3>Orbital research centre</h3><p>Upgrades rockets, drills, batteries, disaster protection and deep space travel.</p>${btn('buylab', 'Build', LAB_COST)}</div>`
    : Object.keys(ORB).map(k => { const d = ORB[k], l = orbLv(k); return `<div class="good"><div class="top"><h3>${d.n}</h3><b class="num">${l} <small>/ ${d.max}</small></b></div><i class="bar"><i style="width:${l / d.max * 100}%"></i></i><p style="margin:0">${d.d}${l ? ` Now <b>${d.now(l)}</b>.` : ''}</p>${l < d.max ? btn('orb|' + k, 'Research', orbCost(k)) : '<p style="margin:0"><b>Complete ✓</b></p>'}</div>` }).join('');
  r.h += `<h3 class="sec">Research centre</h3>${lab}`; return r;
};
const menuDis = (V as any).menu;
(V as any).menu = () => { const r = menuDis(); r.h = r.h.replace('<div class="menu">', `<div class="menu"><button data-a="go|dis"><svg class="i"><use href="#flag"/></svg><span>Disaster centre${S.dis.now ? '<i class="newdot"></i>' : ''}<small>Warnings, insurance and rebuilding</small></span></button>`); return r };
Object.assign(ACT, {
  prep: () => { const c = prepCost(); spend(prepare(), c, () => { sfx.coin(); toast('Buildings secured', 'good') }) },
  insure: () => { const c = insureCost(); spend(insure(), c, () => { sfx.coin(); toast('Insured for 24 hours', 'good') }) },
  douse: () => { const c = douseCost(), id = S.dis.now && S.dis.now.fire; spend(douse(), c, () => { sfx.coin(); toast('The fire is out', 'good'); const p = PLOT[id]; if (p && p.map === W.id && physOn()) for (let i = 0; i < 24; i++) puff(p.x + (Math.random() - .5) * 10, 2 + Math.random() * 6, p.z + (Math.random() - .5) * 10, { vy: 3, lift: 2, r: 2.5, grow: 3, life: 3, a: .55, c: [.9, .92, .94] }) }) },
  rebuild: i => { const q = S.dis.lost[+i]; if (!q) return; const c = rebuildCost(q); spend(rebuild(+i), c, () => { sfx.up(); if (PLOT[q.id].map === W.id) buildPlot(q.id, true); toast('Rebuilding ' + KINDS[q.k].n.toLowerCase(), 'good') }) },
  survey: id => { const c = surveyCost(id); spend(survey(id), c, () => { sfx.coin(); toast('Survey crew sent', 'good') }) },
  buylab: () => spend(buyLab(), LAB_COST, () => { sfx.big(); buildPad(); toast('Research centre built', 'good') }),
  orb: k => { const c = orbCost(k); spend(orbStudy(k), c, () => { sfx.up(); toast(`${ORB[k].n}: ${ORB[k].now(orbLv(k))}`, 'good') }) },
});
let disWait = 0;
HOOKS.push(dt => {
  stepDisaster(dt);
  disWait += dt; if (disWait < .25) return; disWait = 0;
  for (const id of digStep()) { const b = S.b[id]; sfx.up(); toast(`${GRADES[b.dep.g][2]} deposit of ${GOODS[KINDS[b.k].out].n.toLowerCase()} found`, 'good'); if (ui && ui.v === 'bld') redraw() }
  if (launchT < 0) { const r = disStep(), n = S.dis.now;
    if (r === 'warn') { sfx.no(); toast(`${DISASTERS[n.k].n} warning: ${MAPS[n.map].n}`, 'bad'); save(); if (ui && ui.v === 'dis') redraw() }
    else if (r && r.start) { sfx.no(); toast(`Fire at ${KINDS[S.b[r.start].k].n.toLowerCase()}! Send the fire brigade`, 'bad'); if (n.map === W.id && !ui) goTo(PLOT[r.start].x, PLOT[r.start].z, Math.min(C.td, 110)); if (ui && ui.v === 'dis') redraw() }
    else if (r) strike(r) }
  const n = S.dis.now; $('disc').hidden = !n; if (n) { put('disn', (n.fire ? 'Fire! Tap to put it out' : DISASTERS[n.k].n + ' warning')); put('dist', clock(n.at - S.t)) }
});
