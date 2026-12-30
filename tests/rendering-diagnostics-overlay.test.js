const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

function simulate(query){
 const compiled=fs.readFileSync(path.resolve(__dirname,'../build/game.js'),'utf8');
 const begin=compiled.search(/const renderStatsEnabled\s*=/),end=compiled.search(/let last\s*=/);
 assert.ok(begin>=0&&end>begin,'compiled diagnostics code must exist');
 const nodes=[];
 const document={body:{appendChild(n){nodes.push(n)}},createElement(name){
   return {tag:name,style:{},setAttribute(key,value){this[key]=value},textContent:''};
 }};
 const R={info:{render:{calls:34,triangles:12000},memory:{geometries:78,textures:13}},getPixelRatio:()=>1.25};
 const context=vm.createContext({location:{search:query},URLSearchParams,document,R,webglContextLost:false,Math});
 vm.runInContext(compiled.slice(begin,end)+'\n;for(let i=0;i<5;i++)renderStatsSample(.25)',context,{timeout:5000});
 return nodes;
}
test('R2 diagnostics stay disabled by default',()=>{
 assert.equal(simulate('').length,0);
});
test('R2 diagnostic mode publishes frame, draw, triangle and GPU resource statistics',()=>{
 const nodes=simulate('?renderStats=1');
 assert.equal(nodes.length,1);
 assert.equal(nodes[0].id,'render-stats');
 assert.match(nodes[0].textContent,/FPS/);
 assert.match(nodes[0].textContent,/DPR 1.25/);
 assert.match(nodes[0].textContent,/Draw 34/);
 assert.match(nodes[0].textContent,/Tri 12000/);
 assert.match(nodes[0].textContent,/Geo 78/);
 assert.match(nodes[0].textContent,/Tex 13/);
});
test('R2 diagnostics do not write to save or affect Cloud state',()=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../src/game.ts'),'utf8');
 const from=source.indexOf('const renderStatsEnabled=');
 const to=source.indexOf('let last=0',from);
 assert.ok(from>=0&&to>from);
 const segment=source.slice(from,to);
 assert.doesNotMatch(segment,/CLOUD\.|save\(|S\.cash|localStorage|fetch\(/);
 assert.match(source,/renderStatsSample\(real\)/);
});
