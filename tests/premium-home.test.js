import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page=readFileSync('src/page.html','utf8');
const game=readFileSync('src/game.ts','utf8');
test('premium homepage is accessible, responsive and uses no second renderer',()=>{
 assert.match(page,/id="start" role="region"/);
 for(const id of ['home-sync','home-name','home-level','home-worth','home-builders','sf','sb'])assert.match(page,new RegExp('id="'+id+'"'));
 assert.match(page,/#start\[hidden\]\{display:none\}/);
 assert.match(page,/env\(safe-area-inset-top\)/);
 assert.match(page,/prefers-reduced-motion:reduce/);
 assert.match(page,/\.home-skyline/);
 assert.doesNotMatch(page.slice(page.indexOf('<div id="start"'),page.indexOf('<svg width="0"')),/<canvas|<video/);
});
test('company overview remains cloud gated, with real economy and builder slots',()=>{
 assert.match(game,/const back=!!S.started,ok=CLOUD.canPlay\(\)/);
 assert.match(game,/ok&&back\?S.name/);
 assert.match(game,/ok&&back\?fmt\(netWorth\(\)\)/);
 assert.match(game,/ok&&back\?String\(WALLET\?\.builderSlots\|\|1\)\+'\/5'/);
 assert.match(game,/\$\('sb'\)\.disabled=!ok/);
 assert.match(game,/if\(freshCompany\)\{const ok=await CLOUD.saveNow\(\)/);
});
