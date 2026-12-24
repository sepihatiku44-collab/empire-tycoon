// Rules that must not break: old saves keep their lots, factories feed each other, trade pays.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
function game() {
  const ctx = vm.createContext({ Math, Date, JSON, console });
  const src = ['economy', 'trade', 'risk'].map(f => fs.readFileSync(path.join(root, 'build', f + '.js'), 'utf8')).join('\n');
  vm.runInContext(src + '\nglobalThis.g={stewStep,hireStew,stewWage,stewOn,minded,seaSpot,dropSpot,divert,divertCost,salvage,WHERE,shoreOf,isleDir,makeOffer,netOffer,etaFor,cargoBack,stepContracts,fuelSync,fuelLeft,refuel,joinSats,loseSat,stepSats,birdCount,dodge,SAT_LIFE,CLOCK,syncUnits,landing,DOCKS,dockUp,logiIncome,trimShips,goodsGroups,laneRisk,steer,steerCost,towerUp,towerStep,towerCost,MARS,marsLoad,marsGo,marsStep,marsShort,surveyAll,idleMines,rebuildAll,globalMul,stockCap,explore,exploreStep,exploreTime,known,survey,digStep,GRADES,buyLab,orbStudy,orbLv,missionCost,SATS,seaRisk,disStep,insure,prepare,douse,rebuild,rebuildCost,harm,warnTime,worthOn,A,SCANS,endRaid,raidOrder,buyScan,stepSea,fightOdds,units,MODULES,ROCKS,addModule,stationStep,moonGo,moonBack,probeGo,probeBack,deepMul,probeCost,moonCost,boostOf,prestige,canPrestige,prestigeCost,wagesDue,repairTotal,repairAll,upkeepStep,payWages,aucRoll,aucBid,dayStamp,awaySeconds,workLeft,CLOCK,CAL,CAL_DAILY,CAL_WEEKLY,calRoll,calOn,skipCost,finishNow,taxOf,taxStep,payTax,taxMul,TAX_PERIOD,TAX_GRACE,WALLET,builders,A,finishBuilds,freeBuilders,buildTime,incOf,upCost,priceOf,vacant,fits,plotOpen,PLOTS,buyShares,sellShares,bidTender,newTender,runAd,netWorth,bizIncome,sinkValue,factoryRate,rdCost,stockCap,shipSlots,KINDS,MAPS,PLOT,GOODS,fresh,tick,sendGoods,buyGoods,stepOrders,get S(){return S},set S(v){S=v}}', ctx);
  ctx.g.CAL.off = true;/* so tests do not depend on today's event */
  return ctx.g;
}
const lotsOf = g => Object.fromEntries(Object.values(g.PLOT).map(p => [p.id, [p.x, p.z, p.size, p.zone]]));

test('existing lots never move, so saved buildings stay put', () => {
  const file = path.join(__dirname, 'lots.json'), now = lotsOf(game());
  if (process.env.UPDATE_LOTS) fs.writeFileSync(file, JSON.stringify(now));
  for (const [id, lot] of Object.entries(JSON.parse(fs.readFileSync(file, 'utf8')))) assert.deepStrictEqual([...now[id]], lot, id);
});

test('a raw producer supplies a factory', () => {
  const g = game(), S = g.S;
  const [kind, def] = Object.entries(g.KINDS).find(([, k]) => k.cat === 'Industry' && k.in);
  const feeders = Object.keys(def.in).map(good => Object.entries(g.KINDS).find(([, k]) => k.out === good)[0]);
  const lots = Object.values(g.PLOT).filter(p => p.zone === 'F' && p.size === 2);
  [...feeders, ...feeders, ...feeders, kind].forEach((k, i) => { S.b[lots[i].id] = { k, l: 1, v: 0 } });
  for (let i = 0; i < 600; i++) g.tick(1, () => {});
  assert.ok(S.stock[def.out] > 0, `${def.out} was produced`);
});

test('a shipment takes goods now and pays on arrival', () => {
  const g = game(), S = g.S, cash = S.cash;
  S.stock.grain = 100;
  const q = g.sendGoods(1, 'grain');
  assert.ok(q > 0);
  assert.strictEqual(S.stock.grain, 100 - q);
  assert.strictEqual(S.cash, cash);
  g.stepOrders(1000);
  assert.ok(S.cash > cash);
  assert.strictEqual(S.orders.length, 0);
});

test('buying costs cash and fills storage', () => {
  const g = game(), S = g.S, cash = S.cash;
  assert.ok(g.buyGoods(1, 'grain') > 0);
  assert.ok(S.cash < cash && S.stock.grain > 0);
});

test('factories are run with the player\'s cash and stop without it', () => {
  const g = game(), S = g.S, farm = Object.values(g.PLOT).find(p => p.zone === 'F' && p.map === 1 && p.size === 1);
  S.b[farm.id] = { k: 'farm', l: 1, v: 0 };
  S.cash = 1000;
  g.tick(10, () => {});
  assert.ok(S.cash < 1000 && S.stock.grain > 0);
  S.cash = 0;
  const before = S.stock.grain;
  g.tick(10, () => {});
  assert.strictEqual(S.stock.grain, before);
  assert.strictEqual(S.cash, 0);
});

test('finished products reach states the player has not opened; raw goods do not', () => {
  const g = game(), S = g.S;
  S.stock.drone = 50; S.stock.grain = 50;
  assert.ok(g.sendGoods(3, 'drone') > 0);
  assert.strictEqual(g.sendGoods(3, 'grain'), 0);
});

