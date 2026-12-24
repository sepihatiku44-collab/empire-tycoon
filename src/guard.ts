/* ---------- GUARD: runs on the server only (supabase/functions/save). Is this save a believable step from the last one? ----------
   It is built from the same rule files as the game, so prices and incomes can never disagree with it.
   A company may only grow as fast as its own buildings could earn, by the server's clock. */
interface GuardMeta { slack: number; t0: number; T0: number; at: number; worth: number }
const GUARD = (() => {
  const int = (v: any, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi;
  const pos = (v: any) => typeof v === 'number' && v >= 0;
  const paid = (id: string) => { const b = S.b[id], p = priceOf(b.k, PLOT[id].map); let v = p; for (let l = 1; l < b.l; l++) v += p * UPC[l - 1]; for (let i = 0; i < (b.p || 0); i++) v += p * UPC[3] * 2 ** (i + 1); return v };
  /* every number finite and not absurd, nothing below zero that cannot be */
  function sane(v: any, depth = 0): boolean {
    if (v === null || typeof v === 'boolean') return true;
    if (typeof v === 'number') return Number.isFinite(v) && Math.abs(v) < 1e18;
    if (typeof v === 'string') return v.length <= 120;
    if (depth > 7) return false;
    return Object.keys(v).every(k => k.length <= 60 && k !== '__proto__' && sane(v[k], depth + 1));
  }
  /* what the sky, the contract and the steward may hold. Limits are the game's own, with a little room for clock drift */
  const list = (v: any, max: number) => Array.isArray(v) && v.length <= max;
  const upTo = (v: any, max: number) => pos(v) && v <= max * 1.001;
  function sky(s: any, now: number): string {
    const bird = (q: any) => !!q && !!SATS[q.k] && int(q.i, 0, 2);
    if (!int(s.re || 0, 0, 2)) return 'boosters';
    for (const k in s.big || {}) if (!SATS[k] || !int(s.big[k], 0, 1) || (s.big[k] && s.sats[k] !== 3)) return 'joined satellites';
    /* a large satellite that breaks up leaves its long-lasting fuel in two small ones, so twice the life is legal for any */
    for (const k in s.fuel || {}) if (!SATS[k] || !list(s.fuel[k], 3) || s.fuel[k].some((e: any) => !pos(e) || e > now + SAT_LIFE * 2 + HOUR)) return 'satellite fuel';
    if (s.junk && (!list(s.junk, 3) || s.junk.some((q: any) => !q || !SATS[q.k] || !upTo(q.val, 5e8 * SATS[q.k].x) || !upTo(q.left, JUNK_LIFE) || (q.trip !== undefined && !upTo(q.trip, SALVAGE_TIME))))) return 'wreckage';
    if (s.fall && (!bird(s.fall) || !upTo(s.fall.left, FALL_TIME))) return 'falling satellite';
    if (s.rock && (!bird(s.rock) || !pos(s.rock.left))) return 'meteor';
    if (s.drop && (!SATS[s.drop.k] || !upTo(s.drop.left, DROP_TIME))) return 'falling wreckage';
    if (s.m && (!SATS[s.m.k] || !pos(s.m.cost) || !pos(s.m.ready) || (s.m.land && !list(s.m.land, 2)))) return 'launch';
    return '';
  }
  const STEW_DAYS = 1000;
  function deals(d: any, now: number): string {
    const c = d.con, w = d.stew;
    if (c && (!CARGO[c.c] || !(c.q > 0) || !pos(c.got) || !pos(c.pay) || !upTo(c.time, 240) || !upTo(c.end, d.t + c.time + 1) || Object.values(c.back || {}).some((k: any) => !CARGO[k]))) return 'contract';
    if (!w || !pos(w.until) || w.until > now + STEW_DAYS * 864e5 || !pos(w.spent) || !list(w.log, 8)) return 'steward';
    return '';
  }
  /* the shape of a legal company */
  function shape(d: any, now: number): string {
    if (!d || d.v !== 1 || !sane(d)) return 'broken save';
    if (!pos(d.cash) || !pos(d.t) || !pos(d.earned) || !pos(d.space.spent) || !pos(d.goal)) return 'negative money';
    if (!int(d.hq, 0, 4) || !MAPS[d.map] || !Array.isArray(d.maps) || !d.maps.includes(1) || new Set(d.maps).size !== d.maps.length || d.maps.some((m: any) => !MAPS[m])) return 'islands';
    if (!Array.isArray(d.dist) || d.dist.some((x: any) => !DIST[x]) || new Set(d.dist).size !== d.dist.length) return 'districts';
    for (const id in d.b) { const b = d.b[id], p = PLOT[id]; if (!p || !b || !KINDS[b.k] || !fits(b.k, p) || !d.maps.includes(p.map) || !int(b.l, 1, 5) || !int(b.p || 0, 0, PRESTIGE_MAX) || !pos(b.v) || (b.wear || 0) < 0 || (b.dep && !(b.dep.left <= b.dep.total * 1.001 && b.dep.left >= 0))) return 'buildings' }
    for (const g in d.stock) if (!GOODS[g] || !pos(d.stock[g])) return 'goods';
    if (!Array.isArray(d.orders) || d.orders.length > 12 || d.orders.some((o: any) => !GOODS[o.g] || !pos(o.pay) || !pos(o.q) || !pos(o.left) || !(o.total > 0) || o.pay > o.q * GOODS[o.g].p * 5 + 10)) return 'shipments';
    for (const k in d.veh) if (!VEH[k] || !int(d.veh[k], 0, 400)) return 'vehicles'; for (const k in d.ships) if (!SHIPS[k] || !int(d.ships[k], 0, 200)) return 'ships'; if (!int(d.trains, 0, 200)) return 'trains';
    for (const k in d.rd || {}) if (!RD[k] || !int(d.rd[k], 0, RD[k].max)) return 'research'; for (const k in d.space.orb || {}) if (!ORB[k] || !int(d.space.orb[k], 0, ORB[k].max)) return 'orbital research';
    for (const k in d.space.sats) if (!SATS[k] || !int(d.space.sats[k], 0, 3)) return 'satellites';
    if (!int(d.space.built, 0, 3) || !int(d.space.lab || 0, 0, 1) || !int(d.deep.st, 0, MODULES.length) || !int(d.tower.lv, 0, TOWER_MAX) || !int(d.mars.st, 0, MARS.length) || !int(d.sea.scan, 0, SCANS.length - 1) || !int(d.dock, 1, DOCKS.length)) return 'space';
    if (d.hq < 4 && (d.space.built || d.tower.lv || d.mars.st || d.deep.st)) return 'space without Rocket HQ';
    for (const k in d.mkt || {}) if (!STOCKS[k] || d.mkt[k].some((p: any) => !(p > 0) || p > STOCKS[k].base * 2)) return 'share prices'; for (const k in d.port || {}) if (!STOCKS[k] || !pos(d.port[k].q) || d.port[k].q > SHARE_CAP + 400) return 'shares';
    if (d.tender && d.tender.end && !(d.tender.back <= d.tender.cap * 2.01)) return 'tender';
    return sky(d.space, now) || deals(d, now);
  }
  /* look at a company with every passing boost switched off */
  function wear(d: any) {
    const c = JSON.parse(JSON.stringify(d)); c.ad = null; c.show = null; c.ev = null; c.up = { day: 0, owed: 0 }; c.cal = { ...fresh().cal, ...c.cal, boost: 0, until: 0 }; c.tax = { ...c.tax, due: 0, good: 9e15 }; c.sea.raid = null; c.rv = c.rv || {};
    for (const id in c.b) { c.b[id].promo = 0; c.b[id].wear = 0 } S = c; syncUnits();
  }
  const stockWorth = () => Object.keys(S.stock).reduce((a, g) => a + S.stock[g] * GOODS[g].p * .6, 0);
  /* everything owned, at a price nobody can write down to nothing */
  function worth() {
    const s = S.space, floor = PADS.slice(0, s.built).reduce((a, p) => a + p.cost, 0) + MODULES.slice(0, S.deep.st).reduce((a, m) => a + m[1], 0) + MARS.slice(0, S.mars.st).reduce((a, m) => a + m.cost, 0) + (s.lab ? LAB_COST : 0)
      + Object.keys(s.orb || {}).reduce((a, k) => a + ORB[k].base * (2.5 ** s.orb[k] - 1) / 1.5, 0) + satCount() * 6e8;
    const study = Object.keys(S.rd || {}).reduce((a, k) => a + RD[k].base * (3 ** S.rd[k] - 1) / 2, 0);
    const low = Object.keys(S.b).reduce((a, id) => a + Math.max(0, paid(id) * .5 - S.b[id].v), 0);
    return netWorth() + low + Math.max(0, floor * .9 - s.spent) + Math.max(0, study * .9 - (S.rdSpent || 0)) + SCANS.slice(0, S.sea.scan + 1).reduce((a, q) => a + q.cost, 0) + stockWorth() + S.orders.reduce((a, o) => a + o.pay, 0)
      + (s.m ? s.m.cost : 0);   // paid for and standing on the pad: it must not look like new money when it reaches orbit
  }
  /* the most it earns each second, sold at the best prices */
  function rate() {
    let r = bizIncome() + logiIncome() + shareValue() * DIV / 60;
    for (const id in S.b) { const b = S.b[id], K = KINDS[b.k]; if (K.cat === 'Industry') r += factoryRate(b.k, PLOT[id].map, b.l) * 1.25 * boostOf(b) * (K.dig ? 1 + .15 * orbLv('drill') : K.out === 'batt' || K.out === 'ev' ? 1 + .15 * orbLv('cell') : 1) * GOODS[K.out].p * 1.5 }
    if (S.maps.length > 1) r += Math.min(shipSlots() * stockCap() / 2 * 16e3 * .02, netWorth() * .05) / 45;   // buying in one city to sell in another
    return r;
  }
  const slackCap = (w: number, r: number) => 2e5 + .05 * w + 6000 * r;
  /* how fast buildings can pay for more buildings: quick when small, slow when large */
  function growth(w: number, r: number, top: number, secs: number) {
    const h = secs / 60; let got = 0; for (let i = 0; i < 60; i++) { got += 2.2 * r * h; r = Math.min(top, r * 2 ** (h / (900 * Math.max(1, (w + got) / 1e5) ** .3))) } return got;
  }
  /* projects that need time on the server's clock */
  function rushed(a: any, b: any, now: number, secs: number): string {
    const over = (from: number, to: number, end: number, ms: (i: number) => number) => { if (to <= from) return false; let need = 0; for (let i = from + (end ? 1 : 0); i < to; i++) need += ms(i) * .6; return (!!end && now < end - 6e4) || need / 1000 > secs + 60 };
    if (over(a.tower.lv, b.tower.lv, a.tower.end, i => towerTime(i))) return 'tower built too fast';
    if (over(a.deep.st, b.deep.st, a.deep.sb, i => MODULES[i][2] * HOUR)) return 'station built too fast';
    if (over(a.mars.st, b.mars.st, a.mars.end, i => MARS[i].h * HOUR)) return 'Mars reached too fast';
    return '';
  }
  const IMPORT = 5e6;
  const last = { grew: 0, room: 0 };
  return {
    last, IMPORT,
    /** prev and next are parsed saves; prev is null for a first save. Returns why it was refused, or the new bookkeeping. */
    check(prev: any, next: any, meta: GuardMeta | null, now: number): { why: string; meta?: GuardMeta; worth?: number; net?: number; score?: number; trusted?: boolean } {
      const was = S, off = CAL.off, clock_ = CLOCK.now, ready = CLOCK.ready;
      try {
        CAL.off = true; CLOCK.now = () => now; CLOCK.ready = true;
        const fill = (d: any) => { const f: any = fresh(); for (const k of ['veh', 'ships', 'cargo', 'set', 'space']) d[k] = { ...f[k], ...d[k] }; d.space.sats = { ...f.space.sats, ...d.space.sats }; return { ...f, ...d } };
        if (!next || typeof next !== 'object') return { why: 'broken save' };
        next = fill(next); const bad = shape(next, now); if (bad) return { why: bad };
        wear(next); const w1 = worth(), r1 = rate(), stock1 = stockWorth(), net = netWorth(), points = score();
        if (!prev) return { why: '', trusted: w1 <= IMPORT, worth: w1, net, score: points, meta: { slack: slackCap(w1, r1), t0: next.t, T0: now, at: now, worth: w1 } };
        prev = fill(prev); const m = meta || { slack: 0, t0: prev.t, T0: now - 36e5, at: now - 36e5, worth: 0 }, secs = Math.max(0, (now - m.at) / 1000);
        wear(prev); const w0 = worth(), r0 = Math.max(40, rate()), stock0 = stockWorth(), shares = shareValue(), net0 = netWorth();
        if (!meta) m.slack = slackCap(w0, r0);
        const again = next.t < prev.t; if (!again && next.t - m.t0 > (now - m.T0) / 1000 + 900) return { why: 'time ran too fast' };
        const slow = again ? '' : rushed(prev, next, now, secs); if (slow) return { why: slow };
        const active = again ? 0 : next.t - prev.t, idle = Math.min(7200, Math.max(0, secs - active)) * .5;
        let goals = 0; S = next; syncUnits(); if (!again) for (let i = prev.goal; i < Math.min(next.goal, GOALS.length); i++) { try { if ((GOALS[i][1] as any)()) goals += GOALS[i][2] as number } catch { } }
        const cap = slackCap(w0, r0), slack = Math.min(cap, m.slack + cap * secs / 28800);
        const room = growth(w0, r0, Math.max(r0, r1), Math.min(86400, active + idle)) + goals + Math.max(0, stock0 - stock1) * 1.8 + shares * Math.min(.8, .06 * (secs / 60 + 1)), grew = w1 - w0;
        last.grew = grew; last.room = room;
        /* each extra day of the steward costs a day's wage; ask for half, as the wage follows what the company is worth */
        const days = Math.floor((next.stew.until - Math.max(now, prev.stew.until)) / 864e5 + .01);
        if (days > 0 && days * Math.max(1e4, Math.min(net0, net) * 2e-4) > prev.cash + room + slack) return { why: 'steward not paid for' };
        if (grew > room + slack) return { why: 'money appeared from nowhere' };
        return { why: '', trusted: true, worth: w1, net, score: points, meta: { slack: Math.min(cap, slack - Math.max(0, grew - room)), t0: again ? next.t : m.t0, T0: again ? now : m.T0, at: now, worth: w1 } };
      } finally { S = was; CAL.off = off; CLOCK.now = clock_; CLOCK.ready = ready; syncUnits() }
    }
  };
})();
