/* ---------- INDUSTRY AND TRADE: raw materials, factories, city markets and shipments ---------- */
const GOODS:Record<string,{n:string;p:number;c:string;export?:boolean}>={
 grain:{n:'Grain',p:60,c:'#e3b93c'},wood:{n:'Timber',p:70,c:'#9a6a3c'},sand:{n:'Sand',p:50,c:'#d9c592'},iron:{n:'Iron ore',p:90,c:'#8d6a62'},oil:{n:'Crude oil',p:110,c:'#2f3b40'},
 food:{n:'Packaged food',p:320,c:'#6cc04a'},furn:{n:'Furniture',p:400,c:'#c0703a'},glass:{n:'Glass',p:280,c:'#7cc7e0'},steel:{n:'Steel',p:450,c:'#8b979a'},plastic:{n:'Plastic',p:520,c:'#d9447a'},
 mach:{n:'Machines',p:5000,c:'#e2542c'},elec:{n:'Electronics',p:6000,c:'#2f86d6'},car:{n:'Cars',p:10000,c:'#8a56c9',export:true},drone:{n:'Drones',p:5000,c:'#1c6e8c',export:true},fuel:{n:'Fuel and gas',p:1200,c:'#f2782a'},
 copper:{n:'Copper ore',p:130,c:'#b8693d'},lithium:{n:'Lithium',p:180,c:'#a9c7c4'},batt:{n:'Batteries',p:1500,c:'#4c9f70'},ev:{n:'Electric cars',p:16000,c:'#3c7fc0',export:true},
 coal:{n:'Coal',p:100,c:'#33383b'},bauxite:{n:'Bauxite',p:150,c:'#b5573a'},gold:{n:'Gold ore',p:900,c:'#d9a93a'},rare:{n:'Rare earths',p:800,c:'#7f8f6a'},diamond:{n:'Rough diamonds',p:3000,c:'#bfe0ea'},
 alum:{n:'Aluminium',p:950,c:'#b7c0c4'},chip:{n:'Microchips',p:9000,c:'#3f8f6a',export:true},jewel:{n:'Jewellery',p:16000,c:'#e0b84a',export:true}};
/* how much each city wants each good: under 1 is a cheap place to buy, over 1 a good place to sell */
const WANTS:Record<number,Record<string,number>>={
 1:{food:1.2,furn:1.1},2:{drone:1.1,fuel:1.35,iron:.8,steel:.75,furn:1.35,food:1.3},3:{drone:1.35,food:1.4,furn:1.45,elec:1.35,car:1.25},4:{drone:1.2,fuel:1.25,oil:1.3,grain:1.25,mach:1.35,car:1.35},
 5:{drone:1.5,grain:.9,glass:1.35,elec:1.6,car:1.55},6:{drone:1.15,wood:.65,grain:.7,glass:1.25,steel:1.35,mach:1.3},7:{drone:1.1,fuel:1.3,iron:.65,sand:.7,wood:1.35,food:1.5,plastic:1.25},8:{fuel:.8,oil:.65,plastic:.75,sand:.75,food:1.5,glass:1.45,steel:1.3},
 9:{copper:.65,food:1.5,mach:1.4,fuel:1.35},10:{lithium:.65,food:1.6,glass:1.3,mach:1.4},11:{oil:.6,food:1.7,steel:1.45,mach:1.5},
 12:{coal:.6,food:1.5,mach:1.4},13:{bauxite:.65,food:1.5,fuel:1.4},14:{gold:.75,food:1.6,mach:1.5},15:{rare:.7,food:1.6,mach:1.5},16:{diamond:.75,food:1.8,fuel:1.6,furn:1.5}};
