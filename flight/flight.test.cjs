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
test("flight integration preserves non-flight data and loads assets",()=>{assert(source.includes('id="ef-entry"'));assert(source.includes('flight/flight.js?v=1.26.0'));assert(source.includes('flight/flight.css?v=1.22.0'));assert(source.includes('window.EarthFlight.mount'));});

test("camera sweeps without moving a reduced-motion or night view",()=>{const s={key:"edge",lat:30,lng:179.999,type:"n"};const regular=flight.cameraPlan(s,true,false,false,1);assert.notEqual(regular[2].camera.center[0],regular[1].camera.center[0]);assert(Math.abs(regular[2].camera.center[0])<=180);for(const [night,gentle] of [[true,false],[false,true]]){const p=flight.cameraPlan(s,true,night,gentle,1);assert.deepEqual(p[1].camera.center,p[2].camera.center);}});

test("world route has a credited photograph for every stop",()=>{const world=flight.ROUTES.find(r=>r.id==="world");for(const key of world.keys){const s=flight.SCENES[key];assert(s&&s.author&&s.license&&s.licenseUrl&&s.source&&s.caption);assert(s.src.startsWith("https://thumb.wikimedia.org/"));assert(s.source.startsWith("https://commons.wikimedia.org/wiki/File:"));}});
test("night and opt-out never display a photograph",()=>{const s={key:"fuji"};assert(flight.sceneFor(s,false,true));assert.equal(flight.sceneFor(s,true,true),null);assert.equal(flight.sceneFor(s,false,false),null);assert.equal(flight.sceneFor({key:"unknown"},false,true),null);});
test("guidance is available even with missing photography",()=>{for(const s of sites){assert(flight.guideFor(s,false).caption);assert(flight.guideFor(s,true).caption.includes("昼"));}});
test("all cover photographs and image keys resolve",()=>{for(const k of Object.values(flight.COVERS))assert(flight.SCENES[k]);for(const k of Object.keys(flight.SCENES))assert(sites.some(s=>s.key===k));});
test("view duration gives time for observation",()=>{assert.equal(flight.cameraPlan({key:"fuji",lat:35.3,lng:138.7},true,false,false,1)[2].ms,14000);assert.equal(flight.cameraPlan({key:"fuji",lat:35.3,lng:138.7},true,false,true,1)[2].ms,14000);});

test("time route resolves all four unique sites",()=>{const route=flight.ROUTES.find(r=>r.timeTravel);assert.equal(route.keys.length,4);assert.equal(new Set(route.keys).size,4);for(const k of route.keys){const t=flight.TIME[k];assert(t&&t.facts.length&&t.unknown&&t.sources.length&&t.archive.src&&t.archive.date);assert(flight.SCENES[k]);}});
test("historical images are clearly distinguished from the construction era",()=>{for(const k of Object.keys(flight.TIME)){assert(flight.timeImage(k,"now",true));assert.equal(flight.timeImage(k,"archive",true),flight.TIME[k].archive);assert.equal(flight.timeImage(k,"then",true),null);for(const tab of ["now","archive","then"])assert.equal(flight.timeImage(k,tab,false),null);}assert.equal(flight.timeImage("unknown","archive",true),null);});
test("each time mission has one correct answer",()=>{for(const [k,t] of Object.entries(flight.TIME)){assert.equal(t.choices.filter((_,i)=>flight.timeCheck(k,i)).length,1);assert(flight.timeCheck(k,t.correct));assert(!flight.timeCheck(k,99));}assert(!flight.timeCheck("unknown",0));});
test("time stamps preserve valid records and discard invalid keys and dates",()=>{assert.deepEqual(flight.readTimeStamps({getItem:()=>"{oops"}),{});assert.deepEqual(flight.readTimeStamps({getItem:()=>JSON.stringify({"w-86":"2026-12-07T00:00:00.000Z","w-668":"invalid","unknown":"2026-12-07"})}),{"w-86":"2026-12-07T00:00:00.000Z"});});
test("time station integration and separate storage",()=>{assert(source.includes("flight/flight.js?v=1.26.0"));assert(flight.ROUTES.find(r=>r.id==="free").keys.length===0);assert.equal(flight.ROUTES.length,7);});

