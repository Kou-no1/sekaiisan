"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),c=require("./civilization.js");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8"),world=JSON.parse(html.match(/<script id="world" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const ids=new Set(world.s.map(v=>"w-"+v[0]));ids.add("himeji");
test("three curated centuries have six registered properties, bounded chronology and official source links",()=>{
 assert.deepEqual(c.ERAS.map(e=>e.century),[12,15,17]);assert.equal(new Set(c.ERAS.flatMap(e=>e.sites.map(s=>s.key))).size,6);
 for(const e of c.ERAS){assert.equal(e.start,(e.century-1)*100+1);assert.equal(e.end,e.century*100);assert.equal(e.sites.length,2);assert.equal(c.eraFor(e.id),e);
  for(const s of e.sites){assert(ids.has(s.key));assert(s.sources.some(x=>x[1].startsWith("https://whc.unesco.org/en/list/")));assert(c.segments(e,s).length===s.events.length);for(const x of c.segments(e,s)){assert(x.left>=0&&x.width>=0&&x.left+x.width<=100.000001);assert.equal(x.kind==="point",x.width===0);}}
  assert(e.quiz.choices[e.quiz.correct]);assert(Object.isFrozen(e.sites[0].events[0]));
 }
 assert.equal(c.eraFor("unknown"),null);
});
test("approximate centuries are not treated as exact construction periods; 17th-century ranges do not overlap",()=>{
 const [a,b]=c.eraFor("c15").sites;assert.equal(a.events[0].kind,"approx");assert.equal(b.events[0].kind,"range");assert(b.pinNote.includes("瀋陽"));const [h,t]=c.eraFor("c17").sites;assert(h.events[0].end<t.events[0].start);assert(t.pinNote.includes("1631"));
 assert.deepEqual(c.segments(c.ERAS[0],{events:[{start:1000,end:1100,kind:"range"}]}),[]);
});
test("report retains personal notes as plain text with source and scope",()=>{
 const e=c.eraFor("c12"),txt=c.report(e,{similar:"祈り",different:"<script>テキスト</script>",question:"次の問い"});
 for(const s of ["アンコール","シャルトル","https://whc.unesco.org/en/list/668","祈り","<script>テキスト</script>","次の問い","年代の幅"])assert(txt.includes(s));assert(!txt.includes("undefined"));assert.equal(c.report(null,{}),"");
});
test("the independent comparison page is linked from the entrance and guide and included in the local preview",()=>{
 const entry=fs.readFileSync(path.join(__dirname,"entrance.js"),"utf8"),guide=fs.readFileSync(path.join(__dirname,"guide.html"),"utf8");
 assert(entry.includes('href="flight/civilization.html"'));assert(guide.includes('href="civilization.html"'));
 const {FILES}=require("./package-release-preview.cjs");for(const f of ["flight/civilization.html","flight/civilization.js"])assert(FILES.includes(f));
});
