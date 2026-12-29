const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const cloud=fs.readFileSync('src/cloud.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
const page=fs.readFileSync('src/page.html','utf8');
test('retry only reloads cloud state with an authenticated, inactive, unblocked session',()=>{
 assert.match(cloud,/retryLoad:\(\)=>\{if\(!user\|\|playing\|\|blocked\|\|busy\|\|clash\)return false;void sync\(\);return true\}/);
 assert.match(cloud,/statusText:\(\)=>status/);
});
test('retry control is accessible and appears only on cloud load errors',()=>{
 assert.match(page,/id="home-retry"/);
 assert.match(page,/aria-label="Retry loading your Cloud company"/);
 assert.match(game,/retry.hidden=ok\|\|!CLOUD.userId\(\)/);
 assert.match(game,/unavailable\|failed\|invalid\|could not/);
 assert.match(game,/CLOUD.retryLoad\(\)/);
});
test('continue remains gated on cloud readiness and cloud write confirmation',()=>{
 assert.match(game,/const back=!!S.started,ok=CLOUD.canPlay\(\)/);
 assert.match(game,/\$\('sb'\)\.disabled=!ok/);
 assert.match(game,/const ok=await CLOUD.saveNow\(\)/);
});
