const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const economy=fs.readFileSync('src/economy.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
test('each fleet category has a hard purchase cap of ten',()=>{
 assert.match(economy,/const FLEET_CATEGORY_MAX=10/);
 for(const x of ['vehCount()','S.trains','shipCount()'])assert.ok(economy.includes(x+'>=FLEET_CATEGORY_MAX'));
});
test('fleet slot limits and fill UI respect the shared cap',()=>{
 assert.match(economy,/veh:\(\)=>Math\.min\(FLEET_CATEGORY_MAX/);
 assert.match(economy,/train:\(\)=>Math\.min\(FLEET_CATEGORY_MAX/);
 assert.match(economy,/ship:\(\)=>Math\.min\(FLEET_CATEGORY_MAX/);
 assert.match(game,/allSlots=\(m:Mode\)=>Math\.min\(FLEET_CATEGORY_MAX/);
 assert.match(game,/allSlots\(m\)-usedSlots\(m\)/);
});
test('existing saved fleets are not truncated to ten',()=>{
 assert.doesNotMatch(economy,/function trimFleet/);
 assert.match(economy,/const SHIP_MAX=5/);
});
