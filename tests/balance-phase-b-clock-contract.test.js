const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync('src/economy.ts','utf8');
test('game tick advances game time, construction and income',()=>{
 assert.match(src,/function tick\(dt,paid\)\{S\.t\+=dt;/);
 assert.match(src,/for\(const id of finishBuilds\(\)\)builtNews\.push\(id\)/);
 assert.match(src,/stepIndustry\(dt\);stepSinks\(dt\);const inc=bizIncome\(\)\*dt;S\.cash\+=inc/);
});
test('construction completion depends on wall clock',()=>{
 assert.match(src,/const startWork=\(b:Biz,cost:number\)=>\{const ms=buildTime\(cost\)/);
 assert.match(src,/b\.done=CLOCK\.ready\?CLOCK\.now\(\)\+ms:-ms/);
 assert.match(src,/function finishBuilds\(\)\{if\(!CLOCK\.ready\)return\[\];const now=CLOCK\.now\(\)/);
});
test('upkeep is separate from tick and changes wear and cash',()=>{
 const start=src.indexOf('function tick(dt,paid)');
 const end=src.indexOf('\nconst fmt=',start);
 assert.ok(start>=0&&end>start);
 const body=src.slice(start,end);
 assert.ok(!body.includes('upkeepStep('),'tick unexpectedly invokes upkeep');
 assert.match(src,/function upkeepStep\(day:number\)/);
 assert.match(src,/S\.b\[i\]\.wear=Math\.min\(50,\(S\.b\[i\]\.wear\|\|0\)\+5\*days\)/);
 assert.match(src,/if\(ok\)S\.cash-=bill/);
});
test('clock readiness and day boundary are explicitly defined',()=>{
 assert.match(src,/const CLOCK=\{ready:!HOSTED,now:\(\):number=>Date\.now\(\)\}/);
 assert.match(src,/day:\(now:number\)=>Math\.floor\(\(now\+288e5\)\/864e5\)/);
});
