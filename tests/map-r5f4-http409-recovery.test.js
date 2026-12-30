const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const cloud=fs.readFileSync('src/cloud.ts','utf8');
const endpoint=fs.readFileSync('supabase/functions/save/index.ts','utf8');
// Execute the actual extracted error-response decoder without a browser/Supabase account.
const start=cloud.indexOf('  const cloudReply=async(data:any,error:any)=>');
const end=cloud.indexOf('  const closeAsk=',start);
assert.ok(start>0&&end>start,'cloudReply implementation exists');
const extracted=cloud.slice(start,end).replace('  const cloudReply=async(data:any,error:any)=>','  const cloudReply=async(data,error)=>');
const cloudReply=Function(extracted+';return cloudReply;')();
test('MAP-R5f4 Supabase HTTP 409 JSON body is preserved for explicit conflict choice',async()=>{
 const payload={clash:true,saved:123,data:JSON.stringify({v:1,started:true,saved:123,cash:25000,b:{'1:2':{k:'shop1',l:2}}})};
 const error={context:{status:409,json:async()=>payload}};
 assert.deepEqual(await cloudReply(null,error),payload);
 assert.match(cloud,/if\(r\?\.clash&&parse\(r\)\)/);
 assert.match(cloud,/clash=r;legacy=d;ask\(\)/);
});
test('MAP-R5f4 non-HTTP network errors stay rejected, no success message',async()=>{
 const err=new Error('offline');
 await assert.rejects(cloudReply(null,err),/offline/);
 assert.deepEqual(await cloudReply({ok:true},null),{ok:true});
 assert.match(cloud,/reason:'Network or server error'/);
});
test('MAP-R5f4 invalid response JSON does not become a confirmed upload',async()=>{
 const err={context:{status:409,json:async()=>{throw Error('bad JSON')}}};
 await assert.rejects(cloudReply(null,err));
 assert.match(cloud,/if\(!r\?\.ok\)/);
});
test('MAP-R5f4 conflict dialog offers backup and requires confirmation before loading cloud',()=>{
 assert.match(cloud,/data-cloud-choice="export"/);
 assert.match(cloud,/empire-tycoon-conflict-device-backup\.json/);
 assert.match(cloud,/Unsaved device buildings may be lost/);
 assert.match(cloud,/z-index:29/);
 assert.match(cloud,/JSON\.stringify\(a\)===JSON\.stringify\(b\)/);
 assert.doesNotMatch(cloud,/localStorage\.setItem\(/);
});
test('MAP-R5f4 server uses actual 409 and returns latest revision after CAS failure',()=>{
 assert.match(endpoint,/return reply\(\{ clash: true, saved: latest\?\.saved \?\? 0, data: latest\?\.data \?\? null \}, 409\)/);
 assert.match(endpoint,/const decision = decideSaveRevision\(row, body, text\)/);
});
