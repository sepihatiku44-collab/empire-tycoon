/* ---------- ECONOMY: data, state and rules. No drawing in this script. ---------- */
const KINDS:Record<string,Kind>={
 shop1:{n:'Small shop',cat:'Commercial',zone:'C',size:1,price:5e3,inc:50,work:4,d:'Corner store. Cheap and quick to pay back.'},
 shop2:{n:'Medium shop',cat:'Commercial',zone:'C',size:1,price:5e4,inc:500,work:14,d:'Supermarket with its own pole sign.'},
 shop3:{n:'Large shop',cat:'Commercial',zone:'C',size:1,price:25e4,inc:2500,work:45,d:'Department store with a corner rotunda.'},
 mall:{n:'Shopping mall',cat:'Commercial',zone:'C',size:2,price:2e6,inc:2e4,work:320,d:'Glass atrium, two wings and a full car park.'},
 off1:{n:'Small office',cat:'Office',zone:'C',size:1,price:12e3,inc:115,work:8,d:'Brick studio rented to young companies.'},
 off2:{n:'Large office',cat:'Office',zone:'C',size:1,price:6e5,inc:5800,work:120,d:'Glass mid-rise for corporate tenants.'},
 off3:{n:'Corporate tower',cat:'Office',zone:'C',size:2,price:8e6,inc:78e3,work:900,d:'Stepped skyscraper on premium land.'},
 garage:{n:'Garage',cat:'Logistics',zone:'I',size:1,price:4e4,inc:120,work:6,hq:1,d:'Parks 4 company vehicles per level.'},
 ware:{n:'Warehouse',cat:'Logistics',zone:'I',size:1,price:12e4,inc:900,work:20,hq:1,d:'+4% cargo value per level. Unlocks better cargo.'},
 yard:{n:'Container yard',cat:'Logistics',zone:'I',size:2,price:6e5,inc:4200,work:35,hq:1,d:'+8% cargo value per level.'},
 term:{n:'Train terminal',cat:'Logistics',zone:'I',size:2,price:9e5,inc:3500,work:60,hq:1,d:'Runs 1 cargo train per level.'},
 port:{n:'Port facility',cat:'Logistics',zone:'P',size:2,price:6e5,inc:6000,work:140,hq:2,d:'Cranes on the quay. Runs 1 cargo ship per level, up to 5 of each kind.'},
 farm:{n:'Grain farm',cat:'Industry',zone:'F',size:1,price:8e3,inc:0,work:8,out:'grain',rate:.8,maps:[1,6],d:'Fields, a barn and a silo.'},
 timber:{n:'Timber camp',cat:'Industry',zone:'F',size:1,price:1e4,inc:0,work:10,out:'wood',rate:.8,maps:[1,6],d:'Fells and stacks logs.'},
 quarry:{n:'Sand quarry',cat:'Industry',zone:'F',size:1,price:9e3,inc:0,work:9,out:'sand',rate:.9,maps:[1,7,8],d:'Digs and sorts sand for glass.'},
 mine:{n:'Iron mine',cat:'Industry',zone:'F',size:1,price:15e3,inc:0,work:16,out:'iron',rate:.8,maps:[7],d:'A headframe over rich ore.'},
 well:{n:'Oil well',cat:'Industry',zone:'F',size:1,price:25e3,inc:0,work:12,out:'oil',rate:.9,maps:[8],d:'Pumps crude into storage tanks.'},
 foodp:{n:'Food plant',cat:'Industry',zone:'F',size:1,price:4e4,inc:0,work:30,out:'food',rate:.5,in:{grain:2},d:'Turns grain into packaged food.'},
 furnw:{n:'Furniture works',cat:'Industry',zone:'F',size:1,price:5e4,inc:0,work:34,out:'furn',rate:.5,in:{wood:2},d:'Turns timber into furniture.'},
 glassw:{n:'Glassworks',cat:'Industry',zone:'F',size:1,price:35e3,inc:0,work:26,out:'glass',rate:.5,in:{sand:2},d:'Melts sand into sheet glass.'},
 mill:{n:'Steel mill',cat:'Industry',zone:'F',size:1,price:55e3,inc:0,work:45,out:'steel',rate:.5,in:{iron:2},d:'Smelts iron ore into steel.'},
 refin:{n:'Refinery',cat:'Industry',zone:'F',size:1,price:6e4,inc:0,work:40,out:'plastic',rate:.5,in:{oil:2},d:'Refines crude oil into plastic.'},
 machf:{n:'Machine factory',cat:'Industry',zone:'F',size:2,price:5e5,inc:0,work:150,out:'mach',rate:.25,in:{steel:2,plastic:1},d:'Builds industrial machines.'},
 elecf:{n:'Electronics plant',cat:'Industry',zone:'F',size:2,price:7e5,inc:0,work:180,out:'elec',rate:.25,in:{glass:2,plastic:1,steel:1},d:'Assembles screens and devices.'},
 carf:{n:'Car plant',cat:'Industry',zone:'F',size:2,price:12e5,inc:0,work:260,out:'car',rate:.25,in:{steel:3,glass:2,plastic:1},d:'A full assembly line.'},
 dronef:{n:'Drone company',cat:'Industry',zone:'F',size:2,price:6e5,inc:0,work:120,out:'drone',rate:.3,in:{plastic:2,alum:1},d:'Designs and builds drones. Sells to every state.'},
 oilgas:{n:'Oil and gas terminal',cat:'Industry',zone:'O',size:2,price:8e5,inc:0,work:160,out:'fuel',rate:.8,in:{oil:2},d:'A seaside plant that refines crude into fuel and gas.'},
 digcu:{n:'Copper excavation',cat:'Industry',zone:'F',size:1,price:4e4,inc:0,work:24,out:'copper',rate:.9,maps:[9],dig:1,d:'An open pit. Survey the ground, then dig the deposit out.'},
 digli:{n:'Lithium field',cat:'Industry',zone:'F',size:1,price:6e4,inc:0,work:18,out:'lithium',rate:.8,maps:[10],dig:1,d:'Brine wells and drying ponds over a surveyed deposit.'},
 rig:{n:'Offshore oil rig',cat:'Industry',zone:'W',size:2,price:3e5,inc:0,work:90,out:'oil',rate:7,maps:[11],dig:1,d:'Drills a surveyed field under the sea. Huge output.'},
 digco:{n:'Coal mine',cat:'Industry',zone:'F',size:1,price:35e3,inc:0,work:26,out:'coal',rate:1,maps:[12],dig:1,d:'Strips black seams from an open pit.'},
 digba:{n:'Bauxite excavation',cat:'Industry',zone:'F',size:1,price:7e4,inc:0,work:26,out:'bauxite',rate:.9,maps:[13],dig:1,d:'Scoops red earth, the ore of aluminium.'},
 digau:{n:'Gold mine',cat:'Industry',zone:'F',size:1,price:16e4,inc:0,work:34,out:'gold',rate:.3,maps:[14],dig:1,d:'Little gold, but worth every truckload.'},
 digre:{n:'Rare earth excavation',cat:'Industry',zone:'F',size:1,price:2e5,inc:0,work:30,out:'rare',rate:.35,maps:[15],dig:1,d:'Metals that every microchip needs.'},
 digdi:{n:'Diamond mine',cat:'Industry',zone:'F',size:1,price:3e5,inc:0,work:36,out:'diamond',rate:.15,maps:[16],dig:1,d:'A frozen pit over a diamond pipe.'},
 alumw:{n:'Aluminium smelter',cat:'Industry',zone:'F',size:1,price:15e4,inc:0,work:70,out:'alum',rate:.4,in:{bauxite:2,coal:1},hq:1,d:'Turns bauxite and coal into aluminium.'},
 chipf:{n:'Microchip plant',cat:'Industry',zone:'F',size:2,price:3e6,inc:0,work:280,out:'chip',rate:.25,in:{rare:1,copper:2,glass:1},hq:3,d:'Clean rooms that print microchips.'},
 jewel:{n:'Jewellery house',cat:'Industry',zone:'F',size:1,price:6e5,inc:0,work:40,out:'jewel',rate:.15,in:{gold:1,diamond:1},hq:3,d:'Sets diamonds in gold. Sold in every state.'},
 battw:{n:'Battery plant',cat:'Industry',zone:'F',size:1,price:12e4,inc:0,work:60,out:'batt',rate:.4,in:{lithium:2,copper:2},hq:2,d:'Turns lithium and copper into batteries.'},
 evf:{n:'Electric car plant',cat:'Industry',zone:'F',size:2,price:2e6,inc:0,work:240,out:'ev',rate:.25,in:{batt:3,alum:2,steel:1,glass:2},hq:2,d:'Electric cars, sold in every state.'},
};
const INC=[1,2,3.5,6,10], UPC=[1.4,3.2,7,16];   // income multiple per level, upgrade cost as a multiple of price
const HQS=[
 {n:'Small Office',cost:0,b:0,un:'Shops and small offices'},
 {n:'Large Office',cost:4e4,b:.05,un:'Logistics: garage, warehouse, trains and the Industrial Zone'},
 {n:'Corporate HQ',cost:8e6,b:.1,un:'The port, cargo ships and Metropolitan City'},
 {n:'Mega Corporate HQ',cost:8e8,b:.15,un:'International maps'},
 {n:'Rocket HQ',cost:2e10,b:.25,un:'Global bonus: +25% income to all businesses',map:5},
];
const MAPS={
 1:{n:'Starter City',cost:0,hq:0,m:1,trade:1,d:'Where it all begins'},
 2:{n:'Industrial Island',cost:5e5,hq:1,m:3,trade:2,d:'Smokestacks, yards and railheads'},
 3:{n:'Metropolitan City',cost:5e7,hq:2,m:8,trade:4,d:'Dense blocks and premium land'},
 4:{n:'International Port',cost:5e8,hq:3,m:20,trade:9,d:'Deep water and container trade'},
 5:{n:'Global Business District',cost:3e9,hq:3,m:50,trade:20,d:'The skyline of the future'},
 6:{n:'Timber Coast',cost:6e4,hq:0,m:1,trade:1,free:1,d:'Forests and farms. Cheap timber and grain.'},
 7:{n:'Iron Highlands',cost:25e4,hq:1,m:2,trade:1,free:1,d:'The only iron mines.'},
 8:{n:'Oil Desert Bay',cost:15e5,hq:1,m:4,trade:1,free:1,d:'The only oil wells.'},
 9:{n:'Copper Ridge',cost:4e6,hq:1,m:5,trade:1,free:1,d:'Open pits rich in copper'},
 10:{n:'Lithium Flats',cost:4e7,hq:2,m:10,trade:1,free:1,d:'Salt flats over lithium brine'},
 11:{n:'Deepwater Field',cost:2e8,hq:2,m:15,trade:1,free:1,d:'A service base for oil rigs out at sea'},
 /* found only by expedition: `trip` is minutes at sea */
 12:{n:'Coal Island',cost:8e6,hq:1,m:6,trade:1,free:1,hide:1,trip:5,d:'Black seams close to the surface'},
 13:{n:'Bauxite Bay',cost:6e7,hq:2,m:12,trade:1,free:1,hide:1,trip:10,d:'Red hills full of aluminium ore'},
 14:{n:'Gold Peaks',cost:5e8,hq:3,m:20,trade:1,free:1,hide:1,trip:20,d:'Gold in the rivers and the rock'},
 15:{n:'Rare Earth Isle',cost:15e8,hq:3,m:30,trade:1,free:1,hide:1,trip:30,d:'Strange minerals for microchips'},
 16:{n:'Frost Island',cost:4e9,hq:4,m:40,trade:1,free:1,hide:1,trip:45,d:'Diamonds under the snow'},
};
const DIST={
 F:{n:'Factory Belt',cost:3e4,hq:0},A:{n:'Starter Town',cost:0,hq:0},B:{n:'Commercial City',cost:2e4,hq:0},C:{n:'Downtown',cost:4e5,hq:1},
 D:{n:'Industrial Zone',cost:6e4,hq:1},E:{n:'Port',cost:3e5,hq:2},G:{n:'Energy Coast',cost:2.5e5,hq:1}};
