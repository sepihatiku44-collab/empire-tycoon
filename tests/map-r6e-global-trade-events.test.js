const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const map=fs.readFileSync('src/globe.ts','utf8');
const economy=fs.readFileSync('src/economy.ts','utf8');
const style=fs.readFileSync('src/page.html','utf8');
function fixture({ready=true,discovered=true,orders=null,ev=null}={}){
 const compiled=fs.readFileSync('build/globe.js','utf8');
 const start=compiled.search(/const regionalTradeSummary\s*=/);
 const end=compiled.indexOf('(V).map =',start)>=0?compiled.indexOf('(V).map =',start):compiled.indexOf('V.map =',start);
 assert.ok(start>=0&&end>start,'compiled R6E region trade functions are required');
 const S={maps:[1,2],orders:orders||[
  {from:1,m:2,g:'food',q:10,pay:3000,left:10,total:20},
  {from:2,m:1,g:'grain',q:4,pay:250,left:15,total:20},
  {from:16,m:2,g:'wood',q:3,pay:110,left:8,total:16,held:1},
  {from:1,m:3,g:'food',q:10,pay:3000,left:1,total:20}
 ],ev,cal:{d:3,w:2},t:10};
 const MAPS={1:{n:'Starter City'},2:{n:'Industrial Island'},3:{n:'Metro'},16:{n:'Secret Island'}};
 const WANTS={2:{food:1.3,fuel:1.4,iron:.8,steel:.75,wood:1.0}};
 const GOODS={food:{n:'Packaged food'},fuel:{n:'Fuel'},iron:{n:'Iron ore'},steel:{n:'Steel'},wood:{n:'Timber'},grain:{n:'Grain'}};
 const CAL_DAILY={cargo:{n:'Express cargo',d:'Complete deliveries'}};
 const CAL_WEEKLY={export:{n:'Export week',d:'Earn shipment revenue'}};
 const EVENTS={storm:{n:'Storm at port',d:'Slow ships'}};
 const ctx=vm.createContext({S,MAPS,WANTS,GOODS,CLOCK:{ready},CAL_DAILY,CAL_WEEKLY,EVENTS,
  CAL:{daily:()=> 'cargo',weekly:()=> 'export'},
  known:id=>id===1||id===2||(discovered&&id===3),
  shipSlots:()=>5,esc:v=>String(v),fmt:v=>'$'+v,Math,Number,Object});
 vm.runInContext(compiled.slice(start,end)+';this.summary=regionalTradeSummary;this.card=regionTradeEventsCard;',ctx,{timeout:3000});
 return {ctx,summary:ctx.summary(2),card:ctx.card(2)};
}
test('R6E counts only active shipments touching selected region, not all shipments',()=>{
 const {summary}=fixture();
 assert.equal(summary.orders.length,3);
 assert.equal(summary.inbound,2);
 assert.equal(summary.outbound,1);
 assert.equal(summary.used,4);
 assert.equal(summary.capacity,5);
 assert.equal(summary.demand[0],'fuel');
 assert.equal(summary.supply[0],'steel');
});
test('R6E route cards preserve destination fog and distinguish stopped ships',()=>{
 const {card}=fixture();
 assert.match(card,/Global trade &amp; events/);
 assert.match(card,/Industrial Island/);
 assert.match(card,/Unknown island → Industrial Island/);
 assert.doesNotMatch(card,/Secret Island/);
 assert.match(card,/Paused · pirate incident/);
 assert.match(card,/Shipment paused until pirate incident resolved/);
 assert.match(card,/aria-valuenow="50"/);
 assert.match(card,/payout on arrival/);
});
test('R6E shows existing calendar and actual live event only when active',()=>{
 const active=fixture({ev:{k:'storm',end:30}});
 assert.match(active.card,/Daily · Express cargo/);
 assert.match(active.card,/Weekly · Export week/);
 assert.match(active.card,/Active economy event · Storm at port/);
 const expired=fixture({ev:{k:'storm',end:9}});
 assert.doesNotMatch(expired.card,/Active economy event/);
});
test('R6E waits for server clock rather than displaying unverified calendar',()=>{
 const {card}=fixture({ready:false});
 assert.match(card,/after server clock verification/);
 assert.doesNotMatch(card,/Daily · Express cargo/);
 assert.doesNotMatch(card,/Weekly · Export week/);
});
test('R6E guards all unknown/unregistered regions and does not mutate state',()=>{
 const {ctx}=fixture(),before=JSON.stringify(ctx.S);
 ctx.summary(2);ctx.card(2);
 assert.equal(JSON.stringify(ctx.S),before);
 assert.equal(ctx.card(18),'');
 const section=map.slice(map.indexOf('/* MAP-R6E:'),map.indexOf('(V as any).map ='));
 assert.doesNotMatch(section,/S\.cash\s*=|S\.orders\.push|S\.stock\[[^\]]+\]\s*=|CLOUD\.push|WALLET|\bsave\(/);
 const registry=economy.slice(economy.indexOf('const MAPS='),economy.indexOf('const DIST='));
 assert.doesNotMatch(registry,/\b18:\s*\{/);
});
test('R6E uses existing trade and event screens, mobile-friendly controls',()=>{
 assert.match(map,/regionTradeEventsCard\(m\)/);
 assert.match(map,/data-a="open\|trade\|\$\{m\}"/);
 assert.match(map,/data-a="go\|cal"/);
 assert.match(map,/Base demand only, not a sale quote/);
 assert.match(style,/\.trade-events-actions button\{[^}]*min-height:44px/);
 assert.match(style,/@media\(max-width:350px\)\{\.region-trade-events/);
});
