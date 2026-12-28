const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const css = fs.readFileSync('src/page.html','utf8');
const game = fs.readFileSync('src/game.ts','utf8');

test('mobile sheet is sized to dynamic viewport and home indicator safe area', () => {
  assert.match(css, /#panel,#panel\.short\{bottom:calc\(82px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(css, /#panel\.full,#panel\.short\.full\{height:calc\(100dvh/);
  assert.match(css, /#nav\{bottom:calc\(8px \+ env\(safe-area-inset-bottom\)\)/);
});
test('mobile footer and body allow readable and reachable controls',()=>{
  assert.match(css, /#foot\{flex:0 0 auto;min-width:0;flex-wrap:wrap\}/);
  assert.match(css, /#foot button\{min-width:0;white-space:normal;overflow-wrap:anywhere\}/);
  assert.match(css, /#body\{-webkit-overflow-scrolling:touch;overflow-wrap:break-word\}/);
});
test('weekly button is not floating over the start or an opened panel',()=>{
  assert.match(css, /body\.paneled #et-weekly,body:has\(#start:not\(\[hidden\]\)\) #et-weekly\{display:none\}/);
});
test('sheet cancellation resets transform without closing the panel',()=>{
  assert.match(game, /const finish=\(e:PointerEvent,cancelled:boolean\)=>/);
  assert.match(game, /if\(!cancelled\)\{/);
  assert.match(game, /pointercancel',e=>finish\(e,true\)/);
  assert.match(game, /lostpointercapture',e=>finish\(e,true\)/);
});
test('sheet ignores pointer moves by another finger',()=>{
  assert.match(game, /e\.pointerId!==activePointer/);
  assert.match(game, /!e\.isPrimary/);
});
