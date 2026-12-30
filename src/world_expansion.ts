/* MAP-R7A — PLANNING-ONLY world expansion catalogue.
   These are visual survey markers, NOT registered maps. Never add these to
   MAPS, WHERE, LAYOUT, WANTS, PLOTS, discoveries, saves, or purchase actions.
   Region 18 deliberately has no entry and remains NO GO. */
type FutureWorldSite = Readonly<{
 id:number; name:string; biome:string; category:string; lat:number; lon:number;
}>;
const FUTURE_WORLD_SITES:readonly FutureWorldSite[]=Object.freeze([
 {id:17,name:'EcoTech Island',biome:'Temperate green coast',category:'Renewable energy',lat:4,lon:-124},
 {id:19,name:'Paradise Resort',biome:'Tropical archipelago',category:'Tourism',lat:-9,lon:94},
 {id:20,name:'Silicon Valley',biome:'Coastal technology park',category:'Technology',lat:26,lon:82},
 {id:21,name:'Aviation City',biome:'Highland plateau',category:'Air logistics',lat:-39,lon:-86},
 {id:22,name:'Financial Capital',biome:'Urban peninsula',category:'Finance',lat:59,lon:54},
 {id:23,name:'Oceanic Mega Port',biome:'Artificial reef island',category:'Shipping',lat:-58,lon:87},
 {id:24,name:'Fusion Valley',biome:'Volcanic highlands',category:'Advanced energy',lat:11,lon:-177},
 {id:25,name:'Empire Nexus',biome:'Future megacity',category:'Endgame',lat:62,lon:-165}
].map(site=>Object.freeze(site)));
const futureWorldSite=(id:number)=>FUTURE_WORLD_SITES.find(site=>site.id===id);
const futureWorldCoordinates=(site:FutureWorldSite)=>{
 const lat=site.lat*Math.PI/180,lon=site.lon*Math.PI/180;
 return [Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon)] as const;
};
