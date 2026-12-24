/* ---------- RISK AND RESOURCES: surveyed deposits, orbital research, and disasters with insurance (rules only) ---------- */

/* ---- digging: a mine works a deposit until it is empty, then the ground must be surveyed again ---- */
const GRADES=[[.4,.6,'Poor'],[.35,1,'Fair'],[.2,1.8,'Rich'],[.05,3.5,'Mother lode']] as [number,number,string][];
const SURVEY_TIME=60;
const digs=(id:string)=>!!KINDS[S.b[id].k].dig;
const surveyCost=(id:string)=>Math.max(500,Math.ceil(S.b[id].v*.04));
/* the find is decided when the crew sets out and saved, so reloading cannot change it */
function survey(id:string,luck=Math.random()){const b=S.b[id];if(!b||!digs(id)||b.fresh||b.sv||(b.dep&&b.dep.left>0)||!pay(surveyCost(id)))return false;
 let i=0,q=luck;while(i<GRADES.length-1&&q>=GRADES[i][0])q-=GRADES[i++][0];b.sv=S.t+SURVEY_TIME;b.sg=i;return true}
function digStep(){const found:string[]=[];for(const id in S.b){const b=S.b[id];if(!b.sv||S.t<b.sv)continue;
  /* about 40 minutes of digging at the level the mine has now, times the grade */
  const total=Math.max(1,factoryRate(b.k,PLOT[id].map,b.l)*2400*GRADES[b.sg||0][1]*(1+.15*(S.space.sats.geo||0)));b.dep={left:total,total,g:b.sg||0};delete b.sv;delete b.sg;found.push(id)}return found}

/* ---- the orbital research centre at ASTRA ---- */
const LAB_COST=25e8;
const ORB:Record<string,{n:string;d:string;base:number;max:number;now:(l:number)=>string}>={
 engine:{n:'Rocket engines',d:'Cheaper satellite launches.',base:1e9,max:5,now:l=>`launches ${l*8}% cheaper`},
 drill:{n:'Deep drills',d:'Excavators and oil rigs dig faster.',base:8e8,max:5,now:l=>`digging ${l*15}% faster`},
 cell:{n:'Battery chemistry',d:'Battery and electric car plants make more.',base:1e9,max:5,now:l=>`output +${l*15}%`},
 frame:{n:'Quake-proof frames',d:'Fewer buildings are lost in disasters.',base:12e8,max:5,now:l=>`losses ${l*12}% lower`},
 radar:{n:'Early warning',d:'More time to prepare for a disaster.',base:6e8,max:4,now:l=>`${l*15} more seconds of warning`},
 drive:{n:'Deep space drive',d:'Station modules, Moon trips and probes take less time.',base:15e8,max:4,now:l=>`trips ${l*10}% shorter`}};
const orbLv=(k:string)=>(S.space.orb&&S.space.orb[k])||0, orbCost=(k:string)=>ORB[k].base*2.5**orbLv(k);
function buyLab(){if(S.space.built<3||S.space.lab||!pay(LAB_COST))return false;S.space.lab=1;S.space.spent+=LAB_COST;return true}
function orbStudy(k:string){const c=orbCost(k);if(!S.space.lab||!ORB[k]||orbLv(k)>=ORB[k].max||!pay(c))return false;S.space.orb={...S.space.orb,[k]:orbLv(k)+1};S.space.spent+=c;return true}

/* ---- disasters: every 10 to 15 minutes of play, never while away, never before a company has six buildings ---- */
const DISASTERS:Record<string,{n:string;d:string;tip:string}>={
 quake:{n:'Earthquake',d:'Worn buildings are the first to fall.',tip:'Repair worn buildings: wear makes them weaker.'},
 typhoon:{n:'Typhoon',d:'Buildings near the shore take the worst of it.',tip:'The middle of an island is the safest place.'},
 fire:{n:'Fire',d:'A building will burn down unless it is put out.',tip:'Send the fire brigade before the time runs out.'}};
