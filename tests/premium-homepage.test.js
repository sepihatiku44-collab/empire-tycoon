const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const page=fs.readFileSync('src/page.html','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
test('premium homepage has accessible cloud-first company overview',()=>{
 for(const id of ['start','sf','sb','sm','home-cloud','home-name','home-level','home-worth','home-builders'])
  assert.match(page,new RegExp('id="'+id+'"'));
 assert.match(page,/Premium Dark & Gold homepage/);
 assert.match(page,/SECURE CLOUD PROGRESS/);
 assert.match(page,/env\(safe-area-inset-bottom\)/);
});
test('homepage is lightweight CSS-only and mobile title render is throttled',()=>{
 assert.match(page,/CSS-only skyline avoids a second WebGL renderer/);
 assert.match(game,/!playing&&mobileWebGL\(\)&&now-last<1000\/12/);
 assert.doesNotMatch(page,/id="home-video"/);
});
test('existing Cloud Save gating and diamond builder wallet remain intact',()=>{
 assert.match(game,/const back=S.started,ok=CLOUD.canPlay\(\)/);
 assert.match(game,/\$\('sb'\)\.disabled=!ok/);
 assert.match(game,/const ok=await CLOUD.saveNow\(\)/);
 assert.match(game,/WALLET\.builderSlots/);
 assert.match(game,/CLOUD\.push\(say\)/);
});
