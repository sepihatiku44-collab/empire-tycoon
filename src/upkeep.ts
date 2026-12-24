/* ---------- COSTS AND AUCTION: wages, repairs, prestige note and the weekly monument (rules in economy.ts) ---------- */
/* on a building's panel: how worn it is, and what prestige would add */
function careCard(id: string) {
  const b = S.b[id];
  const worn = b.wear ? `<div class="box"><div class="top"><h3>Wear ${b.wear}%</h3><b class="num">-${b.wear / 2}%</b></div><p>This building earns less until it is repaired.</p><button class="b ${S.cash < repairCost(id) ? 'off' : ''}" data-a="repair|${id}">Repair ${fmt(repairCost(id))}</button></div>` : '';
  const star = canPrestige(id) ? `<p class="note">Prestige ★${(b.p || 0) + 1} (level ${6 + (b.p || 0)}) adds 15% to this building.</p>` : '';
  return digCard(id) + worn + star;
}

(V as any).costs = () => {
  const owed = S.up.owed, fix = repairTotal(), worn = standing().filter(i => S.b[i].wear).length;
  return { t: 'Running costs', s: 'Charged each day', h: `
    <div class="${owed ? 'box' : 'good'}"><div class="top"><h3>Wages</h3><b class="num">${fmt(owed || wagesDue())}</b></div><p>${owed ? 'Unpaid: all income is 15% lower until you pay.' : 'Taken by itself at the start of each day: 1% of building value, 1.5% with a manager.'}</p>${owed ? `<button class="b ${S.cash < owed ? 'off' : ''}" data-a="wages">Pay ${fmt(owed)}</button>` : ''}</div>
    <div class="${worn ? 'box' : 'good'}"><div class="top"><h3>Repairs</h3><b class="num">${fmt(fix)}</b></div><p>${worn ? `${worn} building${worn > 1 ? 's are' : ' is'} worn. Each day adds 5% wear, up to 50%, which takes a quarter of that building's income.` : 'Everything is in good shape.'}</p>${worn ? `<button class="b ${S.cash < 1 ? 'off' : ''}" data-a="repairall">Repair all</button>` : ''}</div>
    <p class="note">The Mayor's tax is separate: see ☰ → Mayor.</p>` };
};

(V as any).auction = () => {
  if (!CLOCK.ready) return { t: 'Auction', s: 'Waiting for the server time', h: '<p class="note">Connect to the internet to join the auction.</p>' };
  aucRoll(CAL.week(CLOCK.now()));
  const a = S.auc, [kind, name] = lotOf(a.w), bid = Math.ceil(a.price * 1.1), start = a.w * 7 - 3;
  return { t: 'Weekly auction', s: `${calDate(start)}–${calDate(start + 6)}`, h: `<div class="good"><div class="top"><h3>${name}</h3><b class="num">${fmt(a.price)}</b></div><p>A monument for your city, east of Starter Town.</p>${a.done ? '<p><b>Yours ✓</b> A new lot opens on Monday.</p>' : `<button class="b ${S.cash < bid ? 'off' : ''}" data-a="bid_auc">Bid ${fmt(bid)}</button><p class="note">A rival keeps raising until their limit. You pay only if you win.</p>`}</div>
    <h3 class="sec">Your monuments</h3>${TROPHIES.map(([k, n]) => `<div class="row"><span class="n">${S.trophies.includes(k) ? '🏆' : '▫️'}</span><span>${n}</span></div>`).join('')}` };
};

Object.assign(ACT, {
  prestige: id => { const c = prestigeCost(id); spend(prestige(id), c, () => { sfx.up(); buildPlot(id); toast('Prestige work started', 'good') }) },
  repair: id => { const c = repairCost(id); spend(pay(c), c, () => { delete S.b[id].wear; sfx.coin() }); save(); hud(); render() },
  repairall: () => { if (!repairAll()) { sfx.no(); return toast('Not enough cash to repair anything', 'bad') } sfx.coin(); toast('Repairs done', 'good'); save(); hud(); render() },
  wages: () => { if (!payWages()) { sfx.no(); return toast('Not enough cash for the wages', 'bad') } sfx.coin(); toast('Wages paid', 'good'); save(); hud(); render() },
  bid_auc: () => {
    if (!CLOCK.ready) return;
    aucRoll(CAL.week(CLOCK.now()));
    const r = aucBid();
    if (!r) { sfx.no(); return toast('Not enough cash for that bid', 'bad') }
    if (r === 'won') { sfx.big(); toast(`You won the ${lotOf(S.auc.w)[1]}`, 'good'); trophyBuild() } else { sfx.tap(); toast('The rival raised the price', 'bad') }
    save(); hud(); render();
  }
});

/* won monuments stand on their own islets off the east coast of Starter Town */
function trophyBuild() {
  const w = W as any;
  if (w.trophy) free(w.trophy); w.trophy = null;
  if (W.id !== 1 || !S.trophies.length) return;
  const g = new Geo, gold = '#f2c14e', stone = '#efe7d8';
  TROPHIES.forEach(([k], i) => {
    if (!S.trophies.includes(k)) return;
    const x = W.hw + 62, z = (i - 2.5) * 44;
    g.cyl(x, -4, z, 17, 15, 3.6, '#d8c9a3', { n: 20 }).cyl(x, -.4, z, 14, 14, .6, '#86b866', { n: 20 }).box((x - 14 + W.hw) / 2, -.3, z, x - 14 - W.hw, .5, 4, '#b7bdbb');
    if (k === 'statue') g.box(x, .2, z, 5, 3, 5, stone).cyl(x, 3.2, z, 1.6, 1, 6, gold, { n: 8 }).ball(x, 10.4, z, 1.4, gold, { n: 8 }).box(x + 2, 7, z, 3, .6, .6, gold);
    if (k === 'clock') { g.box(x, .2, z, 5, 17, 5, '#b9674e').box(x, 17.2, z, 6, 1, 6, stone).cyl(x, 18.2, z, 3.6, 0, 5, '#1c6e8c', { n: 4 }); for (const s of [-1, 1]) g.box(x, 13, z + s * 2.6, 3, 3, .2, '#fff').box(x + s * 2.6, 13, z, .2, 3, 3, '#fff') }
    if (k === 'wheel') { for (let n = 0; n < 16; n++) { const a = n / 16 * 6.283; g.box(x + Math.cos(a) * 9, 11 + Math.sin(a) * 9, z, 1.6, 1.6, 2.2, n % 2 ? '#e2542c' : '#2f86d6').box(x + Math.cos(a) * 4.5, 11.6 + Math.sin(a) * 4.5, z, .5, .5, .5, stone) } g.box(x - 2, .2, z, 1, 11, 1, stone).box(x + 2, .2, z, 1, 11, 1, stone).ball(x, 11.6, z, 1.2, gold, { n: 8 }) }
    if (k === 'fountain') g.cyl(x, .2, z, 8, 8, 1.2, stone, { n: 20 }).cyl(x, 1.4, z, 7, 7, .2, '#8fd0e6', { n: 20 }).cyl(x, 1.4, z, 1, .7, 5, stone, { n: 8 }).cyl(x, 6.4, z, 3.2, 3.2, .5, stone, { n: 16 }).cyl(x, 6.9, z, .5, .1, 4, '#cfeaf2', { n: 8 }).ball(x, 11.2, z, 1, '#cfeaf2', { n: 8 });
    if (k === 'light') { for (let n = 0; n < 6; n++) g.cyl(x, .2 + n * 3, z, 3.4 - n * .3, 3.1 - n * .3, 3, n % 2 ? '#e2542c' : '#f7f7f3', { n: 12 }); g.cyl(x, 18.2, z, 2, 2, 2.4, '#ffe9a3', { n: 10, m: 'light' }).cyl(x, 20.6, z, 2.4, 0, 2, '#23282c', { n: 10 }) }
    if (k === 'globe') g.box(x, .2, z, 6, 2, 6, stone).cyl(x, 2.2, z, .7, .7, 3, gold, { n: 8 }).ball(x, 10, z, 5, '#2f86d6', { n: 16 }).cyl(x, 9.7, z, 6, 6, .6, gold, { n: 24 });
  });
  w.trophy = g.mesh(); W.g.add(w.trophy); R.shadowMap.needsUpdate = true;
}

const menuCosts = (V as any).menu;
(V as any).menu = () => { const r = menuCosts(), row = (v: string, name: string, hint: string, dot: boolean) => `<button data-a="go|${v}"><svg class="i"><use href="#cup"/></svg><span>${name}${dot ? '<i class="newdot"></i>' : ''}<small>${hint}</small></span></button>`;
  r.h = r.h.replace('<div class="menu">', '<div class="menu">' + row('costs', 'Running costs', 'Wages and repairs', S.up.owed > 0) + row('auction', 'Weekly auction', 'Bid for a monument', CLOCK.ready && !S.auc.done)); return r };

let upWait = 0;
HOOKS.push(dt => {
  upWait += dt; if (upWait < 1 || !CLOCK.ready) return; upWait = 0;
  const r = upkeepStep(CAL.day(CLOCK.now()));
  if (!r) return;
  toast(r.ok ? `Wages paid: ${fmt(r.bill)}. See ☰ → Running costs` : `You cannot cover wages of ${fmt(r.bill)}: income is 15% lower`, r.ok ? '' : 'bad');
  save(); hud(); if (ui && ['costs', 'bld'].includes(ui.v)) redraw();
});
