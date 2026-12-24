/* ---------- THE MAYOR: the daily tax bill (rules in economy.ts) ---------- */
(V as any).tax = () => {
  const t = S.tax, now = CLOCK.now(), late = taxLate(now), due = Math.ceil(t.due), level = civicLevel(), next = CIVIC[level];
  let from = 0;
  const bands = TAX_BANDS.map(([to, rate]) => { const text = to === Infinity ? `Above ${fmt(from)}` : `${from ? fmt(from) + ' to ' : 'Up to '}${fmt(to)}`; from = to; return `<div class="row"><span style="flex:1">${text}</span><b class="num">${rate ? +(rate * 100).toFixed(3) + '%' : 'free'}</b></div>` }).join('');
  const bill = due ? `<div class="box"><div class="top"><h3>Tax bill</h3><b class="num">${fmt(due)}</b></div><p>${late ? 'Overdue: all your income is 25% lower until this is paid.' : `Pay within ${span((t.issued + TAX_GRACE - now) / 1000)} for a 5% income bonus. After that, income drops 25%.`}</p><button class="b ${S.cash < 1 ? 'off' : ''}" data-a="paytax">${S.cash >= due ? 'Pay ' + fmt(due) : 'Pay what I have: ' + fmt(S.cash)}</button></div>`
    : `<div class="box good"><h3>Nothing to pay</h3><p>Next bill in ${span(Math.max(0, t.next - now) / 1000)}. At your worth today it would be ${fmt(taxOf(netWorth()))}.</p>${t.good > now ? '<p><b>Model taxpayer: +5% income until the next bill.</b></p>' : ''}</div>`;
  return { t: 'Mayor', s: 'City tax, every 10 minutes', h: `${bill}
    <div class="good"><div class="top"><h3>Built with your tax</h3><b class="num">${level} <small>/ ${CIVIC.length}</small></b></div><p>You have paid ${fmt(t.paid)}.${next ? ` ${next[1]} at ${fmt(next[0])}.` : ' The city is complete.'}</p></div>
    <h3 class="sec">Rates on your net worth</h3>${bands}<p class="note">Each rate applies only to the part inside its band. Gifts to the City Foundation since the last bill come off the next one, up to half. Gems cannot pay tax.</p>` };
};
/* ---------- signed in: the server keeps the bill, by its own clock (supabase/tax.sql) ---------- */
let taxBusy = false, taxAsked = 0;
/* the server's times, moved onto this device's clock, so changing the clock does not move them */
function taxFrom(j: any) {
  const off = CLOCK.now() - j.now, at = (v: any) => +v ? +v + off : 0;
  S.tax = { ...S.tax, next: at(j.next), due: +j.due, issued: at(j.issued), good: at(j.good), paid: +j.paid, srv: 1 };
}
const builtNote = (before: number) => { if (civicLevel() <= before) return false; beautify(); toast(`The city built: ${CIVIC[civicLevel() - 1][1].toLowerCase()}`, 'good'); return true };
async function taxSync() {
  if (taxBusy || !CLOUD.signedIn()) return;
  taxBusy = true; taxAsked = Date.now();
  try {
    const had = S.tax.due, before = civicLevel();
    const { data, error } = await CLOUD.db().rpc('tax_sync', { worth: Math.round(netWorth()), donated: Math.round(S.donated || 0), local_due: Math.round(S.tax.due), local_next: Math.round(S.tax.next), local_paid: Math.round(S.tax.paid) });
    if (error) throw error;
    taxFrom(data); builtNote(before);
    if (S.tax.due > had && !minded('tax')) { sfx.up(); toast(`The Mayor sent a tax bill: ${fmt(S.tax.due)}. See ☰ → Mayor`) }
    save(); if (ui && ui.v === 'tax') redraw();
  } catch (e) { /* no connection: it asks again in a minute */ }
  taxBusy = false;
}
const paidNote = (before: number) => { sfx.coin(); if (!builtNote(before)) toast(S.tax.due ? 'Part paid' : 'Tax paid. Thank you', 'good'); save(); hud(); if (ui) render() };
/* the steward's way of paying: no noise. True once the bill is gone */
async function payQuiet() {
  if (CLOUD.signedIn()) { const sum = Math.floor(Math.min(S.cash, Math.ceil(S.tax.due))); if (taxBusy || sum < 1) return false; taxBusy = true; S.cash -= sum; let ok = false; try { const { data, error } = await CLOUD.db().rpc('tax_pay', { amount: sum }); if (error) throw error; const had = civicLevel(); taxFrom(data); builtNote(had); ok = true } catch (e) { S.cash += sum } taxBusy = false; hud(); return ok }
  if (CLOUD.db() || S.tax.srv) return false; return !!payTax(CLOCK.now());
}
async function payOnline(before: number) {
  const sum = Math.floor(Math.min(S.cash, Math.ceil(S.tax.due)));
  if (taxBusy || sum < 1) return;
  taxBusy = true; S.cash -= sum;/* set aside first, so it cannot be spent twice */
  try {
    const { data, error } = await CLOUD.db().rpc('tax_pay', { amount: sum });
    if (error) throw error;
    taxFrom(data); paidNote(before);
  } catch (e) { S.cash += sum; sfx.no(); toast('Could not reach the city office. Try again', 'bad') }
  taxBusy = false;
}
Object.assign(ACT, {
  paytax: () => {
    const before = civicLevel();
    if (S.cash < 1) { sfx.no(); return toast('You have no cash to pay with', 'bad') }
    if (CLOUD.signedIn()) return payOnline(before);
    /* a bill from the server can only be paid there */
    if (CLOUD.db() || S.tax.srv) { sfx.no(); return toast('Sign in and wait for the cloud to pay this bill', 'bad') }
    if (payTax(CLOCK.now())) paidNote(before);
  }
});
const menuMayor = (V as any).menu;
(V as any).menu = () => { const r = menuMayor(), due = Math.ceil(S.tax.due); r.h = r.h.replace('<div class="menu">', `<div class="menu"><button data-a="go|tax"><svg class="i"><use href="#hq"/></svg><span>Mayor${due ? ' · ' + fmt(due) + ' due' : ''}<small>City tax and what it builds</small></span></button>`); return r };

let taxWait = 0, wasLate = false;
HOOKS.push(dt => {
  taxWait += dt; if (taxWait < 1) return; taxWait = 0;
  const now = CLOCK.now();
  if (CLOUD.signedIn() && now - taxAsked > (now >= S.tax.next ? 1e4 : 6e4)) taxSync();
  /* while signed in only the server sends bills */
  const bill = CLOUD.db() || !CLOCK.ready ? 0 : taxStep(now), late = taxLate(now);
  if (bill) S.tax.srv = 0;
  if (bill && minded('tax')) save(); else if (bill) { sfx.up(); toast(`The Mayor sent a tax bill: ${fmt(bill)}. See ☰ → Mayor`); save() }
  else if (late && !wasLate) toast('Your tax is overdue: income is 25% lower', 'bad');
  wasLate = late; if (bill && ui && ui.v === 'tax') redraw();
});
