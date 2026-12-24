/* ---------- EXTRAS: tutorial, daily gift, weekly missions, awards, statistics and camera shortcuts ---------- */
const dayKey=(d=new Date())=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
const earning=()=>bizIncome()+logiIncome();
/* daily gift: grows for seven days in a row */
const giftReady=()=>S.daily.day!==dayKey();
const nextStreak=()=>S.daily.day===dayKey(new Date(Date.now()-864e5))?S.daily.streak+1:1;
/* seven gifts in turn: cash grows with the day and your income, some days bring something else */
const GIFT_DAYS:{icon:string;label:string;cash:number;extra?:'ad'|'van'|'shares'}[]=[
 {icon:'💵',label:'Cash',cash:1},{icon:'💵',label:'Cash',cash:2},{icon:'📣',label:'2× advert',cash:0,extra:'ad'},{icon:'💰',label:'Big cash',cash:5},
 {icon:'📈',label:'50 shares',cash:0,extra:'shares'},{icon:'🚐',label:'Free van',cash:0,extra:'van'},{icon:'🎁',label:'Chest',cash:15,extra:'ad'}];
const cycleDay=(n:number)=>(n-1)%7+1;
const giftGems=(n:number)=>cycleDay(n)===7?15:3, ALL_GEMS=5, WEEK_GEMS=10, AWARD_GEMS=5;
const plainIncome=()=>earning()/(adOn()?2:1);
const cashFor=(units:number)=>Math.round(Math.max(2000*units,plainIncome()*60*units));
/* a gift you cannot use (no free garage space, shares already full) turns into cash */
const giftIs=(n:number)=>{const g=GIFT_DAYS[cycleDay(n)-1];if(g.extra==='van'&&vehCount()>=slots.veh())return{...g,icon:'💵',label:'Cash',cash:6,extra:undefined};if(g.extra==='shares'&&sharesHeld('titan')+50>SHARE_CAP)return{...g,icon:'💵',label:'Cash',cash:5,extra:undefined};return g};
function freeAdvert(){S.ad={end:Math.max(S.t,S.ad?S.ad.end:0)+120,cool:S.ad?S.ad.cool:0}}
const prize=(v:number,why:string)=>{S.cash+=v;sfx.up();toast(`${why}: +${fmt(v)}`,'good')};
const giftText=(n:number)=>{const g=giftIs(n);return[g.cash?fmt(cashFor(g.cash)):'',g.extra==='ad'?'2× income for 2 minutes':g.extra==='van'?'a delivery van':g.extra==='shares'?'50 Titan shares':''].filter(Boolean).join(' + ')};
/* three missions a day. Which ones depends on what you are able to do */
const DAILY:Record<string,{text:(n:number)=>string;value:()=>number;target:()=>number;can:()=>boolean}>={
 earn:{text:n=>`Earn ${fmt(n)}`,value:()=>S.earned,target:()=>nice(Math.max(1e4,plainIncome()*600)),can:()=>true},
 up:{text:n=>`Upgrade buildings ${n} times`,value:()=>S.stats.up,target:()=>5,can:()=>Object.values(S.b).reduce((a,b)=>a+5-b.l,0)>=5},
 sold:{text:n=>`Sell ${n} goods by shipment`,value:()=>S.stats.sold,target:()=>100,can:()=>Object.values(S.b).some(b=>isFactory(b.k))},
 won:{text:()=>'Finish a contract',value:()=>S.won,target:()=>1,can:()=>fleetRate()>0},
 time:{text:n=>`Play for ${n/60} minutes`,value:()=>S.t,target:()=>600,can:()=>true}};
function today(){if(!S.dm||S.dm.day!==dayKey()){const pool=['up','sold','won'].filter(k=>DAILY[k].can()),start=new Date().getDate()%Math.max(1,pool.length),ids=['earn',...pool.slice(start),...pool.slice(0,start),'time'].slice(0,3);
  S.dm={day:dayKey(),list:ids.map(id=>({id,target:DAILY[id].target(),from:DAILY[id].value()})),prize:Math.round(Math.max(1e4,plainIncome()*300)),done:[]}}return S.dm}
