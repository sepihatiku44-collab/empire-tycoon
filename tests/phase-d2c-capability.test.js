const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {PROTOCOL,EXPECTED_GUARD,verifyCapability,isCurrentCapability}=require('../tools/economy-v2-capability');
const {VERSION}=require('../tools/economy-v2-model');
const edge=fs.readFileSync('supabase/functions/economy-capability/index.ts','utf8');
const oldEdge=fs.readFileSync('supabase/functions/save/index.ts','utf8');
const client=fs.readFileSync('src/economy.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
const capability=()=>({protocol:PROTOCOL,enabled:true,model:VERSION,guard:EXPECTED_GUARD,issuedAt:1000000,expiresAt:1300000});
const trusted={authenticated:true,serverValidated:true};
test('capability requires authenticated and validated server transport',()=>{
 const answer=capability();
 assert.equal(verifyCapability(answer).enabled,false);
 assert.equal(verifyCapability(answer,{authenticated:true}).enabled,false);
 assert.equal(verifyCapability(answer,{serverValidated:true}).enabled,false);
 assert.equal(verifyCapability(answer,trusted).enabled,true);
});
test('missing or mismatched save guard never enables economy',()=>{
 for(const edit of [{guard:'economy-v1'},{model:'economy-v2-wrong'},{enabled:false},{protocol:'bad'}]){
  assert.equal(verifyCapability({...capability(),...edit},trusted).enabled,false);
 }
});
test('capabilities must have no unexpected keys and a short, valid TTL',()=>{
 const a=capability();
 assert.equal(verifyCapability({...a,admin:true},trusted).enabled,false);
 assert.equal(verifyCapability({...a,expiresAt:a.issuedAt+300001},trusted).enabled,false);
 assert.equal(verifyCapability({...a,expiresAt:a.issuedAt},trusted).enabled,false);
 assert.equal(verifyCapability({...a,issuedAt:'1000000'},trusted).enabled,false);
});
test('expiry requires server-time, never local browser time',()=>{
 const c=verifyCapability(capability(),trusted);
 assert.equal(isCurrentCapability(c,1000000),true);
 assert.equal(isCurrentCapability(c,1299999),true);
 assert.equal(isCurrentCapability(c,1300000),false);
 assert.equal(isCurrentCapability(c,Number.NaN),false);
 assert.equal(isCurrentCapability(c,undefined),false);
});
test('candidate edge cannot be enabled by changing only env',()=>{
 assert.match(edge,/const DEPLOYED_SAVE_GUARD = "economy-v1"/);
 assert.match(edge,/const REQUIRED_GUARD = "economy-v2-guard-v1"/);
 assert.match(edge,/guardMatches&&Deno\.env\.get\("ECONOMY_V2_ENABLED"\)==="true"/);
 assert.match(edge,/auth\.auth\.getUser\(token\)/);
 assert.match(edge,/"Cache-Control": "no-store"/);
});
test('production rules and income remain unchanged',()=>{
 assert.match(oldEdge,/@e2e7c29dd0da928ede0f5e68c2157c3a0aec2f58/);
 assert.match(client,/const incOf=id=>/);
 assert.doesNotMatch(client,/economy-v2-capability|economy-v2-model/);
 assert.doesNotMatch(game,/economy-v2-capability|verifyCapability/);
});
test('all server model claims remain disabled until approved guard deployment',()=>{
 const claim={...capability(),guard:'economy-v1'};
 assert.equal(verifyCapability(claim,trusted).enabled,false);
 assert.equal(isCurrentCapability(verifyCapability(claim,trusted),1100000),false);
});