test('drone and oil terminal recipes run', () => {
  const g = game(), S = g.S;
  S.cash = 1e9;
  Object.assign(S.stock, { plastic: 100, alum: 100, oil: 100 });
  const drone = Object.values(g.PLOT).find(p => p.zone === 'F' && p.size === 2), sea = Object.values(g.PLOT).find(p => p.zone === 'O');
  S.b[drone.id] = { k: 'dronef', l: 1, v: 0 };
  S.b[sea.id] = { k: 'oilgas', l: 1, v: 0 };
  g.tick(10, () => {});
  assert.ok(S.stock.drone > 0 && S.stock.fuel > 0);
});

test('there is only one headquarters lot', () => {
  assert.strictEqual(Object.values(game().PLOT).filter(p => p.zone === 'H').length, 1);
});

test('research changes factories and costs triple each level', () => {
  const g = game(), S = g.S;
  const base = [g.factoryRate('farm', 1, 1), g.rdCost('prod'), g.stockCap(), g.shipSlots()];
  S.rd = { prod: 1, store: 1, slot: 2 };
  assert.ok(g.factoryRate('farm', 1, 1) > base[0]);
  assert.strictEqual(g.rdCost('prod'), base[1] * 3);
  assert.ok(g.stockCap() > base[2]);
  assert.strictEqual(g.shipSlots(), base[3] + 2);
});

test('shares, tenders and adverts move cash the right way', () => {
  const g = game(), S = g.S;
  S.cash = 1e8;
  assert.strictEqual(g.buyShares('halcyon', 5000), 1000, 'capped per company');
  assert.ok(Math.abs(1e8 - S.cash - 1000 * 1000 * 1.02) < 1);
  assert.strictEqual(g.sellShares('halcyon', 5000), 1000);
  assert.ok(S.cash < 1e8, 'fees make an instant round trip lose money');
  assert.strictEqual(g.sellShares('halcyon', 1), 0);

  g.newTender();
  const cap = S.tender.cap, before = S.cash, worth = g.netWorth();
  assert.strictEqual(g.bidTender(1, 0), 'won');
  assert.strictEqual(S.cash, before - cap);
  assert.ok(Math.abs(g.netWorth() - worth) < 1, 'capital at work still counts');
  g.tick(181, () => {});
  assert.strictEqual(S.trophy.length, 1);
  assert.ok(S.cash > before);

  assert.ok(g.runAd());
  assert.ok(!g.runAd(), 'one campaign at a time');
});

test('two builders, and work takes effect only when its time is up', () => {
  const g = game(), S = g.S;
  S.cash = 1e6;
  const lots = g.PLOTS[1].filter(p => g.vacant(p) && g.plotOpen(p) && g.fits('shop1', p));
  assert.ok(g.A.buy(lots[0].id, 'shop1') && g.A.buy(lots[1].id, 'shop1'));
  assert.ok(!g.A.buy(lots[2].id, 'shop1'), 'both builders are busy');
  assert.strictEqual(g.incOf(lots[0].id), 0, 'nothing is earned while building');
  assert.strictEqual(g.finishBuilds().length, 0);
  for (const i of [0, 1]) S.b[lots[i].id].done = 1;
  assert.strictEqual(g.finishBuilds().length, 2);
  assert.ok(g.incOf(lots[0].id) > 0);
  assert.ok(g.A.up(lots[0].id));
  assert.strictEqual(S.b[lots[0].id].l, 1);
  assert.ok(!g.A.up(lots[0].id), 'already being upgraded');
  S.b[lots[0].id].done = 1;
  g.finishBuilds();
  assert.strictEqual(S.b[lots[0].id].l, 2);
  assert.ok(g.buildTime(1e12) === 8 * 3600 && g.buildTime(1) === 20);
});

test('finishing early and the third builder never touch the save', () => {
  const g = game(), S = g.S;
  S.cash = 1e6;
  const lot = g.PLOTS[1].find(p => g.vacant(p) && g.plotOpen(p) && g.fits('shop1', p));
  assert.ok(g.A.buy(lot.id, 'shop1'));
  S.b[lot.id].done = Date.now() + 901e3;
  assert.strictEqual(g.skipCost(lot.id), 4);
  g.finishNow(lot.id);
  assert.strictEqual(g.finishBuilds().length, 1);
  assert.strictEqual(g.builders(), 2);
  g.WALLET.builder = true;
  assert.strictEqual(g.builders(), 3);
  assert.ok(!('gems' in S), 'gems are not kept in the save');
  assert.strictEqual(S.cash, 1e6 - g.priceOf('shop1', 1), 'no cash changes hands');
});

test('the mayor taxes by band, every ten minutes, without stacking', () => {
  const g = game(), S = g.S, now = Date.now();
  assert.strictEqual(g.taxOf(1e6), 0);
  assert.ok(Math.abs(g.taxOf(5e8) - 134850) <= 1);
  assert.strictEqual(g.TAX_PERIOD, 6e5);
  S.cash = 5e8;
  assert.strictEqual(g.taxStep(now - 9 * g.TAX_PERIOD), 0, 'first day is free');
  const bill = g.taxStep(now);
  assert.ok(bill > 1.3e5);
  assert.strictEqual(g.taxStep(now + 5 * g.TAX_PERIOD), 0, 'bills do not stack');
  assert.strictEqual(S.tax.due, bill);
  S.tax.issued = now - g.TAX_GRACE - 1000;
  assert.strictEqual(g.taxMul(), .75);
  S.cash = 1000;
  assert.strictEqual(g.payTax(now), 1000);
  assert.strictEqual(S.cash, 0);
  S.cash = 1e9;
  g.payTax(now);
  assert.strictEqual(S.tax.due, 0);
  assert.strictEqual(g.taxMul(), 1, 'paid late: no bonus');
  S.donated = 1e9;
  S.tax.next = now - 1;
  const half = g.taxStep(now);
  assert.ok(half > 0 && half <= Math.ceil(g.taxOf(g.netWorth()) / 2), 'gifts take off at most half');
  g.payTax(now);
  assert.strictEqual(g.taxMul(), 1.05);
});

