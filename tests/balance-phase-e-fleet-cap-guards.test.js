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

test('real fleet purchase actions reject a new unit at each category cap of 10',()=>{
 const result=run(`(()=>{
  S.cash=1e12;
  S.veh.van=10;
  S.trains=10;
  S.ships.feeder=10;
  const cashBefore=S.cash;
  const truck=A.veh('van');
  const train=A.train();
  const ship=A.ship('feeder');
  return {cap:FLEET_MAX,shipCap:SHIP_MAX,truck,train,ship,
   trucks:S.veh.van,trains:S.trains,ships:S.ships.feeder,cashBefore,cashAfter:S.cash};
 })()`);
 assert.equal(result.cap,10);
 assert.equal(result.shipCap,10);
 assert.equal(result.truck,false);
 assert.equal(result.train,false);
 assert.equal(result.ship,false);
 assert.equal(result.trucks,10);
 assert.equal(result.trains,10);
 assert.equal(result.ships,10);
 assert.equal(result.cashAfter,result.cashBefore);
});
