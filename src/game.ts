/* ---------- GAME: interface, input, saving and the main loop ---------- */
const $=(i:string):any=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),KEY='empire-tycoon-v1';
const HOOKS:((dt:number)=>void)[]=[];
let visiting:State=null;
let ui=null,placing=null,playing=false,confirmReset=false,confirmSell=null;
/* sound */
let ac;const beep=(f,d=.09,v=.05,type='triangle',at=0)=>{if(!S.set.sound||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)};
const sfx={tap:()=>beep(520,.05,.025),coin:()=>[784,1047].forEach((f,i)=>beep(f,.14,.05,'triangle',i*.07)),up:()=>[523,659,784,1047].forEach((f,i)=>beep(f,.16,.05,'triangle',i*.07)),no:()=>beep(170,.16,.05,'square'),big:()=>[392,523,659,784,1047,1319].forEach((f,i)=>beep(f,.35,.06,'triangle',i*.1))};
addEventListener('pointerdown',()=>{try{ac=ac||new(window.AudioContext||webkitAudioContext);ac.state==='suspended'&&ac.resume()}catch{}},{capture:true});
function toast(m,c=''){const d=document.createElement('div');d.className=c;d.textContent=m;$('toast').append(d);while($('toast').children.length>2)$('toast').firstChild.remove();setTimeout(()=>d.remove(),3200)}
/* floating earnings, from a fixed pool */
const pops=[];for(let i=0;i<14;i++){const b=document.createElement('b');b.className='num';$('pops').append(b);pops.push({b,t:9,p:new THREE.Vector3})}
let pi=0;function pop(v,txt){if(!v||!playing)return;const p=pops[pi++%pops.length];p.t=0;p.p.copy(v);p.b.textContent=txt}
function stepPops(dt){for(const p of pops){if(p.t>1.6){p.b.style.opacity=0;continue}p.t+=dt;_v.copy(p.p);_v.y+=p.t*4;_v.project(cam);p.b.style.opacity=_v.z<1?Math.min(1,(1.6-p.t)*2):0;p.b.style.transform=`translate(${(_v.x+1)/2*innerWidth}px,${(1-_v.y)/2*innerHeight}px) translate(-50%,-50%)`}}

/* saving */
let awayDue=true;/* offline income not yet worked out, because the server time is not in */
function save(say?:boolean){S.saved=Math.max(Date.now(),S.saved+1);if(CLOCK.ready&&!awayDue)S.seen=CLOCK.now();CLOUD.push(say);if(say)toast('Cloud save requested. Wait for server confirmation.')}
function readSave(alt){let d=alt&&alt.v===1?alt:null;if(!d||d.v!==1||!isFinite(d.cash))return null;
 const f=fresh();for(const k of['veh','ships','cargo','set','auto','space'])d[k]={...f[k],...d[k]};d.space.sats={...f.space.sats,...d.space.sats};d={...f,...d};/* drones and electric cars now need aluminium: plants built before that keep running by buying it */if(d.autoBuy.alum===undefined&&Object.values(d.b as Record<string,Biz>).some(b=>b.k==='dronef'||b.k==='evf'))d.autoBuy={...d.autoBuy,alum:true};for(const id in d.b)if(!PLOT[id]||!KINDS[d.b[id].k])delete d.b[id];if(!MAPS[d.map])d.map=1;if(!Array.isArray(d.offers))d.offers=[];for(const id in d.rv)if(!PLOT[id]||d.b[id]||!KINDS[d.rv[id].k]||!BRAND[d.rv[id].r])delete d.rv[id];return d}
let shipsCut:{n:number;back:number}|null=null;
HOOKS.push(()=>{if(!shipsCut||!playing)return;const c=shipsCut;shipsCut=null;save();toast(`New limit: 5 ships of each kind. ${c.n} sold back for ${fmt(c.back)}`,'good')});
/* time away pays a quarter of normal income, up to 4 hours, with no event or promotion running */
let report=null;
function awayPay(sec){if(!CLOCK.ready&&S.seen)S.seen+=sec*1000;if(S.ad)S.ad.end=0;S.show=null;if(S.ev){S.ev=null;S.nextEv=S.t+110}const promos=Object.values(S.b).map((b):[Biz,number]=>[b,b.promo]);for(const[b]of promos)b.promo=0;const t=Math.min(sec,7200),biz=bizIncome()*t*.5,logi=logiIncome()*t*.5;for(const[b,p]of promos)b.promo=p;
 S.cash+=biz+logi;S.earned+=biz+logi;
 /* factories keep working at the same quarter rate, and shipments arrive */
 const before=S.earned;for(let i=0;i<60;i++)stepIndustry(t*.5/60);stepOrders(sec);for(const id of finishBuilds())builtNews.push(id);const sold=S.earned-before;
 const r=report||{away:0,paid:0,biz:0,logi:0};report={away:r.away+sec,paid:r.paid+t,biz:r.biz+biz,logi:r.logi+logi+sold};return biz+logi+sold}
function away(){if(!CLOCK.ready)return 0;const s=awaySeconds();awayDue=false;const left=S.seen;S.seen=CLOCK.now();if(s<60)return 0;taxSpared=!(left>S.tax.issued+TAX_GRACE);const v=awayPay(s);taxSpared=false;return v}
/* on the web the server time arrives a moment after loading; pay for the time away then */
HOOKS.push(()=>{if(!awayDue||!CLOCK.ready||launchT>=0)return;const v=away();save();if(v>0&&report){hud();if(!ui)open('away')}});
const span=s=>{const m=Math.floor(s/60),h=Math.floor(m/60),d=Math.floor(h/24);return d?`${d}d ${h%24}h`:h?`${h}h ${m%60}m`:`${m}m`};

/* panels. Each returns {t:title, s:subtitle, h:body, f:footer} */
const btn=(a:string,label:string,cost?:number|null,cls='',sub='')=>`<button class="b ${cls}" data-a="${a}"${cost!=null?` data-c="${cost}"`:''}>${label}${cost!=null?` <span class="num">${fmt(cost)}</span>`:''}${sub?`<small>${sub}</small>`:''}</button>`;
const live=(k,a='')=>`<b class="num" data-l="${k}|${a}"></b>`;
const LIVE={net:id=>{const o=S.offers.find(o=>o&&o.id===id);if(!o)return'';const v=netOffer(o);return(v<0?'−':'+')+fmt(Math.abs(v))},fit:id=>{const o=S.offers.find(o=>o&&o.id===id);if(!o)return'';const e=etaFor(o.q,o.c,true);return e<=o.time?`Your whole fleet needs ${clock(e)}`:`Too tight: your fleet needs ${e===Infinity?'too long':clock(e)}`},track:()=>{const c=S.con;if(!c)return'';const e=etaFor(c.q-c.got,c.c),l=c.end-S.t;return e===Infinity?'Nothing is carrying it':e<=l?`On track: done in ${clock(e)}`:`Too slow by ${clock(e-l)}`},stk:g=>num(Math.floor(have(g))),auto:g=>autoText(g),gemcost:id=>String(skipCost(id)),gems:()=>String(WALLET.gems),job:id=>{const l=workLeft(id);return l<0?'waiting for server':S.b[id]&&S.b[id].done?dur(l/1000):'done'},fst:id=>S.b[id]?factoryState[id]||'Starting up':'',fill:()=>{const m=S.space.m;return!m?'':m.ready>S.t?`Loading, ${clock(m.ready-S.t)} left`:'Ready for launch'},rst:id=>{const r=S.rv[id];return!r?'':r.war?`At war ${clock(r.war-S.t)}`:r.weak>S.t?`Weak ${clock(r.weak-S.t)}`:'Stable'},tot:()=>fmt(bizIncome()+logiIncome())+'/s',cash:()=>fmt(S.cash),nw:()=>fmt(netWorth()),biz:()=>fmt(bizIncome())+'/s',logi:()=>fmt(logiIncome())+'/s',inc:id=>!S.b[id]?'':isFactory(S.b[id].k)?makesText(S.b[id].k,PLOT[id].map,S.b[id].l):fmt(incOf(id))+'/s',con:()=>S.con?`${(Math.floor(Math.min(S.con.q,S.con.got)*4)/4).toLocaleString('en-US')} of ${S.con.q.toLocaleString('en-US')}`:'',cont:()=>S.con?clock(S.con.end-S.t):'',evt:()=>S.ev?clock(S.ev.end-S.t):'over',till:id=>{const o=S.offers.find(o=>o&&o.id===id);return o?clock(o.till-S.t):''},
 bulk:()=>{const p=bulkPlan();return !freeBuilders()?'Upgrade all: builders busy':p.steps.length?`Upgrade all: ${p.steps.length} for ${fmt(p.cost)}`:'Upgrade all: none affordable yet'},hire:()=>{const p=hirePlan();return p.ids.length?`Hire ${p.ids.length} manager${p.ids.length>1?'s':''} for ${fmt(p.cost)}`:managed().length===Object.keys(S.b).length?'Every building has a manager':'No manager affordable yet'},
 score:()=>score().toLocaleString('en-US'),rank:()=>'#'+rank(),
 promo:id=>{const b=S.b[id];if(!b)return'';return b.promo>S.t?`Running, ${Math.ceil(b.promo-S.t)}s left`:(b.cool||0)>S.t?`Ready in ${Math.ceil(b.cool-S.t)}s`:'Ready'}};
const dur=(s:number)=>{s=Math.max(0,Math.ceil(s));return s>=3600?`${Math.floor(s/3600)}h ${Math.floor(s%3600/60)}m`:s>=60?`${Math.floor(s/60)}m ${s%60}s`:`${s}s`};
const clock=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const pName=p=>p.zone==='H'?'Headquarters':`${p.map===1?DIST[p.d].n:MAPS[p.map].n}, lot ${p.no}`;
const lockWhy=k=>(KINDS[k].hq||0)>S.hq?`Needs ${HQS[KINDS[k].hq].n}`:'';
const hqWhy=n=>S.hq<n?`Needs ${HQS[n].n}`:'';
/* the fleet: one card for each way of carrying goods, opened one at a time */
const FLEET:Record<Mode,{n:string;home:string;slot:string;thumb:string}>={truck:{n:'Trucks',home:'garage',slot:'spaces',thumb:'van'},train:{n:'Trains',home:'term',slot:'slots',thumb:'train'},ship:{n:'Ships',home:'port',slot:'berths',thumb:''}};
let fleetOpen='truck',cargoPick=false;const seenOffers=new Set<string>();
const newOffers=()=>!S.con&&fleetRate()>0&&S.offers.some(o=>o&&!o.taken&&!seenOffers.has(o.id));
const usedSlots=(m:Mode)=>m==='truck'?vehCount():m==='train'?S.trains:shipCount(), allSlots=(m:Mode)=>m==='truck'?Math.min(slots.veh(),FLEET_MAX):m==='train'?Math.min(slots.train(),FLEET_MAX):Math.min(slots.ship(),FLEET_MAX);
const perSec=(d:Haul,m:Mode)=>d.load?payOf(d,m)/d.t*speedOf(m):0;
const haulsOf=(m:Mode):[string,Haul,number,string][]=>m==='truck'?Object.keys(VEH).map(k=>[k,VEH[k],S.veh[k],'veh|'+k]):m==='train'?[['train',TRAIN,S.trains,'train']]:Object.keys(SHIPS).map(k=>[k,SHIPS[k],S.ships[k],'ship|'+k]);
const haulOf=(m:Mode,k:string)=>haulsOf(m).find(h=>h[0]===k);
/* how many "Fill slots" would buy: as far as free slots and cash go */
const fillCount=(m:Mode,k:string)=>{const h=haulOf(m,k);if(!h)return 0;let n=Math.min(allSlots(m)-usedSlots(m),Math.floor(S.cash/h[1].cost));if(!h[1].load)n=Math.min(n,10-h[2]);return Math.max(0,n)};
function trainEvolutionCard(){
 const lvl=trainEvolutionLevel(),current=trainEvolution();
 return `<section class="train-evolution" aria-label="Train evolution">
   <div class="train-evo-head"><strong>🚄 Train Evolution</strong><span>Level ${lvl} / 10</span></div>
   <p class="note">Current design: <b>${current.name}</b> · ${current.kmh} km/h concept speed</p>
   <div class="train-evo-steps">${TRAIN_EVOLUTION.map((d,i)=>`<div class="train-evo-step ${i+1===lvl?'current':i<lvl?'done':'locked'}">
      <span class="num">${i+1}</span><span><b>${d.name}</b><small>${d.kmh} km/h · ${d.track}</small></span>
      <span aria-label="${i+1<=lvl?'Unlocked':'Locked'}">${i+1<lvl?'✓':i+1===lvl?'ACTIVE':'🔒'}</span>
   </div>`).join('')}</div>
   <p class="note">Earn higher visual tiers by building and upgrading Train Terminals (total terminal levels). Visual railway motion becomes faster, capped for city curves. Cargo rate, company income and Cloud Save remain unchanged. Advanced track types are visual concepts only.</p>
   <button class="b alt" data-a="open|biz">Manage Train Terminals</button>
 </section>`;
}
function modeCard(m:Mode){const F=FLEET[m],on=fleetOpen===m,used=usedSlots(m),max=allSlots(m),locked=m==='ship'&&S.hq<2,rate=haulsOf(m).reduce((a,h)=>a+perSec(h[1],m)*h[2],0);
 const head=`<button class="modehead" data-a="fleet|${m}" aria-expanded="${on}"><span><b>${F.n}</b><small>${locked?'Needs Corporate HQ':max?`${used} of ${max} ${F.slot} · ${CARGO[S.cargo[m]].n}`:'No '+KINDS[F.home].n.toLowerCase()+' yet'}</small></span><b class="num">${fmt(rate)}/s</b><i aria-hidden="true">${on?'▲':'▼'}</i></button>`;
 if(!on)return`<div class="mode">${head}</div>`;
 if(locked)return`<div class="mode">${head}<p class="note">Cargo ships need a Corporate HQ, the Port district and a port facility.</p>${btn('open|hq','Go to HQ')}</div>`;
 const cargo=`<div class="cargoline"><span>Carrying <b>${CARGO[S.cargo[m]].n}</b> · <span class="num">${fmt(CARGO[S.cargo[m]].v*trade())}</span> a container</span><button class="b alt" data-a="cargopick">${cargoPick?'Close':'Change'}</button></div>`+(cargoPick?`<div class="chips">${Object.keys(CARGO).map(k=>`<button class="${cargoOpen(k)?'':'lk'}" data-a="${cargoOpen(k)?`cargo|${m}|${k}`:`say|Needs ${CARGO[k].need} warehouse level${CARGO[k].need>1?'s':''} in total`}" aria-pressed="${S.cargo[m]===k}">${CARGO[k].n}<small class="num">${cargoOpen(k)?fmt(CARGO[k].v*trade())+' a container':CARGO[k].need+' warehouse level'+(CARGO[k].need>1?'s':'')}</small></button>`).join('')}</div>`:'');
 const rows=haulsOf(m).map(([k,d,n,a])=>{const top=used>=FLEET_MAX,full=used>=max||top||(!d.load&&n>=10),fill=fillCount(m,k);return`<div class="veh"><img alt="" src="${THUMB[k]}"><div><h4>${d.n} <span class="num">×${n}</span></h4><p>${d.load?`<b class="num">${fmt(perSec(d,m))}/s</b> each<br>${d.load<1?'¼':d.load} cont. every ${d.t}s`:'<b>+2% income</b> each<br>up to 10 cars'}</p></div><div class="vbuy">${full?`<span class="note">${top?'Limit reached':'Full'}</span>`:btn(a,'Buy',d.cost)+(fill>1?`<button class="b alt" data-a="fill|${m}|${k}">Fill ×${fill} <span class="num">${fmt(fill*d.cost)}</span></button>`:'')}</div></div>`}).join('');
 return`<div class="mode on">${head}${m==='ship'?dockCard():''}${m==='train'?trainEvolutionCard():''}${max?cargo+rows+(used>=max?`<p class="note">${used>=FLEET_MAX?'Fleet Full (10/10)':'All '+F.slot+' are used. Build or upgrade a '+KINDS[F.home].n.toLowerCase()+'.'}</p>`:''):btn('place|'+F.home,'Build a '+KINDS[F.home].n.toLowerCase())}</div>`}
