/* ---------- TRAIN EVOLUTION: visual progression tied to existing terminal levels. ---------- */
/* No new saved fields, payments or logistics income multipliers. */
const TRAIN_EVOLUTION=[
 {name:'Classic Diesel Freight',kmh:80,track:'Standard rail',kind:'diesel',color:'#b84a30',stripe:'#f5ce85'},
 {name:'Diesel Electric Express',kmh:110,track:'Standard rail',kind:'diesel-electric',color:'#ef9f32',stripe:'#172f43'},
 {name:'Electric Cargo Train',kmh:140,track:'Electric rail',kind:'electric',color:'#37769e',stripe:'#d8f0f5'},
 {name:'Intermodal Express',kmh:160,track:'Electric rail',kind:'intermodal',color:'#207f86',stripe:'#ffce70'},
 {name:'High-Speed Rail',kmh:220,track:'High-speed railway',kind:'high-speed',color:'#d6e7eb',stripe:'#246dac'},
 {name:'Bullet Train',kmh:300,track:'High-speed railway',kind:'bullet',color:'#f5f8f8',stripe:'#277dcd'},
 {name:'Hyper Bullet Train',kmh:350,track:'Dedicated high-speed railway',kind:'hyper-bullet',color:'#e8eff5',stripe:'#eb5939'},
 {name:'Magnetic Levitation',kmh:430,track:'Maglev guideway',kind:'maglev',color:'#d0f1ed',stripe:'#17acae'},
 {name:'Super Maglev X',kmh:600,track:'High-speed maglev guideway',kind:'super-maglev',color:'#e0e4ed',stripe:'#8176db'},
 {name:'Quantum Tube Express',kmh:1000,track:'Vacuum-tube concept',kind:'tube-concept',color:'#d5e7f1',stripe:'#3fe1ff'}
] as const;
const trainEvolutionLevel=()=>Math.min(10,Math.max(1,lv('term')||1));
const trainEvolution=()=>TRAIN_EVOLUTION[trainEvolutionLevel()-1];
/* On-screen animation only; kph are concept/lore labels, not physical map scale.
   Curved city rail geometry cannot realistically support high-speed operations. */
const trainScenePace=()=>13*(1+Math.min(1.05,(trainEvolutionLevel()-1)*.115));
