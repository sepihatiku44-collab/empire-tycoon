const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const source=fs.readFileSync('src/globe.ts','utf8');
function helpers(){
 const compiled=fs.readFileSync('build/globe.js','utf8');
 const begin=compiled.indexOf('const regionPlotCounts');
 const end=compiled.indexOf('(V).map =',begin)>=0?compiled.indexOf('(V).map =',begin):compiled.indexOf('V.map =',begin);
 assert.ok(begin>=0&&end>begin,'compiled world region preview helpers must exist');
 const ctx=vm.createContext({MAPS:{
  1:{n:'Starter City',cost:0,hq:0,m:1},
  2:{n:'Industrial Island',cost:500000,hq:1,m:3},
  6:{n:'Timber Coast',cost:60000,hq:0,m:1,free:1}
 },HQS:[{n:'Small Office'},{n:'Large Office'}],PLOTS:{1:[]},S:{hq:0,maps:[1]},fmt:n=>String(n)});
 vm.runInContext(compiled.slice(begin,end)+';this.fns={lots:regionPlotCounts,access:regionRequirement};',ctx,{timeout:5000});
 return ctx.fns;
}
test('MAP-R5 previews count existing buildable lots without inventing maps',()=>{
 const {lots}=helpers();
 const p=[{zone:'H'},{zone:'C'},{zone:'C'},{zone:'I'},{zone:'F'},{zone:'P'},{zone:'O'},{zone:'W'}];
 const counts=lots(p);
 assert.equal(counts.total,6);
 assert.equal(counts.commercial,2);
 assert.equal(counts.industrial,2);
 assert.equal(counts.port,1);
 assert.equal(counts.other,1);
});
test('MAP-R5 preview follows existing HQ and sequential-map unlock prerequisites',()=>{
 const {access}=helpers();
 assert.equal(access(2,0,[1]),'Requires Large Office');
 assert.equal(access(2,1,[]),'Unlock Starter City first');
 assert.match(access(2,1,[1]),/Eligible to unlock/);
 assert.equal(access(6,0,[1]),'Eligible to unlock when you can pay the cost');
 assert.equal(access(2,1,[1,2]),'Already unlocked');
 assert.equal(access(999,1,[1]),'Region unavailable');
});
test('MAP-R5 hides preview on undiscovered expeditions and leaves economy unchanged',()=>{
 const view=source.slice(source.indexOf('(V as any).map = () => {'),source.indexOf('const baseSail = ACT.sail'));
 assert.ok(view.indexOf('if (!known(m)) return unknownPage(m)')<view.indexOf('regionPreview(m)'));
 assert.match(view,/\$\{regionPreview\(m\)\}/);
 assert.match(source,/Existing region preview only\. Unlock rules and costs remain unchanged/);
 const part=source.slice(source.indexOf('/* MAP-R5a:'),source.indexOf('(V as any).map = () => {'));
 assert.doesNotMatch(part,/\bS\.maps\.push|\bS\.cash\s*=|\bA\.map\(|localStorage|\bsave\(/);
});
