/* ---------- SINKS: screens for the places spare cash can go ---------- */
const tabbar=(list:string[],tab:string)=>`<div class="tabs">${list.map(x=>`<button data-a="pick|${x}" aria-pressed="${x===tab}">${x}</button>`).join('')}</div>`;
const card=(title:string,side:string,text:string,act:string)=>`<div class="good"><div class="top"><h3>${title}</h3><b class="num">${side}</b></div><p>${text}</p>${act}</div>`;
const spark=(h:number[])=>{if(!h||h.length<2)return'';const lo=Math.min(...h),hi=Math.max(...h),r=hi-lo||1;return`<svg viewBox="0 0 300 40" preserveAspectRatio="none" style="width:100%;height:36px" aria-hidden="true"><polyline points="${h.map((v,i)=>`${(i/(h.length-1)*300).toFixed(1)},${(37-(v-lo)/r*34).toFixed(1)}`).join(' ')}" fill="none" stroke="${h[h.length-1]>=h[0]?'#0b7d47':'#d1431b'}" stroke-width="2"/></svg>`};
const pl=(k:string)=>{const q=sharesHeld(k);if(!q)return'You own none';const d=q*priceNow(k)*(1-FEE)-S.port[k].cost;return`You own ${q} · ${d>=0?'up':'down'} ${fmt(Math.abs(d))}`};
Object.assign(LIVE,{price:k=>fmt(priceNow(k),priceNow(k)<1e3),mine:k=>pl(k),stocks:()=>fmt(shareValue()),adleft:()=>adOn()?clock(S.ad.end-S.t):'',adwait:()=>S.ad&&S.ad.cool>S.t?clock(S.ad.cool-S.t):'',showleft:()=>showOn()?clock(S.show.end-S.t):'',tleft:()=>S.tender?clock((S.tender.end||S.tender.till)-S.t):''});

