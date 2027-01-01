const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const game = fs.readFileSync('src/game.ts', 'utf8');
const page = fs.readFileSync('src/page.html', 'utf8');
test('HQ celebration is gated by successful upgrade', () => {
  assert.match(game, /hqup:\(\)=>\{[^\n]*if\(A\.hq\(\)\)\{[^\n]*hqUpgradeCelebration\(HQS\[S\.hq\]\.n\)/);
  assert.match(game, /else short\(c\)/);
});
test('HQ upgrade effect is temporary and does not write save state', () => {
  const vfx = game.slice(game.indexOf('function hqUpgradeCelebration('), game.indexOf('function showcase()'));
  assert.match(vfx, /setTimeout\(/);
  assert.match(vfx, /layer\.remove\(\)/);
  assert.doesNotMatch(vfx, /\bsave\(|\bCLOUD\.|S\.hq\s*=/);
  assert.match(vfx, /title\.textContent = name/);
});
test('Mobile-safe effects honor reduced motion', () => {
  assert.match(page, /\.hq-vfx-sweep/);
  assert.match(page, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(page, /pointer-events:none/);
});