const DIS_GAP=600, BURN_TIME=45, INSURE_PAYS=.7, REBUILD=.85;
const disGap=(luck:number)=>DIS_GAP+luck*300;
const warnTime=()=>60+15*orbLv('radar')+10*(S.space.sats.met||0);
const standingOn=(m:number)=>Object.keys(S.b).filter(i=>PLOT[i].map===m&&!S.b[i].fresh);
const worthOn=(m:number)=>standingOn(m).reduce((a,i)=>a+S.b[i].v,0);
const prepCost=()=>Math.max(500,Math.ceil(worthOn(S.dis.now?S.dis.now.map:S.map)*.004));
const insureCost=()=>Math.max(1000,Math.ceil(Object.values(S.b).reduce((a,b)=>a+b.v,0)*.02));
const insured=()=>CLOCK.ready&&S.dis.ins>CLOCK.now();
function insure(){if(!CLOCK.ready||insured()||!pay(insureCost()))return false;S.dis.ins=CLOCK.now()+864e5;return true}
function prepare(){const n=S.dis.now;if(!n||n.fire||n.prep||!pay(prepCost()))return false;n.prep=1;return true}
/* how hard it hits, after research, weather satellites and sandbags */
const harm=()=>(1-.12*orbLv('frame'))*(1-.1*(S.space.sats.met||0))*(S.dis.now&&S.dis.now.prep?.4:1);
/* 0 in the middle of an island, 1 at the shore */
const coast=(id:string)=>{const p=PLOT[id],all=PLOTS[p.map],mx=Math.max(...all.map(q=>Math.abs(q.x))),mz=Math.max(...all.map(q=>Math.abs(q.z)));return Math.max(Math.abs(p.x)/mx,Math.abs(p.z)/mz)};
/* call often; returns 'warn' when one is announced, or what it did when it strikes */
function disStep(rand:()=>number=Math.random):any{const d=S.dis,n=d.now;
 if(n){if(S.t<n.at)return null;if(n.k==='fire'&&!n.fire){const pool=standingOn(n.map).filter(i=>A.canSell(i));if(!pool.length){d.now=null;return null}
   const small=pool.filter(i=>S.b[i].v<=worthOn(n.map)*.15),from=small.length?small:pool;n.fire=from[Math.floor(rand()*from.length)];n.at=S.t+BURN_TIME;return{k:'fire',start:n.fire}}
  return disHit(rand)}
 if(!d.next){d.next=S.t+disGap(rand());return null}
 if(S.t<d.next)return null;
 d.next=S.t+disGap(rand());
 if(Object.keys(S.b).filter(i=>!S.b[i].fresh).length<6)return null;
 const maps=S.maps.slice().sort((a,b)=>standingOn(b).length-standingOn(a).length),map=standingOn(S.map).length>=4?S.map:maps[0],ks=Object.keys(DISASTERS);
 d.now={k:ks[Math.floor(rand()*ks.length)],map,at:S.t+warnTime(),prep:0};return'warn'}
