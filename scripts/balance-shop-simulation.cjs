#!/usr/bin/env node
// Deterministic *isolated shop portfolio* simulation, not the complete game engine.
// One builder, fixed number of starter-city shop plots, and cash reinvestment.
// Explicitly excludes factories, logistics, research, tax, wages, rival effects,
// offline caps, HQ unlocks, gems, prestige and all other income multipliers.
const fs=require('node:fs');
const src=fs.readFileSync('src/economy.ts','utf8');
function read(re,label){const m=src.match(re);if(!m)throw Error('Missing '+label);return m}
const initialCash=Number(read(/cash:([\d.e+-]+),name:'My Company'/,'starting cash')[1]);
const payback=Number(read(/const PAYBACK=([\d.e+-]+)/,'payback')[1]);
const inc=read(/const INC=\[([^\]]+)\], UPC=\[([^\]]+)\]/,'multipliers')[1].split(',').map(Number);
const up=read(/const INC=\[([^\]]+)\], UPC=\[([^\]]+)\]/,'multipliers')[2].split(',').map(Number);
const price=Number(read(/shop1:\{[^\n]*?price:([\d.e+-]+)/,'small shop price')[1]);
const buildTime=c=>Math.round(Math.max(20,Math.min(28800,30*(c/5000)**.62)));
const income=l=>price/(payback*(price/5000)**.45)*inc[l-1];
const level=worth=>Math.max(1,1+Math.floor(Math.log2(Math.max(1,worth/25000))*2));
function simulate({name,plots,earningFraction,days=30}){
 let cash=initialCash,invested=0,buildings=[],pending=null,t=0,earned=0,actions=0;
 const milestones={1:0};const end=days*86400,step=60;
 for(;t<=end;t+=step){
  if(pending&&t>=pending.done){if(pending.type==='buy')buildings.push({level:1});else buildings[pending.index].level++;pending=null}
  const activeIncome=buildings.reduce((s,b)=>s+income(b.level),0)*earningFraction;
  cash+=activeIncome*step;earned+=activeIncome*step;
  const worth=cash+invested;
  const lv=level(worth);
  for(const target of [5,10,15,20,25,30,40,50,60])if(lv>=target&&milestones[target]===undefined)milestones[target]=+(t/86400).toFixed(2);
  if(pending)continue;
  const options=[];
  if(buildings.length<plots&&cash>=price)options.push({type:'buy',cost:price,gain:income(1),index:-1});
  for(let i=0;i<buildings.length;i++){
   const l=buildings[i].level;if(l>=5)continue;
   const cost=price*up[l-1],gain=income(l+1)-income(l);
   if(cash>=cost)options.push({type:'up',cost,gain,index:i});
  }
  options.sort((a,b)=>(buildTime(a.cost)+a.cost/a.gain)-(buildTime(b.cost)+b.cost/b.gain));
  const chosen=options[0];if(!chosen)continue;
  cash-=chosen.cost;invested+=chosen.cost;pending={...chosen,done:t+buildTime(chosen.cost)};actions++;
 }
 return {name,plots,earningFraction,days,cash:Math.round(cash),invested:Math.round(invested),netWorth:Math.round(cash+invested),level:level(cash+invested),earned:Math.round(earned),actions,milestones};
}
const scenarios=[
 {name:'Constrained idle shop portfolio',plots:1,earningFraction:0.25},
 {name:'Balanced shop portfolio',plots:3,earningFraction:0.60},
 {name:'Active shop portfolio',plots:8,earningFraction:1}
];
const output={scope:'Simplified shop-only deterministic scenario, NOT full-game Level 1–60 simulation or measured player ETA. The earning fractions and plot counts are hypothetical. No server/save changes.',rules:{initialCash,payback,shopPrice:price,incomeMultipliers:inc,upgradeCostMultipliers:up},results:scenarios.map(simulate)};
console.log(process.argv.includes('--json')?JSON.stringify(output,null,2):JSON.stringify(output,null,2));