test('the calendar rotates daily and weekly events and counts from the start of each', () => {
  const g = game(), S = g.S, noon = Date.UTC(2026, 11, 24, 4);
  const d = g.CAL.day(noon);
  assert.strictEqual(new Set([...Array(10)].map((_, i) => g.CAL.daily(d + i))).size, 10);
  assert.strictEqual(new Set([...Array(5)].map((_, i) => g.CAL.weekly(g.CAL.week(noon) + i))).size, 5);
  assert.strictEqual(g.CAL.week(noon + 4 * 864e5), g.CAL.week(noon) + 1, 'weeks start on Monday');
  S.stats.trips = 7;
  g.calRoll(noon);
  assert.strictEqual(S.cal.base.trips, 7);
  S.cal.done = 1;
  g.calRoll(noon + 864e5);
  assert.strictEqual(S.cal.done, 0);
  assert.ok(S.cal.wbase.goal >= 5e4);
});

test('events follow the calendar clock, not the device, and pause without it', () => {
  const g = game(), S = g.S, server = Date.UTC(2026, 11, 24, 4);
  g.CAL.off = false;
  g.CLOCK.now = () => server;
  g.calRoll(g.CLOCK.now());
  assert.strictEqual(S.cal.d, g.CAL.day(server));
  assert.ok(g.calOn(g.CAL.daily(S.cal.d)));
  assert.strictEqual(g.CAL.day(Date.UTC(2026, 11, 24, 16)), S.cal.d + 1, 'a new day starts at midnight in Malaysia');
  g.CLOCK.ready = false;
  assert.ok(!g.calOn(g.CAL.daily(S.cal.d)));
});

test('construction follows the calendar clock and waits when there is none', () => {
  const g = game(), S = g.S, server = 1.8e12;
  g.CLOCK.now = () => server;
  S.cash = 1e6;
  const lot = g.PLOTS[1].find(p => g.vacant(p) && g.plotOpen(p) && g.fits('shop1', p));
  assert.ok(g.A.buy(lot.id, 'shop1'));
  const b = S.b[lot.id];
  assert.strictEqual(b.done, server + b.dur, 'ends on the server clock, whatever the device says');
  b.done = server + 1e12;
  g.finishBuilds();
  assert.strictEqual(b.done, server + 8 * 3600e3, 'never more than 8 hours away');
  g.CLOCK.ready = false;
  b.done = -5000;
  assert.strictEqual(g.finishBuilds().length, 0);
  assert.strictEqual(g.workLeft(lot.id), -1);
  g.CLOCK.ready = true;
  g.finishBuilds();
  assert.strictEqual(b.done, server + 5000, 'starts once the clock is back');
});

test('days and time away are counted on the calendar clock', () => {
  const g = game(), S = g.S, server = Date.UTC(2026, 11, 24, 4);
  g.CLOCK.now = () => server;
  assert.strictEqual(g.dayStamp(server), '2026-12-24');
  assert.strictEqual(g.dayStamp(server, -1), '2026-12-23');
  assert.strictEqual(g.dayStamp(Date.UTC(2026, 11, 24, 16)), '2026-12-25');
  S.seen = server - 600e3;
  S.saved = server - 9e9;
  assert.strictEqual(g.awaySeconds(), 600);
  S.seen = server + 600e3;
  assert.strictEqual(g.awaySeconds(), 0);
  g.CLOCK.ready = false;
  g.tick(5, null);
  assert.strictEqual(S.seen, server + 605e3);
});

test('prestige, wages, wear and the auction take money', () => {
  const g = game(), S = g.S;
  S.cash = 1e9;
  const lot = g.PLOTS[1].find(p => g.vacant(p) && g.plotOpen(p) && g.fits('shop1', p));
  assert.ok(g.A.buy(lot.id, 'shop1'));
  const b = S.b[lot.id];
  b.done = 1; g.finishBuilds();
  assert.ok(!g.canPrestige(lot.id), 'level 5 first');
  b.l = 5;
  const income = g.incOf(lot.id), cost = g.prestigeCost(lot.id), cash = S.cash;
  assert.ok(g.prestige(lot.id));
  assert.strictEqual(S.cash, cash - cost);
  b.done = 1; g.finishBuilds();
  assert.deepStrictEqual([b.l, b.p], [5, 1]);
  assert.ok(Math.abs(g.incOf(lot.id) / income - 1.15) < 1e-9);

  assert.strictEqual(g.upkeepStep(100), null, 'first day is free');
  const before = S.cash, r = g.upkeepStep(130);
  assert.ok(r.ok && before - S.cash === r.bill, 'one day of wages however long away');
  assert.strictEqual(b.wear, 50);
  assert.ok(g.repairTotal() > 0 && g.repairAll() === 1 && g.repairTotal() === 0);
  S.cash = 0; g.upkeepStep(131);
  assert.ok(S.up.owed > 0);
  S.cash = 1e9;
  assert.ok(g.payWages() && S.up.owed === 0);

  g.aucRoll(5);
  S.cash = 0;
  assert.strictEqual(g.aucBid(), '');
  assert.strictEqual(S.cash, 0);
  S.cash = 1e12;
  let out = '';
  for (let i = 0; i < 40 && out !== 'won'; i++) out = g.aucBid();
  assert.strictEqual(out, 'won');
  assert.strictEqual(S.trophies.length, 1);
  assert.strictEqual(S.cash, 1e12 - S.auc.price, 'only the winning bid is paid');
  assert.strictEqual(g.aucBid(), '');
});

