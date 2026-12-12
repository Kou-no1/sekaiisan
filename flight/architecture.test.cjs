"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),a=require("./architecture.js");
test("three source-based sites expose three distinct observation parts each",()=>{
 assert.equal(a.SITES.length,3);assert.equal(new Set(a.SITES.map(s=>s.key)).size,3);
 const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
 const world=JSON.parse(html.match(/<script id="world" type="application\/json">([\s\S]*?)<\/script>/)[1]);
 const ids=new Set(world.s.map(x=>"w-"+x[0]));ids.add("himeji");
 for(const s of a.SITES){assert(ids.has(s.key));assert.equal(new Set(s.parts.map(p=>p[0])).size,3);assert(s.source.startsWith("https://whc.unesco.org/en/list/"));assert(s.choices[s.correct]);assert(Object.isFrozen(s.parts));}
 assert.equal(a.siteFor("unknown"),null);
});
test("stack model changes widths but never claims actual load or construction process",()=>{
 assert.deepEqual(a.stackModel(5,"taper").map(x=>x.width),[100,82,64,46,28]);assert.deepEqual(a.stackModel(5,"straight").map(x=>x.width),[100,100,100,100,100]);assert.equal(a.stackModel(-1,"taper").length,1);assert.equal(a.stackModel(99,"taper").length,5);assert.equal(a.stackModel(2.5,"taper").length,1);
});
test("rain model preserves input = output + remaining for every bounded setting",()=>{
 for(let i=0;i<=3;i++)for(const outlet of [true,false]){const r=a.waterModel(i,outlet);assert.equal(r.input,r.output+r.remaining);assert.equal(r.input,i*3);assert.equal(r.output,outlet?i*2:0);}
 assert.deepEqual(a.waterModel(3,true),{steps:3,input:9,output:6,remaining:3});assert.deepEqual(a.waterModel(3,false),{steps:3,input:9,output:0,remaining:9});assert.equal(a.waterModel(999,false).steps,3);
});
test("observation counts distinct known points only",()=>{
 const states=new Map([["giza",{found:new Set(["shape","shape","unknown"])}],["himeji",{found:new Set(["wood","roof"])}]]);
 assert.equal(a.discoveryCount(states),3);assert.equal(a.discoveryCount(new Map()),0);
});
test("architecture is reachable from the entrance and is packaged for local review",()=>{
 const entry=fs.readFileSync(path.join(__dirname,"entrance.js"),"utf8"),guide=fs.readFileSync(path.join(__dirname,"guide.html"),"utf8");
 assert(entry.includes('href="flight/architecture.html"'));assert(guide.includes('href="architecture.html"'));const {FILES}=require("./package-release-preview.cjs");for(const name of ["architecture.html","architecture.js","architecture.css"])assert(FILES.includes("flight/"+name));
});
