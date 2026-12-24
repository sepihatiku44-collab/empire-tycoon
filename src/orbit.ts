/* ---------- DEEP SPACE: station, moon trips and asteroid probes (rules in economy.ts) ---------- */
const deepLeft = (k: string) => { const d = S.deep, end = k === 'station' ? d.sb : k === 'moon' ? d.moon : k === 'boost' ? d.boost : d.ast ? d.ast.end : 0; return end && CLOCK.ready ? Math.max(0, end - CLOCK.now()) / 1000 : 0 };
(LIVE as any).deep = (k: string) => dur(deepLeft(k));
/* what the panel would look like; a change means it needs drawing again */
const deepState = () => [S.deep.st, !!S.deep.sb, !!S.deep.moon && !deepLeft('moon'), !!S.deep.ast && !deepLeft('probe'), CLOCK.ready].join();

function deepCards() {
  const d = S.deep, waiting = (k: string, label: string) => `<button class="b off" data-a="say|Still on the way">${label} <span>${live('deep', k)}</span></button>`;
  if (!CLOCK.ready) return '<p class="note">Deep space missions need the server time. Connect to the internet.</p>';
  const m = MODULES[d.st];
  const station = `<div class="box ${m ? '' : 'good'}"><div class="top"><h3>Space station</h3><b class="num">+${d.st * 3}%</b></div><p>Each module adds 3% to all business income, for good.</p><div class="pips" aria-label="${d.st} of 5 modules">${MODULES.map((_, i) => `<i class="${i < d.st ? 'f' : ''}"></i>`).join('')}</div><div class="act">${!m ? '<p><b>Station complete ✓</b></p>' : d.sb ? waiting('station', `Building ${m[0].toLowerCase()}`) : btn('module', `Add ${m[0].toLowerCase()} (${m[2]}h)`, m[1])}</div></div>`;
  const boosted = d.boost > CLOCK.now(), early = d.boost - CLOCK.now() > MOON_TIME;
  const moon = `<div class="box"><div class="top"><h3>Moon mission</h3><b class="num">${d.trips} flown</b></div><p>4 hours there and back. Moon samples give +15% business income for 24 hours.${boosted ? ` <b>Bonus on: ${live('deep', 'boost')} left.</b>` : ''}</p><div class="act">${d.moon ? (deepLeft('moon') ? waiting('moon', 'Crew returns in') : '<button class="b" data-a="moonback">Welcome the crew home</button>') : early ? '<button class="b off" data-a="say|Fly again when the bonus has under 4 hours left">Bonus still running</button>' : btn('moongo', 'Fly to the Moon', moonCost())}</div></div>`;
  const rock = `<div class="box"><div class="top"><h3>Asteroid mining</h3><b class="num">2h</b></div><p>Send a probe. What it digs up is luck, and on average you get back a little less than you pay.</p>${ROCKS.map(([p, mul, n]) => `<div class="row"><span style="flex:1">${n}</span><span>${Math.round(p * 100)}%</span><b class="num">×${mul}</b></div>`).join('')}<div class="act">${d.ast ? (deepLeft('probe') ? waiting('probe', 'Probe returns in') : '<button class="b" data-a="probeback">Unload the probe</button>') : btn('probego', 'Launch probe', probeCost())}</div></div>`;
  return `<h3 class="sec">Deep space</h3>${station}${moon}${rock}`;
}

const spaceBase = (V as any).space;
(V as any).space = () => {
  const r = spaceBase();
  if (S.hq >= 4 && S.space.built >= 3) r.h = r.h.replace('<h3 class="sec">Satellites</h3>', () => deepCards() + '<h3 class="sec">Satellites</h3>');
  return r;
};
const menuOrbit = (V as any).menu;
(V as any).menu = () => { const r = menuOrbit(); if (S.hq >= 4) r.h = r.h.replace('<div class="menu">', '<div class="menu"><button data-a="go|space"><svg class="i"><use href="#hq"/></svg><span>Space program</span></button>'); return r };

Object.assign(ACT, {
  module: () => { const c = MODULES[S.deep.st]?.[1]; spend(addModule(), c, () => { sfx.big(); toast('Module on its way up', 'good') }) },
  moongo: () => { const c = moonCost(); spend(moonGo(), c, () => { sfx.big(); toast('The crew is off to the Moon', 'good') }) },
  moonback: () => { if (moonBack()) { sfx.big(); toast('Crew home: +15% income for 24 hours', 'good'); save(); hud(); render() } },
  probego: () => { const c = probeCost(); spend(probeGo(), c, () => { sfx.coin(); toast('Probe launched', 'good') }) },
  probeback: () => { const r = probeBack(); if (!r) return; (r.got >= r.cost ? sfx.big : sfx.no)(); toast(`${r.n}: ${fmt(r.got)} for ${fmt(r.cost)}`, r.got >= r.cost ? 'good' : 'bad'); save(); hud(); render() },
});

/* the station itself, turning high over the launch site */
let station: any = null;
function stationBuild() {
  if (station) { free(station.o); station = null }
  const n = S.deep.st;
  if (W.id !== 5) return;
  const o = new THREE.Group, g = new Geo;
  if (n) {
    g.at(0, 0, 0, 0, q => { q.cyl(0, -2, 0, 2.4, 2.4, 9, '#e9eef0', { n: 12 }).cyl(0, 7, 0, 2.4, 1, 1.4, '#c9d2d3', { n: 12 }); for (const s of [-1, 1]) q.box(s * 6, 2, 0, 7.5, .3, .3, '#8b979a', { bot: 1 }).box(s * 13, 1.95, 0, 7, .12, 4.4, '#2f5f9e', { bot: 1 }) });
    if (n > 1) for (const s of [-1, 1]) g.box(0, 0, s * 4.6, 3.4, 3.4, 5, '#f4f1e8', { bot: 1 }).box(0, 1.2, s * 7.2, 1.6, 1, .2, '#7fe3ff', { m: 'light', bot: 1 });
    if (n > 2) g.box(0, 9, 0, 4.6, 3, 4.6, '#d7dcde', { bot: 1 }).box(0, 10, 2.4, 3, 1, .15, '#7fe3ff', { m: 'light' });
    if (n > 3) for (let i = 0; i < 20; i++) g.at(0, 0, 0, i * .31416, q => q.box(0, 2.2, 10, 3.2, .8, .8, '#e2542c', { bot: 1 }));
    if (n > 4) g.dome(0, 12, 0, 2.2, 2.2, '#f2c14e', { n: 12 });
  }
  const m = g.mesh(false, false); o.add(m); o.position.set(-105, 62, PADZ - 70); o.rotation.z = .2; W.g.add(o);
  station = { o, w: W.g, n };
}
let deepSeen = '', deepTold = '';
HOOKS.push(dt => {
  if (stationStep()) { sfx.big(); toast('A new station module is in orbit', 'good'); save() }
  if (W.id === 5 && (!station || station.w !== W.g || station.n !== S.deep.st)) stationBuild();
  if (station && station.w === W.g) station.o.rotation.y += dt * .08;
  const ready = [S.deep.moon && !deepLeft('moon') && CLOCK.ready ? 'the Moon crew' : '', S.deep.ast && !deepLeft('probe') && CLOCK.ready ? 'the asteroid probe' : ''].filter(Boolean).join(' and ');
  if (ready && ready !== deepTold && playing) toast(`Back from space: ${ready}. See ☰ → Space program`, 'good');
  deepTold = ready;
  const now = deepState();
  if (now !== deepSeen) { deepSeen = now; if (ui && ui.v === 'space') redraw() }
});