test("reconstruction is explicitly opt-in to configured art and never a historic photograph",()=>{const a=flight.reconstructionFor("w-86",true);assert(a);assert.equal(a.src,"flight/assets/reconstructions/w-86-v116.webp");assert.equal(a.width,1536);assert.equal(a.height,1024);assert(a.notes.includes("推定"));assert.equal(flight.reconstructionFor("w-668",true),null);assert.equal(flight.reconstructionFor("w-86",false),null);assert.equal(flight.timeImage("w-86","then",true),null);});
test("local art validates type and size",()=>{assert(flight.validLocalArt({type:"image/webp",size:459860}));assert(flight.validLocalArt({type:"image/png",size:123}));assert(!flight.validLocalArt({type:"image/svg+xml",size:200}));assert(!flight.validLocalArt({type:"image/webp",size:0}));assert(!flight.validLocalArt({type:"image/jpeg",size:13*1024*1024}));assert(!flight.validLocalArt(null));});
test("original score plans are bounded, finite and distinct by scene",()=>{const themes=Object.keys(flight.SCORE);assert.equal(themes.length,4);for(const t of themes)for(let i=-4;i<12;i++){const q=flight.scorePlan(t,i);assert(q.seconds>=2&&q.seconds<=4);assert(q.wind>=0&&q.wind<=.12);assert(q.notes.length>=6);for(const n of q.notes){assert(n.midi>=36&&n.midi<=96);assert(n.offset>=0&&n.offset<q.seconds);assert(n.duration>0&&n.duration<5);assert(n.velocity>0&&n.velocity<.3);}}assert.notEqual(JSON.stringify(flight.scorePlan("cross",0)),JSON.stringify(flight.scorePlan("view",0)));assert.equal(JSON.stringify(flight.scorePlan("cross",0)),JSON.stringify(flight.scorePlan("cross",4)));});
test("sound unavailable environment fails safely",()=>{const s=flight.makeSound(null);assert.equal(s.arm(),false);assert.equal(s.start("cross"),false);s.duck(true);s.quiet();s.close();});
test("sound scheduling uses one timer, can pause, restart, and close",()=>{let live=0,created=0,stopped=0,closed=0;const cutoffs=[];const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}});const node=()=>({gain:param(),frequency:param(),threshold:param(),ratio:param(),connect(x){return x;},disconnect(){},start(){},stop(){stopped++;}});class Audio{constructor(){this.currentTime=1;this.state="running";this.sampleRate=8;this.destination=node();}createGain(){return node();}createDynamicsCompressor(){return node();}createBuffer(){return{getChannelData:()=>new Float32Array(16)};}createBufferSource(){return node();}createBiquadFilter(){const n=node();n.frequency.setTargetAtTime=value=>cutoffs.push(value);return n;}createOscillator(){created++;return node();}close(){closed++;return Promise.resolve();}resume(){return Promise.resolve();}}const env={AudioContext:Audio,setInterval(){live++;return live;},clearInterval(){live--;}};const s=flight.makeSound(env);assert(s.arm());assert.equal(created,0);assert(s.start("cross"));assert.equal(live,1);assert(created>0);const before=created;assert(s.start("view","water"));assert.equal(live,1);assert.equal(created,before);assert.equal(cutoffs.at(-1),1550);assert(s.start("view","canyon"));assert.equal(cutoffs.at(-1),320);assert.equal(live,1);s.duck(true);s.quiet();assert.equal(live,0);assert(stopped>0);assert(s.start("approach"));assert.equal(live,1);s.close();assert.equal(live,0);assert.equal(closed,1);});

