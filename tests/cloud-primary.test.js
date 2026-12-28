const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('src/cloud.ts', 'utf8');
const start = source.indexOf('  const equivalent = ');
const end = source.indexOf('\n  function show()', start);
assert.ok(start >= 0 && end > start, 'cloud-first helper exists');
const helpers = source.slice(start, end).replaceAll(': any', '').replaceAll(': boolean', '');
function context(opts = {}) {
  const saved = new Map();
  const actions = [];
  const ctx = {
    user: { id: 'test-user' }, ready: false, clash: null,
    localStorage: {
      getItem: k => saved.get(k) || null,
      setItem: (k,v) => { if (opts.failBackup) throw Error('no storage'); saved.set(k,v); }
    },
    parse: c => JSON.parse(c.data),
    setMark: v => actions.push(['mark',v]),
    say: v => actions.push(['status',v]),
    apply: c => actions.push(['apply',c.saved]),
    ask: () => actions.push(['ask'])
  };
  vm.createContext(ctx);
  vm.runInContext(helpers+'\nthis.test = {equivalent,backupLocal,useCloud}',ctx);
  return {ctx,saved,actions,api:ctx.test};
}
const company = (saved, money) => ({v:1,started:true,name:'Sterk Enterprise',saved,cash:money,earned:7350000000000});
const cloud = d => ({saved:d.saved,data:JSON.stringify(d)});
test('same cloud and device save never asks or reloads',()=>{
  const c=context(),d=company(1000,3950000000000);
  assert.equal(c.api.useCloud(cloud(d),d),true);
  assert.equal(c.ctx.ready,true);
  assert.equal(c.actions.some(a=>a[0]==='ask'||a[0]==='apply'),false);
});
test('different cloud save takes precedence but keeps device recovery copy',()=>{
  const c=context(),remote=company(1100,3900000000000),device=company(1200,3950000000000);
  assert.equal(c.api.useCloud(cloud(remote),device),true);
  assert.equal(c.actions.some(a=>a[0]==='apply'),true);
  const backup=JSON.parse(c.saved.get('empire-tycoon-recovery-test-user'));
  assert.equal(backup.saved,1200);
  assert.equal(backup.cash,3950000000000);
});
test('failed recovery write never silently overwrites a divergent device save',()=>{
  const c=context({failBackup:true});
  c.api.useCloud(cloud(company(1100,5)),company(1200,9));
  assert.equal(c.actions.some(a=>a[0]==='apply'),false);
  assert.equal(c.actions.some(a=>a[0]==='ask'),true);
});
test('previous newer recovery backup is preserved',()=>{
  const c=context(),k='empire-tycoon-recovery-test-user';
  c.saved.set(k,JSON.stringify(company(5000,55)));
  assert.equal(c.api.backupLocal(company(2000,22)),true);
  assert.equal(JSON.parse(c.saved.get(k)).saved,5000);
});
test('remote cloud mismatch offers a choice instead of involuntary reload',()=>{
  assert.match(source,/if \(useCloud\(c, mine\)\) return/);
  assert.match(source,/else if \(r\.clash\) \{/);
  assert.match(source,/if \(parse\(r\)\) \{ clash = r; ask\(\)/);
  assert.doesNotMatch(source,/else if \(r\.clash\) \{ ready = false; if \(!useCloud\(r, d\)\)/);
  assert.match(source,/m\.saved === c\.saved/);
});