const dockCard=()=>{const l=S.dock,d=DOCKS[l-1],n=DOCKS[l],pc=(v:number)=>'+'+Math.round((v-1)*100)+'%';return`<div class="box"><div class="top"><h3>Dock: ${d.n}</h3><b>Level ${l} of 5</b></div><div class="pips" aria-label="Level ${l} of 5">${[1,2,3,4,5].map(i=>`<i class="${i<=l?'f':''}"></i>`).join('')}</div><p style="margin:6px 0">${l>1?`Ships earn <b>${pc(dockPay())}</b> a trip and sail <b>${pc(dockFast())}</b> faster, on every island.`:'Better docks pay more for each trip and send ships back sooner, on every island.'}</p>${n?`<p class="note" style="margin:0 0 8px">Next: <b>${n.n}</b>. ${n.d} Pay ${pc(dockPay(l+1))}, speed ${pc(dockFast(l+1))}.</p>${S.hq<n.hq?`<button class="b off" data-a="say|Needs ${HQS[n.hq].n}">${fmt(n.cost)}<small>Needs ${HQS[n.hq].n}</small></button>`:btn('dockup','Upgrade dock',n.cost)}`:'<p class="note" style="margin:0">The best port in the world.</p>'}</div>`};
/* Read-only district audience forecast: no save, tax or income modifications. */
/* Phase D: visible, bounded demand forecast. Not part of server-checked income yet. */
function marketSignals(p:Plot){
 let rivalSites=0,campaigns=0,ownPromos=0;
 const block=blockOf(p);
 for(const id in S.rv){
  const q=PLOT[id],r=S.rv[id];
  if(!q||q.map!==p.map||blockOf(q)!==block)continue;
  rivalSites++;
  if(r.reactUntil>S.t&&(r.reactType==='discount'||r.reactType==='delivery'))campaigns++;
 }
 for(const id in S.b){
  const q=PLOT[id],b=S.b[id];
  if(q&&q.map===p.map&&blockOf(q)===block&&KINDS[b.k]?.cat==='Commercial'&&b.promo>S.t)ownPromos++;
 }
 const sitePenalty=Math.min(12,rivalSites*3),campaignPenalty=Math.min(8,campaigns*4),promotionBonus=Math.min(8,ownPromos*4);
 return {rivalSites,campaigns,ownPromos,sitePenalty,campaignPenalty,promotionBonus};
}
function districtAudience(p:Plot){
 const labels:Record<string,string>={A:'Residents & commuters',B:'Office workers & shoppers',C:'Professionals & tourists',D:'Industrial staff',E:'Port workers & travelers',F:'Factory workers',G:'Energy sector workers'};
 const base:Record<string,number>={A:62,B:82,C:94,D:49,E:72,F:52,G:48};
 const district=p.map===1?p.d:'X';
 const neighbors=Object.keys(S.b).reduce((n,id)=>{const q=PLOT[id];return n+(q&&q.map===p.map&&Math.hypot(q.x-p.x,q.z-p.z)<45?1:0)},0);
 const competition=Object.keys(S.b).reduce((n,id)=>{const q=PLOT[id],b=S.b[id];return n+(q&&q.map===p.map&&Math.hypot(q.x-p.x,q.z-p.z)<35&&KINDS[b.k]?.cat==='Commercial'?1:0)},0);
 const signals=marketSignals(p);
 const count=Math.max(12,Math.min(100,(base[district]||60)+Math.min(12,neighbors*3)-competition*5-signals.sitePenalty-signals.campaignPenalty+signals.promotionBonus));
 const tier=count>=85?'Very busy':count>=65?'Busy':count>=45?'Moderate':'Quiet';
 const group=labels[district]||(p.zone==='P'?'Port employees & exporters':p.zone==='I'?'Workers & suppliers':'Local residents & visitors');
 return {count,tier,group,competition,...signals};
}
function districtCard(p:Plot){
 const d=districtAudience(p);
 const shift=d.promotionBonus-d.campaignPenalty;
 const direction=shift>0?'Positive':shift<0?'Competitive pressure':'Neutral';
 return `<div class="district-preview" role="note"><div class="district-head"><span>📍 District audience forecast</span><strong>${d.tier}</strong></div><div class="district-meter" role="img" aria-label="Estimated demand index ${d.count} out of 100"><i style="width:${d.count}%"></i></div>
 <p>${d.group}</p><div class="market-signals"><span>Nearby rival branches <b>${d.rivalSites}</b></span><span>Rival campaigns <b>${d.campaigns}</b></span><span>Your live promotions <b>${d.ownPromos}</b></span><span>Market movement <b>${direction}</b></span></div>
 <small>Demand forecast ${d.count}/100. Rival promotions apply up to −8 forecast points; your promotions add up to +8. This is a planning indicator, not a change to real earnings or market share.</small></div>`;
}
/* Competitor intelligence: reads existing active rival AI; no shadow economy state. */
function rivalIntel(id:string){
 const r=S.rv[id],p=PLOT[id];
 if(!r||!p)return '';
 const relevant=Object.keys(S.b).filter(k=>{const q=PLOT[k];return q&&q.map===p.map&&blockOf(q)===blockOf(p)&&!isLogi(S.b[k].k)});
 const promotions=relevant.filter(k=>S.b[k].promo>S.t);
 const buyout=Math.ceil(rvPrice(id)),priceWar=Math.ceil(warCost(id));
 const ongoing=!!r.war&&r.war>S.t,weak=!!r.weak&&r.weak>S.t;
 const markup=weak?'Discounted buyout (10% premium)':ongoing?'Price war in progress':'Standard buyout (60% premium)';
 let advice='';
 if(!relevant.length)advice='No nearby property is affected. You can wait, expand elsewhere, or acquire this branch.';
 else if(weak)advice='The rival is vulnerable: compare the discounted buyout against your cash before the window ends.';
 else if(ongoing)advice='Your price war is running. Check back after the timer; do not start another costly action yet.';
 else if(promotions.length)advice='Your local promotion is active. Keep the boost; a price war or buyout is optional.';
 else advice='Protect your market share: start a free building promotion or assess a price war. Both have trade-offs.';
 const active=(r.reactUntil||0)>S.t;
 const response=active?(r.reactType==='upgrade'?'Expanded its rival branch':r.reactType==='delivery'?'Advertising free local delivery':'Advertising a competing discount'):'';
 const status=weak?'Vulnerable':ongoing?'Fighting back':active?'Counter-campaign active':promotions.length?'Under promotional pressure':'Established';
 return `<div class="rival-intel" role="note"><div class="district-head"><span>🧠 Competitor intelligence</span><strong>${status}</strong></div>
 <p>${esc(advice)}</p>${active?`<p><b>AI reaction:</b> ${esc(response)} · ${Math.ceil(r.reactUntil-S.t)}s remaining. ${r.reactType==='upgrade'?'Branch level increased; this may increase the acquisition cost.':'Marketing only; no additional income penalty.'}</p>`:'' }<div class="rival-intel-facts"><span>Your nearby properties<b>${relevant.length}</b></span><span>Active promotions<b>${promotions.length}</b></span><span>Price war cost<b>${fmt(priceWar)}</b></span><span>Buyout price<b>${fmt(buyout)}</b></span></div><p><small>${markup}. Current game AI already expands and upgrades rival branches; this is a decision aid, not a new income penalty.</small></p>
 ${!promotions.length&&relevant.length?btn('open|man|'+relevant[0],'Manage nearby property',null,'alt'):''}</div>`;
}

/* Phase D2 preview only: no changes to S, incOf, server-guarded income or purchases. */
const pricingLab:Record<string,'value'|'standard'|'premium'>={};
function marketShareEstimate(p:Plot){
 const block=blockOf(p);
 let player=0,rival=0;
 for(const id in S.b){
  const q=PLOT[id],b=S.b[id];
  if(q&&q.map===p.map&&blockOf(q)===block&&KINDS[b.k]?.cat==='Commercial')
   player+=Math.max(1,b.l)*(b.promo>S.t?1.15:1);
 }
 for(const id in S.rv){
  const q=PLOT[id],r=S.rv[id];
  if(q&&q.map===p.map&&blockOf(q)===block&&KINDS[r.k]?.cat==='Commercial')
   rival+=Math.max(1,r.l)*(r.reactUntil>S.t&&r.reactType!=='upgrade'?1.1:1);
 }
 const total=player+rival;
 return {player,rival,share:total?Math.round(player/total*100):0};
}
function pricingEstimate(id:string,mode:'value'|'standard'|'premium'){
 const p=PLOT[id],base=Math.max(0,incOf(id)),d=districtAudience(p);
 const price=mode==='value'?.90:mode==='premium'?1.15:1;
 const volume=mode==='value'?1.17:mode==='premium'?.85:1;
 // Forecast demand is a relative planning indicator, not the actual player revenue multiplier.
 const demand=Math.max(.84,Math.min(1,.86+.14*d.count/100));
 const optimistic=Math.max(0,base*price*volume*demand);
 return {base,price,volume,projected:optimistic,stress:optimistic*.92,share:marketShareEstimate(p).share};
}
function pricingLabCard(id:string){
 const b=S.b[id],p=PLOT[id];
 if(!b||!p||KINDS[b.k]?.cat!=='Commercial')return '';
 const mode=pricingLab[id]||'standard',n=pricingEstimate(id,mode);
 const variants:[string,string][]=[['value','Value −10%'],['standard','Standard'],['premium','Premium +15%']];
 return `<section class="pricing-lab" aria-label="Pricing strategy simulation">
  <h3>Pricing Lab <small>Simulation only</small></h3>
  <p>Compare potential pricing strategies without spending company cash or changing the current selling price.</p>
  <div class="pricing-options">${variants.map(([key,title])=>`<button type="button" data-a="pricelab|${id}|${key}" aria-pressed="${mode===key}">${title}</button>`).join('')}</div>
  <div class="pricing-stats">
    <div>Modelled price index<b>${Math.round(n.price*100)}%</b></div>
    <div>Modelled customer volume<b>${Math.round(n.volume*100)}%</b></div>
    <div>Estimated block market share<b>${n.share}%</b></div>
    <div>Illustrative sales / sec<b>${fmt(n.projected)}</b></div>
    <div>Stress-test sales / sec<b>${fmt(n.stress)}</b></div>
    <div>Current real income / sec<b>${fmt(n.base)}</b></div>
  </div>
  <p class="pricing-warning">Not a live price change. Values are hypothetical and exclude detailed operating costs. Actual game income and Cloud Save are unchanged until the Supabase economy validator is updated and deployed.</p>
 </section>`;
}