test("pilot starts outside the arrival circle and faces the target at every heritage location",()=>{for(const s of sites){for(const photo of [true,false]){const p=flight.pilotInitial(s,photo);assert(Math.abs(flight.pilotDistance(p,s)-6*flight.pilotRadius(s))<.001);assert(!flight.pilotArrived(p,s));assert(p.zoom<=(photo?15:8));assert(Math.abs(p.heading-flight.pilotBearing(p,s))<.00001);}}});
test("pilot can reach every site by following its direction",()=>{for(const s of sites){const photo=true;let p=flight.pilotInitial(s,photo);let i=0;while(!flight.pilotArrived(p,s)&&i++<80){p={...p,heading:flight.pilotBearing(p,s)};p=flight.pilotStep(p,"forward",s,photo);}assert(flight.pilotArrived(p,s),s.key);}});
test("pilot heading, zoom and longitude stay bounded",()=>{const s={key:"edge",lat:71,lng:179.999,type:"n"};let p=flight.pilotInitial(s,false);for(let i=0;i<100;i++){p=flight.pilotStep(p,"left",s,false);p=flight.pilotStep(p,"in",s,false);p=flight.pilotStep(p,"forward",s,false);assert(p.heading>=0&&p.heading<360);assert(p.zoom>=5&&p.zoom<=8);assert(Math.abs(p.lat)<=84&&p.lng>=-180&&p.lng<180);}for(let i=0;i<100;i++)p=flight.pilotStep(p,"out",s,false);assert.equal(p.zoom,5);assert.equal(flight.pilotDirection(350,10),20);assert.equal(flight.pilotDirection(10,350),-20);});
test("pilot distance handles the international date line and arrival is explicit",()=>{assert(flight.pilotDistance({lat:0,lng:179.999},{lat:0,lng:-179.999})<.3);const s={lat:30,lng:130,type:"c"};assert(flight.pilotArrived(s,s));assert(!flight.pilotArrived(flight.pilotDestination(s.lat,s.lng,90,1),s));});
test("pilot records validate dates and known heritage keys",()=>{assert.deepEqual(flight.readPilotStamps({getItem:()=>"{bad"},sites),{});assert.deepEqual(flight.readPilotStamps({getItem:()=>JSON.stringify({fuji:"2026-12-07T00:00:00.000Z","w-86":"invalid",unknown:"2026-12-07"})},sites),{fuji:"2026-12-07T00:00:00.000Z"});});

test("heritage-specific camera plans vary while motion-reduction still holds",()=>{const s={lng:138.7,lat:35.3,type:"n",zoom:10};const a=flight.cameraPlan({...s,key:"fuji"},true,false,false,1),b=flight.cameraPlan({...s,key:"w-303"},true,false,false,1);assert.notDeepEqual(a,b);assert.equal(flight.cameraProfile({key:"fuji"}).style,"rise");assert.equal(flight.cameraProfile({key:"w-303"}).style,"sweep");for(const mode of [[true,false],[false,true]])assert.deepEqual(flight.cameraPlan({...s,key:"fuji"},true,...mode,1),flight.cameraPlan({...s,key:"w-303"},true,...mode,1));});

test("journey leg uses spherical distance, handles endpoints and rejects invalid coordinates",()=>{const a={key:"a",name:"A",lat:0,lng:179},b={key:"b",name:"B",lat:0,lng:-179},c={key:"c",name:"C",lat:1,lng:-179};const start=flight.flightLeg([a,b,c],0),middle=flight.flightLeg([a,b,c],1),last=flight.flightLeg([a,b,c],2);assert.equal(start.previous,null);assert.equal(start.next,"B");assert(start.outgoingKm>220&&start.outgoingKm<224);assert.equal(middle.previous,"A");assert.equal(middle.next,"C");assert(middle.outgoingKm>110&&middle.outgoingKm<113);assert.equal(last.next,null);assert.equal(flight.flightLeg([a],4),null);assert.equal(flight.legDistanceLabel(.3),"1 km未満");assert.equal(flight.legDistanceLabel(null),"");});
test("feature cinema budget is bounded and standard flights retain the original times",()=>{const clip={duration:33,viewMs:24000};assert.equal(flight.cinemaBudget(null,true),14000);assert.equal(flight.cinemaBudget(clip),24000);assert.equal(flight.cinemaBudget(clip,true),39000);assert.equal(flight.cinemaBudget({duration:999,viewMs:999},true),40000);assert.equal(flight.cinemaBudget({duration:NaN},true),14000);assert.equal(flight.cameraPlan({lat:35,lng:138,type:"c"},true,false,false,1,39000)[2].ms,39000);});