function disHit(rand:()=>number){const d=S.dis,n=d.now,h=harm(),pool=standingOn(n.map).filter(i=>A.canSell(i)),fell:string[]=[],hurt:string[]=[],all=worthOn(n.map);
 let want=n.k==='fire'?1:Math.min(3,Math.round(pool.length*.04)+(rand()<.5?1:0));
 const weak=(i:string)=>(n.k==='quake'?1+(S.b[i].wear||0)/20:.3+coast(i)**3*2)*(.4+rand());
 const order=n.k==='fire'?[n.fire].filter(i=>S.b[i]):pool.map(i=>[weak(i),i] as [number,string]).sort((a,b)=>b[0]-a[0]).map(q=>q[1]);
 /* never more than a tenth of what stands there, unless a fire was left to burn */
 let budget=all*.1;for(const i of order){if(want<=0)break;const v=S.b[i].v;if(n.k!=='fire'&&v>budget)continue;want--;budget-=v;if(rand()<(n.k==='fire'?1:.9*h))fell.push(i)}
 for(const i of pool)if(!fell.includes(i)&&(n.k==='fire'?S.b[n.fire]&&Math.hypot(PLOT[i].x-PLOT[n.fire].x,PLOT[i].z-PLOT[n.fire].z)<20:rand()<.45*(n.k==='typhoon'?.5+coast(i)*.7:1))){S.b[i].wear=Math.min(50,(S.b[i].wear||0)+Math.round((12+18*rand())*h));hurt.push(i)}
 let lost=0;for(const i of fell){const b=S.b[i];lost+=b.v;d.lost.unshift({id:i,k:b.k,l:b.l,v:b.v,p:b.p||0,mgr:b.mgr||0});delete S.b[i]}d.lost=d.lost.slice(0,8);
 const paid=insured()?Math.floor(lost*INSURE_PAYS):0;S.cash+=paid;d.now=null;d.count++;d.last={k:n.k,map:n.map,fell:fell.length,hurt:hurt.length,lost,paid};
 return{k:n.k,map:n.map,fell,hurt,lost,paid}}
/* the fire brigade: the building stands, though scorched */
const douseCost=()=>S.dis.now&&S.b[S.dis.now.fire]?Math.max(300,Math.ceil(S.b[S.dis.now.fire].v*.1*harm())):0;
function douse(){const n=S.dis.now;if(!n||!n.fire||!S.b[n.fire]||!pay(douseCost()))return false;S.b[n.fire].wear=Math.min(50,(S.b[n.fire].wear||0)+15);S.dis.now=null;S.dis.count++;return true}
const rebuildCost=(q:any)=>Math.ceil(q.v*REBUILD);
/* puts a lost building back as it was, on the same lot */
function rebuild(i:number){const q=S.dis.lost[i];if(!q||!vacant(PLOT[q.id])||!freeBuilders()||!pay(rebuildCost(q)))return false;const b:Biz={k:q.k,l:q.l,v:q.v,fresh:1};if(q.p)b.p=q.p;if(q.mgr)b.mgr=q.mgr;S.b[q.id]=b;startWork(b,rebuildCost(q));S.dis.lost.splice(i,1);return true}

/* ---- expeditions: unknown islands are found by sending a ship. Timed by CLOCK, so it sails on while the player is away ---- */
const known=(m:number)=>!(MAPS as any)[m].hide||S.maps.includes(m)||S.exp.known.includes(m);
const knownMaps=()=>Object.keys(MAPS).map(Number).filter(known);
const exploreCost=(m:number)=>Math.ceil(MAPS[m].cost*.1), exploreTime=(m:number)=>(MAPS as any)[m].trip*6e4;
function explore(m:number){if(!CLOCK.ready||S.exp.trip||!MAPS[m]||known(m)||!pay(exploreCost(m)))return false;S.exp.trip={m,from:S.map,at:CLOCK.now(),end:CLOCK.now()+exploreTime(m)};return true}
function exploreStep(){const t=S.exp.trip;if(!t||!CLOCK.ready||CLOCK.now()<t.end)return 0;S.exp.trip=null;S.exp.known=[...S.exp.known,t.m];return t.m}

/* ---- Rocket HQ grows taller: levels 6 to 10, each for good and each twice the price of the last ---- */
const TOWER_MAX=5, towerCost=(n=S.tower.lv)=>3e10*2**n, towerTime=(n=S.tower.lv)=>(n+1)*2*HOUR;
function towerUp(){if(S.hq<4||!CLOCK.ready||S.tower.end||S.tower.lv>=TOWER_MAX||!pay(towerCost()))return false;S.tower.end=CLOCK.now()+towerTime();return true}
function towerStep(){if(!S.tower.end||!CLOCK.ready||CLOCK.now()<S.tower.end)return false;S.tower={lv:S.tower.lv+1,end:0};return true}

