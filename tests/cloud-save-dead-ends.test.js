'use strict';
/* Runs the compiled Cloud module against a fake server, page and clock: no save problem may leave the player stuck. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const code=fs.readFileSync('build/cloud.js','utf8');
const tick=()=>new Promise(r=>setImmediate(r));
const settle=async()=>{for(let i=0;i<8;i++)await tick()};
const company=(o={})=>({v:1,started:true,name:'Mine',cash:100,earned:0,saved:1000,...o});

async function boot(row=null){
 const els=new Map(),timers=[],toasts=[],heard={};let id=0,auth;
 const element=()=>{const kids={};return{style:{},dataset:{},hidden:false,textContent:'',innerHTML:'',
  querySelector(q){return kids[q]=kids[q]||element()},append(){},click(){},remove(){els.delete(this.id)}}};
 const start=element(),play=element(),sf=element();
 const document={createElement:element,getElementById:k=>({start,play,sf})[k]||els.get(k)||null,
  head:{append:s=>setImmediate(()=>s.onload())},body:{append:e=>{if(e.id)els.set(e.id,e)}}};
 const server={mode:'ok',row,calls:0};
 const query={select:()=>query,eq:()=>query,maybeSingle:async()=>({data:server.row})};
 const invoke=async(_,{body})=>{
  server.calls++;
  if(server.mode==='down')return{error:Error('network')};
  if(server.mode==='refuse')return{data:{refused:'money appeared from nowhere'}};
  if(server.row&&!body.force&&server.row.saved!==body.base)return{data:{clash:true,...server.row}};
  server.row={saved:body.saved,data:body.data};
  if(server.mode==='lose reply'){server.mode='ok';return{error:Error('timeout')}}
  return{data:{ok:true}};
 };
 const c={console,JSON,Math,Date,URL,Blob,Promise,document,location:{hostname:'localhost'},localStorage:{getItem:()=>null},
  KEY:'k',S:company(),playing:false,ui:null,close(){},redraw(){},esc:x=>x,fmt:x=>'$'+x,toast:m=>toasts.push(m),confirm:()=>true,
  showStart(){start.hidden=false},cloudAccountChanged(){},SHOP:{signedChange(){}},
  acceptCloudState(d){c.S=JSON.parse(JSON.stringify(d));return true},
  addEventListener:(k,f)=>heard[k]=f,
  setTimeout:(f,ms)=>{timers.push({id:++id,f,ms});return id},clearTimeout:x=>{const i=timers.findIndex(t=>t.id===x);if(i>=0)timers.splice(i,1)},
  supabase:{createClient:()=>({from:()=>query,functions:{invoke},auth:{onAuthStateChange:f=>auth=f}})}};
 c.window=c;vm.createContext(c);vm.runInContext(code+'\nthis.CLOUD=CLOUD;',c);await settle();
 const run=async ms=>{const due=timers.filter(t=>t.ms===ms);for(const t of due){timers.splice(timers.indexOf(t),1);t.f()}await settle();return due.length};
 auth('SIGNED_IN',{user:{id:'u1'}});await run(0);
 assert.equal(c.CLOUD.canPlay(),true);
 c.playing=true;start.hidden=true;
 const save=async()=>{const p=c.CLOUD.saveNow();await settle();return p};
 return{c,server,els,run,save,toasts,heard,timers,
  press:async(box,q)=>{els.get(box).querySelector(q).onclick();await settle()},stored:()=>JSON.parse(server.row.data)};
}
const other=()=>{const d=company({name:'Other',cash:999,saved:Date.now()+50});return{saved:d.saved,data:JSON.stringify(d)}};

test('two devices: only the version choice is shown, and the Cloud version can be taken',async()=>{
 const g=await boot();await g.save();g.server.row=other();
 assert.equal(await g.save(),false);
 assert.ok(g.els.has('cloudask'));assert.ok(!g.els.has('cloud-unsaved'),'nothing covers the choice');
 assert.equal(g.c.playing,false);
 await g.press('cloudask','[data-conflict="cloud"]');
 assert.equal(g.c.S.name,'Other');assert.ok(!g.els.has('cloudask'));assert.equal(g.c.CLOUD.canPlay(),true);
 assert.equal(await g.save(),true);
});
test('two devices: keeping this device replaces the Cloud copy and play goes on',async()=>{
 const g=await boot();await g.save();g.server.row=other();await g.save();
 await g.press('cloudask','[data-conflict="mine"]');
 assert.equal(g.stored().name,'Mine');assert.equal(g.c.playing,true);assert.equal(await g.save(),true);
});
test('two devices: a refused version keeps both the company and the choice',async()=>{
 const g=await boot();await g.save();g.server.row=other();await g.save();
 g.server.mode='refuse';await g.press('cloudask','[data-conflict="mine"]');
 assert.equal(g.c.S.name,'Mine');assert.ok(g.els.has('cloudask'));
 await g.press('cloudask','[data-conflict="cloud"]');assert.equal(g.c.CLOUD.canPlay(),true);
});
test('a stored save whose reply was lost is not taken for another device',async()=>{
 const g=await boot();await g.save();
 g.server.mode='lose reply';assert.equal(await g.save(),false);
 g.c.S.cash=500;assert.equal(await g.run(2000),1);
 assert.equal(g.stored().cash,500);assert.ok(!g.els.has('cloudask'));assert.equal(g.c.playing,true);
});
test('a short connection loss never stops play',async()=>{
 const g=await boot();await g.save();
 g.server.mode='down';await g.save();
 assert.equal(g.c.playing,true);assert.ok(!g.els.has('cloud-unsaved'));
 g.server.mode='ok';g.c.S.cash=700;await g.run(2000);
 assert.equal(g.stored().cash,700);assert.equal(g.c.playing,true);
});
test('a long loss pauses play, then resumes by itself when the connection returns',async()=>{
 for(const how of ['timer','online']){
  const g=await boot();await g.save();g.server.mode='down';await g.save();
  for(const ms of [2000,5000,10000])assert.equal(await g.run(ms),1);
  assert.ok(g.els.has('cloud-unsaved'));assert.equal(g.c.playing,false);
  assert.equal(await g.run(15000),1);assert.ok(g.els.has('cloud-unsaved'),'still down');
  g.server.mode='ok';
  if(how==='timer')await g.run(15000);else{g.heard.online();await settle()}
  assert.ok(!g.els.has('cloud-unsaved'));assert.equal(g.c.playing,true);
 }
});
test('a save the server refuses is not repeated automatically',async()=>{
 const g=await boot();await g.save();g.server.mode='refuse';await g.save();
 assert.ok(g.els.has('cloud-unsaved'));assert.equal(g.timers.filter(t=>t.ms===15000).length,0);
});
test('a conflict found by Retry replaces the warning with the choice',async()=>{
 const g=await boot();await g.save();g.server.mode='refuse';await g.save();
 g.server.mode='ok';g.server.row=other();await g.press('cloud-unsaved','[data-cloud-unsaved="retry"]');
 assert.ok(g.els.has('cloudask'));assert.ok(!g.els.has('cloud-unsaved'));
 await g.press('cloudask','[data-conflict="mine"]');assert.equal(g.c.playing,true);
});
test('Daily gifts open before the server clock is known',()=>{
 const source=fs.readFileSync('build/extras.js','utf8');
 const pick=name=>source.split('\n').findIndex(l=>l.startsWith(name));
 const from=pick('const GIFT_DAYS'),gifts=source.slice(source.indexOf('const GIFT_DAYS'),source.indexOf('function freeAdvert'));
 const page=source.slice(source.indexOf('function dailyPage'),source.indexOf('/* weekly missions reset'));
 assert.ok(from>=0&&page.length>100);
 const c={CLOCK:{ready:false},S:{daily:{day:'',streak:0}},giftReady:()=>false,nextStreak:()=>1,today:()=>({list:[],done:[],prize:0}),
  progress:()=>0,fmt:x=>'$'+x,earning:()=>0,adOn:()=>false,vehCount:()=>0,slots:{veh:()=>5},sharesHeld:()=>0,SHARE_CAP:100,span:()=>'',DAILY:{},giftText:()=>'Cash'};
 vm.createContext(c);
 const out=vm.runInContext(gifts+page+'\ndailyPage(()=>"")',c);
 assert.match(out.h,/Day 1</);assert.doesNotMatch(out.h,/✓/);assert.equal(out.s,'No streak yet');
});
