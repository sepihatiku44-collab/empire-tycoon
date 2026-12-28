'use strict';

/**
 * D2b staged economy prototype; NOT imported by the live game or Supabase Edge.
 * The same deterministic model must be reviewed in both client and server before activation.
 * Base income already includes manager, ordinary promotions, construction, and rivalCut.
 * Never apply the in-game 2x promotion twice.
 */
const TIERS=Object.freeze({
 value:Object.freeze({price:0.90,volume:1.17}),
 standard:Object.freeze({price:1,volume:1}),
 premium:Object.freeze({price:1.15,volume:0.85})
});
const VERSION='economy-v2-candidate-1';
const LIMITS=Object.freeze({floor:0.85,ceiling:1.08,maxRivalCampaigns:2});

function validNonnegative(n){return typeof n==='number'&&Number.isFinite(n)&&n>=0}
function boundedInteger(n,limit){return typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=limit}
function priceModel({
 baseIncome, category, tier='standard', playerBusinesses=0,
 rivalCampaigns=0
}){
 if(!validNonnegative(baseIncome)||baseIncome>1e15)throw new RangeError('invalid base income');
 if(!boundedInteger(playerBusinesses,100000))throw new RangeError('invalid business count');
 if(!boundedInteger(rivalCampaigns,100000))throw new RangeError('invalid rival campaign count');
 if(!Object.hasOwn(TIERS,tier))throw new RangeError('unsupported price tier');
 if(typeof category!=='string')throw new TypeError('invalid category');

 // Non-commercial classes are exempt; beginner protection disables competitor price pressure.
 if(category!=='Commercial')
   return {version:VERSION,base:baseIncome,actual:baseIncome,multiplier:1,segment:'unaffected'};
 const x=TIERS[tier];
 const pricing=x.price*x.volume;
 const pressure=playerBusinesses<4?0:Math.min(LIMITS.maxRivalCampaigns,rivalCampaigns)*0.025;
 const raw=pricing*(1-pressure);
 const multiplier=Math.max(LIMITS.floor,Math.min(LIMITS.ceiling,raw));
 return {
   version:VERSION,base:baseIncome,
   actual:baseIncome*multiplier,
   multiplier,
   segment:playerBusinesses<4?'protected':'competitive',
   pricing,pressure
 };
}

/** No destructive migration or state mutation; call site supplies validated numeric snapshot. */
function evaluatePortfolio(buildings){
 if(!Array.isArray(buildings)||buildings.length>100000)throw new TypeError('invalid portfolio');
 let before=0,after=0;
 const outcomes=[];
 for(const b of buildings){
   const decision=priceModel(b);
   before+=decision.base;after+=decision.actual;
   if(!Number.isFinite(before)||!Number.isFinite(after)||before>1e18||after>1e18)
     throw new RangeError('portfolio overflow');
   outcomes.push(decision);
 }
 return {version:VERSION,baseline:before,candidate:after,delta:after-before,
   ratio:before?after/before:1,items:outcomes};
}
module.exports={TIERS,VERSION,LIMITS,priceModel,evaluatePortfolio};
