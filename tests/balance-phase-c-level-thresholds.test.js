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
test('real engine level thresholds are monotonic from level 1 to 60',()=>{
 const result=run(`(()=>{const start=netWorth();const levels=[];for(let target=1;target<=60;target++){const required=25e3*2**((target-1)/2);S.cash=required-(netWorth()-S.cash);levels.push({target,level:level(),worth:netWorth()})}return {start,levels}})()`);
 assert.equal(result.start,25000);
 for(const row of result.levels){assert.ok(row.level>=row.target-1,`level ${row.target} below threshold due to floating precision`);assert.ok(row.level<=row.target);assert.ok(Number.isFinite(row.worth))}
 for(let i=1;i<result.levels.length;i++)assert.ok(result.levels[i].worth>result.levels[i-1].worth);
});
