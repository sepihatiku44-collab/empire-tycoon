const test=require('node:test');
const assert=require('node:assert/strict');
const {auditFiles,readSources}=require('../tools/economy-release-preflight');
const pristine=readSources();

function modified(file,from,to){
 const original=pristine[file];
 assert.ok(original.includes(from),'fixture missing in '+file);
 return {...pristine,[file]:original.replace(from,to)};
}
test('staging release passes production economy isolation preflight',()=>{
 const result=auditFiles(pristine);
 assert.equal(result.ok,true,result.reasons.join('; '));
 assert.equal(result.mode,'staging-only');
 assert.equal(Object.values(result.checks).every(Boolean),true);
});
test('client import or activation of candidate real economy is blocked',()=>{
 const file='src/economy.ts';
 const changed={...pristine,[file]:pristine[file]+'\nconst leak = priceModel({baseIncome:100});'};
 const result=auditFiles(changed);
 assert.equal(result.ok,false);
 assert.ok(result.reasons.some(x=>x.includes('Live economy')));
});
test('switching pinned production Edge validation without review is blocked',()=>{
 const files=modified('supabase/functions/save/index.ts','@e2e7c29dd0da928ede0f5e68c2157c3a0aec2f58','@new-unreviewed-guard');
 const r=auditFiles(files);
 assert.equal(r.ok,false);assert.equal(r.checks.guardPinned,false);
});
test('an environment flag cannot bypass staged endpoint hard stop',()=>{
 const files=modified('supabase/functions/economy-capability/index.ts','const DEPLOYED_SAVE_GUARD = "economy-v1"','const DEPLOYED_SAVE_GUARD = "economy-v2-guard-v1"');
 const r=auditFiles(files);
 assert.equal(r.ok,false);assert.equal(r.checks.candidateDisabled,false);
});
test('removing authenticated server check is detected',()=>{
 const files=modified('supabase/functions/economy-capability/index.ts','auth.auth.getUser(token)','auth.auth.getSession()');
 assert.equal(auditFiles(files).ok,false);
});
test('incompatible model release version is detected',()=>{
 const files=modified('tools/economy-v2-model.js',"const VERSION='economy-v2-candidate-1'","const VERSION='economy-v3-unchecked'");
 assert.equal(auditFiles(files).ok,false);
});
test('negotiator requiring no server validation is rejected',()=>{
 const files=modified('tools/economy-v2-capability.js','authenticated=false,serverValidated=false','authenticated=true,serverValidated=true');
 assert.equal(auditFiles(files).ok,false);
});
test('bundling candidate in the live browser is rejected',()=>{
 const files={...pristine,'build.sh':pristine['build.sh']+'\ncat tools/economy-v2-model.js >> docs/index.html'};
 assert.equal(auditFiles(files).ok,false);
});