/* EV-01: read-only redevelopment guidance; no save-schema or economy changes. */
const cityEvolutionStatus=(map:number)=>{
 const possible=PLOTS[map].filter(p=>plotOpen(p)&&Object.keys(KINDS).some(k=>fits(k,p)&&(KINDS[k].hq||0)<=S.hq));
 const available=possible.filter(vacant);
 const owned=possible.filter(p=>!!S.b[p.id]);
 const upgradable=owned.filter(p=>S.b[p.id].l<5&&!S.b[p.id].done);
 return {total:possible.length,occupied:possible.length-available.length,free:available.length,
  full:possible.length>0&&available.length===0,upgradable:upgradable.length};
};
const cityEvolutionCard=(map:number)=>{
 const st=cityEvolutionStatus(map);
 if(!st.full)return '';
 return `<section class="box" aria-label="City redevelopment options">
 <h3>City full — grow upwards</h3>
 <p>All ${st.total} currently eligible plots are occupied. Existing buildings can still be improved without buying more land.</p>
 <p class="note">${st.upgradable} owned building${st.upgradable===1?'':'s'} can be upgraded now. City Evolution building designs are planned for a later release; they are not yet purchasable.</p>
 ${cityEvolutionCandidates(map)}
 <div class="act">
 <button class="b" data-a="open|biz">Manage &amp; upgrade buildings</button>
 <button class="b alt" data-a="open|hq">Check HQ upgrades</button>
 </div></section>`;
};

/* EV-02 preview: descriptive only; no purchase action or persistent tier. */
const EVOLUTION_PREVIEW:Record<string,string>={
 shop1:'Modern Retail Pavilion',shop2:'Urban Shopping Centre',shop3:'Grand Commerce Hall',mall:'Mega Shopping Complex',
 off1:'Modern Business Centre',off2:'Executive Office Tower',off3:'Corporate Skyscraper',
 garage:'Smart Vehicle Depot',ware:'Vertical Logistics Hub',yard:'Automated Cargo Yard',
 term:'Hyper Rail Terminal',port:'Mega Smart Port'
};
/* EV-03: player-owned candidate links only. No purchase or new save fields. */
const cityEvolutionCandidates=(map:number)=>{
 const ids=PLOTS[map].filter(p=>!!S.b[p.id]&&S.b[p.id].l>=5&&!S.b[p.id].done&&!S.b[p.id].fresh&&!!EVOLUTION_PREVIEW[S.b[p.id].k]).map(p=>p.id);
 if(!ids.length)return '<p class="note">No completed Level 5 evolution candidates here yet.</p>';
 return `<h3>Evolution candidates (${ids.length})</h3>
 <div class="box">${ids.map(id=>`<button class="it" data-a="open|bld|${id}"><img alt="" src="${THUMB[S.b[id].k]}"><div><h3>${KINDS[S.b[id].k].n}</h3><p>Level 5 · Concept: ${EVOLUTION_PREVIEW[S.b[id].k]}</p><p>View building details — preview only</p></div></button>`).join('')}</div>`;
};
const evolutionPreview=(id:string)=>{
 const b=S.b[id],target=b&&EVOLUTION_PREVIEW[b.k];
 if(!b||!target||b.l<5||b.done||b.fresh)return '';
 return `<section class="box" aria-label="Building evolution preview">
 <h3>City Evolution — ${target}</h3>
 <p>This Level 5 building is eligible for future redevelopment. Its existing plot, valuation, and progress will be protected during the planned upgrade system.</p>
 <p class="note">Preview only. Evolution purchases, construction, costs, and new building models are not available yet.</p>
 </section>`;
};


/* MAP-R6D: live infrastructure evolution guidance using existing upgrade/prestige systems.
   No new building kinds, prices, purchases, map unlocks, saves or premium transactions. */
const infrastructureEvolutionPlan=(map:number)=>{
 const plots=PLOTS[map]||[];
 const eligible=plots.filter(p=>plotOpen(p)&&Object.keys(KINDS).some(k=>fits(k,p)&&(KINDS[k].hq||0)<=S.hq));
 const owned=eligible.filter(p=>!!S.b[p.id]);
 const vacantPlots=eligible.filter(p=>vacant(p));
 const upgrade=owned.filter(p=>S.b[p.id].l<5&&!S.b[p.id].done&&!S.b[p.id].fresh);
 const prestige=owned.filter(p=>S.b[p.id].l>=5&&!S.b[p.id].done&&!S.b[p.id].fresh&&canPrestige(p.id));
 const underWork=owned.filter(p=>!!S.b[p.id].done||!!S.b[p.id].fresh);
 const total=eligible.length,occupancy=total?Math.min(100,Math.round((total-vacantPlots.length)/total*100)):0;
 const stage=occupancy===100?'Full capacity':occupancy>=80?'High density':occupancy>=50?'Growth':'Early development';
 return {total,occupied:total-vacantPlots.length,free:vacantPlots.length,occupancy,stage,
  upgrade:upgrade.map(p=>p.id),prestige:prestige.map(p=>p.id),underWork:underWork.length};
};
const infrastructureEvolutionCard=(map:number)=>{
 if(!MAPS[map]||!S.maps.includes(map)||!known(map))return '';
 const p=infrastructureEvolutionPlan(map);
 if(!p.total)return '';
 const action=(id:string,label:string)=>{
  const b=S.b[id];return `<button type="button" class="region-upgrade-link" data-a="open|bld|${id}"><span>${KINDS[b.k].n} · Level ${b.l}</span><b>${label}</b></button>`;
 };
 const next=p.occupancy<50?'Establish buildings on eligible plots.':p.occupancy<80?'Upgrade existing businesses while expanding land use.':p.occupancy<100?'Prioritize higher-level buildings before the region fills.':'All currently eligible plots are occupied. Grow existing assets vertically.';
 return `<section class="infrastructure-evolution" aria-label="Infrastructure evolution plan">
  <div class="infra-head"><div><h3>Infrastructure evolution</h3><p>${p.stage} · ${p.occupied} / ${p.total} usable plots occupied</p></div><strong>${p.occupancy}%</strong></div>
  <div class="infra-meter" role="progressbar" aria-label="Usable region capacity occupied" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p.occupancy}"><span style="width:${p.occupancy}%"></span></div>
  <p>${next}</p>
  <div class="infra-stats"><span>Vacant plots <b>${p.free}</b></span><span>Upgrade ready <b>${p.upgrade.length}</b></span><span>Prestige ready <b>${p.prestige.length}</b></span><span>Under construction <b>${p.underWork}</b></span></div>
  ${p.upgrade.length?`<h4>Upgrade opportunities</h4><div class="infra-actions">${p.upgrade.slice(0,4).map(id=>action(id,'View upgrade')).join('')}</div>`:''}
  ${p.prestige.length?`<h4>High-tier buildings</h4><div class="infra-actions">${p.prestige.slice(0,4).map(id=>action(id,'View prestige')).join('')}</div>`:''}
  <div class="infra-footer"><button type="button" class="b alt" data-a="open|biz">Manage buildings</button><button type="button" class="b alt" data-a="open|hq">Infrastructure HQ</button></div>
  <p class="note">Only existing building upgrade and prestige actions are available. Future mega-city architecture is a concept, not a purchasable item. No building is automatically replaced or removed.</p>
 </section>`;
};