Object.assign(V,{
 invest(){const tab=ui.k||(ui.k='Shares');let h=tabbar(['Shares','Tenders'],tab);
  if(tab==='Shares')h+=`<div class="st" style="margin-top:0"><div>Your shares${live('stocks')}</div><div>Dividends<b>${DIV*100}% a minute</b></div></div>`+Object.keys(STOCKS).map(k=>`<div class="good"><div class="top"><h3>${STOCKS[k].n}</h3>${live('price',k)}</div>${spark(S.mkt[k])}<p>${live('mine',k)}</p><div class="chips"><button data-a="shares|${k}|10">Buy 10</button><button data-a="shares|${k}|100">Buy 100</button>${sharesHeld(k)?`<button data-a="shares|${k}|-100">Sell 100</button><button data-a="shares|${k}|-${SHARE_CAP}">Sell all</button>`:''}</div></div>`).join('')+`<p class="note">Game money only. ${FEE*100}% fee each way, up to ${SHARE_CAP} shares per company.</p>`;
  else{const t=S.tender;h+=!t?'<div class="good empty">No tender right now. A new one is on its way.</div>':t.end?card(t.n,fmt(t.back),`You won. Work finishes in ${live('tleft')} and pays you back with your margin.`,''):card(t.n,fmt(t.cap),`Capital needed. Offer closes in ${live('tleft')}. A lost bid costs 5%.`,MARGINS.map(([n,m,p],i)=>btn('bid|'+i,`${n} +${m*100}%, ${p*100}% chance`,null,S.cash<t.cap?'off':'alt')).join(''));
   h+=`<h3 class="sec">Completed works</h3>`+(S.trophy.length?S.trophy.map(n=>`<div class="row"><span class="n">🏆</span><span>${n}</span></div>`).join(''):'<p class="note">Your trophies appear here.</p>')}
  return{t:'Investments',s:'Shares and government work',h}},
 grow(){const tab=ui.k||(ui.k='Resorts');let h=tabbar(['Resorts','Franchise','Adverts'],tab);
  if(tab==='Resorts')h+=Object.keys(RESORTS).map(k=>{const d=RESORTS[k],l=resortLv(k);return card(d.n,l?fmt(resortPays(k))+'/s':'',`${d.d} Level ${l} of 3.${l<3?` Next level pays ${fmt(resortPays(k,l+1))}/s.`:''}`,(l<3?btn('resort|'+k,l?'Upgrade':'Build',resortCost(k)):'')+(l?`<button class="b alt" data-a="seeresort|${k}">View</button>`:''))}).join('')+'<p class="note">City Foundation beautification adds 15% per step to resort income.</p>';
  else if(tab==='Franchise')h+=Object.keys(FRAN_BASE).map(Number).map(m=>{const l=franLv(m);return card(MAPS[m].n,l?fmt(franPays(m))+'/s':'',S.maps.includes(m)?`${l} of 5 branches.`:'Unlock this island to open branches.',S.maps.includes(m)&&l<5?btn('fran|'+m,'Open a branch',franCost(m)):'')}).join('');
  else h+=card('City-wide campaign','2× income','All business income is doubled for 2 minutes. One campaign an hour.',adOn()?`<p>Running: ${live('adleft')} left</p>`:S.ad&&S.ad.cool>S.t?`<p>Ready again in ${live('adwait')}</p>`:btn('advert','Run adverts',adCost()));
  return{t:'Expand',s:'Resorts, branches and adverts',h}},
 life(){const tab=ui.k||(ui.k='Luxury');let h=tabbar(['Luxury','HQ style','Events'],tab);
  if(tab==='Luxury')h+=Object.keys(LUX).map(k=>card(LUX[k].n,owned(k)?'✓':'',LUX[k].d,owned(k)?'':btn('lux|'+k,'Buy',LUX[k].cost))).join('');
  else if(tab==='HQ style')h+=`<h3 class="sec" style="margin-top:0">Colour · ${fmt(PAINT)}</h3><div class="chips">${Object.keys(HQ_COLORS).map(c=>`<button data-a="style|color|${c}" aria-pressed="${S.hqs.color===c}">${GEM_COLORS[c]&&!S.skins.includes(c)?`💎${GEM_COLORS[c]} `:''}<i style="display:inline-block;width:14px;height:14px;border-radius:4px;background:${HQ_COLORS[c]};margin-right:6px;vertical-align:-2px"></i>${c}</button>`).join('')}</div><h3 class="sec">Logo · ${fmt(PAINT)}</h3><div class="chips">${HQ_LOGOS.map(l=>`<button data-a="style|logo|${l}" aria-pressed="${S.hqs.logo===l}">${l==='letter'?'Initial':l}</button>`).join('')}</div><h3 class="sec">Around the building</h3>`+Object.keys(HQ_ITEMS).map(k=>card(HQ_ITEMS[k].n,S.hqs[k]?'✓':'','',S.hqs[k]?'':btn('hqitem|'+k,'Add',HQ_ITEMS[k].cost))).join('')+'<p><button class="b alt" data-a="jump|hq">Visit HQ</button></p>';
  else h+=Object.keys(SHOWS).map(k=>{const d=SHOWS[k],on=showOn()===k;return card(d.n,on?live('showleft'):'',d.d,on?'<p>Happening now</p>':showOn()?'':btn('show|'+k,'Start',d.cost))}).join('');
  return{t:'Lifestyle',s:'Enjoy your fortune',h}}});

