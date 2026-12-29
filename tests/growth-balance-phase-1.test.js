// Growth-balance regression: preserve the current economy while measuring its progression.
// These checks deliberately do not mutate player saves, gems, or pricing.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const economy = fs.readFileSync('src/economy.ts', 'utf8');
const upgrades = fs.readFileSync('src/upgrades.ts', 'utf8');
const levelAtWorth = worth => Math.max(1, 1 + Math.floor(Math.log2(Math.max(1, worth / 25000)) * 2));
const payback = (cost, extraIncomePerSecond, constructionSeconds) =>
  extraIncomePerSecond > 0 ? constructionSeconds + cost / extraIncomePerSecond : Infinity;

test('growth curve remains monotonic and every doubling adds two levels', () => {
  const worths = [25000, 50000, 100000, 200000, 400000, 800000, 1600000, 3200000];
  assert.deepEqual(worths.map(levelAtWorth), [1, 3, 5, 7, 9, 11, 13, 15]);
  assert.match(economy, /const level=\(\)=>Math\.max\(1,1\+Math\.floor\(Math\.log2\(Math\.max\(1,netWorth\(\)\/25e3\)\)\*2\)\)/);
});

test('upgrade recommendation includes time before extra income starts', () => {
  assert.equal(payback(12000, 20, 180), 780);
  assert.equal(payback(12000, 0, 180), Infinity);
  assert.ok(payback(12000, 20, 180) > payback(12000, 20, 0));
  assert.match(upgrades, /function upgradePaybackSeconds\(id: string\)/);
  assert.match(upgrades, /return buildTime\(cost\) \+ cost \/ gain/);
  assert.match(upgrades, /upgradePaybackSeconds\(i\)/);
});

test('fleet cap and legacy save policy remain explicit', () => {
  assert.match(economy, /const FLEET_MAX=10/);
  assert.match(economy, /function trimShips\(_d:any\)\{return\{n:0,back:0\}\}/);
  assert.match(economy, /up to 10 ships total across all types/);
});

test('base upgrade multipliers remain unchanged during advisory-only balance phase', () => {
  assert.match(economy, /const INC=\[1,2,3\.5,6,10\], UPC=\[1\.4,3\.2,7,16\]/);
  assert.match(economy, /const PAYBACK=1200, FLEET_PACE=1\/20/);
});
