const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const cloud=fs.readFileSync('src/cloud.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
const sw=fs.readFileSync('docs/sw.js','utf8');
test('Cloud Save uses authenticated server functions and confirmation before continuing a new company',()=>{
 assert.match(cloud,/sb\.functions\.invoke\('save'/);
 assert.match(cloud,/if\(!res\.ok\)\{warnUnsaved/);
 assert.match(game,/if\(freshCompany\)\{const ok=await CLOUD\.saveNow\(\);if\(!ok\)\{showStart\(\);return\}\}/);
});
test('failed Cloud writes retain the emergency recovery path',()=>{
 assert.match(cloud,/Cloud save NOT confirmed/);
 assert.match(cloud,/Do not close or reload this tab/);
 assert.match(cloud,/data-cloud-unsaved="retry"/);
 assert.match(cloud,/data-cloud-unsaved="export"/);
});
test('homepage error messages use Cloud status only for signed-in accounts',()=>{
 assert.match(game,/CLOUD\.userId\(\)&&CLOUD\.statusText\(\)\?CLOUD\.statusText\(\)/);
 assert.match(game,/const back=!!S\.started,ok=CLOUD\.canPlay\(\)/);
});
test('service worker never intercepts non-GET or cross-origin Supabase requests',()=>{
 assert.match(sw,/e\.request\.method !== 'GET'/);
 assert.match(sw,/!\(own \|\| lib\)/);
 assert.doesNotMatch(sw,/supabase\.co/);
});
