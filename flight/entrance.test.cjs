"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),e=require("./entrance.js"),f=require("./flight.js");
const page=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
test("entrance has eight unique destinations and a globe escape path",()=>{assert.equal(e.ATTRACTIONS.length,8);assert.equal(new Set(e.ATTRACTIONS.map(a=>a.id)).size,8);assert(e.ATTRACTIONS.some(a=>a.id==="globe"&&!a.needsMap));assert(e.ATTRACTIONS.some(a=>a.id==="pilot"));});
test("auto entrance respects direct links, session, user preference and support",()=>{assert(e.shouldOpen({}));assert(!e.shouldOpen({hash:"#himeji"}));assert(!e.shouldOpen({hash:"#w-86"}));assert(!e.shouldOpen({seen:"1"}));assert(!e.shouldOpen({preference:"globe"}));assert(!e.shouldOpen({modalSupported:false}));assert(e.shouldOpen({preference:"entrance",seen:null}));});
test("museum, scale, missions and globe do not require WebGL",()=>{const s={ready:false,museum:true,scale:true,expedition:true};for(const k of ["globe","museum","scale","expedition"])assert(e.availability(k,s),k);for(const k of ["flight","pilot","time","passport"])assert(!e.availability(k,s),k);for(const a of e.ATTRACTIONS)assert(e.availability(a.id,{...s,ready:true}));assert(!e.availability("unknown",s));assert(!e.availability("museum",{...s,museum:false}));assert(!e.availability("scale",{...s,scale:false}));});
test("all configured hero and attraction photos use existing credited scenes",()=>{for(const k of e.HERO_KEYS.concat(e.ATTRACTIONS.map(a=>a.photo).filter(Boolean)))assert(e.safeScene(f.SCENES[k]),k);assert(!e.safeScene({src:"https://example.com/x.jpg"}));assert(!e.safeScene({...f.SCENES.fuji,source:"https://example.com/"}));});
test("manual hero navigation wraps in both directions",()=>{assert.equal(e.nextHero(0,-1,4),3);assert.equal(e.nextHero(3,1,4),0);assert.equal(e.nextHero(2,1,4),3);assert.equal(e.nextHero(0,1,0),0);});
test("entrance preserves legacy direct entrances and is loaded before flight",()=>{for(const id of ["ef-entry","ef-museum-entry","ef-expedition-entry","ef-entrance-entry"])assert(page.includes('id="'+id+'"'));assert(page.indexOf("flight/entrance.js?v=1.26.0")<page.indexOf("flight/flight.js?v=1.26.0"));assert(page.includes("flight/entrance.css?v=1.22.0"));assert(page.includes("efController.mapActive()"));assert.equal(e.VERSION,"1.26.0");assert.equal(f.ROUTES.length,7);});

test("feature tour has its own availability and action-specific labels",()=>{assert(e.availability("cinema",{ready:true,cinema:true}));assert(!e.availability("cinema",{ready:false,cinema:true}));assert(!e.availability("cinema",{ready:true,cinema:false}));assert.equal(new Set(e.ATTRACTIONS.map(a=>a.cta)).size,8);assert(e.ATTRACTIONS.every(a=>a.cta&&a.cta!=="体験する"));});

test("custom tour entry follows map readiness",()=>{assert.equal(e.TOUR_ENTRY.id,"tour");assert(e.availability("tour",{ready:true}));assert(!e.availability("tour",{ready:false}));});

test("learning grades resolve to implemented recommended activities and credited scenes",()=>{assert.equal(e.GRADES.length,8);assert.equal(new Set(e.STUDY_UNITS.map(u=>u.id)).size,e.STUDY_UNITS.length);for(const g of e.GRADES){assert(e.studyUnits(g.id).length>=3);for(const u of e.studyUnits(g.id)){assert.equal(u.alignmentStatus,"recommended");assert(e.safeScene(f.SCENES[u.photo]));assert(e.studyAvailable(u.id,{ready:true,museum:true,scale:true,expedition:true,cinema:true}));if(u.target.startsWith("route-"))assert(f.ROUTES.some(r=>r.id===u.target.slice(6)));}}assert.deepEqual(e.studyUnits("unknown"),[]);});
test("study preferences validate grade and last activity",()=>{assert.deepEqual(e.normalizeStudy({grade:"g6",last:"history",name:"private"}),{version:1,grade:"g6",last:"history"});assert.deepEqual(e.normalizeStudy({grade:"g1",last:"history"}),{version:1,grade:"g1",last:null});assert.deepEqual(e.readStudy({getItem:()=>"{broken"}),{version:1,grade:null,last:null});assert.deepEqual(e.readStudy({getItem:()=>JSON.stringify({version:2,grade:"g6",last:"history"})}),{version:1,grade:null,last:null});assert(e.studyAvailable("wonder",{ready:false,museum:true}));assert(!e.studyAvailable("history",{ready:false,museum:true}));});

test("new grade recommendations lead directly to valid story routes while old preferences survive",()=>{for(const u of e.STUDY_UNITS.filter(u=>u.target.startsWith("story-"))){assert(f.storyFor(u.target.slice(6)));assert(e.studyAvailable(u.id,{ready:true}));assert(!e.studyAvailable(u.id,{ready:false}));}assert.equal(e.STUDY_UNITS.length,19);assert.equal(e.normalizeStudy({grade:"g6",last:"history"}).last,"history");assert.equal(e.normalizeStudy({grade:"g5",last:"story-water"}).last,"story-water");});