for(const[m,w]of Object.entries({2:{copper:1.25,batt:1.1,coal:1.35,bauxite:1.2,alum:1.2},3:{ev:1.45,batt:1.2,jewel:1.4,gold:1.2},4:{copper:1.3,lithium:1.3,ev:1.3,alum:1.35,coal:1.3},5:{ev:1.6,batt:1.45,lithium:1.35,chip:1.6,jewel:1.6,gold:1.35,diamond:1.4,rare:1.3}}))Object.assign(WANTS[+m],w);
const SHIP_SLOTS=3;
const bigM=()=>Math.max(...S.maps.map(m=>MAPS[m].m));
/* storage for each good grows with warehouses, container yards and the islands you have reached */
const stockCap=()=>Math.round(40*bigM()*(1+lv('ware')*.5+lv('yard'))*(1+.2*rdLv('store')));
const have=g=>S.stock[g]||0;
const pressKey=(m,g)=>m+':'+g;
const priceAt=(m,g,press=S.press[pressKey(m,g)]||0)=>GOODS[g].p*(WANTS[m][g]||1)*(1+.15*Math.sin(S.t/47+m*1.7+Object.keys(GOODS).indexOf(g)*.9))*(1-press)*((g==='oil'||g==='fuel')&&calOn('oil')?1.5:1)*(calOn('shortage')?1.25:1);
const sellAt=(m,g)=>priceAt(m,g)*.95, buyAt=(m,g)=>priceAt(m,g)*(calOn('shortage')?1.25:1.1);
/* a big deal moves the price against you; the market recovers over a couple of minutes */
const shove=(m,g,q)=>{const k=pressKey(m,g);S.press[k]=Math.max(-.5,Math.min(.5,(S.press[k]||0)+q/(stockCap()*4)))};
const tripTime=m=>(20+Math.abs(m-S.map)*5)*(1-.1*rdLv('ship'));
const shipSlots=()=>SHIP_SLOTS+rdLv('slot');
const sendable=(g,frac=1)=>Math.floor(Math.min(have(g),stockCap()/2)*frac);
function sendGoods(m,g,frac=1,luck=Math.random()){const q=sendable(g,frac);if(q<1||!(S.maps.includes(m)||GOODS[g].export)||S.orders.length>=shipSlots())return 0;
 const press=(S.press[pressKey(m,g)]||0)+q/(stockCap()*8),pay=q*priceAt(m,g,Math.min(.5,press))*.95;
 S.stock[g]=have(g)-q;shove(m,g,q);S.orders.push({g,m,q,pay,left:tripTime(m),total:tripTime(m),from:S.map,...(raidRisk(luck,m)?{at:.35+luck*.9}:{})});return q}
const lotSize=()=>Math.max(1,Math.floor(stockCap()/4));
const buyable=(g,frac=1)=>Math.max(0,Math.floor(Math.min(lotSize()*frac,stockCap()-have(g))));
function buyGoods(m,g,frac=1){const q=Math.floor(Math.min(lotSize()*frac,stockCap()-have(g),S.cash/buyAt(m,g)));if(q<1||!S.maps.includes(m)||!pay(q*buyAt(m,g)))return 0;
 S.stock[g]=have(g)+q;shove(m,g,-q);return q}
const tradeMoney=v=>{S.cash+=v;S.earned+=v;S.logi+=v};

/* every sale of goods, counted for the calendar's weekly events */
const soldGoods=(g,q,v)=>{tradeMoney(v);S.stats.exp=(S.stats.exp||0)+v;if(g==='car')S.stats.cars=(S.stats.cars||0)+q};
const isFactory=k=>KINDS[k].cat==='Industry';
const factoryRate=(k,map,l)=>KINDS[k].rate*.1*MAPS[map].m*INC[l-1]*(1+.1*rdLv('prod'));
const num=n=>n>=1e4?fmt(n).slice(1):n>=10?String(Math.round(n)):String(Math.round(n*10)/10);
const needText=k=>Object.entries(KINDS[k].in||{}).map(([g,q])=>`${q} ${GOODS[g].n.toLowerCase()}`).join(' + ');
const makesText=(k,map,l)=>`${num(factoryRate(k,map,l))} ${GOODS[KINDS[k].out].n.toLowerCase()}/s`;
/* wages and power for each unit made: 30% of the value the factory adds */
const unitCost=k=>{const K=KINDS[k];return .3*(1-.06*rdLv('lean'))*(GOODS[K.out].p-Object.entries(K.in||{}).reduce((a,[g,q])=>a+q*GOODS[g].p,0))};
const costText=(k,map,l)=>`${fmt(factoryRate(k,map,l)*unitCost(k))}/s`;
let factoryState:Record<string,string>={};
/* the two standing orders, for every good whether or not a factory of that kind is running. The dealer pays 75% and leaves half the
   storage of anything your own factories use; auto-buy pays 125% and keeps half a minute of supply on the shelf */
const autoFlow:Record<string,{sell:number;buy:number;s:number;b:number}>={}, flowOf=g=>autoFlow[g]||(autoFlow[g]={sell:0,buy:0,s:0,b:0});
const bought=(g,q)=>{S.cash-=q*GOODS[g].p*1.25;S.stock[g]=have(g)+q;flowOf(g).b+=q*GOODS[g].p*1.25};
function useRates(){const u:Record<string,number>={};for(const id in S.b){const b=S.b[id],K=KINDS[b.k];if(isFactory(b.k)&&!b.fresh)for(const g in K.in||{})u[g]=(u[g]||0)+K.in[g]*factoryRate(b.k,PLOT[id].map,b.l)}return u}
const autoKeep=(g,u)=>u[g]?stockCap()/2:0, autoShelf=(g,u)=>Math.min(stockCap()*.1,(u[g]||0)*30);
function stepAuto(dt){const u=useRates();
 for(const g in S.autoSell)if(S.autoSell[g]&&GOODS[g]){const q=have(g)-autoKeep(g,u);if(q>0){const v=q*GOODS[g].p*.75;soldGoods(g,q,v);S.stock[g]=have(g)-q;flowOf(g).s+=v}}
 for(const g in S.autoBuy)if(S.autoBuy[g]&&u[g]){const q=Math.min(autoShelf(g,u)-have(g),S.cash*.2/(GOODS[g].p*1.25));if(q>0)bought(g,q)}
 const e=1-Math.exp(-dt/3);for(const g in autoFlow){const f=autoFlow[g];f.sell+=(f.s/dt-f.sell)*e;f.buy+=(f.b/dt-f.buy)*e;f.s=f.b=0}}
