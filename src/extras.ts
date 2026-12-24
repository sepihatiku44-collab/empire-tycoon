/* ---------- EXTRAS: tutorial, daily gift, weekly missions, awards, statistics and camera shortcuts ---------- */
const dayKey=(d=new Date())=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
const earning=()=>bizIncome()+logiIncome();
/* daily gift: grows for seven days in a row */
const giftReady=()=>S.daily.day!==dayKey();
const nextStreak=()=>S.daily.day===dayKey(new Date(Date.now()-864e5))?S.daily.streak+1:1;
const giftFor=n=>{const d=Math.min(n,7);return Math.round(Math.max(2000*d,earning()*60*d))};
/* weekly missions reset on Monday; targets are fixed when the week starts */
const weekKey=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return dayKey(d)};
function week(){if(!S.week||S.week.k!==weekKey()){const i=earning();S.week={k:weekKey(),earned:S.earned,sold:S.stats.sold,up:S.stats.up,target:Math.round(Math.max(5e4,i*3600)),prize:Math.round(Math.max(2e4,i*600)),done:[]}}return S.week}
const missions=()=>{const w=week();return[['earn',`Earn ${fmt(w.target)}`,S.earned-w.earned,w.target],['sell','Sell 500 goods by shipment',S.stats.sold-w.sold,500],['up','Upgrade buildings 15 times',S.stats.up-w.up,15]] as [string,string,number,number][]};
const AWARDS:[string,string,()=>boolean,number][]=[
 ['shop','First business',()=>nBiz()>=1,1e3],['ten','Ten businesses',()=>nBiz()>=10,3e4],['max','A building at level 5',()=>Object.values(S.b).some(b=>b.l>=5),2e4],
 ['fac','First factory',()=>Object.values(S.b).some(b=>isFactory(b.k)),1e4],['chain','Five factories',()=>Object.values(S.b).filter(b=>isFactory(b.k)).length>=5,1e5],['trader','Sell 1,000 goods',()=>S.stats.sold>=1000,5e4],
 ['isle','Own three islands',()=>S.maps.length>=3,1e5],['all','Own every island',()=>S.maps.length>=Object.keys(MAPS).length,5e7],['ship','First cargo ship',()=>shipCount()>0,1e5],
 ['mil','Net worth $1M',()=>netWorth()>=1e6,5e4],['bil','Net worth $1B',()=>netWorth()>=1e9,2e7],['won','Finish 10 contracts',()=>S.won>=10,1e5],['week','Seven day gift streak',()=>S.daily.streak>=7,1e5]];
const give=(v,why)=>{S.cash+=v;S.earned+=v;sfx.up();toast(`${why}: +${fmt(v)}`,'good')};

/* a line chart drawn as SVG, from the samples taken while playing */
function chart(title,i){const h=S.hist,max=Math.max(1,...h.map(p=>p[i]));
 if(h.length<2)return`<h3 class="sec">${title}</h3><p class="note">The chart appears after a minute of play.</p>`;
 const pts=h.map((p,n)=>`${(n/(h.length-1)*300).toFixed(1)},${(96-p[i]/max*90).toFixed(1)}`).join(' ');
 return`<h3 class="sec">${title}</h3><p class="note" style="margin:0">Now ${fmt(h[h.length-1][i])} · highest ${fmt(max)}</p><svg viewBox="0 0 300 100" role="img" aria-label="${title} over time" style="width:100%;height:auto;background:var(--tint);border-radius:12px"><polyline points="${pts}" fill="none" stroke="#0b7d47" stroke-width="2.5" stroke-linejoin="round"/></svg>`}

Object.assign(V,{rewards(){const tab=ui.k||(ui.k='Daily'),tabs=`<div class="tabs">${['Daily','Missions','Awards','Stats'].map(x=>`<button data-a="pick|${x}" aria-pressed="${x===tab}">${x}</button>`).join('')}</div>`;
 const bar=(v,m)=>`<i class="bar" style="display:block"><i style="width:${Math.min(100,v/m*100)}%"></i></i>`;
 let h=tabs,s='';
 if(tab==='Daily'){const n=giftReady()?nextStreak():S.daily.streak;s=`Day ${n} of your streak`;h+=`<div class="box good"><h3>Daily gift</h3><p>Come back each day. The gift grows for seven days.</p><div class="act">${giftReady()?`<button class="b" data-a="gift">Collect ${fmt(giftFor(n))}</button>`:'<button class="b off" data-a="say|Come back tomorrow">Collected today</button>'}</div></div>`}
 if(tab==='Missions'){const w=week();s='New missions every Monday';h+=missions().map(([id,name,v,m])=>`<div class="box"><h3>${name}</h3><p>${id==='earn'?fmt(Math.min(v,m)):Math.floor(Math.min(v,m))} of ${id==='earn'?fmt(m):m}</p>${bar(v,m)}<div class="act">${w.done.includes(id)?'<span class="note">Collected</span>':v>=m?`<button class="b" data-a="mission|${id}">Collect ${fmt(w.prize)}</button>`:`<span class="note">Prize ${fmt(w.prize)}</span>`}</div></div>`).join('')}
 if(tab==='Awards'){s=`${S.ach.length} of ${AWARDS.length} earned`;h+=AWARDS.map(([id,n,_,v])=>`<div class="row"><span class="n">${S.ach.includes(id)?'★':'☆'}</span><span>${n}</span><b class="num">${fmt(v)}</b></div>`).join('')}
 if(tab==='Stats'){s='While you play';h+=`<div class="st"><div>Lifetime earnings<b class="num">${fmt(S.earned)}</b></div><div>Goods shipped<b class="num">${num(S.stats.sold)}</b></div><div>Upgrades<b class="num">${S.stats.up}</b></div><div>Buildings<b class="num">${Object.keys(S.b).length}</b></div></div>`+chart('Income per second',0)+chart('Net worth',1)}
 return{t:'Rewards',s,h}}});