test('deep space: station adds income, moon gives a day of bonus, the probe pays by its roll', () => {
  const g = game(), S = g.S; S.hq = 4; S.space.built = 3; S.cash = 1e12; g.CLOCK.ready = true;
  let t = 1e12; g.CLOCK.now = () => t;
  assert.ok(g.addModule()); assert.ok(!g.addModule(), 'one at a time');
  assert.ok(!g.stationStep()); t += 36e5; assert.ok(g.stationStep()); assert.strictEqual(S.deep.st, 1);
  assert.ok(Math.abs(g.deepMul() - 1.03) < 1e-9);
  assert.ok(g.moonGo()); assert.ok(!g.moonBack()); t += 4 * 36e5; assert.ok(g.moonBack());
  assert.ok(Math.abs(g.deepMul() - 1.03 * 1.15) < 1e-9);
  assert.ok(!g.moonGo(), 'not while the bonus is fresh'); t += 25 * 36e5; assert.ok(Math.abs(g.deepMul() - 1.03) < 1e-9);
  const cost = g.probeCost(), had = S.cash; assert.ok(g.probeGo(.999)); assert.strictEqual(S.deep.ast.i, 3);
  assert.strictEqual(g.probeBack(), null); t += 2 * 36e5; assert.strictEqual(g.probeBack().got, cost * 4); assert.strictEqual(S.cash, had + cost * 3);
  const back = g.ROCKS.reduce((a, r) => a + r[0] * r[1], 0); assert.ok(back < 1, 'the probe is not a money printer');
  assert.ok(Math.abs(g.ROCKS.reduce((a, r) => a + r[0], 0) - 1) < 1e-9);
});

test('pirates stop unwatched shipments; ransom, fight, ignoring and scanners each do what they say', () => {
  const g = game(), S = g.S; S.cash = 1e9; S.maps = [1, 2]; S.t = 10;
  const ship = luck => { S.stock.grain = 40; assert.ok(g.sendGoods(2, 'grain', 1, luck) > 0); return S.orders[S.orders.length - 1] };
  assert.ok(!ship(0).at && !ship(0).at, 'the first two always get through'); S.orders = [];
  const go = () => { S.orders = []; const o = ship(.01); assert.ok(o.at); for (let i = 0; i < 40 && !S.sea.raid; i++) g.stepOrders(1); assert.ok(o.held && S.sea.raid); return o };
  let o = go(); const left = o.left; g.stepOrders(1); assert.strictEqual(o.left, left, 'a stopped ship does not move');
  let p = o.pay, c = S.cash, r = S.sea.raid; g.endRaid('pay'); assert.strictEqual(S.cash, c - r.ransom); assert.strictEqual(o.pay, p); assert.ok(!o.held);
  o = go(); p = o.pay; g.endRaid('ignore'); assert.ok(Math.abs(o.pay - p / 2) <= 1);
  o = go(); g.endRaid('fight', 0); assert.ok(S.orders.includes(o)); o = go(); g.endRaid('fight', .99); assert.strictEqual(S.orders.length, 0);
  o = go(); g.stepOrders(600); assert.strictEqual(S.sea.raid, null, 'time away settles it');
  while (g.buyScan()); assert.strictEqual(S.sea.scan, 3); S.orders = []; assert.ok(!ship(0).at, 'full watch stops every raid');
});

test('mines need a survey, dig their deposit out and stop', () => {
  const g = game(), S = g.S; S.cash = 1e9; S.maps = [1, 9]; const p = g.PLOTS[9].find(p => p.zone === 'F' && p.size === 1);
  S.b[p.id] = { k: 'digcu', l: 1, v: 4e4 }; g.tick(1); assert.ok(!S.stock.copper, 'nothing before a survey');
  assert.ok(g.survey(p.id, .5)); assert.ok(!g.survey(p.id, .5), 'one crew at a time'); S.t += 61; assert.strictEqual(g.digStep().length, 1); assert.strictEqual(S.b[p.id].dep.g, 1);
  g.tick(10); assert.ok(S.stock.copper > 0); const d = S.b[p.id].dep; assert.ok(d.left < d.total); d.left = .001; g.tick(5); assert.strictEqual(d.left, 0);
  const had = S.stock.copper; g.tick(5); assert.strictEqual(S.stock.copper, had, 'an empty pit makes nothing'); assert.ok(g.survey(p.id, 0));
  assert.strictEqual(g.PLOTS[11].filter(p => g.fits('rig', p)).length, 6);
});