test("one grade recommendation is available, explained and leaves the existing choices intact",()=>{
 const ready=Object.freeze({ready:true,museum:true,scale:true,cinema:true}),before=JSON.stringify(e.GRADES);
 for(const grade of e.GRADES){
  const pick=e.recommendStudy(grade.id,ready);
  assert(pick);assert.equal(pick.unit.id,grade.units[0]);assert(e.studyAvailable(pick.unit.id,ready));
  assert(pick.reason.includes(grade.title));assert.equal(pick.unit.alignmentStatus,"recommended");
 }
 assert.equal(JSON.stringify(e.GRADES),before);assert.equal(e.recommendStudy("unknown",ready),null);
 assert.equal(e.recommendStudy("g1",{ready:false,museum:false}),null);
});
test("unavailable globe recommends a usable photograph or exhibit instead of a blocked flight",()=>{
 for(const mapStatus of ["loading","failed"]){
  const state=Object.freeze({ready:false,mapStatus,museum:true,scale:true,cinema:true});
  for(const grade of e.GRADES){
   const pick=e.recommendStudy(grade.id,state);
   assert(pick&&e.studyAvailable(pick.unit.id,state));
   assert(["museum","atlas","history-gallery","gallery","geology"].includes(pick.unit.target));
   assert(pick.reason.includes("地球儀を待たず"));assert(grade.units.includes(pick.unit.id));
  }
  assert.equal(e.recommendStudy("g3",state).unit.id,"wonder");
  assert.equal(e.recommendStudy("g5",state).unit.id,"atlas-observe");
  assert.equal(e.recommendStudy("g6",state).unit.id,"castle");
 }
 const availableMapOnly=e.recommendStudy("g3",{ready:false,museum:false});
 assert.equal(availableMapOnly.unit.id,"map");assert(e.studyAvailable(availableMapOnly.unit.id,{ready:false}));
});
test("study launches carry the selected exhibition and comparison without changing old activity ids",()=>{
 for(const [unit,siteKey] of [["wonder","fuji"],["shapes","himeji"],["castle","himeji"]]){
  assert.deepEqual(e.studyLaunch(unit),{id:"museum",options:{studyUnit:unit,siteKey}});assert(f.SCENES[siteKey]);
 }
 assert.deepEqual(e.studyLaunch("atlas-observe"),{id:"atlas",options:{studyUnit:"atlas-observe",keys:["fuji","w-303"]}});
 assert.deepEqual(e.studyLaunch("japan"),{id:"route-japan",options:{studyUnit:"japan"}});
 assert.deepEqual(e.studyLaunch("story-water"),{id:"story-nature-water",options:{studyUnit:"story-water"}});
 assert.equal(e.studyLaunch("unknown"),null);
 const first=e.studyLaunch("atlas-observe");first.options.keys.push("himeji");
 assert.deepEqual(e.studyLaunch("atlas-observe").options.keys,["fuji","w-303"]);
 assert.deepEqual(e.COMPARE_KEYS,["fuji","w-303"]);
});
test("expanded learning keeps all legacy version one choices and reads only its own preference key",()=>{
 const legacy={pre:["wonder","shapes","cinema"],g1:["wonder","shapes","cinema"],g2:["shapes","wonder","sizes","atlas-observe"],g3:["map","japan","wonder"],g4:["japan","map","castle","story-japan","history-compare"],g5:["land","japan","sizes","world","story-water","atlas-observe"],g6:["history","castle","world","time","story-civilization","history-compare","atlas-observe"],older:["history","land","tour","sizes","story-water","story-civilization","history-compare","atlas-observe"]};
 for(const [grade,units] of Object.entries(legacy))for(const last of units){
  const calls=[],saved={version:1,grade,last},storage={getItem:key=>{calls.push(key);return JSON.stringify(saved);}};
  assert.deepEqual(e.readStudy(storage),saved);assert.deepEqual(calls,["sekaiisan-study-nav-v1"]);
 }
 assert.deepEqual(e.normalizeStudy({grade:"g6",last:"history",purpose:"private",name:"private"}),{version:1,grade:"g6",last:"history"});
});
test("geology and multi-angle observation are optional recommended learning with existing launch targets",()=>{
 for(const [unit,target,grades] of [["gallery-observe","gallery",["g4","g6","older"]],["geology-observe","geology",["g5","g6","older"]]]){
  for(const grade of grades){const u=e.studyUnits(grade).find(u=>u.id===unit);assert(u);assert.equal(u.alignmentStatus,"recommended");}
  assert(e.studyAvailable(unit,{ready:false,museum:true}));assert(!e.studyAvailable(unit,{ready:true,museum:false}));
  assert.deepEqual(e.studyLaunch(unit),{id:target,options:{studyUnit:unit}});
 }
});
test("discovery sheet is a map-independent utility, including its empty state, outside fourteen park attractions",()=>{
 assert.equal(e.DISCOVERY_ENTRY.id,"discovery");
 assert(e.availability("discovery",{ready:false,museum:false,discovery:true,discoveryCount:0}));
 assert(e.availability("discovery",{ready:false,discovery:true,discoveryCount:4}));
 assert(!e.availability("discovery",{ready:true,museum:true}));assert(!e.availability("discovery",{discovery:false}));
 const attractions=e.PARK_ZONES.flatMap(z=>e.parkCards(z.id));assert.equal(attractions.length,14);assert(!attractions.some(a=>a.id==="discovery"));
});

