const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync('src/page.html', 'utf8');
const game = fs.readFileSync('src/game.ts', 'utf8');

test('mobile sheet body does not permit accidental horizontal panning', () => {
  assert.match(html, /#body\{[^}]*overflow-x:hidden/);
  assert.match(html, /#body\{[^}]*max-width:100%/);
});

test('trade cards, action buttons and long headings remain inside mobile sheet width', () => {
  assert.match(html, /\.good\{[^}]*max-width:100%/);
  assert.match(html, /#body>\.good>\.b\{[^}]*width:100%/);
  assert.match(html, /\.good \.top\{[^}]*flex-wrap:wrap/);
  assert.match(html, /\.sws\{[^}]*flex-wrap:wrap/);
});

test('only intended trade tab strip can independently scroll horizontally', () => {
  assert.match(html, /\.tabs\{[^}]*overflow-x:auto/);
  assert.match(html, /\.tabs\{[^}]*max-width:100%/);
});

test('rendering trade resets horizontal scroll without affecting vertical position', () => {
  assert.match(game, /b\.scrollTop=y;if\(ui\.v==='trade'\)b\.scrollLeft=0/);
});
