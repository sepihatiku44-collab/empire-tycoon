#!/usr/bin/env node
// Exact HQ/map affordability and ordering model, derived from economy.ts constants.
// NOT a full-engine gameplay simulation: cash is externally supplied; no earning,
// build timer, plot placement, offline progression, or Fleet actions.
const fs=require('node:fs');
const source=fs.readFileSync('src/economy.ts','utf8');
function read(re,label){const m=source.match(re);if(!m)throw Error('Source rule changed: '+label);return m}
const hqBlock=read(/const HQS=\[([\s\S]*?)\];/,'HQ tiers')[1];
const hq=[...hqBlock.matchAll(/\{n:'([^']+)',cost:([\d.e+-]+),b:[^\n]+/g)].map(m=>({name:m[1],cost:Number(m[2]),requiresMap:/map:5/.test(m[0])?5:null}));
const maps=[...read(/const MAPS=\{([\s\S]*?)\};/,'maps')[1].matchAll(/^\s*(\d+):\{n:'([^']+)',cost:([\d.e+-]+),hq:(\d+),[^\n]*/gm)].map(m=>({id:Number(m[1]),name:m[2],cost:Number(m[3]),hq:Number(m[4]),free:/free:1/.test(m[0])}));
if(hq.length!==5||maps.length<5)throw Error('Unexpected HQ/map definitions');
function initial(cash=25000){if(!Number.isFinite(cash)||cash<0)throw Error('Invalid cash');return {cash,hq:0,maps:[1],spent:0,history:[]}}
function buyHQ(s){const next=hq[s.hq+1];if(!next||next.requiresMap&&!s.maps.includes(next.requiresMap)||s.cash<next.cost)return false;s.cash-=next.cost;s.spent+=next.cost;s.hq++;s.history.push('HQ '+next.name);return true}
function buyMap(s,id){const map=maps.find(m=>m.id===id);if(!map||s.maps.includes(id)||s.hq<map.hq||!map.free&&!s.maps.includes(id-1)||s.cash<map.cost)return false;s.cash-=map.cost;s.spent+=map.cost;s.maps.push(id);s.history.push('Map '+map.name);return true}
function run({cash=25000,grants=[]}={}){const s=initial(cash);for(const grant of grants){if(!Number.isFinite(grant)||grant<0)throw Error('Invalid grant');s.cash+=grant;for(let i=0;i<20;i++){let moved=false;if(buyHQ(s))moved=true;for(const id of [2,3,4,5])if(buyMap(s,id))moved=true;if(!moved)break}}return s}
if(require.main===module)console.log(JSON.stringify({scope:'HQ and map purchase order/affordability only. Grants are hypothetical external cash, NOT simulated earnings.',hq,maps:maps.filter(m=>m.id<=5),example:run({grants:[1e12]})},null,2));
module.exports={initial,buyHQ,buyMap,run,hq,maps};