test("film gallery is independent of WebGL but requires museum and film catalog",()=>{assert(e.availability("film-gallery",{ready:false,museum:true,cinema:true}));assert(!e.availability("film-gallery",{ready:true,museum:false,cinema:true}));assert(!e.availability("film-gallery",{ready:true,museum:true,cinema:false}));});

test("historical comparison gallery is available without WebGL and preserves grade preferences",()=>{assert(e.availability("history-gallery",{ready:false,museum:true}));assert(!e.availability("history-gallery",{ready:true,museum:false}));assert(e.studyAvailable("history-compare",{ready:false,museum:true}));for(const g of ["g4","g6","older"])assert(e.studyUnits(g).some(u=>u.id==="history-compare"));assert.equal(e.normalizeStudy({grade:"g6",last:"history-compare"}).last,"history-compare");});

test("atlas is map-independent and offered in recommended learning without modifying older preferences",()=>{assert(e.availability("atlas",{ready:false,museum:true}));assert(!e.availability("atlas",{ready:true,museum:false}));assert(e.studyAvailable("atlas-observe",{ready:false,museum:true}));for(const g of ["g2","g5","g6","older"])assert(e.studyUnits(g).some(u=>u.id==="atlas-observe"));assert.equal(e.normalizeStudy({grade:"g6",last:"history-compare"}).last,"history-compare");});

test("park zones preserve fourteen direct destinations plus the separate feature cinema",()=>{assert.deepEqual(e.PARK_ZONES.map(z=>z.id),["fly","observe","explore"]);const all=e.PARK_ZONES.flatMap(z=>e.parkCards(z.id));assert.equal(all.length,14);assert.equal(new Set(all.map(a=>a.id)).size,14);for(const a of e.ATTRACTIONS)assert(all.some(x=>x.id===a.id));for(const a of all){assert(a.cta);assert(e.availability(a.id,{ready:true,museum:true,cinema:true,expedition:true,scale:true}));if(a.photo)assert(e.safeScene(f.SCENES[a.photo]));}assert.deepEqual(e.parkCards("unknown"),[]);assert(e.parkCards("observe").every(a=>e.availability(a.id,{ready:false,museum:true,cinema:true,scale:true})));});

test("multi-angle gallery is available without WebGL",()=>{assert(e.availability("gallery",{ready:false,museum:true}));assert(!e.availability("gallery",{ready:true,museum:false}));assert(e.parkCards("observe").some(a=>a.id==="gallery"));});

test("scenic directory covers all twelve credited sites and supports map-free exhibits",()=>{
 const films=require("./cinema.js").FILMS;
 const sites=Object.keys(f.ATTRACTIONS).map(key=>({key,name:key,country:"国"}));
 const rows=e.attractionCatalog(sites,f.ATTRACTIONS,f.SCENES,films);
 assert.equal(rows.length,12);assert.equal(new Set(rows.map(a=>a.key)).size,12);assert.equal(rows.filter(a=>a.hasFilm).length,4);
 assert.deepEqual(e.ATTRACTION_FILTERS.slice(1).map(([id])=>rows.filter(a=>a.theme===id).length),[3,2,1,6]);
 for(const row of rows){assert.equal(row.title,f.ATTRACTIONS[row.key].title);assert(e.safeScene(row.scene));assert(e.attractionAvailable(rows,row.key,"ride",{ready:true}));assert(!e.attractionAvailable(rows,row.key,"ride",{ready:false,museum:true}));assert(e.attractionAvailable(rows,row.key,"exhibit",{ready:false,museum:true}));assert(!e.attractionAvailable(rows,row.key,"exhibit",{ready:true,museum:false}));}
 assert(!e.attractionAvailable(rows,"unknown","ride",{ready:true}));
 assert.equal(e.attractionCatalog([],f.ATTRACTIONS,f.SCENES,films).length,0);
 assert.equal(e.attractionCatalog(sites,f.ATTRACTIONS,{},films).length,0);
});

test("park scenic progress counts each discovered site once and offers available unfinished activities",()=>{
 const rows=Object.values(f.ATTRACTIONS);
 const progress={visitKeys:["fuji","fuji","w-303","other"],observedKeys:["fuji","himeji","unknown"]};
 const snapshot=JSON.stringify(progress),p=e.scenicProgress(rows,progress);
 assert.equal(p.total,12);assert.equal(p.visited,2);assert.equal(p.observed,2);assert.equal(p.discovered,3);
 assert.equal(p.areas.reduce((sum,a)=>sum+a.discovered,0),3);assert.equal(p.areas.reduce((sum,a)=>sum+a.total,0),12);
 assert.deepEqual(e.nextScenic(rows,{ready:true,museum:true,progress}),{key:"w-308",action:"ride"});
 assert.deepEqual(e.nextScenic(rows,{ready:false,museum:true,progress}),{key:"w-308",action:"exhibit"});
 assert.equal(e.nextScenic(rows,{ready:false,museum:false,progress}),null);
 const keys=rows.map(a=>a.key);
 assert.deepEqual(e.nextScenic(rows,{ready:true,museum:true,progress:{visitKeys:keys,observedKeys:[]}}),{key:"fuji",action:"exhibit"});
 assert.equal(e.nextScenic(rows,{ready:true,museum:true,progress:{visitKeys:keys,observedKeys:keys}}),null);
 assert.equal(e.scenicProgress(rows,{visitKeys:"fuji",observedKeys:null}).discovered,0);
 assert.equal(JSON.stringify(progress),snapshot);
});
test("entrance readiness iterates an actual collection of scenic buttons",()=>{
 const source=fs.readFileSync(path.join(__dirname,"entrance.js"),"utf8");
 assert(source.includes('for(const b of dlg.querySelectorAll(\'[data-ee="attractions-ride"],[data-ee="attractions-exhibit"]\'))'));
});

