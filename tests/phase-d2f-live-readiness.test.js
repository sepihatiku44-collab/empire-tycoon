const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {endpoint,evaluateProbe,getJson,probe}=require('../tools/probe-supabase-readiness');

const project='https://iiyzjmcytjpfivcppmle.supabase.co';
function response(status,body){return {status,text:async()=>JSON.stringify(body)}}
test('GET probe allows only HTTPS Supabase project roots, not arbitrary hosts',()=>{
 assert.equal(endpoint(project,'save'),project+'/functions/v1/save');
 for(const url of ['http://example.com','https://example.com','http://iiyzjmcytjpfivcppmle.supabase.co','https://user:secret@foo.supabase.co','https://foo.supabase.co/unsafe','https://foo.supabase.co?x=1'])
  assert.throws(()=>endpoint(url,'save'));
});
test('server health positive cannot be mistaken for guard version verification',()=>{
 const result=evaluateProbe({status:200,body:{ready:true}},'save');
 assert.equal(result.status,'health_ok');
 assert.match(result.detail,/NOT verified/);
});
test('read-only probe makes exactly two GET requests without a bearer token or request body',async()=>{
 const calls=[];
 const fetchImpl=async(url,opts)=>{calls.push({url,opts});return response(200,{ready:true,enabled:false})};
 const result=await probe({baseUrl:project,fetchImpl});
 assert.equal(calls.length,2);
 assert.ok(calls.every(c=>c.opts.method==='GET'));
 assert.ok(calls.every(c=>!('body' in c.opts)));
 assert.ok(calls.every(c=>!('Authorization' in c.opts.headers)));
 assert.equal(result.saveGuardRevisionVerified,false);
 assert.equal(result.medalSqlVerified,false);
 assert.equal(result.authenticatedCanaryVerified,false);
 assert.equal(result.economyV2ProductionReady,false);
 assert.equal(result.project,'production');
});
test('unauthenticated economy endpoint cannot be considered activated',()=>{
 for(const status of [200,401,403,404,500]){
  const result=evaluateProbe({status,body:{enabled:true,guard:'economy-v2-guard-v1'}},'economy-capability');
  assert.notEqual(result.status,'enabled');
 }
});
test('unreachable functions and gateway authentication are noncommittal diagnostics',()=>{
 assert.equal(evaluateProbe({error:true},'save').status,'unreachable');
 assert.equal(evaluateProbe({status:401},'save').status,'auth_required');
 assert.equal(evaluateProbe({status:403},'economy-capability').status,'access_protected');
});
test('publishable key may be provided but service role is never sent implicitly',async()=>{
 const calls=[];
 await getJson(project+'/functions/v1/save',{
  apiKey:'publishable-testing-only',
  fetchImpl:async(url,opts)=>{calls.push(opts);return response(200,{ready:true})}
 });
 assert.equal(calls[0].headers.apikey,'publishable-testing-only');
 assert.equal(calls[0].headers.Authorization,undefined);
});
test('no production mutation code or automated live network invocation',()=>{
 const script=fs.readFileSync('tools/probe-supabase-readiness.js','utf8');
 const workflow=fs.readFileSync('.github/workflows/empire-pages.yml','utf8');
 assert.doesNotMatch(script,/method:\s*['"](POST|PATCH|DELETE|PUT)['"]/);
 assert.doesNotMatch(script,/SUPABASE_SERVICE_ROLE_KEY|supabase\.from\(|functions\.invoke\(/);
 assert.doesNotMatch(workflow,/run:\s*node tools\/probe-supabase-readiness/);
 assert.match(script,/--read-only/);
});
