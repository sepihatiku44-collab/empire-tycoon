'use strict';
/* D2e: deterministically compare the generated browser guard with the generated
 * Edge rules bundle. This is a BUILD ARTIFACT parity test, not a statement about
 * which rules are running on remote Supabase. Never accesses real player data. */
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..');
const copy=x=>JSON.parse(JSON.stringify(x));
function loadGuards(root=ROOT){
 const files=['economy','trade','risk','guard'];
 const browser=files.map(f=>fs.readFileSync(path.join(root,'build',f+'.js'),'utf8')).join('\n');
 const server=fs.readFileSync(path.join(root,'supabase/functions/save/rules.js'),'utf8')
   .replace(/^export function rules\(\)/,'function rules()');
 if(!server.startsWith('function rules()'))throw Error('Unexpected generated Edge module format');
 const context={Math,Date,JSON,console};
 const a=vm.createContext({...context}),b=vm.createContext({...context});
 vm.runInContext(browser+'\nthis._source={guard:GUARD,fresh,PLOTS,fits};',a,{timeout:4000});
 vm.runInContext(server+'\nthis._source={guard:rules()};',b,{timeout:4000});
 return {browser:a._source,edge:b._source};
}
function testCases(env){
 const {fresh,PLOTS,fits}=env;
 const base=copy(fresh());base.started=true;base.t=3000;base.cash=1000000;
 const lots=PLOTS[1].filter(p=>fits('shop1',p)).slice(0,10);
 for(const lot of lots)base.b[lot.id]={k:'shop1',l:2,v:12000};
 const cases=[];
 const added=(name,mutator,advance=60)=>{const n=copy(base);n.t+=advance;mutator(n);cases.push({name,prev:copy(base),next:n,advance})};
 cases.push({name:'first save',prev:null,next:copy(base),advance:0});
 added('honest income',n=>{n.cash+=2000});
 added('losses allowed',n=>{n.cash-=400000;delete n.b[lots[0].id]});
 added('implausible income',n=>{n.cash+=100000000});
 added('corrupt building level',n=>{n.b[lots[0].id].l=50});
 added('corrupt currency',n=>{n.cash=-1});
 added('mixed ten-unit fleet change',n=>{n.veh.van=9;n.veh.box=1;n.trains=10;n.ships.feeder=6;n.ships.freight=4});
 added('over-cap mixed fleet tampering',n=>{n.veh.van=11;n.trains=11;n.ships.feeder=7;n.ships.freight=4});
 added('too fast time',n=>{n.t+=100000},60);
 return cases;
}
function comparable(r){
 return {why:r.why,trusted:r.trusted??null,
   net:r.net??null,score:r.score??null,worth:r.worth??null,
   meta:r.meta?{slack:r.meta.slack,t0:r.meta.t0,T0:r.meta.T0,at:r.meta.at,worth:r.meta.worth}:null};
}
function runParity(root=ROOT){
 const {browser,edge}=loadGuards(root);
 const cases=testCases(browser);
 const baseline=1800000000000;
 const problems=[],summaries=[];
 for(const item of cases){
  const seed=browser.guard.check(null,copy(cases[0].next),null,baseline);
  const originalMeta=item.prev?copy(seed.meta):null;
  const now=baseline+(item.advance?Math.max(60000,item.advance*1000):0);
  const first=comparable(browser.guard.check(copy(item.prev),copy(item.next),copy(originalMeta),now));
  const second=comparable(edge.guard.check(copy(item.prev),copy(item.next),copy(originalMeta),now));
  const equivalent=JSON.stringify(first)===JSON.stringify(second);
  if(!equivalent)problems.push({name:item.name,client:first,edge:second});
  summaries.push({name:item.name,why:first.why,parity:equivalent});
 }
 // The system must reject tampered currency & building versions.
 const rejected=summaries.filter(x=>['implausible income','corrupt building level','corrupt currency','too fast time'].includes(x.name));
 if(rejected.some(x=>!x.why))problems.push({name:'anti-cheat rejection was bypassed'});
 const accepted=summaries.filter(x=>['first save','honest income','losses allowed'].includes(x.name));
 if(accepted.some(x=>x.why))problems.push({name:'normal save was rejected'});
 return {ok:problems.length===0,scenarios:summaries,issues:problems,source:'local generated bundle only',remoteSupabaseVerified:false};
}
if(require.main===module){
 try{
  const result=runParity();
  process.stdout.write(JSON.stringify(result,null,2)+'\n');
  if(!result.ok)process.exitCode=1;
 }catch(err){console.error(err);process.exitCode=1}
}
module.exports={loadGuards,testCases,runParity};