test("park artwork preview is loopback only and rejects changed or unrelated files",async()=>{
 const subtle=require("node:crypto").webcrypto.subtle,bytes=Buffer.from("test-only artwork fixture"),manifest={...e.PARK_ART_DRAFT,bytes:bytes.length,sha256:require("node:crypto").createHash("sha256").update(bytes).digest("hex")};
 const file={name:manifest.name,type:"image/webp",size:bytes.length,arrayBuffer:async()=>Uint8Array.from(bytes).buffer};
 assert.equal(e.PARK_ART_DRAFT.status,"draft");assert.equal(e.PARK_ART_DRAFT.width,1536);assert.equal(e.PARK_ART_DRAFT.height,1024);
 for(const hostname of ["localhost","127.0.0.1","[::1]"])assert(e.parkPreviewAllowed({protocol:"http:",hostname}));
 for(const hostname of ["manabitane.jp","localhost.example.com","192.168.0.2"])assert(!e.parkPreviewAllowed({protocol:"https:",hostname}));
 assert(!e.parkPreviewAllowed({protocol:"file:",hostname:"localhost"}));
 assert(await e.parkArtMatches(file,manifest,subtle));
 assert(!await e.parkArtMatches({...file,name:"wrong.webp"},manifest,subtle));
 assert(!await e.parkArtMatches({...file,size:1},manifest,subtle));
 assert(!await e.parkArtMatches({...file,arrayBuffer:async()=>new Uint8Array(bytes.length).buffer},manifest,subtle));
 assert(!await e.parkArtMatches({...file,type:"image/png"},manifest,subtle));
 assert(!await e.parkArtMatches(file,manifest,null));
});

test("district artwork registry uses distinct filenames and valid draft manifests",()=>{
 assert.deepEqual(Object.keys(e.PARK_DISTRICT_DRAFTS),["mountain","water","canyon","stone"]);
 assert.equal(e.PARK_DISTRICT_DRAFTS.mountain,e.PARK_MOUNTAIN_DRAFT);
 assert.equal(e.PARK_DISTRICT_DRAFTS.water,e.PARK_WATER_DRAFT);
 assert.equal(e.PARK_DISTRICT_DRAFTS.canyon,e.PARK_CANYON_DRAFT);
 assert.equal(e.PARK_DISTRICT_DRAFTS.stone,e.PARK_STONE_DRAFT);
 const drafts=[e.PARK_ART_DRAFT,...Object.values(e.PARK_DISTRICT_DRAFTS)];
 assert.equal(new Set(drafts.map(d=>d.name)).size,5);
 assert.equal(new Set(drafts.map(d=>d.sha256)).size,5);
 for(const d of drafts){assert.equal(d.width,1536);assert.equal(d.height,1024);assert.equal(d.status,"draft");assert(d.bytes>0&&d.bytes<=2*1024*1024);assert(/^[a-f0-9]{64}$/.test(d.sha256));}
});

test("park art batch routes only known unique filenames to five independent slots",()=>{
 const slots=e.PARK_ART_SLOTS,keys=Object.keys(slots);
 assert.deepEqual(keys,["park","mountain","water","canyon","stone"]);
 const files=keys.map(k=>({name:slots[k].name}));
 const plan=e.planParkArtBatch([...files].reverse().concat(files[0],{name:"unrelated.webp"}));
 assert.deepEqual(plan.entries.map(x=>x.key),keys.slice().reverse());assert.equal(plan.rejected,2);
 assert.equal(plan.entries[4].file,files[0]);
 assert.deepEqual(e.planParkArtBatch([]),{entries:[],rejected:0});
 assert.deepEqual(e.planParkArtBatch(Array(11).fill(files[0])),{entries:[],rejected:11});
 assert.deepEqual(e.planParkArtBatch([{name:"../"+slots.park.name}]),{entries:[],rejected:1});
});

test("district soundscapes are original bounded deterministic eight-second samples",()=>{
 const keys=Object.keys(e.DISTRICT_ATMOSPHERES),hashes=new Set();
 assert.deepEqual(keys,["mountain","water","canyon","stone"]);
 for(const key of keys){
  const data=e.districtSoundSamples(key,8000);
  assert(data instanceof Float32Array);assert.equal(data.length,64000);assert.equal(data[0],0);assert.equal(data[data.length-1],0);
  let peak=0;for(const n of data){assert(Number.isFinite(n));peak=Math.max(peak,Math.abs(n));}
  assert(peak>.01&&peak<=.221);assert(Math.abs(data[data.length-1])<.001);
  hashes.add(require("node:crypto").createHash("sha256").update(Buffer.from(data.buffer)).digest("hex"));
 }
 assert.equal(hashes.size,4);assert.deepEqual(e.districtSoundSamples("water",8000),e.districtSoundSamples("water",8000));
 assert.equal(e.districtSoundSamples("unknown",8000),null);assert.equal(e.districtSoundSamples("stone",96000),null);
});
test("district sound context starts only on explicit play, ends and closes, and cancels pending resume",async()=>{
 const contexts=[];let finishResume;
 class Audio{
  constructor(){this.state="suspended";this.closed=0;this.started=0;this.stopped=0;this.destination={};contexts.push(this);}
  resume(){return new Promise(resolve=>{finishResume=()=>{this.state="running";resolve();};});}
  createBuffer(ch,len,rate){assert.equal(ch,1);assert.equal(rate,22050);assert.equal(len,176400);const a=new Float32Array(len);return {getChannelData:()=>a};}
  createBufferSource(){const ctx=this;return this.source={connect(){},disconnect(){},start(){ctx.started++;},stop(){ctx.stopped++;},onended:null};}
  close(){this.closed++;this.state="closed";return Promise.resolve();}
 }
 const engine=e.makeDistrictSound({AudioContext:Audio});assert.equal(contexts.length,0);
 let ended=0;const first=engine.play("mountain",()=>ended++);assert.equal(contexts.length,1);finishResume();assert(await first);
 assert.equal(contexts[0].started,1);contexts[0].source.onended();assert.equal(ended,1);assert.equal(contexts[0].closed,1);
 const second=engine.play("water",()=>ended++);const finish=finishResume;engine.stop();finish();assert.equal(await second,false);assert.equal(contexts[1].started,0);assert.equal(contexts[1].closed,1);assert.equal(ended,1);
 assert.equal(await engine.play("unknown"),false);assert.equal(await e.makeDistrictSound({}).play("stone"),false);
});