const V={
 plot(id){const p=PLOT[id],ks=Object.keys(KINDS).filter(k=>fits(k,p)),gain=(k,l)=>isFactory(k)?makesText(k,p.map,l):'+'+fmt(incAt(k,p.map,l)*globalMul())+'/s';if(!ui.k||!ks.includes(ui.k))ui.k=ks.filter(k=>!lockWhy(k)&&priceOf(k,p.map)<=S.cash).pop()||ks[0];const K=ui.k,pr=priceOf(K,p.map),w=lockWhy(K);
  return{t:pName(p),s:p.size===2?'Large plot for sale':'Plot for sale',h:ks.map(k=>`<button class="it ${k===K?'on':''} ${lockWhy(k)?'no':''}" data-a="pick|${k}" aria-pressed="${k===K}"><img alt="" src="${THUMB[k]}"><div><h3>${KINDS[k].n}</h3><p><b class="num">${fmt(priceOf(k,p.map))}</b> · <span class="g num">${gain(k,1)}</span></p><p>${lockWhy(k)||KINDS[k].d}${isFactory(k)?' Costs '+costText(k,p.map,1)+' to run.':''}${isFactory(k)&&KINDS[k].in?' Needs '+needText(k)+' for each one.':''}</p></div></button>`).join('')+
   districtCard(p)+`<div class="st"><div>${isFactory(K)?'Makes':'Expected income'}<b class="num">${gain(K,1)}</b></div><div>Upgrade potential<b class="num">${gain(K,5)}</b>at level 5</div></div>`,
   f:(w?`<button class="b off" data-a="say|${w}">${w}</button>`:!freeBuilders()?'<button class="b off" data-a="say|All builders are busy">Builders busy</button>':btn(`buy|${id}|${K}`,'Buy',pr,'',`takes ${dur(buildTime(pr))}`))+`<button class="b alt" data-a="close">Cancel</button>`}},
 bld(id){const b=S.b[id],p=PLOT[id],K=KINDS[b.k],u=upCost(id);return{t:K.n,s:pName(p),h:`<img class="hero" alt="" src="${THUMB[b.k]}"><div class="pips" aria-label="Level ${b.l} of 5">${[1,2,3,4,5].map(i=>`<i class="${i<=b.l?'f':''}"></i>`).join('')}</div>
   ${districtCard(p)}${evolutionPreview(id)}<div class="st"><div>Level<b>${b.p?`${5+b.p} of 10 ${'★'.repeat(b.p)}`:`${b.l} of 5`}</b></div><div>${isFactory(b.k)?'Makes':'Income'}${live('inc',id)}</div><div>Value<b class="num">${fmt(b.v)}</b></div><div>Workers<b class="num">${Math.round(K.work*(1+(b.l-1)*.7))}</b></div></div>${nextCard(id)}${careCard(id)}
   ${!isLogi(b.k)&&rivalsNear(id)?`<div class="box bad"><p style="margin:0"><b>${rivalsNear(id)} rival${rivalsNear(id)>1?'s':''} on this block</b> take${rivalsNear(id)>1?'':'s'} ${Math.round((1-rivalCut(id))*100)}% of this building’s income. Tap a rival building to push it out.</p></div>`:''}<p class="note">${isFactory(b.k)?`Costs ${costText(b.k,p.map,b.l)} of your cash to run. ${K.in?'Each one needs '+needText(b.k)+'. ':''}${b.l<5?`Level ${b.l+1} makes ${makesText(b.k,p.map,b.l+1)}.`:'Fully upgraded.'}`:isLogi(b.k)?K.d:b.l<5?`Level ${b.l+1} pays ${fmt(b.fresh?incAt(b.k,p.map,b.l+1)*globalMul():incOf(id)*INC[b.l]/INC[b.l-1])}/s.`:'Fully upgraded.'}</p>${isFactory(b.k)?`<p class="note"><b data-l="fst|${id}"></b></p><p>${btn('open|trade','Go to trade',null,'alt')}</p>${GOODS[K.out].export?exportList(K.out):''}`:''}`,
   f:(b.done&&workLeft(id)<0?`<button class="b off" data-a="say|Connect to the internet to continue">Waiting for server</button>`:b.done?`<button class="b gem" data-a="skipjob|${id}">Finish 💎${live('gemcost',id)}<small>${b.fresh?'Building':'Upgrading'} · ${live('job',id)}</small></button>`:b.l<5&&!freeBuilders()?'<button class="b off" data-a="say|All builders are busy">Builders busy</button>':b.l<5?btn('up|'+id,'Upgrade',u,'',`takes ${dur(buildTime(u))}`):canPrestige(id)?btn('prestige|'+id,`Prestige ★${(b.p||0)+1}`,prestigeCost(id),'',`takes ${dur(buildTime(prestigeCost(id)))}`):'<button class="b off" data-a="say|This building is at its top level">Top level</button>')+`<button class="b alt" data-a="open|man|${id}">Manage</button>`+(confirmSell===id?btn('sell|'+id,'Confirm',null,'red',fmt(A.sellPrice(id))):`<button class="b alt" data-a="asksell|${id}">Sell<small class="num">${fmt(A.sellPrice(id))}</small></button>`)}},
 man(id){const b=S.b[id],K=KINDS[b.k],l={garage:'Buy vehicles',term:'Buy trains',port:'Buy ships',ware:'Choose cargo',yard:'Choose cargo'}[b.k];return{t:'Manage',s:K.n+' · '+pName(PLOT[id]),h:`<div class="st"><div>Income${live('inc',id)}</div><div>Workers<b class="num">${Math.round(K.work*(1+(b.l-1)*.7))}</b></div></div>
   <h3 class="sec">Manager</h3><p class="note">${b.mgr?'Hired. This building earns 25% more for good.':'A manager raises this building’s income by 25% for good.'}</p>${b.mgr?'':'<p style="margin-top:8px">'+btn('mgr|'+id,'Hire',mgrCost(id))+'</p>'}
   <h3 class="sec">Promotion</h3><p class="note">Free. Doubles this building’s income for 30 seconds, then rests for 2 minutes.</p><p style="margin:8px 0">${btn('promo|'+id,'Start promotion')}</p>${live('promo',id)}
   ${pricingLabCard(id)}
   ${l?`<h3 class="sec">Logistics</h3><p style="margin-top:8px">${btn('open|logi',l,null,'alt')}</p>`:''}`,f:`<button class="b alt" data-a="open|bld|${id}">Back</button>`}},
 build(){const c=ui.k||(ui.k='Commercial'),cats=['Commercial','Office','Logistics','Industry','Special'];const free=k=>PLOTS[S.map].filter(p=>vacant(p)&&plotOpen(p)&&fits(k,p)).length;
  return{t:'Build',s:MAPS[S.map].n,h:`<div class="tabs">${cats.map(x=>`<button data-a="pick|${x}" aria-pressed="${x===c}">${x}</button>`).join('')}</div>`+cityEvolutionCard(S.map)+(c==='Special'?`<div class="it"><img alt="" src="${THUMB.space}"><div><h3>ASTRA launch site</h3><p><b class="num">${fmt(45e8)}</b> in three parts</p><p>Your own space agency. Needs the Rocket HQ.</p></div><div class="act">${btn('gospace','Open ASTRA',null,'alt')}</div></div><div class="it"><img alt="" src="${THUMB.hq4}"><div><h3>Rocket HQ</h3><p><b class="num">${fmt(HQS[4].cost)}</b></p><p>The final headquarters. +25% income to all businesses.</p></div><div class="act">${btn('open|hq','See the HQ ladder',null,'alt')}</div></div>`:
   Object.keys(KINDS).filter(k=>KINDS[k].cat===c).map(k=>{const w=lockWhy(k),n=free(k);return`<button class="it ${w||!n?'no':''}" data-a="${w?'say|'+w:n?'place|'+k:'noplot|'+k}"><img alt="" src="${THUMB[k]}"><div><h3>${KINDS[k].n}</h3><p><b class="num">${fmt(priceOf(k,S.map))}</b> · <span class="g num">${isFactory(k)?makesText(k,S.map,1):'+'+fmt(incAt(k,S.map,1)*globalMul())+'/s'}</span></p><p>${w||(KINDS[k].maps&&!KINDS[k].maps.includes(S.map)?'Only in '+KINDS[k].maps.map(m=>MAPS[m].n).join(', '):n?`${n} plot${n>1?'s':''} free here`:'No free plot here')}</p></div></button>`}).join('')+(c==='Office'?`<p class="note">These are buildings you rent out. Your own headquarters grows from the HQ button.</p>`:''))}},
 biz(){const ids=Object.keys(S.b).sort((a,b)=>incOf(b)-incOf(a));return{t:'Business',s:`${ids.length} building${ids.length===1?'':'s'} owned`,h:`<div class="st"><div>Business income${live('biz')}</div><div>Property value<b class="num">${fmt(bizValue()+logiAssets())}</b></div></div>`+(ids.length?`<p style="margin:0 0 10px"><button class="b" data-a="go|upg">Upgrade list</button></p><div class="box"><h3>Upgrade in bulk</h3><p>Best payback first, across every island.</p><div class="act" style="flex-direction:column"><button class="b" data-a="bulk"><span class="num" data-l="bulk|" style="white-space:normal"></span></button><button class="b alt" data-a="hireall"><span class="num" data-l="hire|" style="white-space:normal"></span></button></div><h3 style="margin-top:14px">Managers upgrade by themselves</h3><p>${managed().length} of ${ids.length} buildings have a manager.</p><div class="tabs" style="margin:8px 0 0;background:#fff">${[[true,'On'],[false,'Off']].map(([v,l])=>`<button data-a="auto|${v}" aria-pressed="${S.auto.on===v}">${l}</button>`).join('')}</div><h3 style="margin-top:14px">Cash to keep</h3><div class="tabs" style="margin:8px 0 0;background:#fff">${[0,.25,.5,.75].map(v=>`<button data-a="keep|${v}" aria-pressed="${S.auto.keep===v}">${v?v*100+'%':'None'}</button>`).join('')}</div></div>`+ids.map(id=>{const b=S.b[id];return`<div class="it"><img alt="" src="${THUMB[b.k]}"><div><h3>${KINDS[b.k].n}</h3><p>Level ${b.l} · <span class="g num">${isFactory(b.k)?makesText(b.k,PLOT[id].map,b.l):fmt(incOf(id))+'/s'}</span></p><p>${pName(PLOT[id])}</p></div><div class="act">${b.l<5?btn('up|'+id,'Upgrade',upCost(id)):'<button class="b off" data-a="say|This building is at its top level">Top level</button>'}<button class="b alt" data-a="visit|${id}">Visit</button></div></div>`}).join(''):`<p style="margin:8px 0 12px">You own no buildings yet. A small shop costs ${fmt(5e3)} and earns ${fmt(50)} a second.</p>${btn('place|shop1','Choose a plot')}`)}},
 logi(){const c=ui.k==='Contracts'||(!ui.k&&S.con)?'Contracts':'Fleet';ui.k=c;
  if(c==='Contracts'){for(const o of S.offers)if(o)seenOffers.add(o.id);return{t:'Contracts',s:`${S.won} completed`,h:contracts()}}
  if(S.hq<1)return{t:'Fleet',s:'Locked',h:`<img class="hero" alt="" src="${THUMB.garage}"><p style="margin:12px 0">Move your headquarters to a Large Office to open garages, warehouses and trains. The port follows with the Corporate HQ.</p>${btn('open|hq','Go to HQ')}`};
  return{t:'Fleet',s:'Trucks, trains and ships',h:`<div class="st" style="margin-top:0"><div>Logistics income${live('logi')}</div><div>Trade bonus<b class="num">×${trade().toFixed(2)}</b></div></div>`+Object.keys(FLEET).map(modeCard).join('')}},
 riv(id){const r=S.rv[id],p=PLOT[id],K=KINDS[r.k],w=r.weak>S.t,near=PLOTS[p.map].filter(q=>S.b[q.id]&&!isLogi(S.b[q.id].k)&&blockOf(q)===blockOf(p)).length;return{t:esc(r.r),s:`${K.n} · ${pName(p)}`,h:`<img class="hero" alt="" src="${THUMB[r.k]}"><div class="st"><div>Level<b>${r.l} of 5</b></div><div>Would earn you<b class="num">${fmt(incAt(r.k,p.map,r.l)*globalMul())}/s</b></div><div>Building value<b class="num">${fmt(rvValue(id))}</b></div><div>Status${live('rst',id)}</div></div>
   <p>${near?`It takes 8% off the income of your ${near} building${near>1?'s':''} on this block.`:'You have no shops or offices on this block, so it costs you nothing yet.'}</p>
   ${rivalIntel(id)}
   ${r.war?'':w?'<p class="note">The price war worked. The buyout premium is down from 60% to 10%.</p>':`<h3 class="sec">Price war</h3><p class="note">Undercut them for 45 seconds. 7 times in 10 the buyout premium drops from 60% to 10%. Otherwise they fight back with an upgrade.</p><p style="margin-top:8px">${btn('war|'+id,'Start price war',warCost(id),'alt')}</p>`}`,
   f:(r.war?'<button class="b off" data-a="say|Wait for the price war to end">Price war running</button>':btn('buyout|'+id,'Buy out',rvPrice(id)))+`<button class="b alt" data-a="open|co|${r.r}">Company</button>`}},
 co(n){const a=S.acq[n],br=branches(n);return{t:esc(n),s:a?'Owned by '+esc(S.name):'Rival company',h:a?`<div class="st"><div>Pays you<b class="num">${fmt(a.v/700*globalMul())}/s</b></div><div>Value<b class="num">${fmt(a.v)}</b></div></div>`:`<div class="st"><div>Worth<b class="num">${fmt(coWorth(n))}</b></div><div>Branches near you<b>${br.length}</b></div><div>Would pay you<b class="num">${fmt(coWorth(n)/700*globalMul())}/s</b></div><div>Global rank<b>#${table().findIndex(r=>r.n===n)+1}</b></div></div><p>Buying the whole company costs its worth plus 25%. It leaves the leaderboard, pays you for good, and its branches on your islands become yours.</p>${br.length?`<h3 class="sec">Branches</h3>`+br.map(id=>`<div class="it"><img alt="" src="${THUMB[S.rv[id].k]}"><div><h3>${KINDS[S.rv[id].k].n}</h3><p>Level ${S.rv[id].l} · ${pName(PLOT[id])}</p></div><div class="act"><button class="b alt" data-a="visitriv|${id}">Visit</button></div></div>`).join(''):''}`,
   f:(a?'':S.hq<2?'<button class="b off" data-a="say|Needs Corporate HQ">Take over<small>Needs Corporate HQ</small></button>':btn('acquire|'+n,'Take over',Math.ceil(coPrice(n)*1.001)))+'<button class="b alt" data-a="open|board">Leaderboard</button>'}},
 space(){const sp=S.space,m=sp.m,hero=`<img class="hero" style="object-fit:contain;background:#d6eef2" alt="" src="${THUMB.space}">`;
  if(S.hq<4)return{t:'ASTRA launch site',s:'Locked',h:hero+`<p style="margin:12px 0">Your own space agency. Build the Rocket HQ to open it, then launch satellites that boost your income for good.</p><button class="b" data-a="open|hq">Go to HQ</button>`};
  let h=hero,f='';if(sp.built<3){h+=`<p class="note">Build these three in order.</p>`+PADS.map((p,i)=>`<div class="box ${i<sp.built?'good':''}"><h3>${p.n}</h3><p>${p.d}</p><p><b class="num">${i<sp.built?'Built':fmt(p.cost)}</b></p></div>`).join('');f=btn('pad','Build '+PADS[sp.built].n.toLowerCase(),PADS[sp.built].cost)}
  else{if(m){h+=`<div class="box good" style="margin-top:12px"><h3>${SATS[m.k].n}</h3><p>${live('fill')}</p><i class="bar" style="margin-top:10px"><i data-fill="1"></i></i></div>`;f='<button class="b" id="golaunch" data-a="golaunch">Start countdown</button>'}
   if(sp.re)h+=`<div class="box good" style="margin-top:12px"><div class="top"><h3>🚀 ${sp.re} booster${sp.re>1?'s':''} ready to fly again</h3><b class="num">−${sp.re*10}%</b></div><p>They landed on the platforms after the last launch, so the next one costs less.</p></div>`;
   h+=skyCard();{const l=thirsty().length,c=refuelAllCost();h+=satCount()?`<div class="box" style="margin-top:12px"><div class="top"><h3>⛽ Satellite fuel</h3><b>${l?l+' need fuel':'All good'}</b></div><p>A tank lasts 5 days. An empty satellite falls and burns up, but only while you are playing, and you get 10 minutes to save it.</p>${l?`<div class="act">${CLOCK.ready?btn('fuelall','Refuel all',c):''}</div>`:''}</div>`:''}
   h+=`<h3 class="sec">Satellites</h3>`+Object.keys(SATS).map(k=>{const s=SATS[k],n=sp.sats[k];return`<div class="box"><h3>${s.n}</h3><p>${s.t}, for each one in orbit</p><div class="pips" aria-label="${n} of 3 in orbit">${[1,2,3].map(i=>`<i class="${i<=n?'f':''}"></i>`).join('')}</div>${n?`<p class="note" style="margin:0 0 8px">${live('fuel',k+[...Array(birdCount(k)).keys()].sort((a,b)=>fuelLeft(k,a)-fuelLeft(k,b))[0])}${birdCount(k)>1?' in the emptiest':''}</p>`:''}<div class="act">${n>=3?(sp.big[k]?'<button class="b off" data-a="say|Joined into one large satellite">One large satellite</button>':btn('joinsat|'+k,'Join into one',JOIN_COST,'','same bonus, twice the fuel life')):m?'<button class="b off" data-a="say|One mission at a time">Pad in use</button>':btn('load|'+k,'Buy and load',missionCost(k))}</div></div>`}).join('')}
  return{t:'ASTRA launch site',s:`${satCount()} of ${Object.keys(SATS).length*3} satellites in orbit`,h,f}},
 away(){const r=report,total=r.biz+r.logi;return{t:'Welcome back',s:`You were away for ${span(r.away)}`,h:`<div class="box good" style="text-align:center"><p style="margin:0">Earned while you were away</p><b class="num" style="font-size:34px;color:var(--go)">+${fmt(total)}</b></div><div class="st"><div>Businesses<b class="num">${fmt(r.biz)}</b></div><div>Logistics<b class="num">${fmt(r.logi)}</b></div><div>Time counted<b>${span(r.paid)}</b></div><div>Cash now${live('cash')}</div></div><p class="note">Offline income is 50% of your normal rate, for up to 2 hours. It is already in your cash.</p>`,f:'<button class="b" data-a="close">Back to business</button>'}},
 ev(){const e=S.ev,E=e&&EVENTS[e.k];if(!E)return{t:'Economy',s:'All quiet',h:'<p>No event is running. A new one comes along every few minutes.</p>'};return{t:E.n,s:'Economic event',h:`<div class="box ${E.good?'good':'bad'}"><p style="margin:0">${E.d}</p><div class="st" style="margin-bottom:0"><div style="background:#fff">Time left${live('evt')}</div><div style="background:#fff">Total income now<b class="num" data-l="tot|"></b></div></div></div><p class="note">${E.good?E.tip:'Wait it out, or pay once to end it now. The price stays the same, so acting early is worth more.'}</p>`,f:(E.fix?btn('fix',E.fix,e.cost):`<button class="b" data-a="open|${E.on==='ship'?'logi':'biz'}">${E.on==='ship'?'Go to logistics':'Go to business'}</button>`)+'<button class="b alt" data-a="close">Close</button>'}},
 trade(){const ids=Object.keys(S.b).filter(i=>isFactory(S.b[i].k)),cap=stockCap(),c=ui.a&&S.maps.includes(+ui.a)?+ui.a:S.map,frac=tradeQty,free=shipSlots()-S.orders.length;
  const made=g=>ids.filter(i=>KINDS[S.b[i].k].out===g).reduce((a,i)=>a+factoryRate(S.b[i].k,PLOT[i].map,S.b[i].l),0);
  const used=g=>ids.reduce((a,i)=>a+((KINDS[S.b[i].k].in||{})[g]||0)*factoryRate(S.b[i].k,PLOT[i].map,S.b[i].l),0);
  const mine=Object.keys(GOODS).filter(g=>have(g)>=1||made(g)||used(g)||S.autoSell[g]||S.autoBuy[g]);
  const tab=['My goods','Market','Shipments'].includes(ui.k)?ui.k:(ui.k=mine.length?'My goods':'Market');
  const tabs=`<div class="tabs">${['My goods','Market','Shipments'].map(x=>`<button data-a="pick|${x}" aria-pressed="${x===tab}">${x}${x==='Shipments'&&S.orders.length?` (${S.orders.length})`:''}</button>`).join('')}</div>`;
  const dot=g=>`<i class="gdot" style="background:${GOODS[g].c}"></i>`;
  const amount=`<div class="qty"><span>Amount</span>${[[.25,'¼'],[.5,'½'],[1,'All']].map(([v,l])=>`<button data-a="qty|${v}" aria-pressed="${v===frac}">${l}</button>`).join('')}</div>`;
  let h=tabs;
  if(!ids.length&&!mine.length&&tab!=='Shipments')h+=`<div class="box"><p style="margin:0">No goods yet. Buy cheap in one city and sell dear in another, or build a farm or timber camp.</p><div class="act">${btn('open|build|Industry','Open industry buildings',null,'alt')}</div></div>`;
  if(tab==='My goods'){h+=mine.length?amount+mine.map(g=>{const q=sendable(g,frac),m=made(g),u=used(g),best=knownMaps().filter(x=>S.maps.includes(x)||GOODS[g].export).sort((x,y)=>sellAt(y,g)-sellAt(x,g))[0],tog=(key,on,label)=>`<button class="sw" aria-pressed="${!!on}" data-a="${key}|${g}"><i></i>${label}</button>`;
     return`<div class="good"><div class="top"><h3>${dot(g)}${GOODS[g].n}</h3><b class="num">${live('stk',g)} <small>/ ${num(cap)}</small></b></div><i class="bar"><i data-stk="${g}" style="width:${Math.min(100,have(g)/cap*100)}%"></i></i>
      <p>${m?`Made <b class="num">${num(m)}/s</b>`:''}${m&&u?' · ':''}${u?`Used <b class="num">${num(u)}/s</b>`:''}</p>
      <button class="b ${q&&free?'':'off'}" data-a="sellg|${best}|${g}|${frac}">${q?`Sell ${num(q)} to ${MAPS[best].n}<small class="num">about ${fmt(q*sellAt(best,g))}</small>`:S.autoSell[g]?'Auto-sell is taking it all':'Nothing to sell yet'}</button>
      <div class="sws">${tog('asell',S.autoSell[g],'Auto-sell')}${u?tog('abuy',S.autoBuy[g],'Auto-buy'):''}</div>${S.autoSell[g]||S.autoBuy[g]&&u?`<p class="note" style="margin:6px 0 0">${live('auto',g)}</p>`:''}</div>`}).join('')+'<p class="note">Auto-sell gives all of a product to a local dealer at 75% of the normal price. If your factories use it, half the storage is kept for them. Turn it off to save goods for shipments or Mars. Auto-buy keeps factory inputs on the shelf at 125%.</p>':(ids.length?'<p class="note">Your factories have not made anything yet.</p>':'')}
  else if(tab==='Market'){h+=`<div class="cities">${S.maps.slice().sort((x,y)=>x-y).map(m=>`<button data-a="city|${m}" aria-pressed="${m===c}">${MAPS[m].n}</button>`).join('')}${S.maps.length<Object.keys(MAPS).length?'<button class="more" data-a="open|map">+ More cities</button>':''}</div>`+amount+
    goodsGroups().map(([title,list]:[string,string[]])=>`<h3 class="sec">${title}</h3>`+list.map(g=>{const r=priceAt(c,g)/GOODS[g].p,q=sendable(g,frac),n=buyable(g,frac);
      return`<div class="deal"><div><h4>${dot(g)}${GOODS[g].n}</h4><p><b class="num ${r>1.1?'up':r<.9?'down':''}">${r>1.1?'▲ ':r<.9?'▼ ':''}${fmt(sellAt(c,g))}</b> · have <span class="num">${num(Math.floor(have(g)))}</span></p></div><button class="b ${q&&free?'':'off'}" data-a="sellg|${c}|${g}|${frac}">Sell<small class="num">${num(q)}</small></button><button class="b alt" data-a="buyg|${c}|${g}|${frac}">Buy<small class="num">${num(n)}</small></button></div>`}).join('')).join('')+
    '<p class="note">▲ above normal: a good place to sell. ▼ below normal: a good place to buy. The price shown is what you get for selling; buying costs a little more. Big deals move the price.</p>'}
  else{h+=Array.from({length:shipSlots()},(_,i)=>{const o=S.orders[i];return o?`<div class="good"><div class="top"><h3>${dot(o.g)}${num(o.q)} ${GOODS[o.g].n.toLowerCase()}</h3><b class="num">${fmt(o.pay)}</b></div><i class="bar"><i style="width:${Math.max(0,Math.min(100,(1-o.left/(o.total||o.left||1))*100))}%"></i></i><p>To ${MAPS[o.m].n} · arrives in <b class="num">${Math.ceil(o.left)}s</b></p></div>`:`<div class="good empty">Slot ${i+1} is free</div>`}).join('')}
  return{t:'Trade',s:`Storage ${num(cap)} each · ${free} of ${shipSlots()} shipments free`,h}},
 dist(d){const D=DIST[d],w=hqWhy(D.hq);return{t:D.n,s:'District not open yet',h:`<p>${{B:'Twelve standard lots and one large plot, with room for bigger shops.',C:'Premium land with room for malls and corporate towers.',D:'Garages, warehouses, a container yard and the train terminal go here.',E:'The quay, the cranes and the cargo ships. Port facilities go here.',F:'Plots for farms, timber camps, quarries and factories.',G:'Seaside plots for oil and gas terminals.'}[d]}</p><div class="st"><div>Plots inside<b>${PLOTS[1].filter(p=>p.d===d&&p.zone!=='H').length}</b></div><div>Price<b class="num">${fmt(D.cost)}</b></div></div>`,f:(w?`<button class="b off" data-a="say|${w}">${w}</button>`:btn('undist|'+d,'Open',D.cost))+'<button class="b alt" data-a="close">Cancel</button>'}},
 hq(){const n=HQS[S.hq+1];return{t:HQS[S.hq].n,s:esc(S.name)+' headquarters',h:`<img class="hero" alt="" src="${THUMB['hq'+S.hq]}"><div class="st"><div>Income bonus<b>+${Math.round(HQS[S.hq].b*100)}%</b></div><div>Tycoon score${live('score')}</div></div><h3 class="sec">HQ ladder</h3>`+HQS.map((h,i)=>`<div class="it ${i>S.hq?'no':''}"><img alt="" src="${THUMB['hq'+i]}"><div><h3>${h.n}</h3><p>${i<=S.hq?(i===S.hq?'<span class="g">Current</span>':'Built'):`<b class="num">${fmt(h.cost)}</b> · +${Math.round(h.b*100)}% income`}</p><p>${h.un}</p></div></div>`).join(''),
  f:n?(A.hqReady()?btn('hqup',n.n,n.cost):`<button class="b off" data-a="say|Unlock ${MAPS[5].n} first">${n.n}<small>Unlock ${MAPS[5].n} first</small></button>`)+(S.map===1?'<button class="b alt" style="flex:0 1 auto" data-a="visit|hq">Visit</button>':''):'<button class="b alt" data-a="visit|hq">Visit Rocket HQ</button><button class="b" data-a="gospace">ASTRA launch site</button>'}},
 board(){const t=table(),i=t.findIndex(r=>r.me),show=t.map((_,x)=>x),own=Object.keys(S.acq);
  return{t:'Global tycoons',s:'Simulated rivals. Tap one to see or buy it.',h:show.map(x=>{const r=t[x],c=`<span class="n num">${x+1}</span><span>${esc(r.n)}</span><b class="num">${fmt(r.w)}</b>`;return r.me?`<div class="row me">${c}</div>`:`<button class="row" data-a="open|co|${r.n}">${c}</button>`}).join('')+(own.length?`<h3 class="sec">Companies you own</h3>`+own.map(n=>`<button class="row" data-a="open|co|${n}"><span class="n"></span><span>${n}</span><b class="num">+${fmt(S.acq[n].v/700*globalMul())}/s</b></button>`).join(''):'')+`<div class="st"><div>Tycoon score${live('score')}</div><div>${i?'Gap to #'+i:'Lead over #2'}<b class="num">${fmt(Math.abs(i?t[i-1].w-t[i].w:t[0].w-t[1].w))}</b></div><div>Logistics revenue<b class="num">${fmt(S.logi)}</b></div><div>Lifetime earnings<b class="num">${fmt(S.earned)}</b></div></div>`}},
 set(){const seg=(k,o)=>`<div class="tabs" style="margin:6px 0 0">${o.map(([v,l])=>`<button data-a="set|${k}|${v}" aria-pressed="${String(k==='hi'?HI():k==='saver'?!!S.set.saver:k==='phys'?physOn():S.set[k]??true)===String(v)}">${l}</button>`).join('')}</div>`;
  return{t:'Settings',s:'Saves by itself every 10 seconds',h:`<label class="f" for="cn">Company name<input type="text" id="cn" maxlength="24" autocomplete="off" value="${esc(S.name)}"></label><h3 class="sec">Sky</h3>${seg('sky',[['cycle','Day and night'],['day','Day'],['sunset','Sunset'],['night','Night']])}<h3 class="sec">Graphics</h3>${seg('hi',[['true','Detailed'],['false','Fast']])}<h3 class="sec">Battery saver</h3>${seg('saver',[['true','On'],['false','Off']])}<p class="note" style="margin:6px 0 0">30 frames a second and a softer picture.</p><h3 class="sec">Sound</h3>${seg('sound',[['true','On'],['false','Off']])}${CLOUD.panel()}
   <h3 class="sec">Music</h3>${seg('music',[['true','On'],['false','Off']])}<h3 class="sec">Weather</h3>${seg('weather',[['true','On'],['false','Off']])}<h3 class="sec">Physics effects</h3>${seg('phys',[['true','On'],['false','Off']])}<p class="note" style="margin:4px 0 0">Falling debris, dust, smoke and swinging loads. Battery saver turns them off too.</p><h3 class="sec">Help</h3><p style="margin:0"><button class="b alt" data-a="tutagain">Show the tips again</button></p><h3 class="sec">Controls</h3><p class="note" style="margin:0">Touch: one finger moves, two fingers zoom and turn, tap selects.<br>Mouse: drag turns, right-drag moves, wheel zooms, click selects. WASD moves, Q and E turn.</p>
   ${confirmReset?`<h3 class="sec">Erase this company and start over?</h3><p class="note">Everything you built will be gone for good${CLOUD.signedIn()?', including the cloud copy':''}.</p>`:''}`,f:confirmReset?`<button class="b red" data-a="reset">Erase and restart</button><button class="b alt" data-a="noreset">Keep playing</button>`:`<button class="b" data-a="save">Save</button><button class="b alt" data-a="askreset">Reset game</button>`}},
};
/* finished products can be sold to any state straight from the factory, opened or not */
function exportList(g){const q=Math.floor(Math.min(have(g),stockCap()/2)),free=S.orders.length<shipSlots();
 return`<h3 class="sec">Sell to other states</h3><p class="note" style="margin:0 0 8px">${q?`${num(q)} ${GOODS[g].n.toLowerCase()} ready to ship.`:`No ${GOODS[g].n.toLowerCase()} in storage yet.`} ${S.orders.length} of ${shipSlots()} shipments busy.</p>`+
  knownMaps().filter(m=>m!==S.map).map(m=>`<div class="row"><span><b>${MAPS[m].n}</b><br><small class="num">${fmt(sellAt(m,g))} each</small></span><button class="b ${q&&free?'':'off'}" data-a="sellg|${m}|${g}">Ship</button></div>`).join('')}
