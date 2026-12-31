const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const cloud=fs.readFileSync('src/cloud.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
test('no local game progress writes or deletions remain',()=>{
 assert.doesNotMatch(game,/localStorage\.(setItem|removeItem|clear)\(/);
 assert.doesNotMatch(cloud,/localStorage\.(setItem|removeItem|clear)\(/);
 assert.match(game,/let d=alt&&alt\.v===1\?alt:null/);
 assert.match(cloud,/localStorage\.getItem\(key\)/); // read-only migration
});
test('cloud-only session requires authenticated ready state before gameplay',()=>{
 assert.match(cloud,/canPlay:\(\)=>!!user&&ready&&!clash&&!blocked/);
 assert.match(game,/if\(!CLOUD\.canPlay\(\)\)\{CLOUD\.signIn\(\);return\}/);
 assert.match(game,/\$\('sb'\)\.disabled=!ok/);
});
test('new company creation awaits server acknowledgement',()=>{
 assert.match(game,/const ok=await CLOUD\.saveNow\(\)/);
 assert.match(game,/if\(!ok\)\{showStart\(\);return\}/);
 assert.match(cloud,/if\(!r\?\.ok\)/);
 assert.match(cloud,/baseline=d\.saved;cloudRecord=/);
});
test('cloud server refusal pauses play and never reloads or overwrites cloud',()=>{
 assert.doesNotMatch(cloud,/location\.reload\(\)/);
 assert.match(cloud,/function warnUnsaved\(reason:string\)/);
 assert.match(cloud,/blocked=true;ready=false;[\s\S]*?wasPlaying=playing;playing=false/);
 assert.match(cloud,/Cloud save NOT confirmed/);
 assert.match(cloud,/Download emergency backup JSON/);
});
test('cloud sync reads server row before marking account ready',()=>{
 assert.match(cloud,/const c=await fetchRow\(\)/);
 assert.match(cloud,/if\(!loadRemote\(remote\)\)/);
 assert.match(cloud,/ready=true;say\('Cloud company loaded and ready\.'/);
});
test('legacy migration is explicit and requires server validation',()=>{
 assert.match(cloud,/function recoveryPanel\(\)/);
 assert.match(cloud,/async function importLegacy\(\)/);
 assert.match(cloud,/confirm\('Import older device company to Cloud/);
 assert.match(cloud,/await upload\(d,true,baseline\)/);
 assert.match(cloud,/Original Cloud company kept/);
});

test('failed first save remains retryable without losing in-memory company',()=>{
 assert.doesNotMatch(game,/if\(!ok\)\{S\.started=false/);
 assert.match(cloud,/data-cloud-unsaved="retry"/);
 assert.match(cloud,/if\(ok\)\{resume\(\);closeUnsaved\(\)\}/);
 assert.match(cloud,/const resume=\(\)=>\{playing=wasPlaying;if\(playing\)/);
});
test('PWA has a distinct cache name for Cloud-only application',()=>{
 const sw=fs.readFileSync('docs/sw.js','utf8');
 assert.match(sw,/empire-v6-cloud-retry/);
});

test('Cloud save acknowledgement does not reopen menu while already playing',()=>{
 assert.match(cloud,/if\(!playing&&!blocked\)setStart\(\)/);
 assert.match(cloud,/const say=\(s:string\)=>\{status=s;show\(\)\}/);
 assert.match(game,/\$\('start'\)\.hidden=true;\$\('play'\)\.hidden=false;playing=true/);
});

test('after cloud retry the active game is visible, not the title',()=>{
 assert.match(cloud,/document\.getElementById\('start'\)\.hidden=true/);
 assert.match(cloud,/document\.getElementById\('play'\)\.hidden=false/);
});