const CARGO={
 food:{n:'Food',v:5e3,need:0,c:'#6cc04a'},cons:{n:'Consumer goods',v:1e4,need:1,c:'#f2b632'},
 elec:{n:'Electronics',v:25e3,need:4,c:'#2f86d6'},mach:{n:'Machinery',v:4e4,need:9,c:'#e2542c'},
 auto:{n:'Automotive parts',v:5e4,need:16,c:'#8a56c9'}};
const VEH:Record<string,Haul>={
 van:{n:'Delivery van',cost:15e3,load:.25,t:14},box:{n:'Box truck',cost:6e4,load:1,t:16},
 semi:{n:'Semi truck',cost:25e4,load:4,t:18},cont:{n:'Container truck',cost:1e6,load:14,t:20},
 exec:{n:'Executive car',cost:5e5,load:0,t:0}};
const TRAIN:Haul={n:'Cargo train',cost:5e5,load:24,t:45};
const SHIPS:Record<string,Haul>={
 feeder:{n:'Feeder ship',cost:25e4,load:10,t:60},freight:{n:'Ocean freighter',cost:4e6,load:90,t:75},
 mega:{n:'Mega carrier',cost:4e7,load:700,t:90}};
/* Block codes. s: 4 standard plots, L: 1 large plot, i: 4 logistics plots, Y: large logistics plot,
   P: port plot, O: oil and gas plot on the coast, H: headquarters, h: houses, p: park, k: car park, t: skyline towers */
const LAYOUT={
 1:['GO FF FF Ff As Bs CL CL FF','GO Ff FF Ff FF Ff Fk Ff FF','GO As Ah Bs BL CH CL Bs BL','GO As As Bs Bk Cs CL Cs Bp','GO Ah Di DY Bs Ep Cs Cs CL','GO Dk Di DY EP EP Ep Ep EP'],
 2:['AO Ai AY Ak Ai AY','AO Ai AY As Ah AL','AO AY Ai Ak Ai AY','AO Ap Ai AP AP Ai'],
 3:['AL At AL As AL At','AL At As AL As At','AL AL As Ap AL As','AL As At AL As At','AL Ak Ai AP AY Ap'],
 4:['AO As AY AL AL AY','AO As AL Ah As AY','AO AY Ai AL Ai AY','AO AP AP Ak AP AP'],
 5:['AL At AL Ap AL At','AL At AL As AL At','AL AL As Ap As AL','AL At AL As AL At','AL Ap AY AP Ai Ap'],
 6:['Tf Tf TF Tf TF','Tf Tf TF Tf Th','Tf Ts Tp Tf TF','Tf Th TP TP Tk'],
 7:['Mf Mf MF Mf MF','Mf Mf TF Mf Mk','Mf Mf Mh Mf MF','Mf Mi MP MP Mh'],
 8:['OO Of OF Of OF','OO Of OF Of Ok','OO Of Os OF Of','OO Oi OP OP Oh'],
 9:['Kf Kf KF Kf','Kf Ks Kf KF','Kh Kf KP Ki'],10:['Lf Lf LF Lf','LF Lf Ls Lf','Lh Ki LP Lf'],11:['Wh Ws WF','Wi WP Wf'],
 12:['Cf Cf CF Cf','Cf Cs Cf Cf','Ch Ci CP Cf'],13:['Bf Bf BF Bf','Bf Bs Bf BF','Bh Bf BP Bi'],14:['Gf Gf Gf','GF Gs Gf','Gh GP Gi'],15:['Rf RF Rf Rf','Rf Rf Rs RF','Rh RP Ri Rf'],16:['Ff Ff FF','Ff Fs Ff','Fh FP Fi']};
/* how each map has grown. Every step added rows on top and columns on the left and right; lots are
   numbered oldest step first, so buildings saved before a step keep their lot. Newest step comes first. */
const GROWN:Record<number,{top:number;left:number;right:number}[]>={1:[{top:1,left:1,right:0},{top:1,left:0,right:2}]};
for(const m of[2,3,4,5,6,7,8])GROWN[m]=[{top:1,left:1,right:0}];
for(const m of[9,10,11,12,13,14,15,16])GROWN[m]=[];
const PITCH=40;
function plotsOf(map){const rows=LAYOUT[map].map(r=>r.split(' ')),R=rows.length,C=rows[0].length,out:Plot[]=[];let n:Record<string,number>={};
 const age=(r,c)=>{let top=0,left=0,right=C,gen=GROWN[map].length;for(const g of GROWN[map]){top+=g.top;left+=g.left;right-=g.right;if(r<top||c<left||c>=right)return gen;gen--}return 0},blocks=rows.flatMap((row,r)=>row.map((tok,c):[string,number,number]=>[tok,r,c]));
 blocks.slice().sort((x,y)=>age(x[1],x[2])-age(y[1],y[2])).forEach(([tok,r,c])=>{const d=tok[0],k=tok[1],x=(c+.5-C/2)*PITCH,z=(r+.5-R/2)*PITCH;
  const add=(x:number,z:number,size:number,zone:Zone)=>{n[d]=(n[d]||0)+1;out.push({id:map+':'+out.length,map,d,x,z,size,zone,r,c,no:n[d]})};
  if(k==='s'||k==='i')for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])add(x+a*8,z+b*8,1,k==='s'?'C':'I');
  else if(k==='L')add(x,z,2,'C');else if(k==='Y')add(x,z,2,'I');else if(k==='P')add(x,z,2,'P');else if(k==='H')add(x,z,2,'H');else if(k==='O')add(x,z,2,'O');
  else if(k==='f')for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])add(x+a*8,z+b*8,1,'F');else if(k==='F')add(x,z,2,'F')});
 /* oil rigs stand in open water north of the service base */
 if(map===11)for(let i=0;i<6;i++){const x=-88+(i%3)*88,z=-R*PITCH/2-(i<3?78:140);out.push({id:map+':'+out.length,map,d:'R',x,z,size:2,zone:'W',r:0,c:0,no:i+1})}
 return out}
const PLOTS:Record<string,Plot[]>={};for(const m in MAPS)PLOTS[m]=plotsOf(+m);
const PLOT:Record<string,Plot>={};for(const m in PLOTS)for(const p of PLOTS[m])PLOT[p.id]=p;

/* Rivals: worth grows in a straight line with played time, each at its own pace */
const RIVALS=[['Nova Corporation',15.2e9,9],['Titan Industries',9.8e9,14],['Orion Holdings',7.4e9,11],['Apex Group',4.7e9,17],['Meridian Trust',3.1e9,12],['Vantage Freight',2.2e9,16],['Solace Retail',1.4e9,10],['Kestrel Lines',900e6,15],['Bluewater Shipping',610e6,13],['Northgate Realty',420e6,12],['Ironbridge Steel',260e6,18],['Halcyon Foods',150e6,15],['Summit Motors',88e6,20],['Lumen Electronics',52e6,16],['Copperfield Bros',31e6,14],['Tidewater Cargo',17e6,19],['Garnet Homes',9.5e6,15],['Parkside Malls',5.2e6,17],['Quill & Co',2.6e6,14],['Redwood Supply',1.3e6,18],['Fernhill Grocers',6.4e5,16],['Dockside Traders',3.1e5,15],['Maple Street Cafe',1.4e5,17],['Corner Books',6e4,12]];
const rivalWorth=(r,t)=>r[1]*(1+t*r[2]*1e-6*(1+.12*Math.sin(t/97+r[2])));