/* camera shortcuts at the top of the map panel */
function jump(where){if(where==='port'){if(!W.quay)return;close();goTo(W.quay.cx,W.hd+20,200);return}
 if(S.map!==1)sail(1);close();
 if(where==='hq'){const p=PLOTS[1].find(p=>p.zone==='H');goTo(p.x,p.z,S.hq>1?190:110)}else{const l=PLOTS[1].filter(p=>p.d===(where==='factory'?'F':'A'));goTo(l.reduce((a,p)=>a+p.x,0)/l.length,l.reduce((a,p)=>a+p.z,0)/l.length,where==='factory'?230:170)}}
const mapPanel=V.map;V.map=()=>{const r=mapPanel();r.h=`<h3 class="sec">Jump to</h3><div class="chips">${[['town','Starter Town'],['hq','HQ'],['factory','Factory Belt'],['port','Port']].map(([k,n])=>`<button data-a="jump|${k}">${n}</button>`).join('')}</div>`+r.h;return r};

/* tutorial: a small card that waits for the player to do each thing */
const TUTOR:[string,(()=>boolean)|null][]=[
 ['Drag with one finger to move. Pinch with two to zoom and turn.',null],
 ['Tap a lot marked FOR SALE, or Build, and buy a Small shop.',()=>nBiz()>=1],
 ['Tap your building and press Upgrade.',()=>Object.values(S.b).some(b=>b.l>1)],
 ['Factories: open the Factory Belt, build a Grain farm and a Food plant, then sell in Trade.',null],
 ['The gift button at the top holds your daily gift, missions and charts.',null]];
let tutStep=0;
const tut=document.createElement('div');tut.id='tut';tut.hidden=true;document.body.append(tut);
function showTut(){const on=playing&&!S.tutDone&&!ui&&!placing&&launchT<0;tut.hidden=!on;if(!on)return;
 while(TUTOR[tutStep]&&TUTOR[tutStep][1]&&TUTOR[tutStep][1]())tutStep++;
 const t=TUTOR[tutStep];if(!t){S.tutDone=true;tut.hidden=true;save();return}
 const html=`<p><b>Tip ${tutStep+1} of ${TUTOR.length}</b>${t[0]}</p><div>${t[1]?'':'<button class="b" data-a="tutnext">Next</button>'}<button class="b alt" data-a="tutskip">Skip tips</button></div>`;
 if(tut.dataset.h!==html)tut.innerHTML=tut.dataset.h=html;$('goal').hidden=true}

const up=A.up;A.up=id=>{const ok=up(id);if(ok)S.stats.up++;return ok};
Object.assign(ACT,{
 gift:()=>{if(!giftReady())return;const n=nextStreak(),v=giftFor(n);S.daily={day:dayKey(),streak:n};give(v,'Daily gift');save();render()},
 mission:id=>{const w=week(),m=missions().find(m=>m[0]===id);if(!m||w.done.includes(id)||m[2]<m[3])return;w.done.push(id);give(w.prize,'Mission done');save();render()},
 jump:k=>{sfx.tap();jump(k)},
 tutnext:()=>{sfx.tap();tutStep++;showTut()},tutskip:()=>{sfx.tap();S.tutDone=true;save();showTut();goalUI()},
 tutagain:()=>{sfx.tap();S.tutDone=false;tutStep=0;close();save()}});

let tick1=0,tick30=28,first=true;
HOOKS.push(dt=>{
 if(first){first=false;/* players who were already going do not need the tips */if(!S.tutDone&&(Object.keys(S.b).length>2||S.hq>0))S.tutDone=true}
 showTut();tick1+=dt;tick30+=dt;
 if(tick30>=30){tick30=0;S.hist.push([Math.round(earning()),Math.round(netWorth())]);if(S.hist.length>60)S.hist.shift();if(ui&&ui.v==='rewards'&&ui.k==='Stats')redraw()}
 if(tick1<1)return;tick1=0;week();
 for(const[id,n,test,v]of AWARDS)if(!S.ach.includes(id)&&test()){S.ach.push(id);give(v,'Award, '+n.toLowerCase());save();break}
 $('giftdot').hidden=!giftReady()});
