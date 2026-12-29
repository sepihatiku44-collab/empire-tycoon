const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const economy=fs.readFileSync('src/economy.ts','utf8');
const shop=fs.readFileSync('src/shop.ts','utf8');
const sql=fs.readFileSync('supabase/migrations/20261229_builder_slots.sql','utf8');
const cloud=fs.readFileSync('src/cloud.ts','utf8');
const guard=fs.readFileSync('supabase/functions/save/index.ts','utf8');
test('one builder is free, additional four are permanently unlocked',()=>{
 assert.match(economy,/const BUILDERS=1, MAX_BUILDERS=5/);
 assert.match(economy,/BUILDER_SLOT_COSTS=\[0,0,600,800,1000,1200\]/);
 assert.match(economy,/Math\.max\(BUILDERS,Math\.min\(MAX_BUILDERS,WALLET\.builderSlots\)\)/);
 assert.match(economy,/Math\.max\(0,builders\(\)-jobs\(\)\.length\)/);
});
test('legacy purchased builder is preserved as slot 2',()=>{
 assert.match(shop,/owned\.includes\('builder'\)\|\|has\(2\)\?2:1/);
 assert.match(sql,/reason in \('builder','builder:2'\)/);
 assert.match(sql,/where user_id=me and reason='builder:3'/);
});
test('shop purchases sequential slots, no client-defined price',()=>{
 assert.match(shop,/Array\.from\(\{length:5\}/);
 assert.match(shop,/slot===next&&WALLET\.builderSlotsReady/);
 assert.match(shop,/db\(\)\.rpc\('buy_builder_slot'\)/);
 assert.doesNotMatch(shop,/rpc\('buy_builder_slot',\s*\{/);
 assert.doesNotMatch(shop,/data-a="builder3"|spendOn\('builder'/);
 assert.match(shop,/await wallet\(\)/);
});
test('server guarantees one-account atomic purchases and hard maximum',()=>{
 assert.match(sql,/pg_advisory_xact_lock/);
 assert.match(sql,/Already have five builders/);
 assert.match(sql,/v_balance<v_price/);
 assert.match(sql,/values\(me,-v_price,'builder:'\|\|v_next\)/);
 assert.match(sql,/create unique index if not exists gem_builder_slots_once/);
 assert.match(sql,/grant execute on function public\.buy_builder_slot\(\) to authenticated/);
});
test('server wallet is source of truth and old direct purchase is retired',()=>{
 assert.match(sql,/builder_slots_ready', true/);
 assert.match(sql,/create or replace function public\.spend_gems/);
 assert.match(sql,/Unknown or retired item/);
 assert.match(shop,/WALLET\.builderSlotsReady=w\.builder_slots_ready===true/);
});
test('without DB migration purchase is disabled, no fake unlock or gem subtraction',()=>{
 assert.match(shop,/if\(!db\(\)\|\|!WALLET\.builderSlotsReady\)/);
 assert.match(shop,/Unlock unavailable until the Supabase builder-slot migration is installed/);
 assert.doesNotMatch(shop,/WALLET\.builderSlots\+\+/);
 const purchase=shop.slice(shop.indexOf('buyslot: () =>'),shop.indexOf('gemstyle: () =>'));
 assert.doesNotMatch(purchase,/WALLET\.gems\s*-=/);
});
test('company Cloud-only save and pinned server guard remain unchanged',()=>{
 assert.doesNotMatch(cloud,/localStorage\.(setItem|removeItem|clear)\(/);
 assert.match(cloud,/functions\.invoke\('save'/);
 assert.match(guard,/@e2e7c29dd0da928ede0f5e68c2157c3a0aec2f58/);
 assert.doesNotMatch(economy,/S\.builderSlots|S\.builders\s*=/);
});
