// Test-only dual-clock driver. Does not import or mutate production economy state.
// An engine adapter must inject actual game actions before this is a gameplay simulation.
const assert=require('node:assert/strict');
function createDualClock({startMs=Date.UTC(2026,11,29),onTick,onDay}={}){
 assert.ok(Number.isFinite(startMs));
 let nowMs=startMs,gameSeconds=0;
 const day=ms=>Math.floor((ms+288e5)/864e5);
 function advance(seconds,{stepSeconds=60}={}){
  assert.ok(Number.isFinite(seconds)&&seconds>=0,'seconds must be nonnegative and finite');
  assert.ok(Number.isFinite(stepSeconds)&&stepSeconds>0,'stepSeconds must be positive');
  let remaining=seconds;
  while(remaining>0){
   const step=Math.min(remaining,stepSeconds);
   const previousDay=day(nowMs);
   nowMs+=step*1000;gameSeconds+=step;
   if(onTick)onTick(step,{nowMs,gameSeconds});
   const nextDay=day(nowMs);
   if(onDay)for(let d=previousDay+1;d<=nextDay;d++)onDay(d,{nowMs,gameSeconds});
   remaining-=step;
  }
  return snapshot();
 }
 function snapshot(){return Object.freeze({nowMs,gameSeconds,day:day(nowMs)})}
 return Object.freeze({advance,snapshot});
}
module.exports={createDualClock};
