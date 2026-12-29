const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync('src/economy.ts','utf8');
test('HQ upgrade requires next tier affordability and readiness',()=>{
 assert.match(src,/hqReady:\(\)=>S\.hq<4&&\(!HQS\[S\.hq\+1\]\.map\|\|S\.maps\.includes\(HQS\[S\.hq\+1\]\.map\)\)/);
 assert.match(src,/hq\(\)\{if\(!A\.hqReady\(\)\|\|!pay\(HQS\[S\.hq\+1\]\.cost\)\)return false;S\.hq\+\+;return true\}/);
});
test('map unlock requires HQ tier, previous map and sufficient cash',()=>{
 assert.match(src,/mapReady:m=>S\.hq>=MAPS\[m\]\.hq&&\(!!MAPS\[m\]\.free\|\|S\.maps\.includes\(m-1\)\)/);
 assert.match(src,/map\(m\)\{if\(S\.maps\.includes\(m\)\|\|!known\(m\)\|\|!A\.mapReady\(m\)\|\|!pay\(MAPS\[m\]\.cost\)\)return false/);
});
test('vehicle purchases enforce per-category 10 cap and building slots',()=>{
 assert.match(src,/train\(\)\{if\(S\.trains>=FLEET_MAX\|\|S\.trains>=slots\.train\(\)\|\|!pay\(TRAIN\.cost\)\)return false/);
 assert.match(src,/ship\(k\)\{if\(!SHIPS\[k\]\|\|shipCount\(\)>=FLEET_MAX\|\|shipCount\(\)>=slots\.ship\(\)\|\|!pay\(SHIPS\[k\]\.cost\)\)return false/);
 assert.match(src,/vehCount\(\)>=FLEET_MAX\|\|vehCount\(\)>=slots\.veh\(\)\|\|!pay\(VEH\[k\]\.cost\)/);
});
test('HQ progression source costs remain stable',()=>{
 for(const [name,cost] of [['Small Office','0'],['Large Office','4e4'],['Corporate HQ','8e6'],['Mega Corporate HQ','8e8'],['Rocket HQ','2e10']]){
  assert.ok(src.includes("{n:'"+name+"',cost:"+cost+","),'HQ '+name+' cost changed');
 }
});
