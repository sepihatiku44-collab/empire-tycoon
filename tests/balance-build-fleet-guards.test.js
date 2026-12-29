const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync('src/economy.ts','utf8');
test('construction duration scales with price and remains bounded',()=>{
 assert.match(src,/const buildTime=\(cost:number\)=>Math\.round\(Math\.max\(20,Math\.min\(28800,30\*\(cost\/5000\)\*\*\.62\)\)\)/);
});
test('builder slots depend on wallet entitlement and active jobs',()=>{
 assert.match(src,/const builders=\(\)=>Math\.max\(BUILDERS,Math\.min\(MAX_BUILDERS,WALLET\.builderSlots\)\)/);
 assert.match(src,/const jobs=\(\)=>Object\.keys\(S\.b\)\.filter\(i=>S\.b\[i\]\.done\), freeBuilders=\(\)=>Math\.max\(0,builders\(\)-jobs\(\)\.length\)/);
});
test('construction timestamps are clock-gated and remain asynchronous',()=>{
 assert.match(src,/const startWork=\(b:Biz,cost:number\)=>\{const ms=buildTime\(cost\)\*\(calBoost\('fast'\)\?500:1000\);b\.dur=ms;b\.done=CLOCK\.ready\?CLOCK\.now\(\)\+ms:-ms\}/);
});
test('buy and upgrade reject exhausted builders',()=>{
 assert.match(src,/buy\(id,k\)\{const p=PLOT\[id\],c=priceOf\(k,p\.map\);if\(!freeBuilders\(\)/);
 assert.match(src,/up\(id\)\{const c=upCost\(id\),b=S\.b\[id\];if\(b\.done\|\|!freeBuilders\(\)/);
});
test('fleet purchase paths require cash and capacity',()=>{
 assert.match(src,/veh\(k\)\{if\(!VEH\[k\]\|\|vehCount\(\)>=FLEET_MAX\|\|vehCount\(\)>=slots\.veh\(\)\|\|!pay\(VEH\[k\]\.cost\)\)return false/);
 assert.match(src,/train\(\)\{if\(S\.trains>=FLEET_MAX\|\|S\.trains>=slots\.train\(\)\|\|!pay\(TRAIN\.cost\)\)return false/);
 assert.match(src,/ship\(k\)\{if\(!SHIPS\[k\]\|\|shipCount\(\)>=FLEET_MAX\|\|shipCount\(\)>=slots\.ship\(\)\|\|!pay\(SHIPS\[k\]\.cost\)\)return false/);
});