/* ---- the Mars colony: every stage takes goods from storage, then cash and a voyage ---- */
const MARS=[
 {n:'Landing site',d:'A pad, a beacon and the first supplies.',cost:5e10,h:2,need:{alum:800,fuel:400}},
 {n:'Solar field',d:'Power for everything that follows.',cost:8e10,h:4,need:{batt:800,chip:200}},
 {n:'Habitat domes',d:'Room for the first hundred settlers.',cost:12e10,h:6,need:{glass:2000,alum:1500}},
 {n:'Greenhouses',d:'Fresh food on the red planet.',cost:18e10,h:8,need:{food:2000,plastic:1500}},
 {n:'Mars factory',d:'Builds with what the ground gives.',cost:25e10,h:12,need:{mach:500,steel:2000,chip:500}},
 {n:'Mars City',d:'A second home for your company.',cost:4e11,h:24,need:{ev:200,drone:400,jewel:50}}] as {n:string;d:string;cost:number;h:number;need:Record<string,number>}[];
const marsOpen=()=>S.hq>=4&&S.space.built>=3&&S.deep.st>=3;
const marsShort=()=>{const m=MARS[S.mars.st];return m?Object.keys(m.need).filter(g=>(S.mars.got[g]||0)<m.need[g]):[]};
/* loads whatever storage holds towards this stage; returns how many units went aboard */
function marsLoad(){const m=MARS[S.mars.st];if(!marsOpen()||!m||S.mars.end)return 0;let n=0;for(const g of marsShort()){const q=Math.min(Math.floor(have(g)),m.need[g]-(S.mars.got[g]||0));if(q>0){S.stock[g]=have(g)-q;S.mars.got[g]=(S.mars.got[g]||0)+q;n+=q}}return n}
function marsGo(){const m=MARS[S.mars.st];if(!marsOpen()||!m||S.mars.end||!CLOCK.ready||marsShort().length||!pay(m.cost))return false;S.space.spent+=m.cost;S.mars.end=CLOCK.now()+m.h*HOUR*tripShare();return true}
function marsStep(){if(!S.mars.end||!CLOCK.ready||CLOCK.now()<S.mars.end)return 0;S.mars={st:S.mars.st+1,end:0,got:{}};return S.mars.st}

/* ---- the command centre: one press for every island ---- */
const idleMines=()=>Object.keys(S.b).filter(i=>digs(i)&&!S.b[i].fresh&&!S.b[i].sv&&!(S.b[i].dep&&S.b[i].dep.left>0));
const surveyAllCost=()=>idleMines().reduce((a,i)=>a+surveyCost(i),0);
function surveyAll(){let n=0;for(const i of idleMines().sort((a,b)=>surveyCost(a)-surveyCost(b)))if(survey(i))n++;return n}
const canRebuild=()=>S.dis.lost.filter(q=>vacant(PLOT[q.id]));
function rebuildAll(){const done:string[]=[];for(let i=0;i<S.dis.lost.length;){const id=S.dis.lost[i].id;if(rebuild(i))done.push(id);else i++}return done}
const islandIncome=(m:number)=>standing().filter(i=>PLOT[i].map===m).reduce((a,i)=>a+incOf(i),0);

