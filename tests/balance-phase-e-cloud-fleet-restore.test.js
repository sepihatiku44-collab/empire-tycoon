const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

test('serialized cloud company restores ten mixed trucks, ten trains, and ten mixed ships unchanged',()=>{
 const economy=fs.readFileSync(path.resolve(__dirname,'../build/economy.js'),'utf8');
 const game=fs.readFileSync(path.resolve(__dirname,'../build/game.js'),'utf8');
 const start=game.indexOf('function readSave(alt)');
 const end=game.indexOf('let shipsCut',start);
 assert.ok(start>=0&&end>start,'compiled readSave must be located');
 const readSaveSource=game.slice(start,end);
 const ctx=vm.createContext({Date,Math,console:{log(){},warn(){},error(){}}});
 const result=JSON.parse(JSON.stringify(vm.runInContext(economy+'\n'+readSaveSource+\`
  ;(()=>{const saved=fresh();saved.started=true;saved.saved=Date.now();
    saved.veh.van=9;saved.veh.box=1;saved.trains=10;
    saved.ships.feeder=6;saved.ships.freight=4;
    const cloudText=JSON.stringify(saved);
    const restored=readSave(JSON.parse(cloudText));
    if(!restored)throw Error('Failed to restore save');
    return {trucks:vehCount.call(null),vehicles:restored.veh,
      trains:restored.trains,ships:restored.ships,
      truckTotal:Object.values(restored.veh).reduce((a,b)=>a+b,0),
      shipTotal:Object.values(restored.ships).reduce((a,b)=>a+b,0),
      started:restored.started,version:restored.v};
  })()\`,ctx,{timeout:5000})));
 assert.equal(result.started,true);
 assert.equal(result.version,1);
 assert.equal(result.vehicles.van,9);
 assert.equal(result.vehicles.box,1);
 assert.equal(result.truckTotal,10);
 assert.equal(result.trains,10);
 assert.equal(result.ships.feeder,6);
 assert.equal(result.ships.freight,4);
 assert.equal(result.shipTotal,10);
});