test("custom itinerary filters unknown, duplicate and excessive keys; handles storage",()=>{const keys=sites.slice(0,12).map(s=>s.key);assert.deepEqual(flight.normalizeTour([keys[1],keys[1],"missing",null,...keys],sites),[keys[1],keys[0],...keys.slice(2,8)]);assert.deepEqual(flight.normalizeTour(null,sites),[]);assert.deepEqual(flight.readTour({getItem:()=>"{bad"},sites),[]);assert.deepEqual(flight.readTour({getItem:()=>JSON.stringify({version:99,keys})},sites),[]);assert.deepEqual(flight.readTour({getItem:k=>{assert.equal(k,flight.TOUR_KEY);return JSON.stringify({version:1,keys:[keys[0],keys[1],keys[0]]});}},sites),keys.slice(0,2));});
test("itinerary edits preserve inputs and limits; distance respects order",()=>{const keys=sites.slice(0,9).map(s=>s.key),initial=keys.slice(0,3);assert.deepEqual(flight.changeTour(initial,initial[1],"up",sites),[initial[1],initial[0],initial[2]]);assert.deepEqual(initial,keys.slice(0,3));assert.deepEqual(flight.changeTour(initial,initial[0],"remove",sites),initial.slice(1));assert.deepEqual(flight.changeTour(initial,"missing","add",sites),initial);assert.deepEqual(flight.changeTour(keys.slice(0,8),keys[8],"add",sites),keys.slice(0,8));assert.equal(flight.tourDistance(initial,sites),flight.pilotDistance(sites[0],sites[1])+flight.pilotDistance(sites[1],sites[2]));});

test("story tours resolve all stops and chapter prompts without changing existing seven routes",()=>{assert.equal(flight.STORY_ROUTES.length,3);assert.equal(new Set(flight.STORY_ROUTES.map(r=>r.id)).size,3);for(const r of flight.STORY_ROUTES){assert.equal(flight.routeSites(r,sites).length,r.keys.length);assert.equal(r.chapters.length,r.keys.length);assert(flight.SCENES[r.cover]);assert(r.reflection);assert(flight.storyChapter(r,0));assert.equal(flight.storyChapter(r,-1),"");assert.equal(flight.storyChapter(r,999),"");assert.equal(flight.storyFor(r.id),r);}assert.equal(flight.storyFor("unknown"),null);assert.equal(flight.ROUTES.length,7);});
test("art preview manifest matches configured sample and labels uncertainty",()=>{const a=flight.reconstructionFor("w-86",true);assert(a.notes.includes("監修前")&&a.notes.includes("推定"));const m=JSON.parse(fs.readFileSync(path.join(__dirname,"assets","reconstructions","w-86.json"),"utf8"));assert.equal(a.sha256,m.sha256);assert.equal(a.src,m.src);assert.equal(a.width,m.width);assert.equal(a.height,m.height);});

test("story report includes actual observation status and bounded optional notes",()=>{const story=flight.storyFor("nature-water"),ss=flight.routeSites(story,sites),visited=new Set([ss[0].key]);const report=flight.storyReport(story,ss,visited,["水しぶき","", "x".repeat(1100)],"地形を比べた");assert(report.includes("水しぶき"));assert(report.includes("観賞：完了"));assert(report.includes("観賞：未完了"));assert(report.includes("地形を比べた"));assert(!report.includes("x".repeat(1001)));assert.equal(flight.storyReport(null,[],new Set(),[]),"");});