/* ---------- satellites do not last for ever: they run dry, and now and then a meteor comes their way ---------- */
const SAT_LIFE=5*24*HOUR,SAT_LOW=24*HOUR,FALL_TIME=600,ROCK_TIME=90,ROCK_HIT=.5,JOIN_COST=2e9;
const birdCount=(k:string)=>S.space.big[k]?1:S.space.sats[k];
const satLife=(k:string)=>SAT_LIFE*(S.space.big[k]?2:1);
/* keep one fuel gauge for each satellite; 0 means it has not been set because the server time was not in */
function fuelSync(){const s=S.space,now=CLOCK.now();for(const k in SATS){if(s.big[k]&&s.sats[k]<3)s.big[k]=0;const n=birdCount(k),f=s.fuel[k]||(s.fuel[k]=[]);while(f.length>n)f.pop();while(f.length<n)f.push(0);if(CLOCK.ready)f.forEach((e,i)=>{if(!e)f[i]=now+satLife(k)*(.88+.12*Math.random())})}}
const fuelLeft=(k:string,i:number)=>{const e=(S.space.fuel[k]||[])[i];return !e||!CLOCK.ready?1:Math.max(0,Math.min(1,(e-CLOCK.now())/satLife(k)))};
const refuelCost=(k:string,i:number)=>{const f=S.space.fall,down=!!f&&f.k===k&&f.i===i;return Math.ceil(4e8*SATS[k].x*(S.space.big[k]?2:1)*(down?1.5:Math.max(.1,1-fuelLeft(k,i)))/1e6)*1e6};
function refuel(k:string,i:number){if(!CLOCK.ready||i>=birdCount(k)||!pay(refuelCost(k,i)))return false;fuelSync();S.space.fuel[k][i]=CLOCK.now()+satLife(k);const f=S.space.fall;if(f&&f.k===k&&f.i===i)S.space.fall=null;return true}
/* everything under four fifths */
const thirsty=()=>Object.keys(SATS).flatMap(k=>Array.from({length:birdCount(k)},(_,i)=>[k,i] as [string,number])).filter(([k,i])=>fuelLeft(k,i)<.8);
const refuelAllCost=()=>thirsty().reduce((a,[k,i])=>a+refuelCost(k,i),0);
function refuelAll(){const l=thirsty();if(!l.length||S.cash<refuelAllCost())return 0;for(const[k,i]of l)refuel(k,i);return l.length}
/* three of a kind become one large satellite: the same bonus, twice the life, one place in the sky */
function joinSats(k:string){const s=S.space;if(s.big[k]||s.sats[k]<3||s.rock?.k===k||!pay(JOIN_COST))return false;s.big[k]=1;s.fuel[k]=[0];if(s.fall?.k===k)s.fall=null;if(k==='sea'&&S.sea.aim)for(const q of['sea1','sea2'])delete S.sea.aim[q];fuelSync();return true}
/* a large one loses a third and falls back into two small ones */
function loseSat(k:string,i:number){const s=S.space,f=s.fuel[k]||[];if(s.big[k]){s.big[k]=0;s.sats[k]=2;s.fuel[k]=[f[0]||0,f[0]||0]}else{s.sats[k]--;f.splice(i,1);if(k==='sea'&&S.sea.aim){const a=S.sea.aim,l=[0,1,2].filter(q=>q!==i).map(q=>a['sea'+q]);for(const q of[0,1,2])delete a['sea'+q];l.forEach((m,q)=>{if(m)a['sea'+q]=m})}}
 for(const q of['fall','rock']as const){const e=s[q];if(e&&e.k===k){if(e.i===i)s[q]=null;else if(e.i>i)e.i--}}fuelSync()}
