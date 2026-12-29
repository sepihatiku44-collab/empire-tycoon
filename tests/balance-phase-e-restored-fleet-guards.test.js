const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

test('restored mixed fleet stays capped at ten on all three purchase actions',()=>{
 const economy=fs.readFileSync(path.resolve(__dirname,'../build/economy.js'),'utf8');
 const game=fs.readFileSync(path.resolve(__dirname,'../build/game.js'),'utf8');
 const start=game.indexOf('function readSave(alt)');
 const end=game.indexOf('let shipsCut',start);
 assert.ok(start>=0&&end>start,'compiled readSave must be located');
 const context=vm.createContext({Date,Math,console:{log(){},warn(){},error(){}}});
 const expression=`(()=>{
   const before=fresh();before.started=true;before.saved=Date.now();before.cash=1e12;
   before.veh.van=9;before.veh.box=1;before.trains=10;
   before.ships.feeder=6;before.ships.freight=4;
   const restored=readSave(JSON.parse(JSON.stringify(before)));
   if(!restored)throw Error('Cloud save restore rejected');
   S=restored;
   const cashBefore=S.cash;
   const truck=A.veh('semi'),train=A.train(),ship=A.ship('mega');
   return {truck,train,ship,cashBefore,cashAfter:S.cash,
     trucks:vehCount(),trains:S.trains,ships:shipCount(),
     van:S.veh.van,box:S.veh.box,feeder:S.ships.feeder,freight:S.ships.freight};
 })()`;
 const result=JSON.parse(JSON.stringify(vm.runInContext(economy+'\n'+game.slice(start,end)+'\n;'+expression,context,{timeout:5000})));
 assert.equal(result.truck,false);
 assert.equal(result.train,false);
 assert.equal(result.ship,false);
 assert.equal(result.cashAfter,result.cashBefore);
 assert.equal(result.trucks,10);
 assert.equal(result.trains,10);
 assert.equal(result.ships,10);
 assert.equal(result.van,9);
 assert.equal(result.box,1);
 assert.equal(result.feeder,6);
 assert.equal(result.freight,4);
});