const fresh=():State=>({v:1,t:0,cash:25e3,name:'My Company',started:false,hq:0,map:1,maps:[1],dist:['A'],b:{},
 veh:{van:0,box:0,semi:0,cont:0,exec:0},trains:0,ships:{feeder:0,freight:0,mega:0},cargo:{truck:'food',train:'food',ship:'food'},
 stats:{up:0,sold:0,trips:0,cars:0,exp:0,built:0},cal:{d:0,done:0,until:0,boost:0,base:{trips:0,don:0},w:0,wdone:0,wbase:{cars:0,exp:0,built:0,goal:5e4}},daily:{day:'',streak:0},seen:0,up:{day:0,owed:0},deep:{st:0,sb:0,moon:0,boost:0,trips:0,ast:null},exp:{known:[],trip:null},tower:{lv:0,end:0},dock:1,mars:{st:0,end:0,got:{}},dis:{next:0,now:null,ins:0,lost:[],count:0,last:null},sea:{scan:0,safe:0,raid:null,lost:0,beat:0,next:0},auc:{w:0,price:0,max:0,done:0},trophies:[],dm:null,week:null,ach:[],hist:[],tutDone:false,stock:{},press:{},orders:[],autoSell:{},autoBuy:{},offers:[],con:null,won:0,donated:0,tax:{next:0,due:0,issued:0,good:0,paid:0,gave:0},rd:{},mkt:{},mktT:0,divT:0,port:{},ad:null,resort:{},fran:{},lux:{},hqs:{color:'coral',logo:'letter'},show:null,tender:null,nextTender:0,trophy:[],rdSpent:0,mega:{},ev:null,nextEv:0,auto:{on:false,keep:.25},stew:{until:0,renew:0,on:{tax:1,fuel:1,rock:1,safe:1,ins:1,fix:1,raid:1,mine:1,junk:1},log:[],spent:0},space:{built:0,sats:{com:0,nav:0,biz:0,met:0,geo:0,sea:0},lab:0,orb:{},m:null,spent:0,big:{},fuel:{},fall:null,rock:null,next:0,drop:null,junk:[]},rv:{},rvV:0,rvT:0,acq:{},goal:0,earned:0,logi:0,inv:0,saved:Date.now(),set:{sound:true,sky:'cycle',hi:null}});
let S:State=fresh();

/* Rival branches stand on real plots. Each one in a block takes 8% off the player's shops and offices there. */
const LOCALS={1:['Maple Street Cafe','Corner Books','Dockside Traders'],2:['Summit Motors','Ironbridge Steel','Redwood Supply'],3:['Northgate Realty','Halcyon Foods','Parkside Malls'],4:['Bluewater Shipping','Kestrel Lines','Vantage Freight'],5:['Nova Corporation','Titan Industries','Orion Holdings']};
const BRAND={'Maple Street Cafe':'#8a4b2a','Corner Books':'#6a45b0','Dockside Traders':'#0e6f8f','Summit Motors':'#a3222c','Ironbridge Steel':'#4a5560','Redwood Supply':'#7c3d1f','Northgate Realty':'#1d5fa8','Halcyon Foods':'#3d7a24','Parkside Malls':'#b02a72','Bluewater Shipping':'#0a5f9e','Kestrel Lines':'#8a5a00','Vantage Freight':'#3f4aa8','Nova Corporation':'#5b2fb5','Titan Industries':'#37474f','Orion Holdings':'#0b7468'};
const vacant=p=>!S.b[p.id]&&!S.rv[p.id];
let rvCache:{o?:object;n?:number;m?:Record<string,number>}={};const blockOf=p=>p.map+'/'+p.r+'/'+p.c;
function rivalsNear(id){if(rvCache.o!==S.rv||rvCache.n!==S.rvV){const m={};for(const i in S.rv){const k=blockOf(PLOT[i]);m[k]=(m[k]||0)+1}rvCache={o:S.rv,n:S.rvV,m}}return rvCache.m[blockOf(PLOT[id])]||0}
const rivalCut=id=>isLogi(S.b[id].k)?1:1-.08*Math.min(3,rivalsNear(id));
const subsIncome=()=>{let s=0;for(const n in S.acq)s+=S.acq[n].v/14000;return s*globalMul()};
const rvValue=id=>{const r=S.rv[id],p=priceOf(r.k,PLOT[id].map);let v=p;for(let l=1;l<r.l;l++)v+=p*UPC[l-1];return v};
const rvPrice=id=>rvValue(id)*(S.rv[id].weak>S.t?1.1:1.6), warCost=id=>rvValue(id)*.15;
const branches=n=>Object.keys(S.rv).filter(i=>S.rv[i].r===n);
const coWorth=n=>rivalWorth(RIVALS.find(r=>r[0]===n),S.t), coPrice=n=>coWorth(n)*1.25;

/* AI response to local promotions. A single response per 5-minute rival cooldown.
   Economy-safe: no new income multiplier, new cash costs or paid goods.
   Mature rivals can accelerate a normal branch upgrade; beginners cannot be targeted. */
function rivalRespondToPromotion(playerId:string){
 const b=S.b[playerId],p=PLOT[playerId];
 if(!b||!p||KINDS[b.k].cat!=='Commercial'||nBiz()<4)return null;
 const matches=Object.keys(S.rv).filter(id=>{
   const q=PLOT[id],r=S.rv[id];
   return q&&q.map===p.map&&blockOf(q)===blockOf(p)&&r&&!r.war
      &&(r.reactCool||0)<=S.t;
 }).sort();
 if(!matches.length)return null;
 const id=matches[0],r=S.rv[id];
 // Price response is non-economic until the server guard is upgraded and deployed.
 // An occasional genuine level-up uses the already supported rival upgrade rules.
 const upgrade=r.l<5&&nBiz()>=8&&((Math.floor(S.t/150)+id.length)%4===0);
 if(upgrade){r.l++;S.rvV++}
 r.reactType=upgrade?'upgrade':((Math.floor(S.t/30)+id.length)%2?'discount':'delivery');
 r.reactUntil=S.t+45;
 r.reactCool=S.t+300;
 return {id,type:r.reactType};
}

/* rivals open or grow a branch every minute or two; returns news lines [text, plot, tone] */
function stepRivals(avoid){const news=[];for(const id in S.rv){const r=S.rv[id];if(r.war&&r.war<=S.t){delete r.war;if(r.l<5&&Math.random()<.3){r.l++;news.push([`${r.r} fought back and upgraded to level ${r.l}`,id,'bad'])}else{r.weak=S.t+180;news.push([`${r.r} is losing money. Buy it out cheaply for the next 3 minutes`,id,'good'])}}}
 if(!S.rvT)S.rvT=S.t+45;if(S.t<S.rvT||nBiz()<4)return news;S.rvT=S.t+70+Math.random()*50;
 const nw=netWorth(),maps=S.maps.filter(m=>(LOCALS[m]||[]).some(n=>!S.acq[n]));if(!maps.length)return news;const m=maps[Math.random()*maps.length|0],who=LOCALS[m].filter(n=>!S.acq[n]),n=who[Math.random()*who.length|0];
 const mine=Object.keys(S.rv).filter(i=>PLOT[i].map===m&&S.rv[i].l<5&&!S.rv[i].war),grow=()=>{if(!mine.length)return;const id=mine[Math.random()*mine.length|0];S.rv[id].l++;S.rvV++;news.push([`${S.rv[id].r} upgraded a branch to level ${S.rv[id].l}`,id,''])};
 const C=PLOTS[m].filter(p=>p.zone==='C'&&plotOpen(p)),can=C.filter(p=>{const same=C.filter(q=>q.size===p.size),free=same.filter(vacant).length;return vacant(p)&&p.id!==avoid&&same.filter(q=>S.rv[q.id]).length<Math.floor(same.length*.3)&&free>(p.size===1?3:1)&&(p.size===1||nw>5e6*MAPS[m].m)});
 if(!can.length||Math.random()<.35){grow();return news}
 const near=can.filter(p=>C.some(q=>S.b[q.id]&&blockOf(q)===blockOf(p))),l=near.length&&Math.random()<.7?near:can,p=l[Math.random()*l.length|0],w=nw/MAPS[m].m,ks=p.size===2?['mall','off3']:w<2e5?['shop1','off1']:w<4e6?['shop1','shop2','off1']:['shop2','shop3','off2'],k=ks[Math.random()*ks.length|0];
 S.rv[p.id]={r:n,k,l:1};S.rvV++;news.push([`${n} opened a ${KINDS[k].n.toLowerCase()} in ${m===1?DIST[p.d].n:MAPS[m].n}`,p.id,'']);return news}

/* Economic events: one at a time. on = what it touches, f = income factor. Bad ones can be bought off. */
const EVENTS={
 festive:{n:'Festive season',on:'shop',f:2,dur:60,good:1,d:'Shoppers fill the streets. Shops and malls earn double.',tip:'Start promotions now: they stack with the season.'},
 boom:{n:'Office boom',on:'office',f:1.75,dur:60,good:1,d:'Companies are fighting for desks. Offices and towers earn 75% more.',tip:'Promotions on your biggest offices stack with this.'},
 build:{n:'Builders’ sale',on:'',f:1,dur:60,good:1,d:'Contractors have spare crews. Every upgrade costs 25% less.',tip:'A good moment to use Upgrade all.'},
 export:{n:'Export rush',on:'ship',f:2,dur:90,good:1,d:'Overseas buyers pay double for every shipload.',tip:'Put your most valuable cargo on the ships.'},
 fuel:{n:'Fuel price spike',on:'truck',f:.45,dur:75,d:'Diesel is expensive. Truck deliveries pay 55% less.',fix:'Buy fuel at a fixed price'},
 storm:{n:'Storm at the port',on:'ship',f:1,dur:75,d:'High waves slow every ship to a third of its speed.',fix:'Hire tugboats'},
 strike:{n:'Rail strike',on:'train',f:.3,dur:75,d:'Skeleton crews only. Train deliveries pay 70% less.',fix:'Settle with the crews'},
 slump:{n:'Shopping slump',on:'shop',f:.6,dur:60,d:'Wallets are shut. Shops and malls earn 40% less.',fix:'Run a citywide sale'}};
const evOn=k=>!!S.ev&&S.ev.k===k&&S.ev.end>S.t, evMul=on=>S.ev&&S.ev.end>S.t&&on&&EVENTS[S.ev.k].on===on?EVENTS[S.ev.k].f:1;

