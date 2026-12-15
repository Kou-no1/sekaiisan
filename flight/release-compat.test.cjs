"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const f=require("./flight.js"),m=require("./museum.js"),s=require("./scale.js"),e=require("./entrance.js");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const world=JSON.parse(html.match(/<script id="world" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const sites=[...html.matchAll(/^\{id:'([^']+)'[^\n]*?lat:([-\d.]+),lng:([-\d.]+)/gm)].map(a=>({key:a[1],name:a[1],lat:+a[2],lng:+a[3]})).concat(world.s.map(a=>({key:"w-"+a[0],name:a[1],lat:a[3],lng:a[4]})));
const date="2026-12-07T09:00:00.000Z";
// Shapes and keys from the current public-base source (9e48c0b); synthetic values only.
const values={
 "sekaiisan-jp-v1":JSON.stringify({base:"東京都",ruby:false,mode:"w"}),
 "sekaiisan-earth-flight-v1":JSON.stringify({visits:{fuji:{date},"w-303":{date}},completed:{world:2,japan:1}}),
 "sekaiisan-pilot-stamps-v1":JSON.stringify({fuji:date}),
 "sekaiisan-time-stamps-v1":JSON.stringify({"w-86":date}),
 "sekaiisan-my-tour-v1":JSON.stringify({version:1,keys:["himeji","fuji","w-75"]}),
 "sekaiisan-museum-v1":JSON.stringify({fuji:{favorite:true,note:"TEST_ONLY",observed:date},himeji:{favorite:false,note:"",observed:date}}),
 "sekaiisan-scale-v1":JSON.stringify({h1:date,e2:date}),
 "sekaiisan-entrance-pref-v1":"entrance"
};
const storage={getItem:key=>values[key]??null,setItem:()=>{throw Error("Unexpected write");},removeItem:()=>{throw Error("Unexpected removal");}};
test("public-base preference fixture uses a supported non-default prefecture and real field types",()=>{
 const section=html.match(/const PREFS = \[[\s\S]*?\];/);
 assert(section,"PREFS declaration missing");
 const names=[...section[0].matchAll(/\['([^']+)',/g)].map(m=>m[1]);
 const fixture=JSON.parse(values["sekaiisan-jp-v1"]);
 assert.equal(new Set(names).size,47);
 assert(names.includes(fixture.base),"Fixture must use a stored prefecture name");
 assert.notEqual(fixture.base,"埼玉県");
 assert.equal(fixture.ruby,false);
 assert.equal(fixture.mode,"w");
});
test("public-base flight, museum and quiz records remain readable without migration or writes",()=>{
 const before=JSON.stringify(values);
 assert.equal(sites.length,1300);assert.equal(world.s.length,1273);
 assert.deepEqual(f.readPassport(storage,sites),JSON.parse(values["sekaiisan-earth-flight-v1"]));
 assert.deepEqual(f.readPilotStamps(storage,sites),{fuji:date});
 assert.deepEqual(f.readTimeStamps(storage),{"w-86":date});
 assert.deepEqual(f.readTour(storage,sites),["himeji","fuji","w-75"]);
 assert.deepEqual(m.readRecords(storage,sites),JSON.parse(values["sekaiisan-museum-v1"]));
 assert.deepEqual(s.readProgress(storage),{h1:date,e2:date});
 assert.deepEqual(e.readStudy(storage),{version:1,grade:null,last:null});
 assert.equal(JSON.stringify(values),before);
});
test("new study selection is independent of public-base storage; an older reader can still see the records",()=>{
 const extended={...values,[e.STUDY_KEY]:JSON.stringify({version:1,grade:"g5",last:null})};
 const read={getItem:k=>extended[k]??null,setItem:()=>{throw Error("Unexpected write");}};
 assert.deepEqual(e.readStudy(read),{version:1,grade:"g5",last:null});
 assert.deepEqual(f.readPassport(read,sites),f.readPassport(storage,sites));
 assert.deepEqual(f.readTour(read,sites),f.readTour(storage,sites));
 assert.deepEqual(m.readRecords(read,sites),m.readRecords(storage,sites));
 assert.deepEqual(s.readProgress(read),s.readProgress(storage));
 assert.deepEqual(Object.fromEntries(Object.keys(values).map(k=>[k,extended[k]])),values);
});