test('disasters come every 10 to 15 minutes, take little, insure and rebuild; research and satellites help', () => {
  const g = game(), S = g.S; S.cash = 1e12; S.hq = 4; S.dist = ['A', 'B', 'C']; g.CLOCK.ready = true; let seed = 7; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const lots = g.PLOTS[1].filter(p => g.fits('shop1', p)).slice(0, 40); const fill = () => lots.forEach(p => S.b[p.id] = { k: 'shop1', l: 3, v: 1e5 });
  g.disStep(rand); const first = S.dis.next - S.t; assert.ok(first >= 600 && first <= 900); S.t = S.dis.next; assert.strictEqual(g.disStep(rand), null, 'too small to be hit');
  fill(); let worst = 0, hits = 0, last = S.t;
  for (let i = 0; i < 60; i++) { S.t = S.dis.next; assert.strictEqual(g.disStep(rand), 'warn'); const gap = S.dis.next - S.t; assert.ok(gap >= 600 && gap <= 900); assert.ok(S.dis.now.at - S.t >= 60);
    let r = null; while (S.dis.now) { S.t = S.dis.now.at; r = g.disStep(rand) } worst = Math.max(worst, r.fell.length); hits += r.fell.length; assert.ok(r.fell.length <= 3); fill() }
  assert.ok(hits > 20 && worst <= 3);
  assert.ok(g.insure()); S.t = S.dis.next; g.disStep(rand); S.dis.now.k = 'fire'; S.t = S.dis.now.at; g.disStep(rand); const id = S.dis.now.fire, c = S.cash; S.t = S.dis.now.at; const r = g.disStep(rand); assert.deepStrictEqual([...r.fell], [id]); assert.strictEqual(S.cash, c + 7e4);
  const q = S.dis.lost[0], cost = g.rebuildCost(q); assert.ok(cost > 7e4, 'insurance never makes a profit'); assert.ok(g.rebuild(0)); assert.strictEqual(S.b[id].l, 3);
  const base = g.missionCost('com'), h = g.harm(), sea = g.seaRisk(); S.space.built = 3; assert.ok(g.buyLab()); assert.ok(g.orbStudy('engine') && g.orbStudy('frame') && g.orbStudy('radar')); assert.ok(g.missionCost('com') < base && g.harm() < h); assert.strictEqual(g.warnTime(), 75);
  S.space.sats.sea = 1; assert.ok(g.seaRisk() < sea); assert.ok(g.missionCost('met') < g.missionCost('com'));
});

test('unknown islands need an expedition before they can be opened', () => {
  const g = game(), S = g.S; S.cash = 1e12; S.hq = 4; g.CLOCK.ready = true; let t = 1e12; g.CLOCK.now = () => t;
  assert.ok(!g.known(12) && !g.A.map(12), 'hidden'); assert.ok(g.explore(12)); assert.ok(!g.explore(13), 'one ship');
  assert.strictEqual(g.exploreStep(), 0); t += g.exploreTime(12); assert.strictEqual(g.exploreStep(), 12); assert.ok(g.known(12) && g.A.map(12));
  for (const [m, k] of [[12, 'digco'], [13, 'digba'], [14, 'digau'], [15, 'digre'], [16, 'digdi']]) { assert.ok(g.PLOTS[m].filter(p => g.fits(k, p)).length >= 12, k); assert.ok(g.PLOTS[m].some(p => p.zone === 'P')) }
  for (const k in g.KINDS) for (const q of Object.keys(g.KINDS[k].in || {})) assert.ok(g.GOODS[q], q);
});

test('aluminium feeds the drone and electric car plants, and both still add value', () => {
  const g = game(), S = g.S; S.cash = 1e9;
  for (const k of ['dronef', 'evf']) { const K = g.KINDS[k]; assert.ok(K.in.alum); const cost = Object.entries(K.in).reduce((a, [q, n]) => a + n * g.GOODS[q].p, 0); assert.ok(cost < g.GOODS[K.out].p * .7, k) }
  const p = g.PLOTS[1].find(p => g.fits('dronef', p)); S.b[p.id] = { k: 'dronef', l: 1, v: 6e5 }; S.stock.plastic = 20; g.tick(5); assert.ok(!S.stock.drone);
  S.autoBuy = { alum: true }; g.tick(5); assert.ok(S.stock.drone > 0, 'buys aluminium by itself');
});

test('Rocket HQ floors, Mars stages and the command centre', () => {
  const g = game(), S = g.S; S.cash = 1e14; S.hq = 4; S.space.built = 3; S.deep.st = 3; S.maps = [1, 5, 9]; g.CLOCK.ready = true; let t = 1e12; g.CLOCK.now = () => t;
  const m0 = g.globalMul(); for (let i = 0; i < 5; i++) { assert.ok(g.towerUp()); assert.ok(!g.towerUp()); t += 1e9; assert.ok(g.towerStep()) } assert.ok(!g.towerUp()); assert.ok(Math.abs(g.globalMul() / m0 - 1.25) < 1e-9);
  for (const s of g.MARS) { for (const k in s.need) assert.ok(s.need[k] <= g.stockCap(), k + ' fits in storage'); S.stock = {}; assert.ok(!g.marsGo()); for (const k in s.need) S.stock[k] = s.need[k] / 2; g.marsLoad(); assert.ok(g.marsShort().length); for (const k in s.need) S.stock[k] = s.need[k]; g.marsLoad(); assert.strictEqual(g.marsShort().length, 0); assert.ok(g.marsGo()); assert.ok(!g.marsStep()); t += 1e9; assert.ok(g.marsStep()) }
  assert.strictEqual(S.mars.st, 6); assert.ok(!g.marsGo());
  g.PLOTS[9].filter(p => p.zone === 'F' && p.size === 1).slice(0, 3).forEach(p => S.b[p.id] = { k: 'digcu', l: 1, v: 1e5 }); assert.strictEqual(g.surveyAll(), 3); assert.strictEqual(g.idleMines().length, 0);
  const p = g.PLOTS[1].find(p => p.zone === 'C' && p.size === 1); S.dis.lost = [{ id: p.id, k: 'shop1', l: 2, v: 1e4 }]; assert.strictEqual(g.rebuildAll().length, 1); assert.strictEqual(S.dis.lost.length, 0);
});