/* ASTRA, the company's own space agency (fictional). Three buildings, then satellite missions. */
const PADS=[{n:'Rocket hangar',cost:1e9,d:'Where the rocket is put together.'},{n:'Launch tower',cost:2e9,d:'Holds the rocket on the pad and fuels it.'},{n:'Mission control',cost:15e8,d:'Runs the countdown and tracks the flight.'}];
const SATS:Record<string,{n:string;b:number;cat:string;d:string;x:number;t:string}>={com:{n:'Communication satellite',b:.05,cat:'Commercial',d:'shops and malls',x:1,t:'+5% on shops and malls'},nav:{n:'Navigation satellite',b:.1,cat:'Logistics',d:'every delivery',x:1,t:'+10% on every delivery'},biz:{n:'Business data satellite',b:.05,cat:'Office',d:'offices and towers',x:1,t:'+5% on offices and towers'},
 met:{n:'Weather satellite',b:0,cat:'',d:'',x:.6,t:'10 more seconds of disaster warning, 10% less damage'},geo:{n:'Resource mapper',b:0,cat:'',d:'',x:.8,t:'+15% in every deposit you survey'},sea:{n:'Ocean watch satellite',b:0,cat:'',d:'',x:.7,t:'20% fewer pirate raids'}};
const LOADING=30, satCount=()=>Object.values(S.space.sats).reduce((a,b)=>a+b,0), missionCost=(k='com')=>Math.ceil(2e9*(1+satCount()*.6)*SATS[k].x*(1-.08*orbLv('engine'))*(1-REUSE*(S.space.re||0)));
/* each booster that lands takes a tenth off the next launch; now and then one is lost */
const REUSE=.1, LANDS=.88, landing=(a=Math.random(),b=Math.random())=>[a<LANDS,b<LANDS];
const tripShare=()=>1-.1*orbLv('drive');
/* Deep space: the station (permanent), moon trips (a day of bonus) and asteroid probes (a gamble). All timed by CLOCK. */
const MODULES=[['Power module',3e9,1],['Living quarters',5e9,2],['Science lab',8e9,4],['Docking ring',12e9,6],['Observatory',18e9,8]] as [string,number,number][];
const ROCKS=[[.45,.2,'Mostly dust'],[.32,1,'Iron and nickel'],[.18,2,'Rich platinum vein'],[.05,4,'Jackpot: a solid gold rock']] as [number,number,string][];
const HOUR=36e5, MOON_TIME=4*HOUR, MOON_BOOST=24*HOUR, PROBE_TIME=2*HOUR;
const deepMul=()=>(1+.05*S.tower.lv)*(1+.04*S.mars.st)*(1+.03*S.deep.st)*(CLOCK.ready&&S.deep.boost>CLOCK.now()?1.15:1);
const deepOpen=()=>S.hq>=4&&S.space.built>=3&&CLOCK.ready;
const moonCost=()=>Math.max(2e9,Math.floor(bizIncome()*86400*.1));
const probeCost=()=>Math.max(5e8,Math.floor(netWorth()*.01));
function addModule(){const m=MODULES[S.deep.st];if(!deepOpen()||!m||S.deep.sb||!pay(m[1]))return false;S.space.spent+=m[1];S.deep.sb=CLOCK.now()+m[2]*HOUR*tripShare();return true}
function stationStep(){const d=S.deep;if(!d.sb||!CLOCK.ready||CLOCK.now()<d.sb)return false;d.sb=0;d.st++;return true}
function moonGo(){const d=S.deep;if(!deepOpen()||d.moon||d.boost-CLOCK.now()>MOON_TIME||!pay(moonCost()))return false;d.moon=CLOCK.now()+MOON_TIME*tripShare();return true}
function moonBack(){const d=S.deep;if(!d.moon||!CLOCK.ready||CLOCK.now()<d.moon)return false;d.moon=0;d.trips++;d.boost=CLOCK.now()+MOON_BOOST;return true}
/* the rock is decided at launch and saved, so reloading cannot reroll it */
function probeGo(r=Math.random()){const d=S.deep,cost=probeCost();if(!deepOpen()||d.ast||!pay(cost))return false;let i=0,q=r;while(i<ROCKS.length-1&&q>=ROCKS[i][0])q-=ROCKS[i++][0];d.ast={end:CLOCK.now()+PROBE_TIME*tripShare(),cost,i};return true}
function probeBack(){const a=S.deep.ast;if(!a||!CLOCK.ready||CLOCK.now()<a.end)return null;S.deep.ast=null;const got=Math.floor(a.cost*ROCKS[a.i][1]);S.cash+=got;return{got,cost:a.cost,n:ROCKS[a.i][2]}}
const satMul=cat=>{for(const k in SATS)if(SATS[k].cat===cat)return 1+SATS[k].b*S.space.sats[k];return 1};

const own=(k:string)=>Object.values(S.b).filter(b=>b.k===k&&!b.fresh), lv=k=>own(k).reduce((a,b)=>a+b.l,0);
const isLogi=k=>KINDS[k].cat==='Logistics';
const mul=(k,map)=>isLogi(k)?Math.sqrt(MAPS[map].m):MAPS[map].m;
const priceOf=(k,map)=>KINDS[k].price*mul(k,map);
const upCost=(id:string,l:number=S.b[id].l):number=>l>=5?Infinity:priceOf(S.b[id].k,PLOT[id].map)*UPC[l-1]*(evOn('build')?.75:1)*(calOn('contractor')?.8:1);
const mgrCost=id=>{const b=S.b[id];return priceOf(b.k,PLOT[id].map)*INC[b.l-1]*.5};
const globalMul=()=>deepMul()*taxMul()*(S.up.owed>0?.85:1)*(CLOCK.ready&&S.cal.boost===CAL.day(CLOCK.now())?1.1:1)*(1+HQS[S.hq].b+Math.min(10,S.veh.exec)*.02)*(1+.03*rdLv('brand'))*(adOn()?2:1)*showMul();
/* PACE: the free game is meant to take weeks. A cheap building pays for itself in PAYBACK seconds, dearer ones take longer. */
const PAYBACK=1200, FLEET_PACE=1/20;
const incAt=(k,map,l)=>KINDS[k].inc?priceOf(k,1)/(PAYBACK*(KINDS[k].price/5000)**.45)*(mul(k,map))*INC[l-1]:0;
/* The event calendar: one daily event in turn over 10 days, one weekly event in turn over 5 weeks, by the local date. */
const CAL_DAILY:Record<string,{n:string;d:string;act?:string}>={
 rush:{n:'Rush hour',d:'Start it once: shops earn double for 10 minutes.',act:'Start rush hour'},
 cargo:{n:'Express cargo',d:'Make 30 deliveries with your vehicles today.',act:'Collect prize'},
 vip:{n:'VIP order',d:'A buyer pays 3 times the usual price for one good.',act:'Sell'},
 contractor:{n:'Contractor sale',d:'Every upgrade costs 20% less today.'},
 market:{n:'Trading day',d:'Share prices swing much harder today.'},
 oil:{n:'Oil boom',d:'Crude oil and fuel trade at 1.5 times the price.'},
 inspect:{n:'Factory inspection',d:'Have every factory running at once.',act:'Collect prize'},
 freead:{n:'Free advert',d:'One advert campaign at no cost.',act:'Run advert'},
 fast:{n:'Fast builders',d:'Start it once: new work takes half the time for 1 hour.',act:'Start'},
 donate:{n:'Charity day',d:'Give to the City Foundation today for +10% income.',act:'Claim bonus'}};
const CAL_WEEKLY:Record<string,{n:string;d:string;act?:string}>={
 cars:{n:'Car carnival',d:'Sell 20 cars this week. You need a car factory.',act:'Collect prize'},
 export:{n:'Export week',d:'Earn the target from goods you sell.',act:'Collect prize'},
 builder:{n:'City developer',d:'Finish 10 buildings or upgrades this week.',act:'Collect prize'},
 resort:{n:'Resort festival',d:'Resorts earn double all week.'},
 shortage:{n:'Supply crunch',d:'All goods trade 25% higher, and buying costs more still.'}};
/* The calendar's clock. On the web version it is the server's (calendar.ts), so changing the phone's date does nothing.
   Days turn at midnight Malaysia time (UTC+8), the same moment for every player. */
/* the web version has a server to ask: until it answers, the clock is not ready (set here, before any other script runs) */
const HOSTED=typeof location!=='undefined'&&/(\.github\.io|^localhost)$/.test(location.hostname);
const CLOCK={ready:!HOSTED,now:():number=>Date.now()};
const CAL={off:false,day:(now:number)=>Math.floor((now+288e5)/864e5),week:(now:number)=>Math.floor((CAL.day(now)+3)/7),
 daily:(d:number)=>Object.keys(CAL_DAILY)[d%10],weekly:(w:number)=>Object.keys(CAL_WEEKLY)[w%5]};
/* a day as Y-M-D in Malaysia time, for the daily gift and missions; offset counts days from today */
const dayStamp=(now:number,offset=0)=>{const d=new Date((CAL.day(now)+offset)*864e5);return`${d.getUTCFullYear()}-${d.getUTCMonth()+1}-${d.getUTCDate()}`};
/* seconds since the game was last seen running, by the calendar clock */
const awaySeconds=()=>S.seen?Math.max(0,(CLOCK.now()-S.seen)/1000):0;
/* ---- prestige: stars 1 to 5 (levels 6 to 10) on a level-5 business, very dear, 15% more income each ---- */
const PRESTIGE_MAX=5;
const boostOf=(b:Biz)=>(1+.15*(b.p||0))*(1-(b.wear||0)/200);
const canPrestige=(id:string)=>{const b=S.b[id],K=b&&KINDS[b.k];return!!b&&!b.done&&b.l>=5&&(b.p||0)<PRESTIGE_MAX&&(K.inc>0||K.cat==='Industry')};
const prestigeCost=(id:string)=>Math.round(priceOf(S.b[id].k,PLOT[id].map)*UPC[3]*2**((S.b[id].p||0)+1));
function prestige(id:string){if(!canPrestige(id)||!freeBuilders())return false;const c=prestigeCost(id),b=S.b[id];if(!pay(c))return false;b.v+=c;b.prest=1;startWork(b,c);return true}
/* ---- wages and wear: charged by the calendar day ---- */
const standing=()=>Object.keys(S.b).filter(i=>!S.b[i].fresh);
/* 1% of each building's value a day, half as much again where there is a manager */
const wagesDue=()=>Math.round(standing().reduce((a,i)=>a+S.b[i].v*(S.b[i].mgr?.015:.01),0));
/* wear is in percent: 5 more each day, never over 50 (which costs 25% of that building's income) */
const repairCost=(id:string)=>Math.ceil(S.b[id].v*(S.b[id].wear||0)*.0003);
const repairTotal=()=>standing().reduce((a,i)=>a+repairCost(i),0);
function repairAll(){let n=0;for(const i of standing().sort((a,b)=>repairCost(a)-repairCost(b))){const c=repairCost(i);if(!c)continue;if(!pay(c))break;delete S.b[i].wear;n++}return n}
/* once per new day, however many days went by: pays one day of wages; returns what happened */
function upkeepStep(day:number){const u=S.up;if(!u.day){S.up={day,owed:0};return null}if(day<=u.day)return null;
 const days=day-u.day;for(const i of standing())S.b[i].wear=Math.min(50,(S.b[i].wear||0)+5*days);
 const bill=u.owed>0?u.owed:wagesDue(),ok=S.cash>=bill;if(ok)S.cash-=bill;S.up={day,owed:ok?0:bill};return{bill,ok}}
