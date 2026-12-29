const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

function run(expression){
 const source=fs.readFileSync(path.resolve(__dirname,'../build/economy.js'),'utf8');
 const context=vm.createContext({Date,Math,console:{log(){},warn(){},error(){}}});
 return JSON.parse(JSON.stringify(vm.runInContext(source+'\n;('+expression+')',context,{timeout:5000})));
}

test('mixed truck and ship models share their respective ten-unit category caps',()=>{
 const result=run(`(()=>{
  S.cash=1e12;
  S.veh.van=9;S.veh.box=1;
  S.ships.feeder=6;S.ships.freight=4;
  const trucksBefore=vehCount(),shipsBefore=shipCount(),cashBefore=S.cash;
  const extraVan=A.veh('van');
  const extraBox=A.veh('box');
  const extraFeeder=A.ship('feeder');
  const extraMega=A.ship('mega');
  return {cap:FLEET_MAX,shipsCap:SHIP_MAX,trucksBefore,shipsBefore,cashBefore,
   extraVan,extraBox,extraFeeder,extraMega,
   trucksAfter:vehCount(),shipsAfter:shipCount(),cashAfter:S.cash};
 })()`);
 assert.equal(result.cap,10);
 assert.equal(result.shipsCap,10);
 assert.equal(result.trucksBefore,10);
 assert.equal(result.shipsBefore,10);
 assert.equal(result.extraVan,false);
 assert.equal(result.extraBox,false);
 assert.equal(result.extraFeeder,false);
 assert.equal(result.extraMega,false);
 assert.equal(result.trucksAfter,10);
 assert.equal(result.shipsAfter,10);
 assert.equal(result.cashAfter,result.cashBefore);
});
