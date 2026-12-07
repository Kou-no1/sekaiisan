"use strict";
const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path");
const flight=require("./flight.js");
const source=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const w=JSON.parse(source.match(/<script id="world" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const jp=[...source.matchAll(/^\{id:'([^']+)'[^\n]*?lat:([-\d.]+),lng:([-\d.]+)/gm)].map(m=>({key:m[1],name:m[1],lat:+m[2],lng:+m[3]}));
const sites=jp.concat(w.s.map(a=>({key:"w-"+a[0],name:a[1],en:a[2],lat:a[3],lng:a[4],type:a[5],country:a[7].map(i=>w.c[i][1]).join("・")})));
test("all preset routes resolve against embedded data",()=>{assert.equal(w.s.length,1273);assert.equal(jp.length,27);for(const r of flight.ROUTES.filter(r=>r.id!=="free"))assert.equal(flight.routeSites(r,sites).length,r.keys.length,r.id);});
test("kana and English searches",()=>{assert(flight.searchSites(sites,"ぺるー").some(s=>s.key==="w-274"));assert(flight.searchSites(sites,"Machu Picchu").some(s=>s.key==="w-274"));});
test("camera plan stays within map limits",()=>{for(const photo of [true,false])for(const gentle of [true,false])for(const night of [true,false])for(const s of sites){const p=flight.cameraPlan(s,photo,night,gentle,1);assert.equal(p.length,3);assert(p.every(x=>x.ms>0&&x.camera.zoom<=15&&Math.abs(x.camera.center[1])<=85&&x.camera.pitch<=48));if(gentle||night)assert(p.every(x=>x.camera.pitch===0));}});
test("broken storage and retired IDs are safe",()=>{assert.deepEqual(flight.readPassport({getItem:()=>"{bad"},sites),{visits:{},completed:{}});assert.deepEqual(Object.keys(flight.readPassport({getItem:()=>JSON.stringify({visits:{"w-274":{date:"2026-12-07"},bad:{date:"x"}}})},sites).visits),["w-274"]);});
test("flight integration preserves non-flight data and loads assets",()=>{assert(source.includes('id="ef-entry"'));assert(source.includes('flight/flight.js?v=1.2.0'));assert(source.includes('flight/flight.css?v=1.2.0'));assert(source.includes('window.EarthFlight.mount'));});

test("camera sweeps without moving a reduced-motion or night view",()=>{const s={key:"edge",lat:30,lng:179.999,type:"n"};const regular=flight.cameraPlan(s,true,false,false,1);assert.notEqual(regular[2].camera.center[0],regular[1].camera.center[0]);assert(Math.abs(regular[2].camera.center[0])<=180);for(const [night,gentle] of [[true,false],[false,true]]){const p=flight.cameraPlan(s,true,night,gentle,1);assert.deepEqual(p[1].camera.center,p[2].camera.center);}});

test("world route has a credited photograph for every stop",()=>{const world=flight.ROUTES.find(r=>r.id==="world");for(const key of world.keys){const s=flight.SCENES[key];assert(s&&s.author&&s.license&&s.licenseUrl&&s.source&&s.caption);assert(s.src.startsWith("https://thumb.wikimedia.org/"));assert(s.source.startsWith("https://commons.wikimedia.org/wiki/File:"));}});
test("night and opt-out never display a photograph",()=>{const s={key:"fuji"};assert(flight.sceneFor(s,false,true));assert.equal(flight.sceneFor(s,true,true),null);assert.equal(flight.sceneFor(s,false,false),null);assert.equal(flight.sceneFor({key:"unknown"},false,true),null);});
test("guidance is available even with missing photography",()=>{for(const s of sites){assert(flight.guideFor(s,false).caption);assert(flight.guideFor(s,true).caption.includes("昼"));}});
test("all cover photographs and image keys resolve",()=>{for(const k of Object.values(flight.COVERS))assert(flight.SCENES[k]);for(const k of Object.keys(flight.SCENES))assert(sites.some(s=>s.key===k));});
test("view duration gives time for observation",()=>{assert.equal(flight.cameraPlan({key:"fuji",lat:35.3,lng:138.7},true,false,false,1)[2].ms,14000);assert.equal(flight.cameraPlan({key:"fuji",lat:35.3,lng:138.7},true,false,true,1)[2].ms,14000);});