const dodgeCost=()=>{const r=S.space.rock;return r?3e8*SATS[r.k].x*(S.space.big[r.k]?2:1):0};
function dodge(){if(!S.space.rock||!pay(dodgeCost()))return false;S.space.rock=null;return true}
/* ---- where it comes down ---- */
const CITY_ODDS=.1,DROP_TIME=45,DROP_FALL=8,SALVAGE_TIME=180,JUNK_LIFE=1800;
const isleDir=(m:number)=>{const[a,o]=WHERE[m].map(v=>v*Math.PI/180);return[Math.cos(a)*Math.sin(o),Math.sin(a),Math.cos(a)*Math.cos(o)]};
/* open water near one of your islands, with a clear run for a ship from its shore */
function seaSpot(luck=Math.random):Spot{const all=Object.keys(WHERE).map(Number),off=(p:number[],m:number)=>{const q=isleDir(m);return Math.acos(Math.max(-1,Math.min(1,p[0]*q[0]+p[1]*q[1]+p[2]*q[2])))-shoreOf(m)};let last:number[]=null,lm=1;
 for(let t=0;t<120;t++){const m=S.maps[Math.floor((luck()+t*.31)%1*S.maps.length)],u=isleDir(m),l=Math.hypot(u[0],u[2]),e=[u[2]/l,0,-u[0]/l],n=[u[1]*e[2]-u[2]*e[1],u[2]*e[0]-u[0]*e[2],u[0]*e[1]-u[1]*e[0]],a=(luck()+t*.137)%1*6.2832,far=shoreOf(m)+.09+.12*luck();
  const at=(r:number)=>u.map((v,i)=>v*Math.cos(r)+(e[i]*Math.cos(a)+n[i]*Math.sin(a))*Math.sin(r));last=at(far);lm=m;if(all.every(q=>off(last,q)>.06)&&[.3,.6].every(k=>all.every(q=>q===m||off(at(shoreOf(m)+(far-shoreOf(m))*k),q)>.02)))break}
 return{m:lm,u:last,id:''}}
function dropSpot(luck=Math.random):Spot{const maps=S.maps.filter(m=>standingOn(m).length>=4);if(maps.length&&luck()<CITY_ODDS){const m=maps[Math.floor(luck()*maps.length)],l=standingOn(m);return{m,u:isleDir(m),id:l[Math.floor(luck()*l.length)]}}return seaSpot(luck)}
/* while there is still time, a tug can push it out to sea */
const aimed=()=>{const s=S.space;return s.drop&&s.drop.to.id&&s.drop.left>DROP_FALL?s.drop:s.fall&&s.fall.to&&s.fall.to.id?s.fall:null};
const divertCost=()=>{const a=aimed();return a?25e7*SATS[a.k].x:0};
function divert(luck=Math.random){const a=aimed();if(!a||!pay(divertCost()))return false;a.to=seaSpot(luck);return true}
function salvage(i:number){const q=S.space.junk[i];if(!q||q.trip!==undefined||!shipCount())return false;q.trip=SALVAGE_TIME;return true}
interface SkyNews{t:'fall'|'burn'|'rock'|'hit'|'miss'|'sea'|'city'|'salvage';k:string;i:number;id?:string;saved?:boolean;val?:number}
/* runs while the player is here: nothing is lost behind their back. Returns what just happened */
function stepSats(dt:number,luck=Math.random):SkyNews|null{
 const s=S.space,away=dt>5;fuelSync();
 for(const q of s.junk){if(q.trip!==undefined){q.trip-=dt;if(q.trip<=0){s.junk=s.junk.filter(j=>j!==q);S.cash+=q.val;return{t:'salvage',k:q.k,i:0,val:q.val}}}else if(!away)q.left-=dt}s.junk=s.junk.filter(q=>q.trip!==undefined||q.left>0);
 if(s.drop&&!away){s.drop.left-=dt;if(s.drop.left<=0){const{k,to}=s.drop;s.drop=null;const b=to.id&&S.b[to.id];if(b){const saved=insured();b.wear=Math.max(b.wear||0,saved?15:50);return{t:'city',k,i:0,id:to.id,saved}}if(!to.id){if(s.junk.length>2)s.junk.shift();s.junk.push({k,u:to.u,m:to.m,val:5e8*SATS[k].x,left:JUNK_LIFE});return{t:'sea',k,i:0}}}}
 if(!satCount()){s.rock=s.fall=null;return null}if(away){s.rock=null;return null}
 if(s.fall){s.fall.left-=dt;if(s.fall.left<=0){const{k,i,to}=s.fall;loseSat(k,i);s.drop={k,to:to||dropSpot(luck),left:DROP_FALL};return{t:'burn',k,i}}}
 else if(CLOCK.ready)for(const k in SATS)for(let i=0;i<birdCount(k);i++)if(fuelLeft(k,i)<=0){s.fall={k,i,left:FALL_TIME,to:dropSpot(luck)};return{t:'fall',k,i}}
 if(s.rock){s.rock.left-=dt;if(s.rock.left<=0){const{k,i}=s.rock;s.rock=null;if(luck()<ROCK_HIT){loseSat(k,i);s.drop={k,to:dropSpot(luck),left:DROP_TIME};return{t:'hit',k,i}}return{t:'miss',k,i}}}
 else if(!s.next)s.next=S.t+1500+luck()*1500;
 else if(S.t>=s.next){s.next=S.t+2400+luck()*1800;const l=Object.keys(SATS).flatMap(k=>Array.from({length:birdCount(k)},(_,i)=>[k,i] as [string,number])),[k,i]=l[Math.floor(luck()*l.length)%l.length],total=ROCK_TIME+10*(s.sats.met||0);s.rock={k,i,left:total,total};return{t:'rock',k,i}}
 return null}

