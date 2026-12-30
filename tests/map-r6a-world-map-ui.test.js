const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const globe=fs.readFileSync('src/globe.ts','utf8');
const html=fs.readFileSync('src/page.html','utf8');
const economy=fs.readFileSync('src/economy.ts','utf8');
function regionPicker(){
 const compiled=fs.readFileSync('build/globe.js','utf8');
 const begin=compiled.indexOf('const islandChips =');
 const end=compiled.indexOf('const districtList =',begin);
 assert.ok(begin>=0&&end>begin,'compiled R6A picker must be present');
 const listeners={};
 const state={maps:[1]};
 const maps={1:{n:'Starter City'},2:{n:'Industrial Island'},6:{n:'Classified Timber Coast'}};
 const ctx=vm.createContext({
   MAPS:maps,S:state,known:id=>id===1||id===2,esc:v=>String(v),
   document:{addEventListener:(name,fn)=>listeners[name]=fn},LIVE:{}
 });
 vm.runInContext(compiled.slice(begin,end)+';this.picker=islandChips;',ctx,{timeout:3000});
 return {html:ctx.picker(1),listeners};
}
test('R6A region picker uses only existing MAPS and keeps hidden island names secret',()=>{
 const {html}=regionPicker();
 assert.match(html,/region-picker/);
 assert.match(html,/World regions/);
 assert.match(html,/1 of 3 opened/);
 assert.match(html,/data-a="isle\|1"/);
 assert.match(html,/data-a="isle\|2"/);
 assert.match(html,/data-a="isle\|6"/);
 assert.match(html,/Industrial Island/);
 assert.doesNotMatch(html,/Classified Timber Coast/);
 assert.match(html,/Unknown island/);
 assert.doesNotMatch(html,/isle\|18/);
});
test('R6A selected region, unlocked and undiscovered states remain accessible',()=>{
 const {html}=regionPicker();
 assert.match(html,/aria-pressed="true"/);
 assert.match(html,/aria-label="Region 1: Starter City, Open"/);
 assert.match(html,/aria-label="Region 2: Industrial Island, Locked"/);
 assert.match(html,/aria-label="Region 6: Unknown island, Unexplored"/);
 assert.match(html,/role="group" aria-label="Region navigation"/);
});
test('R6A search filters current picker only; no save or unlock mutation',()=>{
 const {listeners}=regionPicker();
 assert.equal(typeof listeners.input,'function');
 assert.match(globe,/field.id!=='region-search'/);
 assert.match(globe,/button.hidden=!match/);
 const chunk=globe.slice(globe.indexOf('/* R6A: a searchable'),globe.indexOf('(LIVE as any).raid'));
 assert.doesNotMatch(chunk,/S\.maps\.push|S\.cash\s*=|localStorage\.|\bsave\(/);
});
test('R6A prevents overlapping globe labels and prioritizes selected region',()=>{
 assert.match(globe,/const occupied:\{x:number;y:number\}\[\]=\[\]/);
 assert.match(globe,/Number\(b\.userData\.m===GL\.sel\)-Number\(a\.userData\.m===GL\.sel\)/);
 assert.match(globe,/occupied\.some\(q=>Math\.abs\(q\.x-x\)/);
 assert.match(globe,/s\.visible=false;continue/);
 assert.match(globe,/GL\.sel/);
});
test('R6A mobile controls include 44px search, peek sheet and existing drag to full',()=>{
 assert.match(html,/body\.globe #panel\.map-peek:not\(\.full\)/);
 assert.match(html,/#region-search\{[^}]*height:44px/);
 assert.match(html,/env\(safe-area-inset-bottom\)/);
 assert.match(globe,/data-a="mapview\|peek"/);
 assert.match(globe,/p\.classList\.toggle\('map-peek'\)/);
 assert.match(html,/#panel\.full/);
});
test('R6A preserves locked Region 18 and Cloud Save economic source',()=>{
 const registry=economy.slice(economy.indexOf('const MAPS='),economy.indexOf('const DIST='));
 assert.doesNotMatch(registry,/\b18:\s*\{/);
 assert.match(globe,/regionRequirement\(m,S\.hq,S\.maps\)/);
 assert.match(globe,/if \(!known\(m\)\) return unknownPage\(m\)/);
 assert.doesNotMatch(globe.slice(globe.indexOf('/* R6A: a searchable'),globe.indexOf('(LIVE as any).raid')),/WALLET|CLOUD|GUARD/);
});