function payWages(){const c=S.up.owed;if(!c||!pay(c))return false;S.up={...S.up,owed:0};return true}
/* ---- the weekly auction: one monument, a rival who stops at a secret price ---- */
const TROPHIES:[string,string][]=[['statue','Golden Statue'],['clock','Clock Tower'],['wheel','Ferris Wheel'],['fountain','Grand Fountain'],['light','Lighthouse'],['globe','World Globe']];
const lotOf=(w:number)=>TROPHIES[w%TROPHIES.length];
function aucRoll(w:number){if(S.auc.w===w)return;const price=Math.round(Math.max(1e6,netWorth()*.01));S.auc={w,price,max:Math.round(price*(1.2+Math.random()*1.3)),done:0}}
/* raising by a tenth: the hammer falls for you once you reach the rival's limit; you pay only if you win */
function aucBid(){const a=S.auc;if(a.done)return'';const bid=Math.ceil(a.price*1.1);if(S.cash<bid)return'';
 if(bid>=a.max){S.cash-=bid;const k=lotOf(a.w)[0];if(!S.trophies.includes(k))S.trophies=[...S.trophies,k];S.auc={...a,price:bid,done:1};return'won'}
 S.auc={...a,price:Math.ceil(bid*1.05)};return'outbid'}

const calOn=(k:string)=>{if(CAL.off||!CLOCK.ready)return false;const now=CLOCK.now();return CAL.daily(CAL.day(now))===k||CAL.weekly(CAL.week(now))===k};
/* a new day or week starts counting afresh */
function calRoll(now:number){if(!CLOCK.ready)return;const d=CAL.day(now),w=CAL.week(now),c=S.cal;
 if(c.d!==d)S.cal={...S.cal,d,done:0,until:0,base:{trips:S.stats.trips||0,don:S.donated||0}};
 if(S.cal.w!==w)S.cal={...S.cal,w,wdone:0,wbase:{cars:S.stats.cars||0,exp:S.stats.exp||0,built:S.stats.built||0,goal:Math.round(Math.max(5e4,bizIncome()*7200))}}}
const calBoost=(k:string)=>calOn(k)&&S.cal.until>CLOCK.now();

/* Builder slots: 1 free, additional permanent slots 2–5 are server-authorised.
   A legacy paid 'builder' ownership is grandfathered as slot 2.
   Do not put builder entitlement in game saves: Gem Wallet remains the source of truth. */
const BUILDERS=1, MAX_BUILDERS=5;
const BUILDER_SLOT_COSTS=[0,0,600,800,1000,1200] as const;
const buildTime=(cost:number)=>Math.round(Math.max(20,Math.min(28800,30*(cost/5000)**.62)));
const WALLET={gems:0,builder:false,builderSlots:1,builderSlotsReady:false,skins:[] as string[],admin:false};
const builders=()=>Math.max(BUILDERS,Math.min(MAX_BUILDERS,WALLET.builderSlots));
const jobs=()=>Object.keys(S.b).filter(i=>S.b[i].done), freeBuilders=()=>Math.max(0,builders()-jobs().length);
/* Gems are granted by the developer, spent on permanent slots or time and cosmetics. */
const GEM_SECONDS=300;
const nextBuilderCost=()=>builders()<MAX_BUILDERS?BUILDER_SLOT_COSTS[builders()+1]:0;
const skipCost=(id:string)=>{const b=S.b[id];return b&&b.done&&workLeft(id)>=0?Math.max(1,Math.ceil(workLeft(id)/1000/GEM_SECONDS)):0};
const finishNow=(id:string)=>{if(S.b[id]&&S.b[id].done>0)S.b[id].done=CLOCK.now()};
/* Work ends at a time on CLOCK (the server's on the web), so changing the phone's clock skips nothing.
   Started while the server cannot be reached, it is kept as minus its length and begins when the clock is back. */
const startWork=(b:Biz,cost:number)=>{const ms=buildTime(cost)*(calBoost('fast')?500:1000);b.dur=ms;b.done=CLOCK.ready?CLOCK.now()+ms:-ms};
/* milliseconds left, or -1 while waiting for the clock */
const workLeft=(id:string)=>{const d=S.b[id]&&S.b[id].done;return!d?0:!CLOCK.ready||d<0?-1:Math.max(0,d-CLOCK.now())};
/* finished work takes effect; returns the lots that just completed */
function finishBuilds(){if(!CLOCK.ready)return[];const now=CLOCK.now();for(const i of jobs()){const b=S.b[i];if(b.done<0)b.done=now-b.done;else if(b.done>now+288e5)b.done=now+288e5/* no job is longer than 8 hours */}
 const out=jobs().filter(i=>S.b[i].done<=now);for(const i of out){const b=S.b[i];if(b.fresh)delete b.fresh;else if(b.prest){b.p=(b.p||0)+1;delete b.prest}else b.l++;delete b.dur;delete b.done}S.stats.built=(S.stats.built||0)+out.length;return out}
const incOf=id=>{const b=S.b[id];if(b.fresh)return 0;return incAt(b.k,PLOT[id].map,b.l)*(b.mgr?1.25:1)*boostOf(b)*(b.promo>S.t?2:1)*(KINDS[b.k].cat==='Commercial'&&calBoost('rush')?2:1)*globalMul()*satMul(KINDS[b.k].cat)*evMul(KINDS[b.k].cat==='Commercial'?'shop':KINDS[b.k].cat==='Office'?'office':'')*rivalCut(id)};
const bizIncome=()=>{let s=0;for(const id in S.b)s+=incOf(id);return s+subsIncome()+(resortIncome()+franIncome())*globalMul()};
const trade=()=>Math.max(...S.maps.map(m=>MAPS[m].trade))*(1+lv('ware')*.04+lv('yard')*.08);
const cargoOpen=c=>lv('ware')>=CARGO[c].need;
/* the docks: each level fills the ships better and turns them round faster, on every island at once */
const DOCKS=[{n:'Basic dock',cost:0,hq:0,d:'One crane at each berth.'},{n:'Lit quay',cost:5e6,hq:2,d:'Lights and marked berths, so work goes on all night.'},{n:'Twin cranes',cost:15e7,hq:3,d:'A second crane works on the biggest ship.'},{n:'Automated yard',cost:4e9,hq:3,d:'Driverless carriers move the containers.'},{n:'Deepwater hub',cost:6e10,hq:4,d:'A control tower runs the whole port.'}];
const dockPay=(l=S.dock)=>1+.2*(l-1), dockFast=(l=S.dock)=>1+.1*(l-1), dockSpent=()=>DOCKS.slice(0,S.dock).reduce((a,d)=>a+d.cost,0);
function dockUp(){const n=DOCKS[S.dock];if(!n||S.hq<n.hq||!pay(n.cost))return false;S.dock++;return true}
const payOf=(u,mode)=>(mode==='ship'?dockPay():1)*u.load*CARGO[S.cargo[mode]].v*FLEET_PACE*taxMul()*trade()*evMul(mode)*satMul('Logistics');
const speedOf=mode=>evOn('storm')&&mode==='ship'?.35*dockFast():mode==='ship'?dockFast():1;
const vehCount=()=>Object.values(S.veh).reduce((a,b)=>a+b,0), shipCount=()=>Object.values(S.ships).reduce((a,b)=>a+b,0);
/* five ships of each kind at most. Older companies may own more: the extra ones are sold back at the price paid */
const SHIP_MAX=5;
function trimShips(d:any){let n=0,back=0;for(const k in SHIPS){const x=(d.ships[k]||0)-SHIP_MAX;if(x>0){d.ships[k]=SHIP_MAX;n+=x;back+=x*SHIPS[k].cost}}d.cash+=back;return{n,back}}
/* Maximum 10 new purchases per transport category; preserve grandfathered Cloud fleets without trimming. */
const FLEET_CATEGORY_MAX=10;
const slots={veh:()=>Math.min(FLEET_CATEGORY_MAX,lv('garage')*4),train:()=>Math.min(FLEET_CATEGORY_MAX,lv('term')),ship:()=>Math.min(FLEET_CATEGORY_MAX,lv('port'))};
function logiIncome(){let s=0;for(const k in VEH)if(VEH[k].load)s+=S.veh[k]*payOf(VEH[k],'truck')/VEH[k].t;
 s+=S.trains*payOf(TRAIN,'train')/TRAIN.t;for(const k in SHIPS)s+=S.ships[k]*payOf(SHIPS[k],'ship')*speedOf('ship')/SHIPS[k].t;return s}
const bizValue=()=>Object.values(S.b).filter(b=>!isLogi(b.k)).reduce((a,b)=>a+b.v,0);
const logiAssets=()=>{let s=S.trains*TRAIN.cost+dockSpent();for(const k in VEH)s+=S.veh[k]*VEH[k].cost;for(const k in SHIPS)s+=S.ships[k]*SHIPS[k].cost;
 return s+Object.values(S.b).filter(b=>isLogi(b.k)).reduce((a,b)=>a+b.v,0)};
