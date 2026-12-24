/* ---------- EVENT CALENDAR: what is running, what is next, on a timeline (rules in economy.ts) ---------- */
/* ---- server time: counted from the last answer with the page's own stopwatch, which a date change does not move ---- */
let clockAsked = 0;
async function clockSync() {
  clockAsked = performance.now();
  try {
    const sent = performance.now();
    const r = await fetch(SUPA_URL + '/rest/v1/rpc/server_now', { method: 'POST', headers: { apikey: SUPA_KEY, 'Content-Type': 'application/json' }, body: '{}' });
    const at = +(await r.json()), got = performance.now();
    if (!r.ok || !(at > 0)) return;
    const base = at + (got - sent) / 2;
    CLOCK.now = () => Math.round(base + performance.now() - got); CLOCK.ready = true;
    if (ui && ['cal', 'bld', 'upg'].includes(ui.v)) redraw();
  } catch (e) { /* offline: events stay paused until the server answers */ }
}
/* the same hosts as cloud save; anywhere else (a preview, a local file) has no server and uses the device */
if (/(\.github\.io|^localhost)$/.test(location.hostname)) {
  CLOCK.ready = false; clockSync();
  /* a stopwatch can pause while a phone sleeps, so ask again on the way back */
  document.addEventListener('visibilitychange', () => { if (!document.hidden) clockSync() });
}

const calDate = (d: number, month = true) => new Date(d * 864e5).toLocaleDateString('en-GB', month ? { day: 'numeric', month: 'short', timeZone: 'UTC' } : { day: 'numeric', timeZone: 'UTC' });
const calPrize = (secs: number, least: number) => Math.round(Math.max(least, bizIncome() * secs));
const calReward = (v: number, why: string) => { S.cash += v; S.earned += v; sfx.big(); toast(`${why}: +${fmt(v)}`, 'good') };
/* the good the VIP wants today, and how many can be sold to them */
const vipGood = (day: number) => Object.keys(GOODS)[(day * 7) % Object.keys(GOODS).length];
const vipQty = (day: number) => Math.floor(Math.min(have(vipGood(day)), lotSize()));

/* progress towards a claimable event: [have, need], or nothing for events that only change the rules */
function calGoal(k: string): [number, number] | null {
  const c = S.cal;
  if (k === 'cargo') return [(S.stats.trips || 0) - c.base.trips, 30];
  if (k === 'inspect') { const f = Object.keys(S.b).filter(i => isFactory(S.b[i].k) && !S.b[i].fresh); return [f.filter(i => factoryState[i] === 'Running').length, Math.max(1, f.length)] }
  if (k === 'donate') return [(S.donated || 0) > c.base.don ? 1 : 0, 1];
  if (k === 'cars') return [(S.stats.cars || 0) - c.wbase.cars, 20];
  if (k === 'export') return [(S.stats.exp || 0) - c.wbase.exp, c.wbase.goal];
  if (k === 'builder') return [(S.stats.built || 0) - c.wbase.built, 10];
  return null;
}
const calDone = (k: string) => CAL_DAILY[k] ? S.cal.done : S.cal.wdone;
/* something the player can start or collect right now */
function calCan(k: string) {
  if (!CLOCK.ready || calDone(k)) return false;
  if (k === 'rush' || k === 'fast' || k === 'freead') return true;
  if (k === 'vip') return vipQty(S.cal.d) > 0;
  const g = calGoal(k); return !!g && g[0] >= g[1];
}
const calReady = () => CLOCK.ready && (calCan(CAL.daily(S.cal.d)) || calCan(CAL.weekly(S.cal.w)));

function calButton(k: string) {
  const d = CAL_DAILY[k] || CAL_WEEKLY[k], done = calDone(k), g = calGoal(k), now = CLOCK.now();
  if ((k === 'rush' || k === 'fast') && S.cal.until > now) return `<p><b>Running: ${live('calleft')} left</b></p>`;
  if (done) return '<p class="note">Done ✓</p>';
  if (!d.act) return '<p class="note">On now, nothing to press.</p>';
  if (k === 'vip') { const q = vipQty(S.cal.d), good = vipGood(S.cal.d), name = GOODS[good].n.toLowerCase(); return q ? `<button class="b" data-a="cal|vip">Sell ${q} ${name} for ${fmt(q * GOODS[good].p * 3)}</button>` : `<p class="note">You have no ${name}. Make or buy some today.</p>` }
  const bar = g ? `<p class="note">${k === 'export' ? `${fmt(g[0])} of ${fmt(g[1])}` : `${Math.min(g[0], g[1])} of ${g[1]}`}</p>` : '';
  return bar + `<button class="b ${calCan(k) ? '' : 'off'}" data-a="cal|${k}">${d.act}</button>`;
}