const progress=(m:{id:string;target:number;from:number})=>Math.max(0,Math.min(m.target,DAILY[m.id].value()-m.from));
const claimable=()=>{const d=today();return d.list.some(m=>!d.done.includes(m.id)&&progress(m)>=m.target)||(!d.done.includes('all')&&d.list.every(m=>d.done.includes(m.id)))};
function dailyPage(bar:(v:number,m:number)=>string){const ready=giftReady(),n=ready?nextStreak():S.daily.streak,day=cycleDay(Math.max(1,n)),d=today();
 const cells=GIFT_DAYS.map((_,i)=>{const at=i+1,got=at<day||(at===day&&!ready),g=giftIs(n-day+at);return`<div class="day ${at===day&&ready?'now':''} ${got?'got':''} ${at===7?'chest':''}"><small>Day ${at}</small><span aria-hidden="true">${got?'✓':g.icon}</span><small>${g.cash&&at!==7?fmt(cashFor(g.cash)):g.label}</small></div>`}).join('');
 const rows=d.list.map(m=>{const v=progress(m),done=d.done.includes(m.id);return`<div class="box"><h3>${DAILY[m.id].text(m.target)}</h3><p>${m.id==='earn'?`${fmt(v)} of ${fmt(m.target)}`:m.id==='time'?`${Math.floor(v/60)} of ${m.target/60} minutes`:`${Math.floor(v)} of ${m.target}`}</p>${bar(v,m.target)}<div class="act">${done?'<span class="note">Collected ✓</span>':v>=m.target?`<button class="b" data-a="dclaim|${m.id}">Collect ${fmt(d.prize)}</button>`:`<span class="note">Prize ${fmt(d.prize)}</span>`}</div></div>`}).join('');
 const count=d.list.filter(m=>d.done.includes(m.id)).length;
 return{s:`Day ${n} of your streak`,h:`<div class="cal">${cells}</div><div class="box good"><h3>${ready?'Today’s gift':'Gift collected'}</h3><p>${ready?`${giftText(n)} + 💎${giftGems(n)}`:`Come back tomorrow for: ${giftText(n+1)} + 💎${giftGems(n+1)}`}</p>${ready?'<div class="act"><button class="b" data-a="gift">Collect gift</button></div>':''}</div><h3 class="sec">Today’s missions</h3>${rows}<div class="box ${d.done.includes('all')?'good':''}"><h3>All three bonus</h3><p>${fmt(d.prize*2)} + 💎${ALL_GEMS} + 2× income for 2 minutes</p><div class="act">${d.done.includes('all')?'<span class="note">Collected ✓</span>':count===3?'<button class="b" data-a="dclaim|all">Collect bonus</button>':`<span class="note">${count} of 3 done</span>`}</div></div>`}}
/* weekly missions reset on Monday; targets are fixed when the week starts */
const weekKey=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return dayKey(d)};
function week(){if(!S.week||S.week.k!==weekKey()){const i=earning();S.week={k:weekKey(),earned:S.earned,sold:S.stats.sold,up:S.stats.up,target:Math.round(Math.max(5e4,i*3600)),prize:Math.round(Math.max(2e4,i*600)),done:[]}}return S.week}
const missions=()=>{const w=week();return[['earn',`Earn ${fmt(w.target)}`,S.earned-w.earned,w.target],['sell','Sell 500 goods by shipment',S.stats.sold-w.sold,500],['up','Upgrade buildings 15 times',S.stats.up-w.up,15]] as [string,string,number,number][]};
const AWARDS:[string,string,()=>boolean,number][]=[
 ['shop','First business',()=>nBiz()>=1,250],['ten','Ten businesses',()=>nBiz()>=10,7500],['max','A building at level 5',()=>Object.values(S.b).some(b=>b.l>=5),5e3],
 ['fac','First factory',()=>Object.values(S.b).some(b=>isFactory(b.k)),2500],['chain','Five factories',()=>Object.values(S.b).filter(b=>isFactory(b.k)).length>=5,25e3],['trader','Sell 1,000 goods',()=>S.stats.sold>=1000,12500],
 ['isle','Own three islands',()=>S.maps.length>=3,25e3],['all','Own every island',()=>S.maps.length>=Object.keys(MAPS).length,125e5],['ship','First cargo ship',()=>shipCount()>0,25e3],
 ['mil','Net worth $1M',()=>netWorth()>=1e6,12500],['bil','Net worth $1B',()=>netWorth()>=1e9,5e6],['won','Finish 10 contracts',()=>S.won>=10,25e3],['week','Seven day gift streak',()=>S.daily.streak>=7,1e5]];
const give=(v,why)=>{S.cash+=v;S.earned+=v;sfx.up();toast(`${why}: +${fmt(v)}`,'good')};

/* a line chart drawn as SVG, from the samples taken while playing */
function chart(title,i){const h=S.hist,max=Math.max(1,...h.map(p=>p[i]));
 if(h.length<2)return`<h3 class="sec">${title}</h3><p class="note">The chart appears after a minute of play.</p>`;
 const pts=h.map((p,n)=>`${(n/(h.length-1)*300).toFixed(1)},${(96-p[i]/max*90).toFixed(1)}`).join(' ');
 return`<h3 class="sec">${title}</h3><p class="note" style="margin:0">Now ${fmt(h[h.length-1][i])} · highest ${fmt(max)}</p><svg viewBox="0 0 300 100" role="img" aria-label="${title} over time" style="width:100%;height:auto;background:var(--tint);border-radius:12px"><polyline points="${pts}" fill="none" stroke="#0b7d47" stroke-width="2.5" stroke-linejoin="round"/></svg>`}