test("theater departure divides the crossing without adding total viewing time",()=>{const s={key:"fuji",lat:35.3,lng:138.7,type:"c",zoom:12},origin={lat:36,lng:181};const old=flight.cameraPlan(s,true,false,false,1.5,24000),plan=flight.theaterPlan(s,true,false,false,1.5,24000,origin,true);assert.deepEqual(plan.map(p=>p.id),["depart","cross","approach","view"]);assert.equal(plan.reduce((n,p)=>n+p.ms,0),old.reduce((n,p)=>n+p.ms,0));assert.deepEqual(plan[0].camera.center,[-179,36]);assert.deepEqual(plan.slice(2),old.slice(1));assert.deepEqual(flight.theaterPlan(s,true,false,false,1.5,24000,origin,false),old);});
test("theater honors night, reduced motion and phase mapping on setting changes",()=>{const s={key:"fuji",lat:35,lng:138},origin={lat:90,lng:180};for(const [night,gentle] of [[true,false],[false,true]]){const plan=flight.theaterPlan(s,true,night,gentle,1,14000,origin,true);assert.deepEqual(plan,flight.cameraPlan(s,true,night,gentle,1,14000));assert.equal(flight.phaseForMode(plan,"depart"),0);assert.equal(flight.phaseForMode(plan,"view"),2);}const plan=flight.theaterPlan(s,true,false,false,1,14000,origin,true);assert.equal(flight.phaseForMode(plan,"view"),3);assert.equal(plan[0].camera.center[1],85);assert.equal(flight.theaterCue("view",{name:"富士山"},0,3).title,"富士山に到着");assert.equal(flight.theaterCue("bad",s,0,3),null);});

test("next park suggestions use only actually visited stops and leave skipped sites unclaimed",()=>{const ss=[{key:"fuji",name:"富士山"},{key:"w-86",name:"ギザ"},{key:"w-75",name:"グランドキャニオン"}],films={fuji:{}, "w-75":{}},time={"w-86":{}},scenes={fuji:{}, "w-86":{},"w-75":{}};assert.deepEqual(flight.parkNextChoices(ss,new Set(),scenes,time,films).map(x=>x.id),["missions"]);assert.deepEqual(flight.parkNextChoices(ss,new Set(["w-86","w-75"]),scenes,time,films).map(x=>x.id),["history:w-86","film:w-75","atlas","missions"]);assert.deepEqual(flight.parkNextChoices(ss,new Set(["fuji"]),scenes,time,films).map(x=>x.id),["film:fuji","atlas","missions"]);});

test("comparison handoff keeps two distinct completed photo stops and never invents an unvisited partner",()=>{
 const stops=["fuji","fuji","w-303","w-86"].map(key=>sites.find(s=>s.key===key));
 const choice=keys=>flight.parkNextChoices(stops,new Set(keys),flight.SCENES,{},{}).find(a=>a.kind==="atlas");
 assert.deepEqual(choice(["fuji"]).keys,["fuji"]);
 assert.deepEqual(choice(["fuji","w-303","w-86"]).keys,["fuji","w-303"]);
 assert.deepEqual(choice(["w-86"]).keys,["w-86"]);
 assert.equal(choice([]),undefined);
});
test("flight discovery provenance distinguishes displayed media and ignores imported titles or source URLs",()=>{
 const films=require("./cinema.js").FILMS,photo={kind:"flight",keys:["fuji"],media:"photo",phase:"view"};
 const context=flight.flightDiscoveryContext({...photo,source:"javascript:bad",title:"偽の出典"},sites,films);
 assert.deepEqual(context.ref,photo);assert.equal(context.materials[0].source,flight.SCENES.fuji.source);assert.equal(context.materials[0].author,flight.SCENES.fuji.author);assert(!JSON.stringify(context).includes("javascript:"));
 const filmKey=Object.keys(films)[0],movie=flight.flightDiscoveryContext({...photo,keys:[filmKey],media:"film"},sites,films);
 assert.equal(movie.materials[0].source,films[filmKey].source);assert(movie.materials[0].kind.includes("映像"));
 const map=flight.flightDiscoveryContext({...photo,media:"map"},sites,films);assert(map.caution.includes("観賞完了"));assert(!map.materials.some(m=>m.source===flight.SCENES.fuji.source));
 for(const bad of [null,{...photo,keys:[]},{...photo,keys:["fuji","w-303"]},{...photo,keys:["constructor"]},{...photo,media:"evil"},{...photo,phase:"cross"},{...photo,keys:["himeji"],media:"film"}])assert.equal(flight.flightDiscoveryContext(bad,sites,films),null);
});

