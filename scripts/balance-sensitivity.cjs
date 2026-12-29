#!/usr/bin/env node
// Sensitivity analysis for one building's incremental payback, NOT a player simulation.
// Runs the actual static baseline against clearly declared uptime and income modifiers.
const {execFileSync} = require('node:child_process');
const report = JSON.parse(execFileSync(process.execPath,['scripts/balance-baseline.cjs','--json'],{encoding:'utf8'}));
const scenarios = [
 {name:'Idle 25% effective earning time',uptime:0.25,incomeMultiplier:1},
 {name:'Balanced 60% effective earning time',uptime:0.60,incomeMultiplier:1},
 {name:'Active 100% effective earning time',uptime:1,incomeMultiplier:1},
 {name:'Boosted 100% earning time, 2x income',uptime:1,incomeMultiplier:2}
];
const rows = report.upgradeROI.map(row=>({
 building:row.building,level:row.level,
 scenarios:Object.fromEntries(scenarios.map(s=>{
   // baseline extraIncomePerSecond is rounded; this report is illustrative only.
   const earning = row.extraIncomePerSecond*s.uptime*s.incomeMultiplier;
   return [s.name,Math.round((row.buildSeconds+row.cost/earning)/60)];
 }))
}));
const output={scope:'Illustrative single-investment ROI sensitivity only; effective earning time is a hypothetical duty cycle, NOT measured idle/offline game behavior. Excludes taxes, wages, rival effects, and gameplay unlocks.',scenarios,rows};
if(process.argv.includes('--json')) console.log(JSON.stringify(output,null,2));
else {console.log(output.scope);console.table(rows.filter(x=>x.level===1).map(x=>({building:x.building,...x.scenarios})))}