Object.assign(V,{rewards(){const tab=ui.k||(ui.k='Daily'),tabs=`<div class="tabs">${['Daily','Weekly','Awards','Stats'].map(x=>`<button data-a="pick|${x}" aria-pressed="${x===tab}">${x}</button>`).join('')}</div>`;
 const bar=(v,m)=>`<i class="bar" style="display:block"><i style="width:${Math.min(100,v/m*100)}%"></i></i>`;
 let h=tabs,s='';
 if(tab==='Daily'){const d=dailyPage(bar);s=d.s;h+=d.h}
 if(tab==='Weekly'){const w=week();s='New missions every Monday';h+=missions().map(([id,name,v,m])=>`<div class="box"><h3>${name}</h3><p>${id==='earn'?fmt(Math.min(v,m)):Math.floor(Math.min(v,m))} of ${id==='earn'?fmt(m):m}</p>${bar(v,m)}<div class="act">${w.done.includes(id)?'<span class="note">Collected</span>':v>=m?`<button class="b" data-a="mission|${id}">Collect ${fmt(w.prize)}</button>`:`<span class="note">Prize ${fmt(w.prize)} + 💎${WEEK_GEMS}</span>`}</div></div>`).join('')}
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
 ['The menu at the top right holds your daily gift, missions and charts.',null]];
let tutStep=0;
const tut=document.createElement('div');tut.id='tut';tut.hidden=true;document.body.append(tut);
function showTut(){const on=playing&&!S.tutDone&&!ui&&!placing&&launchT<0;tut.hidden=!on;if(!on)return;
 while(TUTOR[tutStep]&&TUTOR[tutStep][1]&&TUTOR[tutStep][1]())tutStep++;
 const t=TUTOR[tutStep];if(!t){S.tutDone=true;tut.hidden=true;save();return}
 const html=`<p><b>Tip ${tutStep+1} of ${TUTOR.length}</b>${t[0]}</p><div>${t[1]?'':'<button class="b" data-a="tutnext">Next</button>'}<button class="b alt" data-a="tutskip">Skip tips</button></div>`;
 if(tut.dataset.h!==html)tut.innerHTML=tut.dataset.h=html;$('goal').hidden=true}

const up=A.up;A.up=id=>{const ok=up(id);if(ok)S.stats.up++;return ok};
Object.assign(ACT,{
 gift:()=>{if(!giftReady())return;const n=nextStreak(),g=giftIs(n),text=giftText(n),v=g.cash?cashFor(g.cash):0;S.daily={day:dayKey(),streak:n};
  if(g.extra==='ad')freeAdvert();if(g.extra==='van'){S.veh.van++;buildUnits()}if(g.extra==='shares'){const o=S.port.titan||{q:0,cost:0};S.port={...S.port,titan:{q:o.q+50,cost:o.cost}}}
  S.cash+=v;S.gems+=giftGems(n);/* gifts do not count towards the earning missions */sfx.big();toast(`Daily gift: ${text} + 💎${giftGems(n)}`,'good');save();hud();render()},
 dclaim:id=>{const d=today();if(d.done.includes(id))return;if(id==='all'){if(!d.list.every(m=>d.done.includes(m.id)))return;d.done.push(id);freeAdvert();S.gems+=ALL_GEMS;prize(d.prize*2,`All missions done, 💎${ALL_GEMS}`)}else{const m=d.list.find(m=>m.id===id);if(!m||progress(m)<m.target)return;d.done.push(id);prize(d.prize,'Mission done')}save();hud();render()},
 mission:id=>{const w=week(),m=missions().find(m=>m[0]===id);if(!m||w.done.includes(id)||m[2]<m[3])return;w.done.push(id);S.gems+=WEEK_GEMS;give(w.prize,`Mission done, 💎${WEEK_GEMS}`);save();render()},
 jump:k=>{sfx.tap();jump(k)},
 tutnext:()=>{sfx.tap();tutStep++;showTut()},tutskip:()=>{sfx.tap();S.tutDone=true;save();showTut();goalUI()},
 tutagain:()=>{sfx.tap();S.tutDone=false;tutStep=0;close();save()}});

let tick1=0,tick30=28,first=true;
HOOKS.push(dt=>{
 if(first){first=false;/* players who were already going do not need the tips */if(!S.tutDone&&(Object.keys(S.b).length>2||S.hq>0))S.tutDone=true}
 showTut();tick1+=dt;tick30+=dt;
 if(tick30>=30){tick30=0;S.hist.push([Math.round(earning()),Math.round(netWorth())]);if(S.hist.length>60)S.hist.shift();if(ui&&ui.v==='rewards'&&ui.k==='Stats')redraw()}
 if(tick1<1)return;tick1=0;week();
 for(const[id,n,test,v]of AWARDS)if(!S.ach.includes(id)&&test()){S.ach.push(id);S.gems+=AWARD_GEMS;give(v,`Award, ${n.toLowerCase()}, 💎${AWARD_GEMS}`);save();break}
 $('giftdot').hidden=!(giftReady()||claimable());
 /* once a day the gift comes to you, after the welcome-back summary has been closed */
 if(giftReady()&&S.tutDone&&!ui&&!placing&&launchT<0&&popped!==dayKey()){popped=dayKey();open('rewards',undefined,'Daily')}});
let popped='';

/* ---------- music and ambient sound, all made on the spot ---------- */
let amb:{wave:GainNode;music:GainNode}=null,beat=0,nextNote=0,wasIn=0;
function startAudio(){if(amb||!ac)return;const n=ac.sampleRate*4,buf=ac.createBuffer(1,n,ac.sampleRate),d=buf.getChannelData(0);let v=0;for(let i=0;i<n;i++){v=(v+(Math.random()*2-1)*.05)*.98;d[i]=v}
 const src=ac.createBufferSource(),lp=ac.createBiquadFilter(),swell=ac.createGain(),lfo=ac.createOscillator(),depth=ac.createGain(),wave=ac.createGain(),music=ac.createGain();
 src.buffer=buf;src.loop=true;lp.type='lowpass';lp.frequency.value=700;swell.gain.value=.6;lfo.frequency.value=.13;depth.gain.value=.4;lfo.connect(depth).connect(swell.gain);
 wave.gain.value=0;music.gain.value=0;src.connect(lp).connect(swell).connect(wave).connect(ac.destination);music.connect(ac.destination);src.start();lfo.start();amb={wave,music}}
function tone(f,at,len,vol,type:OscillatorType='sine',out:AudioNode=amb.music){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(vol,at+len*.3);g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(g).connect(out);o.start(at);o.stop(at+len+.05)}
const CHORDS=[[196,246.9,293.7],[164.8,196,246.9],[130.8,164.8,196],[146.8,185,220]],SCALE=[392,440,493.9,587.3,659.3,784];
function hush(){if(amb){amb.wave.gain.value=0;amb.music.gain.value=0}}
function stepAudio(){if(!ac)return;startAudio();const t=ac.currentTime,on=S.set.sound&&!document.hidden;
 amb.wave.gain.setTargetAtTime(on?.05+.1*Math.max(0,Math.min(1,(C.tz-W.hd*.2)/(W.hd+1))):0,t,.5);
 amb.music.gain.setTargetAtTime(on&&S.set.music!==false?.8:0,t,.4);
 if(on&&S.set.music!==false&&t>=nextNote){nextNote=t+1;if(beat%4===0)for(const f of CHORDS[(beat/4|0)%4])tone(f,t,4.4,.018);if(Math.random()<.55)tone(SCALE[Math.random()*SCALE.length|0],t+.5*(Math.random()<.5?1:0),1.2,.022,'triangle');beat++}
 /* a horn when a ship comes alongside while you are looking at the port */
 const docked=W.sh.filter(s=>s.tag&&!s.tag.hidden&&/Unloading/.test(s.html||'')).length;
 if(on&&docked>wasIn&&C.td<300){tone(98,t,1.6,.09,'sawtooth',ac.destination);tone(123.5,t,1.6,.06,'sawtooth',ac.destination)}wasIn=docked}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});

