/* MAP-R7B.1 — Procedural, low-draw-call EcoTech building asset prototypes.
   Geometry only. Never placed by live KINDS, MAPS, LAYOUT, PLOTS or world loaders.
   Generated using the game's existing Geo batching (solid/glass/light/metal).
   Model dimensions are concept scale, not real gameplay collision footprints. */
type EcoAssetQuality='mobile'|'desktop';
type EcoAssetSpec=Readonly<{id:string;title:string;span:number;height:number;accent:string;detail:string}>;
const ECOTECH_ASSET_SPECS:readonly EcoAssetSpec[]=Object.freeze([
 {id:'solar_farm',title:'Solar Farm',span:25,height:8,accent:'#4b9dc5',detail:'Tilted photovoltaic arrays and inverter cabin'},
 {id:'wind_park',title:'Offshore Wind Park',span:25,height:29,accent:'#d9e3e6',detail:'Two towers with three-blade turbines'},
 {id:'battery_storage',title:'Battery Storage',span:21,height:9,accent:'#62bd84',detail:'Modular power containers and electrical inverter'},
 {id:'green_hydrogen',title:'Green Hydrogen Plant',span:25,height:15,accent:'#70cab1',detail:'Electrolyser, storage cylinders and connecting pipework'},
 {id:'recycle_center',title:'Circular Recycling Center',span:25,height:13,accent:'#c5aa66',detail:'Sorting shed, intake ramp and processing silo'},
 {id:'research_campus',title:'Clean Energy Research Campus',span:23,height:21,accent:'#80c7e2',detail:'Research labs with solar roof and glass atrium'},
 {id:'ecotech_hq',title:'EcoTech Operations Hub',span:23,height:25,accent:'#d4ba79',detail:'Tiered command tower and green roof'},
 {id:'eco_port',title:'Low-Emission Port',span:27,height:18,accent:'#91aebc',detail:'Quay, shore-power cabinet and loading crane'}
].map(x=>Object.freeze(x)));
const ecoAssetSpec=(id:string)=>ECOTECH_ASSET_SPECS.find(x=>x.id===id);
const ecoAssetBudget=(quality:EcoAssetQuality)=>Object.freeze({rotorParts:quality==='mobile'?2:3,solarRows:quality==='mobile'?2:3,windowBands:quality==='mobile'?2:4});
/** Each asset merges to the existing Geo material batches when g.mesh() is called.
    This function is intentionally pure with respect to game state and never invokes mesh(),
    so a future approved gallery may cache geometry and independently decide GPU disposal. */
function buildEcoTechAsset(g:Geo,id:string,quality:EcoAssetQuality='mobile'){
 const spec=ecoAssetSpec(id);if(!spec)throw Error('Unknown EcoTech asset');
 const b=ecoAssetBudget(quality),C=spec.accent;
 const ground='#718b78',steel='#657781',pale='#d9e4df',dark='#233c4a',glass='#6ea4bc';
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>g.box(x,y,z,w,h,d,c);
 const cyl=(x:number,y:number,z:number,r:number,R:number,h:number,c:string)=>g.cyl(x,y,z,r,R,h,c,{n:quality==='mobile'?8:12});
 // Plinths and a deliberate minimum of separately modeled details for mobile.
 box(0,-.25,0,spec.span,.35,spec.span,ground);
 switch(id){
  case 'solar_farm':
   box(0,0,8,8,4,5,pale);box(0,4,8,8,.35,5,C);
   for(let row=0;row<b.solarRows;row++)for(let col=0;col<3;col++){
    const x=-8+col*8,z=-7+row*5;
    box(x,0,z,.5,1.25,.5,steel);
    g.at(x,1.6,z,-.08,()=>{box(0,0,0,6,.22,3.4,dark);box(0,.23,0,5.5,.08,3,glass);});
   }break;
  case 'wind_park':
   for(const x of [-7,7]){
    cyl(x,0,0,1.25,.45,23,pale);
    box(x,22,0,3,1.4,2.5,steel);
    // Fixed rotor orientation in the prototype; no animation scheduling.
    for(let blade=0;blade<b.rotorParts;blade++)g.at(x,22,1.45,blade*2*Math.PI/Math.max(3,b.rotorParts),()=>box(0,0,5,.55,.28,9,pale));
    cyl(x,21.5,1.6,.7,.7,1,C);
   }break;
  case 'battery_storage':
   for(let row=0;row<2;row++)for(let col=0;col<3;col++){
    const x=-7+col*7,z=-5+row*10;box(x,0,z,6,5.8,8,pale);box(x,5.8,z,6,.4,8,C);
    for(let i=0;i<3;i++)box(x-2+i*2,2,z+4.02,1.3,2,.13,dark);
   }box(0,0,9,8,3,3,steel);break;
  case 'green_hydrogen':
   box(-5,0,-3,13,8,10,pale);box(-5,8,-3,13,.5,10,C);
   for(const x of [5,9])for(const z of [-5,3]){cyl(x,0,z,1.5,1.5,11,steel);cyl(x,11,z,1.5,0,2,C)}
   box(1,4,4,11,.7,.8,C);box(9,4,-1,.8,1,13,C);break;
  case 'recycle_center':
   box(-4,0,0,17,9,14,steel);box(-4,9,0,18,1,15,C);
   box(-4,0,9,9,2,4,dark);box(7,0,-5,6,6,6,pale);cyl(7,6,-5,2.7,1.2,3,C);
   for(let i=0;i<3;i++)box(-9+i*3,1,7,2,2,2,C);
   break;
  case 'research_campus':
   box(-4,0,0,13,13,13,pale);box(6,0,2,8,9,10,glass);
   for(let i=0;i<b.windowBands;i++)box(-4,2+i*2.7,6.6,12.5,.35,.25,dark);
   box(-4,13,0,14,.45,14,C);
   for(let i=0;i<b.solarRows;i++)box(-9+i*4,13.5,0,3,.25,9,dark);
   break;
  case 'ecotech_hq':
   box(0,0,0,16,11,16,pale);box(0,11,0,12,9,12,glass);box(0,20,0,8,3,8,dark);
   for(let i=0;i<b.windowBands;i++)box(0,12+i*2,6.1,11,.2,.3,C);
   box(0,23,0,9,.35,9,C);cyl(0,23,0,.3,.3,3,pale);
   break;
  case 'eco_port':
   box(0,0,0,25,2,19,steel);box(0,2,-7,22,.35,3,pale);
   box(-7,2,2,8,5,6,dark);box(-7,7,2,8,.35,6,C);
   box(7,2,5,5,4,6,pale);box(7,6,5,5,.35,6,C);
   box(4,2,-6,1.3,14,1.3,pale);box(4,16,-2,1,1.5,13,pale);
   box(4,10,4,.18,6,.18,C);break;
 }
 return Object.freeze({id:spec.id,quality,span:spec.span,height:spec.height,batchedMaterials:4});
}