/* ---------- the steward: paid by the day, does the chosen jobs, one at a time, never for more than a tenth of the cash ---------- */
const stewOn=()=>CLOCK.ready&&S.stew.until>CLOCK.now();
const stewWage=()=>{const v=Math.max(2e4,netWorth()*4e-4),p=10**(Math.floor(Math.log10(v))-1);return Math.round(v/p)*p};
function hireStew(){if(!CLOCK.ready||!pay(stewWage()))return false;S.stew.until=Math.max(CLOCK.now(),S.stew.until)+864e5;return true}
function stewNote(d:string,c:number){S.stew.log.unshift({d,c});S.stew.log.length=Math.min(8,S.stew.log.length);S.stew.spent+=c}
let fixAt=-1e9;
function stewStep():{d:string;id?:string}|null{
 if(!stewOn())return null;const j=S.stew.on,ok=(c:number)=>c<=S.cash*.1,had=S.cash,done=(d:string,id?:string)=>{stewNote(d,Math.max(0,had-S.cash));return{d,id}},n=S.dis.now,f=S.space.fall,r=S.sea.raid;
 if(j.safe&&n){if(n.fire){if(ok(douseCost())&&douse())return done('Put out a fire',n.fire)}else if(!n.prep&&n.k!=='fire'&&ok(prepCost())&&prepare())return done('Secured buildings before a disaster')}
 if(j.raid&&r&&ok(r.ransom)&&endRaid('pay'))return done('Paid a ransom to pirates');
 if(j.rock&&S.space.rock&&ok(dodgeCost())&&dodge())return done('Moved a satellite away from a meteor');
 if(j.fuel&&f&&ok(refuelCost(f.k,f.i))&&refuel(f.k,f.i))return done('Saved a falling satellite');
 if(j.rock&&aimed()&&ok(divertCost())&&divert())return done('Pushed wreckage out to sea');
 if(j.fuel)for(const k in SATS)for(let i=0;i<birdCount(k);i++)if(fuelLeft(k,i)<.25&&ok(refuelCost(k,i))&&refuel(k,i))return done('Refuelled a satellite');
 if(j.ins&&standing().length&&!insured()&&ok(insureCost())&&insure())return done('Renewed the insurance');
 if(j.fix&&(S.t-fixAt>60||S.t<fixAt)){fixAt=S.t;const c=repairTotal();if(c&&ok(c)&&standing().some(i=>(S.b[i].wear||0)>=5)){const k=repairAll();if(k)return done(`Repaired ${k} building${k>1?'s':''}`)}}
 if(j.mine&&idleMines().length&&ok(surveyAllCost())){const k=surveyAll();if(k)return done(`Sent ${k} survey crew${k>1?'s':''}`)}
 if(j.junk&&shipCount()){const i=S.space.junk.findIndex(q=>q.trip===undefined);if(i>=0&&salvage(i))return done('Sent a ship for wreckage')}
 return null}
/* is somebody already dealing with it? Then there is no need to shout */
const minded=(k:string)=>stewOn()&&!!S.stew.on[k];
