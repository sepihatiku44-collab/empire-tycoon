const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/game.ts','utf8');
const page=fs.readFileSync('src/page.html','utf8');
const economy=fs.readFileSync('src/economy.ts','utf8');
const guard=fs.readFileSync('supabase/functions/save/index.ts','utf8');
const begin=source.indexOf('function pricingEstimate(id:string,mode:');
const end=source.indexOf('\nfunction pricingLabCard',begin);
assert.ok(begin>=0&&end>begin,'pricing estimate helper exists');
const fn=source.slice(begin,end).replace("id:string,mode:'value'|'standard'|'premium'","id,mode");
function simulate(mode,{income=100,demand=80,share=60}={}){
 const state={cash:20000,earned:4000,t:300,b:{lot:{k:'shop1',l:2,v:9000}},rv:{}};
 const ctx={S:state,PLOT:{lot:{id:'lot',map:1}},incOf:()=>income,districtAudience:()=>({count:demand}),marketShareEstimate:()=>({share}),Math};
 vm.createContext(ctx);
 vm.runInContext(fn+'\nthis.output=pricingEstimate("lot","'+mode+'")',ctx);
 return {output:ctx.output,state};
}
test('price-tier simulations have distinct price and demand effects',()=>{
 const a=simulate('value').output,b=simulate('standard').output,c=simulate('premium').output;
 assert.equal(a.price,.9);
 assert.equal(b.price,1);
 assert.equal(c.price,1.15);
 assert.ok(a.volume>b.volume);
 assert.ok(b.volume>c.volume);
 assert.ok(a.projected>0&&b.projected>0&&c.projected>0);
});
test('stress case never exceeds normal projection',()=>{
 for(const mode of ['value','standard','premium']){
  const x=simulate(mode).output;
  assert.ok(x.stress<=x.projected);
  assert.ok(Math.abs(x.stress-x.projected*.92)<1e-8);
 }
});
test('simulation does not mutate company money, buildings or rivals',()=>{
 const x=simulate('value');assert.equal(x.state.cash,20000);assert.equal(x.state.earned,4000);assert.deepEqual(Object.keys(x.state.rv),[]);
});
test('negative current real income is clamped to zero in simulation',()=>{
 const x=simulate('premium',{income:-15}).output;
 assert.equal(x.base,0);assert.equal(x.projected,0);
});
test('pricing lab applies only to Commercial manager panels',()=>{
 assert.match(source,/KINDS\[b\.k\]\?\.cat!=='Commercial'\)return ''/);
 assert.match(source,/\$\{pricingLabCard\(id\)\}/);
 assert.match(source,/pricelab:\(id,mode\)=>/);
 assert.match(source,/pricingLab\[id\]=mode;render\(\)/);
});
test('save and server-guarded income formulas remain untouched',()=>{
 assert.doesNotMatch(economy,/pricingLab|pricingEstimate\(/);
 assert.match(economy,/const incOf=id=>/);
 assert.match(guard,/supabase\/functions\/save\/rules\.js/);
 assert.match(source,/Cloud Save are unchanged until the Supabase economy validator/);
});
test('small mobile screens can read and select all pricing plans',()=>{
 assert.match(page,/\.pricing-options button\[aria-pressed=true\]/);
 assert.match(page,/@media\(max-width:370px\)\{\.pricing-options\{grid-template-columns:1fr\}/);
 assert.match(page,/\.pricing-stats\{display:grid/);
});
