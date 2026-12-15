"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),c=require("./culture.js");
test("three country entry points map to existing registered properties and six separate intangible examples",()=>{
 const h=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8"),w=JSON.parse(h.match(/<script id="world" type="application\/json">([\s\S]*?)<\/script>/)[1]),ids=new Set(w.s.map(x=>"w-"+x[0]));ids.add("himeji");
 assert.equal(c.COUNTRIES.length,3);assert.equal(c.PRACTICES.length,6);
 assert.equal(new Set(c.PRACTICES.map(p=>p.id)).size,6);
 for(const country of c.COUNTRIES){assert(ids.has(country.key));assert(country.url.startsWith("https://whc.unesco.org/en/list/"));assert.equal(c.filterPractices(country.id).length,2);}
 for(const p of c.PRACTICES){assert(p.source.startsWith("https://ich.unesco.org/en/RL/"));assert(c.COUNTRIES.some(x=>x.id===p.country));assert(p.scope&&p.materials&&p.people);}
 assert(c.PRACTICES.find(p=>p.id==="taquile").scope.includes("別の場所"));assert(Object.isFrozen(c.PRACTICES[0]));
});
test("filtering and selection do not mutate presets; every distinct pairing is valid",()=>{
 assert.equal(c.filterPractices("all","food").length,2);assert.equal(c.filterPractices("kh","food").length,0);assert.equal(c.filterPractices("kh","craft")[0].id,"krama");
 const pair=c.PRESETS[0].keys;assert.deepEqual(c.selectPair(pair,0,"ceviche"),["ceviche","washoku"]);assert.deepEqual(pair,["washoku","ceviche"]);
 assert.deepEqual(c.selectPair(pair,1,"taquile"),["washoku","taquile"]);assert.equal(c.selectPair(pair,1,"bad"),null);assert.equal(c.selectPair(pair,2,"krama"),null);
 for(const a of c.PRACTICES)for(const b of c.PRACTICES)assert.equal(c.validPair([a.id,b.id]),a.id!==b.id);
 for(const p of c.PRESETS)assert(c.validPair(p.keys));for(const q of c.QUESTIONS)assert(q.choices[q.correct]);
});
test("text report includes selected sources and scoped examples without interpreting learner text as HTML",()=>{
 const result=c.makeReport(["krama","taquile"],{similar:"布",different:"<script>text</script>",question:"次"});
 for(const s of ["クロマー","タキーレ","別の場所","別の登録制度","https://ich.unesco.org/","<script>text</script>","次"])assert(result.includes(s));
 assert(!result.includes("セビーチェ"));assert.equal(c.makeReport(["krama","krama"],{}),"");assert(!c.makeReport(["krama","taquile"],{similar:"あ".repeat(301)}).includes("あ".repeat(301)));
});
test("culture entry and guide link to an independently packaged local page",()=>{
 const e=fs.readFileSync(path.join(__dirname,"entrance.js"),"utf8"),g=fs.readFileSync(path.join(__dirname,"guide.html"),"utf8");
 assert(e.includes('href="flight/culture.html"'));assert(g.includes('href="culture.html"'));const {FILES}=require("./package-release-preview.cjs");for(const p of ["culture.html","culture.css","culture.js"])assert(FILES.includes("flight/"+p));
});