const hqValue=()=>HQS.slice(0,S.hq+1).reduce((a,h)=>a+h.cost,0)+Array.from({length:S.tower.lv},(_,i)=>towerCost(i)).reduce((a,b)=>a+b,0);
const landValue=()=>S.maps.reduce((a,m)=>a+MAPS[m].cost,0)+S.dist.reduce((a,d)=>a+DIST[d].cost,0);
const netWorth=()=>S.cash+bizValue()+logiAssets()+hqValue()+landValue()+S.space.spent+(S.rdSpent||0)+megaValue()+sinkValue()+Object.values(S.acq).reduce((a,c)=>a+c.v,0);
const score=()=>Math.floor((netWorth()+hqValue()+landValue()+bizValue()+logiAssets()+S.logi)/1e3)+Object.keys(S.b).length*50;
const level=()=>Math.max(1,1+Math.floor(Math.log2(Math.max(1,netWorth()/25e3))*2));
const table=():Standing[]=>[...RIVALS.filter(r=>!S.acq[r[0]]).map((r):Standing=>({n:r[0] as string,w:rivalWorth(r,S.t)})),{n:S.name,w:netWorth(),me:1}].sort((a,b)=>b.w-a.w);
const rank=()=>table().findIndex(r=>r.me)+1;
const plotOpen=p=>S.maps.includes(p.map)&&(p.map!==1||S.dist.includes(p.d));
const fits=(k,p)=>KINDS[k].zone===p.zone&&KINDS[k].size===p.size&&(!KINDS[k].maps||KINDS[k].maps.includes(p.map));

const pay=c=>{if(S.cash<c)return false;S.cash-=c;return true};
const A={ // every way the player can change the company
 buy(id,k){const p=PLOT[id],c=priceOf(k,p.map);if(!freeBuilders()||!vacant(p)||!plotOpen(p)||!fits(k,p)||(KINDS[k].hq||0)>S.hq||!pay(c))return false;S.b[id]={k,l:1,v:c,fresh:1};startWork(S.b[id],c);return true},
 up(id){const c=upCost(id),b=S.b[id];if(b.done||!freeBuilders()||!isFinite(c)||!pay(c))return false;b.v+=c;startWork(b,c);return true},
 sellPrice:id=>S.b[id].v*.6,
 canSell(id){const b=S.b[id];if(b.fresh)return true;if(b.k==='garage')return slots.veh()-b.l*4>=vehCount();if(b.k==='term')return slots.train()-b.l>=S.trains;if(b.k==='port')return slots.ship()-b.l>=shipCount();return true},
 sell(id){if(!A.canSell(id))return false;S.cash+=A.sellPrice(id);delete S.b[id];
  for(const m in S.cargo)if(!cargoOpen(S.cargo[m]))S.cargo[m]='food';
  S.offers=S.offers.map(o=>o&&cargoOpen(o.c)?o:null);if(S.con&&!cargoOpen(S.con.c))S.con=null;return true},
 mgr(id){const b=S.b[id],c=mgrCost(id);if(b.mgr||!pay(c))return false;b.mgr=1;b.v+=c;return true},
 promo(id){const b=S.b[id];if(!b||(b.cool||0)>S.t)return false;b.promo=S.t+30;b.cool=S.t+150;rivalRespondToPromotion(id);return true},
 veh(k){if(vehCount()>=FLEET_CATEGORY_MAX||vehCount()>=slots.veh()||!pay(VEH[k].cost))return false;S.veh[k]++;return true},
 train(){if(S.trains>=FLEET_CATEGORY_MAX||S.trains>=slots.train()||!pay(TRAIN.cost))return false;S.trains++;return true},
 ship(k){if(shipCount()>=FLEET_CATEGORY_MAX||shipCount()>=slots.ship()||S.ships[k]>=SHIP_MAX||!pay(SHIPS[k].cost))return false;S.ships[k]++;return true},
 hqReady:()=>S.hq<4&&(!HQS[S.hq+1].map||S.maps.includes(HQS[S.hq+1].map)),
 hq(){if(!A.hqReady()||!pay(HQS[S.hq+1].cost))return false;S.hq++;return true},
 dist(d){if(S.dist.includes(d)||S.hq<DIST[d].hq||!pay(DIST[d].cost))return false;S.dist.push(d);return true},
 mapReady:m=>S.hq>=MAPS[m].hq&&(!!MAPS[m].free||S.maps.includes(m-1)),
 map(m){if(S.maps.includes(m)||!known(m)||!A.mapReady(m)||!pay(MAPS[m].cost))return false;S.maps.push(m);return true},
 pad(){const n=PADS[S.space.built];if(S.hq<4||!n||!pay(n.cost))return false;S.space.built++;S.space.spent+=n.cost;return true},
 load(k){if(!SATS[k])return false;const c=missionCost(k);if(S.space.built<3||S.space.m||S.space.sats[k]>=3||!pay(c))return false;S.space.m={k,ready:S.t+LOADING,cost:c};S.space.re=0;return true},
 orbit(){const m=S.space.m;if(!m||m.ready>S.t)return null;S.space.sats[m.k]++;S.space.re=(m.land||landing()).filter(q=>q).length;S.space.spent+=m.cost;S.space.m=null;fuelSync();return m.k},
 war(id){const r=S.rv[id];if(!r||r.war||r.weak>S.t||!pay(warCost(id)))return false;r.war=S.t+45;return true},
 buyout(id){const r=S.rv[id];if(!r||r.war)return false;const v=rvValue(id);if(!pay(rvPrice(id)))return false;delete S.rv[id];S.rvV++;S.b[id]={k:r.k,l:r.l,v};return true},
 acquire(n){if(S.hq<2||S.acq[n])return null;const c=coPrice(n),v=coWorth(n);if(!pay(c))return null;S.acq[n]={v};const got=branches(n);for(const id of got){const r=S.rv[id];S.b[id]={k:r.k,l:r.l,v:rvValue(id)};delete S.rv[id]}S.rvV++;return got},
 bulk(){const p=bulkPlan();return p.steps.filter(id=>A.up(id))},hireAll(){return hirePlan().ids.filter(id=>A.mgr(id)).length},
 auto(){if(!S.auto.on||freeBuilders()<builders())return null;/* one builder is always left for you */const id=bulkPlan(managed(),1).steps[0];return id&&A.up(id)?id:null},
 take(id){const o=S.offers.find(o=>o&&o.id===id);if(!o||S.con)return false;S.con={who:o.who,c:o.c,q:o.q,pay:o.pay,time:o.time,end:S.t+o.time,got:0,back:{...S.cargo}};o.taken=1;return true},
 fixEv(){const e=S.ev;if(!e||!EVENTS[e.k].fix||!pay(e.cost))return false;S.ev=null;S.nextEv=S.t+110+Math.random()*90;return true}};

const nBiz=()=>Object.values(S.b).filter(b=>KINDS[b.k].cat==='Commercial'||KINDS[b.k].cat==='Office').length;
const GOALS=[ // text, test, reward, what the button opens
 ['Buy your first shop or office',()=>nBiz()>=1,1e3,'place:shop1'],['Upgrade any business to level 2',()=>Object.values(S.b).some(b=>b.l>1),500,'biz'],
 ['Own 4 businesses',()=>nBiz()>=4,1000,'build'],['Open Commercial City',()=>S.dist.includes('B'),1500,'dist:B'],
 ['Move HQ to a Large Office',()=>S.hq>=1,3750,'hq'],['Open the Industrial Zone',()=>S.dist.includes('D'),2500,'dist:D'],
 ['Build a garage',()=>own('garage').length>0,2500,'place:garage'],['Buy a delivery vehicle',()=>vehCount()>0,2500,'logi'],
 ['Build a warehouse',()=>own('ware').length>0,7500,'place:ware'],['Sail to Industrial Island',()=>S.maps.includes(2),15000,'map'],
 ['Build a train terminal',()=>own('term').length>0,25000,'place:term'],['Put a cargo train on the rails',()=>S.trains>0,25000,'logi'],
 ['Open Downtown',()=>S.dist.includes('C'),25000,'dist:C'],['Raise a Corporate HQ',()=>S.hq>=2,100000,'hq'],
 ['Open the Port district',()=>S.dist.includes('E'),50000,'dist:E'],['Build a port facility',()=>own('port').length>0,75000,'place:port'],
 ['Launch a cargo ship',()=>shipCount()>0,75000,'logi'],['Open Metropolitan City',()=>S.maps.includes(3),250000,'map'],
 ['Build a shopping mall',()=>own('mall').length>0,250000,'place:mall'],['Raise the Mega Corporate HQ',()=>S.hq>=3,1250000,'hq'],
 ['Open the International Port',()=>S.maps.includes(4),1250000,'map'],['Open the Global Business District',()=>S.maps.includes(5),5000000,'map'],
 ['Launch the Rocket HQ',()=>S.hq>=4,12500000,'hq'],['Become the number 1 global tycoon',()=>rank()===1,0,'board'],
 ['Build the ASTRA launch site',()=>S.space.built>=3,125000000,'space'],['Launch your first satellite',()=>satCount()>0,250000000,'space']];