/* ---------- a scaffold and dust while something is being built or upgraded ---------- */
let sites:{o:Group3;t:number;w:object;h:number}[]=[];
function scaffold(id){const p=PLOT[id];if(!p||p.map!==S.map||!W.plots[id])return;const s=p.size===2?31:15,h=Math.min(20,Math.max(5,W.plots[id].top*.8)),g=new Geo;
 for(const x of[-s/2,0,s/2])for(const z of[-s/2,s/2])g.box(x,0,z,.35,h,.35,'#c78a2c').box(z,0,x,.35,h,.35,'#c78a2c');
 for(let y=h/3;y<=h;y+=h/3)for(const q of[-s/2,s/2])g.box(0,y,q,s,.22,.5,'#e0a94a').box(q,y,0,.5,.22,s,'#e0a94a');
 for(let i=0;i<14;i++){const a=i*2.4;g.box(Math.cos(a)*s*.56,.1,Math.sin(a)*s*.56,1+i%3*.5,.7+i%2*.5,1+i%3*.5,'#d8cdb4')}
 const m=g.mesh(false,false),o=new THREE.Group;o.add(m);o.position.set(p.x,.25,p.z);o.scale.y=.05;W.g.add(o);sites.push({o,t:0,w:W,h})}
function stepSites(dt){for(const s of sites){s.t+=dt;s.o.scale.y=Math.max(.05,Math.min(1,s.t*3,(2.4-s.t)*2.5));if(s.t>=2.4&&s.w===W)free(s.o)}sites=sites.filter(s=>s.t<2.4&&s.w===W)}
for(const key of['buy','up']){const act=ACT[key];ACT[key]=(id,k)=>{const before=S.b[id]?S.b[id].l:0;act(id,k);if(S.b[id]&&S.b[id].l>before)scaffold(id)}}

