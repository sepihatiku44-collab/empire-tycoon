const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const build=fs.readFileSync('build.sh','utf8');
const page=fs.readFileSync('src/page.html','utf8');
const workflow=fs.readFileSync('.github/workflows/empire-pages.yml','utf8');
const calendar=fs.readFileSync('src/calendar.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
test('standalone weekly challenge is removed from all client entry points',()=>{
 assert.equal(fs.existsSync(path.join('src','weekly_challenge.js')),false);
 assert.doesNotMatch(build,/weekly_challenge\.js/);
 assert.doesNotMatch(page,/et-weekly|et-log-overlay/);
 assert.doesNotMatch(game,/Weekly Challenge|weekly_dispatch_medals|claim_weekly_dispatch/);
});
test('published bundle must not include removed weekly UI',()=>{
 assert.match(workflow,/! grep -q 'et-weekly' docs\/index\.html/);
});
test('regular Events calendar and its existing weekly events remain available',()=>{
 assert.match(calendar,/CAL_WEEKLY/);
 assert.match(calendar,/CAL_DAILY/);
 assert.match(calendar,/const weekly = Object\.keys\(CAL_WEEKLY\)/);
});
test('Cloud-only game save and economy validation are unaffected',()=>{
 const cloud=fs.readFileSync('src/cloud.ts','utf8');
 const guard=fs.readFileSync('supabase/functions/save/index.ts','utf8');
 assert.match(cloud,/functions\.invoke\('save'/);
 assert.match(guard,/guard\.check\(prev, next/);
});