const LEV=['Easy','Standard','Tough'];
let tradeQty=1;
function contracts(){if(!fleetRate())return`<p style="margin-bottom:12px">Clients only sign with companies that can deliver. Buy a vehicle, train or ship and offers will arrive.</p><button class="b" data-a="lg|Fleet">See vehicles</button>`;
 const c=S.con,on=k=>['truck','train','ship'].filter(m=>S.cargo[m]===k&&(m==='truck'?Object.keys(VEH).some(v=>VEH[v].load&&S.veh[v]):m==='train'?S.trains:shipCount()));let h='';
 if(c){const m=on(c.c),names={truck:'Trucks',train:'Trains',ship:'Ships'};h+=`<div class="box good"><h3>${c.who}</h3><p>${c.q.toLocaleString('en-US')} container${c.q>1?'s':''} of ${CARGO[c.c].n.toLowerCase()} for <b class="num">${fmt(c.pay)}</b></p><i class="bar" style="margin-top:10px"><i data-bar="1"></i></i><div class="st" style="margin-bottom:0"><div style="background:#fff">Delivered${live('con')}</div><div style="background:#fff">Time left${live('cont')}</div></div><p>${live('track')}</p><p>${m.length?`Carrying it now: ${m.map(x=>names[x]).join(', ')}.`:'Nothing in your fleet is carrying this cargo.'}</p><div class="act"><button class="b" data-a="allcargo|${c.c}">Switch whole fleet</button><button class="b alt" data-a="dropcon">Drop</button></div></div><h3 class="sec">Waiting offers</h3>`}
 return h+S.offers.filter(o=>o&&!o.taken).map(o=>`<div class="box"><h3>${o.who}</h3><p>${o.q.toLocaleString('en-US')} container${o.q>1?'s':''} of ${CARGO[o.c].n.toLowerCase()} in ${clock(o.time)}</p><p><b class="num" style="color:var(--go);font-size:19px">${fmt(o.pay)}</b> bonus · ${LEV[o.hard]} · offer ends in <span class="num" data-l="till|${o.id}"></span></p><p class="note" style="margin:4px 0 0">Better off by ${live('net',o.id)} than with today’s cargo. ${live('fit',o.id)}.</p><div class="act">${c?'<button class="b off" data-a="say|Finish or drop your current contract first">One contract at a time</button>':`<button class="b" data-a="take|${o.id}">Accept</button><button class="b alt" data-a="take|${o.id}|1">Accept and switch fleet</button>`}</div></div>`).join('')+'<p class="note">Only deliveries of the named cargo count, and you still earn the normal price for each one. When a contract ends, your fleet goes back to its old cargo.</p>'}