test("four chapter discovery story reads existing records and never double-counts or locks chapters",()=>{
 const rows=[{key:"fuji",theme:"mountain"},{key:"w-308",theme:"mountain"},{key:"w-303",theme:"water"},{key:"w-75",theme:"canyon"},{key:"himeji",theme:"stone"}];
 const empty=e.parkStoryProgress(rows);
 assert.equal(empty.completed,0);assert.equal(empty.total,4);assert.equal(empty.next,"mountain");assert(empty.chapters.every(c=>c.available&&!c.complete));
 assert.deepEqual(empty.chapters.map(c=>c.number),[1,2,3,4]);assert(empty.chapters.every(c=>c.question.length>0));
 const progress={visitKeys:["fuji","fuji","himeji","missing"],observedKeys:["fuji","w-308"]};
 const before=JSON.stringify(progress),partial=e.parkStoryProgress(rows,progress);
 assert.equal(partial.completed,2);assert.equal(partial.next,"water");assert.equal(partial.chapters[0].discovered,2);
 assert.equal(partial.chapters[3].complete,true);assert.equal(partial.chapters[2].available,true);assert.equal(JSON.stringify(progress),before);
 const all=e.parkStoryProgress(rows,{visitKeys:["fuji","w-75"],observedKeys:["w-303","himeji"]});
 assert.equal(all.completed,4);assert.equal(all.complete,true);assert.equal(all.next,null);
 const unavailable=e.parkStoryProgress(rows.filter(r=>r.theme!=="water"),{visitKeys:["fuji","w-75","himeji"]});
 assert.equal(unavailable.completed,3);assert.equal(unavailable.complete,false);assert.equal(unavailable.next,null);assert.equal(unavailable.chapters[1].available,false);
});

test("visual collection projects existing visits and observations without changing records or locking sites",()=>{
 const rows=Object.values(f.ATTRACTIONS),progress={visitKeys:["fuji","w-303","fuji","unknown"],observedKeys:["fuji","himeji","other"]};
 const before=JSON.stringify(progress),all=e.scenicCollection(rows,progress);
 assert.equal(all.total,12);assert.equal(all.discovered,3);assert.equal(all.rows.length,12);
 const fuji=all.rows.find(r=>r.key==="fuji");assert(fuji.visited&&fuji.observed&&fuji.discovered);
 assert.deepEqual(e.scenicCollection(rows,progress,"discovered").rows.map(r=>r.key),rows.filter(r=>["fuji","w-303","himeji"].includes(r.key)).map(r=>r.key));
 assert.equal(e.scenicCollection(rows,progress,"undiscovered").rows.length,9);
 assert.equal(e.scenicCollection(rows,{},"discovered").rows.length,0);
 assert.equal(e.scenicCollection(rows,progress,"invalid").rows.length,12);
 assert.equal(e.scenicCollection([],progress).total,0);
 assert.deepEqual(e.COLLECTION_FILTERS.map(([key])=>key),["all","discovered","undiscovered"]);
 assert.equal(JSON.stringify(progress),before);assert(rows.every(r=>!("discovered" in r)));
});

test("commemorative collection awards distinguish four areas and all twelve sites using existing records",()=>{
 const rows=Object.values(f.ATTRACTIONS),keys=rows.map(r=>r.key);
 const empty=e.collectionAwards(rows);
 assert.equal(empty.stamps.length,4);assert(empty.stamps.every(s=>!s.earned));assert(empty.certificates.every(c=>!c.earned));
 const p={visitKeys:["fuji","w-75","fuji"],observedKeys:["w-303","himeji","fuji","unknown"]},before=JSON.stringify(p);
 const partial=e.collectionAwards(rows,p);
 assert.equal(partial.discovered,4);assert.equal(partial.areas,4);assert(partial.stamps.every(s=>s.earned));
 assert.deepEqual(partial.certificates.map(c=>c.earned),[true,false]);
 const full=e.collectionAwards(rows,{visitKeys:keys});
 assert.deepEqual(full.certificates.map(c=>c.earned),[true,true]);assert.equal(full.discovered,12);
 const short=rows.filter(r=>r.key!=="w-154");
 assert.equal(e.collectionAwards(short,{visitKeys:keys}).certificates[1].earned,false);
 assert.equal(JSON.stringify(p),before);assert(rows.every(r=>!("earned" in r)));
 const calls=[],ctx=new Proxy({}, {get(target,key){return (...args)=>calls.push([key,...args]);},set(){return true;}});
 const canvas={width:0,height:0,getContext:()=>ctx};
 assert.equal(e.drawCollectionCertificate(canvas,partial,"twelve-sites"),false);
 assert.equal(e.drawCollectionCertificate(canvas,partial,"four-areas"),true);
 assert.equal(canvas.width,1600);assert.equal(canvas.height,1100);
 assert(calls.some(c=>c[0]==="fillText"&&c[1]==="4エリア探検記念証"));
 assert(calls.some(c=>c[0]==="fillText"&&c[1].includes("公式な認定")));
 assert.equal(e.drawCollectionCertificate(canvas,full,"unknown"),false);
});

