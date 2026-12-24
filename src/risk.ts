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
