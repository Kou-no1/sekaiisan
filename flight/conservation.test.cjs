"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),c=require("./conservation.js");
test("three real heritage keys and bounded hypothetical action catalogs cite official UNESCO sources",()=>{
 const h=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8"),w=JSON.parse(h.match(/<script id="world" type="application\/json">([\s\S]*?)<\/script>/)[1]),ids=new Set(w.s.map(x=>"w-"+x[0]));
 assert.equal(c.BUDGET,10);assert.equal(c.MISSIONS.length,3);
 for(const m of c.MISSIONS){assert(ids.has(m.key));assert.equal(m.actions.length,5);assert.equal(m.goals.length,3);assert.equal(new Set(m.actions.map(a=>a[0])).size,5);assert(m.sources.every(s=>s[1].startsWith("https://whc.unesco.org/")));assert(m.event.text.includes("架空"));assert(m.goals.some(g=>g[0]===m.event.goal));
  for(const a of m.actions){assert(Number.isInteger(a[2])&&a[2]>0&&a[2]<=c.BUDGET);assert(a[3].every(id=>m.goals.some(g=>g[0]===id)));}
 }assert.equal(c.missionFor("unknown"),null);
});
test("all 32 action subsets per mission have exact budget arithmetic and explicit goal mappings",()=>{
 for(const m of c.MISSIONS){for(let mask=0;mask<32;mask++){const ids=m.actions.filter((a,i)=>mask&(1<<i)).map(a=>a[0]),v=c.evaluate(m,ids);
  assert.equal(v.cost,m.actions.filter(a=>ids.includes(a[0])).reduce((n,a)=>n+a[2],0));assert.equal(v.remaining,10-v.cost);assert.equal(v.valid,v.cost<=10);
  assert.equal(v.goals.length,3);for(const g of v.goals)assert.deepEqual(g.actions,m.actions.filter(a=>ids.includes(a[0])&&a[3].includes(g.id)).map(a=>a[1]));
 }}const m=c.MISSIONS[0];assert.equal(c.evaluate(m,["route","route"]),null);assert.equal(c.evaluate(m,["unknown"]),null);
});
test("toggle rejects over-budget changes, permits removal, and keeps original plan immutable",()=>{
 const m=c.missionFor("machu"),ids=["route","survey","dialogue"];assert.equal(c.evaluate(m,ids).cost,9);assert.equal(c.toggle(m,ids,"guide"),null);assert.deepEqual(ids,["route","survey","dialogue"]);assert.deepEqual(c.toggle(m,ids,"survey"),["route","dialogue"]);assert.deepEqual(c.toggle(m,["route","dialogue"],"guide"),["route","dialogue","guide"]);
});
test("report separates fictional event, plan coverage, original notes and official evidence",()=>{
 const m=c.missionFor("reef"),notes={reason:"<script>text</script>",tradeoff:"調査",review:"見直す"},r=c.report(m,["monitor"],notes,true);
 for(const part of ["グレート・バリア・リーフ","架空","予算 3 / 10","まだ対策を選んでいない","<script>text</script>","見直す","https://whc.unesco.org/"])assert(r.includes(part));
 assert(!c.report(m,["monitor"],notes,false).includes("追加の知らせ"));assert.equal(c.report(m,["monitor","catchment","climate"],notes,true),"");
});
test("conservation is linked and independently packaged",()=>{
 const e=fs.readFileSync(path.join(__dirname,"entrance.js"),"utf8"),g=fs.readFileSync(path.join(__dirname,"guide.html"),"utf8");assert(e.includes('href="flight/conservation.html"'));assert(g.includes('href="conservation.html"'));const {FILES}=require("./package-release-preview.cjs");for(const p of ["conservation.html","conservation.js","conservation.css"])assert(FILES.includes("flight/"+p));
});