/* Delivery contracts: three offers sized to the fleet, one active at a time */
const fleetRate=()=>{let s=S.trains*TRAIN.load/TRAIN.t;for(const k in VEH)if(VEH[k].load)s+=S.veh[k]*VEH[k].load/VEH[k].t;for(const k in SHIPS)s+=S.ships[k]*SHIPS[k].load/SHIPS[k].t;return s};
const CLIENTS=['Harbourside Hospital','Pinecrest Schools','Lantern Hotels','Goldleaf Supermarkets','Brightway Airport','Oakridge Stadium','Coral Bay Resorts','Foundry Works','Sunrise Bakeries','Metro Transit'];
const nice=n=>{if(n<10)return Math.max(1,Math.floor(n));const p=10**(Math.floor(Math.log10(n))-1);return Math.floor(n/p)*p};
/* what logistics would earn if the whole fleet carried one cargo */
const incomeIf=(c:string)=>{const was={...S.cargo};for(const m in S.cargo)S.cargo[m]=c;const v=logiIncome();S.cargo=was;return v};
/* seconds until the fleet has brought q more containers, from where each vehicle is right now. all: as if everything carried it */
function etaFor(q:number,c:string,all=false){const l=units.filter(u=>u.def.load&&(all||S.cargo[u.mode]===c));if(!l.length)return Infinity;const by=(T:number)=>l.reduce((a,u)=>a+u.def.load*Math.floor((u.t+T*speedOf(u.mode))/u.def.t+1e-9),0);let hi=60;while(by(hi)<q&&hi<1e5)hi*=2;if(hi>=1e5)return Infinity;let lo=0;for(let i=0;i<24;i++){const m=(lo+hi)/2;by(m)<q?lo=m:hi=m}return hi}
/* the bonus, less what is lost (or plus what is gained) by carrying this cargo instead of the present one */
const netOffer=(o:{q:number;c:string;pay:number;time:number})=>o.pay+(incomeIf(o.c)-logiIncome())*Math.min(o.time,etaFor(o.q,o.c,true));
/* when a contract ends the fleet goes back to what it carried before, unless the player has changed it since */
function cargoBack(c:any){if(c&&c.back)for(const m in c.back)if(S.cargo[m]===c.c&&cargoOpen(c.back[m]))S.cargo[m]=c.back[m]}
function makeOffer(i){const open=Object.keys(CARGO).filter(cargoOpen),c=open[Math.random()*open.length|0],hard=[.45,.7,1][i%3],time=[150,180,240][Math.random()*3|0];
 const q=nice(fleetRate()*time*hard),inc=logiIncome(),loss=Math.max(0,inc-incomeIf(c))*time*Math.min(1,hard+.08);return{id:Math.floor(S.t)+'-'+i+'-'+(Math.random()*1e4|0),who:CLIENTS[Math.random()*CLIENTS.length|0],c,q,time,hard:i%3,pay:Math.round(Math.max(q*CARGO[c].v*FLEET_PACE*trade()*.5+inc*time*[.25,.4,.65][i%3],loss+inc*time*[.2,.35,.6][i%3])/100)*100,till:S.t+170+i*25}}
/* returns 'won', 'lost' or null; keeps the offer list fresh */
function stepContracts(){S.offers=S.offers.map(o=>o&&cargoOpen(o.c)?o:null);if(S.con&&!cargoOpen(S.con.c))S.con=null;const c=S.con;let r=null;if(c){if(c.got>=c.q-1e-6){S.cash+=c.pay;S.earned+=c.pay;S.logi+=c.pay;S.won++;r='won'}else if(S.t>=c.end)r='lost';if(r){S.con=null;cargoBack(c)}}
 if(fleetRate()>0)for(let i=0;i<3;i++)if(!S.offers[i]||S.offers[i].till<=S.t||S.offers[i].taken)S.offers[i]=makeOffer(i);return r}
const incomeOn=on=>{let s=0;if(on==='shop'||on==='office')for(const id in S.b)if(KINDS[S.b[id].k].cat===(on==='shop'?'Commercial':'Office'))s+=incOf(id);
 if(on==='truck')for(const k in VEH)if(VEH[k].load)s+=S.veh[k]*payOf(VEH[k],on)/VEH[k].t;if(on==='train')s=S.trains*payOf(TRAIN,on)/TRAIN.t;if(on==='ship')for(const k in SHIPS)s+=S.ships[k]*payOf(SHIPS[k],on)/SHIPS[k].t;return s};
/* returns the key of an event that just began, or 'end' */
function stepEvents(){if(!S.nextEv)S.nextEv=S.t+100;if(S.ev){if(S.ev.end>S.t)return null;S.ev=null;S.nextEv=S.t+110+Math.random()*90;return'end'}
 if(S.t<S.nextEv||nBiz()<3)return null;const total=bizIncome()+logiIncome(),l=Object.keys(EVENTS).filter(k=>k!==S.lastEv&&(!EVENTS[k].on||incomeOn(EVENTS[k].on)>total*.04)),k=l[Math.random()*l.length|0];if(!k){S.nextEv=S.t+60;return null}return startEvent(k)}
function startEvent(k){const E=EVENTS[k],loss=incomeOn(E.on)*(k==='storm'?.65:Math.max(0,1-E.f))*E.dur;S.ev={k,end:S.t+E.dur,cost:Math.max(100,Math.round(loss*.4/100)*100)};S.lastEv=k;return k}

/* Bulk upgrades: best payback first, never touching the cash the player wants to keep */
const gainOf=(id,l)=>incAt(S.b[id].k,PLOT[id].map,l+1)-incAt(S.b[id].k,PLOT[id].map,l);
function bulkPlan(ids:string[]=Object.keys(S.b),max=1e9){let cash=S.cash*(1-S.auto.keep),cost=0;const steps=[],q=ids.filter(i=>S.b[i].l<5&&!S.b[i].done).map(id=>({id,l:S.b[id].l}));
 max=Math.min(max,freeBuilders());while(steps.length<max){let b=null,r=1e99;for(const x of q){if(x.l>=5||steps.includes(x.id))continue;const c=upCost(x.id,x.l);if(c>cash)continue;const y=c/gainOf(x.id,x.l);if(y<r){r=y;b=x}}if(!b)break;const c=upCost(b.id,b.l);cash-=c;cost+=c;b.l++;steps.push(b.id)}return{steps,cost}}
function hirePlan(){let cash=S.cash*(1-S.auto.keep),cost=0;const ids=[];for(const id of Object.keys(S.b).filter(i=>!S.b[i].mgr).sort((a,b)=>mgrCost(a)-mgrCost(b))){const c=mgrCost(id);if(c>cash)break;cash-=c;cost+=c;ids.push(id)}return{ids,cost}}
const managed=()=>Object.keys(S.b).filter(i=>S.b[i].mgr);
/* Units deliver on their own clocks; paid() lets the world show where the money landed */
let units:Unit[]=[];
const builtNews:string[]=[];
function syncUnits(){const want:[Mode,string,number,Haul][]=[];for(const k in VEH)if(VEH[k].load)for(let i=0;i<S.veh[k];i++)want.push(['truck',k,i,VEH[k]]);
 for(let i=0;i<S.trains;i++)want.push(['train','train',i,TRAIN]);for(const k in SHIPS)for(let i=0;i<S.ships[k];i++)want.push(['ship',k,i,SHIPS[k]]);
 const old=new Map(units.map(u=>[u.key,u]));units=want.map(([mode,k,i,def])=>{const key=mode+k+i;return old.get(key)||{key,mode,k,i,def,t:def.t*((i*.37)%1)*.8}})}
function tick(dt,paid){S.t+=dt;/* time played without a server counts as seen, so it is not paid again as time away */if(!CLOCK.ready&&S.seen)S.seen+=dt*1000;calRoll(CLOCK.now());for(const id of finishBuilds())builtNews.push(id);stepIndustry(dt);stepSinks(dt);const inc=bizIncome()*dt;S.cash+=inc;S.earned+=inc;
 for(const u of units){u.t+=dt*speedOf(u.mode);while(u.t>=u.def.t){u.t-=u.def.t;const v=payOf(u.def,u.mode);S.stats.trips=(S.stats.trips||0)+1;S.cash+=v;S.earned+=v;S.logi+=v;if(S.con&&S.cargo[u.mode]===S.con.c)S.con.got+=u.def.load;paid&&paid(u,v)}}}
const fmt=(n:number,dec?:number|boolean)=>{n=Math.max(0,n);if(n<1e4&&!dec)return '$'+Math.floor(n).toLocaleString('en-US');
 for(const[d,s]of[[1e12,'T'],[1e9,'B'],[1e6,'M'],[1e3,'K']] as [number,string][])if(n>=d){const v=n/d;return '$'+(v>=100?v.toFixed(0):v>=10?v.toFixed(1):v.toFixed(2)).replace(/\.0+$|(\.\d*[1-9])0+$/,'$1')+s}
 return '$'+n.toFixed(0)};

/* City Foundation: gifts add up, and each step makes every city prettier */
const BEAUTY=[[5e4,'Flower beds'],[5e5,'Street trees'],[5e6,'Fountains'],[5e7,'Benches and banners'],[5e8,'Golden monuments']] as [number,string][];
const beautyLevel=()=>BEAUTY.filter(b=>(S.donated||0)>=b[0]).length;

/* The Mayor's tax: a bill every ten minutes on net worth, each rate only on the part inside its band */
const TAX_PERIOD=6e5, TAX_GRACE=6e5;
const TAX_BANDS=[[1e6,0],[1e8,.00015],[1e9,.0003],[1e10,.0005],[Infinity,.00075]] as [number,number][];
const taxOf=(worth:number)=>{let from=0,sum=0;for(const[to,rate]of TAX_BANDS){if(worth>from)sum+=(Math.min(worth,to)-from)*rate;from=to}return Math.floor(sum)};
let taxSpared=false;
const taxLate=(now:number)=>!taxSpared&&S.tax.due>0&&now>S.tax.issued+TAX_GRACE;
const taxMul=()=>{const now=CLOCK.now();return taxLate(now)?.75:S.tax.good>now?1.05:1};
/* sends the bill when it is time and returns it. Bills never stack, however long the player was away. */
function taxStep(now:number){const t=S.tax;if(!t.next){S.tax={...t,next:now+TAX_PERIOD,gave:S.donated||0};return 0}if(t.next>now+TAX_PERIOD){S.tax={...t,next:now+TAX_PERIOD};return 0}if(now<t.next)return 0;
 if(t.due>0){S.tax={...t,next:now+TAX_PERIOD};return 0}
 const full=taxOf(netWorth()),due=full-Math.min((S.donated||0)-t.gave,Math.floor(full/2));
 S.tax={...t,next:now+TAX_PERIOD,gave:S.donated||0,due,issued:now};return due}
/* pays as much as the cash allows and returns what was paid */
function payTax(now:number){const t=S.tax,sum=Math.min(S.cash,t.due);if(sum<=0)return 0;S.cash-=sum;const due=t.due-sum<1?0:t.due-sum;
 S.tax={...t,due,paid:t.paid+sum,good:!due&&now<=t.issued+TAX_GRACE?t.next:t.good};return sum}
const CIVIC=[[1e5,'Street lamps'],[1e7,'Park corners'],[1e8,'Twin fountains'],[1e9,'Statues of the Mayor']] as [number,string][];
const civicLevel=()=>CIVIC.filter(c=>S.tax.paid>=c[0]).length;

