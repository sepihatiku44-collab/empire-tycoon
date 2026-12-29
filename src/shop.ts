/* ---------- GEM SHOP: pay by QR, the developer checks the money and adds the gems (supabase/gems.sql) ---------- */
/* Selling is off: no packs, prices or payment QR anywhere. The developer can still give gems, and players can still spend them.
   Set to true to bring the shop back; everything on the server is untouched. */
const SELLING: boolean = false;
const SHOP = (() => {
  const PAY = { bank: 'Bank QR', paypal: 'PayPal QR' };
  const data: any = { packs: [], mine: [], pending: [], flags: [], refusals: [], qr: {}, loaded: false, error: '' };
  const draft: Record<string, string> = { ref: '', method: 'bank', gems: '', price: '', email: '', amount: '' };
  let busy = false, armed = 0;
  const must = (r: any) => { if (r.error) throw r.error; return r.data };
  const db = () => CLOUD.db();
  const on = (...v: string[]) => !!ui && v.includes(ui.v);
  const redrawShop = () => { if (on('gems', 'pay', 'dev', 'menu', 'life')) render() };
  const bad = (e: any) => { sfx.no(); toast(e && e.message && e.code === 'P0001' ? e.message : 'That did not work. Check your connection.', 'bad') };

  function clear() { Object.assign(WALLET, { gems: 0, builder: false, builderSlots: 1, builderSlotsReady: false, skins: [], admin: false }); Object.assign(data, { packs: [], mine: [], pending: [], flags: [], refusals: [], qr: {}, loaded: false }) }

  async function wallet() {
    const c = db(); if (!c) return clear();
    const w = must(await c.rpc('gem_wallet'));
    WALLET.gems = Number(w.gems)||0; WALLET.admin = !!w.admin;
    const owned:string[] = Array.isArray(w.owned)?w.owned:[];
    WALLET.builder = owned.includes('builder');
    const has=(n:number)=>owned.includes('builder:'+n);
    // Old 600-gem purchase is permanently preserved as slot 2.
    let slots=owned.includes('builder')||has(2)?2:1;
    while(slots<MAX_BUILDERS&&has(slots+1))slots++;
    WALLET.builderSlots=slots;WALLET.builderSlotsReady=w.builder_slots_ready===true;
    WALLET.skins = owned.filter((r: string) => r.startsWith('skin:')).map((r: string) => r.slice(5));
  }
  async function picture(method: string) {
    const r = await db().storage.from('qr').download(method + '?t=' + Date.now());
    if (data.qr[method]) URL.revokeObjectURL(data.qr[method]);
    data.qr[method] = r.data ? URL.createObjectURL(r.data) : '';
  }
  /* everything the shop screens show */
  async function load() {
    if (!db()) { clear(); return redrawShop() }
    try {
      await wallet();
      const c = db(), me = CLOUD.userId();
      data.packs = must(await c.from('gem_packs').select('id,gems,price').order('gems'));
      data.mine = must(await c.from('topups').select('id,gems,price,method,status').eq('user_id', me).order('id', { ascending: false }).limit(5));
      data.pending = WALLET.admin ? must(await c.rpc('admin_pending')) : [];
      data.flags = WALLET.admin ? must(await c.rpc('admin_flags')) : [];
      data.refusals = WALLET.admin ? must(await c.rpc('admin_refusals')) || [] : [];
      if (SELLING) await Promise.all(Object.keys(PAY).map(picture));
      data.loaded = true; data.error = '';
    } catch (e) { data.error = 'Could not reach the shop. Close this and try again.' }
    redrawShop();
  }

  /* one request at a time, so a double tap cannot pay or approve twice */
  async function once(work: () => Promise<void>) {
    if (busy) return; busy = true;
    try { await work() } catch (e) { bad(e) }
    busy = false;
  }
  /* take gems on the server first; only then hand over what was bought */
  function spendOn(item: string, cost: number, done: () => void) {
    if (!db()) { sfx.no(); return toast('Sign in to use gems', 'bad') }
    if (WALLET.gems < cost) { sfx.no(); return toast(`You need 💎${cost - WALLET.gems} more. See ☰ → Gems`, 'bad') }
    once(async () => {
      must(await db().rpc('spend_gems', { item, cost })); WALLET.gems -= cost;
      if (item.startsWith('skin:')) WALLET.skins = [...WALLET.skins, item.slice(5)];
      done(); save(); hud(); if (ui) render();
    });
  }

  const field = (id: string, label: string, extra = '') => `<label class="f">${label}<input class="shopin" data-d="${id}" value="${esc(draft[id])}" ${extra}></label>`;
  const webOnly = `<div class="good"><h3>Gems work in the web version</h3><p>Open sepihatiku44-collab.github.io/empire-tycoon and sign in.</p></div>`;
  const signFirst = `<div class="good"><h3>Sign in first</h3><p>Gems are kept in your account.</p><button class="b" data-a="csign">Sign in with email</button></div>`;
  const notReady = () => !CLOUD.available() ? webOnly : !db() ? signFirst : data.error ? `<p class="note">${data.error}</p>` : !data.loaded ? '<p class="note">Loading…</p>' : '';

  (V as any).gems = () => {
    const wait = notReady();
    const next=builders()+1,cost=nextBuilderCost();
    const slotCards=Array.from({length:5},(_,i)=>{
      const slot=i+1,owned=slot<=builders(),price=BUILDER_SLOT_COSTS[slot],canBuy=slot===next&&WALLET.builderSlotsReady;
      return `<div class="good"><div class="top"><h3>Builder ${slot} ${slot===1?'(free)':''}</h3>
        <b class="num">${owned?'✓ Owned':slot===1?'Free':'💎'+price}</b></div>
        <p>${slot===1?'Your first crew is always available.':owned?'Permanent slot unlocked.':'Adds one simultaneous building or upgrade slot.'}</p>
        ${!owned&&slot===next?(canBuy?
          `<button class="b ${WALLET.gems<cost?'off':''}" data-a="buyslot">${WALLET.gems>=cost?'Unlock':'Need diamonds'} 💎${cost}</button>`:
          '<p class="note">Unlock unavailable until the Supabase builder-slot migration is installed.</p>'):''}
      </div>`;
    }).join('');
    const extras = `<h3 class="sec">Builder Slots · ${builders()} / ${MAX_BUILDERS}</h3>
      <p class="note">1 free builder. Buy up to 4 additional permanent builders with diamonds. Existing paid third-builder purchases count as Builder 2.</p>
      ${slotCards}
      <div class="good"><h3>Finish work now</h3><p>1 gem for every ${GEM_SECONDS / 60} minutes left. Open a building under construction.</p></div>
      <div class="good"><h3>Special HQ colours</h3><p>Only for gems.</p><button class="b alt" data-a="gemstyle">Open HQ style</button></div>`;
    if (wait) return { t: 'Gems', s: 'Skip the wait', h: wait + extras };
    const buy = data.packs.map((p: any) => `<div class="good"><div class="top"><h3>💎 ${p.gems}</h3><b class="num">${esc(p.price)}</b></div><button class="b gem" data-a="paypack|${p.id}">Buy</button></div>`).join('') || '<p class="note">No gem packs yet.</p>';
    const mine = data.mine.map((t: any) => `<div class="row"><span class="n">💎</span><span>${t.gems} for ${esc(t.price)}<br><small>${PAY[t.method]}</small></span><b>${{ pending: 'Checking', approved: 'Added ✓', rejected: 'Not received' }[t.status]}</b></div>`).join('');
    return { t: 'Gems', s: 'Skip the wait', h: `<div class="st" style="margin-top:0"><div>Your gems<b class="num">💎 ${WALLET.gems}</b></div><div>Builders<b class="num">${builders()}</b></div></div>
      ${WALLET.admin ? `<p><button class="b" data-a="devpanel">Developer panel${data.pending.length ? ` · ${data.pending.length} waiting` : ''}</button></p>` : ''}
      ${SELLING ? `<h3 class="sec">Buy gems</h3>${buy}` : '<p class="note">Gems are given out by the developer at events. They are not for sale.</p>'}${mine ? `<h3 class="sec">Your payments</h3>${mine}` : ''}<h3 class="sec">Use gems</h3>${extras}<p class="note">Gems never turn into cash.</p>` };
  };

  (V as any).pay = (id: any) => {
    if (!SELLING) return { t: 'Gems', s: '', h: '<p class="note">Gems are not for sale.</p>' };
    const p = data.packs.find((p: any) => String(p.id) === String(id));
    if (notReady() || !p) return { t: 'Buy gems', s: '', h: notReady() || '<p class="note">That pack is gone.</p>' };
    const m = draft.method, img = data.qr[m];
    return { t: `Buy 💎${p.gems}`, s: esc(p.price), h: `<div class="chips">${Object.keys(PAY).map(k => `<button data-a="paymethod|${k}" aria-pressed="${k === m}">${PAY[k]}</button>`).join('')}</div>
      ${img ? `<img class="qr" src="${img}" alt="${PAY[m]}"><ol class="steps"><li>Scan the QR, or save a screenshot for your payment app.</li><li>Transfer exactly <b>${esc(p.price)}</b>.</li><li>Type the reference number from your receipt.</li></ol>
      ${field('ref', 'Reference number', 'type="text" maxlength="80" autocomplete="off"')}<p><button class="b" data-a="paid|${p.id}">I have paid</button></p><p class="note">Gems arrive after the developer checks the payment. It is not instant.</p>` : '<p class="note">This QR is not available yet.</p>'}` };
  };

  (V as any).dev = () => {
    if (!WALLET.admin) return { t: 'Developer', s: '', h: '<p class="note">Developer only.</p>' };
    const qr = Object.keys(PAY).map(k => `<div class="good"><h3>${PAY[k]}</h3>${data.qr[k] ? `<img class="qr" src="${data.qr[k]}" alt="${PAY[k]}">` : '<p>No picture yet.</p>'}<label class="b alt up">${data.qr[k] ? 'Replace picture' : 'Upload picture'}<input type="file" accept="image/png,image/jpeg,image/webp" data-qr="${k}"></label></div>`).join('');
    const waiting = data.pending.map((t: any) => `<div class="good"><div class="top"><h3>💎 ${t.gems}</h3><b class="num">${esc(t.price)}</b></div><p>${esc(t.email)}<br>${PAY[t.method]} · ref <b>${esc(t.ref)}</b><br>${new Date(t.created_at).toLocaleString()}</p><button class="b" data-a="review|${t.id}|1">${armed === t.id ? 'Tap again to add the gems' : 'Money received'}</button> <button class="b alt" data-a="review|${t.id}|0">Reject</button></div>`).join('') || '<p class="note">Nothing waiting.</p>';
    const packs = data.packs.map((p: any) => `<div class="row"><span class="n">💎</span><span>${p.gems} for ${esc(p.price)}</span><button class="b alt" data-a="packdel|${p.id}">Remove</button></div>`).join('');
    return { t: 'Developer', s: 'Only your account sees this', h: `${SELLING || data.pending.length ? `<h3 class="sec" style="margin-top:0">Payments to check</h3><p class="note">Check your bank or PayPal first. A reference number alone proves nothing.</p>${waiting}` : ''}
      <h3 class="sec">Flagged companies</h3>${data.flags.map((f: any) => `<div class="row"><span class="n">⚠️</span><span>${esc(f.email)}<br><small>Net worth ${fmt(+f.worth)}</small></span><button class="b alt" data-a="unflag|${f.user_id}">Allow back</button></div>`).join('') || '<p class="note">None. A company is flagged when its worth jumps further than play can explain.</p>'}
      <h3 class="sec">Refused saves, last 7 days</h3>${data.refusals.map((f: any) => `<div class="row"><span class="n">🛡️</span><span>${esc(f.email)}<br><small>${esc(f.why)}</small></span><b class="num">×${f.times}</b></div>`).join('') || '<p class="note">None. The server refuses a save when money or buildings appear that play cannot explain.</p>'}
      ${SELLING ? `<h3 class="sec">Payment QR</h3>${qr}
      <h3 class="sec">Gem packs</h3>${packs}<div class="good">${field('gems', 'Gems', 'type="text" inputmode="numeric" maxlength="6"')}${field('price', 'Price, as players see it (for example RM 5)', 'type="text" maxlength="40"')}<p><button class="b" data-a="packadd">Add pack</button></p></div>` : ''}
      <h3 class="sec">Give gems</h3><div class="good">${field('email', 'Player email', 'type="email" autocomplete="off"')}${field('amount', 'Gems (a minus number takes back)', 'type="text" maxlength="7"')}<p><button class="b" data-a="give">Give gems</button></p></div>` };
  };

  const menuShop = (V as any).menu;
  (V as any).menu = () => { const r = menuShop(); r.h = r.h.replace('<div class="menu">', `<div class="menu"><button data-a="shop"><svg class="i"><use href="#gift"/></svg><span>Gems${db() ? ' · 💎 ' + WALLET.gems : ''}<small>${SELLING ? 'Buy and use gems' : 'Skip the wait'}</small></span></button>`); return r };

  Object.assign(ACT, {
    shop: () => { sfx.tap(); open('gems'); load() },
    devpanel: () => { sfx.tap(); armed = 0; open('dev'); load() },
    paypack: id => { sfx.tap(); draft.ref = ''; open('pay', id) },
    paymethod: m => { draft.method = m; render() },
    paid: id => {
      if (!SELLING) return;
      const ref = draft.ref.trim();
      if (ref.length < 3) { sfx.no(); return toast('Type the reference number first', 'bad') }
      once(async () => { must(await db().rpc('request_topup', { pack: +id, method: draft.method, ref })); draft.ref = ''; sfx.big(); toast('Sent. The developer will check it', 'good'); open('gems'); await load() });
    },
    review: (id, ok) => {
      if (ok === '1' && armed !== +id) { armed = +id; return render() }
      armed = 0;
      once(async () => { must(await db().rpc('admin_review', { topup: +id, approve: ok === '1' })); toast(ok === '1' ? 'Gems added' : 'Rejected', 'good'); await load() });
    },
    unflag: id => once(async () => { must(await db().rpc('admin_unflag', { who: id })); toast('Back on the leaderboard', 'good'); await load() }),
    packadd: () => {
      const gems = Math.floor(+draft.gems), price = draft.price.trim();
      if (!(gems > 0 && gems <= 100000) || !price) { sfx.no(); return toast('Type the gems and the price', 'bad') }
      once(async () => { must(await db().from('gem_packs').insert({ gems, price })); draft.gems = draft.price = ''; await load() });
    },
    packdel: id => once(async () => { must(await db().from('gem_packs').delete().eq('id', +id)); await load() }),
    give: () => {
      const email = draft.email.trim(), amount = Math.trunc(+draft.amount);
      if (!email.includes('@') || !amount) { sfx.no(); return toast('Type the email and the number', 'bad') }
      once(async () => { must(await db().rpc('admin_give', { email, amount })); draft.amount = ''; toast(`Done: 💎${amount} for ${email}`, 'good'); await load() });
    },
    skipjob: id => { const c = skipCost(id); if (c) spendOn('skip', c, () => { finishNow(id); sfx.coin() }) },
    buyslot: () => {
      if(!db()||!WALLET.builderSlotsReady)return toast('Builder upgrades require the Supabase migration. No diamonds have been charged.','bad');
      if(builders()>=MAX_BUILDERS)return toast('Maximum 5 builders unlocked.','good');
      if(WALLET.gems<nextBuilderCost())return toast('Not enough diamonds.','bad');
      once(async()=>{
        const previous=builders();
        // Supabase chooses the next slot and price transactionally. Never accept a client-specified cost.
        const answer=must(await db().rpc('buy_builder_slot'));
        await wallet();
        if(!answer||builders()<=previous)throw Error('Could not confirm builder purchase');
        sfx.big();toast('Builder '+builders()+' unlocked permanently!','good');
        hud();if(ui)render();
      });
    },
    gemstyle: () => { sfx.tap(); open('life', undefined, 'HQ style') }
  });

  document.addEventListener('input', e => { const t = e.target as HTMLInputElement, k = t.dataset && t.dataset.d; if (k) draft[k] = t.value });
  document.addEventListener('change', e => {
    const t = e.target as HTMLInputElement, method = t.dataset && t.dataset.qr, file = t.files && t.files[0];
    if (!method || !file || !db()) return;
    if (file.size > 2 * 1024 * 1024) { sfx.no(); return toast('That picture is over 2 MB', 'bad') }
    once(async () => { must(await db().storage.from('qr').upload(method, file, { upsert: true, contentType: file.type })); toast('QR saved', 'good'); await load() });
  });

  return { load, spendOn, signedChange: () => { clear(); if (db()) load(); else redrawShop() } };
})();