function render(keep=true){document.body.classList.toggle('paneled',!!ui);if(!ui)return;if((ui.v==='bld'||ui.v==='man')&&!S.b[ui.a])return close();if(ui.v==='riv'&&!S.rv[ui.a])return S.b[ui.a]?open('bld',ui.a):close();if(ui.v==='plot'&&!vacant(PLOT[ui.a]))return close();const r=V[ui.v](ui.a),b=$('body'),y=keep?b.scrollTop:0,cx=keep?b.querySelector('.cities,.gantt')?.scrollLeft||0:0,search=keep&&ui.v==='map'?(b.querySelector('#region-search') as HTMLInputElement|null):null,searchText=search?.value||'',searchFocus=!!search&&document.activeElement===search,searchStart=searchFocus?search!.selectionStart:null;$('ph').textContent=r.t;$('ps').innerHTML=r.s;b.innerHTML=r.h;$('foot').innerHTML=r.f||'';if(keep&&ui.v==='map'&&searchText){const field=(b.querySelector('#region-search') as HTMLInputElement|null);if(field){field.value=searchText;field.dispatchEvent(new Event('input',{bubbles:true}));if(searchFocus){field.focus({preventScroll:true});if(searchStart!==null)field.setSelectionRange(searchStart,searchStart)}}}b.scrollTop=y;if(ui.v==='trade')b.scrollLeft=0;$('panel').hidden=false;const strip=b.querySelector('.cities,.gantt');if(strip)strip.scrollLeft=cx;$('panel').classList.toggle('short',['bld','man','dist','riv','ev','co','away','menu'].includes(ui.v));for(const n of Array.from($('nav').children as HTMLCollectionOf<HTMLElement>))n.setAttribute('aria-pressed',String(n.dataset.a==='open|'+(ui.v==='logi'?'biz':ui.v)));$('goal').hidden=true;refreshLive();frameInset()}
function refreshLive(){for(const e of document.querySelectorAll<HTMLElement>('#panel [data-stk]'))e.style.width=Math.min(100,have(e.dataset.stk)/stockCap()*100)+'%';for(const e of document.querySelectorAll<HTMLElement>('#panel [data-fill]')){const m=S.space.m;e.style.width=m?Math.min(100,100-(m.ready-S.t)/LOADING*100)+'%':'0'}const lb=$('golaunch');if(lb)lb.classList.toggle('off',!S.space.m||S.space.m.ready>S.t);for(const e of document.querySelectorAll<HTMLElement>('#panel [data-bar]'))e.style.width=(S.con?Math.min(100,S.con.got/S.con.q*100):0)+'%';for(const e of document.querySelectorAll<HTMLElement>('#panel [data-l]')){const[k,a]=e.dataset.l.split('|'),v=LIVE[k](a);if(e.textContent!==v)e.textContent=v}for(const e of document.querySelectorAll<HTMLElement>('#panel [data-c]'))e.classList.toggle('off',S.cash<+e.dataset.c)}
function frameInset(){const m=innerWidth<=760,o=!!ui;insetT=o&&m?Math.min($('panel').offsetHeight,innerHeight*.58)*.9:0;insetXT=o&&!m?402:0}
function open(v,a,k){if(ui&&ui.v==='away'&&v!=='away')report=null;unplace();confirmReset=false;confirmSell=null;ui={v,a,k};if(sliding){sliding.cancel();sliding=null}$('panel').classList.remove('full','map-peek');$('panel').style.transform='';select(v==='plot'||v==='bld'||v==='man'||v==='riv'?a:v==='hq'&&S.map===1?PLOTS[1].find(p=>p.zone==='H').id:null);render(false);arrows();if(v==='board'){const m=($('body') as HTMLElement).querySelector<HTMLElement>('.me');if(m)$('body').scrollTop=Math.max(0,m.offsetTop-$('body').offsetTop-120)}}
function close(){if(ui&&ui.v==='away')report=null;ui=null;document.body.classList.remove('paneled');hidePanel();arrows();select(null);for(const n of Array.from($('nav').children as HTMLCollectionOf<HTMLElement>))n.setAttribute('aria-pressed','false');frameInset();goalUI()}
/* the upgrade arrow shows only over the building that is open, so it does not hide the city */
function arrows(){for(const id in W.plots){const e=W.plots[id];if(e.arrow)e.arrow.visible=!!ui&&(ui.v==='bld'||ui.v==='man')&&ui.a===id&&!!S.b[id]&&!S.b[id].done&&S.b[id].l<5&&upCost(id)<=S.cash}}
/* on phones the sheet slides out, and can be dragged by its title bar: up for full height, down to close */
let sliding:Animation=null;
function hidePanel(){const p=$('panel') as HTMLElement;if(p.hidden)return;if(innerWidth>760||matchMedia('(prefers-reduced-motion:reduce)').matches){p.hidden=true;return}
 sliding=p.animate([{transform:p.style.transform||'none'},{transform:'translateY(100%)'}],{duration:170,easing:'ease-in'});sliding.onfinish=()=>{p.style.transform='';if(!ui)p.hidden=true}}
{const p=$('panel') as HTMLElement,h=p.querySelector('header') as HTMLElement;let y0:number=null,dy=0,activePointer:number=null;
 h.addEventListener('pointerdown',e=>{
   if(innerWidth>760||!e.isPrimary||(e.target as HTMLElement).closest('button, input, a')||activePointer!==null)return;
   activePointer=e.pointerId;y0=e.clientY;dy=0;p.classList.add('dragging');
   try{h.setPointerCapture(e.pointerId)}catch{}
 });
 h.addEventListener('pointermove',e=>{
   if(y0===null||e.pointerId!==activePointer)return;
   dy=e.clientY-y0;p.style.transform=`translateY(${dy>0?Math.min(dy,innerHeight*.45):dy/6}px)`;
 });
 const finish=(e:PointerEvent,cancelled:boolean)=>{
   if(y0===null||e.pointerId!==activePointer)return;
   y0=null;activePointer=null;p.classList.remove('dragging');
   p.style.transform='';
   if(!cancelled){
     if(dy>85){if(p.classList.contains('full'))p.classList.remove('full');else return close()}
     else if(dy<-50)p.classList.add('full');
   }
   dy=0;setTimeout(frameInset,240);
 };
 h.addEventListener('pointerup',e=>finish(e,false));
 h.addEventListener('pointercancel',e=>finish(e,true));
 h.addEventListener('lostpointercapture',e=>finish(e,true));
 }
function unplace(){placing=null;highlight(null);$('place').hidden=true;goalUI()}
function startPlace(k){if(lockWhy(k)){toast(lockWhy(k),'bad');return open('hq')}
 const okOn=m=>S.maps.includes(m)&&PLOTS[m].some(p=>vacant(p)&&plotOpen(p)&&fits(k,p));if(!okOn(S.map)){const m=S.maps.find(okOn);if(!m){const d=Object.keys(DIST).find(d=>!S.dist.includes(d)&&PLOTS[1].some(p=>p.d===d&&fits(k,p)));if(d){if(S.map!==1)sail(1);return visitDist(d)}toast('No free plot for this. Unlock the next island.','bad');return open('map')}sail(m)}
 close();placing=k;highlight(k);$('pt').textContent=`Tap a green plot for your ${KINDS[k].n.toLowerCase()}`;$('place').hidden=false;$('goal').hidden=true;
 const l=PLOTS[S.map].filter(p=>vacant(p)&&plotOpen(p)&&fits(k,p)).sort((a,b)=>Math.hypot(a.x-C.tx,a.z-C.tz)-Math.hypot(b.x-C.tx,b.z-C.tz));if(l[0])goTo(l[0].x,l[0].z,Math.min(C.td,innerWidth<innerHeight?150:120))}
function visitDist(d){const l=PLOTS[1].filter(p=>p.d===d),x=l.reduce((a,p)=>a+p.x,0)/l.length,z=l.reduce((a,p)=>a+p.z,0)/l.length;goTo(x,z,150);open('dist',d)}
function visit(id){if(id==='hq'){if(S.map!==1)sail(1);const p=PLOTS[1].find(p=>p.zone==='H');close();goTo(p.x,p.z,S.hq>1?190:100);if(S.hq>1){C.tpit=.72;C.tyaw=-.5}return}const p=PLOT[id];if(S.map!==p.map)sail(p.map);goTo(p.x,p.z,85);open('bld',id)}
function home(){const start=S.map===1&&nBiz()<4;goTo(start?-W.hw+82:0,start?-W.hd+122:0,innerWidth<innerHeight?170:135);if(S.map!==1)C.td=innerWidth<innerHeight?230:180}
function sail(m){S.map=m;select(null);highlight(null);loadMap(m);home();C.d=C.td*1.6;C.x=C.tx;C.z=C.tz+60;toast('Welcome to '+MAPS[m].n,'good');save()}

