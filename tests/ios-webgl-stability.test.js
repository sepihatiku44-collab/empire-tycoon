const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const world=fs.readFileSync('src/world.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
const economy=fs.readFileSync('src/economy.ts','utf8');
test('phone GPU uses reduced pixel ratio, shadow resolution and antialiasing',()=>{
 assert.match(world,/mobileWebGL\(\)\?'default':'high-performance'/);
 assert.match(world,/antialias:!mobileWebGL\(\)/);
 assert.match(world,/mobile\?\(S\.set\.saver\?1:1\.25\)/);
 assert.match(world,/const n=mobile\?1024:/);
});
test('GPU context loss explicitly stops rendering and can restore renderer resources',()=>{
 assert.match(world,/addEventListener\('webglcontextlost',e=>\{e\.preventDefault\(\);webglContextLost=true/);
 assert.match(world,/addEventListener\('webglcontextrestored'/);
 assert.match(world,/applyQuality\(\);R\.shadowMap\.needsUpdate=true;webglContextLost=false/);
 assert.match(game,/if\(webglContextLost\)\{last=now;return\}/);
});
test('mobile train draw cap preserves fleet and cloud income calculations',()=>{
 assert.match(world,/Math\.min\(mobileWebGL\(\)\?2:3,S\.trains\)/);
 assert.match(world,/j<\(mobileWebGL\(\)\?5:8\)/);
 assert.match(economy,/S\.trains\*payOf\(TRAIN,'train'\)\/TRAIN\.t/);
 assert.match(economy,/const TRAIN:Haul=\{n:'Cargo train',cost:5e5,load:24,t:45\}/);
});
test('low-memory protections do not mutate user state or clear saves',()=>{
 const modified=world.slice(world.indexOf('const mobileWebGL='),world.indexOf('function resize()'));
 assert.doesNotMatch(modified,/localStorage\.clear|localStorage\.removeItem|S\.cash\s*=|S\.trains\s*=/);
 assert.match(game,/localStorage\.setItem\(KEY,JSON\.stringify\(S\)\)/);
});
