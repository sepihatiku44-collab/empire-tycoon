/* MAP-R7B — EcoTech Island concept blueprint. Strictly non-playable.
   These records are not KINDS, MAPS, LAYOUT, PLOTS, WANTS, wallet prices or saved data. */
type EcoTechZone = 'C'|'I'|'E'|'N'|'P'|'W';
type EcoTechConcept = Readonly<{id:string;name:string;zone:EcoTechZone;purpose:string;dependency:string}>;
const ECOTECH_BUILDINGS:readonly EcoTechConcept[]=Object.freeze([
 {id:'solar_farm',name:'Solar Farm',zone:'E',purpose:'Daylight electricity generation',dependency:'Power grid'},
 {id:'wind_park',name:'Offshore Wind Park',zone:'E',purpose:'Variable wind generation',dependency:'Grid substation'},
 {id:'battery_storage',name:'Battery Storage',zone:'I',purpose:'Grid balancing and storage',dependency:'Renewable supply'},
 {id:'green_hydrogen',name:'Green Hydrogen Plant',zone:'I',purpose:'Convert renewable power to hydrogen',dependency:'Surplus renewable electricity and water'},
 {id:'recycle_center',name:'Circular Recycling Center',zone:'I',purpose:'Material recovery and sorting',dependency:'Industrial feedstock'},
 {id:'research_campus',name:'Clean Energy Research Campus',zone:'C',purpose:'Research and productivity',dependency:'Research staff'},
 {id:'ecotech_hq',name:'EcoTech Operations Hub',zone:'C',purpose:'Operate regional clean infrastructure',dependency:'Existing HQ progression'},
 {id:'eco_port',name:'Low-Emission Port',zone:'P',purpose:'Regional logistics',dependency:'Existing shipping rules'}
].map(x=>Object.freeze({...x,zone:x.zone as EcoTechZone})));
/* 8×8 is a *design sketch*, not the economy engine's lot parser.
   Explicit water / nature reserves are never priced or counted as buildable. */
const ECOTECH_PLAN:readonly string[]=Object.freeze([
 'WWWWPPWW',
 'WNNNEENW',
 'WNNEEENW',
 'WCCIIIEW',
 'WCCIIIEW',
 'WNCCIIEW',
 'WNNCEENW',
 'WWWWWWWW'
]);
const ECOTECH_ZONE_INFO:Readonly<Record<EcoTechZone,Readonly<{name:string;color:string;buildable:boolean}>>>=Object.freeze({
 W:Object.freeze({name:'Coastal waters',color:'#2d738e',buildable:false}),
 N:Object.freeze({name:'Protected nature',color:'#3c976a',buildable:false}),
 C:Object.freeze({name:'Research / offices',color:'#d8b86b',buildable:true}),
 I:Object.freeze({name:'Clean industry',color:'#8ba6bd',buildable:true}),
 E:Object.freeze({name:'Renewable generation',color:'#9cbf75',buildable:true}),
 P:Object.freeze({name:'Low-emission port',color:'#a38bc1',buildable:true})
});
const ecotechCounts=()=>{
 const zones=Object.fromEntries(Object.keys(ECOTECH_ZONE_INFO).map(key=>[key,0])) as Record<EcoTechZone,number>;
 for(const row of ECOTECH_PLAN)for(const key of row)zones[key as EcoTechZone]++;
 return {zones,total:ECOTECH_PLAN.reduce((n,row)=>n+row.length,0),buildable:Object.keys(zones).reduce((n,key)=>n+(ECOTECH_ZONE_INFO[key as EcoTechZone].buildable?zones[key as EcoTechZone]:0),0)};
};
const ecotechArchitectureGate=()=>Object.freeze({
 planningOnly:true,liveMap:false,pricingApproved:false,saveSchemaApproved:false,premiumWalletChange:false,
 registeredRegionId:17,excludedRegionId:18,source:'R7B concept, requires cloud staging and economic balancing'
});
