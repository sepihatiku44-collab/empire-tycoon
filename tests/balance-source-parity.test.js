const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync('src/economy.ts','utf8');
test('balance models stay aligned with authoritative economic formulas',()=>{
 assert.match(source,/const level=\(\)=>Math\.max\(1,1\+Math\.floor\(Math\.log2\(Math\.max\(1,netWorth\(\)\/25e3\)\)\*2\)\)/);
 assert.match(source,/const PAYBACK=1200, FLEET_PACE=1\/20/);
 assert.match(source,/const INC=\[1,2,3\.5,6,10\], UPC=\[1\.4,3\.2,7,16\]/);
 assert.match(source,/const buildTime=\(cost:number\)=>Math\.round\(Math\.max\(20,Math\.min\(28800,30\*\(cost\/5000\)\*\*\.62\)\)\)/);
});
test('shop cost models explicitly recognize actual daily upkeep and building valuation',()=>{
 assert.match(source,/const wagesDue=\(\)=>Math\.round\(standing\(\)\.reduce\(\(a,i\)=>a\+S\.b\[i\]\.v\*\(S\.b\[i\]\.mgr\?\.015:\.01\),0\)\)/);
 assert.match(source,/const repairCost=\(id:string\)=>Math\.ceil\(S\.b\[id\]\.v\*\(S\.b\[id\]\.wear\|\|0\)\*\.0003\)/);
 assert.match(source,/const bizValue=\(\)=>Object\.values\(S\.b\)\.filter\(b=>!isLogi\(b\.k\)\)\.reduce\(\(a,b\)=>a\+b\.v,0\)/);
 assert.match(source,/const days=day-u\.day;for\(const i of standing\(\)\)S\.b\[i\]\.wear=Math\.min\(50,\(S\.b\[i\]\.wear\|\|0\)\+5\*days\)/);
});