/* what each standing order is doing right now, in words */
function autoText(g){const u=useRates(),f=flowOf(g),t=[];
 if(S.autoSell[g])t.push(f.sell>.5?`Auto-sell: +${fmt(f.sell)}/s`:u[g]?`Auto-sell: waiting until storage is half full, your factories need this`:'Auto-sell: on, nothing in stock yet');
 if(S.autoBuy[g]&&u[g])t.push(f.buy>.5?`Auto-buy: −${fmt(f.buy)}/s`:have(g)<autoShelf(g,u)*.5?'Auto-buy: not enough cash':'Auto-buy: on, shelf is stocked');
 return t.join(' · ')}
/* run every factory for dt seconds; raw producers come first in KINDS, so supply reaches the others at once */
function stepIndustry(dt){const ids=Object.keys(S.b).filter(i=>isFactory(S.b[i].k)&&!S.b[i].fresh);
 if(ids.length){const cap=stockCap(),order=Object.keys(KINDS);ids.sort((a,b)=>order.indexOf(S.b[a].k)-order.indexOf(S.b[b].k));
  for(const id of ids){const b=S.b[id],K=KINDS[b.k],out=K.out;
   let q=factoryRate(b.k,PLOT[id].map,b.l)*(b.mgr?1.25:1)*boostOf(b)*(b.promo>S.t?2:1)*dt;
   q=Math.min(q,Math.max(0,cap-have(out)));let state=q>0?'Running':'Storage full';
   /* mines work only a surveyed deposit */
   if(K.dig){q*=1+.15*orbLv('drill');const left=b.dep?b.dep.left:0;if(left<=0){factoryState[id]=b.sv?'Surveying':b.dep?'Deposit is empty: survey again':'Needs a survey';continue}q=Math.min(q,left)}
   else if(K.out==='batt'||K.out==='ev')q*=1+.15*orbLv('cell');
   for(const g in K.in||{}){const need=q*K.in[g];
    if(S.autoBuy[g]&&have(g)<need){const extra=Math.min(need-have(g),S.cash/(GOODS[g].p*1.25));if(extra>0){bought(g,extra)}}
    if(have(g)<need-1e-9){q=Math.min(q,have(g)/K.in[g]);state='Waiting for '+GOODS[g].n.toLowerCase()}}
   const cost=unitCost(b.k);if(q*cost>S.cash+1e-9){q=Math.max(0,S.cash)/cost;state='Stopped: not enough cash'}
   S.cash=Math.max(0,S.cash-q*cost);
   for(const g in K.in||{})S.stock[g]=Math.max(0,have(g)-q*K.in[g]);
   S.stock[out]=have(out)+q;factoryState[id]=state;if(K.dig&&b.dep)b.dep.left=Math.max(0,b.dep.left-q);
  }}
 stepAuto(dt);
 const keep=Math.exp(-dt/900);for(const k in S.press)S.press[k]*=keep}
/* ---------- pirates: they stop ships that sail unwatched. A satellite scanner sees them coming ---------- */
const SCANS=[{n:'No scanner',cost:0,risk:.3},{n:'Satellite scanner',cost:1e5,risk:.14},{n:'Twin satellite scanners',cost:5e6,risk:.05},{n:'Full ocean watch',cost:5e8,risk:0}];
const RAID_TIME=60;
/* the first two shipments of a new company always get through */
/* a watching satellite held over an island halves the risk for every ship going to or from it */
const laneRisk=(a:number,b:number)=>seaRisk()*.5**Object.keys(S.sea.aim||{}).filter(k=>S.sea.aim[k]===a||S.sea.aim[k]===b).length;
const steerCost=()=>{const v=Math.max(2e4,Math.min(2e8,netWorth()*5e-4)),p=10**Math.floor(Math.log10(v));return Math.round(v/p)*p};
function steer(id:string,m:number){const k=id.slice(0,-1),i=+id.slice(-1);if(i>=(k==='scan'?S.sea.scan:k==='sea'?S.space.sats.sea||0:0))return false;const a=S.sea.aim||(S.sea.aim={});
 if(!m){delete a[id];return true}if(a[id]===m||!S.maps.includes(m)||!pay(steerCost()))return false;a[id]=m;return true}
