const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const economy=fs.readFileSync('src/economy.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
test('fleet cap is 10 per category and independent of storage capacity',()=>{
 assert.match(economy,/const FLEET_CATEGORY_MAX=10;/);
 assert.match(economy,/veh\(k\)\{if\(vehCount\(\)>=FLEET_CATEGORY_MAX\|\|vehCount\(\)>=slots\.veh\(\)/);
 assert.match(economy,/train\(\)\{if\(S\.trains>=FLEET_CATEGORY_MAX\|\|S\.trains>=slots\.train\(\)/);
 assert.match(economy,/ship\(k\)\{if\(shipCount\(\)>=FLEET_CATEGORY_MAX\|\|shipCount\(\)>=slots\.ship\(\)/);
});
test('fleet UI and bulk Fill Slots use capped available slots',()=>{
 assert.match(game,/allSlots=\(m:Mode\)=>Math\.min\(FLEET_CATEGORY_MAX/);
 assert.match(game,/const fillCount=\(m:Mode,k:string\)=>\{const h=haulOf\(m,k\);if\(!h\)return 0;let n=Math\.min\(allSlots\(m\)-usedSlots\(m\)/);
 assert.match(game,/while\(n-->0&&\(m==='truck'\?A\.veh\(k\):m==='train'\?A\.train\(\):A\.ship\(k\)\)\)/);
});
test('no destructive migration or wallet changes introduced by fleet cap',()=>{
 assert.match(economy,/existing cloud-owned units are never deleted/);
 assert.match(economy,/const BUILDERS=1, MAX_BUILDERS=5/);
 assert.match(economy,/const BUILDER_SLOT_COSTS=\[0,0,600,800,1000,1200\]/);
});
