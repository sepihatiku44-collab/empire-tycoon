'use strict';
/**
 * D2f read-only Supabase diagnostic.
 * Manual invocation only; this code never writes account saves or SQL.
 * A GET readiness response CANNOT prove the live save guard revision.
 */
const PRODUCTION_PROJECT='iiyzjmcytjpfivcppmle';
const TIMEOUT_MS=8000;
function endpoint(base,fn){
 const u=new URL(base);
 if(u.protocol!=='https:' || !/^[a-z0-9-]+\.supabase\.co$/.test(u.hostname) ||
    u.username||u.password||u.port||u.pathname!=='/'&&u.pathname!==''||u.search||u.hash)
   throw new Error('Only root HTTPS Supabase project URLs are permitted');
 return new URL('/functions/v1/'+fn,u).href;
}
function evaluateProbe({status,body=null,error=null},name){
 if(error)return {endpoint:name,status:'unreachable',http:null,detail:'network_or_timeout'};
 if(name==='save'){
  if(status===200&&body&&body.ready===true)return {endpoint:name,status:'health_ok',http:status,detail:'GET only; guard revision NOT verified'};
  if(status===200&&body&&body.ready===false)return {endpoint:name,status:'health_failed',http:status,detail:'save_guard_not_ready'};
  if(status===401||status===403)return {endpoint:name,status:'auth_required',http:status,detail:'gateway_requires_token; no account used'};
  if(status===404)return {endpoint:name,status:'not_deployed',http:status,detail:'endpoint_missing'};
  return {endpoint:name,status:'inconclusive',http:status,detail:'unexpected_read_only_response'};
 }
 // An unauthenticated response MUST NOT enable economy capability.
 if(status===401||status===403)return {endpoint:name,status:'access_protected',http:status,detail:'expected_no_anonymous_access'};
 if(status===404)return {endpoint:name,status:'not_deployed',http:status,detail:'endpoint_missing'};
 if(status===200 && body && body.enabled===false)return {endpoint:name,status:'disabled',http:status,detail:'economy_not_enabled'};
 return {endpoint:name,status:'inconclusive',http:status,detail:'no_authenticated_guard_version_proof'};
}
async function getJson(url,{fetchImpl=fetch,apiKey,timeoutMs=TIMEOUT_MS}={}){
 const controller=new AbortController();
 const cancel=setTimeout(()=>controller.abort(),timeoutMs);
 try{
  const headers={Accept:'application/json','Cache-Control':'no-store'};
  if(apiKey)headers.apikey=apiKey;
  const response=await fetchImpl(url,{method:'GET',headers,signal:controller.signal,redirect:'error'});
  let body=null;
  try{const raw=await response.text();if(raw.length<=16384)body=JSON.parse(raw)}catch{}
  return {status:response.status,body};
 }catch{return {status:null,error:true}}
 finally{clearTimeout(cancel)}
}
async function probe({baseUrl,apiKey,fetchImpl}={}){
 if(!baseUrl)throw Error('A project URL is required explicitly');
 const root=new URL(baseUrl),isProduction=root.hostname===PRODUCTION_PROJECT+'.supabase.co';
 // Two GET requests only. No user auth or service-role credentials are accepted.
 const results=[];
 for(const name of ['save','economy-capability']){
  const url=endpoint(baseUrl,name);
  const result=await getJson(url,{fetchImpl,apiKey});
  results.push(evaluateProbe(result,name));
 }
 return {
  project:isProduction?'production':'other_supabase_project',
  mode:'read_only_get',
  checks:results,
  saveGuardRevisionVerified:false,
  medalSqlVerified:false,
  authenticatedCanaryVerified:false,
  economyV2ProductionReady:false,
  warning:'GET health cannot identify the deployed pinned save guard or prove an authenticated save. Supabase admin checks remain required.'
 };
}
async function main(){
 if(process.argv.includes('--help')){
  process.stdout.write('Read-only usage: EMPIRE_SUPABASE_URL=https://<project>.supabase.co node tools/probe-supabase-readiness.js --read-only\n');
  return;
 }
 if(!process.argv.includes('--read-only'))throw Error('Explicit --read-only is required; no live probing in CI');
 const output=await probe({baseUrl:process.env.EMPIRE_SUPABASE_URL,apiKey:process.env.EMPIRE_SUPABASE_PUBLISHABLE_KEY});
 process.stdout.write(JSON.stringify(output,null,2)+'\n');
 // Non-200 diagnostics do not assert a production incident; return JSON for administrator inspection.
}
if(require.main===module)main().catch(err=>{console.error(err.message);process.exitCode=1});
module.exports={endpoint,evaluateProbe,getJson,probe,PRODUCTION_PROJECT};
