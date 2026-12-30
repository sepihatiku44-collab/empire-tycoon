const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

// MAP-R5f: real compiled restore path, plus source contracts for the cloud boundary.
// These are synthetic offline tests, NOT authenticated Supabase or physical iPhone QA.
const economy=fs.readFileSync(path.resolve(__dirname,'../build/economy.js'),'utf8');
const game=fs.readFileSync(path.resolve(__dirname,'../build/game.js'),'utf8');
const cloud=fs.readFileSync(path.resolve(__dirname,'../src/cloud.ts'),'utf8');
const endpoint=fs.readFileSync(path.resolve(__dirname,'../supabase/functions/save/index.ts'),'utf8');
const start=game.indexOf('function readSave(alt)'),end=game.indexOf('let shipsCut',start);
assert.ok(start>=0&&end>start,'compiled readSave is required');
const restore=game.slice(start,end);
function run(code){
 const ctx=vm.createContext({Date,Math,console:{log(){},warn(){},error(){}}});
 return JSON.parse(JSON.stringify(vm.runInContext(economy+'\n'+restore+'\n;('+code+')',ctx,{timeout:15000})));
}

test('MAP-R5f older v1 save keeps valid built and pending buildings across restore',()=>{
 const r=run(`(()=>{
  const d=fresh(),p=PLOTS[1].find(p=>p.zone==='C'&&p.size===1);
  d.started=true;d.saved=1700000000000;d.b[p.id]={k:'shop1',l:2,done:1700000060000,v:5000};
  delete d.offers;delete d.autoBuy;delete d.set;
  const restored=readSave(JSON.parse(JSON.stringify(d)));
  return {ok:!!restored,building:restored?.b[p.id],saved:restored?.saved,
   map:restored?.map,hasSettings:!!restored?.set,hasAuto:!!restored?.autoBuy};
 })()`);
 assert.equal(r.ok,true);
 assert.equal(r.building.k,'shop1');assert.equal(r.building.l,2);
 assert.equal(r.building.done,1700000060000);
 assert.equal(r.saved,1700000000000);assert.equal(r.map,1);
 assert.equal(r.hasSettings,true);assert.equal(r.hasAuto,true);
});
test('MAP-R5f invalid or future-selected map cannot load unregistered buildings',()=>{
 const r=run(`(()=>{
  const d=fresh();d.started=true;d.saved=1700000000000;
  d.map=18;d.maps=[1,18];d.b['18:0']={k:'shop1',l:1,v:5000};
  const x=readSave(JSON.parse(JSON.stringify(d)));
  return {selected:x.map,phantom:!!x.b['18:0'],owned:x.maps,registered:!!MAPS[18],
   rejectsVersion:readSave({v:2,cash:25e3})===null,
   rejectsCash:readSave({v:1,cash:Infinity})===null};
 })()`);
 assert.equal(r.selected,1);
 assert.equal(r.phantom,false);assert.equal(r.registered,false);
 assert.equal(r.rejectsVersion,true);assert.equal(r.rejectsCash,true);
 // Known outstanding issue: owned map IDs are NOT fully sanitized yet.
 assert.ok(r.owned.includes(18),'document the current owned-map sanitation gap');
});
test('MAP-R5f client keeps an unsaved company in memory during network failure',()=>{
 assert.match(cloud,/if\(error\)throw error/);
 assert.match(cloud,/reason:'Network or server error'/);
 assert.match(cloud,/if\(!res\.ok\)\{warnUnsaved\(/);
 assert.match(cloud,/Recent progress is only in memory\. Do not close or reload this tab/);
 assert.match(cloud,/Download emergency backup JSON/);
 assert.doesNotMatch(cloud,/localStorage\.(setItem|removeItem|clear)\(/);
 assert.doesNotMatch(cloud,/location\.reload\(\)/);
});
test('MAP-R5f conflicting cloud revision is not treated as an acknowledged save',()=>{
 assert.match(endpoint,/decideSaveRevision\(row, body, text\)/);
 assert.match(endpoint,/\.eq\("saved", row\.saved\)/);
 assert.match(cloud,/if\(r\?\.clash&&parse\(r\)\)/);
 assert.match(cloud,/clash=r;legacy=d;ask\(\)/);
 assert.match(cloud,/if\(!r\?\.ok\)/);
 // A clash is not a success; no automatic field-level merger is implemented.
 assert.doesNotMatch(cloud,/mergeBuildings\(|mergeDiamonds\(/);
});
test('MAP-R5f premium Gems are a separate server wallet and not inferred from S.cash',()=>{
 const shop=fs.readFileSync(path.resolve(__dirname,'../src/shop.ts'),'utf8');
 const gameSrc=fs.readFileSync(path.resolve(__dirname,'../src/game.ts'),'utf8');
 assert.match(gameSrc,/WALLET\.gems/);
 assert.match(shop,/gems/);
 assert.match(endpoint,/guard\.check\(prev, next, row\?\.meta \?\? null, now\)/);
 // Thus company-save tests cannot certify premium Diamonds/Gems ledger integrity.
});
test('MAP-R5f release gate: planned region 18 remains absent from live map registry',()=>{
 const src=fs.readFileSync(path.resolve(__dirname,'../src/economy.ts'),'utf8');
 const reg=src.slice(src.indexOf('const MAPS='),src.indexOf('const DIST='));
 assert.doesNotMatch(reg,/\b18:\s*\{/);
});

test('MAP-R5f.2 exact replay only: same timestamp with changed buildings is a conflict',async()=>{
 const src=fs.readFileSync(path.resolve(__dirname,'../supabase/functions/save/revisions.js'),'utf8');
 const {decideSaveRevision:decide}=await import('data:text/javascript,'+encodeURIComponent(src));
 const a=JSON.stringify({v:1,saved:100,b:{'1:1':{k:'shop1',l:1}}});
 const b=JSON.stringify({v:1,saved:100,b:{'1:1':{k:'shop1',l:2}}});
 const row={saved:100,data:a};
 const newer=JSON.stringify({v:1,saved:101,b:{'1:1':{k:'shop1',l:2}}});
 const older=JSON.stringify({v:1,saved:99,b:{'1:1':{k:'shop1',l:2}}});
 assert.equal(decide(row,{saved:100,base:100},a),'replay');
 assert.equal(decide(row,{saved:100,base:100},b),'clash');
 assert.equal(decide(row,{saved:101,base:99},newer),'clash');
 assert.equal(decide(row,{saved:101,base:99,force:true},newer),'clash');
 assert.equal(decide(row,{saved:99,base:100,force:true},older),'stale');
 assert.equal(decide(row,{saved:101,base:100},newer),'write');
 assert.equal(decide(null,{saved:101,base:0},newer),'write');
 assert.equal(decide(null,{saved:101,base:100},newer),'clash');
 assert.equal(decide(row,{saved:NaN,base:100},b),'invalid');
 assert.equal(decide(row,{saved:101,base:-1},newer),'invalid')
 assert.equal(decide(row,{saved:101,base:100},b),'invalid');
});
test('MAP-R5f.2 server guards a stale write before any economy or leaderboard side effects',()=>{
 const revision=endpoint.indexOf('const decision = decideSaveRevision(row, body, text)');
 const validation=endpoint.indexOf('const r = guard.check(prev, next, row?.meta ?? null, now)');
 const update=endpoint.indexOf('.eq("saved", row.saved)');
 assert.ok(revision>0 && validation>revision && update>validation);
 assert.match(endpoint,/decision === "replay"/);
 assert.match(endpoint,/decision === "clash"/);
 assert.match(endpoint,/decision === "stale"/);
});
