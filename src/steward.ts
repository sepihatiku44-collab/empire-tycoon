/* ---------- ALERTS IN ONE PLACE, and a steward who deals with them for a daily wage (rules in risk.ts) ---------- */
interface Alert_ { id: string; icon: string; t: string; d: string; left: number; act: string; hot: boolean }
const shortBtn = (cost: number, act: string, text: string) => btn(act, text, cost);
/** Everything that wants attention, most urgent first. left is in seconds; Infinity means it can wait. */
function alerts(): Alert_[] {
  const l: Alert_[] = [], now = CLOCK.now(), add = (id: string, icon: string, t: string, d: string, left: number, act: string, hot = true) => l.push({ id, icon, t, d, left, act, hot }), go = (a: string, text = 'Take a look') => btn(a, text, null, 'alt');
  const n = S.dis.now, r = S.sea.raid, k = S.space.rock, f = S.space.fall, p = S.space.drop, tax = Math.ceil(S.tax.due);
  if (n) n.fire ? add('fire', '🔥', 'Fire!', `${KINDS[S.b[n.fire]?.k]?.n || 'A building'} burns down when the time runs out.`, n.at - S.t, btn('douse', 'Send the fire brigade', douseCost())) : add('dis', '🌪️', DISASTERS[n.k].n + ' warning', `${MAPS[n.map].n}. ${n.prep ? 'The buildings are secured.' : 'Secure the buildings to cut the damage.'}`, n.at - S.t, n.prep || n.k === 'fire' ? go('open|dis') : btn('prep', 'Secure the buildings', prepCost()), !n.prep);
  if (r) add('raid', '☠️', 'Pirates have stopped a ship', `If you do nothing they take ${fmt(r.loss)}.`, r.end - S.t, btn('raid|pay', 'Pay the ransom', r.ransom));
  if (k) add('rock', '☄️', 'Meteor', `Heading for ${birdName(k.k, k.i)}.`, k.left, btn('dodge', 'Move the satellite', dodgeCost()));
  if (f) add('fall', '🛰️', 'Satellite out of fuel', `${birdName(f.k, f.i)} is falling.`, f.left, btn(`refuel|${f.k}|${f.i}`, 'Send a tanker', refuelCost(f.k, f.i)));
  if (p && p.to.id) add('drop', '💥', 'Wreckage over a city', `It will hit a building on ${MAPS[p.to.m].n}.`, p.left, aimed() ? btn('divert', 'Push it out to sea', divertCost()) : go('open|map'));
  if (tax) { const late = taxLate(now); add('tax', '🏛️', late ? 'Tax overdue' : 'Tax bill', late ? 'All your income is 25% lower until it is paid.' : 'Pay in time for a 5% income bonus.', late ? 0 : (S.tax.issued + TAX_GRACE - now) / 1000, btn('paytax', 'Pay', tax)) }
  S.space.junk.forEach((q, i) => { if (q.trip === undefined) add('junk' + i, '🛟', 'Wreckage at sea', `Worth ${fmt(q.val)} to you.`, q.left, shipCount() ? btn('salvage|' + i, 'Send a ship') : go('open|map'), false) });
  if (CLOCK.ready && satCount()) { const dry = Object.keys(SATS).flatMap(q => Array.from({ length: birdCount(q) }, (_, i) => fuelLeft(q, i) * satLife(q))).filter(q => q < SAT_LOW && q > 0); if (dry.length) add('fuel', '⛽', 'Satellites low on fuel', `${dry.length} will run dry within a day.`, Math.min(...dry) / 1000, btn('fuelall', 'Refuel all', refuelAllCost()), false) }
  const worn = standing().filter(i => (S.b[i].wear || 0) >= 25).length; if (worn) add('wear', '🔧', 'Buildings need repair', `${worn} earn${worn === 1 ? 's' : ''} much less than ${worn === 1 ? 'it' : 'they'} could.`, Infinity, btn('fixall', 'Repair everything', repairTotal()), false);
  const lost = canRebuild(); if (lost.length) add('lost', '🏚️', 'Buildings to rebuild', `${lost.length} lost to disasters.`, Infinity, go('open|dis'), false);
  const idle = idleMines().length; if (idle) add('mine', '⛏️', 'Idle mines', `${idle} need${idle === 1 ? 's' : ''} a new survey.`, Infinity, btn('surveyall', 'Survey them all', surveyAllCost()), false);
  return l.sort((a, b) => +b.hot - +a.hot || a.left - b.left);
}
const waitText = (s: number) => s === Infinity ? '' : s <= 0 ? 'now' : s < 3600 ? clock(s) : dur(s);
(LIVE as any).alert = (id: string) => { const a = alerts().find(q => q.id === id); return a ? waitText(a.left) : 'done' };
(LIVE as any).stew = () => CLOCK.ready && S.stew.until > CLOCK.now() ? `${dur((S.stew.until - CLOCK.now()) / 1000)} left` : 'Not hired';
let alertSig = '';
(V as any).alerts = () => {
  const l = alerts(), card = (a: Alert_) => `<div class="box ${a.hot ? 'bad' : ''}"><div class="top"><h3>${a.icon} ${a.t}</h3><b>${a.left === Infinity ? '' : live('alert', a.id)}</b></div><p>${a.d}</p><div class="act">${a.act}</div></div>`, hot = l.filter(a => a.hot), rest = l.filter(a => !a.hot); alertSig = l.map(a => a.id).join();
  return { t: 'Alerts', s: hot.length ? `${hot.length} need${hot.length === 1 ? 's' : ''} you now` : 'Nothing urgent', h: `${hot.map(card).join('') || '<div class="good"><h3>All quiet</h3><p>Nothing needs you right now.</p></div>'}${rest.length ? `<h3 class="sec">When you have a moment</h3>${rest.map(card).join('')}` : ''}<h3 class="sec">Steward</h3><div class="${stewOn() ? 'good' : 'box'}"><div class="top"><h3>${live('stew')}</h3></div><p>${stewOn() ? 'Your steward is dealing with the jobs you picked.' : 'Hire a steward to deal with bills, repairs and alarms for you.'}</p>${btn('open|stew', stewOn() ? 'Choose the jobs' : 'Meet the steward', null, 'alt')}</div>` };
};
const JOBS_: [string, string, string][] = [['tax', 'Pay the tax', 'In time for the 5% bonus'], ['fuel', 'Refuel satellites', 'At a quarter tank'], ['rock', 'Dodge meteors and wreckage', 'Also pushes wreckage out to sea'], ['safe', 'Face disasters', 'Secures buildings and calls the fire brigade'], ['ins', 'Keep the insurance', 'Renews it every day'], ['fix', 'Repair buildings', 'Once a minute'], ['raid', 'Pay off pirates', 'So no cargo is lost'], ['mine', 'Survey mines', 'As soon as one is empty'], ['junk', 'Fetch wreckage', 'Sends a ship for it']];
(V as any).stew = () => {
  const on = stewOn(), s = S.stew, sw = (k: string, t: string, d: string) => `<div class="row"><span style="flex:1"><b>${t}</b><br><small>${d}</small></span><button class="sw" aria-pressed="${!!s.on[k]}" data-a="stewjob|${k}" aria-label="${t}"><i></i></button></div>`;
  return { t: 'Steward', s: on ? 'On duty' : 'Not hired', h: `<div class="${on ? 'good' : 'box'}"><div class="top"><h3>${live('stew')}</h3><b class="num">${fmt(stewWage())}</b></div><p>A steward deals with the jobs below while you play. The wage buys 24 hours and follows what your company is worth. No single job may cost more than a tenth of your cash.</p><div class="act">${!CLOCK.ready ? '<p class="note">Needs the server time.</p>' : btn('hirestew', on ? 'Add 24 hours' : 'Hire for 24 hours', stewWage())}</div></div>
    <div class="row"><span style="flex:1"><b>Renew by itself</b><br><small>Pays the next day's wage when the time runs out</small></span><button class="sw" aria-pressed="${!!s.renew}" data-a="stewrenew" aria-label="Renew by itself"><i></i></button></div>
    <h3 class="sec">Jobs</h3>${JOBS_.map(j => sw(...j)).join('')}${s.log.length ? `<h3 class="sec">What the steward did</h3>${s.log.map(q => `<div class="row"><span style="flex:1">${q.d}</span><b class="num">${q.c ? '−' + fmt(q.c) : ''}</b></div>`).join('')}<p class="note">Spent so far: ${fmt(s.spent)}.</p>` : ''}` };
};
Object.assign(ACT, {
  hirestew: () => { const c = stewWage(); spend(hireStew(), c, () => { sfx.big(); toast('The steward is on duty', 'good') }) },
  stewjob: (k: string) => { sfx.tap(); S.stew.on[k] = S.stew.on[k] ? 0 : 1; save(); render() },
  stewrenew: () => { sfx.tap(); S.stew.renew = S.stew.renew ? 0 : 1; save(); render() },
});
const menuStew = (V as any).menu;
(V as any).menu = () => { const r = menuStew(), l = alerts(), hot = l.filter(a => a.hot).length; r.h = r.h.replace('<div class="menu">', `<div class="menu"><button data-a="go|alerts"><svg class="i"><use href="#flag"/></svg><span>Alerts${l.length ? ` · ${l.length}` : ''}${hot ? '<i class="newdot"></i>' : ''}<small>Everything that needs you, in one list</small></span></button><button data-a="go|stew"><svg class="i"><use href="#hq"/></svg><span>Steward<small>${stewOn() ? 'On duty' : 'Handles bills and alarms for you'}</small></span></button>`); return r };
let stewWait = 0, taxTry = 0;
HOOKS.push(dt => {
  if (!playing) return; stewWait += dt; if (stewWait < .5) return; stewWait = 0;
  // also after days away: the next wage is due once, when the player is back
  const on = stewOn(); if (!on && CLOCK.ready && S.stew.until) { if (S.stew.renew && S.cash >= stewWage() * 10 && hireStew()) toast('The steward stays another day', 'good'); else { S.stew.until = 0; toast('The steward has gone home. Hire again from ☰ → Steward') } save() }
  if (launchT < 0 && stewOn()) {
    const did = stewStep(); if (did) { save(); hud(); if (did.id && PLOT[did.id]?.map === W.id) buildPlot(did.id, true) }
    if (S.stew.on.tax && S.tax.due >= 1 && Date.now() - taxTry > 2e4 && S.tax.due <= S.cash * .1) { taxTry = Date.now(); const due = Math.ceil(S.tax.due); payQuiet().then(ok => { if (ok) { stewNote('Paid the city tax', due); save() } }) }
  }
  // one chip for the most urgent thing, instead of one for each kind
  const l = alerts(), a = l.find(q => q.hot), more = l.filter(q => q.hot).length - 1; $('disc').hidden = !a; if (a) { put('disn', a.icon + ' ' + a.t + (more > 0 ? ` +${more}` : '')); put('dist', waitText(a.left)) }
  if (ui && ui.v === 'alerts' && l.map(q => q.id).join() !== alertSig) redraw();
});

