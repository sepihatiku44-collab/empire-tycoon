'use strict';
/* Phase D2d release preflight. Read-only repository audit. Intentionally makes
   no network calls, Supabase writes, or changes to saved games. */
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const PIN='e2e7c29dd0da928ede0f5e68c2157c3a0aec2f58';
const GUARD_V1='economy-v1';
const GUARD_V2='economy-v2-guard-v1';
const MODEL='economy-v2-candidate-1';

function auditFiles(files, options={}) {
 const reasons=[];
 const get=(file)=>files[file]||'';
 const eq=(actual,want,label)=>{if(actual!==want)reasons.push(label)};
 const has=(file,regex,label)=>{if(!regex.test(get(file)))reasons.push(label)};
 const lacks=(file,regex,label)=>{if(regex.test(get(file)))reasons.push(label)};
 const oldEdge='supabase/functions/save/index.ts';
 const capability='supabase/functions/economy-capability/index.ts';
 const game='src/game.ts', economy='src/economy.ts';
 const model='tools/economy-v2-model.js', negotiator='tools/economy-v2-capability.js';
 // Only staged model, never executable in generated browser HTML at this stage.
 lacks(game,/economy-v2-capability|economy-v2-model|verifyCapability|priceModel\(/,'Game must not activate D2 economy');
 lacks(economy,/economy-v2-capability|economy-v2-model|priceModel\(/,'Live economy must not use v2 candidate');
 lacks('build.sh',/for f in[^\n]*economy-v2|cat[^\n]*economy-v2-model/,'Build must not bundle candidate v2');
 has(economy,/const incOf=id=>/,'Legacy production income calculation missing');
 has(oldEdge,new RegExp('@'+PIN+'\\/supabase\\/functions\\/save\\/rules\\.js'),'Production Edge guard import pin changed');
 has(oldEdge,/const guard = rules\(\)/,'Production Edge save validation missing');
 has(capability,/const DEPLOYED_SAVE_GUARD = "economy-v1"/,'Staged endpoint must advertise only v1');
 has(capability,/const REQUIRED_GUARD = "economy-v2-guard-v1"/,'Staged endpoint expected guard changed');
 has(capability,/guardMatches&&Deno\.env\.get\("ECONOMY_V2_ENABLED"\)==="true"/,'Endpoint hard-stop invariant changed');
 has(capability,/auth\.auth\.getUser\(token\)/,'Capability authentication missing');
 has(negotiator,/const EXPECTED_GUARD='economy-v2-guard-v1'/,'Negotiator guard revision mismatch');
 has(negotiator,/authenticated=false,serverValidated=false/,'Negotiator must require validated server transport');
 has(model,/const VERSION='economy-v2-candidate-1'/,'Candidate model version mismatch');
 const checks={
   guardPinned: get(oldEdge).includes('@'+PIN+'/supabase/functions/save/rules.js'),
   economyIsolated: !/economy-v2-capability|economy-v2-model|priceModel\(/.test(get(game)+get(economy)),
   candidateDisabled: get(capability).includes('const DEPLOYED_SAVE_GUARD = "'+GUARD_V1+'"'),
   protocolParity: get(negotiator).includes("'"+GUARD_V2+"'")&&get(model).includes("'"+MODEL+"'"),
   noBundledV2: !get('build.sh').includes('economy-v2-model')
 };
 return {ok:reasons.length===0,phase:'D2d',mode:options.mode||'staging-only',checks,reasons};
}
function readSources(root=ROOT) {
 const paths=[
  'src/economy.ts','src/game.ts','build.sh',
  'supabase/functions/save/index.ts',
  'supabase/functions/economy-capability/index.ts',
  'tools/economy-v2-model.js',
  'tools/economy-v2-capability.js'
 ];
 return Object.fromEntries(paths.map(p=>[p,fs.readFileSync(path.join(root,p),'utf8')]));
}
if(require.main===module){
 const outcome=auditFiles(readSources());
 process.stdout.write(JSON.stringify(outcome,null,2)+'\n');
 if(!outcome.ok)process.exitCode=1;
}
module.exports={PIN,MODEL,GUARD_V1,GUARD_V2,auditFiles,readSources};
