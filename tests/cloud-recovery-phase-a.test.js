const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync('src/cloud.ts','utf8');
const start = source.indexOf('  async function sync() {');
const end = source.indexOf('\n  /* Nothing is written straight to the database',start);
assert.ok(start >= 0 && end > start,'cloud sync function found');
const syncSource=source.slice(start,end);

const company=(saved,cash=100)=>({v:1,started:true,saved,cash,earned:200,name:'Test Co'});
async function caseSync({localSave,cloudSave,markSaved=null,restorePending=false}) {
  const who={id:'player-1'},calls=[];
  const keys=new Map(restorePending?[['empire-tycoon-restore-pending',who.id]]:[]);
  const ctx={
    user:who,ready:false,clash:null,
    fetchRow:async()=>cloudSave?{saved:cloudSave.saved,data:JSON.stringify(cloudSave)}:null,
    local:()=>localSave,
    parse:r=>JSON.parse(r.data),
    mark:()=>markSaved===null?null:{saved:markSaved},
    equivalent:(a,b)=>a?.saved===b?.saved&&a?.cash===b?.cash&&a?.name===b?.name&&a?.earned===b?.earned,
    setMark:n=>calls.push('mark:'+n),
    useCloud:()=>{calls.push('useCloud');return true},
    write:()=>calls.push('write'),
    ask:()=>calls.push('ask'),
    say:msg=>calls.push('say:'+msg),
    fail:e=>{throw e},
    sessionStorage:{getItem:k=>keys.get(k)||null,removeItem:k=>keys.delete(k)},
    setTimeout:()=>{},playing:false
  };
  vm.createContext(ctx);
  vm.runInContext(syncSource+'\nthis.runSync=sync;',ctx);
  await ctx.runSync();
  return {calls,ready:ctx.ready,clash:ctx.clash,keys};
}
test('same cloud baseline and newer local progress uploads, without overwriting',async()=>{
  const r=await caseSync({localSave:company(200),cloudSave:company(100),markSaved:100});
  assert.equal(r.ready,true);
  assert.ok(r.calls.includes('write'));
  assert.ok(!r.calls.includes('useCloud'));
});
test('outdated device state uses newer cloud even with matching mark',async()=>{
  const r=await caseSync({localSave:company(90),cloudSave:company(100),markSaved:100});
  assert.ok(r.calls.includes('useCloud'));
  assert.ok(!r.calls.includes('write'));
});
test('unrelated newer local save requires explicit choice before replacement',async()=>{
  const r=await caseSync({localSave:company(200),cloudSave:company(100)});
  assert.ok(r.calls.includes('ask'));
  assert.ok(!r.calls.includes('useCloud'));
  assert.ok(!r.calls.includes('write'));
});
test('older local device copy prefers cloud automatically',async()=>{
  const r=await caseSync({localSave:company(80),cloudSave:company(100)});
  assert.ok(r.calls.includes('useCloud'));
  assert.ok(!r.calls.includes('ask'));
});
test('explicit recovery restore requires choice before overwriting cloud',async()=>{
  const r=await caseSync({localSave:company(200),cloudSave:company(100),markSaved:100,restorePending:true});
  assert.ok(r.calls.includes('ask'));
  assert.ok(!r.calls.includes('write'));
  assert.equal(r.keys.has('empire-tycoon-restore-pending'),false);
});
test('recovery UI is wired to settings and requires confirmation',()=>{
  const game=fs.readFileSync('src/game.ts','utf8');
  assert.match(source,/recoveryPanel,\s*available:/);
  assert.match(source,/data-a="crecovery"/);
  assert.match(source,/Download backup JSON/);
  assert.match(source,/confirm\('Restore this backup/);
  assert.match(game,/crecovery:\(\)=>CLOUD\.recoveryPanel\(\)/);
});
test('rejected save is backed up before applying cloud',()=>{
  const refused=source.slice(source.indexOf('  function refused('),source.indexOf('\n  /* the public leaderboard',source.indexOf('  function refused(')));
  assert.ok(refused.indexOf('backupLocal(local())')<refused.indexOf('apply(r)'));
});
