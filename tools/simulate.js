/* How long a free player takes. One 25-minute visit a day, spending on the quickest payback while saving for the next HQ.
   Run: npm run build && node tools/simulate.js */
const vm = require('vm'), fs = require('fs'), path = require('path');
const ctx = vm.createContext({ console });
if (process.env.HQ) ctx.HQ_TRY = process.env.HQ.split(',').map(Number);
if (process.env.MAPC) ctx.MAP_TRY = process.env.MAPC.split(',').map(Number);
vm.runInContext(['economy', 'trade', 'risk', ...(process.env.GUARD ? ['guard'] : [])].map(f => fs.readFileSync(path.join(__dirname, '../build', f + '.js'), 'utf8')).join('\n').replace(/PAYBACK = \d+/, m => process.env.P ? 'PAYBACK = ' + process.env.P : m).replace(/\*\* \.25\) \*/, m => process.env.E ? '** ' + process.env.E + ') *' : m) + `
let T = 0; Date.now = () => T; let report = null;
function away(sec) { const t = Math.min(sec, 7200); const v = (bizIncome() + logiIncome()) * t * .5; S.cash += v; S.earned += v; finishBuilds(); }
const commercial = Object.keys(KINDS).filter(k => ['Commercial', 'Office'].includes(KINDS[k].cat));
function options() {
  const out = [];
  for (const m of S.maps) for (const k of commercial) {
    const p = PLOTS[m].find(p => vacant(p) && plotOpen(p) && fits(k, p));
    if (p && (KINDS[k].hq || 0) <= S.hq) out.push({ c: priceOf(k, m), g: incAt(k, m, 1) * globalMul(), go: () => A.buy(p.id, k) });
  }
  for (const id in S.b) { const b = S.b[id]; if (!b.done && b.l < 5) out.push({ c: upCost(id), g: gainOf(id, b.l) * globalMul(), go: () => A.up(id) }); }
  return out;
}
function act() {
  const next = HQS[S.hq + 1];
  if (next) {
    if (next.map && !S.maps.includes(next.map)) { if (A.mapReady(next.map)) A.map(next.map); }
    if (A.hqReady()) A.hq();
    if (DOCKS[S.dock] && shipCount() && DOCKS[S.dock].cost < S.cash * .3) dockUp();
  }
  for (const m of [2, 3, 4, 5]) if (!S.maps.includes(m) && A.mapReady(m) && MAPS[m].cost < S.cash * .5) A.map(m);
  for (const d in DIST) if (!S.dist.includes(d) && DIST[d].hq <= S.hq && DIST[d].cost < S.cash * .5) A.dist(d);
  while (freeBuilders()) {
    const rate = Math.max(1, bizIncome()), goal = HQS[S.hq + 1] ? HQS[S.hq + 1].cost : 1e12;
    const o = options().filter(o => o.c <= S.cash && o.g > 0).sort((a, b) => a.c / a.g - b.c / b.g)[0];
    if (!o || (S.cash < goal && o.c / o.g > (goal - S.cash) / rate * 3 && bizIncome() > 0) || !o.go()) break;
  }
}
function simulate(days) {
  const reached = {}, log = []; let old = null, meta = null, worst = 0, no = 0; const copy = () => JSON.parse(JSON.stringify(S));
  const watch = () => { if (typeof GUARD === 'undefined') return; const n = copy(), r = GUARD.check(old, n, meta, T); if (r.why) { if (no++ < 8) console.log('REFUSED', T / 864e5, r.why, fmt(GUARD.last.grew), fmt(GUARD.last.room)); return } if (old) worst = Math.max(worst, GUARD.last.grew / GUARD.last.room); old = n; meta = r.meta };
  for (let day = 1; day <= days; day++) {
    if (day > 1) { T += (86400 - 1500) * 1000; away(86400 - 1500); }
    /* daily gift and the three missions, roughly */
    taxStep(T); payTax(T); upkeepStep(CAL.day(T)); repairAll();
    const bonus = Math.max(2e4, bizIncome() * 1500); S.cash += bonus; S.earned += bonus;
    watch(); for (let s = 0; s < 1500; s++) { if (s % 60 === 59) watch(); T += 1000; tick(1, null); if (s % 600 === 0) { taxStep(T); payTax(T); } if (s % 5 === 0) act(); if (!reached[S.hq]) reached[S.hq] = day; }
    if ([1, 3, 7, 14, 30, 60, 90].includes(day)) log.push([day, S.hq, netWorth(), bizIncome(), Object.keys(S.b).length]);
  }
  if (typeof GUARD !== 'undefined') console.log('guard: refused', no, 'closest', worst.toFixed(2));
  return { reached, log };
}
if (typeof HQ_TRY !== 'undefined') HQ_TRY.forEach((c, i) => HQS[i + 1].cost = c);
if (typeof MAP_TRY !== 'undefined') MAP_TRY.forEach((c, i) => MAPS[i + 3].cost = c);
globalThis.run = simulate; globalThis.fmt = fmt;`, ctx);
const r = ctx.run(+process.argv[2] || 120);
const names = ['Small Office', 'Large Office', 'Corporate HQ', 'Mega Corporate HQ', 'Rocket HQ'];
for (const [hq, day] of Object.entries(r.reached)) console.log(`${names[hq].padEnd(18)} day ${day}`);
for (const [day, hq, worth, inc, n] of r.log) console.log(`day ${String(day).padStart(3)}  HQ${hq}  worth ${ctx.fmt(worth).padEnd(8)} ${ctx.fmt(inc)}/s  ${n} buildings`);