test('the server guard lets honest play through and turns cheats away', () => {
  const ctx = vm.createContext({ Math, Date, JSON, console });
  vm.runInContext(['economy', 'trade', 'risk', 'guard'].map(f => fs.readFileSync(path.join(root, 'build', f + '.js'), 'utf8')).join('\n') + '\nglobalThis.q={GUARD,fresh,PLOTS,fits,GOODS}', ctx);
  const q = ctx.q, T = 1.8e12, copy = o => JSON.parse(JSON.stringify(o)), min = 6e4;
  const base = copy(q.fresh()); base.started = true; base.t = 3000; base.cash = 1e6; const lots = q.PLOTS[1].filter(p => q.fits('shop1', p)).slice(0, 10); lots.forEach(p => base.b[p.id] = { k: 'shop1', l: 2, v: 12e3 });
  const first = q.GUARD.check(null, copy(base), null, T); assert.strictEqual(first.why, ''); assert.ok(first.trusted);
  const step = (f, dt = 60, gone = min) => { const n = copy(base); n.t += dt; f(n); return q.GUARD.check(copy(base), n, first.meta, T + gone).why };
  assert.strictEqual(step(n => n.cash += 2000), ''); assert.strictEqual(step(n => { n.cash -= 5e5; delete n.b[lots[0].id] }), '', 'losing money is always fine');
  const cheats = {
    cash: n => n.cash += 1e8, trillion: n => n.cash = 1e13, 'free tower': n => { const p = q.PLOTS[1].find(p => q.fits('mall', p)); for (const p of q.PLOTS[1].filter(p => q.fits('mall', p))) n.b[p.id] = { k: 'mall', l: 5, v: 0 } },
    'free levels': n => lots.forEach(p => n.b[p.id].l = 5) || (n.cash += 1e7), hq: n => n.hq = 4, islands: n => n.maps = [1, 2, 3, 4, 5], 'level 9': n => n.b[lots[0].id].l = 9, 'made-up building': n => n.b['1:0'] = { k: 'palace', l: 1, v: 1 },
    'infinite cash': n => n.cash = null, stock: n => n.stock.jewel = 1e6, shares: n => n.port = { titan: { q: 9e9, cost: 0 } }, 'share price': n => n.mkt = { titan: [9e9] }, mars: n => { n.hq = 4; n.mars.st = 6 }, order: n => n.orders = [{ g: 'grain', m: 2, q: 1, pay: 1e12, left: 1, total: 20 }], research: n => n.rd = { brand: 99 },
    'free launches': n => n.space.re = 50, 'joined without three': n => n.space.big = { com: 1 }, 'endless fuel': n => { n.space.sats.com = 1; n.space.fuel = { com: [T * 5] } }, wreckage: n => n.space.junk = [{ k: 'com', u: [0, 1, 0], m: 1, val: 1e17, left: 9, trip: 1 }],
    'steward for ever': n => n.stew.until = 4e12, 'steward not paid for': n => n.stew.until = T + 200 * 864e5, contract: n => n.con = { who: 'x', c: 'food', q: 1, got: 0, pay: 1, time: 1e6, end: 1e6 }
  };
  for (const k in cheats) assert.notStrictEqual(step(cheats[k]), '', k);
  const fair = {
    'paid steward': n => { n.stew.until = T + 3 * 864e5; n.cash -= 6e4 }, booster: n => n.space.re = 2, contract: n => n.con = { who: 'x', c: 'food', q: 5, got: 1, pay: 900, time: 240, end: n.t + 240, back: { truck: 'food' } },
    'broken-up large satellite': n => { n.space.fuel = { com: [T + 10 * 24 * 36e5, 0] } }, 'wreckage at sea': n => n.space.junk = [{ k: 'met', u: [0, 1, 0], m: 1, val: 3e8, left: 1800, trip: 180 }], 'an older save': n => { delete n.stew; delete n.space.junk; delete n.space.big; delete n.space.fuel }
  };
  for (const k in fair) assert.strictEqual(step(fair[k]), '', k);
  /* a save made while the rocket waits on the pad, then one after it has reached orbit */
  const pad = copy(base); pad.hq = 4; pad.cash = 1e10; pad.space.built = 3; pad.space.spent = 45e8; const m0 = q.GUARD.check(null, copy(pad), null, T).meta;
  const wait = copy(pad); wait.t += 60; wait.cash -= 2e9; wait.space.m = { k: 'com', ready: wait.t + 30, cost: 2e9 }; const r1 = q.GUARD.check(copy(pad), copy(wait), m0, T + min); assert.strictEqual(r1.why, '');
  const up = copy(wait); up.t += 60; up.space.m = null; up.space.sats.com = 1; up.space.spent += 2e9; assert.strictEqual(q.GUARD.check(copy(wait), up, r1.meta, T + 2 * min).why, '', 'a launch is not new money');
  const lie = copy(wait); lie.t += 60; lie.space.m.cost = 1e15; assert.notStrictEqual(q.GUARD.check(copy(wait), lie, r1.meta, T + 2 * min).why, '', 'nor can its price be made up');
  assert.strictEqual(step(() => {}, 5000), 'time ran too fast'); 
  let drip = copy(base), meta = first.meta, t = T; for (let i = 0; i < 60; i++) { t += min; const n = copy(drip); n.t += 60; n.cash += 1.5e5; const r = q.GUARD.check(copy(drip), n, meta, t); if (!r.why) { drip = n; meta = r.meta } } assert.ok(drip.cash < base.cash + 2e6, 'dripping money in does not work either: ' + drip.cash);
  const rich = copy(base); rich.cash = 9e9; assert.strictEqual(q.GUARD.check(null, rich, null, T).trusted, false, 'a rich guest save is kept but not trusted');
});

