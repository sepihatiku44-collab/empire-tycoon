const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const cloud=fs.readFileSync('src/cloud.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
const page=fs.readFileSync('src/page.html','utf8');
test('Phase E: cloud remains the only writable progress store',()=>{
 assert.doesNotMatch(cloud,/localStorage\.(setItem|removeItem|clear)\(/);
 assert.doesNotMatch(game,/localStorage\.(setItem|removeItem|clear)\(/);
 assert.match(cloud,/const fetchRow=async\(\)=>must\(await table\(\)\.select\('saved,data'\)/);
 assert.match(cloud,/sb\.functions\.invoke\('save'/);
});
test('Phase E: cloud load and first save gate play',()=>{
 assert.match(cloud,/canPlay:\(\)=>!!user&&ready&&!clash&&!blocked/);
 assert.match(game,/const back=!!S.started,ok=CLOUD.canPlay\(\)/);
 assert.match(game,/if\(!CLOUD.canPlay\(\)\)\{CLOUD.signIn\(\);return\}/);
 assert.match(game,/if\(freshCompany\)\{const ok=await CLOUD.saveNow\(\);if\(!ok\)\{showStart\(\);return\}\}/);
});
test('Phase E: save refusal preserves in-memory recovery and prevents play',()=>{
 assert.match(cloud,/function warnUnsaved\(reason:string\)/);
 assert.match(cloud,/blocked=true;ready=false/);
 assert.match(cloud,/playing=false/);
 assert.match(cloud,/Retry Cloud Save/);
 assert.match(cloud,/Download emergency backup JSON/);
});
test('Phase E: failed initial cloud load is explained without claiming a save',()=>{
 assert.match(game,/const cloudError=!ok&&CLOUD.userId\(\)/);
 assert.match(game,/CLOUD.statusText\(\)\+' Your company data has not been changed\.'/);
 assert.match(game,/retry.hidden=ok\|\|!CLOUD.userId\(\)/);
 assert.match(cloud,/retryLoad:\(\)=>\{if\(!user\|\|playing\|\|blocked\|\|busy\|\|clash\)return false/);
});
test('Phase E: mobile homepage respects safe areas and reduced motion',()=>{
 assert.match(page,/env\(safe-area-inset-top\)/);
 assert.match(page,/env\(safe-area-inset-bottom\)/);
 assert.match(page,/prefers-reduced-motion:reduce/);
 assert.match(page,/home-retry:focus-visible/);
});