/* every button on the page goes through here */
const rebuilt=ids=>{let port=0;for(const id of ids)if(PLOT[id].map===S.map){buildPlot(id,true);port|=+(S.b[id].k==='port')}if(port)cranes()};
const setFleet=c=>{for(const m in S.cargo)S.cargo[m]=c;buildUnits()};
const short=c=>{toast(`You need ${fmt(c-S.cash)} more`,'bad');sfx.no()};
const spend=(ok,cost,f)=>{if(ok){f();save()}else if(cost>S.cash)short(cost);else sfx.no();render()};
const celebrate=(id,m)=>{buildPlot(id,true);const p=PLOT[id];pop(new THREE.Vector3(p.x,8,p.z),m)};
const ACT={
 open:(v,a)=>{sfx.tap();if(ui&&ui.v===v&&ui.a===(a||undefined))return close();open(v,a||undefined)},close:()=>{sfx.tap();close()},pick:k=>{sfx.tap();ui.k=k;render(ui.v==='plot')},say:m=>{toast(m,'bad');sfx.no()},
 goal:()=>{const g=GOALS[S.goal];if(!g)return;const[a,b]=(g[3] as string).split(':');sfx.tap();a==='place'?startPlace(b):a==='space'?ACT.gospace():a==='dist'?(S.map!==1&&sail(1),visitDist(b)):open(a)},
 place:k=>{sfx.tap();startPlace(k)},noplot:k=>{sfx.tap();startPlace(k)},unplace:()=>{sfx.tap();unplace()},
 buy:(id,k)=>{const c=priceOf(k,PLOT[id].map);if(A.buy(id,k)){sfx.coin();celebrate(id,'−'+fmt(c));toast(`Building ${KINDS[k].n.toLowerCase()}: ready in ${dur(buildTime(c))}`,'good');save();open('bld',id)}else if(c>S.cash)short(c);else{toast(freeBuilders()?'That lot is not available':'All builders are busy','bad');sfx.no();render()}},
 up:id=>{const c=upCost(id);spend(A.up(id),c,()=>{sfx.up();if(PLOT[id].map===S.map)celebrate(id,'Upgrading');toast(`Upgrade started: ready in ${dur(buildTime(c))}`,'good')})},
 asksell:id=>{if(!A.canSell(id)){toast('Its vehicles, trains or ships still need this building','bad');return sfx.no()}confirmSell=id;sfx.tap();render()},
 sell:id=>{const v=A.sellPrice(id);if(A.sell(id)){sfx.coin();collapse(id);toast('Sold for '+fmt(v),'good');buildPlot(id,false);cranes();save();close()}},
 mgr:id=>{const c=mgrCost(id);spend(A.mgr(id),c,()=>{sfx.up();toast('Manager hired','good')})},pricelab:(id,mode)=>{if(!S.b[id]||KINDS[S.b[id].k]?.cat!=='Commercial'||!['value','standard','premium'].includes(mode))return;pricingLab[id]=mode;render()},promo:id=>{if(A.promo(id)){sfx.up();toast('Promotion running: double income','good')}else{toast('The next promotion isn’t ready yet','bad');sfx.no()}render()},
 bulk:()=>{const p=[...new Set(A.bulk())];if(!p.length){toast('No upgrade fits your cash right now','bad');return sfx.no()}sfx.up();rebuilt(p);toast(`${p.length} upgrade${p.length>1?'s':''} started`,'good');save();render()},hireall:()=>{const n=A.hireAll();if(!n){toast('No manager to hire right now','bad');return sfx.no()}sfx.up();toast(`${n} manager${n>1?'s':''} hired`,'good');save();render()},
 auto:v=>{S.auto.on=v==='true';sfx.tap();if(S.auto.on&&!managed().length)toast('Hire at least one manager for this to work','bad');save();render()},keep:v=>{S.auto.keep=+v;sfx.tap();save();render()},
 con:()=>{sfx.tap();open('logi',undefined,'Contracts')},take:(id,sw)=>{if(!A.take(id)){sfx.no();return render()}sfx.coin();if(sw)setFleet(S.con.c);toast('Contract signed. The clock is running.','good');save();render(false)},allcargo:c=>{sfx.tap();setFleet(c);toast('Whole fleet switched to '+CARGO[c].n.toLowerCase(),'good');save();render()},dropcon:()=>{const c=S.con;S.con=null;cargoBack(c);buildUnits();sfx.tap();save();render(false)},
 war:id=>{const c=warCost(id);spend(A.war(id),c,()=>{sfx.up();toast('Price war started. Results in 45 seconds.','good')})},buyout:id=>{const c=rvPrice(id),n=S.rv[id]&&S.rv[id].r;if(A.buyout(id)){sfx.big();if(PLOT[id].map===S.map)celebrate(id,'Yours');toast('You bought out '+n,'good');save();open('bld',id)}else{if(c>S.cash)short(c);render()}},
 acquire:n=>{const c=coPrice(n),g=A.acquire(n);if(g){sfx.big();rebuilt(g);toast(`${n} now belongs to ${S.name}`,'good');save();open('co',n)}else if(c>S.cash)short(c)},visitriv:id=>{sfx.tap();const p=PLOT[id];if(S.map!==p.map)sail(p.map);goTo(p.x,p.z,95);open('riv',id)},
 gospace:()=>{sfx.tap();if(S.hq<4)return open('space');if(S.map!==5)sail(5);close();goTo(4,PADZ-22,innerWidth<innerHeight?250:165);C.tpit=.5;C.tyaw=.5;open("space")},
 pad:()=>{const p=PADS[S.space.built];if(!p)return;spend(A.pad(),p.cost,()=>{sfx.big();buildPad();toast(p.n+' built','good')})},load:k=>{const c=missionCost(k);spend(A.load(k),c,()=>{sfx.coin();buildPad();toast('Loading the rocket','good')});$('body').scrollTop=0},
 golaunch:()=>{const m=S.space.m;if(!m||m.ready>S.t){toast('The rocket is still loading','bad');return sfx.no()}if(S.map!==5)sail(5);close();m.land=landing();save();launchT=0;lastCount=11;$('play').hidden=true;$('pops').hidden=true;$('toast').hidden=true;$('toast').textContent='';$('launch').hidden=false},skip:()=>endLaunch(),
 fix:()=>{const c=S.ev?S.ev.cost:0;if(A.fixEv()){sfx.up();toast('Problem solved. Business is back to normal.','good');save();close()}else if(S.ev)short(c);else render()},
 dockup:()=>{const n=DOCKS[S.dock];if(n)spend(dockUp(),n.cost,()=>{sfx.big();buildDock();cranes();buildUnits();toast(`Dock upgraded: ${n.n}`,'good')})},veh:k=>spend(A.veh(k),VEH[k].cost,()=>{sfx.coin();buildUnits();toast(VEH[k].n+' on the road','good')}),train:()=>spend(A.train(),TRAIN.cost,()=>{sfx.coin();buildUnits();toast('Cargo train in service','good')}),ship:k=>spend(A.ship(k),SHIPS[k].cost,()=>{sfx.coin();buildUnits();toast(SHIPS[k].n+' under way','good')}),
 fleet:m=>{sfx.tap();fleetOpen=fleetOpen===m?'':m;cargoPick=false;render()},cargopick:()=>{sfx.tap();cargoPick=!cargoPick;render()},lg:k=>{sfx.tap();open('logi',undefined,k)},
 fill:(m,k)=>{const h=haulOf(m,k);let n=fillCount(m,k),got=0;while(n-->0&&(m==='truck'?A.veh(k):m==='train'?A.train():A.ship(k)))got++;if(!got)return sfx.no();sfx.coin();buildUnits();save();toast(`Bought ${got} × ${h[1].n.toLowerCase()}`,'good');render()},
 cargo:(m,k)=>{cargoPick=false;S.cargo[m]=k;sfx.tap();buildUnits();render()},
 undist:d=>{if(A.dist(d)){sfx.big();for(const p of PLOTS[1])if(p.d===d&&S.map===1&&p.zone!=='H')buildPlot(p.id,false);if(S.map===1)curtains();toast(DIST[d].n+' is open','good');save();if(ui&&ui.v==='dist')close();else render()}else short(DIST[d].cost)},
 unmap:m=>{m=+m;if(A.map(m)){sfx.big();close();sail(m)}else short(MAPS[m].cost)},sail:m=>{sfx.tap();close();sail(+m)},visit:id=>{sfx.tap();visit(id)},
 hqup:()=>{const c=HQS[Math.min(4,S.hq+1)].cost;if(A.hq()){sfx.big();hqUpgradeCelebration(HQS[S.hq].n);const p=PLOTS[1].find(p=>p.zone==='H');if(S.map!==1){sail(1)}else buildPlot(p.id,true);if(S.hq===2&&!S.dist.includes('C'))0;save();visit('hq');toast(`${HQS[S.hq].n} built. Unlocked: ${HQS[S.hq].un}`,'good')}else short(c)},
 city:m=>{sfx.tap();ui.a=m;render()},qty:v=>{sfx.tap();tradeQty=+v;render()},sellg:(m,g,f)=>{const q=sendGoods(+m,g,+f||1);if(q){sfx.coin();toast(`${num(q)} ${GOODS[g].n.toLowerCase()} sent to ${MAPS[m].n}`,'good');save()}else{toast(S.orders.length>=shipSlots()?'All shipments are busy':'Nothing to sell yet','bad');sfx.no()}render()},
 buyg:(m,g,f)=>{const q=buyGoods(+m,g,+f||1);if(q){sfx.tap();toast(`Bought ${num(q)} ${GOODS[g].n.toLowerCase()}`,'good');save()}else{toast(have(g)>=stockCap()?'Storage is full':'Not enough cash','bad');sfx.no()}render()},
 asell:g=>{sfx.tap();S.autoSell[g]=!S.autoSell[g];save();render()},abuy:g=>{sfx.tap();S.autoBuy[g]=!S.autoBuy[g];save();render()},
 set:(k,v)=>{S.set[k]=v==='true'?true:v==='false'?false:v;sfx.tap();if(k==='hi'||k==='saver'||k==='autoq'){applyQuality();resize()}save();render()},save:()=>{sfx.tap();save(true)},askreset:()=>{confirmReset=true;render();$('body').scrollTop=1e5},noreset:()=>{confirmReset=false;render()},
 csign:()=>CLOUD.signIn(),csignout:()=>{CLOUD.signOut();render()},cuse:w=>CLOUD.use(w),crecovery:()=>CLOUD.recoveryPanel(),
 reset:async()=>{if(!await CLOUD.wipe()){toast('Cloud reset failed. Company kept.','bad');return}const keep=S.set;S=fresh();S.set=keep;units=[];confirmReset=false;close();showcase();home();playing=false;$('play').hidden=true;showStart()}};
document.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLElement>('[data-a]');if(!b||(!ui&&b.closest('#panel')))return;/* a sheet that is sliding away takes no more taps */const[f,...a]=b.dataset.a.split('|');ACT[f](...a)});
document.addEventListener('change',e=>{const t=e.target as HTMLInputElement;if(t.id==='cn'){S.name=t.value.trim()||'My Company';save();hud();if(S.map===1)buildPlot(PLOTS[1].find(p=>p.zone==='H').id,false)}});

/* taps on the world */
function tapWorld(x,y){if(launchT>=0||visiting)return;const h=hit(x,y);if(h&&h.space){sfx.tap();return ACT.gospace()}if(!h){if(placing)return;return close()}if(h.isle){sfx.tap();return open('map')}if(h.ferry){sfx.tap();return open('map')}if(h.quay){sfx.tap();fleetOpen='ship';cargoPick=false;return open('logi',undefined,'Fleet')}
 if(h.dist)return ACT_dist(h.dist);const p=PLOT[h.plot],b=S.b[p.id];sfx.tap();if(p.zone==='H'){close();return open('hq')}if(!plotOpen(p))return ACT_dist(p.d);const k=placing;if(b){open('bld',p.id)}else if(S.rv[p.id]){open('riv',p.id)}else{open('plot',p.id,k&&fits(k,p)?k:undefined)}goTo(p.x,p.z,Math.min(C.td,innerWidth<innerHeight?130:110))}
const ACT_dist=d=>{sfx.tap();visitDist(d)};
const cv=$('view'),ptr=new Map;let moved=0,btnN=0,pinch=null;
const perPx=()=>2*C.td*Math.tan(cam.fov*Math.PI/360)/innerHeight;
cv.addEventListener('pointerdown',e=>{if(!playing&&!visiting)return;document.activeElement&&(document.activeElement as HTMLElement).blur();try{cv.setPointerCapture(e.pointerId)}catch{}ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ptr.size===1){moved=0;btnN=e.button}else moved=99;pinch=null});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;if(ptr.size===1){moved+=Math.abs(dx)+Math.abs(dy);if(moved<7)return;if(GL.on)return globeDrag(dx,dy);const k=perPx();if(e.pointerType==='mouse'&&btnN===0&&!e.shiftKey){C.tyaw-=dx*.006;C.tpit+=dy*.004;camLimits()}else pan(-dx*k,-dy*k/Math.sin(C.pit))}
 else if(ptr.size===2){const[a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y),an=Math.atan2(a.y-b.y,a.x-b.x),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;if(GL.on){if(pinch)GL.td*=pinch.d/Math.max(20,d);pinch={d,an,mx,my};return}if(pinch){C.td*=pinch.d/Math.max(20,d);let r=an-pinch.an;r=Math.atan2(Math.sin(r),Math.cos(r));C.tyaw+=r;const k=perPx();pan(-(mx-pinch.mx)*k,-(my-pinch.my)*k/Math.sin(C.pit))}pinch={d,an,mx,my}}});
const lift=e=>{const had=ptr.delete(e.pointerId);if(ptr.size<2)pinch=null;if(e.type==='pointerup'&&had&&!ptr.size&&moved<7&&btnN===0)(GL.on?globeTap:tapWorld)(e.clientX,e.clientY)};cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);
cv.addEventListener('contextmenu',e=>e.preventDefault());cv.addEventListener('wheel',e=>{e.preventDefault();if(GL.on){GL.td*=Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0022);return}C.td*=Math.exp(Math.max(-60,Math.min(60,e.deltaY*(e.deltaMode?18:1)))*.0022);camLimits()},{passive:false});
const keys={};addEventListener('keydown',e=>{if(launchT>=0)return;if((e.target as HTMLElement).matches?.('input'))return;if(e.key==='Escape'){placing?unplace():close()}if(!e.ctrlKey&&!e.metaKey)keys[e.code]=1});addEventListener('keyup',e=>delete keys[e.code]);addEventListener('blur',()=>{for(const k in keys)delete keys[k]});
function stepKeys(dt){if(GL.on)return;const on=(...k)=>k.some(c=>keys[c])?1:0,v=C.td*.75*dt,x=on('KeyD','ArrowRight')-on('KeyA','ArrowLeft'),z=on('KeyS','ArrowDown')-on('KeyW','ArrowUp');if(x||z)pan(x*v,z*v);C.tyaw+=(on('KeyQ')-on('KeyE'))*dt*1.6}