(V as any).cal = () => {
  if (!CLOCK.ready) return { t: 'Events', s: 'Waiting for the server time', h: '<div class="good"><h3>Connect to the internet</h3><p>Events follow the server clock. They start as soon as the game can reach it.</p></div>' };
  calRoll(CLOCK.now());
  const day = S.cal.d, week = S.cal.w, start = week * 7 - 3, days = 35, pick = ui && ui.a;
  const card = (k: string, when: string) => { const d = CAL_DAILY[k] || CAL_WEEKLY[k]; return `<div class="good"><div class="top"><h3>${d.n}</h3><small>${when}</small></div><p>${d.d}</p>${calButton(k)}</div>` };
  /* the timeline: this week and the four after it, so every weekly event shows */
  const cells = (on: (d: number) => boolean, cls: string) => Array.from({ length: days }, (_, i) => { const d = start + i; return `<i class="${d === day ? 'now ' : ''}${on(d) ? cls + (d < day ? ' past' : '') : ''}"></i>` }).join('');
  const line = (k: string, name: string, when: string, on: (d: number) => boolean, cls: string) => `<button class="gl" data-a="calpick|${k}" aria-pressed="${pick === k}"><span><b>${name}</b><small>${when}</small></span>${cells(on, cls)}</button>`;
  const weekly = Object.keys(CAL_WEEKLY).map((k, i) => {
    const w = week + ((i - week % 5) + 5) % 5, from = w * 7 - 3;
    return line(k, CAL_WEEKLY[k].n, w === week ? 'This week' : `${calDate(from)}–${calDate(from + 6)}`, d => CAL.weekly(Math.floor((d + 3) / 7)) === k, 'wk');
  }).join('');
  const daily = Object.keys(CAL_DAILY).map((k, i) => {
    const d = day + ((i - day % 10) + 10) % 10;
    return line(k, CAL_DAILY[k].n, d === day ? 'Today' : d === day + 1 ? 'Tomorrow' : calDate(d), x => CAL.daily(x) === k, 'dy');
  }).join('');
  const head = `<div class="gl head"><span></span>${Array.from({ length: days }, (_, i) => { const d = start + i, first = i === 0 || calDate(d, false) === '1'; return `<i class="${d === day ? 'now' : ''}">${calDate(d, false)}${first ? `<small>${calDate(d).split(' ')[1]}</small>` : ''}</i>` }).join('')}</div>`;
  const about = pick && (CAL_DAILY[pick] || CAL_WEEKLY[pick]);
  return { t: 'Events', s: `Today is ${calDate(day)}`, h: `${card(CAL.daily(day), 'Today')}${card(CAL.weekly(week), `${calDate(start)}–${calDate(start + 6)}`)}
    <h3 class="sec">Calendar</h3>${about ? `<p class="note"><b>${about.n}:</b> ${about.d}</p>` : '<p class="note">Swipe sideways for later dates. Tap an event to read about it.</p>'}
    <div class="gantt">${head}<h4>Weekly</h4>${weekly}<h4>Daily</h4>${daily}</div>` };
};

Object.assign(ACT, {
  calpick: k => { sfx.tap(); ui.a = ui.a === k ? undefined : k; render() },
  cal: k => {
    if (!CLOCK.ready) return;
    calRoll(CLOCK.now());
    if (k !== CAL.daily(S.cal.d) && k !== CAL.weekly(S.cal.w)) return render();
    if (!calCan(k)) { sfx.no(); return toast('Not ready yet', 'bad') }
    const now = CLOCK.now();
    if (k === 'rush') { S.cal.done = 1; S.cal.until = now + 6e5; sfx.big(); toast('Rush hour: shops earn double for 10 minutes', 'good') }
    else if (k === 'fast') { S.cal.done = 1; S.cal.until = now + 36e5; sfx.big(); toast('Builders work twice as fast for 1 hour', 'good') }
    else if (k === 'freead') { S.cal.done = 1; freeAdvert(); sfx.big(); toast('Adverts are running: 2× income', 'good') }
    else if (k === 'vip') { const g = vipGood(S.cal.d), q = vipQty(S.cal.d); S.stock[g] = have(g) - q; S.cal.done = 1; calReward(q * GOODS[g].p * 3, 'VIP paid') }
    else if (k === 'donate') { S.cal.done = 1; S.cal.boost = S.cal.d; sfx.big(); toast('+10% income for the rest of today', 'good') }
    else if (k === 'cargo') { S.cal.done = 1; calReward(calPrize(600, 2e4), 'Express cargo') }
    else if (k === 'inspect') { S.cal.done = 1; calReward(calPrize(600, 2e4), 'Inspection passed') }
    else { S.cal.wdone = 1; calReward(calPrize(3600, 1e5), CAL_WEEKLY[k].n) }
    save(); hud(); render();
  }
});
(LIVE as any).calleft = () => span(Math.max(0, S.cal.until - CLOCK.now()) / 1000);
const menuCal = (V as any).menu;
(V as any).menu = () => { const r = menuCal(); r.h = r.h.replace('<div class="menu">', `<div class="menu"><button data-a="go|cal"><svg class="i"><use href="#cup"/></svg><span>Events${calReady() ? '<i class="newdot"></i>' : ''}<small>Calendar, today and this week</small></span></button>`); return r };

let calSeen = 0, calWait = 0;
HOOKS.push(dt => {
  calWait += dt; if (calWait < 1) return; calWait = 0;
  if (location.hostname && performance.now() - clockAsked > (CLOCK.ready ? 3e5 : 3e4) && /(\.github\.io|^localhost)$/.test(location.hostname)) clockSync();
  if (!CLOCK.ready) return;
  calRoll(CLOCK.now());
  if (calSeen === S.cal.d) return;
  calSeen = S.cal.d; toast(`Today’s event: ${CAL_DAILY[CAL.daily(S.cal.d)].n}. See ☰ → Events`);
  if (ui && ui.v === 'cal') redraw();
});
