const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

// Simulated revision decision, not a live Supabase or authenticated account test.
const revisionSource=fs.readFileSync(path.join(__dirname,'../supabase/functions/save/revisions.js'),'utf8');
const load=()=>import('data:text/javascript,'+encodeURIComponent(revisionSource));
const snapshot=(saved,level,buildDone)=>JSON.stringify({
 v:1,started:true,saved,cash:25000,name:'Test Company',
 b:{'1:2':{k:'shop1',l:level,done:buildDone,v:5000}},maps:[1],map:1
});
function mockServer(decide){
 let current=null,ledger=[{id:1,amount:100,reason:'admin-gift'}];
 return {
  save({base,saved,data,force=false}){
   const action=decide(current,{base,saved,force},data);
   if(action==='write'){current={saved,data};return {ok:true,action};}
   if(action==='replay')return {ok:true,action};
   return {ok:false,action,cloud:current?{...current}:null};
  },
  snapshot(){return current?{...current}:null},
  wallet(){return ledger.reduce((n,x)=>n+x.amount,0)},
  spend(id,amount){
   if(ledger.some(x=>x.id===id))return false;
   if(this.wallet()<amount)throw Error('Insufficient gems');
   ledger.push({id,amount:-amount,reason:'test-purchase'});
   return true;
  },
  entries(){return [...ledger]}
 };
}
test('MAP-R5f.3 two-device offline construction preserves confirmed Cloud and rejects stale edit',async()=>{
 const {decideSaveRevision:decide}=await load(),server=mockServer(decide);
 const first=snapshot(100,1,500),a=server.save({base:0,saved:100,data:first});
 assert.equal(a.ok,true);
 const deviceAOffline=snapshot(102,2,800);
 const deviceB=snapshot(101,1,0);
 assert.equal(server.save({base:100,saved:101,data:deviceB}).ok,true);
 const conflict=server.save({base:100,saved:102,data:deviceAOffline});
 assert.equal(conflict.ok,false);
 assert.equal(conflict.action,'clash');
 assert.equal(server.snapshot().data,deviceB);
 assert.equal(JSON.parse(deviceAOffline).b['1:2'].l,2);
 assert.equal(JSON.parse(conflict.cloud.data).b['1:2'].l,1);
});
test('MAP-R5f.3 ambiguous network timeout acknowledges identical replay once',async()=>{
 const {decideSaveRevision:decide}=await load(),server=mockServer(decide);
 const original=snapshot(101,2,500);
 assert.equal(server.save({base:0,saved:101,data:original}).action,'write');
 // First response is intentionally lost to the simulated network.
 assert.equal(server.save({base:0,saved:101,data:original}).action,'replay');
 assert.equal(server.snapshot().data,original);
 assert.equal(server.save({base:0,saved:101,data:snapshot(101,3,500)}).action,'clash');
});
test('MAP-R5f.3 distinct premium ledger retains wallet independently of company conflict',async()=>{
 const {decideSaveRevision:decide}=await load(),server=mockServer(decide);
 const first=snapshot(100,1,0);server.save({base:0,saved:100,data:first});
 assert.equal(server.spend('purchase-1',30),true);
 assert.equal(server.spend('purchase-1',30),false);
 assert.equal(server.wallet(),70);
 const old=snapshot(101,2,0),fresh=snapshot(102,1,0);
 assert.equal(server.save({base:100,saved:102,data:fresh}).ok,true);
 assert.equal(server.save({base:100,saved:101,data:old}).action,'clash');
 assert.equal(server.wallet(),70);
 assert.equal(server.entries().length,2);
});
test('MAP-R5f.3 SQL wallet is independent, server authoritative, with transactional locks',()=>{
 const sql=fs.readFileSync(path.join(__dirname,'../supabase/gems.sql'),'utf8');
 const shop=fs.readFileSync(path.join(__dirname,'../src/shop.ts'),'utf8');
 assert.match(sql,/create table public\.gem_ledger/);
 assert.match(sql,/select sum\(amount\) from public\.gem_ledger/);
 assert.match(sql,/pg_advisory_xact_lock/);
 assert.match(sql,/insert into public\.gem_ledger/);
 assert.match(shop,/rpc\('gem_wallet'\)/);
 assert.match(shop,/rpc\('spend_gems'/);
});
test('MAP-R5f.3 server re-reads current row after CAS race',()=>{
 const endpoint=fs.readFileSync(path.join(__dirname,'../supabase/functions/save/index.ts'),'utf8');
 assert.match(endpoint,/if \(!hit\.length\) \{/);
 assert.match(endpoint,/const latest = must\(await db\.from\("saves"\)\.select\("saved,data"\)/);
 assert.match(endpoint,/return reply\(\{ clash: true, saved: latest\?\.saved \?\? 0, data: latest\?\.data \?\? null \}, 409\)/);
});