/* ---------- picture quality that looks after itself ---------- */
/* 0 full, 1 a little softer, 2 softer and simpler, 3 the lightest. Kept on this device, not in the save */
let QL = 0, qAvg = 0, qN = 0, qGood = 0, qSince = 0, qLock = 0, qWas = 0, qFrom = -1, qStop = false;
const QCAP = [9, 1.3, 1, .8], autoQ = () => S.set.autoq !== false && !S.set.saver, qWord = () => ['Full detail', 'Slightly softer', 'Softer and simpler', 'Lightest'][QL];
try { QL = Math.max(0, Math.min(3, +localStorage.getItem('empire-tycoon-quality') || 0)) } catch { }
function setQ(l: number) { QL = l; qSince = 0; qGood = 0; try { localStorage.setItem('empire-tycoon-quality', String(l)) } catch { } applyQuality(); resize() }
function watchSpeed(real: number) {
  if (!autoQ() || real > .5 || document.hidden) { qN = qAvg = 0; return } qAvg += real; qSince += real; if (++qN < 75) return; const ms = qAvg / qN * 1e3; qAvg = qN = 0; qMs = ms; if (qSince < 3) return;
  // no better after stepping down? Then the picture was not the problem (some phones hold every page at 30 frames): put it back and leave it
  if (qFrom >= 0) { if (ms > qWas * .93) { qStop = true; const l = qFrom; qFrom = -1; return setQ(l) } qFrom = -1 }
  if (qStop) return;
  if (ms > 29 && QL < 3) { if (qSince < 25 && qGood < 0) qLock = 1; qWas = ms; qFrom = QL; return setQ(ms > 48 && QL < 2 ? QL + 2 : QL + 1) }
  // quick for a good while: try one step finer, but only once if it could not keep up last time
  if (ms < 18.8 && QL > 0 && !qLock) { qGood += ms * 75 / 1e3; if (qGood > 20) { setQ(QL - 1); qGood = -1 } } else if (qGood > 0) qGood = 0;
}
let qMs = 0; (LIVE as any).fps = () => qMs ? `${Math.min(120, Math.round(1e3 / qMs))} frames a second · ${autoQ() ? qWord().toLowerCase() : 'fixed'}` : 'Measuring…';
const setBase = (V as any).set;
(V as any).set = () => { const r = setBase(); r.h = r.h.replace('<h3 class="sec">Battery saver</h3>', () => `<h3 class="sec">Keep it smooth</h3><div class="tabs" style="margin:6px 0 0"><button data-a="set|autoq|true" aria-pressed="${autoQ()}">Automatic</button><button data-a="set|autoq|false" aria-pressed="${!autoQ()}">Fixed</button></div><p class="note" style="margin:6px 0 0">Automatic lowers the detail when your device slows down and brings it back when it can. ${live('fps')}</p><h3 class="sec">Battery saver</h3>`); return r };