test("all twelve documentary scenes have distinct named attractions and bounded camera profiles",()=>{
 const keys=Object.keys(flight.SCENES);assert.equal(keys.length,12);
 assert.deepEqual(Object.keys(flight.ATTRACTIONS).sort(),keys.slice().sort());
 const names=new Set(),styles=new Set();
 for(const key of keys){const site=sites.find(s=>s.key===key);assert(site,key);
  const a=flight.attractionFor(site),p=flight.cameraProfile(site);assert(a&&p,key);assert.equal(a.key,key);assert(a.title&&a.focus);names.add(a.title);styles.add(p.style);
  assert(["mountain","water","stone","canyon"].includes(a.theme));assert.equal(flight.attractionFor(site,true),null);
  const plan=flight.cameraPlan(site,true,false,false,1);assert.equal(plan[1].camera.pitch,p.pitch);assert.equal(plan[1].camera.bearing,p.from);assert.equal(plan[2].camera.bearing,p.to);
  for(const [night,gentle] of [[true,false],[false,true]]){const reduced=flight.cameraPlan(site,true,night,gentle,1);assert(reduced.every(phase=>phase.camera.pitch===0&&phase.camera.bearing===0));assert.deepEqual(reduced[1].camera.center,reduced[2].camera.center);}
 }
 assert.equal(names.size,12);assert.equal(styles.size,8);
 assert.equal(flight.cameraProfile(null),null);assert.equal(flight.attractionFor({key:"constructor"}),null);assert.equal(flight.attractionFor({key:"unknown"}),null);
 for(const [key,style] of [["w-120","ridge"],["w-252","axial"],["w-438","ridge"],["w-668","axial"],["w-75","canyon"],["w-154","reef"]])assert.equal(flight.cameraProfile({key}).style,style);
});

test("completed flight destinations link to matching formation theaters, never to skipped or duplicated sites",()=>{
 const m=require("./museum.js"),ss=[{key:"fuji",name:"富士山"},{key:"w-303",name:"イグアス"},{key:"w-308",name:"ヨセミテ"},{key:"fuji",name:"富士山"}];
 const choices=visited=>flight.parkNextChoices(ss,new Set(visited),{}, {}, {},m.GEOLOGY_KEYS);
 assert.deepEqual(choices([]).map(a=>a.id),["missions"]);
 assert.deepEqual(choices(["w-303","w-308"]).map(a=>a.id),["geology:w-308","missions"]);
 assert.deepEqual(choices(["fuji","w-308"]).map(a=>a.id),["geology:fuji","geology:w-308","missions"]);
 assert(choices(["fuji"])[0].description.includes("富士山"));
});