test('a watching satellite guards one island, costs money and stays off the others', () => {
  const g = game(), S = g.S; S.cash = 1e9; S.maps = [1, 2, 3]; assert.ok(!g.steer('scan0', 2), 'no satellite yet'); g.buyScan(); const r = g.laneRisk(1, 2), c = S.cash, cost = g.steerCost();
  assert.ok(!g.steer('com0', 2) && !g.steer('scan0', 7)); assert.ok(g.steer('scan0', 2)); assert.strictEqual(S.cash, c - cost); assert.strictEqual(g.laneRisk(1, 2), r / 2); assert.strictEqual(g.laneRisk(1, 3), r);
  assert.ok(!g.steer('scan0', 2), 'already there'); g.steer('scan0', 0); assert.strictEqual(g.laneRisk(1, 2), r); assert.strictEqual(S.cash, c - cost);
});

test('auto-sell and auto-buy work at once, also with little stock or no factory', () => {
  const g = game(), S = g.S; S.cash = 1e6; S.stock.grain = 10; let c = S.cash; S.autoSell.grain = true; g.tick(1); assert.strictEqual(S.stock.grain, 0); assert.ok(Math.abs(S.cash - c - 10 * g.GOODS.grain.p * .75) < 1, 'sold without a farm');
  const p = g.PLOTS[1].find(p => g.fits('foodp', p)); S.b[p.id] = { k: 'foodp', l: 1, v: 1e5 }; S.stock.grain = 5; g.tick(.1); assert.ok(S.stock.grain > 4, 'kept for the factory');
  S.stock.grain = 0; S.autoSell = {}; S.autoBuy.grain = true; g.tick(1); assert.ok(S.stock.grain > 0 && S.stock.food > 0, 'shelf is stocked and the factory runs');
  S.cash = 0; S.stock.grain = 0; g.tick(1); assert.ok(S.cash >= 0);
});

test('the market lists every good exactly once', () => {
  const g = game(), l = g.goodsGroups().flatMap(q => q[1]); assert.strictEqual(l.length, Object.keys(g.GOODS).length); assert.strictEqual(new Set(l).size, l.length);
});

test('five ships of each kind at most; extra ones in an old save are paid back', () => {
  const g = game(), S = g.S; S.cash = 1e9; S.ships.mega = 66; S.ships.freight = 7; const w = g.netWorth ? g.netWorth() : 0, c = S.cash, r = g.trimShips(S);
  assert.strictEqual(S.ships.mega, 5); assert.strictEqual(S.ships.freight, 5); assert.strictEqual(r.n, 63); assert.strictEqual(S.cash - c, 61 * 4e7 + 2 * 4e6); if (w) assert.strictEqual(g.netWorth(), w); assert.strictEqual(g.trimShips(S).n, 0);
});

test('docks: each level costs money, needs its headquarters and makes ships earn more', () => {
  const g = game(), S = g.S; S.cash = 1e12; S.ships.mega = 5; assert.strictEqual(S.dock, 1); assert.ok(!g.dockUp(), 'needs a Corporate HQ'); S.hq = 4; let was = g.logiIncome(); const first = was;
  for (let l = 1; l < 5; l++) { const c = S.cash; assert.ok(g.dockUp()); assert.strictEqual(c - S.cash, g.DOCKS[l].cost); assert.ok(g.logiIncome() > was); was = g.logiIncome() } assert.ok(!g.dockUp()); assert.ok(Math.abs(was / first - 1.8 * 1.4) < 1e-9);
});

test('boosters that land make the next launch cheaper, once', () => {
  const g = game(), S = g.S; S.cash = 1e12; S.hq = 4; S.space.built = 3; assert.deepEqual([...g.landing(0, .99)], [true, false]);
  assert.ok(g.A.load('com')); S.space.m.land = [true, true]; S.t += 60; g.A.orbit(); const full = (S.space.re = 0, g.missionCost('nav')); S.space.re = 2; const c = g.missionCost('nav'); assert.ok(Math.abs(c / full - .8) < 1e-6);
  const cash = S.cash; g.A.load('nav'); assert.strictEqual(cash - S.cash, c); assert.strictEqual(S.space.re, 0); S.space.m.land = [false, true]; S.t += 60; g.A.orbit(); assert.strictEqual(S.space.re, 1);
});

