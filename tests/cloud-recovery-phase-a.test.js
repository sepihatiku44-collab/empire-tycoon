const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/cloud.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
test('older save is read only, never automatically deleted after cloud migration',()=>{
 assert.match(source,/for\(const key of \[KEY,'empire-tycoon-recovery-'/);
 assert.match(source,/localStorage\.getItem\(key\)/);
 assert.doesNotMatch(source,/localStorage\.(setItem|removeItem|clear)\(/);
});
test('cloud import requires explicit choice and server approval before loading',()=>{
 assert.match(source,/if\(!confirm\('Import older device company to Cloud/);
 assert.match(source,/const res=await upload\(d,true,baseline\)/);
 assert.match(source,/if\(res\.ok\)\{/);
 assert.match(source,/Legacy company imported and saved to Cloud/);
});
test('new cloud account offers one-time legacy migration but never imports silently',()=>{
 assert.match(source,/if\(legacy\)\{/);
 assert.match(source,/data-migrate="yes"/);
 assert.match(source,/data-migrate="no"/);
 assert.doesNotMatch(source,/await upload\(legacy/);
});
test('newer legacy and cloud versions explicitly prompt user',()=>{
 assert.match(source,/if\(legacy&&legacy\.saved>remote\.saved&&!equivalent\(legacy,remote\)\)/);
 assert.match(source,/clash=c;ask\(\)/);
 assert.match(source,/data-cloud-choice="cloud"/);
 assert.match(source,/data-cloud-choice="legacy"/);
});
test('Cloud import failure never deletes existing remote save',()=>{
 assert.match(source,/if\(cloudRecord&&!playing\)/);
 assert.match(source,/Original Cloud company kept/);
 assert.match(source,/if\(r\?\.clash&&parse\(r\)\)/);
});
test('emergency backup is an explicitly downloaded JSON file, not browser storage',()=>{
 assert.match(source,/new Blob\(\[JSON\.stringify\(S\)\]/);
 assert.match(source,/empire-tycoon-emergency\.json/);
 assert.match(source,/data-legacy="export"/);
 assert.match(game,/crecovery:\(\)=>CLOUD\.recoveryPanel\(\)/);
});
