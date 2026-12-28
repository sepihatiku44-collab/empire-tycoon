const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const game=fs.readFileSync('src/game.ts','utf8');
const html=fs.readFileSync('src/page.html','utf8');
const economy=fs.readFileSync('src/economy.ts','utf8');
const start=game.indexOf('function marketSignals(p:Plot){');
const end=game.indexOf('\nfunction districtAudience(',start);
assert.ok(start>=0&&end>start,'market signals helper exists');
const body=game.slice(start,end).replace('p:Plot','p');
function forecast({now=1000,campaigns=1,promos=0,rivals=1,differentBlock=false}={}){
 const rv={},b={},PLOT={shop:{id:'shop',map:1,r:1,c:1}};
 for(let i=0;i<rivals;i++){let id='r'+i;PLOT[id]={map:1,r:differentBlock?2:1,c:1};rv[id]={reactType:'discount',reactUntil:campaigns>i?now+45:now-1}}
 for(let i=0;i<promos;i++){let id='p'+i;PLOT[id]={map:1,r:1,c:1};b[id]={k:'shop1',promo:now+20}}
 const ctx={S:{rv,b,t:now},PLOT,KINDS:{shop1:{cat:'Commercial'}},blockOf:p=>p.map+':'+p.r+':'+p.c,Math};
 vm.createContext(ctx);vm.runInContext(body+'\nthis.result=marketSignals(PLOT.shop)',ctx);return ctx.result;
}
test('live rival discounts depress forecast only within matching map block',()=>{
 const active=forecast(),far=forecast({differentBlock:true});
 assert.equal(active.campaignPenalty,4);
 assert.equal(active.rivalSites,1);
 assert.equal(far.campaignPenalty,0);
 assert.equal(far.rivalSites,0);
});
test('expired campaigns do not affect current market demand',()=>{
 assert.equal(forecast({campaigns:0,rivals:2}).campaignPenalty,0);
});
test('campaign penalty is capped at eight and site penalty at twelve',()=>{
 const d=forecast({rivals:15,campaigns:15});
 assert.equal(d.campaignPenalty,8);
 assert.equal(d.sitePenalty,12);
});
test('player promotions recover forecast by up to eight points',()=>{
 assert.equal(forecast({promos:1}).promotionBonus,4);
 assert.equal(forecast({promos:8}).promotionBonus,8);
});
test('economy calculation is unchanged until server guard is synchronized',()=>{
 assert.match(economy,/const incOf=id=>/);
 assert.doesNotMatch(economy,/marketSignals\(/);
 assert.doesNotMatch(economy,/campaignPenalty/);
 assert.match(game,/not a change to real earnings or market share/);
});
test('demand cards expose rivals and campaigns on narrow phones',()=>{
 assert.match(game,/Nearby rival branches/);
 assert.match(game,/Rival campaigns/);
 assert.match(game,/Your live promotions/);
 assert.match(html,/\.market-signals\{display:grid/);
 assert.match(html,/@media\(max-width:370px\)\{\.market-signals\{grid-template-columns:1fr\}\}/);
});
