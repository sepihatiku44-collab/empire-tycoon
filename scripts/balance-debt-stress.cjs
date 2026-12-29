#!/usr/bin/env node
// Isolated source-parity stress model for calendar wages, debt, and repairs.
// It does not execute the game engine or model full progression.
const fs=require('node:fs');
const src=fs.readFileSync('src/economy.ts','utf8');
function guard(re,label){if(!re.test(src))throw Error('Production rule changed: '+label)}
guard(/const wagesDue=\(\)=>Math\.round\(standing\(\)\.reduce\(\(a,i\)=>a\+S\.b\[i\]\.v\*\(S\.b\[i\]\.mgr\?\.015:\.01\),0\)\)/,'wages');
guard(/const repairCost=\(id:string\)=>Math\.ceil\(S\.b\[id\]\.v\*\(S\.b\[id\]\.wear\|\|0\)\*\.0003\)/,'repairs');
guard(/S\.up\.owed>0\?\.85:1/,'unpaid wage penalty');
guard(/const bill=u\.owed>0\?u\.owed:wagesDue\(\),ok=S\.cash>=bill/,'debt carryover');
guard(/Math\.min\(50,\(S\.b\[i\]\.wear\|\|0\)\+5\*days\)/,'wear');
const {value,income}=require('./balance-operating-cashflow.cjs');
function simulate({initialCash=0,level=1,plots=3,fraction=.6,days=30,repair=true}={}){
 if(!Number.isFinite(initialCash)||initialCash<0||!Number.isInteger(level)||level<1||level>5||!Number.isInteger(plots)||plots<1||!Number.isFinite(fraction)||fraction<0||fraction>1||!Number.isInteger(days)||days<1)throw Error('Invalid scenario');
 const perBuilding=value(level),assets=perBuilding*plots,wage=Math.round(assets*.01);
 let cash=initialCash,owed=0,wear=0,paidWages=0,paidRepairs=0,earned=0,missedWages=0,repairsSkipped=0;
 const timeline=[];
 for(let day=1;day<=days;day++){
  // Daily calendar transition first. Production charges one existing bill
  // (not cumulative daily bills) when debt is outstanding.
  wear=Math.min(50,wear+5);
  const bill=owed>0?owed:wage;
  if(cash>=bill){cash-=bill;owed=0;paidWages+=bill}else{owed=bill;missedWages++}
  const repairBill=plots*Math.ceil(perBuilding*wear*.0003);
  // Approximation: repairAll requires affordability; identical shops and no
  // other assets are modeled here. Repairs are all-or-nothing in this model.
  if(repair&&repairBill>0){
   if(cash>=repairBill){cash-=repairBill;paidRepairs+=repairBill;wear=0}
   else repairsSkipped++;
  }
  const rate=income(level)*plots*(1-wear/200)*(owed>0?.85:1)*fraction;
  const gain=rate*86400;cash+=gain;earned+=gain;
  timeline.push({day,cash:Math.round(cash),owed,wear,paidWages,paidRepairs,missedWages,repairsSkipped});
 }
 return {initialCash,level,plots,fraction,days,repair,assets:Math.round(assets),wage,earned:Math.round(earned),cash:Math.round(cash),owed,wear,paidWages,paidRepairs,missedWages,repairsSkipped,timeline};
}
if(require.main===module){
 const scenarios=[0,100,1000,25000].flatMap(initialCash=>[true,false].map(repair=>{const r=simulate({initialCash,repair});return {...r,timeline:undefined}}));
 console.log(JSON.stringify({scope:'Isolated wage-debt and repair-affordability stress model; NOT full engine, Cloud Save, or actual Level 1–60 pacing.',scenarios},null,2));
}
module.exports={simulate};
