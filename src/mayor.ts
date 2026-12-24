/* ---------- THE MAYOR: the weekly tax bill (rules in economy.ts) ---------- */
(V as any).tax = () => {
  const t = S.tax, now = Date.now(), late = taxLate(now), due = Math.ceil(t.due), level = civicLevel(), next = CIVIC[level];
  let from = 0;
  const bands = TAX_BANDS.map(([to, rate]) => { const text = to === Infinity ? `Above ${fmt(from)}` : `${from ? fmt(from) + ' to ' : 'Up to '}${fmt(to)}`; from = to; return `<div class="row"><span style="flex:1">${text}</span><b class="num">${rate ? Math.round(rate * 100) + '%' : 'free'}</b></div>` }).join('');
  const bill = due ? `<div class="box"><div class="top"><h3>Tax bill</h3><b class="num">${fmt(due)}</b></div><p>${late ? 'Overdue: all your income is 25% lower until this is paid.' : `Pay within ${span((t.issued + TAX_GRACE - now) / 1000)} for a 5% income bonus. After that, income drops 25%.`}</p><button class="b ${S.cash < 1 ? 'off' : ''}" data-a="paytax">${S.cash >= due ? 'Pay ' + fmt(due) : 'Pay what I have: ' + fmt(S.cash)}</button></div>`
    : `<div class="box good"><h3>Nothing to pay</h3><p>Next bill in ${span(Math.max(0, t.next - now) / 1000)}. At your worth today it would be ${fmt(taxOf(netWorth()))}.</p>${t.good > now ? '<p><b>Model taxpayer: +5% income until the next bill.</b></p>' : ''}</div>`;
  return { t: 'Mayor', s: 'City tax, every 7 days', h: `${bill}
    <div class="good"><div class="top"><h3>Built with your tax</h3><b class="num">${level} <small>/ ${CIVIC.length}</small></b></div><p>You have paid ${fmt(t.paid)}.${next ? ` ${next[1]} at ${fmt(next[0])}.` : ' The city is complete.'}</p></div>
    <h3 class="sec">Rates on your net worth</h3>${bands}<p class="note">Each rate applies only to the part inside its band. Gifts to the City Foundation since the last bill come off the next one, up to half. Gems cannot pay tax.</p>` };
};
Object.assign(ACT, {
  paytax: () => {
    const before = civicLevel(), sent = payTax(Date.now());
    if (!sent) { sfx.no(); return toast('You have no cash to pay with', 'bad') }
    sfx.coin(); if (civicLevel() > before) { sfx.big(); beautify(); toast(`The city built: ${CIVIC[civicLevel() - 1][1].toLowerCase()}`, 'good') } else toast(S.tax.due ? 'Part paid' : 'Tax paid. Thank you', 'good');
    save(); hud(); render();
  }
});
const menuMayor = (V as any).menu;
(V as any).menu = () => { const r = menuMayor(), due = Math.ceil(S.tax.due); r.h = r.h.replace('<div class="menu">', `<div class="menu"><button data-a="go|tax"><svg class="i"><use href="#hq"/></svg><span>Mayor${due ? ' · ' + fmt(due) + ' due' : ''}<small>City tax and what it builds</small></span></button>`); return r };

let taxWait = 0, wasLate = false;
HOOKS.push(dt => {
  taxWait += dt; if (taxWait < 1) return; taxWait = 0;
  const now = Date.now(), bill = taxStep(now), late = taxLate(now);
  if (bill) { sfx.up(); toast(`The Mayor sent a tax bill: ${fmt(bill)}. See ☰ → Mayor`); save() }
  else if (late && !wasLate) toast('Your tax is overdue: income is 25% lower', 'bad');
  wasLate = late; if (bill && ui && ui.v === 'tax') redraw();
});
