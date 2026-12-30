const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync('src/world.ts','utf8');

test('MAP-R1b park dressing is restricted to existing public park blocks',()=>{
 const start=source.indexOf('// MAP-R1b: compact civic park dressing');
 const end=source.indexOf("if(k==='k')",start);
 assert.ok(start>0&&end>start);
 const body=source.slice(start,end);
 assert.match(body,/if\(k==='p'\)/);
 assert.match(body,/const paving=/);
 assert.match(body,/g\.box\(0,\.015,side\*14,25,\.035,1,paving\)/);
 assert.match(body,/g\.cyl\(side\*13,\.27,off,\.53,\.65,\.28,green/);
 assert.doesNotMatch(body,/\bS\.|\bA\.|\bPLOTS\[|\bPLOT\[|\bCLOUD\.|localStorage|\bsave\(/);
});
test('MAP-R1b preserves original plot, traffic and shoreline construction',()=>{
 assert.match(source,/const T=THEME\[id\],rows=LAYOUT\[id\]/);
 assert.match(source,/\/\/ the shore: rocks all round, palms on the warm islands/);
 assert.match(source,/\/\/ trees: instanced, one draw call for each kind/);
 assert.match(source,/\/\/ MAP-R1: subtle continuous road-edge definition/);
});
