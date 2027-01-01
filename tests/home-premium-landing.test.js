const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const page=fs.readFileSync('src/page.html','utf8');
const game=fs.readFileSync('src/game.ts','utf8');
const build=fs.readFileSync('build.sh','utf8');
const sky=fs.readFileSync('assets/premium-home-skyline.svg','utf8');
const start=page.slice(page.indexOf('<div id="start"'),page.indexOf('<svg width="0"',page.indexOf('<div id="start"')));
test('Premium landing preserves original login form and cloud state binding IDs',()=>{
 for(const id of ['start','sf','sm','sl','sn','sb','home-retry','home-sync','home-name','home-level','home-worth','home-builders']){
  assert.equal((start.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'missing/duplicate '+id);
 }
 assert.match(start,/<form id="sf" class="home-actions">/);
 assert.match(start,/id="sb" hidden/);
 assert.match(start,/id="home-retry"[^>]*hidden/);
 assert.match(start,/id="home-sync" role="status" aria-live="polite"/);
 assert.match(start,/id="sm" role="status" aria-live="polite"/);
 assert.match(game,/\$\('sb'\)\.textContent=!ok\?'SIGN IN TO CLOUD'/);
 assert.match(game,/if\(!CLOUD\.canPlay\(\)\)/);
});
test('Premium landing uses original illustrated lightweight city asset and semantic data display',()=>{
 assert.match(start,/assets\/premium-home-skyline\.svg/);
 assert.match(start,/GLOBAL BUSINESS SIMULATOR/);
 assert.match(start,/EMPIRE <em>TYCOON<\/em>/);
 assert.match(start,/CONTINUE EMPIRE|Continue Empire/);
 assert.match(start,/Cloud company overview/);
 assert.match(start,/SUPABASE CLOUD SAVE · MOBILE OPTIMIZED/);
 assert.match(sky,/<svg[^>]*viewBox="0 0 1080 680"/);
 assert.match(sky,/<linearGradient/);
 assert.ok(sky.length<20000,'avoid heavyweight home asset');
});
test('Cloud verification remains conditional; the frontend must not claim verified when signed out',()=>{
 assert.match(game,/sync\.textContent=ok\?'CLOUD VERIFIED':CLOUD\.userId\(\)\?'CLOUD UNAVAILABLE':'SIGN IN REQUIRED'/);
 assert.match(game,/sync\.dataset\.state=ok\?'synced':'error'/);
 assert.match(game,/if\(freshCompany\)\{const ok=await CLOUD\.saveNow\(\);if\(!ok\)\{showStart\(\);return\}\}/);
 assert.match(start,/CONNECTING/);
 assert.doesNotMatch(start,/id="home-sync"[^>]*>CLOUD VERIFIED/);
});
test('Mobile styling includes compact viewport, safe areas and reduced motion',()=>{
 assert.match(page,/#start\{[^}]*env\(safe-area-inset-top\)/);
 assert.match(page,/#start \.home-actions \.b\{[^}]*min-height:clamp\(55px,8vh,72px\)/);
 assert.match(page,/@media\(max-height:650px\)/);
 assert.match(page,/@media\(prefers-reduced-motion:reduce\)\{#start \*/);
 assert.match(start,/decoding="async"/);
});
test('Site generator publishes skyline next to index.html',()=>{
 assert.match(build,/mkdir -p gen docs\/assets/);
 assert.match(build,/cp assets\/premium-home-skyline\.svg docs\/assets\/premium-home-skyline\.svg/);
 assert.match(build,/docs\/index\.html/);
});


test('Full-bleed HQ showcase preserves Cloud login and responsive fallback',()=>{
 const page=fs.readFileSync('src/page.html','utf8');
 const start=page.slice(page.indexOf('<div id="start"'));
 assert.match(page,/assets\\/empire-hq-showcase\\.webp/);
 assert.match(page,/assets\\/premium-home-skyline\\.svg/);
 assert.match(page,/@media\\(min-width:850px\\)/);
 assert.match(page,/@media\\(max-width:849px\\)/);
 assert.match(start,/id="sf"/);
 assert.match(start,/id="sm"/);
 assert.match(start,/id="sb"/);
 assert.match(start,/id="home-sync"/);
 const build=fs.readFileSync('build.sh','utf8');
 assert.match(build,/cp assets\\/empire-hq-showcase\\.webp docs\\/assets\\/empire-hq-showcase\\.webp/);
});