test("travel album sorts existing discoveries by recorded dates and never exports private notes",()=>{
 const rows=Object.values(f.ATTRACTIONS).map(r=>({...r,name:r.key,country:"test",scene:f.SCENES[r.key]}));
 const progress={visitKeys:["fuji","w-303","fuji","unknown"],observedKeys:["fuji","himeji"]};
 const records={fuji:{visited:"2026-12-01T00:00:00Z",observed:"2026-12-04T00:00:00Z",note:"PRIVATE_ALBUM_NOTE",favorite:true},"w-303":{visited:"2026-12-02T00:00:00Z",observed:"2026-12-09T00:00:00Z"},himeji:{observed:"invalid"}, "w-75":{note:"UNVISITED_NOTE",favorite:true}};
 const before=JSON.stringify({progress,records}),album=e.travelAlbum(rows,progress,records);
 assert.equal(album.total,12);assert.equal(album.discovered,3);assert.deepEqual(album.entries.map(r=>r.key),["fuji","w-303","himeji"]);
 assert.equal(album.entries[0].note,"PRIVATE_ALBUM_NOTE");assert.equal(album.entries[0].favorite,true);
 assert.equal(album.entries[1].observedAt,null);assert.equal(album.entries[2].observedAt,null);
 assert.equal(e.albumDate(album.entries[0].visitedAt),"2026/12/01");assert.equal(e.albumDate(null),"日付なし");
 const report=e.albumSummary(album);assert(report.includes("3 / 12"));assert(report.includes("2026/12/04"));assert(report.includes(f.SCENES.fuji.source));
 assert(!report.includes("PRIVATE_ALBUM_NOTE"));assert(!report.includes("UNVISITED_NOTE"));assert(!report.includes("invalid"));
 assert.equal(JSON.stringify({progress,records}),before);
 assert.equal(e.travelAlbum(rows,{}).entries.length,0);
});