/* Research: permanent bonuses, each level three times the price of the last */
const RD:Record<string,{n:string;d:string;base:number;max:number;now:(l:number)=>string}>={
 prod:{n:'Faster production',d:'Factories make 10% more per level.',base:25e4,max:10,now:l=>`+${l*10}% output`},
 lean:{n:'Lean operations',d:'Running a factory costs 6% less per level.',base:5e5,max:5,now:l=>`-${l*6}% running cost`},
 store:{n:'Smart storage',d:'20% more room for each good per level.',base:15e4,max:10,now:l=>`+${l*20}% storage`},
 ship:{n:'Express routes',d:'Shipments arrive 10% sooner per level.',base:2e5,max:5,now:l=>`-${l*10}% travel time`},
 slot:{n:'More shipments',d:'One more shipment on the road per level.',base:2e6,max:3,now:l=>`+${l} slot${l===1?'':'s'}`},
 brand:{n:'Brand power',d:'All business income rises 3% per level.',base:1e6,max:10,now:l=>`+${l*3}% income`}};
const rdLv=(k:string)=>(S.rd&&S.rd[k])||0;
const rdCost=(k:string)=>RD[k].base*3**rdLv(k);
/* Mega projects: five stages each, stage n costs n times the base. They count towards net worth. */
const MEGA:Record<string,{n:string;d:string;base:number}>={
 stadium:{n:'National Stadium',d:'A bowl of stands, floodlights and a green pitch.',base:4e6},
 airport:{n:'International Airport',d:'Runway, terminal, control tower and aircraft.',base:2e7},
 tower:{n:'Sky Landmark',d:'The tallest tower on the sea, lit at night.',base:1e8}};
const megaStage=(k:string)=>(S.mega&&S.mega[k])||0;
const megaCost=(k:string)=>MEGA[k].base*(megaStage(k)+1);
const megaValue=()=>Object.keys(MEGA).reduce((a,k)=>a+MEGA[k].base*megaStage(k)*(megaStage(k)+1)/2,0);

/* ---------- places for spare cash: shares, adverts, resorts, franchises, luxuries, shows and tenders ---------- */
const STOCKS:Record<string,{n:string;base:number}>={
 nova:{n:'Nova Corporation',base:5e4},titan:{n:'Titan Industries',base:2e4},blue:{n:'Bluewater Shipping',base:5e3},halcyon:{n:'Halcyon Foods',base:1e3},summit:{n:'Summit Motors',base:200}};
const SHARE_CAP=1000,FEE=.02,DIV=.0002;
const priceNow=(k:string)=>{const h=S.mkt&&S.mkt[k];return h?h[h.length-1]:STOCKS[k].base};
const sharesHeld=(k:string)=>S.port&&S.port[k]?S.port[k].q:0;
const shareValue=()=>Object.keys(STOCKS).reduce((a,k)=>a+sharesHeld(k)*priceNow(k),0);
/* each price wanders, and is pulled gently back towards its usual level */
function stepMarket(){const m={...S.mkt};for(const k in STOCKS){const b=STOCKS[k].base,p=priceNow(k),next=Math.max(b*.5,Math.min(b*1.8,p*(1+(Math.random()-.5)*(calOn('market')?.22:.09))+(b-p)*.04));m[k]=[...(m[k]||[b]),Math.round(next*100)/100].slice(-30)}S.mkt=m}
function buyShares(k:string,n:number){const q=Math.min(n,SHARE_CAP-sharesHeld(k),Math.floor(S.cash/(priceNow(k)*(1+FEE))));if(q<1)return 0;const c=q*priceNow(k)*(1+FEE),o=S.port&&S.port[k]||{q:0,cost:0};S.cash-=c;S.port={...S.port,[k]:{q:o.q+q,cost:o.cost+c}};return q}
function sellShares(k:string,n:number){const q=Math.min(n,sharesHeld(k));if(q<1)return 0;const o=S.port[k],got=q*priceNow(k)*(1-FEE);S.cash+=got;S.port={...S.port,[k]:{q:o.q-q,cost:o.cost*(o.q-q)/o.q}};return q}

const adOn=()=>!!S.ad&&S.ad.end>S.t, adCost=()=>Math.round(Math.max(5e4,(bizIncome()/(adOn()?2:1))*60));
function runAd(){if((S.ad&&S.ad.cool>S.t)||!pay(adCost()))return false;S.ad={end:S.t+120,cool:S.t+3600};return true}

const RESORTS:Record<string,{n:string;d:string;cost:number}>={
 villas:{n:'Beach Villas',d:'Thatched villas around a pool.',cost:2e6},coral:{n:'Coral Resort',d:'A long hotel with a lagoon.',cost:12e6},
 skyline:{n:'Sunset Hotel',d:'A tall hotel over the sea.',cost:6e7},paradise:{n:'Paradise Island',d:'The grandest stay on the coast.',cost:3e8}};
const resortLv=(k:string)=>(S.resort&&S.resort[k])||0, resortCost=(k:string)=>RESORTS[k].cost*(resortLv(k)+1);
const resortPays=(k:string,l=resortLv(k))=>RESORTS[k].cost*l/14400*(calOn('resort')?2:1)*(1+.15*beautyLevel());
const resortIncome=()=>Object.keys(RESORTS).reduce((a,k)=>a+resortPays(k),0);

const FRAN_BASE:Record<number,number>={2:5e6,3:2e7,4:8e7,5:3e8};
const franLv=(m:number)=>(S.fran&&S.fran[m])||0, franCost=(m:number)=>FRAN_BASE[m]*(franLv(m)+1);
const franPays=(m:number,l=franLv(m))=>FRAN_BASE[m]*l/14400;
const franIncome=()=>Object.keys(FRAN_BASE).reduce((a,m)=>a+franPays(+m),0);

const LUX:Record<string,{n:string;d:string;cost:number}>={
 balloon:{n:'Hot air balloon',d:'Drifts over the city.',cost:1e6},heli:{n:'Private helicopter',d:'Circles the towers.',cost:5e6},
 yacht:{n:'Luxury yacht',d:'Cruises round the island.',cost:2e7},jet:{n:'Private jet',d:'Flies high with your colours.',cost:8e7}};
const owned=(k:string)=>!!(S.lux&&S.lux[k]);

const HQ_COLORS:Record<string,string>={coral:'#e2542c',teal:'#1c6e8c',violet:'#6a45b0',green:'#0b7d47',gold:'#c98a12',black:'#1d2528',rose:'#d9447a',sky:'#2f9fe0',diamond:'#5fd6d0'};
const GEM_COLORS:Record<string,number>={rose:80,sky:80,diamond:150};
const HQ_ITEMS:Record<string,{n:string;cost:number}>={flags:{n:'Company flags',cost:5e5},lights:{n:'Night lights',cost:2e6},garden:{n:'Fountain garden',cost:5e6},statue:{n:'Golden statue',cost:2e7}};
const HQ_LOGOS=['letter','★','♛','◆'], PAINT=1e5;

const SHOWS:Record<string,{n:string;d:string;cost:number;mul:number;dur:number}>={
 fire:{n:'Fireworks night',d:'Fireworks over the city. +10% income for 2 minutes.',cost:5e5,mul:1.1,dur:120},
 parade:{n:'Street parade',d:'Floats and balloons in town. +20% income for 3 minutes.',cost:3e6,mul:1.2,dur:180},
 concert:{n:'Mega concert',d:'A stage with a light show. +35% income for 3 minutes.',cost:15e6,mul:1.35,dur:180}};
const showOn=()=>S.show&&S.show.end>S.t?S.show.k:'';
function startShow(k:string){if(showOn()||!pay(SHOWS[k].cost))return false;S.show={k,end:S.t+SHOWS[k].dur};return true}

const WORKS=['Coastal highway','General hospital','Rail extension','National library','Flood barrier','Solar park','Sports complex','Harbour bridge'];
const MARGINS:[string,number,number][]=[['Modest',.2,.9],['Standard',.5,.65],['Ambitious',1,.35]];
/* a government project: you put up the capital, and win it back with your margin */
function newTender(){S.tender={n:WORKS[Math.random()*WORKS.length|0],cap:nice(Math.max(1e6,netWorth()*.02)),till:S.t+120}}
function bidTender(i:number,roll=Math.random()){const t=S.tender,m=MARGINS[i];if(!t||t.end||!m||S.cash<t.cap)return null;
 if(roll>=m[2]){S.cash-=t.cap*.05;S.tender=null;S.nextTender=S.t+14400;return'lost'}S.cash-=t.cap;S.tender={...t,end:S.t+180,back:t.cap*(1+m[1])};return'won'}

const sinkValue=()=>shareValue()+Object.keys(RESORTS).reduce((a,k)=>a+RESORTS[k].cost*resortLv(k)*(resortLv(k)+1)/2,0)+
 Object.keys(FRAN_BASE).reduce((a,m)=>a+FRAN_BASE[+m]*franLv(+m)*(franLv(+m)+1)/2,0)+Object.keys(LUX).reduce((a,k)=>a+(owned(k)?LUX[k].cost:0),0)+(S.tender&&S.tender.end?S.tender.cap:0);
const showMul=()=>showOn()?SHOWS[showOn()].mul:1;
const sinkNews:[string,string][]=[];
function stepSinks(dt:number){S.mktT=(S.mktT||0)+dt;for(let i=0;i<30&&S.mktT>=60;i++){S.mktT-=60;stepMarket()}S.mktT%=60;
 S.divT=(S.divT||0)+dt;if(S.divT>=60){const n=Math.floor(S.divT/60);S.divT%=60;const d=shareValue()*DIV*n;if(d>=1){S.cash+=d;S.earned+=d;sinkNews.push(['Dividends',String(d)])}}
 const t=S.tender;if(t&&t.end){if(S.t>=t.end){S.cash+=t.back;S.earned+=t.back-t.cap;S.trophy=[...(S.trophy||[]),t.n].slice(-20);S.tender=null;S.nextTender=S.t+14400;sinkNews.push([t.n+' finished',String(t.back)])}}
 else if(t){if(S.t>=t.till){S.tender=null;S.nextTender=S.t+3600}}else if(S.t>=(S.nextTender||0))newTender()}