/* the two islands one of the company's own ships plies between */
const homeTo=(i:number):[number,number]=>{const o=S.maps,n=o.length;return n<2?[o[0],o[0]===1?6:1]:[o[i%n],o[(i+1+Math.floor(i/n))%n===i%n?(i+1)%n:(i+1+Math.floor(i/n))%n]]};
const raidRisk=(luck:number,m:number)=>S.sea.safe<2?(S.sea.safe++,false):luck<laneRisk(S.map,m);
const seaRisk=(lvl=S.sea.scan)=>SCANS[lvl].risk*(1-.2*(S.space.sats.sea||0));
const raidOrder=()=>S.orders.find(o=>o.held);
const fightOdds=()=>.35+.15*S.sea.scan;
/* 'pay' the ransom, 'fight', or 'ignore' them: half the cargo goes */
function endRaid(how:string,luck=Math.random()){const r=S.sea.raid;if(!r)return null;const o=raidOrder();
 if(how==='pay'&&!pay(r.ransom))return null;
 S.sea.raid=null;let won=how==='pay',lost=how==='pay'?r.ransom:0;
 if(how==='fight'){won=luck<fightOdds();if(won)S.sea.beat++}
 if(!won){lost=how==='fight'?r.loss*2:r.loss;
  if(r.kind==='fleet'){lost=Math.min(S.cash,lost);S.cash-=lost}
  else if(o){if(how==='fight')S.orders=S.orders.filter(q=>q!==o);else{o.pay-=lost;o.q=Math.floor(o.q/2)}}}
 if(o)delete o.held;S.sea.lost+=lost;return{how,won,lost,kind:r.kind}}
/* the company's own cargo ships are watched too: now and then one is stopped on the open sea */
function stepSea(luck=Math.random()){const s=S.sea,fleet=units.filter(u=>u.mode==='ship');if(s.raid){return S.t>s.raid.end?endRaid('ignore'):null}
 if(!fleet.length||S.t<s.next)return null;const first=!s.next;s.next=S.t+240+luck*180;const i=Math.floor(luck*997)%fleet.length;if(first||luck>=laneRisk(...homeTo(i))*1.6)return null;
 const u=fleet[i],v=payOf(SHIPS[u.k],'ship');s.raid={kind:'fleet',key:u.key,end:S.t+RAID_TIME,ransom:Math.ceil(v),loss:Math.ceil(v*2.5)};return null}
function buyScan(){const n=SCANS[S.sea.scan+1];if(!n||!pay(n.cost))return false;S.sea.scan++;return true}
/* shipments on their way; returns the ones that have just been paid */
function stepOrders(dt){const done=[];if(dt>5){endRaid('ignore');for(const o of S.orders)delete o.at}
 for(const o of S.orders){if(o.held)continue;if(o.at&&!S.sea.raid&&1-o.left/o.total>=o.at){delete o.at;o.held=1;S.sea.raid={kind:'order',end:S.t+RAID_TIME,ransom:Math.ceil(o.pay*.25),loss:Math.ceil(o.pay*.5)};continue}o.left-=dt;if(o.left<=0){soldGoods(o.g,o.q,o.pay);S.stats.sold+=o.q;done.push(o)}}if(done.length)S.orders=S.orders.filter(o=>o.left>0);return done}
/* the market's three shelves, worked out from the goods themselves so a new one can never be left off */
const goodsGroups=():[string,string[]][]=>{const maker=(g:string)=>Object.values(KINDS).find((k:any)=>k.out===g) as any,all=Object.keys(GOODS),raw=all.filter(g=>!maker(g)||!maker(g).in);return[['Raw',raw],['Processed',all.filter(g=>!raw.includes(g)&&GOODS[g].p<2000)],['Finished',all.filter(g=>!raw.includes(g)&&GOODS[g].p>=2000)]]};
/* where each island lies: latitude, longitude in degrees */
const WHERE: Record<number, [number, number]> = { 1: [12, 0], 6: [33, -30], 7: [40, 22], 8: [6, 38], 2: [-12, -30], 3: [-24, 14], 4: [10, -62], 5: [-14, 66], 9: [38, 64], 10: [-34, 48], 11: [-46, -22], 12: [18, 104], 13: [-22, 122], 14: [10, 152], 15: [-20, -150], 16: [46, -112] };
/* how far land can reach from the middle of an island, and how far off a ship keeps, in radians */
const LAND = (m: number) => m === 5 || m === 3 ? 1.45 : m === 1 ? 1.35 : m === 11 ? .72 : 1.25, shoreOf = (m: number) => LAND(m) * .122 + .012;
