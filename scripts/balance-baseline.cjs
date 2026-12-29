#!/usr/bin/env node
// Deterministic static economy baseline. NOT a gameplay or real-time progression simulator.
// Reads live source values so balance reports cannot silently drift from production rules.
const fs = require('node:fs');
const src = fs.readFileSync('src/economy.ts', 'utf8');
function numberOf(text) {
  const t = text.trim();
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(t)) throw Error('Unexpected numeric expression: '+t);
  return Number(t);
}
function required(re, name) {
  const m = src.match(re);
  if (!m) throw Error('Missing economy rule: '+name);
  return m;
}
const kindsBlock = required(/const KINDS:[\s\S]*?=\{([\s\S]*?)\n\};/, 'KINDS')[1];
const kinds = [...kindsBlock.matchAll(/^\s*(\w+):\{([^\n]+)\}/gm)].map(([,id,body]) => {
  const name = body.match(/n:'([^']+)'/);
  const price = body.match(/(?:^|,)price:([\d.e+-]+)/);
  const income = body.match(/(?:^|,)inc:([\d.e+-]+)/);
  const cat = body.match(/cat:'([^']+)'/);
  return {id,name:name?.[1],category:cat?.[1],price:price?numberOf(price[1]):null,declaredIncome:income?numberOf(income[1]):null};
}).filter(k=>k.price!=null && k.declaredIncome>0 && ['Commercial','Office'].includes(k.category));
const inc = required(/const INC=\[([^\]]+)\], UPC=\[([^\]]+)\]/, 'multipliers');
const incomeMult = inc[1].split(',').map(numberOf), costMult = inc[2].split(',').map(numberOf);
const pace = numberOf(required(/const PAYBACK=([\d.e+-]+)/, 'PAYBACK')[1]);
const level = worth => Math.max(1, 1 + Math.floor(Math.log2(Math.max(1, worth/25000))*2));
const buildSeconds = cost => Math.round(Math.max(20,Math.min(28800,30*(cost/5000)**.62)));
const results = kinds.flatMap(k=>{
  const baseIncome = k.price/(pace*(k.price/5000)**.45);
  return incomeMult.map((mult,index)=>{
    const cost = index===0?k.price:k.price*costMult[index-1];
    const gain = index===0?baseIncome:baseIncome*(mult-incomeMult[index-1]);
    return {building:k.id,level:index+1,cost:Math.round(cost),extraIncomePerSecond:+gain.toFixed(3),buildSeconds:buildSeconds(cost),paybackSeconds:Math.round(buildSeconds(cost)+cost/gain)};
  });
});
const milestones = Array.from({length:13},(_,i)=>({level:1+i*5,minimumNetWorth:Math.ceil(25000*2**((i*5)/2))}));
const report = {scope:'Static baseline, starter map multiplier 1; no bonuses, taxes, wages, wear, rival pressure, downtime, factory inputs, logistics or trading. No real-time Level ETA.',startingCash:25000,upgradeIncomeMultipliers:incomeMult,upgradeCostMultipliers:costMult,milestones,upgradeROI:results};
if (process.argv.includes('--json')) process.stdout.write(JSON.stringify(report,null,2)+'\n');
else {
 console.log('STATIC BALANCE BASELINE — NOT PLAYER TIME SIMULATION');
 console.table(milestones);
 console.table(results.map(({building,level,paybackSeconds})=>({building,level,paybackMinutes:Math.round(paybackSeconds/60)})));
}
