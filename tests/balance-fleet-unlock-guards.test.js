const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const src=fs.readFileSync('src/economy.ts','utf8');
test('fleet cap remains 10 and legacy ships are not trimmed',()=>{
 assert.match(src,/const FLEET_MAX=10;/);
 assert.match(src,/const SHIP_MAX=FLEET_MAX;/);
 assert.match(src,/function trimShips\(_d:any\)\{return\{n:0,back:0\}\}/);
});
test('fleet capacity remains gated by logistics building levels',()=>{
 assert.match(src,/const slots=\{veh:\(\)=>lv\('garage'\)\*4,train:\(\)=>lv\('term'\),ship:\(\)=>lv\('port'\)\}/);
});
test('fleet income and assets remain separate from business income and values',()=>{
 assert.match(src,/function logiIncome\(\)\{/);
 assert.match(src,/const logiAssets=\(\)=>\{/);
 assert.match(src,/const netWorth=\(\)=>S\.cash\+bizValue\(\)\+logiAssets\(\)/);
});
test('building purchase requires legal plot, HQ, free builder and cash',()=>{
 assert.match(src,/buy\(id,k\)\{const p=PLOT\[id\],c=priceOf\(k,p\.map\);if\(!freeBuilders\(\)\|\|!vacant\(p\)\|\|!plotOpen\(p\)\|\|!fits\(k,p\)\|\|\(KINDS\[k\]\.hq\|\|0\)>S\.hq\|\|!pay\(c\)\)return false/);
});
test('starter, island, metro, port and global map unlock prices unchanged',()=>{
 for(const [id,cost,hq] of [[1,'0',0],[2,'5e5',1],[3,'5e7',2],[4,'5e8',3],[5,'3e9',3]]){
  assert.match(src,new RegExp('\\b'+id+':\\{n:[^\\n]*?cost:'+cost+',hq:'+hq+','));
 }
});