test('contracts never cost money, the forecast is exact and the fleet goes back to its old cargo', () => {
  const g = game(), S = g.S; S.cash = 1e9; S.hq = 4; S.maps = [1, 2, 3]; S.ships.mega = 2; S.trains = 1; S.veh.van = 6; for (const m in S.cargo) S.cargo[m] = 'food'; g.syncUnits();
  for (let i = 0; i < 60; i++) assert.ok(g.netOffer(g.makeOffer(i)) > 0); S.offers = [g.makeOffer(0)]; const was = { ...S.cargo }; assert.ok(g.A.take(S.offers[0].id)); const eta = g.etaFor(S.con.q, S.con.c); let t = 0; while (S.con.got < S.con.q && t < 400) { g.tick(.1); t += .1 } assert.ok(Math.abs(t - eta) < .3, t + ' vs ' + eta);
  S.con.back = { truck: 'cons', train: 'cons', ship: 'cons' }; S.cargo.ship = 'elec'; const c = S.con.c, open_ = { ...S.cargo }; g.stepContracts(); assert.strictEqual(S.con, null); assert.strictEqual(S.cargo.ship, 'elec', 'a change made by hand stays');
});
test('satellites run dry, can be saved, joined, dodged and lost', () => {
  const g = game(), S = g.S; let now = 1e12; g.CLOCK.now = () => now; g.CLOCK.ready = true; S.cash = 1e12; S.hq = 4; S.space.built = 3; S.space.sats.com = 3; S.space.sats.sea = 2; S.space.next = 1e9; assert.strictEqual(g.stepSats(.1), null); assert.strictEqual(S.space.fuel.com.length, 3); assert.ok(g.fuelLeft('com', 0) > .85);
  now += g.SAT_LIFE * 1.1; let e = g.stepSats(.1); assert.strictEqual(e.t, 'fall'); assert.strictEqual(g.stepSats(4e5), null, 'nothing is lost while away'); assert.ok(g.refuel(e.k, e.i)); assert.strictEqual(S.space.fall, null); assert.ok(g.fuelLeft(e.k, e.i) > .99);
  e = g.stepSats(.1); assert.strictEqual(e.t, 'fall'); const n = S.space.sats[e.k]; let r = null; for (let i = 0; i < 700 && !r; i++) r = g.stepSats(1); assert.strictEqual(r.t, 'burn'); assert.ok(S.space.drop); assert.strictEqual(S.space.sats[e.k], n - 1);
  S.space.fall = null; S.space.sats.com = 3; for (const k in S.space.fuel) S.space.fuel[k] = []; g.fuelSync(); assert.ok(g.joinSats('com')); assert.strictEqual(g.birdCount('com'), 1); assert.strictEqual(S.space.sats.com, 3); g.loseSat('com', 0); assert.strictEqual(S.space.sats.com, 2); assert.strictEqual(g.birdCount('com'), 2);
  S.space.drop = null; S.space.next = 1; S.t = 5; e = g.stepSats(.1, () => .1); assert.strictEqual(e.t, 'rock'); assert.ok(g.dodge()); assert.strictEqual(S.space.rock, null); S.space.next = 1; g.stepSats(.1, () => .1); r = null; for (let i = 0; i < 200 && !r; i++) r = g.stepSats(1, () => .1); assert.strictEqual(r.t, 'hit');
});

test('wreckage lands in open water or, rarely, on a building; it can be pushed away, fetched or insured', () => {
  const g = game(), S = g.S; g.CLOCK.ready = true; S.cash = 1e12; S.maps = Object.keys(g.MAPS).map(Number); const far = (u, m) => { const q = g.isleDir(m); return Math.acos(Math.min(1, u[0] * q[0] + u[1] * q[1] + u[2] * q[2])) - g.shoreOf(m) };
  for (let i = 0; i < 400; i++) { const s = g.seaSpot(); assert.ok(Math.abs(Math.hypot(...s.u) - 1) < 1e-6); for (const m in g.WHERE) assert.ok(far(s.u, +m) > .05, 'clear of island ' + m) }
  const l = g.PLOTS[1].filter(p => g.fits('shop1', p)).slice(0, 6); for (const p of l) S.b[p.id] = { k: 'shop1', l: 1, v: 1e5 }; let city = 0; for (let i = 0; i < 3000; i++) if (g.dropSpot().id) city++; assert.ok(city > 200 && city < 420, city + ' of 3000');
  S.space.next = 1e9; S.space.drop = { k: 'com', left: 40, to: g.dropSpot(() => 0) }; assert.ok(S.space.drop.to.id); const id = S.space.drop.to.id, c = S.cash, cost = g.divertCost(); assert.ok(g.divert()); assert.strictEqual(S.cash, c - cost); assert.ok(!S.space.drop.to.id && !g.divert());
  let r = null; for (let i = 0; i < 60 && !r; i++) r = g.stepSats(1); assert.strictEqual(r.t, 'sea'); assert.strictEqual(S.space.junk.length, 1); assert.ok(!g.salvage(0), 'needs a ship'); S.ships.feeder = 1; assert.ok(g.salvage(0)); const b = S.cash, val = S.space.junk[0].val; r = g.stepSats(500); assert.strictEqual(r.t, 'salvage'); assert.strictEqual(S.cash, b + val);
  for (const [ins, wear] of [[0, 50], [1, 15]]) { S.dis.ins = ins ? g.CLOCK.now() + 1e6 : 0; delete S.b[id].wear; S.space.drop = { k: 'com', left: 1, to: { m: 1, u: [0, 0, 1], id } }; r = g.stepSats(2); assert.strictEqual(r.t, 'city'); assert.strictEqual(S.b[id].wear, wear) }
});

test('the steward does the chosen jobs, keeps within a tenth of the cash and only while hired', () => {
  const g = game(), S = g.S; let now = 1e12; g.CLOCK.now = () => now; g.CLOCK.ready = true; S.cash = 1e11; S.hq = 4; S.maps = [1, 2]; S.space.sats.com = 1; S.space.next = 1e9; g.fuelSync(); S.space.fuel.com[0] = now + 1e6;
  assert.strictEqual(g.stewStep(), null); assert.ok(g.hireStew() && g.stewOn()); assert.match(g.stewStep().d, /Refuelled/); assert.ok(g.fuelLeft('com', 0) > .99);
  S.space.rock = { k: 'com', i: 0, left: 50, total: 90 }; S.stew.on.rock = 0; assert.strictEqual(g.stewStep(), null); assert.ok(S.space.rock); S.stew.on.rock = 1; const c = S.cash; assert.match(g.stewStep().d, /meteor/); assert.ok(!S.space.rock && S.stew.log[0].c === c - S.cash);
  S.space.rock = { k: 'com', i: 0, left: 50, total: 90 }; S.cash = 1e9; assert.strictEqual(g.stewStep(), null, 'too dear'); assert.ok(S.space.rock); S.cash = 1e11; now += 9e7; assert.strictEqual(g.stewStep(), null, 'gone home');
});