test("installed park preview reads only explicit loopback files, verifies bounded lengths and rejects changed bytes",async()=>{
 const crypto=require("node:crypto"),location={protocol:"http:",hostname:"127.0.0.1"},bytes=Buffer.from("test-artwork"),slots={park:{...e.PARK_ART_DRAFT,bytes:bytes.length,sha256:crypto.createHash("sha256").update(bytes).digest("hex")}};
 const calls=[],fetcher=async(url,opts)=>{calls.push({url,opts});return new Response(bytes,{status:200,headers:{"content-length":String(bytes.length)}});};
 assert.equal(await e.readInstalledParkArt({protocol:"https:",hostname:"manabitane.jp"},fetcher,slots),null);assert.equal(calls.length,0);
 const result=await e.readInstalledParkArt(location,fetcher,slots);assert.equal(result.files.length,1);assert.equal(result.rejected,0);assert.equal(result.files[0].name,slots.park.name);assert.equal(calls[0].url,"./.park-art-preview/"+slots.park.name);assert.equal(calls[0].opts.redirect,"error");assert.equal(calls[0].opts.cache,"no-store");
 for(const bad of [Buffer.alloc(bytes.length),Buffer.alloc(bytes.length+1),Buffer.alloc(bytes.length-1)]){const x=await e.readInstalledParkArt(location,async()=>new Response(bad),slots);assert.equal(x.files.length,0);assert.equal(x.rejected,1);}
 const controller=new AbortController();controller.abort();assert.equal(await e.readInstalledParkArt(location,fetcher,slots,controller.signal),null);assert.equal(calls.length,1);
});
test("park art installer checks all five before writing, is idempotent and refuses corrupt replacement",()=>{
 const os=require("node:os"),crypto=require("node:crypto"),{install}=require("./install-park-art-preview.cjs");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"park-art-install-"));
 try{
  const root=path.join(dir,"repo"),source=path.join(dir,"source");fs.mkdirSync(root);fs.mkdirSync(source);
  const dest=path.join(root,".park-art-preview"),slots={};
  for(const [i,[key,m]] of Object.entries(e.PARK_ART_SLOTS).entries()){
   const bytes=Buffer.alloc(34);bytes.write("RIFF",0,"ascii");bytes.writeUInt32LE(26,4);bytes.write("WEBPVP8X",8,"ascii");bytes.writeUInt32LE(10,16);bytes.writeUIntLE(m.width-1,24,3);bytes.writeUIntLE(m.height-1,27,3);bytes.writeUInt32LE(i,30);
   slots[key]={...m,bytes:bytes.length,sha256:crypto.createHash("sha256").update(bytes).digest("hex")};fs.writeFileSync(path.join(source,m.name),bytes);
  }
  fs.writeFileSync(path.join(root,".gitignore"),"# missing\n");assert.throws(()=>install(source,root,slots),/ignore rule/);
  fs.writeFileSync(path.join(root,".gitignore"),"/.park-art-preview/\n/.park-art-preview-install-*/\n");
  const name=slots.stone.name,last=path.join(source,name),original=fs.readFileSync(last);fs.writeFileSync(last,Buffer.alloc(original.length));
  assert.throws(()=>install(source,root,slots));assert(!fs.existsSync(dest));fs.writeFileSync(last,original);
  assert.equal(install(source,root,slots).count,5);assert.equal(install(source,root,slots).state,"already-installed");
  const bad=Buffer.alloc(original.length);fs.writeFileSync(path.join(dest,name),bad);assert.throws(()=>install(source,root,slots));assert.deepEqual(fs.readFileSync(path.join(dest,name)),bad);
  assert(!fs.readdirSync(root).some(n=>n.startsWith(".park-art-preview-install-")));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test("compact preview has five independent bounded manifests and never fetches from the full directory",async()=>{
 const crypto=require("node:crypto"),full=e.PARK_ART_SLOTS,compact=e.PARK_COMPACT_SLOTS;
 assert.deepEqual(Object.keys(compact),Object.keys(full));
 assert.equal(Object.values(compact).reduce((n,m)=>n+m.bytes,0),1029254);
 for(const [k,m] of Object.entries(compact)){assert.equal(m.name,full[k].name);assert.equal(m.width,768);assert.equal(m.height,512);assert.equal(m.status,"draft-candidate");assert(m.bytes<full[k].bytes);assert.notEqual(m.sha256,full[k].sha256);}
 const bytes=Buffer.from("compact"),m={...compact.water,bytes:bytes.length,sha256:crypto.createHash("sha256").update(bytes).digest("hex")},calls=[];
 const result=await e.readInstalledParkArt({protocol:"http:",hostname:"127.0.0.1"},async(url)=>{calls.push(url);return new Response(bytes);},{water:m},undefined,"compact");
 assert.equal(result.files.length,1);assert.deepEqual(calls,["./.park-art-compact-preview/"+m.name]);
 assert.equal(await e.readInstalledParkArt({protocol:"http:",hostname:"127.0.0.1"},async()=>{throw Error("not called");},{water:m},undefined,"invalid"),null);
});
test("compact installer writes separate ignored directory without touching full originals",()=>{
 const os=require("node:os"),crypto=require("node:crypto"),{install}=require("./install-park-art-preview.cjs");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"park-compact-install-"));
 try{
  const root=path.join(dir,"repo"),source=path.join(dir,"source"),full=path.join(root,".park-art-preview");fs.mkdirSync(root);fs.mkdirSync(source);fs.mkdirSync(full);
  fs.writeFileSync(path.join(full,"sentinel"),"keep");fs.writeFileSync(path.join(root,".gitignore"),"/.park-art-compact-preview/\n/.park-art-compact-preview-install-*/\n");
  const slots={};for(const [i,[key,m]] of Object.entries(e.PARK_COMPACT_SLOTS).entries()){
    const bytes=Buffer.alloc(34);bytes.write("RIFF",0,"ascii");bytes.writeUInt32LE(26,4);bytes.write("WEBPVP8X",8,"ascii");bytes.writeUInt32LE(10,16);bytes.writeUIntLE(m.width-1,24,3);bytes.writeUIntLE(m.height-1,27,3);bytes.writeUInt32LE(i,30);
    slots[key]={...m,bytes:bytes.length,sha256:crypto.createHash("sha256").update(bytes).digest("hex")};fs.writeFileSync(path.join(source,m.name),bytes);
  }
  const result=install(source,root,slots,"compact");assert.equal(result.destination,path.join(root,".park-art-compact-preview"));assert.equal(result.count,5);
  assert.equal(install(source,root,slots,"compact").state,"already-installed");assert.equal(fs.readFileSync(path.join(full,"sentinel"),"utf8"),"keep");
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test("geology is a direct map-independent park attraction and requires the museum",()=>{const cards=e.parkCards("observe");assert.equal(cards.filter(a=>a.id==="geology").length,1);assert(e.availability("geology",{ready:false,museum:true}));assert(!e.availability("geology",{ready:true,museum:false}));assert.equal(cards.find(a=>a.id==="geology").no,"14");});

test("theme routes offer five optional courses with fifteen distinct destinations while preserving the original fourteen cards",()=>{
 const raw=fs.readFileSync(path.join(__dirname,"entrance.js"),"utf8");
 const hub=raw.slice(raw.indexOf('<section class="ee-theme-hub"'),raw.indexOf('<section class="ee-journey"'));
 assert(hub.includes('data-ee="theme-filter" data-theme-id="all"'));
 assert.deepEqual([...hub.matchAll(/data-ee-theme-course="([^"]+)"/g)].map(m=>m[1]),["nature","history","culture","future","travel"]);
 const targets=[...hub.matchAll(/data-ee="theme-launch" data-theme-target="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(targets.length,11);assert.equal(new Set(targets).size,11);
 for(const target of targets)assert(e.availability(target,{ready:true,museum:true,scale:true,expedition:true,cinema:true,discovery:true}),target);
 for(const target of ["cinema","flight","tour"])assert(!e.availability(target,{ready:false,museum:true,cinema:true}));
 const pages=[...hub.matchAll(/href="flight\/(civilization|architecture|culture|conservation)\.html" target="_blank" rel="noopener noreferrer"/g)].map(m=>m[1]);
 assert.deepEqual(pages,["civilization","architecture","culture","conservation"]);
 for(const name of pages)assert(fs.existsSync(path.join(__dirname,name+".html")));
 assert.equal([...hub.matchAll(/class="ee-theme-number"/g)].length,15);assert.equal(e.PARK_ZONES.flatMap(z=>e.parkCards(z.id)).length,14);
});

test("independent learning pages have explicit next-attraction links that preserve the current tab",()=>{
 const routes=[["civilization","architecture"],["architecture","culture"],["culture","conservation"],["conservation","civilization"]];
 for(const [id,next] of routes){
  const page=fs.readFileSync(path.join(__dirname,id+".html"),"utf8");
  assert(page.includes('href="'+next+'.html" target="_blank" rel="noopener noreferrer" data-theme-next'));
  assert(fs.existsSync(path.join(__dirname,next+".html")));
 }
});

test("five themed area gates reuse safe credited scenes and choose the first available existing activity",()=>{
 const f=require("./flight.js"),all={ready:true,museum:true,cinema:true,scale:true,expedition:true,discovery:true};
 assert.deepEqual(e.THEME_GATES.map(g=>g.id),["nature","history","culture","future","travel"]);
 for(const gate of e.THEME_GATES){assert(e.safeScene(f.SCENES[gate.photo]));assert.equal(gate.steps.length,3);assert(Object.isFrozen(gate.steps[0]));assert.equal(e.gateRecommendation(gate.id,all).target,gate.steps[0][0]);}
 assert.deepEqual(e.gateRecommendation("nature",{ready:false,museum:true}),{target:"geology",title:"地形探究パーク",page:null,alternative:true});
 assert.equal(e.gateRecommendation("nature",{}),null);
 assert.deepEqual(e.gateRecommendation("history",{}),{target:"civilization",title:"同じ時代の世界文明比較",page:"civilization.html",alternative:true});
 assert.equal(e.gateRecommendation("culture",{}).page,"culture.html");assert.equal(e.gateRecommendation("future",{}).page,"conservation.html");
 assert.equal(e.gateRecommendation("travel",{}).target,"globe");assert.equal(e.gateRecommendation("all",all),null);assert.equal(e.themeGate("unknown"),null);
});

test("the optional photographic prologue uses four existing scenes and a finite non-looping sequence",()=>{
 const seq=e.heroSequence(f.SCENES);
 assert.deepEqual(seq.map(s=>s.key),e.HERO_KEYS);assert.equal(seq.length,4);assert.equal(e.HERO_PREVIEW_MS,8000);
 assert(seq.every(s=>s.story.name&&s.story.region&&s.story.line&&e.safeScene(s.scene)));
 assert.deepEqual(e.heroSequence({fuji:f.SCENES.fuji,"w-274":{src:"https://bad.example/a"}}).map(s=>s.key),["fuji"]);
 assert.equal(e.previewNext(0,4),1);assert.equal(e.previewNext(2,4),3);assert.equal(e.previewNext(3,4),null);assert.equal(e.previewNext(-1,4),null);assert.equal(e.previewNext(0,0),null);
 const ready={home:true,photos:true,count:4};assert(e.previewAllowed(ready));for(const change of [{home:false},{photos:false},{hidden:true},{reduced:true},{count:1}])assert(!e.previewAllowed({...ready,...change}));
});

test("area wayfinding has a bounded logical order without wrapping or awarding progress",()=>{
 assert.equal(e.themeNeighbors("all"),null);assert.equal(e.themeNeighbors("unknown"),null);
 for(const [i,g] of e.THEME_GATES.entries()){
  const n=e.themeNeighbors(g.id);assert.equal(n.current,g);assert.equal(n.position,i+1);assert.equal(n.total,5);
  assert.equal(n.previous,e.THEME_GATES[i-1]||null);assert.equal(n.next,e.THEME_GATES[i+1]||null);
 }
 assert.equal(e.themeNeighbors("nature").previous,null);assert.equal(e.themeNeighbors("travel").next,null);
});

test("passport overview separates record types, counts union only for scenic discoveries and exports no private notes",()=>{
 const rows=[{key:"fuji",theme:"mountain"},{key:"w-303",theme:"water"},{key:"himeji",theme:"stone"}];
 const st={catalog:1300,museum:true,expedition:true,discovery:true,discoveryCount:1,recordCounts:{pilot:1,time:2,timeTotal:4,discoveryLimit:20},progress:{visitKeys:["fuji","fuji","w-303"],observedKeys:["fuji","himeji"],completed:3,total:16,note:"PRIVATE_TEST"}};
 const out=e.passportOverview(rows,st),map=Object.fromEntries(out.map(r=>[r.id,r]));
 assert.deepEqual(out.map(r=>r.value),[2,2,1,2,3,1,3]);assert.equal(map.scenic.total,3);assert.equal(map.visits.total,1300);assert.equal(map.discovery.total,20);
 const report=e.passportText(out);assert(report.includes("実際の旅行履歴・学力評価ではありません"));assert(!report.includes("PRIVATE_TEST"));assert(!report.includes("himeji"));
 const unknown=e.passportOverview(rows,{...st,museum:false,expedition:false,recordCounts:{...st.recordCounts,discoveryReadOnly:true}});
 assert.equal(unknown.find(r=>r.id==="observed").value,null);assert.equal(unknown.find(r=>r.id==="scenic").value,null);assert.equal(unknown.find(r=>r.id==="missions").value,null);assert.equal(unknown.find(r=>r.id==="discovery").value,null);
 assert.equal(e.passportOverview([],{}).filter(r=>r.value!==null).length,0);
 assert.equal(e.passportValue({value:0,total:20,unit:"件"}),"0 / 20 件");
});
