// Execute the TypeScript-compiled production economy in an isolated Node VM.
// No browser globals, localStorage, fetch, Cloud Save or network are exposed.
// This adapter currently supports state initialization and read-only snapshots.
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
function createEngineSnapshot(){
 const file=path.resolve(__dirname,'../../build/economy.js');
 if(!fs.existsSync(file))throw Error('Run TypeScript compilation (tsc) before engine adapter tests');
 const source=fs.readFileSync(file,'utf8');
 const context=vm.createContext({console:{log(){},warn(){},error(){}},Date,Math,Number,String,Object,Array,JSON,Set,Map,Infinity,NaN});
 const result=vm.runInContext(source+'\n;({cash:S.cash,level:level(),netWorth:netWorth(),maps:[...S.maps],hq:S.hq,builders:builders(),fleetMax:FLEET_MAX})',context,{filename:'economy.js',timeout:5000});
 return JSON.parse(JSON.stringify(result));
}
module.exports={createEngineSnapshot};
