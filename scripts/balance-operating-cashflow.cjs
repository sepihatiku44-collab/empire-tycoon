#!/usr/bin/env node
// Phase A: isolated, fixed-portfolio daily operating cashflow stress model.
// Source-derived shop income, wages, wear and repairs. NOT the full game engine.
// Excludes build actions, taxes, bonuses, logistics, unlocks and offline caps.
const fs=require('node:fs');
const source=fs.readFileSync('src/economy.ts','utf8');
function match(re,name){const m=source.match(re);if(!m)throw Error('Source rule changed: '+name);return m}
const price=Number(match(/shop1:\{[^\n]*?price:([\d.e+-]+)/,'shop price')[1]);
const payback=Number(match(/const PAYBACK=([\d.e+-]+)/,'PAYBACK')[1]);
const multipliers=match(/const INC=\[([^\]]+)\], UPC=\[([^\]]+)\]/,'multipliers');
const inc=multipliers[1].split(',').map(Number),up=multipliers[2].split(',').map(Number);
match(/const boostOf=\(b:Biz\)=>\(1\+\.15\*\(b\.p\|\|0\)\)\*\(1-\(b\.wear\|\|0\)\/200\)/,'wear income penalty');
match(/const wagesDue=\(\)=>Math\.round\(standing\(\)\.reduce\(\(a,i\)=>a\+S\.b\[i\]\.v\*\(S\.b\[i\]\.mgr\?\.015:\.01\),0\)\)/,'wages');
match(/const repairCost=\(id:string\)=>Math\.ceil\(S\.b\[id\]\.v\*\(S\.b\[id\]\.wear\|\|0\)\*\.0003\)/,'repairs');
match(/Math\.min\(50,\(S\.b\[i\]\.wear\|\|0\)\+5\*days\)/,'wear increment');
const value=level=>price+up.slice(0,level-1).reduce((sum,m)=>sum+price*m,0);
const income=level=>price/(payback*(price/5000)**.45)*inc[level-1];
function simulate({level=1,plots=3,fraction=.6,policy='daily',days=30}){
 if(!Number.isInteger(level)||level<1||level>5||!Number.isInteger(plots)||plots<1||fraction<0||fraction>1||!['daily','never'].includes(policy)||!Number.isInteger(days)||days<1)throw Error('Invalid scenario');
 const asset=value(level)*plots,baseIncome=income(level)*plots;
 let wear=0,gross=0,wages=0,repairs=0;
 const daily=[];
 for(let day=1;day<=days;day++){
  // Approximation: calendar upkeep runs before this day's earning; daily repair policy
  // repairs immediately after the wear increase, before earning.
  wear=Math.min(50,wear+5);
  const wage=Math.round(asset*.01);
  const repair=policy==='daily'?plots*Math.ceil(value(level)*wear*.0003):0;
  if(policy==='daily')wear=0;
  const earned=baseIncome*(1-wear/200)*86400*fraction;
  gross+=earned;wages+=wage;repairs+=repair;
  daily.push({day,wear,gross:Math.round(earned),wages:wage,repairs:repair,net:Math.round(earned-wage-repair)});
 }
 return {level,plots,fraction,policy,days,asset:Math.round(asset),gross:Math.round(gross),wages,repairs,net:Math.round(gross-wages-repairs),daily};
}
const scenarios=[];
for(const level of [1,3,5])for(const fraction of [.25,.6,1])for(const policy of ['daily','never']){
 const r=simulate({level,fraction,policy});scenarios.push({...r,daily:undefined});
}
if(require.main===module)console.log(JSON.stringify({scope:'Fixed shop portfolio operating-cost sensitivity only; not actual player progression or Level 1-60 ETA. No save or gameplay changes.',scenarios},null,2));
module.exports={simulate,price,payback,value,income};
