#!/usr/bin/env node
// Source-parity, deterministic Level 1–60 and construction-duration checkpoints.
// This is a numerical contract audit, NOT an actual economy-state simulation.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const src=fs.readFileSync('src/economy.ts','utf8');
function guard(fragment,label){assert.ok(src.includes(fragment),'Source formula changed: '+label)}
guard('Math.max(1,1+Math.floor(Math.log2(Math.max(1,netWorth()/25e3))*2))','level');
guard('Math.round(Math.max(20,Math.min(28800,30*(cost/5000)**.62)))','construction');
guard('const FLEET_MAX=10;','fleet cap');
const level=worth=>Math.max(1,1+Math.floor(Math.log2(Math.max(1,worth/25000))*2));
const minimumWorth=lv=>lv===1?0:25000*2**((lv-1)/2);
const buildSeconds=cost=>Math.round(Math.max(20,Math.min(28800,30*(cost/5000)**.62)));
function milestones(){return [1,5,10,20,30,40,50,60].map(lv=>({level:lv,minimumNetWorth:minimumWorth(lv)}))}
function buildSamples(){return [5000,40000,600000,8000000,800000000].map(cost=>({cost,seconds:buildSeconds(cost)}))}
if(require.main===module)console.log(JSON.stringify({scope:'Deterministic numerical checkpoints only; no actual game state, income, expenses, saved data or elapsed gameplay.',milestones:milestones(),buildSamples:buildSamples()},null,2));
module.exports={level,minimumWorth,buildSeconds,milestones,buildSamples};