/* the countdown and lift-off: ten seconds of counting, nine of flight */
let lastCount=11,boom=false;
function rumble(){if(!S.set.sound||!ac)return;const n=ac.sampleRate*9,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let v=0;for(let i=0;i<n;i++){v=(v+(Math.random()*2-1)*.06)*.985;d[i]=v*Math.min(1,i/ac.sampleRate)*(1-i/n)}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=.7;s.connect(g).connect(ac.destination);s.start()}
function stepLaunch(dt){if(launchT<0)return;const before=launchT;launchT+=dt;const c=Math.max(0,Math.ceil(10-launchT));if(c!==lastCount&&c>0){lastCount=c;beep(c<4?880:440,.15,.07,'square')}if(before<8.6&&launchT>=8.6)rumble();const w=flightWords(),f=telemetry();put('lc',w[0]);put('ls',w[1]);put('tt',f.t);put('ta',(f.km<100?f.km.toFixed(1):Math.round(f.km))+' km');put('tv',Math.round(f.v).toLocaleString('en-US')+' km/h');put('tg',ORBITS[S.space.m.k].km+' km');$('tb').style.width=Math.min(100,launchT/LAUNCH_END*100)+'%';if(launchT>=LAUNCH_END)endLaunch()}
function endLaunch(){if(launchT<0)return;launchT=-1;orbitEnd();cam.fov=32;cam.updateProjectionMatrix();$('launch').hidden=true;$('play').hidden=false;$('pops').hidden=false;$('toast').hidden=false;const k=A.orbit();if(k){sfx.big();toast(`${SATS[k].n} is in orbit: ${SATS[k].t}`,'good');toast(S.space.re?`${S.space.re===2?'Both boosters':'One booster'} landed: the next launch is ${S.space.re*10}% cheaper`:'Both boosters were lost',S.space.re?'good':'bad');save()}buildPad();goTo(4,PADZ-22,innerWidth<innerHeight?250:165);C.tpit=.5;C.tyaw=.5;open("space")}
/* never redraw a list while a finger is down on it, or the tap is lost */
let held=false,stale=false;const redraw=()=>{if(held)stale=true;else render()};addEventListener('pointerdown',()=>held=true,true);for(const k of['pointerup','pointercancel'])addEventListener(k,()=>setTimeout(()=>{held=false;if(stale){stale=false;render()}},60),true);
/* heads-up display and goals */
const put=(id,v)=>{const e=$(id);if(e.textContent!==String(v))e.textContent=v};
function hud(){put('co',S.name);put('lv',level());put('nw',fmt(netWorth()));put('rk','#'+rank());put('ca',S.cash<1e6?'$'+Math.floor(S.cash).toLocaleString('en-US'):fmt(S.cash));put('in','+'+fmt(bizIncome()+logiIncome())+'/sec')}
function chips(){const off=!!ui||!!placing;$('stack').hidden=off;const e=S.ev&&S.ev.end>S.t?S.ev:null,c=S.con;$('evc').hidden=!e;$('coc').hidden=!c;if(e){put('evn',EVENTS[e.k].n);put('evt',clock(e.end-S.t));$('evc').className='chip '+(EVENTS[e.k].good?'good':'bad')}if(c){put('con',`${CARGO[c.c].n} ${LIVE.con()}`);put('cot',clock(c.end-S.t));$('cob').style.width=Math.min(100,c.got/c.q*100)+'%'}}
function goalUI(){chips();const g=GOALS[S.goal];$('goal').hidden=!g||!!ui||!!placing;if(g)put('gt',g[0])}
function goals(){let g;while((g=GOALS[S.goal])&&g[1]()){S.goal++;S.cash+=g[2];S.earned+=g[2];sfx.up();toast(g[3]==='board'?'You are the number 1 global tycoon':`Goal done: ${g[0].charAt(0).toLowerCase()+g[0].slice(1)}. +${fmt(g[2])}`,'good');goalUI()}}

/* behind the title: a grown city, shown before a new company starts */
/* R2D-B: transient UI-only HQ construction reveal; never persisted to Cloud Save. */
let hqUpgradeVfxTimer: ReturnType<typeof setTimeout> | undefined;
function hqUpgradeCelebration(name: string) {
  const old = document.getElementById('hq-upgrade-vfx');
  if (old) old.remove();
  if (hqUpgradeVfxTimer !== undefined) clearTimeout(hqUpgradeVfxTimer);
  const layer = document.createElement('div');
  layer.id = 'hq-upgrade-vfx';
  layer.className = 'hq-upgrade-vfx';
  layer.setAttribute('role', 'status');
  layer.setAttribute('aria-live', 'polite');
  layer.innerHTML = '<span class="hq-vfx-construction" aria-hidden="true"></span><span class="hq-vfx-sweep" aria-hidden="true"></span><span class="hq-vfx-title"></span>';
  const title = layer.querySelector('.hq-vfx-title');
  if (title) title.textContent = name + ' unlocked';
  document.body.appendChild(layer);
  hqUpgradeVfxTimer = setTimeout(() => { layer.remove(); hqUpgradeVfxTimer = undefined; }, 2800);
}

function showcase(){const real=S;S=fresh();S.hq=2;S.dist=Object.keys(DIST);const st=['shop1','shop2','shop3','off1','off2'];PLOTS[1].forEach((p,i)=>{const o=p.size===1&&p.zone==='C'?[st[i*3%5]]:Object.keys(KINDS).filter(k=>fits(k,p));if(o.length)S.b[p.id]={k:o[i%o.length],l:1+i*2%5,v:0}});S.veh={van:2,box:2,semi:2,cont:2,exec:0};S.trains=1;S.ships.freight=1;loadMap(1);S=real}
let gameBooted=false;
function cloudAccountChanged(){
 playing=false;S=fresh();if(!gameBooted)return;
 close();$('play').hidden=true;showcase();home();showStart();
}
function acceptCloudState(d:any){
 const parsed=readSave(d);if(!parsed)return false;
 S=parsed;
 if(gameBooted){if(playing){close();loadMap(S.map);hud();goalUI();}else loadMap(S.map);home();showStart();}
 return true;
}
function showStart(){
 const back=!!S.started,ok=CLOUD.canPlay();
 const setHome=(id:string,value:string)=>{const el=$(id);if(el)el.textContent=value};
 $('start').hidden=false;$('sl').hidden=back;
 $('sb').hidden=false;$('sb').disabled=!ok;
 $('sb').textContent=!ok?'SIGN IN TO CLOUD':back?'CONTINUE EMPIRE':'START CLOUD COMPANY';
 const sync=$('home-sync');
 if(sync){sync.textContent=ok?'CLOUD VERIFIED':CLOUD.userId()?'CLOUD UNAVAILABLE':'SIGN IN REQUIRED';sync.dataset.state=ok?'synced':'error'}
 const retry=$('home-retry');
 if(retry)retry.hidden=ok||!CLOUD.userId()||!CLOUD.statusText()||!/unavailable|failed|invalid|could not/i.test(CLOUD.statusText());
 // Never expose a local or showcase company as a verified Cloud Save.
 setHome('home-name',ok&&back?S.name:ok?'New Company':'Awaiting verified Cloud Save');
 setHome('home-level',ok&&back?String(level()):'—');
 setHome('home-worth',ok&&back?fmt(netWorth()):'—');
 setHome('home-builders',ok&&back?String(WALLET?.builderSlots||1)+'/5':'—');
 $('sm').textContent=!ok?(CLOUD.userId()&&CLOUD.statusText()?CLOUD.statusText():'Cloud-only game: sign in and load your verified save before playing.'):back?'Your verified company is ready. Progress is saved to Supabase Cloud.':'Create your company. Play starts only after Cloud confirms the first save.';
}
$('home-retry').addEventListener('click',()=>{
 if(!CLOUD.retryLoad())return;
 $('home-retry').hidden=true;
 $('sm').textContent='Retrying verified Cloud company load…';
});
$('sf').addEventListener('submit',async e=>{
 e.preventDefault();if(!CLOUD.canPlay()){CLOUD.signIn();return}
 if($('sb').disabled)return;
 $('sb').disabled=true;
 const freshCompany=!S.started;
 if(freshCompany){S.name=$('sn').value.trim()||'My Company';S.started=true;loadMap(1)}
 $('sn').blur();
 // A brand new company must be acknowledged by Supabase before gameplay starts.
 if(freshCompany){const ok=await CLOUD.saveNow();if(!ok){showStart();return}}
 $('start').hidden=true;$('play').hidden=false;playing=true;sfx.big();hud();goalUI();home();
 if(!freshCompany)save();
 if(report&&report.biz+report.logi>0)open('away');
});

/* contracts, events and automatic upgrades, checked five times a second */
let autoT=0;
function econ(){const cargoWas=JSON.stringify(S.cargo);const had=S.offers.map(o=>o&&o.id).join(),c=S.con,r=stepContracts();if(JSON.stringify(S.cargo)!==cargoWas)buildUnits();if(r==='won'){sfx.big();toast(`Contract complete: +${fmt(c.pay)} from ${c.who}`,'good');save()}if(r==='lost'){sfx.no();toast(`${c.who} ran out of patience. No bonus this time.`,'bad')}
 if(ui&&(ui.v==='logi'||ui.v==='biz')&&(r||had!==S.offers.map(o=>o&&o.id).join()))redraw();
 for(const[m,id,c]of stepRivals(ui&&ui.v==='plot'?ui.a:null)){toast(m,c);if(PLOT[id].map===S.map){buildPlot(id,true);if(placing)highlight(placing)}if(ui&&['riv','bld'].includes(ui.v))redraw()}
 const e=stepEvents();if(e){if(e==='end'){if(ui&&ui.v==='ev')close()}else{EVENTS[e].good?sfx.up():sfx.no();toast(EVENTS[e].n+'. '+EVENTS[e].d,EVENTS[e].good?'good':'bad')}if(ui&&['biz','bld'].includes(ui.v))redraw()}
 if(S.t-autoT>2.5||S.t<autoT){autoT=S.t;const id=A.auto();if(id){if(PLOT[id].map===S.map){rebuilt([id]);const p=PLOT[id];pop(new THREE.Vector3(p.x,8,p.z),'Level '+S.b[id].l)}if(ui&&(ui.v==='biz'||ui.a===id))redraw()}}}

/* Development-only GPU diagnostics. Enable via ?renderStats=1; never saved or sent to Cloud. */
const renderStatsEnabled=typeof location!=='undefined'&&new URLSearchParams(location.search).get('renderStats')==='1';
let renderStatsElement:HTMLElement|null=null,renderStatsElapsed=0,renderStatsFrames=0;
function renderStatsSample(dt:number){
 if(!renderStatsEnabled||webglContextLost||!R)return;
 renderStatsFrames++;
 renderStatsElapsed+=Math.max(0,Math.min(.25,dt));
 if(renderStatsElapsed<1)return;
 if(!renderStatsElement){
  renderStatsElement=document.createElement('output');
  renderStatsElement.id='render-stats';
  renderStatsElement.setAttribute('aria-label','Graphics performance diagnostics');
  renderStatsElement.style.cssText='position:fixed;top:8px;left:8px;z-index:99;pointer-events:none;white-space:pre;background:#09131dd9;color:#e9f4ff;padding:8px 10px;border-radius:7px;font:12px/1.45 monospace;max-width:calc(100vw - 20px)';
  document.body.appendChild(renderStatsElement);
 }
 const m=R.info.memory,r=R.info.render;
 renderStatsElement.textContent='Render diagnostics · '+(renderStatsFrames/renderStatsElapsed).toFixed(0)+' FPS'
  +' | DPR '+R.getPixelRatio().toFixed(2)
  +' | Draw '+r.calls+' | Tri '+r.triangles
  +' | Geo '+m.geometries+' | Tex '+m.textures;
 renderStatsFrames=0;renderStatsElapsed=0;
}

let last=0,acc=0,acc1=0,accS=0,accP=0;
function frame(now){requestAnimationFrame(frame);
 if(webglContextLost){last=now;return} // Wait for WebGL recovery; never render to a lost GPU context.
 if(S.set.saver&&now-last<1000/30-4)return;
 step(Math.min(3600*24,(now-last)/1e3));last=now}
function step(real){const dt=Math.min(.1,real);if(playing){HOOKS.forEach(h=>h(dt));if(real>5){if(launchT>=0)endLaunch();const keep=report,v=awayPay(real);if(real>=60&&v>0){save();open('away')}else report=keep}else{tick(real,(u,v)=>{const at=payAt(u);pop(at,'+'+fmt(v));coinBurst(at)});for(const o of stepOrders(real)){sfx.coin();toast(`${MAPS[o.m].n} paid ${fmt(o.pay)} for ${GOODS[o.g].n.toLowerCase()}`,'good');save()}}}
 watchSpeed(real);stepLaunch(dt);stepKeys(dt);if(!playing)C.tyaw+=dt*.04;stepCam(dt);stepJolt(dt);animate(dt);stepPops(dt);if(inOrbit())orbitStep(dt);else if(GL.on){globeStep(dt);if(GL.on)globeRender();else R.render(scene,cam)}else R.render(scene,cam);
 renderStatsSample(real);
 if(!playing)return;acc+=real;acc1+=real;accS+=real;accP+=real;
 if(acc>.2){acc=0;hud();goals();econ();chips();if(ui)refreshLive()}
 if(accP>1.1){accP=0;const l=Object.keys(S.b).filter(i=>PLOT[i].map===S.map);const earn=l.filter(i=>!isFactory(S.b[i].k)&&incOf(i)>0);if(earn.length){const id=earn[Math.random()*earn.length|0],e=W.plots[id];pop(new THREE.Vector3(e.p.x,e.top+1,e.p.z),'+'+fmt(incOf(id)))}}
 if(acc1>1){acc1=0;if(ui&&ui.v==='trade')redraw();arrows();if(ui&&ui.v==='board')redraw()}
 if(accS>10){accS=0;save()}
 }
addEventListener('resize',()=>{resize();frameInset()});
const leave=()=>{if(playing){save();CLOUD.push(true)}};addEventListener('pagehide',leave);document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});

async function boot(data){/* every script must have run before the first frame */if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true}));try{initWorld(cv)}catch(e){console.error(e);$('sm').textContent='This game needs WebGL, and this browser has it turned off or doesn’t support it.';return}
 try{await Promise.race([document.fonts.load('800 40px Lexend'),new Promise(r=>setTimeout(r,1500))])}catch{}
 const d=readSave(data);if(d)S=d;/* saves from before the server clock */if(S.started&&!S.seen)S.seen=S.saved;if(S.started)away();thumbs();applyQuality();S.started?loadMap(S.map):showcase();home();Object.assign(C,{x:C.tx,z:C.tz,d:C.td*1.5});gameBooted=true;showStart();last=performance.now();requestAnimationFrame(frame)}
const hot=window.claude&&window.claude.hot;hot&&hot.snapshot&&hot.snapshot(()=>S);hot&&hot.ready?hot.ready(boot):boot(hot&&hot.data);
