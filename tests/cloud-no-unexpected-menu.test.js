const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const cloud=fs.readFileSync('src/cloud.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
function span(a,b){
 const i=cloud.indexOf(a),j=cloud.indexOf(b,i+a.length);
 assert.ok(i>=0&&j>i,'Missing segment '+a);
 return cloud.slice(i,j);
}
const refused=span('function refused(r: any) {','/* the public leaderboard');
const write=span('async function write(force = false) {','/* A rejected Cloud Save');
const sync=span('async function sync() {','/* Nothing is written straight');
test('rejected cloud saves pause sync, not playing state or browser navigation',()=>{
 assert.match(refused,/ready = false/);
 assert.match(refused,/const backedUp = backupLocal\(mine\)/);
 assert.doesNotMatch(refused,/playing\s*=\s*false/);
 assert.doesNotMatch(refused,/location\.reload\(\)/);
 assert.match(refused,/Keep playing on this device/);
 assert.match(refused,/Restore last verified Cloud save \(restarts game\)/);
});
test('restore from rejected cloud requires explicit user confirmation',()=>{
 const handler=refused.split('[data-cloud-decision="restore"]').slice(1).join('');
 assert.match(handler,/confirm\('Restore the last checked Cloud save\?/);
 assert.match(handler,/apply\(r\)/);
 assert.ok(handler.indexOf("confirm('Restore")<handler.indexOf('apply(r)'));
});
test('server rejection cannot fall through into cloud upload',()=>{
 assert.match(write,/if \(r.refused\) refused\(r\)/);
 assert.match(refused,/say\('Cloud save rejected\. No automatic restart/);
 assert.match(write,/if \(!user \|\| !ready \|\| clash \|\| busy/);
});
test('cloud conflict after save prompts instead of automatically applying remote snapshot',()=>{
 assert.match(write,/else if \(r.clash\)/);
 assert.match(write,/clash = r; ask\(\)/);
 assert.doesNotMatch(write,/if \(!useCloud\(r, d\)\)/);
});
test('cloud login arriving during gameplay cannot silently replace active company',()=>{
 assert.match(sync,/if \(playing\) \{ clash = c; return ask\(\); \}/);
 assert.match(sync,/if \(playing && !equivalent\(mine, remote\)\) \{ clash = c; return ask\(\); \}/);
});
test('normal game save and local recovery remain intact',()=>{
 assert.match(game,/localStorage\.setItem\(KEY,JSON\.stringify\(S\)\)/);
 assert.match(cloud,/empire-tycoon-recovery-/);
 assert.match(cloud,/function apply\(c: any\)/);
});
