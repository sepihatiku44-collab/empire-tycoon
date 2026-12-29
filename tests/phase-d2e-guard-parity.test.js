const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync('tools/verify-save-parity.js','utf8');
const workflow=fs.readFileSync('.github/workflows/empire-pages.yml','utf8');
test('Cloud Save parity runs after build for both PR and production',()=>{
 const build=workflow.indexOf('run: ./build.sh');
 const verify=workflow.indexOf('run: node tools/verify-save-parity.js');
 const deploy=workflow.indexOf('name: Upload tested site');
 assert.ok(build>0&&verify>build&&deploy>verify);
});
test('parity harness reads generated Edge and client rules separately',()=>{
 assert.match(source,/supabase\/functions\/save\/rules\.js/);
 assert.match(source,/\['economy','trade','risk','guard'\]/);
 assert.match(source,/JSON\.stringify\(first\)===JSON\.stringify\(second\)/);
});
test('parity covers legitimate saves and tampering scenarios',()=>{
 for(const name of ['first save','honest income','losses allowed','implausible income','corrupt building level','corrupt currency','too fast time'])
   assert.ok(source.includes(name),name+' missing');
 assert.match(source,/if\(rejected\.some\(x=>!x\.why\)\)/);
 assert.match(source,/if\(accepted\.some\(x=>x\.why\)\)/);
});
test('parity harness never asserts production Supabase deployment is known',()=>{
 assert.match(source,/remoteSupabaseVerified:false/);
 assert.doesNotMatch(source,/fetch\(|supabase\.co|SUPABASE_SERVICE_ROLE_KEY/);
});

test('generated client/Edge parity includes mixed fleet and over-cap probes',()=>{
 assert.match(source,/mixed ten-unit fleet change/);
 assert.match(source,/over-cap mixed fleet tampering/);
});
