'use strict';
/*
 * MAP-R5c design-only feasibility harness.
 * This file is intentionally kept in planning/ and never loaded by the game.
 * No real account or Cloud Save data is read or written.
 */
const candidates=require('./world-expansion-candidates.json');
const PILOT_ID=18;
const PILOT_PREDECESSOR=5;
const CASH_SCENARIOS=Object.freeze([5e8,5e9,5e10,2e11]);

function proposedPrices(region){
 const [low,high]=region.estimatedCostRange;
 return {low,mid:(low+high)/2,high};
}
function pilotGate(state,region,price){
 const known=Array.isArray(state.exp?.known)&&state.exp.known.includes(region.id);
 const predecessor=Array.isArray(state.maps)&&state.maps.includes(PILOT_PREDECESSOR);
 const hq=Number.isFinite(state.hq)&&state.hq>=region.proposedHQGate;
 const cash=Number.isFinite(state.cash)&&state.cash>=price;
 return {known,predecessor,hq,cash,eligible:known&&predecessor&&hq&&cash};
}
function reviewScenario(region,state,price){
 // Never call the runtime payment, map registration, or save APIs.
 const before=JSON.stringify(state);
 const gate=pilotGate(state,region,price);
 const result={regionId:region.id,price,gate,affordabilityRatio:state.cash/price};
 if(JSON.stringify(state)!==before)throw Error('Read-only expansion model mutated its input');
 return result;
}
function legacyFixture(){
 return {
  v:1,started:true,saved:1767000000000,name:'Synthetic demo',cash:5e10,
  earned:6e10,hq:4,map:5,maps:[1,2,3,4,5,6],
  b:{'1:2':{k:'shop1',l:3,v:12000}},exp:{known:[12,13],trip:null},
  veh:{van:2},trains:1,ships:{feeder:1},diamonds:125
 };
}
function evaluatePilot(){
 const region=candidates.regions.find(x=>x.id===PILOT_ID);
 if(!region||candidates.status!=='design-only')throw Error('Pilot metadata missing or activated');
 const prices=proposedPrices(region);
 const scenarios=[];
 for(const [label,price] of Object.entries(prices)){
  for(const cash of CASH_SCENARIOS){
   const baseline=legacyFixture();
   baseline.cash=cash;
   // Two independent synthetic states test visibility, not real expedition outcomes.
   const hidden=reviewScenario(region,baseline,price);
   const discovered=legacyFixture();
   discovered.cash=cash;
   discovered.exp.known.push(PILOT_ID);
   const open=reviewScenario(region,discovered,price);
   scenarios.push({priceCase:label,cash,price,hiddenEligible:hidden.gate.eligible,
    discoveredEligible:open.gate.eligible,affordabilityRatio:open.affordabilityRatio});
  }
 }
 return {status:'design-only',pilot:PILOT_ID,requiredExistingRegion:PILOT_PREDECESSOR,
  prices,scenarios,notes:'Synthetic affordability and gate sensitivity only. No income/expense or actual Cloud Save replay.'};
}
module.exports={PILOT_ID,PILOT_PREDECESSOR,CASH_SCENARIOS,proposedPrices,pilotGate,reviewScenario,legacyFixture,evaluatePilot};
if(require.main===module)process.stdout.write(JSON.stringify(evaluatePilot(),null,2)+'\n');
