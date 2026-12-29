#!/usr/bin/env node
// Deterministic shop portfolio operating-cost stress test.
// Uses source-derived daily wage and wear formulas, but is NOT a full engine run.
// The shop portfolio model below assumes every shop has reached the specified
// level and earns continuously at the stated effective earning fraction.
const fs=require('node:fs');
const src=fs.readFileSync('src/economy.ts','utf8');
function requireRule(re,label){const m=src.match(re);if(!m)throw Error('Missing rule: '+label);return m}
const price=Number(requireRule(/shop1:\{[^\n]*?price:([\d.e+-]+)/,'shop price')[1]);
const payback=Number(requireRule(/const PAYBACK=([\d.e+-]+)/,'PAYBACK')[1]);
const multipliers=requireRule(/const INC=\[([^\]]+)\], UPC=\[([^\]]+)\]/,'multipliers');
const incomeMult=multipliers[1].split(',').map(Number);
const costMult=multipliers[2].split(',').map(Number);
requireRule(/\.v\*\(S\.b\[i\]\.mgr\?\.015:\.01\)/,'daily wages');
requireRule(/\.v\*\(S\.b\[id\]\.wear\|\|0\)\*\.0003/,'repair cost');
const valueAtLevel=l=>price+costMult.slice(0,l-1).reduce((sum,m)=>sum+price*m,0);
const incomeAtLevel=l=>price/(payback*(price/5000)**.45)*incomeMult[l-1];
const scenarios=[{name:'Idle',fraction:0.25},{name:'Balanced',fraction:0.6},{name:'Active',fraction:1}];
const rows=[];
for(let level=1;level<=5;level++)for(const s of scenarios){
 const value=valueAtLevel(level),dailyGross=incomeAtLevel(level)*86400*s.fraction;
 const wages=Math.round(value*.01);
 // 5% wear after one day, then up to 50% if unrepaired.
 const repairAt5=Math.ceil(value*5*.0003);
 const repairAt50=Math.ceil(value*50*.0003);
 rows.push({level,scenario:s.name,buildingValue:Math.round(value),dailyGross:Math.round(dailyGross),dailyWages:wages,repairAt5PercentWear:repairAt5,repairAt50PercentWear:repairAt50,netAfterWagesAnd5PercentRepair:Math.round(dailyGross-wages-repairAt5)});
}
const output={scope:'Isolated small-shop operating cost sensitivity. Uses source-derived wage and repair formulas, but is NOT a full game simulation; no tax, discounts, penalties, downtime, construction or fleet.',rows};
console.log(JSON.stringify(output,null,2));