const buyIt=(cost:number,ok:()=>boolean,done:()=>void)=>{const can=ok();spend(can,cost,()=>{done();sfx.up()});hud()};
Object.assign(ACT,{
 shares:(k,n)=>{const q=+n>0?buyShares(k,+n):sellShares(k,-n);if(q){sfx.coin();toast(`${+n>0?'Bought':'Sold'} ${q} shares`,'good');save()}else{sfx.no();toast(+n>0?(sharesHeld(k)>=SHARE_CAP?'You own the most allowed':'Not enough cash for one share'):'You own no shares','bad')}render();hud()},
 bid:i=>{if(S.tender&&S.cash<S.tender.cap)return spend(false,S.tender.cap,()=>{});const r=bidTender(+i);if(!r)return;if(r==='won'){sfx.big();toast('Your bid won','good')}else{sfx.no();toast('Another company won this one','bad')}save();render();hud()},
 resort:k=>{const c=resortCost(k);if(resortLv(k)>=3)return;buyIt(c,()=>pay(c),()=>{S.resort={...S.resort,[k]:resortLv(k)+1};resortBuild();toast(`${RESORTS[k].n}: level ${resortLv(k)}`,'good')})},
 seeresort:k=>{sfx.tap();if(S.map!==1)sail(1);close();const p=resortSpot(k);goTo(p.x,p.z,150)},
 fran:m=>{const c=franCost(+m);if(franLv(+m)>=5||!S.maps.includes(+m))return;buyIt(c,()=>pay(c),()=>{S.fran={...S.fran,[m]:franLv(+m)+1};toast(`New branch in ${MAPS[+m].n}`,'good')})},
 advert:()=>{const c=adCost();buyIt(c,runAd,()=>toast('Adverts are running: 2× income','good'))},
 lux:k=>{if(owned(k))return;const c=LUX[k].cost;buyIt(c,()=>pay(c),()=>{S.lux={...S.lux,[k]:1};luxBuild();toast(`${LUX[k].n} is yours`,'good')})},
 style:(k,v)=>{if(S.hqs[k]===v)return;
  /* special colours are bought once with gems, then free to switch to */
  if(k==='color'&&GEM_COLORS[v]){if(!S.skins.includes(v)){if(!spendGems(GEM_COLORS[v])){sfx.no();return toast(`You need 💎${GEM_COLORS[v]-S.gems} more`,'bad')}S.skins=[...S.skins,v];sfx.up()}S.hqs={...S.hqs,color:v};refreshHQ();luxBuild();save();return render()}buyIt(PAINT,()=>pay(PAINT),()=>{S.hqs={...S.hqs,[k]:v};refreshHQ();luxBuild()})},
 hqitem:k=>{if(S.hqs[k])return;const c=HQ_ITEMS[k].cost;buyIt(c,()=>pay(c),()=>{S.hqs={...S.hqs,[k]:1};refreshHQ();toast(`${HQ_ITEMS[k].n} added`,'good')})},
 show:k=>{const c=SHOWS[k].cost;if(showOn())return;const can=startShow(k);spend(can,c,()=>{sfx.big();if(S.map!==1)sail(1);showBuild();close();const p=PLOTS[1].find(p=>p.zone==='H');goTo(p.x,p.z+14,k==='fire'?250:140);toast(SHOWS[k].n+' has started','good')});hud()}});
const refreshHQ=()=>{if(S.map===1)buildPlot(PLOTS[1].find(p=>p.zone==='H').id)};

const menuSinks=(V as any).menu;(V as any).menu=()=>{const r=menuSinks(),row=(v,icon,name,hint)=>`<button data-a="go|${v}"><svg class="i"><use href="#${icon}"/></svg><span>${name}<small>${hint}</small></span></button>`;
 r.h=r.h.replace('<div class="menu">','<div class="menu">'+row('invest','cup','Investments','Shares and government tenders')+row('grow','hq','Expand','Resorts, franchises and adverts')+row('life','gift','Lifestyle','Luxuries, HQ style and events'));return r};

/* keep the screens and the city in step with timers that run out */
let shown='',sinkWait=0;
HOOKS.push(dt=>{while(sinkNews.length){const[what,v]=sinkNews.shift();toast(`${what}: +${fmt(+v)}`,'good')}
 sinkWait+=dt;if(sinkWait<1)return;sinkWait=0;
 if(W.showG&&!showOn())showBuild();else if(!W.showG&&showOn()&&W.id===1)showBuild();
 const state=[adOn(),S.ad&&S.ad.cool>S.t,showOn(),S.tender&&S.tender.n+!!S.tender.end,S.trophy.length].join();
 if(state!==shown){shown=state;if(ui&&['invest','grow','life'].includes(ui.v))render()}});
