const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const game=fs.readFileSync('src/game.ts','utf8');
const page=fs.readFileSync('src/page.html','utf8');
const globe=fs.readFileSync('src/globe.ts','utf8');

test('R6A mobile peek height is not overridden by legacy globe rule',()=>{
 assert.match(page,/body\.globe #panel\.map-peek:not\(\.full\)\{height:min\(28dvh,260px\)/);
 assert.match(page,/body\.globe #panel:not\(\.full\):not\(\.map-peek\)\{height:46%\}/);
 assert.match(page,/body\.globe #panel\.full\{height:calc\(100dvh/);
});
test('R6A map search text persists during background map redraws',()=>{
 assert.match(game,/search=keep&&ui\.v==='map'/);
 assert.match(game,/field\.value=searchText/);
 assert.match(game,/dispatchEvent\(new Event\('input',\{bubbles:true\}\)\)/);
 assert.match(game,/field\.focus\(\{preventScroll:true\}\)/);
 assert.match(game,/field\.setSelectionRange\(searchStart,searchStart\)/);
});
test('R6A opening another panel resets peek and swiping to full remains available',()=>{
 assert.match(game,/classList\.remove\('full','map-peek'\)/);
 assert.match(game,/else if\(dy<-50\)p\.classList\.add\('full'\)/);
 assert.match(globe,/p\.classList\.remove\('full'\);p\.classList\.toggle\('map-peek'\)/);
});
test('R6A accessibility touch controls and motion preferences persist',()=>{
 assert.match(page,/#region-search\{[^}]*height:44px/);
 assert.match(page,/\.region-choices button\{[^}]*min-height:54px/);
 assert.match(page,/prefers-reduced-motion:reduce\)\{body\.globe #panel/);
 assert.match(page,/env\(safe-area-inset-bottom\)/);
});
test('R6A remains purely visual: no added ownership, premium or Cloud Save writes',()=>{
 const region=globe.slice(globe.indexOf('/* R6A: a searchable'),globe.indexOf('(LIVE as any).raid'));
 assert.doesNotMatch(region,/S\.maps\.push|WALLET|CLOUD\.push|localStorage\.setItem|\bsave\(/);
 const economy=fs.readFileSync('src/economy.ts','utf8');
 const registry=economy.slice(economy.indexOf('const MAPS='),economy.indexOf('const DIST='));
 assert.doesNotMatch(registry,/\b18:\s*\{/);
});