// Validate the actual plan consumed by the flight renderer, not a separate demo animation.
test("all twelve curated theater arrivals use a bounded lead-in and then approach the registered point",()=>{
 const origin={lat:22,lng:135},styles=new Set();
 for(const key of Object.keys(flight.ATTRACTIONS)){
  const site=sites.find(s=>s.key===key);assert(site,key);const profile=flight.cameraProfile(site);styles.add(profile.style);
  for(const photo of [true,false]){
   const standard=flight.cameraPlan(site,photo,false,false,1.5,24000),plan=flight.theaterPlan(site,photo,false,false,1.5,24000,origin,true);
   const [depart,cross,approach,view]=plan;
   assert.deepEqual(plan.map(p=>p.id),["depart","cross","approach","view"]);
   assert.equal(plan.reduce((n,p)=>n+p.ms,0),standard.reduce((n,p)=>n+p.ms,0));
   assert.equal(depart.ms+cross.ms,standard[0].ms);assert.equal(view.ms,24000);
   assert.deepEqual([approach,view],standard.slice(1));
   const [x,y]=cross.camera.center,[tx,ty]=standard[0].camera.center,dx=((x-tx+540)%360)-180;
   assert(Math.hypot(dx,y-ty)>0,key);assert(Math.hypot(dx,y-ty)<=2.4000001,key);
   assert(Math.abs(x)<=180&&Math.abs(y)<=85&&cross.camera.pitch===0&&cross.camera.bearing===0);
   assert(cross.camera.zoom<standard[0].camera.zoom&&cross.camera.zoom>=0);
   assert(dx*profile.dx+(y-ty)*profile.dy<0,"Lead-in must start opposite the observation drift: "+key);
  }
 }
 assert(styles.size>=8);
});
test("theater lead-ins respect longitude wrapping, latitude bounds and unchanged fallback modes",()=>{
 const origin={lat:0,lng:0};
 for(const site of [{key:"w-303",lat:-89,lng:-179.9,type:"n",zoom:10},{key:"w-274",lat:89,lng:179.9,type:"c",zoom:13}]){
  const plan=flight.theaterPlan(site,true,false,false,1.5,14000,origin,true);const [x,y]=plan[1].camera.center;
  assert(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<=180&&Math.abs(y)<=85);
  for(const [night,gentle] of [[true,false],[false,true]])assert.deepEqual(flight.theaterPlan(site,true,night,gentle,1.5,14000,origin,true),flight.cameraPlan(site,true,night,gentle,1.5,14000));
  assert.deepEqual(flight.theaterPlan(site,true,false,false,1.5,14000,origin,false),flight.cameraPlan(site,true,false,false,1.5,14000));
 }
 const unknown={key:"unknown",lat:35,lng:138,type:"n"};const standard=flight.cameraPlan(unknown,true,false,false,1.5,14000),plan=flight.theaterPlan(unknown,true,false,false,1.5,14000,origin,true);
 assert.deepEqual(plan[1].camera,standard[0].camera);assert.deepEqual(plan.slice(2),standard.slice(1));
});

test("scenic sound textures are distinct, bounded and remain original synthesized ambience",()=>{
 const cases=[["fuji","mountain"],["w-308","mountain"],["w-303","water"],["w-154","water"],["w-75","canyon"],["himeji","stone"],["w-86","stone"]];
 for(const [key,theme] of cases){assert.equal(flight.soundScene({key}),theme);assert.equal(flight.soundScene({key},true),"default");}
 const views=Object.keys(flight.SOUND_SCENES).map(theme=>flight.soundTexture("view",theme));assert.equal(new Set(views.map(v=>v.cutoff)).size,5);
 for(const theme of Object.keys(flight.SOUND_SCENES))for(const phase of Object.keys(flight.SCORE)){
  const tex=flight.soundTexture(phase,theme),plan=flight.scorePlan(phase,0,theme);
  assert(tex.cutoff>=300&&tex.cutoff<=1600);assert(tex.wind>=0&&tex.wind<=.12);assert.equal(plan.wind,tex.wind);assert(plan.notes.every(n=>Number.isFinite(n.velocity)&&n.velocity>0&&n.velocity<.3));
  assert.equal(plan.seconds,flight.scorePlan(phase,0).seconds);
  if(phase==="night"||phase==="cross")assert.deepEqual(plan,flight.scorePlan(phase,0));
 }
 assert.deepEqual(flight.soundTexture("view","constructor"),flight.soundTexture("view","default"));assert.equal(flight.soundScene(null),"default");
});