/* ---------- weather: a spell of sea fog now and then ---------- */
let fogAmt=0,fogBase:number[]=null;
function stepWeather(dt){const f:any=scene.fog;if(!fogBase)fogBase=[f.near,f.far];const want=S.set.weather!==false&&(S.t+120)%320>272?1:0;fogAmt+=(want-fogAmt)*Math.min(1,dt*.35);
 /* the fog starts just short of what the camera is looking at, so the city fades but never vanishes */
 f.near=fogBase[0]+(C.d*.55-fogBase[0])*fogAmt;f.far=fogBase[1]+(C.d*2.4-fogBase[1])*fogAmt}
HOOKS.push(dt=>{stepAudio();stepSites(dt);stepWeather(dt)});

/* ---------- other players: an opt-in leaderboard, and visits to their cities ---------- */
let players:any[]=null,playersMsg='',visitStart=0;
function loadPlayers(){playersMsg='Loading…';CLOUD.players().then(l=>{players=l;playersMsg=''},()=>{players=[];playersMsg='Could not reach the leaderboard.'}).then(()=>{if(ui&&ui.v==='board')render()})}
const tycoons=V.board;V.board=()=>{const base=tycoons();if(!CLOUD.available())return base;const tab=ui.k||(ui.k='Tycoons'),tabs=`<div class="tabs">${['Tycoons','Players'].map(x=>`<button data-a="ptab|${x}" aria-pressed="${x===tab}">${x}</button>`).join('')}</div>`;
 if(tab==='Tycoons'){base.h=tabs+base.h;return base}
 if(!CLOUD.userId())return{t:'Players',s:'Real companies',h:tabs+'<p>Sign in to see other players and to join the list.</p><p><button class="b" data-a="csign">Sign in</button></p>'};
 const sw=(k,label)=>`<button class="b ${S.set[k]?'':'alt'}" aria-pressed="${!!S.set[k]}" data-a="share|${k}">${label}: ${S.set[k]?'on':'off'}</button>`;
 return{t:'Players',s:'Real companies',h:tabs+`<div class="box"><p>Other signed-in players see your company name and net worth only while you are listed.</p><div class="act" style="flex-direction:column">${sw('share','List my company')}${S.set.share?sw('shareCity','Let players visit my city'):''}</div></div>`+
  (playersMsg?`<p class="note">${playersMsg}</p>`:'')+((players||[]).map((p,n)=>`<div class="row ${p.user_id===CLOUD.userId()?'me':''}"><span class="n num">${n+1}</span><span>${esc(p.name)}</span><b class="num">${fmt(+p.worth)}</b>${p.city&&p.user_id!==CLOUD.userId()?`<button class="b alt" style="min-height:36px;height:36px" data-a="tour|${p.user_id}">Visit</button>`:''}</div>`).join('')||(playersMsg?'':'<p class="note">Nobody is listed yet.</p>'))+'<p><button class="b alt" data-a="refresh">Refresh</button></p>'}};

const bar=document.createElement('div');bar.id='visitbar';bar.hidden=true;document.body.append(bar);
/* show another city without touching our own save: playing is off, so nothing is ticked or saved */
function tour(id){const p=(players||[]).find(p=>p.user_id===id);if(!p||!p.city||visiting)return;save();close();
 const c=p.city,s=fresh();s.name=String(p.name).slice(0,24);s.started=true;s.set={...S.set};s.hq=Math.max(0,Math.min(4,c.hq|0));
 s.dist=(Array.isArray(c.dist)?c.dist:['A']).filter(d=>DIST[d]);s.maps=(Array.isArray(c.maps)?c.maps:[1]).filter(m=>MAPS[m]);
 for(const[id,v]of Object.entries(c.b||{}) as [string,any][])if(PLOT[id]&&KINDS[v[0]]&&fits(v[0],PLOT[id]))s.b[id]={k:v[0],l:Math.max(1,Math.min(5,v[1]|0)),v:0};
 visiting=S;visitStart=Date.now();S=s;playing=false;units=[];$('play').hidden=true;tut.hidden=true;loadMap(1);goTo(0,0,260);
 bar.innerHTML=`<span>Visiting <b>${esc(s.name)}</b></span><button class="b" data-a="home">Back to my city</button>`;bar.hidden=false}
