const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

const world=fs.readFileSync('src/world.ts','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
test('MAP-R1 adds decorative street geometry to the existing loaded road grid',()=>{
 const load=world.indexOf('function loadMap(id)');
 const begin=world.indexOf('// MAP-R1: subtle continuous road-edge definition',load);
 const end=world.indexOf('// rails',begin);
 assert.ok(load>=0&&begin>load&&end>begin);
 const part=world.slice(begin,end);
 assert.match(part,/for\(let r=0;r<RN;r\+\+\)for\(let c=0;c<CN;c\+\+\)/);
 assert.match(part,/16\.65/);
 assert.match(part,/2\.75/);
 assert.match(part,/g\.box\(/);
 assert.doesNotMatch(part,/PLOTS\[|S\.b\[|S\.cash\s*=|S\.maps\s*=|R\.setPixelRatio|localStorage|save\(/);
});
test('MAP-R1 retains map loading, existing plot layout and iPhone WebGL recovery',()=>{
 assert.match(world,/function loadMap\(id\)/);
 assert.match(world,/const T=THEME\[id\],rows=LAYOUT\[id\]/);
 assert.match(world,/webglcontextrestored/);
 assert.match(game,/renderStatsSample\(real\)/);
});