function goHome(){if(!visiting)return;S=visiting;visiting=null;playing=true;units=[];bar.hidden=true;$('play').hidden=false;loadMap(S.map);home();
 /* the company kept running while we were out */
 tick(Math.min(900,(Date.now()-visitStart)/1e3),()=>{});hud();goalUI()}
Object.assign(ACT,{
 ptab:k=>{sfx.tap();ui.k=k;if(k==='Players'&&CLOUD.userId())loadPlayers();render()},
 refresh:()=>{sfx.tap();loadPlayers();render()},
 share:k=>{sfx.tap();S.set[k]=!S.set[k];save();CLOUD.publish().then(loadPlayers,()=>toast('Could not update the list. Try again.','bad'));render()},
 tour:id=>{sfx.tap();tour(id)},home:()=>{sfx.tap();goHome()}});

/* ---------- offline play on the web address ---------- */
if('serviceWorker' in navigator&&(location.hostname.endsWith('.github.io')||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js').catch(()=>{});

/* ---------- one menu for the extras, and Logistics as a second page of Business ---------- */
const bizSwitch=(on:string)=>`<div class="tabs">${[['go|biz','Buildings',on==='biz'],['lg|Fleet','Fleet',on==='Fleet'],['lg|Contracts','Contracts',on==='Contracts']].map(([a,l,p])=>`<button data-a="${a}" aria-pressed="${p}">${l}${l==='Contracts'&&newOffers()?'<i class="newdot" aria-label="new offers"></i>':''}</button>`).join('')}</div>`;
for(const v of['biz','logi']){const page=V[v];V[v]=(a?:any)=>{const r=page(a);r.h=bizSwitch(v==='logi'?ui.k:v)+r.h;return r}}
(V as any).menu=()=>{const row=(v,icon,name,hint,dot?)=>`<button data-a="go|${v}"><svg class="i"><use href="#${icon}"/></svg><span>${name}<small>${hint}</small></span>${dot?'<i class="dot"></i>':''}</button>`;
 return{t:'Menu',s:esc(S.name),h:`<div class="menu">${row('rewards','gift','Rewards',giftReady()?'Your daily gift is ready':claimable()?'A mission prize is waiting':'Gifts, missions, awards and stats',giftReady()||claimable())}${row('board','cup','Leaderboard','Rivals and real players')}${row('set','gear','Settings','Name, graphics, sound and account')}</div>`}};
Object.assign(ACT,{go:v=>{sfx.tap();open(v)}});

/* ---------- City Foundation ---------- */
const GIFTS=[1e4,1e5,1e6,1e7,1e8];
const menuPage=(V as any).menu;(V as any).menu=()=>{const r=menuPage();r.h=r.h.replace('<div class="menu">',`<div class="menu"><button data-a="go|ngo"><svg class="i"><use href="#heart"/></svg><span>City Foundation<small>Donate and watch the cities bloom</small></span></button>`);return r};
(V as any).ngo=()=>{const n=beautyLevel(),next=BEAUTY[n];
 return{t:'City Foundation',s:`Level ${n} of ${BEAUTY.length}`,h:`<div class="st" style="margin-top:0"><div>You have given<b class="num">${fmt(S.donated||0)}</b></div><div>${next?'Next step in':'Every step'}<b class="num">${next?fmt(next[0]-(S.donated||0)):'done'}</b></div></div>`+
  BEAUTY.map(([at,name],i)=>`<div class="row"><span class="n">${i<n?'✓':i+1}</span><span>${name}</span><b class="num">${fmt(at)}</b></div>`).join('')+
  `<h3 class="sec">Donate</h3><div class="chips">${GIFTS.map(v=>`<button class="${S.cash<v?'lk':''}" data-a="donate|${v}">${fmt(v)}</button>`).join('')}</div><p class="note">Gifts beautify every city you visit. They do not earn anything back.</p>`}};
Object.assign(ACT,{donate:v=>{const amount=+v;if(S.cash<amount){toast(`You need ${fmt(amount-S.cash)} more`,'bad');return sfx.no()}
 const before=beautyLevel();S.cash-=amount;S.donated=(S.donated||0)+amount;sfx.coin();save();
 if(beautyLevel()>before){sfx.big();beautify();toast(`The city added: ${BEAUTY[beautyLevel()-1][1].toLowerCase()}`,'good')}else toast('Thank you for giving','good');hud();render()}});

/* ---------- mini map on the Map screen: the whole city at a glance, tap to go there ---------- */
const COLS:Record<string,string>={Commercial:'#0b7d47',Office:'#2f86d6',Logistics:'#e08a1c',Industry:'#8a56c9',Special:'#16343c'};
function miniKey(){return `<h3 class="sec" style="margin-top:0">${MAPS[S.map].n}</h3><canvas id="mini" role="img" aria-label="Mini map. Tap to move there." style="width:100%;display:block;border-radius:14px;cursor:pointer;touch-action:pan-y"></canvas>
 <p class="note" style="margin:6px 0 0;display:flex;flex-wrap:wrap;gap:4px 12px">${[['#e4c796','For sale'],['#0b7d47','Shops'],['#2f86d6','Offices'],['#8a56c9','Factories'],['#e08a1c','Logistics'],['#d1431b','Rivals'],['#b9c4c2','Locked']].map(([c,n])=>`<span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${c};margin-right:4px"></i>${n}</span>`).join('')}</p>`}
function drawMini(c:HTMLCanvasElement){const edge=14,w=2*(W.hw+edge),h=2*(W.hd+edge),px=Math.min(2,devicePixelRatio||1),W0=c.clientWidth;if(!W0)return;
 const k=W0/w,H0=Math.round(h*k);if(c.width!==Math.round(W0*px)){c.width=Math.round(W0*px);c.height=Math.round(H0*px);c.style.height=H0+'px'}
 const x=c.getContext('2d');x.setTransform(px*k,0,0,px*k,px*k*w/2,px*k*h/2);
 x.fillStyle='#4fa3c7';x.fillRect(-w/2,-h/2,w,h);x.fillStyle='#7fb35a';x.fillRect(-W.hw-9,-W.hd-9,2*W.hw+18,2*W.hd+18);x.fillStyle='#69757a';x.fillRect(-W.hw-3,-W.hd-3,2*W.hw+6,2*W.hd+6);
 LAYOUT[W.id].forEach((row,r)=>row.split(' ').forEach((t,col)=>{x.fillStyle=t[1]==='p'?'#8ccf7a':t[1]==='k'?'#8b9498':'#ece7da';x.fillRect(col*40-W.hw+3.5,r*40-W.hd+3.5,33,33)}));
 for(const p of PLOTS[W.id]){const s=p.size===2?29:13,b=S.b[p.id];x.fillStyle=p.zone==='H'?'#ffd23d':b?COLS[KINDS[b.k].cat]||'#16343c':S.rv[p.id]?'#d1431b':!plotOpen(p)?'#b9c4c2':'#e4c796';x.fillRect(p.x-s/2,p.z-s/2,s,s)}
 /* where the camera is looking */
 x.strokeStyle='#fff';x.lineWidth=7;x.beginPath();x.arc(C.tx,C.tz,13,0,7);x.stroke();x.strokeStyle='#d1431b';x.lineWidth=3.5;x.stroke();
 c.onclick=e=>{const r=c.getBoundingClientRect(),X=(e.clientX-r.left)/r.width*w-w/2,Z=(e.clientY-r.top)/r.height*h-h/2;sfx.tap();close();goTo(X,Z,110)}}
const mapWithMini=V.map;V.map=()=>{const r=mapWithMini();r.h=miniKey()+r.h;return r};
let miniWait=0;HOOKS.push(dt=>{if(!ui||ui.v!=='map')return;const c=$('mini') as HTMLCanvasElement;if(!c)return;miniWait-=dt;if(c.onclick&&miniWait>0)return;miniWait=.5;drawMini(c)});

/* ---------- Research and mega projects: places for spare cash ---------- */
const menuMore=(V as any).menu;(V as any).menu=()=>{const r=menuMore(),row=(v,icon,name,hint)=>`<button data-a="go|${v}"><svg class="i"><use href="#${icon}"/></svg><span>${name}<small>${hint}</small></span></button>`;
 r.h=r.h.replace('<div class="menu">','<div class="menu">'+row('lab','flag','Research','Permanent bonuses')+row('mega','hq','Mega projects','Stadium, airport and landmark'));return r};
(V as any).lab=()=>({t:'Research',s:`Invested ${fmt(S.rdSpent||0)}`,h:Object.keys(RD).map(k=>{const d=RD[k],l=rdLv(k);return`<div class="good"><div class="top"><h3>${d.n}</h3><b class="num">${l} <small>/ ${d.max}</small></b></div><i class="bar"><i style="width:${l/d.max*100}%"></i></i><p>${d.d}${l?` Now <b>${d.now(l)}</b>.`:''}</p>${l<d.max?btn('study|'+k,'Research',rdCost(k)):'<button class="b off" data-a="say|Fully researched">Fully researched</button>'}</div>`}).join('')});
(V as any).mega=()=>({t:'Mega projects',s:'Built in five stages, off the west coast',h:Object.keys(MEGA).map(k=>{const d=MEGA[k],n=megaStage(k);return`<div class="good"><div class="top"><h3>${d.n}</h3><b class="num">${n} <small>/ 5</small></b></div><i class="bar"><i style="width:${n*20}%"></i></i><p>${d.d}</p>${n<5?btn('raise|'+k,n?'Build stage '+(n+1):'Start building',megaCost(k)):''}${n?`<button class="b alt" data-a="seemega|${k}">View</button>`:''}</div>`}).join('')+'<p class="note">Mega projects count towards your net worth and ranking.</p>'});
Object.assign(ACT,{
 study:k=>{const c=rdCost(k);if(rdLv(k)>=RD[k].max)return;spend(S.cash>=c,c,()=>{S.cash-=c;S.rdSpent=(S.rdSpent||0)+c;S.rd={...S.rd,[k]:rdLv(k)+1};sfx.up();toast(`${RD[k].n}: ${RD[k].now(rdLv(k))}`,'good')});hud()},
 raise:k=>{const c=megaCost(k);if(megaStage(k)>=5)return;spend(S.cash>=c,c,()=>{S.cash-=c;S.mega={...S.mega,[k]:megaStage(k)+1};sfx.big();megaBuild();toast(megaStage(k)===5?`${MEGA[k].n} is complete!`:`${MEGA[k].n}: stage ${megaStage(k)} built`,'good')});hud()},
 seemega:k=>{sfx.tap();if(S.map!==1)sail(1);close();const p=megaSpot(k);goTo(p.x,p.z,k==='tower'?230:150)}});

/* ---------- builders: what is being built, and what happens when it is ready ---------- */
const bizPage=V.biz;V.biz=(a?:any)=>{const r=bizPage(),list=jobs();r.h=r.h.replace('</div>',`</div><div class="good"><div class="top"><h3>Builders</h3><b class="num">${list.length} <small>/ ${builders()} busy</small></b></div>${list.map(id=>`<button class="row" data-a="open|bld|${id}"><span class="n">🏗️</span><span>${KINDS[S.b[id].k].n}<br><small>${pName(PLOT[id])}</small></span>${live('job',id)}</button>`).join('')||'<p>Your builders are free.</p>'}</div>`);return r};
HOOKS.push(()=>{for(const id of finishBuilds())builtNews.push(id);if(!builtNews.length)return;const ids=builtNews.splice(0);
 for(const id of ids){if(!S.b[id])continue;if(PLOT[id].map===S.map)celebrate(id,'Ready')}buildUnits();if(ids.some(i=>S.b[i]&&S.b[i].k==='port'))cranes();
 const last=S.b[ids[ids.length-1]];if(last){sfx.up();toast(ids.length>1?`${ids.length} buildings are ready`:`${KINDS[last.k].n} is ready: level ${last.l}`,'good')}save();hud();if(ui)render()});

/* ---------- the gem screen ---------- */
(V as any).gems=()=>({t:'Gems',s:'Earned by playing',h:`<div class="st" style="margin-top:0"><div>Your 💎 gems${live('gems')}</div><div>Builders<b class="num">${builders()}</b></div></div>
 <div class="good"><div class="top"><h3>Third builder</h3><b class="num">${S.builder3?'✓':'💎'+BUILDER_GEMS}</b></div><p>One more building or upgrade at the same time, for good.</p>${S.builder3?'':`<button class="b ${S.gems<BUILDER_GEMS?'off':''}" data-a="builder3">Hire for 💎${BUILDER_GEMS}</button>`}</div>
 <div class="good"><h3>Finish work now</h3><p>1 gem for every ${GEM_SECONDS/60} minutes left. Open a building under construction.</p></div>
 <div class="good"><h3>Special HQ colours</h3><p>Only for gems.</p><button class="b alt" data-a="gemstyle">Open HQ style</button></div>
 <h3 class="sec">How to earn</h3>${[['Daily gift',`3 (day 7: 15)`],['All three daily missions',ALL_GEMS],['Each weekly mission',WEEK_GEMS],['Each award',AWARD_GEMS]].map(([n,v])=>`<div class="row"><span class="n">💎</span><span>${n}</span><b class="num">${v}</b></div>`).join('')}
 <p class="note">Gems cannot be bought yet, and they never turn into cash.</p>`});
const menuGems=(V as any).menu;(V as any).menu=()=>{const r=menuGems();r.h=r.h.replace('<div class="menu">',`<div class="menu"><button data-a="go|gems"><svg class="i"><use href="#gift"/></svg><span>Gems · 💎 ${S.gems}<small>Builders and special looks</small></span></button>`);return r};
Object.assign(ACT,{
 skipjob:id=>{const c=skipCost(id);if(!skipBuild(id)){sfx.no();return toast(`You need 💎${c-S.gems} more`,'bad')}sfx.coin();save();/* the builders hook finishes it on the next frame */},
 builder3:()=>{if(!hireBuilder()){sfx.no();return toast(`You need 💎${BUILDER_GEMS-S.gems} more`,'bad')}sfx.big();toast('A third builder joined your company','good');save();render()},
 gemstyle:()=>{sfx.tap();open('life',undefined,'HQ style')}});
