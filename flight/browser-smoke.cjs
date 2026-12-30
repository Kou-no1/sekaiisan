"use strict";
// Browser smoke tests use a local static server and controlled external failures.
// First run failure scenarios; map-enabled tests use local MapLibre and software WebGL.
const {test}=require("node:test"),assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".svg":"image/svg+xml",".ico":"image/x-icon"};
const vendor=path.join(root,'node_modules','maplibre-gl','dist');
const maplibreName='maplibre-gl.js';
const pixel=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMIqFgAAAKEAWkyLad+AAAAAElFTkSuQmCC","base64");
const cinemaFixture=Buffer.from("GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAMfEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggMJ7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAn0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIMmni68YE0aCcgQAitZyDdW5kiIEAhoVWX1ZQOYOBASPjg4QJ7yGq4JCwgUC6gSSagQJVsIRVuYEBElTDZ0B/c3OfY8CAZ8iZRaOHRU5DT0RFUkSHjExhdmY2MS43LjEwM3Nz2mPAi2PFiDJp4uvGBNGgZ8ilRaOHRU5DT0RFUkSHmExhdmM2MS4xOS4xMDEgbGlidnB4LXZwOWfIoUWjiERVUkFUSU9ORIeTMDA6MDA6MDIuMDAwMDAwMDAwAB9DtnVBW+eBAKPkgQAAgIJJg0IAA/ACNgA4JBwYQgAAoGgxD0j2TWRgAAB+Qd///3Ng8UYn03Iav//7VELidojkSg6O7O2vWhGwA4H/6lzFetXJT4EDwRAKI+yXHXLK37oyZsXjmyJ9hjHI67t4AKOUgQCnAIYAQJKcAElAAAMgAABUAACjlIEBTQCGAECSnABKwAADIAAAVAAAo5SBAfQAhgBAkpwAScAAAyAAAFQAAKOUgQKbAIYAQJKcAEigAAMgAABUAACjlIEDQQCGAECSnABHgAADIAAAVAAAo5SBA+gAhgBAkpwARuAAAyAAAFQAAKOUgQSPAIYAQJKcAEZAAAMgAABUAACjlIEFNQCGAECSnABFwAADIAAAVAAAo5SBBdwAhgBAkpwARUAAAyAAAFQAAKOUgQaDAIYAwJKcAEEAAAMgAABUAACjlIEHKQCGAECSnABE4AADIAAAVAAAHFO7a5G7j7OBALeK94EB8YIBqPCBAw==","base64");
let server,browser,origin;
test.before(async()=>{
 server=http.createServer((req,res)=>{const rel=decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\/+/,"")||"index.html";if(rel==="__map-probe"){res.setHeader("Content-Type","text/html; charset=utf-8");return res.end('<!doctype html><html><head><style>#map{width:480px;height:320px}</style></head><body><div id="map"></div><script src="/__vendor/maplibre-gl.js"></script><script>window.probe={phase:"construct"};try{const map=new maplibregl.Map({container:"map",style:{version:8,projection:{type:"globe"},sources:{},layers:[{id:"sea",type:"background",paint:{"background-color":"#1b5a8c"}}]},center:[0,0],zoom:1});map.on("error",e=>{window.probe.error=e.error?.message||String(e.error)});map.on("load",()=>window.probe.phase="ready");}catch(e){window.probe.error=String(e)}</script></body></html>');}if(rel==="__vendor/maplibre-gl.js"){res.setHeader("Content-Type","application/javascript");return fs.createReadStream(path.join(vendor,maplibreName)).pipe(res);}const filename=path.resolve(root,rel);if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){res.writeHead(404);return res.end("not found");}res.setHeader("Content-Type",types[path.extname(filename)]||"application/octet-stream");fs.createReadStream(filename).pipe(res);});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));origin="http://127.0.0.1:"+server.address().port;browser=await chromium.launch({headless:true,...(process.env.PARK_HEADLESS_SHELL==="1"?{}:{channel:"chromium"}),args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
});
test.after(async()=>{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));});
async function newPage(width,height,opts={}){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:opts.motion?"no-preference":"reduce",...(opts.recordDir?{recordVideo:{dir:opts.recordDir,size:{width,height}}}:{})});const page=await context.newPage(),errors=[],messages=[];
 page.on("pageerror",e=>{errors.push(String(e));messages.push("pageerror: "+e.message);});
 page.on("console",m=>{if(["error","warning"].includes(m.type()))messages.push(m.type()+": "+m.text().slice(0,700));});
 page.on("requestfailed",r=>{if(/maplibre|__vendor|blob:/.test(r.url()))messages.push("failed: "+r.url().slice(0,300)+" "+r.failure()?.errorText);});
 await page.route("**/*",route=>{const url=route.request().url();if(url.startsWith(origin+"/"))return route.continue();if(opts.map&&/maplibre-gl@5\.24\.1\/dist\/maplibre-gl\.(js|css)(?:\?|$)/.test(url)){const css=url.includes(".css");messages.push("MapLibre fixture: "+url);return route.fulfill({status:200,contentType:css?"text/css":"application/javascript",headers:{"access-control-allow-origin":"*"},body:fs.readFileSync(path.join(vendor,css?"maplibre-gl.css":maplibreName))});}if(/\/transcoded\/.*\.vp9\.webm$/.test(url)){if(opts.films)return route.fulfill({status:200,contentType:"video/webm",body:cinemaFixture});return route.abort();}if(opts.images&&/wikimedia\.org/.test(url))return route.fulfill({status:200,contentType:"image/png",body:pixel});return route.abort();});
 return {page,errors,messages,close:()=>context.close()};
}
const ee="#ef-entrance-dialog",em="#ef-museum-dialog",ex="#ef-expedition-dialog";
const ed="#ef-discovery-dialog";
test("mock photograph PNG is decodable by Chromium",async()=>{const x=await newPage(320,400);try{
 const data="data:image/png;base64,"+pixel.toString("base64");
 const size=await x.page.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();return [img.naturalWidth,img.naturalHeight];},data);
 assert.deepEqual(size,[1,1]);
 }finally{await x.close();}});
test("loader adapters work with actual Window timers",async()=>{const x=await newPage(500,400);try{await x.page.goto(origin+"/#himeji");const v=await x.page.evaluate(async()=>{let appended=0;await EarthQuality.libraryLoader(["fixture"],{loaded:()=>appended===1,create:()=>({remove(){}}),append:s=>{appended++;s.onload()},schedule:(fn,ms)=>window.setTimeout(fn,ms),clear:id=>window.clearTimeout(id),timeout:100});return appended;});assert.equal(v,1);}finally{await x.close();}});
const visible=async(p,s)=>{await p.locator(s).waitFor({state:"visible",timeout:10000});};
const wait=async(p,fn)=>p.waitForFunction(fn,null,{timeout:10000});
async function mapReady(x,key){const p=x.page;try{await p.waitForFunction(k=>document.querySelector('#ef-entrance-dialog [data-ee="launch"][data-key="'+k+'"]')?.disabled===false,key,{timeout:20000});}catch(e){const state=await p.evaluate(()=>({library:window.maplibregl?.version||null,phase:document.querySelector("#map")?.dataset.loadPhase,loading:document.querySelector("#loading")?.textContent,canvas:document.querySelectorAll("#map canvas").length,status:document.querySelector("[data-ee-ready]")?.textContent}));console.log("Globe diagnostic:",JSON.stringify(state),JSON.stringify(x.messages.slice(-20)));throw e;}}
test("small, tablet and desktop entrance works when map CDN is blocked",async()=>{for(const [width,height] of [[320,568],[768,1024],[1440,900]]){
 const x=await newPage(width,height);try{const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");await wait(p,()=>document.querySelector("[data-ee-ready]").textContent.includes("準備できませんでした"));
 assert(await p.locator(ee+' [data-ee="launch"][data-key="flight"]').first().isDisabled());assert(await p.locator(ee+' [data-ee="launch"][data-key="museum"]').first().isEnabled());
 const overflow=await p.locator(ee+" .ee-scroll").evaluate(e=>e.scrollWidth-e.clientWidth);assert(overflow<=2,"horizontal overflow "+width+": "+overflow);
 await p.locator(ee+' [data-ee="launch"][data-key="globe"]').first().click();await p.locator(ee).waitFor({state:"hidden"});await visible(p,"#ef-entrance-entry");assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}});
test("deep link opens original description even without map",async()=>{const x=await newPage(768,900);try{const p=x.page;await p.goto(origin+"/#himeji");await visible(p,"#cardView");assert((await p.locator("#cardView h2").textContent()).includes("姫路城"));assert.equal(await p.locator(ee).isVisible(),false);assert.deepEqual(x.errors,[]);}finally{await x.close();}});
test("museum navigation does not select a hidden legacy card; notes, favorites and stamps survive reload",async()=>{const x=await newPage(390,844,{images:true});try{const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="launch"][data-key="museum"]').first().click();await visible(p,em+"[open]");await p.locator(em+' [data-em="card"][data-key="fuji"]').click();await visible(p,em+" [data-em-detail] h2");assert.equal(new URL(p.url()).hash,"");assert(await p.locator(em).isVisible());
 await p.locator(em+' [data-em="favorite"]').click();await p.locator(em+" [data-em-note]").fill("雪の境目を見つけた");await p.locator(em+' [data-em="observe"]').click();await p.locator(em+' [data-em="close"]').click();await p.reload();await p.locator("#ef-museum-entry").click();await p.locator(em+' [data-em="filter"][data-key="favorite"]').click();await p.locator(em+' [data-em="card"][data-key="fuji"]').click();assert.equal(await p.locator(em+" [data-em-note]").inputValue(),"雪の境目を見つけた");assert(await p.locator(em+' [data-em="observe"]').isDisabled());assert.equal(new URL(p.url()).hash,"");assert.deepEqual(x.errors,[]);}finally{await x.close();}});
test("scale quiz and mission progress are connected without WebGL",async()=>{const x=await newPage(768,900);try{const p=x.page;await p.goto(origin);await p.locator(ee+' [data-ee="launch"][data-key="scale"]').click();await visible(p,em+" [data-em-scale]");for(const id of ["h1:2","h2:1"])await p.locator('[data-scale-action="answer"][data-scale-key="'+id+'"]').click();await p.locator('[data-scale-action="group"][data-scale-key="elevation"]').click();await p.locator('[data-scale-action="answer"][data-scale-key="e1:1"]').click();await p.locator('[data-scale-action="back"]').click();await p.locator(em+' [data-em="missions"]').click();await visible(p,ex+"[open]");assert((await p.locator(ex+" .ex-total").textContent()).includes("1 / 16"));assert.equal(new URL(p.url()).hash,"");assert.deepEqual(x.errors,[]);}finally{await x.close();}});
test("entrance preference survives reload and direct entrance stays available",async()=>{const x=await newPage(390,844);try{const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+" [data-ee-pref]").check();await p.locator(ee+' [data-ee="launch"][data-key="globe"]').first().click();await p.evaluate(()=>sessionStorage.clear());await p.reload();await visible(p,"#ef-entrance-entry");assert.equal(await p.locator(ee).isVisible(),false);await p.locator("#ef-entrance-entry").click();await visible(p,ee+"[open]");assert(await p.locator(ee+" [data-ee-pref]").isChecked());assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("local MapLibre can render a minimal globe in software WebGL",async()=>{
 const x=await newPage(640,480,{map:true});try{await x.page.goto(origin+"/__map-probe");try{await x.page.waitForFunction(()=>window.probe?.phase==="ready",null,{timeout:15000});}catch(e){console.log("Minimal globe diagnostic:",JSON.stringify(await x.page.evaluate(()=>window.probe)),JSON.stringify(x.messages.slice(-20)));throw e;}assert.equal(await x.page.locator("#map canvas.maplibregl-canvas").count(),1);assert.deepEqual(x.errors,[]);}finally{await x.close();}
});
test("actual MapLibre globe: flight, pause, museum return, skip and restore",async()=>{
 const x=await newPage(1000,820,{map:true,images:true});try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
 await mapReady(x,"flight");
 assert.equal(await p.locator("#map canvas.maplibregl-canvas").count(),1);
 await p.locator(ee+' [data-ee="launch"][data-key="flight"]').first().click();
 await visible(p,'#ef-root [data-ef-view="lobby"]');
 await p.locator('#ef-root [data-ef="route"][data-ef-key="world"]').click();
 await visible(p,'#ef-root [data-ef-view="flying"]');
 await p.locator('#ef-root [data-ef="pause"]').click();
 assert.equal(await p.locator('#ef-root [data-ef="pause"]').textContent(),"再開");
 await p.locator('#ef-root [data-ef="flight-settings"]').click();await p.locator('#ef-root [data-ef="museum-current"]').click();await visible(p,em+"[open]");
 await p.locator(em+' [data-em="close"]').click();assert.equal(await p.locator('#ef-root [data-ef="pause"]').textContent(),"再開");
 await p.locator('#ef-root [data-ef="next"]').click();
 assert((await p.locator("#ef-root [data-ef-step]").textContent()).startsWith("2 / "));
 await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();await p.locator("#ef-root").waitFor({state:"hidden"});
 assert.equal(await p.locator("#panel").evaluate(e=>e.inert),false);
 assert.equal(await p.locator("#map").evaluate(e=>e.inert),false);
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});
test("actual MapLibre globe: manual pilot arrival records a stamp",async()=>{
 const x=await newPage(900,850,{map:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"pilot");
 await p.locator(ee+' [data-ee="launch"][data-key="pilot"]').click();
 await visible(p,'#ef-root [data-ef-view="free"]');
 const search=p.locator("#ef-root [data-ef-search]");await search.fill("富士山");
 await p.locator('#ef-root [data-ef="pilot-site"][data-ef-key="fuji"]').click();
 await visible(p,'#ef-root [data-ef-view="pilot"]');
 const arrive=p.locator('#ef-root [data-ef="pilot-arrive"]'),forward=p.locator('#ef-root [data-ef="pilot-step"][data-ef-key="forward"]');
 assert(await arrive.isDisabled());
 for(let i=0;i<45&&await arrive.isDisabled();i++){await forward.focus();await p.keyboard.press("ArrowUp");}
 assert(await arrive.isEnabled(),"pilot must reach the destination");
 await arrive.click();await visible(p,'#ef-root [data-ef-view="done"]');
 assert(await p.evaluate(()=>!!JSON.parse(localStorage.getItem("sekaiisan-pilot-stamps-v1")||"{}").fuji));
 await p.locator('#ef-root [data-ef-view="done"] [data-ef="exit"]').click();await p.locator("#ef-root").waitFor({state:"hidden"});assert.equal(await p.locator("#panel").evaluate(e=>e.inert),false);assert.equal(await p.locator("#map").evaluate(e=>e.inert),false);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});

test("real video decoder plays muted documentary fixture and releases it when skipping",async()=>{
 const x=await newPage(1000,820,{map:true,images:true,films:true,motion:true});
 try{const p=x.page;await p.goto(origin);await mapReady(x,"flight");await p.locator(ee+' [data-ee="launch"][data-key="flight"]').first().click();
 await p.locator('#ef-root [data-ef="film-tour"]').click();
 await p.waitForFunction(()=>document.querySelector("#ef-root")?.classList.contains("ef-film-active"),null,{timeout:35000});
 const video=p.locator("[data-ef-film-layer] video");
 assert(await video.evaluate(v=>v.muted&&v.playsInline&&v.readyState>=2&&v.videoWidth===64));
 assert((await p.locator("[data-ef-film-credit]").textContent()).includes("Nesnad"));
 await p.locator('#ef-root [data-ef="pause"]').click();assert(await video.evaluate(v=>v.paused));
 await p.locator('#ef-root [data-ef="next"]').click();
 assert.equal(await video.count(),0);assert((await p.locator("[data-ef-step]").textContent()).startsWith("2 / "));
 await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();
 assert.equal(await p.locator("[data-ef-film-layer] video").count(),0);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});
test("video failure falls back to photo and reduced motion disables cinema",async()=>{
 const x=await newPage(1000,820,{map:true,images:true,motion:true});
 try{const p=x.page;await p.goto(origin);await mapReady(x,"flight");await p.locator(ee+' [data-ee="launch"][data-key="flight"]').first().click();await p.locator('#ef-root [data-ef="film-tour"]').click();
 await p.waitForFunction(()=>document.querySelector("#ef-root")?.classList.contains("ef-photo-active"),null,{timeout:35000});
 assert.equal(await p.locator("[data-ef-film-credit]").isVisible(),false);
 await p.locator('#ef-root [data-ef-view="flying"] [data-ef="gentle"]').click();
 assert(await p.locator('#ef-root [data-ef-view="flying"] [data-ef="film"]').isDisabled());
 assert.equal(await p.locator("[data-ef-film-layer] video").count(),0);
 await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});

// Hold delivery of a real decoded frame without replacing the media decoder.
// The cancelled callbacks can still be delivered deliberately to exercise races.
async function holdFirstVideoFrame(p){
 await p.addInitScript(()=>{
  const request=HTMLVideoElement.prototype.requestVideoFrameCallback,cancel=HTMLVideoElement.prototype.cancelVideoFrameCallback;
  const frames=[];window.__heldFilmFrames=frames;
  HTMLVideoElement.prototype.requestVideoFrameCallback=function(callback){
   const frame={video:this,callback,id:0,args:null,cancelled:false,delivered:false};
   frame.id=request.call(this,(...args)=>{frame.args=args;});frames.push(frame);return frame.id;
  };
  HTMLVideoElement.prototype.cancelVideoFrameCallback=function(id){
   for(const frame of frames)if(frame.video===this&&frame.id===id)frame.cancelled=true;
   return cancel.call(this,id);
  };
  window.__deliverFilmFrames=stale=>{
   let delivered=0;
   for(const frame of frames)if(frame.args&&!frame.delivered&&(stale||!frame.cancelled)){
    frame.delivered=true;frame.callback(...frame.args);delivered++;
   }
   return delivered;
  };
 });
}
test("scenery handoff reveals a real first frame over its decoded photograph without replaying the arrival",async()=>{
 const captures=[];
 for(const [tag,width,height] of [["phone",390,844],["desktop",1440,900]]){const x=await newPage(width,height,{map:true,images:true,films:true,motion:true});try{
  const p=x.page;await holdFirstVideoFrame(p);await p.goto(origin);await mapReady(x,"cinema");
  const flight=p.locator("#ef-root"),reveal=flight.locator("[data-ef-scenery-reveal]");
  await p.locator(ee+' [data-key="cinema"]').click();assert.equal(await flight.getAttribute("data-scenery"),"map");assert.equal(await reveal.isVisible(),false);
  await flight.locator('[data-ef="arrive-view"]').click();
  await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="photo"&&window.__heldFilmFrames.some(f=>f.args&&!f.cancelled));
  const before=await p.evaluate(()=>{
   const root=document.querySelector("#ef-root"),layer=root.querySelector("[data-ef-film-layer]"),video=layer.querySelector("video"),reveal=root.querySelector("[data-ef-scenery-reveal]");
   window.__handoffVideo=video;window.__handoffAnimations=reveal.getAnimations({subtree:true});
   return {scenery:root.dataset.scenery,film:root.classList.contains("ef-film-active"),opacity:getComputedStyle(layer).opacity,ready:video.readyState>=2&&video.videoWidth===64,photo:root.querySelector("[data-ef-scene] img")?.naturalWidth,reveal:!reveal.hidden,aria:reveal.getAttribute("aria-hidden"),animations:window.__handoffAnimations.length};
  });
  assert.deepEqual({...before,animations:undefined},{scenery:"photo",film:false,opacity:"0",ready:true,photo:1,reveal:true,aria:"true",animations:undefined});assert(before.animations>0);
  assert.equal(await p.evaluate(()=>window.__deliverFilmFrames(false)),1);
  await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="film");
  await flight.locator('[data-ef="pause"]').click();
  const after=await p.evaluate(()=>{
   const root=document.querySelector("#ef-root"),video=root.querySelector("[data-ef-film-layer] video"),reveal=root.querySelector("[data-ef-scenery-reveal]"),animations=reveal.getAnimations({subtree:true});
   return {sameVideo:video===window.__handoffVideo,paused:video.paused,muted:video.muted,fit:getComputedStyle(video).objectFit,photoUnderneath:!root.querySelector("[data-ef-scene]").hidden,sameReveal:window.__handoffAnimations.every(a=>animations.includes(a)),revealPaused:getComputedStyle(reveal).animationPlayState==="paused",credit:root.querySelector("[data-ef-film-credit]").textContent,overflow:document.documentElement.scrollWidth>innerWidth+2};
  });
  assert(after.sameVideo&&after.paused&&after.muted&&after.photoUnderneath&&after.sameReveal&&after.revealPaused);assert.equal(after.fit,"contain");assert(after.credit.includes("Nesnad"));assert.equal(after.overflow,false);
  await flight.locator('[data-ef="pause"]').click();assert.equal(await flight.locator("[data-ef-observation]").textContent(),require("./cinema.js").FILMS.fuji.caption);await flight.locator('[data-ef="pause"]').click();
  if(process.env.PARK_TRANSITION_CAPTURE_DIR){
   const dir=path.resolve(process.env.PARK_TRANSITION_CAPTURE_DIR);fs.mkdirSync(dir,{recursive:true});const filename=tag+"-first-frame-handoff.png";
   await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:path.join(dir,filename),animations:"allow",caret:"hide"});captures.push({filename,width,height,scenery:"film",paused:true});
  }
  await flight.locator('[data-ef="next"]').click();assert.equal(await flight.getAttribute("data-scenery"),"map");assert.equal(await reveal.isVisible(),false);assert.equal(await flight.locator("video").count(),0);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}
 if(captures.length)fs.writeFileSync(path.join(path.resolve(process.env.PARK_TRANSITION_CAPTURE_DIR),"manifest.json"),JSON.stringify({kind:"development first-frame transition review",media:"real browser decoder with a synthetic 64x36 WebM and 1x1 photograph fixture; external scenery and map tiles blocked",publicationReady:false,captures},null,2)+"\n");
});
test("scenery handoff ignores paused and skipped first-frame callbacks and resumes only the current video",async()=>{
 const x=await newPage(1000,820,{map:true,images:true,films:true,motion:true});try{
  const p=x.page;await holdFirstVideoFrame(p);await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();
  const flight=p.locator("#ef-root"),pause=flight.locator('[data-ef="pause"]'),reveal=flight.locator("[data-ef-scenery-reveal]");
  const saved=await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1"));
  await flight.locator('[data-ef="arrive-view"]').click();await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="photo"&&window.__heldFilmFrames.some(f=>f.args&&!f.cancelled));
  await pause.click();assert.equal(await pause.textContent(),"再開");assert((await p.evaluate(()=>window.__heldFilmFrames.filter(f=>f.cancelled).length))>=1);
  assert.equal(await p.evaluate(()=>window.__deliverFilmFrames(true)),1);assert.equal(await flight.getAttribute("data-scenery"),"photo");assert.equal(await flight.locator("[data-ef-film-credit]").isVisible(),false);
  await pause.click();await p.waitForFunction(()=>window.__heldFilmFrames.some(f=>f.args&&!f.cancelled&&!f.delivered));
  await flight.locator('[data-ef="next"]').click();assert.equal(await flight.locator("[data-ef-step]").textContent(),"2 / 3");
  assert((await p.evaluate(()=>window.__deliverFilmFrames(true)))>=1);assert.equal(await flight.getAttribute("data-scenery"),"map");assert.equal(await flight.locator("video").count(),0);assert.equal(await reveal.isVisible(),false);
  await flight.locator('[data-ef="arrive-view"]').click();await p.waitForFunction(()=>window.__heldFilmFrames.some(f=>f.args&&!f.cancelled&&!f.delivered));
  await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert((await p.evaluate(()=>window.__deliverFilmFrames(true)))>=1);
  assert.equal(await flight.isVisible(),false);assert.equal(await flight.locator("video").count(),0);assert.equal(await reveal.isVisible(),false);assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1")),saved);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});
test("scenery handoff keeps the globe until photograph decoding completes and reuses that image after pause",async()=>{
 const x=await newPage(390,844,{map:true,images:true,motion:true});try{
  const p=x.page;await p.addInitScript(()=>{
   const decode=HTMLImageElement.prototype.decode;window.__heldSceneDecodes=[];
   HTMLImageElement.prototype.decode=function(){
    const decoded=decode.call(this);
    if(!this.isConnected&&this.src===window.EarthFlight?.SCENES?.fuji?.src)return decoded.then(()=>new Promise(resolve=>window.__heldSceneDecodes.push({image:this,resolve})));
    return decoded;
   };
  });
  await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();
  const flight=p.locator("#ef-root"),pause=flight.locator('[data-ef="pause"]'),reveal=flight.locator("[data-ef-scenery-reveal]");
  await p.waitForFunction(()=>window.__heldSceneDecodes.length>0);await flight.locator('[data-ef="arrive-view"]').click();
  assert.equal(await flight.getAttribute("data-scenery"),"map");assert.equal(await flight.locator("[data-ef-scene] img").count(),0);assert.equal(await reveal.isVisible(),false);
  await pause.click();await p.evaluate(async()=>{for(const item of window.__heldSceneDecodes)item.resolve();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  assert.equal(await flight.getAttribute("data-scenery"),"map");assert.equal(await flight.locator("[data-ef-scene] img").count(),0);
  await pause.click();await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="photo");
  assert.equal(await p.evaluate(()=>window.__heldSceneDecodes[0].image===document.querySelector("[data-ef-scene] img")),true);assert.equal(await reveal.getAttribute("aria-hidden"),"true");
  await flight.locator('[data-ef-view="flying"] [data-ef="gentle"]').click();assert.equal(await reveal.isVisible(),false);assert.equal(await flight.getAttribute("data-scenery"),"photo");assert.equal(await flight.locator("video").count(),0);
  await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.equal(await reveal.isVisible(),false);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});
test("scenery handoff preserves paused explanations after image opt-out and clears its reveal on lobby return",async()=>{
 const x=await newPage(1000,820,{map:true,images:true,films:true,motion:true});try{
  const p=x.page;await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();
  const flight=p.locator("#ef-root"),pause=flight.locator('[data-ef="pause"]'),reveal=flight.locator("[data-ef-scenery-reveal]"),settings=flight.locator("[data-ef-flight-settings]"),toggle=flight.locator('[data-ef="flight-settings"]');
  const saved=await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1"));
  await flight.locator('[data-ef="arrive-view"]').click();await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="film");
  const replay=await p.evaluate(()=>new Promise((resolve,reject)=>{
   const root=document.querySelector("#ef-root"),oldReveal=root.querySelector("[data-ef-scenery-reveal]"),oldAnimation=oldReveal.getAnimations()[0];let timer;
   const observer=new MutationObserver(check);
   function finish(value){observer.disconnect();clearTimeout(timer);resolve(value);}
   function check(){
    const reveal=root.querySelector("[data-ef-scenery-reveal]");if(reveal===oldReveal||reveal.hidden)return;
    const animation=reveal.getAnimations()[0];if(!animation)return;
    finish({newAnimation:animation!==oldAnimation,time:Number(animation.currentTime)||0,name:animation.animationName});
   }
   observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
   timer=setTimeout(()=>{observer.disconnect();reject(Error("Replay did not start a fresh arrival animation"));},5000);
   root.querySelector('[data-ef="replay-view"]').click();check();
  }));
  assert(replay.newAnimation&&replay.time>=0&&replay.time<100);assert.equal(replay.name,"ef-scenery-open");await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="film");
  await toggle.click();await flight.locator('[data-ef="museum-current"]').click();await visible(p,em+"[open]");
  await p.locator(em+' [data-em="photo"]').click();assert.equal(await p.locator(em+' [data-em="photo"]').getAttribute("aria-pressed"),"false");await p.locator(em+' [data-em="close"]').click();
  assert.equal(await pause.textContent(),"再開");assert.equal(await flight.evaluate(n=>n.classList.contains("ef-scene-paused")),true);assert.equal(await flight.getAttribute("data-scenery"),"map");
  assert.equal(await flight.locator("[data-ef-scene] img,[data-ef-film-layer] video").count(),0);assert.equal(await reveal.isVisible(),false);assert(await flight.locator("[data-ef-observation]").isVisible());assert((await flight.locator("[data-ef-observation]").textContent()).trim().length>0);
  await pause.click();assert.equal(await pause.textContent(),"一時停止");assert.equal(await flight.getAttribute("data-scenery"),"map");await flight.locator('[data-ef="next"]').click();assert.equal(await flight.locator("[data-ef-step]").textContent(),"2 / 3");assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1")),saved);
  await toggle.click();await flight.locator('[data-ef="museum-current"]').click();await p.locator(em+' [data-em="photo"]').click();assert.equal(await p.locator(em+' [data-em="photo"]').getAttribute("aria-pressed"),"true");await p.locator(em+' [data-em="close"]').click();
  await flight.locator('[data-ef="arrive-view"]').click();await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="film");assert(await reveal.isVisible());
  if(!await settings.isVisible())await toggle.click();await flight.locator('[data-ef-view="flying"] [data-ef="lobby"]').click();
  assert(await flight.locator('[data-ef-view="lobby"]').isVisible());assert.equal(await reveal.isVisible(),false);assert.equal(await flight.getAttribute("data-scenery"),"map");assert.equal(await flight.locator("[data-ef-scene] img,[data-ef-film-layer] video").count(),0);assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1")),saved);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});

test("observation view preserves decoded media, playback position and current documentary sources",async()=>{
 const x=await newPage(1000,820,{map:true,images:true,films:true,motion:true});try{
  const p=x.page;await holdFirstVideoFrame(p);let mediaRequests=0;p.on("request",r=>{if(/\.vp9\.webm$/.test(r.url()))mediaRequests++;});
  await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();
  const flight=p.locator("#ef-root"),wide=flight.locator('[data-ef="wide"]'),info=flight.locator('[data-ef="observe-info"]'),panel=flight.locator("#ef-observe-panel"),bar=flight.locator("[data-ef-observe-bar]"),pause=flight.locator('[data-ef="pause"]');
  await flight.locator('[data-ef="arrive-view"]').click();await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="photo"&&window.__heldFilmFrames.some(f=>f.args&&!f.cancelled));
  // The fixture is only two seconds long: open and focus in one task while its decoded frame is held.
  assert(await p.evaluate(()=>{const root=document.querySelector("#ef-root");root.querySelector('[data-ef="wide"]').click();root.querySelector('[data-ef="observe-info"]').click();const source=root.querySelector("[data-ef-photo-credit] a");source.focus();return source===document.activeElement&&!root.querySelector("#ef-observe-panel").hidden&&root.querySelector("[data-ef-observe-state]").textContent.includes("写真");}));
  assert.equal(await p.evaluate(()=>window.__deliverFilmFrames(false)),1);await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="film");
  assert(await panel.locator("[data-ef-film-credit] a").first().evaluate(n=>n===document.activeElement));assert((await bar.locator("[data-ef-observe-state]").textContent()).includes(require("./cinema.js").FILMS.fuji.kind));
  const unchanged=await p.evaluate(()=>{
   const root=document.querySelector("#ef-root"),v=root.querySelector("video"),image=root.querySelector("[data-ef-scene] img"),before={time:v.currentTime,paused:v.paused,step:root.querySelector("[data-ef-step]").textContent};
   root.querySelector('[data-ef="observe-close"]').click();root.querySelector('[data-ef="wide"]').click();
   root.querySelector('[data-ef="wide"]').click();root.querySelector('[data-ef="observe-info"]').click();root.querySelector('[data-ef="observe-close"]').click();root.querySelector('[data-ef="wide"]').click();
   return {sameVideo:v===root.querySelector("video"),sameImage:image===root.querySelector("[data-ef-scene] img"),time:v.currentTime>=before.time,paused:v.paused===before.paused,step:root.querySelector("[data-ef-step]").textContent===before.step};
  });
  assert(Object.values(unchanged).every(Boolean));await pause.click();
  const before=await p.evaluate(()=>{window.__observeVideo=document.querySelector("#ef-root video");window.__observeImage=document.querySelector("[data-ef-scene] img");return {time:window.__observeVideo.currentTime,storage:JSON.stringify(Object.entries(localStorage).sort())};}),requests=mediaRequests;
  await wide.click();assert.equal(await wide.textContent(),"通常表示へ");assert(await bar.isVisible());assert.equal(await flight.locator(".ef-hud").isVisible(),false);assert.equal(await panel.isVisible(),false);
  assert((await bar.locator("[data-ef-observe-name]").textContent()).includes("富士山"));assert((await bar.locator("[data-ef-observe-state]").textContent()).includes("一時停止中"));
  await info.click();assert.equal(await info.getAttribute("aria-controls"),"ef-observe-panel");assert.equal(await info.getAttribute("aria-expanded"),"true");assert(await panel.isVisible());
  assert.equal(await panel.locator("[data-ef-observation]").textContent(),require("./cinema.js").FILMS.fuji.caption);assert(await panel.locator("[data-ef-attraction]").isVisible());
  assert.equal(await panel.locator("[data-ef-film-credit] a").first().getAttribute("href"),require("./cinema.js").FILMS.fuji.source);assert((await panel.locator("[data-ef-film-credit]").textContent()).includes("Nesnad"));assert.equal(await panel.locator("[data-ef-photo-credit]").isVisible(),false);
  await panel.locator('[data-ef="observe-close"]').click();assert.equal(await panel.isVisible(),false);assert.equal(await info.getAttribute("aria-expanded"),"false");assert(await info.evaluate(n=>n===document.activeElement));
  await wide.click();assert.equal(await bar.isVisible(),false);assert(await panel.isVisible());assert(await flight.locator(".ef-hud").isVisible());
  const after=await p.evaluate(()=>({time:window.__observeVideo.currentTime,sameVideo:window.__observeVideo===document.querySelector("#ef-root video"),sameImage:window.__observeImage===document.querySelector("[data-ef-scene] img"),paused:window.__observeVideo.paused,storage:JSON.stringify(Object.entries(localStorage).sort())}));
  assert(after.sameVideo&&after.sameImage&&after.paused);assert(Math.abs(after.time-before.time)<.001);assert.equal(after.storage,before.storage);assert.equal(mediaRequests,requests);assert.equal(await pause.textContent(),"再開");
  await wide.click();await info.click();await panel.locator("[data-ef-film-credit] a").first().focus();await p.evaluate(()=>window.__observeVideo.dispatchEvent(new Event("error")));await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="photo");
  assert(await panel.locator("[data-ef-photo-credit] a").first().evaluate(n=>n===document.activeElement));assert.equal(await panel.locator("[data-ef-film-credit]").isVisible(),false);assert((await bar.locator("[data-ef-observe-state]").textContent()).includes("写真"));assert(await p.evaluate(()=>window.__observeImage===document.querySelector("[data-ef-scene] img")));assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),before.storage);assert.equal(await pause.textContent(),"再開");assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});

test("observation view supports keyboard disclosure, exclusive settings and clean replay or route changes",async()=>{
 const x=await newPage(1000,820,{map:true,images:true,motion:true});try{
  const p=x.page;await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();
  const flight=p.locator("#ef-root"),wide=flight.locator('[data-ef="wide"]'),info=flight.locator('[data-ef="observe-info"]'),panel=flight.locator("#ef-observe-panel"),bar=flight.locator("[data-ef-observe-bar]"),pause=flight.locator('[data-ef="pause"]'),settings=flight.locator("[data-ef-flight-settings]"),settingsToggle=flight.locator('[data-ef="flight-settings"]');
  await pause.click();const saved=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));await wide.click();await info.focus();await p.keyboard.press("Enter");
  assert(await panel.isVisible());assert.equal(await info.getAttribute("aria-expanded"),"true");assert.equal(await panel.locator("[data-ef-observation]").isVisible(),false);assert.equal(await panel.locator("[data-ef-story]").isVisible(),false);assert.equal(await panel.locator("[data-ef-photo-credit]").isVisible(),false);
  await panel.locator('[data-ef="observe-close"]').focus();await p.keyboard.press("Escape");assert.equal(await panel.isVisible(),false);assert(await flight.isVisible());assert(await info.evaluate(n=>n===document.activeElement));assert.equal(await pause.textContent(),"再開");
  await info.click();await settingsToggle.click();assert(await settings.isVisible());assert.equal(await panel.isVisible(),false);assert.equal(await info.getAttribute("aria-expanded"),"false");
  await info.click();assert(await panel.isVisible());assert.equal(await settings.isVisible(),false);assert.equal(await settingsToggle.getAttribute("aria-expanded"),"false");
  await panel.locator('[data-ef="observe-close"]').click();await flight.locator('[data-ef="arrive-view"]').click();await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="photo");await pause.click();
  assert((await bar.locator("[data-ef-observe-state]").textContent()).includes("写真"));await info.click();assert(await panel.locator("[data-ef-observation]").isVisible());
  await flight.locator('[data-ef="replay-view"]').click();assert.equal(await info.getAttribute("aria-expanded"),"false");assert.equal(await panel.isVisible(),false);assert(await bar.isVisible());assert.equal(await wide.getAttribute("aria-pressed"),"true");
  await pause.click();await info.click();await flight.locator('[data-ef="next"]').click();assert.equal(await panel.isVisible(),false);assert.equal(await info.getAttribute("aria-expanded"),"false");assert.equal(await wide.getAttribute("aria-pressed"),"true");
  assert((await bar.locator("[data-ef-observe-name]").textContent()).includes("イグアス"));assert((await bar.locator("[data-ef-observe-state]").textContent()).includes("2 / 3"));
  await pause.click();await info.click();assert.equal(await panel.locator("[data-ef-observation]").isVisible(),false);assert.equal(await panel.locator("[data-ef-photo-credit]").isVisible(),false);assert.equal(await panel.locator("[data-ef-film-credit]").isVisible(),false);
  await settingsToggle.click();await flight.locator('[data-ef-view="flying"] [data-ef="lobby"]').click();assert(await flight.locator('[data-ef-view="lobby"]').isVisible());assert.equal(await bar.isVisible(),false);assert.equal(await flight.evaluate(n=>n.classList.contains("ef-observe-open")||n.classList.contains("ef-wide")),false);
  assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),saved);await p.keyboard.press("Escape");assert.equal(await flight.isVisible(),false);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});

test("observation view remains readable across screen sizes and keeps image-off explanations available",async()=>{
 const captures=[];
 for(const [tag,width,height] of [["small",320,568],["phone",390,844],["landscape",844,390],["desktop",1440,900],["classroom",1920,1080]]){const x=await newPage(width,height,{map:true,images:true});try{
  const p=x.page;await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="photo");
  const flight=p.locator("#ef-root"),wide=flight.locator('[data-ef="wide"]'),info=flight.locator('[data-ef="observe-info"]'),panel=flight.locator("#ef-observe-panel"),bar=flight.locator("[data-ef-observe-bar]"),pause=flight.locator('[data-ef="pause"]'),dock=flight.locator(".ef-controls");
  await pause.click();await wide.click();const before=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
  const inside=async(locator,label,minHeight=0)=>{const b=await locator.boundingBox();assert(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1&&b.height>=minHeight,label+" outside "+width+"×"+height+": "+JSON.stringify(b));return b;};
  const barBox=await inside(bar,"summary");await inside(info,"source trigger",48);for(const b of await dock.locator(".ef-primary-controls button:visible").all())await inside(b,"primary action",48);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
  const capture=async state=>{if(!process.env.PARK_OBSERVE_CAPTURE_DIR||tag==="small"||tag==="classroom")return;const dir=path.resolve(process.env.PARK_OBSERVE_CAPTURE_DIR);fs.mkdirSync(dir,{recursive:true});const filename=tag+"-observation-"+state+".png";await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:path.join(dir,filename),animations:"allow",caret:"hide"});captures.push({filename,width,height,state,paused:true});};
  await capture("closed");await info.click();const panelBox=await inside(panel,"observation panel"),dockBox=await dock.boundingBox();assert(panelBox.y>=barBox.y+barBox.height-2,"panel overlaps summary at "+width);assert(panelBox.y+panelBox.height<=dockBox.y+2,"panel overlaps dock at "+width);
  if(tag==="classroom"){assert((await info.boundingBox()).height>=60);assert(await panel.locator("h2").evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=36));assert(await panel.locator("[data-ef-observation]").evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=20));}
  await inside(panel.locator('[data-ef="observe-close"]'),"close action",48);assert(await panel.locator("[data-ef-observation]").isVisible());assert.equal(await panel.evaluate(n=>n.scrollWidth>n.clientWidth+2),false);
  await panel.locator("[data-ef-photo-credit] a").last().scrollIntoViewIfNeeded();await inside(panel.locator('[data-ef="observe-close"]'),"sticky close action",48);await capture("open");
  await flight.locator('[data-ef="flight-settings"]').click();await flight.locator('[data-ef="museum-current"]').click();await p.locator(em+' [data-em="photo"]').click();await p.locator(em+' [data-em="close"]').click();
  assert.equal(await pause.textContent(),"再開");assert((await bar.locator("[data-ef-observe-state]").textContent()).includes("地球儀"));await info.click();assert(await panel.locator("[data-ef-observation]").isVisible());assert.equal(await panel.locator("[data-ef-photo-credit]").isVisible(),false);assert.equal(await flight.locator("[data-ef-scene] img,video").count(),0);
  assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),before);await panel.locator('[data-ef="observe-close"]').click();await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.equal(await bar.isVisible(),false);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}
 if(captures.length)fs.writeFileSync(path.join(path.resolve(process.env.PARK_OBSERVE_CAPTURE_DIR),"manifest.json"),JSON.stringify({kind:"development observation view review",media:"local MapLibre with a synthetic 1x1 photograph; external scenery and map tiles blocked; reduced motion",publicationReady:false,captures},null,2)+"\n");
});

test("compact flight controls keep primary actions visible and settings optional across screen orientations",async()=>{for(const [width,height] of [[320,740],[844,390],[1024,820]]){const x=await newPage(width,height,{map:true,images:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();
 const root=p.locator("#ef-root"),dock=root.locator(".ef-controls"),primary=dock.locator(".ef-primary-controls"),settings=dock.locator("[data-ef-flight-settings]"),toggle=dock.locator('[data-ef="flight-settings"]');
 await root.locator('[data-ef="pause"]').click();const step=await root.locator("[data-ef-step]").textContent(),before=await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1"));
 assert.equal(await settings.isVisible(),false);assert.equal(await toggle.getAttribute("aria-expanded"),"false");
 for(const button of await primary.locator("button:visible").all()){const b=await button.boundingBox();assert(b.height>=48&&b.x>=-1&&b.x+b.width<=width+1&&b.y>=0&&b.y+b.height<=height); }
 assert(await dock.evaluate(n=>n.scrollWidth<=n.clientWidth+2));assert(await primary.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await toggle.click();assert(await settings.isVisible());assert.equal(await toggle.getAttribute("aria-expanded"),"true");assert.equal(await settings.locator("button").count(),7);assert(await settings.locator('[data-ef="immersive"]').isVisible());assert(await settings.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 const b=await settings.boundingBox();assert(b.y>=0&&b.x>=0&&b.x+b.width<=width+1&&b.y+b.height<=height);
 await root.locator('[data-ef="wide"]').click();assert.equal(await settings.isVisible(),false);assert.equal(await root.locator('[data-ef="wide"]').getAttribute("aria-pressed"),"true");assert.equal(await root.locator("[data-ef-step]").textContent(),step);assert.equal(await root.locator('[data-ef="pause"]').textContent(),"再開");
 await root.locator('[data-ef="wide"]').click();await toggle.click();await root.locator('[data-ef="next"]').click();assert.equal(await settings.isVisible(),false);assert.equal(await root.locator("[data-ef-step]").textContent(),"2 / 3");assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1")),before);
 await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.equal(await root.isVisible(),false);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}});

test("featured cinema begins directly from the entrance and respects reduced motion",async()=>{const x=await newPage(390,844,{map:true});try{const p=x.page;await p.goto(origin);await mapReady(x,"cinema");const button=p.locator(ee+' [data-key="cinema"]');const rect=await button.boundingBox();assert(rect.height>=48&&rect.y>=0&&rect.y+rect.height<=844);await button.click();await visible(p,'#ef-root [data-ef-view="flying"]');assert((await p.locator("[data-ef-course]").textContent()).includes("絶景シネマ"));assert((await p.locator("[data-ef-step]").textContent()).includes("1 / 3"));assert(await p.locator('#ef-root [data-ef-view="flying"] [data-ef="film"]').isDisabled());await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.equal(await p.locator("#ef-root").isVisible(),false);assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("feature tour shows the next stop, replays viewing only after arrival, and preserves the stop number",async()=>{const x=await newPage(390,844,{map:true,images:true});try{const p=x.page;await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();const replay=p.locator('#ef-root [data-ef="replay-view"]');await replay.waitFor({state:"visible"});await p.waitForFunction(()=>!document.querySelector('#ef-root [data-ef="replay-view"]').disabled);const before=await p.locator("[data-ef-step]").textContent();assert.equal(before,"1 / 3");assert((await p.locator("[data-ef-leg-next]").textContent()).includes("イグアス"));assert((await p.locator("[data-ef-leg-next]").textContent()).includes("km"));await p.locator('#ef-root [data-ef="pause"]').click();await replay.click();assert.equal(await p.locator("[data-ef-step]").textContent(),before);assert.equal(await p.locator('#ef-root [data-ef="pause"]').textContent(),"一時停止");await p.locator('#ef-root [data-ef="next"]').click();assert.equal(await p.locator("[data-ef-step]").textContent(),"2 / 3");assert((await p.locator("[data-ef-leg-current]").textContent()).includes("km"));assert((await p.locator("[data-ef-leg-next]").textContent()).includes("ヨセミテ"));await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("custom itinerary is keyboard-editable, persists order and starts a globe flight",async()=>{const x=await newPage(390,844,{map:true,images:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"tour");await p.locator(ee+' [data-key="tour"]').click();
 const free=p.locator('#ef-root [data-ef-view="free"]'),search=free.locator('[data-ef-search]'),start=free.locator('[data-ef="tour-start"]');
 assert(await start.isDisabled());await search.fill("富士山");await free.locator('[data-ef="tour-toggle"][data-ef-key="fuji"]').click();assert(await start.isDisabled());assert.equal(await p.evaluate(()=>document.activeElement.dataset.efKey),"fuji");assert.deepEqual(x.errors,[]);
 await search.fill("姫路城");await free.locator('[data-ef="tour-toggle"][data-ef-key="himeji"]').click();assert(await start.isEnabled());
 await free.locator('[data-ef="tour-up"][data-ef-key="himeji"]').focus();await p.keyboard.press("Enter");
 assert.equal(await free.locator(".ef-tour-stop-main strong").first().textContent(),"姫路城");
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-my-tour-v1")).keys),["himeji","fuji"]);
 assert.equal(await free.evaluate(e=>e.scrollWidth-e.clientWidth)<=2,true);
 const downloadPromise=p.waitForEvent("download");await free.locator('[data-ef="tour-export"]').click();const download=await downloadPromise;assert.equal(download.suggestedFilename(),"my-world-heritage-tour.txt");
 await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();
 await p.reload();if(!await p.locator(ee).isVisible())await p.locator("#ef-entrance-entry").click();await mapReady(x,"tour");await p.locator(ee+' [data-key="tour"]').click();
 assert.equal(await free.locator(".ef-tour-stop-main strong").first().textContent(),"姫路城");
 await start.click();assert.equal(await p.locator("[data-ef-step]").textContent(),"1 / 2");assert.equal(await p.locator("[data-ef-name]").textContent(),"姫路城");
 assert((await p.locator("[data-ef-leg-next]").textContent()).includes("富士山"));await p.locator('#ef-root [data-ef="next"]').click();
 assert.equal(await p.locator("[data-ef-name]").textContent(),"富士山");await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("grade recommendations are optional, usable without WebGL and persist only learning settings",async()=>{const x=await newPage(320,568);try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");const entry=p.locator(ee+' [data-ee="study-open"]');const rect=await entry.boundingBox();assert(rect.height>=48&&rect.y>=0&&rect.y+rect.height<=568);await entry.click();
 const nav=p.locator(ee+" [data-ee-study]");await nav.locator('[data-ee="study-grade"][data-key="g6"]').click();
 assert((await nav.locator("[data-ee-study-heading]").textContent()).includes("小6"));assert(await nav.locator('[data-ee="study-start"][data-key="castle"]').isEnabled());assert(await nav.locator('[data-ee="study-start"][data-key="history"]').isDisabled());
 assert.equal(await nav.locator("[data-ee-recommended]").count(),1);assert.equal(await nav.locator("[data-ee-recommended]").getAttribute("data-key"),"castle");await nav.locator('[data-ee="study-start"][data-key="castle"]').click();await visible(p,em+"[open]");assert((await p.locator(em+" [data-em-detail] h2").textContent()).includes("姫路城"));await p.locator(em+' [data-em="close"]').click();
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-study-nav-v1"))),{version:1,grade:"g6",last:"castle"});
 await p.reload();await visible(p,"#ef-entrance-entry");if(!await p.locator(ee).isVisible())await p.locator("#ef-entrance-entry").click();
 assert((await entry.textContent()).includes("小6"));assert(await p.locator(ee+' [data-ee="study-resume"]').isEnabled());await entry.click();
 await nav.locator('[data-ee="study-grade"][data-key="g1"]').click();assert.equal(await nav.locator('[data-ee="study-start"][data-key="history"]').count(),0);
 await nav.locator('[data-ee="study-clear"]').click();assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-study-nav-v1"))),{version:1,grade:null,last:null});await nav.locator('[data-ee="study-back"]').click();assert(await p.locator(ee+' [data-key="museum"]').first().isVisible());assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("grade four recommended Japan route starts without extra course selection",async()=>{const x=await newPage(768,900,{map:true});try{const p=x.page;await p.goto(origin);await mapReady(x,"flight");await p.locator(ee+' [data-ee="study-open"]').click();await p.locator(ee+' [data-ee="study-grade"][data-key="g4"]').click();await p.locator(ee+' [data-ee="study-start"][data-key="japan"]').click();await visible(p,'#ef-root [data-ef-view="flying"]');assert((await p.locator("[data-ef-course]").textContent()).includes("日本の空の旅"));await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("expanded documentary tour has four stops while featured entry remains three",async()=>{const x=await newPage(1000,820,{map:true,images:true,motion:true});try{const p=x.page;await p.goto(origin);await mapReady(x,"flight");await p.locator(ee+' [data-key="flight"]').first().click();await p.locator('#ef-root [data-ef="film-tour"]').click();assert.equal(await p.locator("[data-ef-step]").textContent(),"1 / 4");for(let i=0;i<3;i++)await p.locator('#ef-root [data-ef="next"]').click();assert.equal(await p.locator("[data-ef-step]").textContent(),"4 / 4");assert.equal(await p.locator("[data-ef-name]").textContent(),"グランド・キャニオン国立公園");await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("story adventure shows chapter prompts and reflection without a new passport route",async()=>{const x=await newPage(768,900,{map:true,images:true});try{const p=x.page;await p.goto(origin);await mapReady(x,"flight");await p.locator(ee+' [data-key="flight"]').first().click();await p.locator('#ef-root [data-ef="story-route"][data-ef-key="nature-water"]').click();assert((await p.locator("[data-ef-course]").textContent()).includes("水がつくる"));await visible(p,"[data-ef-story]");assert((await p.locator("[data-ef-story]").textContent()).includes("第1章"));await p.locator('#ef-root [data-ef="next"]').click();await visible(p,"[data-ef-story]");assert((await p.locator("[data-ef-story]").textContent()).includes("第2章"));await p.locator('#ef-root [data-ef="next"]').click();await p.locator('#ef-root [data-ef="next"]').click();await visible(p,"[data-ef-story-result]");assert((await p.locator("[data-ef-story-result]").textContent()).includes("旅のふり返り"));assert.equal(await p.locator("[data-ef-story-note]").count(),3);await p.locator("[data-ef-story-note]").first().fill("滝の幅に注目した");const downloaded=p.waitForEvent("download");await p.locator('[data-ef="story-export"]').click();const file=await downloaded;assert.equal(file.suggestedFilename(),"earth-story-report.txt");const report=fs.readFileSync(await file.path(),"utf8");assert(report.includes("滝の幅に注目した"));assert(report.includes("観賞：未完了"));assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("grade five starts story without losing previously selected learning settings",async()=>{const x=await newPage(768,900,{map:true});try{const p=x.page;await p.goto(origin);await mapReady(x,"flight");await p.locator(ee+' [data-ee="study-open"]').click();await p.locator(ee+' [data-ee="study-grade"][data-key="g5"]').click();await p.locator(ee+' [data-ee="study-start"][data-key="story-water"]').click();await visible(p,'#ef-root [data-ef-view="flying"]');assert((await p.locator("[data-ef-course]").textContent()).includes("水がつくる"));assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-study-nav-v1"))),{version:1,grade:"g5",last:"story-water"});await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.deepEqual(x.errors,[]);}finally{await x.close();}});
test("teacher pack opens and prints to five A4 pages",async()=>{const x=await newPage(390,844);try{const p=x.page;await p.goto(origin+"/flight/pack/preview.html");assert.equal(await p.locator(".sheet").count(),5);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);const pdf=await p.pdf({preferCSSPageSize:true,printBackground:true});assert.equal((pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,5);assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("teacher pack purpose cards and page selection preserve default print and do not save data",async()=>{const x=await newPage(320,844);try{
 const p=x.page;await p.goto(origin+"/flight/pack/preview.html");
 const cards=p.locator(".pack-card");assert.equal(await cards.count(),5);
 for(const [i,href] of ["geology-observation.html","geology-process.html","geology-experiment.html","himeji-evidence.html","stone-land.html"].entries()){assert.equal(await cards.nth(i).getAttribute("href"),href);assert((await cards.nth(i).boundingBox()).height>=48);}
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 const buttons=p.locator("button[data-pack-page]");assert.equal(await buttons.count(),6);assert.equal(await buttons.nth(0).getAttribute("aria-pressed"),"true");
 const count=pdf=>(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length;
 for(const n of [1,3,5]){await p.emulateMedia({media:"screen"});await buttons.nth(n).click();assert.equal(await buttons.nth(n).getAttribute("aria-pressed"),"true");assert.equal(await p.locator(".sheet:visible").count(),5);assert.equal(await p.locator(".sheet[data-print-selected]").count(),1);assert.equal(await p.locator("#pack-print-status").textContent(),"印刷対象："+(await buttons.nth(n).textContent())+"（1ページ）");await p.emulateMedia({media:"print"});assert.equal(await p.locator(".sheet:visible").count(),1);assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),1);}
 await p.emulateMedia({media:"screen"});await buttons.nth(0).click();assert.equal(await buttons.nth(0).getAttribute("aria-pressed"),"true");await p.emulateMedia({media:"print"});assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),5);
 await p.emulateMedia({media:"screen"});await buttons.nth(2).click();await p.reload();assert.equal(await buttons.nth(0).getAttribute("aria-pressed"),"true");assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("museum film gallery works without WebGL, starts only on request and releases video on navigation",async()=>{const x=await newPage(390,844,{images:true,films:true});try{
 const p=x.page;let requests=0;p.on("request",r=>{if(r.url().includes(".vp9.webm"))requests++;});
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-key="film-gallery"]').click();await visible(p,em+"[open]");
 assert.equal(await p.locator(em+' [data-em="card"]').count(),4);
 await p.locator(em+' [data-em="card"][data-key="fuji"]').click();assert.equal(await p.locator(em+" video").count(),0);assert.equal(requests,0);
 await p.locator(em+' [data-em="film-quality"][data-key="high"]').click();assert.equal(requests,0);
 await p.locator(em+' [data-em="film-play"]').click();await p.waitForFunction(()=>{const v=document.querySelector("#ef-museum-dialog video");return v&&v.readyState>=2&&!v.closest(".em-film-host").hidden;});
 assert.equal(await p.locator(em+" video").evaluate(v=>v.muted&&v.controls&&v.playsInline),true);assert(requests>=1);
 await p.locator(em+' [data-em="tab"][data-key="now"]').click();assert.equal(await p.locator(em+" video").count(),0);
 await p.locator(em+' [data-em="tab"][data-key="film"]').click();assert.equal(await p.locator(em+" video").count(),0);
 await p.locator(em+' [data-em="photo"]').click();assert.equal(await p.locator(em+' [data-em="film-play"]').count(),0);
 await p.locator(em+' [data-em="close"]').click();assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("documentary theater retains video on layout changes and switches screenings without autoplay",async()=>{const x=await newPage(1000,820,{images:true,films:true});try{
 const p=x.page;let requests=0;p.on("request",r=>{if(r.url().includes(".vp9.webm"))requests++;});
 await p.goto(origin);await p.locator(ee+' [data-key="film-gallery"]').click();await p.locator(em+' [data-em="card"][data-key="fuji"]').click();
 const theater=p.locator(em+' [data-em="film-theater"]'),frame=p.locator(em+" .em-film-frame"),siteButtons=frame.locator('[data-em="film-site"]');
 assert.equal(await siteButtons.count(),4);assert.equal(await theater.getAttribute("aria-pressed"),"false");assert.equal(requests,0);
 const normal=await frame.boundingBox();await theater.click();assert.equal(await theater.getAttribute("aria-pressed"),"true");assert.equal(await p.locator(em).getAttribute("aria-labelledby"),"em-film-theater-title");
 assert(await frame.isVisible());assert.equal(await p.locator(em+" .em-tabs").isVisible(),false);assert(await frame.locator(".em-question").isVisible());assert(await frame.getByRole("link",{name:"映像の原本"}).isVisible());assert.equal(requests,0);
 assert((await frame.boundingBox()).width>=normal.width);
 await p.locator(em+' [data-em="film-play"]').click();await p.waitForFunction(()=>{const v=document.querySelector("#ef-museum-dialog video");return v&&v.readyState>=2&&!v.closest(".em-film-host").hidden;});
 const v=p.locator(em+" video");await v.evaluate(n=>{n.pause();n.dataset.testIdentity="same";});const mediaRequests=requests;
 await theater.click();assert.equal(await v.getAttribute("data-test-identity"),"same");assert.equal(await theater.getAttribute("aria-pressed"),"false");assert(await p.locator(em+" .em-tabs").isVisible());assert.equal(requests,mediaRequests);
 await theater.click();await p.keyboard.press("Escape");assert(await p.locator(em).isVisible());assert.equal(await theater.getAttribute("aria-pressed"),"false");assert.equal(await v.getAttribute("data-test-identity"),"same");assert.equal(await theater.evaluate(n=>n===document.activeElement),true);
 await theater.click();await frame.locator('[data-em="film-site"][data-key="w-75"]').click();
 assert.equal(await theater.getAttribute("aria-pressed"),"true");assert.equal(await p.locator(em+" video").count(),0);assert.equal(requests,mediaRequests);assert((await frame.locator("h3").textContent()).includes("グランドキャニオン"));assert.equal(await frame.locator('[data-em="film-site"][data-key="w-75"]').getAttribute("aria-pressed"),"true");
 await frame.locator('[data-em="film-list"]').click();assert.equal(await p.locator(em+' [data-em="card"]').count(),4);assert.equal(await p.locator(em).getAttribute("aria-labelledby"),"ef-museum-title");
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("documentary theater handles small screens, image OFF and failed playback without leaving a stale mode",async()=>{const x=await newPage(320,568,{images:true});try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="film-gallery"]').click();await p.locator(em+' [data-em="card"][data-key="w-75"]').click();await p.locator(em+' [data-em="film-theater"]').click();
 const frame=p.locator(em+" .em-film-frame");assert(await frame.evaluate(n=>n.scrollWidth<=n.clientWidth+2));assert(await frame.locator(".em-film-program-buttons").evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await p.locator(em+' [data-em="film-play"]').click();await p.waitForFunction(()=>document.querySelector("[data-em-film-status]")?.textContent.includes("読み込めません"));
 assert(await frame.locator(".em-film-poster").isVisible());assert.equal(await p.locator(em+" video").count(),0);assert(await frame.locator(".em-question").isVisible());assert.equal(await p.locator(em+' [data-em="film-theater"]').getAttribute("aria-pressed"),"true");
 await p.locator(em+' [data-em="photo"]').click();assert.equal(await frame.count(),0);assert.equal(await p.locator(em).getAttribute("aria-labelledby"),"ef-museum-title");assert.equal(await p.locator(em).evaluate(n=>n.classList.contains("em-film-theater")),false);
 await p.locator(em+' [data-em="photo"]').click();assert.equal(await p.locator(em+' [data-em="film-theater"]').getAttribute("aria-pressed"),"false");await p.locator(em+' [data-em="film-theater"]').click();await p.locator(em+' [data-em="close"]').click();assert.equal(await p.locator(em).evaluate(n=>n.classList.contains("em-film-theater")),false);assert.equal(await p.locator(em+" video").count(),0);
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("failed museum video restores the credited still photo",async()=>{const x=await newPage(768,900,{images:true});try{const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="film-gallery"]').click();await p.locator(em+' [data-em="card"][data-key="w-75"]').click();await p.locator(em+' [data-em="film-play"]').click();await p.waitForFunction(()=>document.querySelector("[data-em-film-status]")?.textContent.includes("読み込めません"));assert.equal(await p.locator(em+" video").count(),0);assert(await p.locator(em+" .em-film-poster").isVisible());assert(await p.locator(em+' [data-em="film-play"]').isEnabled());assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("theater starts with departure and preserves stop number when reducing motion midflight",async()=>{const x=await newPage(1000,820,{map:true,images:true,motion:true});try{const p=x.page;await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();const root=p.locator("#ef-root");assert.equal(await root.getAttribute("data-theater-phase"),"depart");assert(await p.locator("[data-ef-theater-label]").isVisible());assert((await p.locator("[data-ef-theater-label]").textContent()).includes("離陸"));await root.locator('[data-ef="pause"]').click();assert.equal(await root.locator('[data-ef="pause"]').textContent(),"再開");await root.locator('[data-ef-view="flying"] [data-ef="gentle"]').click();assert.equal(await root.getAttribute("data-theater-phase"),"cross");assert.equal(await p.locator("[data-ef-step]").textContent(),"1 / 3");assert.equal(await root.evaluate(n=>n.classList.contains("ef-theater-active")),false);assert.equal(await p.locator(".ef-theater-sweep").isVisible(),false);await root.locator('[data-ef="pause"]').click();await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.theaterPhase==="view");await root.locator('[data-ef="next"]').click();await root.locator('[data-ef="next"]').click();await root.locator('[data-ef="next"]').click();await visible(p,"[data-ef-theater-result]");assert.equal(await p.locator("[data-ef-theater-progress]").isVisible(),false);assert.deepEqual(x.errors,[]);}finally{await x.close();}});


// Arm before launch/resume, then pause at the actual phase mutation in the browser.
// Do not combine real screenshot/render time with fixed virtual-clock jumps.
async function pauseAtFlightPhase(p,phase,action){
 const result=await p.evaluate(({phase,action})=>new Promise((resolve,reject)=>{
  const root=document.querySelector("#ef-root"),pause=root.querySelector('[data-ef="pause"]');
  const trigger=action==="launch"?document.querySelector('#ef-entrance-dialog [data-ee="launch"][data-key="cinema"]'):pause;
  if(!trigger||trigger.disabled||trigger.hidden){reject(Error("Flight action unavailable: "+action));return;}
  if(action==="resume"&&pause.textContent!=="再開"){reject(Error("Flight was not paused"));return;}
  let timer;
  const observer=new MutationObserver(check);
  function cleanup(){observer.disconnect();clearTimeout(timer);}
  function check(){
   if(root.dataset.theaterPhase!==phase)return;
   try{
    if(pause.textContent!=="再開")pause.click();
    if(pause.textContent!=="再開")throw Error("Could not pause at "+phase);
    cleanup();resolve({phase:root.dataset.theaterPhase,step:root.querySelector("[data-ef-step]").textContent});
   }catch(e){cleanup();reject(e);}
  }
  observer.observe(root,{attributes:true,attributeFilter:["data-theater-phase"]});
  timer=setTimeout(()=>{cleanup();reject(Error("Phase "+phase+" not reached; current="+root.dataset.theaterPhase));},45000);
  try{trigger.click();check();}catch(e){cleanup();reject(e);}
 }),{phase,action});
 assert.deepEqual(result,{phase,step:"1 / 3"});
}
test("flight atmosphere follows four stages, pauses, and disappears with reduced motion or exit",async()=>{const x=await newPage(1000,820,{map:true,motion:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"cinema");
 const root=p.locator("#ef-root"),atmos=root.locator("[data-ef-flight-atmosphere]"),pause=root.locator('[data-ef="pause"]');
 const before=await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1"));
 for(const [id,pseudo,name,action] of [["depart","::after","ef-sky-lift","launch"],["cross","::before","ef-near-cloud","resume"],["approach","::before","ef-cloud-clear","resume"],["view","::after","ef-view-glow","resume"]]){
  await pauseAtFlightPhase(p,id,action);assert.equal(await root.getAttribute("data-theater-phase"),id);assert(await atmos.isVisible());assert.equal(await atmos.getAttribute("aria-hidden"),"true");
  assert.deepEqual(await atmos.evaluate((n,pseudo)=>{const style=getComputedStyle(n,pseudo);return [style.animationName,style.animationPlayState];},pseudo),[name,"paused"]);
  assert.equal(await pause.textContent(),"再開");
 }
 await root.locator('[data-ef-view="flying"] [data-ef="gentle"]').click();
 assert.equal(await atmos.isVisible(),false);assert.equal(await root.locator("[data-ef-step]").textContent(),"1 / 3");assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1")),before);
 await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.equal(await atmos.isVisible(),false);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("flight capture actual theater phases",{skip:!process.env.PARK_FLIGHT_CAPTURE_DIR},async()=>{
 const dir=path.resolve(process.env.PARK_FLIGHT_CAPTURE_DIR),shots=[];fs.mkdirSync(dir,{recursive:true});
 for(const [tag,width,height] of [["phone",390,844],["desktop",1440,900]]){const x=await newPage(width,height,{map:true,motion:true});try{
  const p=x.page;await p.goto(origin);await mapReady(x,"cinema");await p.evaluate(()=>document.fonts.ready);
  const root=p.locator("#ef-root"),step=root.locator("[data-ef-step]");
  for(const [id,name,sampleMs,action] of [["depart","ef-sky-lift",500,"launch"],["cross","ef-near-cloud",1650,"resume"],["approach","ef-cloud-clear",650,"resume"],["view","ef-view-glow",450,"resume"]]){
   await pauseAtFlightPhase(p,id,action);
   // Sample only the real CSS animation frame. The application stays paused,
   // so expensive screenshot operations cannot advance to another flight stage.
   const sampled=await p.evaluate(({name,sampleMs})=>{
    const layer=document.querySelector("[data-ef-flight-atmosphere]");
    getComputedStyle(layer,"::before").animationName;getComputedStyle(layer,"::after").animationName;
    const animation=document.getAnimations().find(a=>a.animationName===name);
    if(!animation)return false;animation.pause();animation.currentTime=sampleMs;return true;
   },{name,sampleMs});assert(sampled,"Missing CSS animation "+name);
   assert.equal(await root.getAttribute("data-theater-phase"),id);assert.equal(await step.textContent(),"1 / 3");
   const filename=tag+"-"+id+".png";await p.screenshot({path:path.join(dir,filename),animations:"allow",caret:"hide"});
   assert.equal(await root.getAttribute("data-theater-phase"),id);assert.equal(await step.textContent(),"1 / 3");
   shots.push({filename,phase:id,viewport:{width,height},atmosphereSampleMs:sampleMs,paused:true});
  }
  assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}
 assert.equal(shots.length,8);fs.writeFileSync(path.join(dir,"manifest.json"),JSON.stringify({kind:"actual development flight UI",media:"local MapLibre; external map tiles, photographs and videos blocked; paused at actual phase transitions; CSS animation frames sampled for visual review",publicationReady:false,shots},null,2)+"\n");
});

test("flight theater arrival jumps only to current scenery and does not award a visit prematurely",async()=>{const x=await newPage(1000,820,{map:true,images:true,motion:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();
 const root=p.locator("#ef-root"),arrive=root.locator('[data-ef="arrive-view"]'),replay=root.locator('[data-ef="replay-view"]'),step=root.locator("[data-ef-step]"),phases=root.locator(".ef-theater-steps");
 await root.locator('[data-ef="pause"]').click();assert.equal(await root.locator('[data-ef="pause"]').textContent(),"再開");
 assert.equal(await phases.locator("li:visible").count(),4);assert.equal(await phases.locator('[aria-current="step"]').count(),1);assert(await arrive.isVisible());assert(await arrive.isEnabled());assert(await replay.isDisabled());
 const storage=await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1"));
 await arrive.click();assert.equal(await root.getAttribute("data-theater-phase"),"view");assert.equal(await step.textContent(),"1 / 3");assert.equal(await phases.locator('[aria-current="step"]').getAttribute("data-phase"),"view");assert.equal(await phases.locator(".is-complete").count(),3);assert(await root.locator("[data-ef-observation]").isVisible());assert.equal(await arrive.isVisible(),false);assert(await replay.isEnabled());assert.equal(await replay.evaluate(b=>b===document.activeElement),true);assert.equal(await root.locator('[data-ef="pause"]').textContent(),"一時停止");
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1")),storage);
 await root.locator('[data-ef="pause"]').click();await root.locator('[data-ef-view="flying"] [data-ef="gentle"]').click();assert.equal(await root.getAttribute("data-theater-phase"),"view");assert.equal(await phases.locator("li:visible").count(),3);assert.equal(await phases.locator('[data-phase="depart"]').isVisible(),false);assert.equal(await root.locator(".ef-theater-sweep").isVisible(),false);
 await root.locator('[data-ef="next"]').click();assert.equal(await step.textContent(),"2 / 3");assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1")),storage);
 await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.equal(await root.isVisible(),false);assert.equal(await arrive.isVisible(),false);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});



test("park map reflects existing passport and museum stamps without duplicating discoveries",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page;
 await p.addInitScript(()=>{localStorage.setItem("sekaiisan-earth-flight-v1",JSON.stringify({visits:{fuji:{date:"2026-12-10T00:00:00Z"},"w-303":{date:"2026-12-10T00:00:00Z"}},completed:{}}));localStorage.setItem("sekaiisan-museum-v1",JSON.stringify({fuji:{observed:"2026-12-10T00:00:00Z"},himeji:{observed:"2026-12-10T00:00:00Z"}}));});
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="park-map-jump"]').click();
 const map=p.locator(ee+" .ee-park-map");
 assert.equal(await p.evaluate(()=>document.activeElement.id),"ee-park-map-title");
 assert.equal(await map.locator('[data-ee="park-zone"]').count(),3);
 assert.equal(await map.locator('[data-ee="park-area"]').count(),4);
 assert.deepEqual(await map.locator(".ee-park-meter strong").allTextContents(),["3 / 12","2 / 12","2 / 12"]);
 assert.equal(await map.locator("progress").count(),3);
 assert(await map.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 assert((await map.locator('[data-ee="park-next"]').textContent()).includes("巨大な岩壁の谷"));
 await map.locator('[data-ee="park-zone"][data-zone="observe"]').click();assert.equal(await p.evaluate(()=>document.activeElement.id),"ee-zone-observe");
 await map.locator('[data-ee="park-area"][data-key="mountain"]').click();
 const panel=p.locator(ee+" [data-ee-scenic]");await panel.waitFor({state:"visible"});assert.equal(await map.isVisible(),false);
 assert.equal(await panel.locator("[data-scenic-key]").count(),3);
 assert((await panel.locator('[data-scenic-key="fuji"] [data-ee-scenic-record]').textContent()).includes("✓ 飛行観賞済み ｜ ✓ 展示観察済み"));
 assert((await panel.locator('[data-scenic-key="w-308"] [data-ee-scenic-record]').textContent()).includes("飛行未観賞 ｜ 展示未観察"));
 await panel.locator('[data-ee="attractions-back"]').click();
 const before=await p.evaluate(()=>[localStorage.getItem("sekaiisan-earth-flight-v1"),localStorage.getItem("sekaiisan-museum-v1")]);
 await map.locator('[data-ee="park-next"]').click();await visible(p,em+"[open]");assert((await p.locator(em+" [data-em-film-status]").textContent()).includes("再生"));
 assert.deepEqual(await p.evaluate(()=>[localStorage.getItem("sekaiisan-earth-flight-v1"),localStorage.getItem("sekaiisan-museum-v1")]),before);
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});













test("guide operation recording in an isolated browser", {skip:!process.env.PARK_GUIDE_RECORD_DIR}, async()=>{
 const dir=path.resolve(process.env.PARK_GUIDE_RECORD_DIR);fs.mkdirSync(dir,{recursive:true});const recordings=[];
 for(const [tag,width,height] of [["mobile",390,844],["desktop",1440,900]]){
  const temp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"park-guide-record-"));
  const x=await newPage(width,height,{recordDir:temp});
  const p=x.page,video=p.video(),cueLog=[],begin=Date.now();
  try{
   // The overlay exists only in the isolated recording context. Never expose real learner data.
   await p.addInitScript(()=>{
    localStorage.setItem("sekaiisan-earth-flight-v1",JSON.stringify({visits:{fuji:{date:"2026-12-10T00:00:00Z"},"w-303":{date:"2026-12-10T00:00:00Z"}},completed:{}}));
    localStorage.setItem("sekaiisan-museum-v1",JSON.stringify({himeji:{observed:"2026-12-10T00:00:00Z"}}));
   });
   await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="images"]').click();
   assert.equal(await p.locator(ee+' [data-ee="images"]').getAttribute("aria-pressed"),"false");
   async function caption(title){
    cueLog.push({elapsedMs:Date.now()-begin,title});
    await p.evaluate(text=>{
     // A real dialog lives in the top layer; insert the caption into the active dialog.
     for(const node of document.querySelectorAll("[data-guide-record-caption]"))node.remove();
     const box=document.createElement("div");box.dataset.guideRecordCaption="";box.textContent=text+" ｜ 開発確認・画像OFF・サンプル記録";
     Object.assign(box.style,{position:"fixed",left:"12px",right:"12px",bottom:"12px",padding:"10px 14px",color:"#fff",background:"rgba(10,24,40,.95)",border:"1px solid #e9d3a5",borderRadius:"8px",font:"bold 15px system-ui,sans-serif",textAlign:"center",zIndex:"2147483647",pointerEvents:"none",boxSizing:"border-box"});
     (document.querySelector("dialog[open]")||document.body).append(box);
    },title);
    await p.waitForTimeout(2200);
   }
   await caption("01　冒険のエントランス");
   await p.locator(ee+' [data-ee="study-open"]').click();await p.locator(ee+' [data-ee="study-grade"][data-key="g5"]').click();
   await caption("02　学年から探検をえらぶ");
   await p.locator(ee+' [data-ee="study-back"]').click();await p.locator(ee+' [data-ee="park-map-jump"]').click();
   const map=p.locator(ee+" .ee-park-map");await caption("03　パークマップ");
   await map.locator('[data-ee="park-chapter"][data-key="canyon"]').click();
   const scenic=p.locator(ee+" [data-ee-scenic]");await scenic.locator('[data-ee="attractions-exhibit"][data-key="w-75"]').scrollIntoViewIfNeeded();
   await caption("04　絶景の展示を選ぶ");
   await scenic.locator('[data-ee="attractions-exhibit"][data-key="w-75"]').click();await visible(p,em+"[open]");
   const observe=p.locator(em+' [data-em="observe"]');await observe.scrollIntoViewIfNeeded();
   await caption("05　観察スタンプを記録する");
   await observe.click();assert(await observe.isDisabled());
   await p.locator(em+' [data-em="park"]').click();await visible(p,ee+"[open]");
   await map.locator('[data-ee="collection-open"]').click();const collection=p.locator(ee+" [data-ee-collection]");
   assert.equal(await collection.locator("[data-ee-collection-total]").textContent(),"4 / 12 地点を発見");
   await caption("06　絶景コレクション");
   await collection.locator("[data-ee-certificates]").scrollIntoViewIfNeeded();await caption("07　探検の記念証");
   await collection.locator('[data-ee="album-toggle"]').click();assert.equal(await collection.locator("[data-album-key]").count(),4);
   await caption("08　旅のアルバム");assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
  try{
   const filename=tag+"-operation.webm";await video.saveAs(path.join(dir,filename));
   assert(fs.statSync(path.join(dir,filename)).size>0);
   recordings.push({filename,width,height,cues:cueLog,media:"images off; external requests blocked; synthetic records"});
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
 }
 fs.writeFileSync(path.join(dir,"recording-manifest.json"),JSON.stringify({status:"review only",recordings},null,2)+"\n");
});

test("guide capture real interface review with synthetic records", {skip:!process.env.PARK_GUIDE_CAPTURE_DIR}, async()=>{
 const dir=path.resolve(process.env.PARK_GUIDE_CAPTURE_DIR),shots=[];
 fs.mkdirSync(dir,{recursive:true});
 for(const [tag,width,height] of [["mobile",390,844],["desktop",1440,900]]){
  const x=await newPage(width,height);try{
   const p=x.page;
   // Isolated test context only; no personal notes, accounts or real learner history.
   await p.addInitScript(()=>{
     localStorage.setItem("sekaiisan-earth-flight-v1",JSON.stringify({visits:{fuji:{date:"2026-12-10T00:00:00Z"},"w-303":{date:"2026-12-10T00:00:00Z"}},completed:{}}));
     localStorage.setItem("sekaiisan-museum-v1",JSON.stringify({himeji:{observed:"2026-12-10T00:00:00Z"}}));
   });
   const capture=async(page,id,title,focus)=>{
     if(focus)await focus.scrollIntoViewIfNeeded();
     await page.evaluate(()=>document.fonts.ready);
     const filename=tag+"-"+id+".png";await page.screenshot({path:path.join(dir,filename),animations:"disabled",caret:"hide"});
     shots.push({filename,title,viewport:{width,height},media:"images-off; external requests blocked",records:"synthetic test context only"});
   };
   await p.goto(origin);await visible(p,ee+"[open]");
   await p.locator(ee+' [data-ee="images"]').click();
   assert.equal(await p.locator(ee+' [data-ee="images"]').getAttribute("aria-pressed"),"false");
   await capture(p,"01-entrance","冒険の入口",p.locator(ee+" #ee-title"));
   await p.locator(ee+' [data-ee="study-open"]').click();
   await p.locator(ee+' [data-ee="study-grade"][data-key="g5"]').click();
   await capture(p,"02-grade","学年に合わせたおすすめ探検",p.locator(ee+" [data-ee-study-heading]"));
   await p.locator(ee+' [data-ee="study-back"]').click();
   await p.locator(ee+' [data-ee="park-map-jump"]').click();
   const map=p.locator(ee+" .ee-park-map");
   await capture(p,"03-map","パークマップ",map.locator("#ee-park-map-title"));
   await capture(p,"04-chapters","4章の冒険",map.locator("#ee-park-story-title"));
   await map.locator('[data-ee="park-chapter"][data-key="canyon"]').click();
   const scenic=p.locator(ee+" [data-ee-scenic]");
   await capture(p,"05-attraction","絶景を選ぶ・観察の問い",scenic.locator('[data-ee="attractions-exhibit"][data-key="w-75"]'));
   await scenic.locator('[data-ee="attractions-exhibit"][data-key="w-75"]').click();await visible(p,em+"[open]");
   const observe=p.locator(em+' [data-em="observe"]');await observe.scrollIntoViewIfNeeded();
   await capture(p,"06-observation","展示の観察メモ・スタンプ",observe);
   await observe.click();assert(await observe.isDisabled());
   await p.locator(em+' [data-em="park"]').click();await visible(p,ee+"[open]");
   await map.locator('[data-ee="collection-open"]').click();
   const collection=p.locator(ee+" [data-ee-collection]");
   assert.equal(await collection.locator("[data-ee-collection-total]").textContent(),"4 / 12 地点を発見");
   await capture(p,"07-collection","発見を集めた絶景コレクション",collection.locator("#ee-collection-title"));
   await capture(p,"08-stamps","記念スタンプと記念証",collection.locator("[data-ee-certificates]"));
   await collection.locator('[data-ee="album-toggle"]').click();
   assert.equal(await collection.locator("[data-album-key]").count(),4);
   await capture(p,"09-album","旅のアルバム",collection.locator("#ee-album-title"));
   const guide=await p.context().newPage();await guide.goto(origin+"/flight/guide.html#operations");
   await capture(guide,"10-guide","画面に沿った操作ガイド",guide.locator("#operations h2"));
   await guide.close();assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
 }
 assert.equal(shots.length,20);
 fs.writeFileSync(path.join(dir,"manifest.json"),JSON.stringify({kind:"development UI review",media:"no external photographs or videos; image OFF; not publication-ready",records:"synthetic only",shots},null,2)+"\n");
 const esc=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const figures=shots.map(s=>'<figure><img loading="lazy" src="'+esc(s.filename)+'" alt="'+esc(s.title)+'"><figcaption>'+esc(s.title)+' ｜ '+s.viewport.width+'×'+s.viewport.height+'</figcaption></figure>').join("");
 const html='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>実画面レビュー</title><style>body{font:16px/1.6 system-ui,sans-serif;background:#edf2f5;color:#172f41;margin:0;padding:20px}main{max-width:1300px;margin:auto}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px}figure{margin:0;background:white;padding:12px;border:1px solid #a4bdcc;border-radius:12px}img{display:block;max-width:100%;height:auto;margin:auto}figcaption{padding:9px 0}</style><main><h1>世界遺産ちきゅうぎ｜実画面レビュー</h1><p>開発候補の実ブラウザ画面。通信遮断・画像OFF・サンプル記録。公開用画像や実写映像付きの完成動画ではありません。</p><div class="grid">'+figures+'</div></main></html>';
 fs.writeFileSync(path.join(dir,"review.html"),html);
 for(const name of ["guide-video.md","guide-video.srt"])fs.copyFileSync(path.join(root,"flight",name),path.join(dir,name));
});
test("learning guide is reachable from the entrance and usable at three widths without altering records",async()=>{
 for(const [width,height] of [[320,760],[768,900],[1440,900]]){
  const x=await newPage(width,height);try{
   const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
   const link=p.locator(ee+' a[href="flight/guide.html"]'),before=await p.evaluate(()=>JSON.stringify(localStorage));
   assert.equal(await link.getAttribute("href"),"flight/guide.html");
   assert.equal(await link.getAttribute("target"),"_blank");
   assert((await link.boundingBox()).height>=48);
   const popupPromise=p.waitForEvent("popup");await link.click();const guide=await popupPromise;
   await guide.waitForLoadState("domcontentloaded");
   assert(new URL(guide.url()).pathname.endsWith("/flight/guide.html"));
   assert((await guide.locator("h1").textContent()).includes("発見"));
   assert((await guide.locator(".notice").first().textContent()).includes("開発候補版"));
   for(const id of ["children","families","teachers"]){
     await guide.locator('.roles a[href="#'+id+'"]').click();
     assert.equal(new URL(guide.url()).hash,"#"+id);assert(await guide.locator("#"+id).isVisible());
   }
   assert(await guide.locator("main").evaluate(n=>n.scrollWidth<=n.clientWidth+2));
   assert(await guide.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   assert.equal(await guide.locator('a[href="pack/preview.html"]').count(),1);
   assert.equal(await guide.locator('a[href="../index.html"]').count(),1);
   await guide.locator('a[href="#operations"]').click();assert.equal(new URL(guide.url()).hash,"#operations");assert.equal(await guide.locator("#operations .operations article").count(),6);
   assert.equal(await guide.evaluate(()=>JSON.stringify(localStorage)),before);
   await guide.close();assert(await p.locator(ee).isVisible());assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
   assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
 }
});
test("entrance round trips release inactive images and preserve navigation focus at three viewport sizes",async()=>{
 for(const [width,height] of [[320,760],[768,900],[1440,900]]){
  const x=await newPage(width,height,{images:true});try{
   const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
   const home=p.locator(ee+" .ee-hero"),map=p.locator(ee+" .ee-park-map"),photo=home.locator("[data-ee-photo] img"),grid=p.locator(ee+" [data-ee-grid]"),study=p.locator(ee+" [data-ee-study]"),scenic=p.locator(ee+" [data-ee-scenic]"),collection=p.locator(ee+" [data-ee-collection]");
   const before=await p.evaluate(()=>JSON.stringify(localStorage));
   assert.equal(await photo.count(),1);assert.equal(await grid.locator(".ee-card-action").count(),14);assert(await grid.locator("img").count()>0);
   const overflow=async()=>{assert(await p.locator(ee+" .ee-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2));};
   const checkHomeReleased=async()=>{assert.equal(await photo.count(),0);assert.equal(await grid.locator("img").count(),0);assert.equal(await map.locator(".ee-park-scene-photo img").count(),0);};
   for(const b of await p.locator(ee+" .ee-head-actions button").all())assert((await b.boundingBox()).height>=48);
   await home.locator('[data-ee="study-open"]').click();await study.waitFor({state:"visible"});await checkHomeReleased();
   await p.locator(ee+' [data-ee="images"]').click();await checkHomeReleased();
   await p.locator(ee+' [data-ee="images"]').click();await checkHomeReleased();await overflow();
   await p.keyboard.press("Escape");assert.equal(await study.isVisible(),false);assert.equal(await study.locator("img").count(),0);
   assert.equal(await p.evaluate(()=>document.activeElement.dataset.ee),"study-open");assert.equal(await photo.count(),1);
   await home.locator('[data-ee="attractions-open"]').click();await scenic.waitFor({state:"visible"});await checkHomeReleased();await overflow();
   await scenic.locator('[data-ee="attractions-back"]').click();assert.equal(await scenic.locator("img").count(),0);
   assert.equal(await p.evaluate(()=>document.activeElement.dataset.ee),"attractions-open");assert.equal(await photo.count(),1);
   await map.locator('[data-ee="collection-open"]').click();await collection.waitFor({state:"visible"});await checkHomeReleased();await overflow();
   await collection.locator('[data-ee="album-toggle"]').click();assert.equal(await collection.locator("[data-collection-key]").count(),0);await checkHomeReleased();
   await collection.locator('[data-ee="collection-back"]').click();assert.equal(await collection.locator("img").count(),0);
   assert.equal(await p.evaluate(()=>document.activeElement.dataset.ee),"collection-open");assert.equal(await photo.count(),1);assert.equal(await grid.locator(".ee-card-action").count(),14);await overflow();
   assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
 }
});
test("travel album shows existing discovery dates, hides private notes and exports only a summary",async()=>{const x=await newPage(320,760,{images:true});try{
 const p=x.page;
 await p.addInitScript(()=>{
   localStorage.setItem("sekaiisan-earth-flight-v1",JSON.stringify({visits:{fuji:{date:"2026-12-01T00:00:00Z"},"w-303":{date:"2026-12-02T00:00:00Z"}},completed:{}}));
   localStorage.setItem("sekaiisan-museum-v1",JSON.stringify({fuji:{observed:"2026-12-04T00:00:00Z",note:"PRIVATE_ALBUM_NOTE",favorite:true},himeji:{observed:"2026-12-03T00:00:00Z"},"w-75":{note:"UNVISITED_NOTE"}}));
 });
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="collection-open"]').click();
 const panel=p.locator(ee+" [data-ee-collection]"),album=panel.locator("[data-ee-album]"),toggle=panel.locator('[data-ee="album-toggle"]'),notes=album.locator('[data-ee="album-notes"]'),cards=album.locator("[data-album-key]");
 const before=await p.evaluate(()=>JSON.stringify(localStorage));
 assert.equal(await album.isVisible(),false);await toggle.click();
 assert(await album.isVisible());assert.equal(await cards.count(),3);
 assert.deepEqual(await cards.evaluateAll(ns=>ns.map(n=>n.dataset.albumKey)),["fuji","himeji","w-303"]);
 assert.equal(await panel.locator("[data-collection-key]").count(),0);
 assert.equal(await album.locator("img").count(),3);assert(await album.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 assert.equal(await p.evaluate(()=>document.activeElement.id),"ee-album-title");
 assert(!(await album.textContent()).includes("PRIVATE_ALBUM_NOTE"));assert(!(await album.textContent()).includes("UNVISITED_NOTE"));
 await notes.click();assert((await album.textContent()).includes("PRIVATE_ALBUM_NOTE"));assert(!(await album.textContent()).includes("UNVISITED_NOTE"));
 const pending=p.waitForEvent("download");await album.locator('[data-ee="album-export"]').click();const download=await pending;
 assert.equal(download.suggestedFilename(),"earth-heritage-travel-album.txt");assert.equal(await download.failure(),null);
 const report=fs.readFileSync(await download.path(),"utf8");assert(report.includes("2026/12/04"));assert(report.includes("3 / 12"));assert(!report.includes("PRIVATE_ALBUM_NOTE"));assert(!report.includes("UNVISITED_NOTE"));
 await p.evaluate(()=>window.dispatchEvent(new Event("pagehide")));
 assert.equal(await notes.getAttribute("aria-pressed"),"false");assert(!(await album.textContent()).includes("PRIVATE_ALBUM_NOTE"));
 await notes.click();assert((await album.textContent()).includes("PRIVATE_ALBUM_NOTE"));
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await album.locator("img").count(),0);assert.equal(await cards.count(),3);
 await toggle.click();assert.equal(await album.isVisible(),false);assert.equal(await cards.count(),0);assert.equal(await panel.locator("[data-collection-key]").count(),12);
 await toggle.click();assert(!(await album.textContent()).includes("PRIVATE_ALBUM_NOTE"));
 assert.equal(await notes.getAttribute("aria-pressed"),"false");
 await p.keyboard.press("Escape");assert.equal(await panel.isVisible(),false);assert.equal(await cards.count(),0);
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("collection souvenirs grant record-based certificates and save a local PNG",async()=>{const x=await newPage(320,760,{images:true});try{
 const p=x.page;await p.addInitScript(()=>{
   localStorage.setItem("sekaiisan-earth-flight-v1",JSON.stringify({visits:{fuji:{date:"2026-12-10T00:00:00Z"},"w-303":{date:"2026-12-10T00:00:00Z"}},completed:{}}));
   localStorage.setItem("sekaiisan-museum-v1",JSON.stringify({fuji:{observed:"2026-12-10T00:00:00Z"},himeji:{observed:"2026-12-10T00:00:00Z"}}));
 });
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="park-map-jump"]').click();
 const entry=p.locator(ee+' [data-ee="collection-open"]'),panel=p.locator(ee+" [data-ee-collection]"),awards=panel.locator(".ee-collection-awards");
 await entry.click();await awards.waitFor({state:"visible"});
 const before=await p.evaluate(()=>JSON.stringify(localStorage));
 assert.equal(await awards.locator(".ee-award-stamp").count(),4);assert.equal(await awards.locator('[data-awarded="true"]').count(),3);
 assert.equal(await awards.locator('[data-ee="certificate-save"]:disabled').count(),2);
 assert(await awards.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await awards.locator('[data-awarded="true"]').count(),3);
 await p.locator(ee+' [data-ee="images"]').click();
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
 await panel.locator('[data-ee="collection-exhibit"][data-key="w-75"]').click();await visible(p,em+"[open]");
 await p.locator(em+' [data-em="observe"]').click();await p.locator(em+' [data-em="park"]').click();await visible(p,ee+"[open]");await entry.click();
 assert.equal(await awards.locator('[data-awarded="true"]').count(),4);
 const four=awards.locator('[data-ee="certificate-save"][data-key="four-areas"]'),twelve=awards.locator('[data-ee="certificate-save"][data-key="twelve-sites"]');
 assert(await four.isEnabled());assert(await twelve.isDisabled());const stored=await p.evaluate(()=>JSON.stringify(localStorage));
 const pending=p.waitForEvent("download");await four.click();const download=await pending;
 assert.equal(download.suggestedFilename(),"earth-heritage-four-areas.png");
 assert.equal(await download.failure(),null);const png=fs.readFileSync(await download.path());
 assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");assert.equal(png.readUInt32BE(16),1600);assert.equal(png.readUInt32BE(20),1100);
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),stored);
 assert((await panel.locator('[data-ee-certificate-status]').textContent()).includes("保存を開始"));
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("all twelve collection discoveries unlock both certificates without adding a record",async()=>{const x=await newPage(768,900,{images:true});try{
 const p=x.page,keys=Object.keys(require("./flight.js").ATTRACTIONS);
 await p.addInitScript(keys=>{localStorage.setItem("sekaiisan-earth-flight-v1",JSON.stringify({visits:Object.fromEntries(keys.map(k=>[k,{date:"2026-12-10T00:00:00Z"}])),completed:{}}));},keys);
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="collection-open"]').click();
 const panel=p.locator(ee+" [data-ee-collection]"),before=await p.evaluate(()=>JSON.stringify(localStorage));
 assert.equal(await panel.locator('[data-ee="certificate-save"]:enabled').count(),2);
 assert.equal(await panel.locator('[data-awarded="true"]').count(),4);
 const pending=p.waitForEvent("download");await panel.locator('[data-ee="certificate-save"][data-key="twelve-sites"]').click();const download=await pending;
 assert.equal(download.suggestedFilename(),"earth-heritage-twelve-sites.png");assert.equal(await download.failure(),null);const png=fs.readFileSync(await download.path());
 assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");assert.equal(png.readUInt32BE(16),1600);assert.equal(png.readUInt32BE(20),1100);
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("public-base records survive candidate startup, collection navigation, grade selection and reload",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,date="2026-12-07T09:00:00.000Z";
 const old={
  // The public app stores the Japanese prefecture name, not an English slug.
  "sekaiisan-jp-v1":JSON.stringify({base:"東京都",ruby:false,mode:"w"}),
  "sekaiisan-earth-flight-v1":JSON.stringify({visits:{fuji:{date},"w-303":{date}},completed:{world:2,japan:1}}),
  "sekaiisan-pilot-stamps-v1":JSON.stringify({fuji:date}),
  "sekaiisan-time-stamps-v1":JSON.stringify({"w-86":date}),
  "sekaiisan-my-tour-v1":JSON.stringify({version:1,keys:["himeji","fuji","w-75"]}),
  "sekaiisan-museum-v1":JSON.stringify({fuji:{favorite:true,note:"TEST_ONLY",observed:date},himeji:{favorite:false,note:"",observed:date}}),
  "sekaiisan-scale-v1":JSON.stringify({h1:date,e2:date}),
  "sekaiisan-entrance-pref-v1":"entrance"
 };
 // Seed only the first navigation in an isolated context; do not overwrite records on reload.
 await p.addInitScript(values=>{if(!sessionStorage.getItem("compat-fixture-seeded")){for(const [key,value] of Object.entries(values))localStorage.setItem(key,value);sessionStorage.setItem("compat-fixture-seeded","1");}},old);
 const check=async()=>assert.deepEqual(await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(old)),old);
 await p.goto(origin);await visible(p,ee+"[open]");await check();
 assert.equal(await p.locator("#baseSel").inputValue(),"東京都");
 assert.equal(await p.locator("#rubySw").isChecked(),false);
 await p.locator(ee+' [data-ee="park-map-jump"]').click();
 await p.locator(ee+' [data-ee="collection-open"]').click();
 const panel=p.locator(ee+" [data-ee-collection]");
 assert.equal(await panel.locator("[data-ee-collection-total]").textContent(),"3 / 12 地点を発見");
 await panel.locator('[data-ee="album-toggle"]').click();
 assert.equal(await panel.locator("[data-album-key]").count(),3);assert(!(await panel.textContent()).includes("TEST_ONLY"));
 await panel.locator('[data-ee="collection-back"]').click();await check();
 await p.locator(ee+' [data-ee="study-open"]').click();await p.locator(ee+' [data-ee="study-grade"][data-key="g5"]').click();
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-study-nav-v1"))),{version:1,grade:"g5",last:null});
 await check();await p.reload();await visible(p,"#ef-entrance-entry");
 if(!await p.locator(ee).isVisible())await p.locator("#ef-entrance-entry").click();
 await visible(p,ee+"[open]");await check();
 assert.equal(await p.locator("#baseSel").inputValue(),"東京都");
 assert.equal(await p.locator("#rubySw").isChecked(),false);
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-study-nav-v1"))),{version:1,grade:"g5",last:null});
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("visual passport works without WebGL and updates a discovered card after a real museum stamp",async()=>{const x=await newPage(320,760,{images:true});try{
 const p=x.page;await p.addInitScript(()=>{
   localStorage.setItem("sekaiisan-earth-flight-v1",JSON.stringify({visits:{fuji:{date:"2026-12-10T00:00:00Z"},"w-303":{date:"2026-12-10T00:00:00Z"}},completed:{}}));
   localStorage.setItem("sekaiisan-museum-v1",JSON.stringify({fuji:{observed:"2026-12-10T00:00:00Z"},himeji:{observed:"2026-12-10T00:00:00Z"}}));
 });
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="park-map-jump"]').click();
 const entry=p.locator(ee+' [data-ee="collection-open"]'),panel=p.locator(ee+" [data-ee-collection]"),cards=panel.locator("[data-collection-key]");
 assert((await entry.textContent()).includes("3 / 12"));await entry.click();await panel.waitFor({state:"visible"});
 assert.equal(await p.evaluate(()=>document.activeElement.id),"ee-collection-title");
 assert.equal(await p.locator(ee+" .ee-park-map").isVisible(),false);
 assert.equal(await cards.count(),12);assert.equal(await cards.locator("img").count(),12);
 assert.equal(await panel.locator("[data-ee-collection-total]").textContent(),"3 / 12 地点を発見");
 assert.equal(await panel.locator('[data-ee="collection-legacy"]').isDisabled(),true);
 const fuji=panel.locator('[data-collection-key="fuji"]');assert.equal(await fuji.locator('[data-earned="true"]').count(),2);
 const sceneMetadata=require("./flight.js").SCENES,credits=await cards.evaluateAll(ns=>ns.map(n=>({key:n.dataset.collectionKey,links:Array.from(n.querySelectorAll(".ee-card-credit a"),a=>a.getAttribute("href"))})));
 for(const c of credits){assert.deepEqual(c.links,[sceneMetadata[c.key].source,sceneMetadata[c.key].licenseUrl]);}
 const before=await p.evaluate(()=>JSON.stringify(localStorage)),filter=key=>panel.locator('[data-ee="collection-filter"][data-key="'+key+'"]').click();
 await filter("discovered");assert.equal(await cards.count(),3);assert.equal(await cards.locator("img").count(),3);
 await filter("undiscovered");assert.equal(await cards.count(),9);assert.equal(await panel.locator('[data-ee="collection-exhibit"]:enabled').count(),9);
 assert.equal(await panel.locator('[data-ee="collection-ride"]:enabled').count(),0);
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await cards.locator("img").count(),0);assert.equal(await cards.count(),9);assert.equal(await cards.locator(".ee-card-credit a").count(),18);
 assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await cards.locator("img").count(),9);
 await p.keyboard.press("Escape");assert.equal(await panel.isVisible(),false);assert.equal(await cards.count(),0);assert.equal(await p.evaluate(()=>document.activeElement.dataset.ee),"collection-open");
 await entry.click();assert.equal(await cards.count(),12);
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
 await panel.locator('[data-ee="collection-exhibit"][data-key="w-75"]').click();await visible(p,em+"[open]");
 await p.locator(em+' [data-em="observe"]').click();await p.locator(em+' [data-em="park"]').click();await visible(p,ee+"[open]");
 assert((await entry.textContent()).includes("4 / 12"));await entry.click();
 assert.equal(await panel.locator("[data-ee-collection-total]").textContent(),"4 / 12 地点を発見");
 await filter("discovered");assert.equal(await cards.count(),4);assert.equal(await panel.locator('[data-collection-key="w-75"] [data-earned="true"]').textContent(),"✓ 展示観察済み");
 const after=await p.evaluate(()=>({...localStorage})),prior=JSON.parse(before);assert.deepEqual(Object.keys(after).sort(),Object.keys(prior).sort());assert.equal(after["sekaiisan-earth-flight-v1"],prior["sekaiisan-earth-flight-v1"]);assert(JSON.parse(after["sekaiisan-museum-v1"])["w-75"].observed);
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("four chapter park story reuses discoveries and refreshes after a new museum stamp without new storage",async()=>{const x=await newPage(320,760,{images:true});try{
 const p=x.page;await p.addInitScript(()=>{
   localStorage.setItem("sekaiisan-earth-flight-v1",JSON.stringify({visits:{fuji:{date:"2026-12-10T00:00:00Z"},"w-303":{date:"2026-12-10T00:00:00Z"}},completed:{}}));
   localStorage.setItem("sekaiisan-museum-v1",JSON.stringify({fuji:{observed:"2026-12-10T00:00:00Z"},himeji:{observed:"2026-12-10T00:00:00Z"}}));
 });
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="park-map-jump"]').click();
 const map=p.locator(ee+" .ee-park-map"),story=map.locator(".ee-park-story"),chapters=story.locator('[data-ee="park-chapter"]');
 assert.equal(await chapters.count(),4);assert.equal(await chapters.locator(".ee-story-state").allTextContents().then(a=>a.filter(s=>s.includes("✓")).length),3);
 assert.equal(await story.locator("[data-ee-story-progress]").textContent(),"3 / 4 章で発見");
 assert.equal(await story.locator("[data-ee-story-finale]").isVisible(),false);
 assert(await story.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 assert.equal(await story.locator('[data-ee="park-chapter"]:disabled').count(),0);
 const before=await p.evaluate(()=>JSON.stringify(localStorage));
 await story.locator('[data-ee="park-chapter"][data-key="mountain"]').click();
 const scenic=p.locator(ee+" [data-ee-scenic]"),prompt=scenic.locator("[data-ee-story-prompt]");
 await prompt.waitFor({state:"visible"});
 assert.equal(await prompt.getAttribute("data-theme"),"mountain");
 assert((await prompt.textContent()).includes("発見の問い"));
 assert.equal(await prompt.locator('[data-ee="story-next"]').getAttribute("data-key"),"canyon");
 await prompt.locator('[data-ee="story-next"]').click();
 assert.equal(await prompt.getAttribute("data-theme"),"canyon");
 assert.equal(await scenic.locator("[data-scenic-key]").count(),1);
 assert.equal(await prompt.locator('[data-ee="story-next"]').isVisible(),false);
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
 await scenic.locator('[data-ee="attractions-back"]').click();
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.ee),"park-chapter");
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.key),"mountain");
 await story.locator('[data-ee="park-chapter"][data-key="canyon"]').click();
 await scenic.locator('[data-ee="attractions-exhibit"][data-key="w-75"]').click();
 await visible(p,em+"[open]");await p.locator(em+' [data-em="observe"]').click();
 await p.locator(em+' [data-em="park"]').click();await visible(p,ee+"[open]");
 assert.equal(await story.locator("[data-ee-story-progress]").textContent(),"4 / 4 章で発見");
 assert(await story.locator("[data-ee-story-finale]").isVisible());
 assert.equal(await chapters.locator(".ee-story-state").allTextContents().then(a=>a.filter(s=>s.includes("✓")).length),4);
 const after=await p.evaluate(()=>({...localStorage})),prior=JSON.parse(before);
 assert.deepEqual(Object.keys(after).sort(),Object.keys(prior).sort());
 assert.equal(after["sekaiisan-earth-flight-v1"],prior["sekaiisan-earth-flight-v1"]);
 assert(JSON.parse(after["sekaiisan-museum-v1"])["w-75"].observed);
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("district soundscape stays silent until selected, stops on navigation and handles completion",async()=>{const x=await newPage(320,720,{images:true});try{
 const p=x.page;await p.addInitScript(()=>{
   window.__districtAudio=[];
   class TestAudioContext{
     constructor(){this.state="running";this.destination={};this.entry={started:0,stopped:0,closed:0,samples:0,source:null};window.__districtAudio.push(this.entry);}
     createBuffer(ch,len,rate){this.entry.samples=len;const data=new Float32Array(len);return {getChannelData:()=>data};}
     createBufferSource(){const entry=this.entry;return entry.source={onended:null,connect(){},disconnect(){},start(){entry.started++;},stop(){entry.stopped++;}};}
     close(){this.entry.closed++;this.state="closed";return Promise.resolve();}
   }
   window.AudioContext=TestAudioContext;window.webkitAudioContext=TestAudioContext;
 });
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="attractions-open"]').click();
 const scenic=p.locator(ee+" [data-ee-scenic]"),area=scenic.locator("[data-ee-district-atmosphere]"),sound=area.locator('[data-ee="district-sound"]');
 const filter=key=>scenic.locator('[data-ee="attractions-filter"][data-key="'+key+'"]').click();
 const count=()=>p.evaluate(()=>window.__districtAudio.length);
 const before=await p.evaluate(()=>JSON.stringify(localStorage));
 assert.equal(await area.isVisible(),false);assert.equal(await count(),0);
 for(const [key,title] of [["mountain","峰をわたる風"],["water","水のきらめき"],["canyon","大地のこだま"],["stone","時をめぐる響き"]]){
   await filter(key);assert(await area.isVisible());assert.equal(await area.getAttribute("data-theme"),key);assert.equal(await area.locator("[data-ee-atmosphere-title]").textContent(),title);assert.equal(await sound.getAttribute("aria-pressed"),"false");assert(await area.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 }
 assert.equal(await count(),0);
 await filter("water");await sound.click();await p.waitForFunction(()=>document.querySelector("[data-ee-atmosphere-status]")?.textContent.includes("再生中"));
 assert.equal(await sound.getAttribute("aria-pressed"),"true");assert.equal(await count(),1);assert.equal(await p.evaluate(()=>window.__districtAudio[0].samples),176400);
 await filter("canyon");assert.equal(await sound.getAttribute("aria-pressed"),"false");
 assert.deepEqual(await p.evaluate(()=>[window.__districtAudio[0].stopped,window.__districtAudio[0].closed]),[1,1]);
 await sound.click();await p.waitForFunction(()=>window.__districtAudio[1]?.started===1);
 await p.evaluate(()=>window.__districtAudio[1].source.onended());assert.equal(await sound.getAttribute("aria-pressed"),"false");assert((await area.locator("[data-ee-atmosphere-status]").textContent()).includes("再生が終わりました"));
 await sound.click();await p.waitForFunction(()=>window.__districtAudio[2]?.started===1);await sound.click();
 assert.deepEqual(await p.evaluate(()=>[window.__districtAudio[2].stopped,window.__districtAudio[2].closed]),[1,1]);
 await filter("stone");await sound.click();await p.waitForFunction(()=>window.__districtAudio[3]?.started===1);
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await sound.getAttribute("aria-pressed"),"false");
 assert.equal(await p.evaluate(()=>window.__districtAudio[3].closed),1);
 await sound.click();await p.waitForFunction(()=>window.__districtAudio[4]?.started===1);
 await scenic.locator('[data-ee="attractions-back"]').click();assert.equal(await p.evaluate(()=>window.__districtAudio[4].closed),1);
 assert.equal(await scenic.isVisible(),false);assert.deepEqual(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("installed park art is explicit, verifies five files, and releases previews on image OFF",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,crypto=require("node:crypto"),slots=require("./entrance.js").PARK_ART_SLOTS,fixtures=new Map(),requests=[];
 let source=fs.readFileSync(path.join(root,"flight/entrance.js"),"utf8");
 for(const [i,draft] of Object.values(slots).entries()){
  const encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle=["#254b72","#a9d4f0","#12a5b3","#c56b39","#d1b27d"][i];ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",.8).split(",")[1];},i);
  const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex"),old='bytes:'+draft.bytes+',sha256:"'+draft.sha256+'"';
  assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');fixtures.set(draft.name,bytes);
 }
 await p.route(/\/flight\/entrance\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 let corrupt=false;
 await p.route(/\/\.park-art-preview\/[^/?]+\.webp$/,route=>{const name=route.request().url().split("/").pop();requests.push(name);const b=fixtures.get(name);return b?route.fulfill({status:200,contentType:"image/webp",body:corrupt&&name===slots.water.name?Buffer.alloc(b.length):b}):route.fulfill({status:404,body:"missing"});});
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="park-map-jump"]').click();
 const controls=p.locator(ee+" [data-ee-park-art-controls]"),map=p.locator(ee+" .ee-park-map"),images=map.locator('[data-ee-park-panorama] img,[data-ee-district-art] img');
 assert.deepEqual(requests,[]);await controls.locator("summary").click();assert.deepEqual(requests,[]);
 const before=await p.evaluate(()=>JSON.stringify(localStorage));
 await controls.locator('[data-ee="park-installed-load"]').click();
 await p.waitForFunction(()=>document.querySelector("[data-ee-park-art-batch-status]")?.textContent.includes("照合済み 5枚／不一致・重複 0枚"));
 assert.equal(requests.length,5);assert.equal(await images.count(),5);
 const urls=await images.evaluateAll(ns=>ns.map(n=>n.src));assert.equal(new Set(urls).size,5);
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await images.count(),0);
 assert(await p.evaluate(async urls=>(await Promise.all(urls.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),urls));
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(requests.length,5);
 if(!await controls.evaluate(n=>n.open))await controls.locator("summary").click();
 corrupt=true;await controls.locator('[data-ee="park-installed-load"]').click();
 await p.waitForFunction(()=>document.querySelector("[data-ee-park-art-batch-status]")?.textContent.includes("照合済み 4枚／不一致・重複 1枚"));
 assert.equal(await images.count(),4);assert.equal(await map.locator("[data-ee-water-art]").count(),0);
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("compact local artwork loads five small files and only the selected full image, with verified fallback",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,crypto=require("node:crypto"),lib=require("./entrance.js"),fixtures=new Map(),requests=[];
 let source=fs.readFileSync(path.join(root,"flight/entrance.js"),"utf8"),failFull=false;
 for(const [variant,slots] of [["full",lib.PARK_ART_SLOTS],["compact",lib.PARK_COMPACT_SLOTS]]){
  for(const [i,m] of Object.values(slots).entries()){
   const encoded=await p.evaluate(({i,w,h})=>{const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d");ctx.fillStyle=["#254b72","#a9d4f0","#12a5b3","#c56b39","#d1b27d"][i];ctx.fillRect(0,0,w,h);return c.toDataURL("image/webp",.8).split(",")[1];},{i,w:m.width,h:m.height});
   const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex");
   const old=variant==="full"?'bytes:'+m.bytes+',sha256:"'+m.sha256+'"':m.bytes+',"'+m.sha256+'"';
   const replacement=variant==="full"?'bytes:'+bytes.length+',sha256:"'+hash+'"':bytes.length+',"'+hash+'"';
   assert.equal(source.split(old).length,2);source=source.replace(old,replacement);fixtures.set(variant+"/"+m.name,bytes);
  }
 }
 await p.route(/\/flight\/entrance\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.route(/\/\.park-art-(?:compact-)?preview\/[^/?]+\.webp$/,route=>{
  const url=new URL(route.request().url()),variant=url.pathname.includes(".park-art-compact-preview/")?"compact":"full",name=url.pathname.split("/").pop(),key=variant+"/"+name;requests.push(key);
  const bytes=fixtures.get(key);return route.fulfill(bytes?{status:200,contentType:"image/webp",body:failFull&&variant==="full"?Buffer.alloc(bytes.length):bytes}:{status:404,body:"missing"});
 });
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="park-map-jump"]').click();
 const controls=p.locator(ee+" [data-ee-park-art-controls]"),map=p.locator(ee+" .ee-park-map"),gateway=p.locator(ee+" [data-ee-scenic-gateway]"),panel=p.locator(ee+" [data-ee-scenic]");
 const load=async()=>{if(!await controls.evaluate(n=>n.open))await controls.locator("summary").click();await controls.locator('[data-ee="park-compact-load"]').click();await p.waitForFunction(()=>document.querySelector("[data-ee-park-art-batch-status]")?.textContent.includes("照合済み 5枚"));};
 const before=await p.evaluate(()=>JSON.stringify(localStorage));assert.deepEqual(requests,[]);
 await load();assert.equal(requests.length,5);assert(requests.every(x=>x.startsWith("compact/")));
 const pics=map.locator('[data-ee-park-panorama] img,[data-ee-district-art] img');assert.equal(await pics.count(),5);assert.deepEqual(await pics.evaluateAll(ns=>ns.map(n=>n.naturalWidth)),[768,768,768,768,768]);
 const old=await map.locator("[data-ee-water-art] img").getAttribute("src");
 await map.locator('[data-ee="art-enter"][data-key="water"]').click();await p.waitForFunction(()=>document.querySelector("[data-ee-scenic-gateway]")?.dataset.artQuality==="full");
 assert.equal(requests.length,6);assert.equal(requests[5],"full/"+lib.PARK_ART_SLOTS.water.name);assert.equal(await gateway.locator("img").evaluate(n=>n.naturalWidth),1536);
 assert(await p.evaluate(async u=>fetch(u).then(()=>false,()=>true),old));const fullURL=await gateway.locator("img").getAttribute("src");
 await panel.locator('[data-ee="attractions-back"]').click();assert(await p.evaluate(async u=>fetch(u).then(()=>false,()=>true),fullURL));
 failFull=true;await load();const compactURL=await map.locator("[data-ee-canyon-art] img").getAttribute("src");
 await map.locator('[data-ee="art-enter"][data-key="canyon"]').click();await p.waitForFunction(()=>document.querySelector("[data-ee-gateway-quality]")?.textContent.includes("利用できない"));
 assert.equal(await gateway.getAttribute("data-art-quality"),"compact");assert.equal(await gateway.locator("img").getAttribute("src"),compactURL);assert.equal(await gateway.locator("img").evaluate(n=>n.naturalWidth),768);
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await gateway.locator("img").count(),0);assert(await p.evaluate(async u=>fetch(u).then(()=>false,()=>true),compactURL));
 assert.deepEqual(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("batch preview verifies five artworks and transfers only the chosen district into its cinematic gateway",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,crypto=require("node:crypto"),slots=require("./entrance.js").PARK_ART_SLOTS;
 let source=fs.readFileSync(path.join(root,"flight/entrance.js"),"utf8");const files=[];
 for(const [i,draft] of Object.values(slots).entries()){
  const encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle=["#254b72","#a9d4f0","#12a5b3","#c56b39","#d1b27d"][i];ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",.8).split(",")[1];},i);
  const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex"),old='bytes:'+draft.bytes+',sha256:"'+draft.sha256+'"';
  assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');files.push({name:draft.name,mimeType:"image/webp",buffer:bytes});
 }
 await p.route(/\/flight\/entrance\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="park-map-jump"]').click();
 const controls=p.locator(ee+" [data-ee-park-art-controls]"),batch=controls.locator("[data-ee-park-art-batch]"),map=p.locator(ee+" .ee-park-map"),gateway=p.locator(ee+" [data-ee-scenic-gateway]");
 const before=await p.evaluate(()=>JSON.stringify(localStorage));
 await controls.locator("summary").click();
 await batch.setInputFiles([...files,{...files[0],name:"unknown.webp"},files[0]]);
 await p.waitForFunction(()=>document.querySelector("[data-ee-park-art-batch-status]")?.textContent.includes("照合済み 5枚／不一致・重複 2枚"));
 const park=map.locator("[data-ee-park-panorama] img"),districts=map.locator("[data-ee-district-art] img");
 assert.equal(await park.count(),1);assert.equal(await districts.count(),4);assert.equal(await map.locator('[data-ee="art-enter"]').count(),4);
 const urls=await map.locator('[data-ee-park-panorama] img,[data-ee-district-art] img').evaluateAll(ns=>ns.map(n=>n.src));
 const selected=await map.locator("[data-ee-water-art] img").getAttribute("src");
 assert.equal(new Set(urls).size,5);
 await map.locator('[data-ee="art-enter"][data-key="water"]').click();await gateway.waitFor({state:"visible"});
 const panel=p.locator(ee+" [data-ee-scenic]");
 assert.equal(await gateway.getAttribute("data-theme"),"water");
 assert.equal(await gateway.locator("img").getAttribute("src"),selected);
 assert((await gateway.locator("figcaption").textContent()).includes("AI生成"));
 assert((await gateway.textContent()).includes("海・滝エリア"));
 assert.equal(await panel.locator("[data-scenic-key]").count(),2);
 assert.equal(await map.locator('[data-ee-park-panorama] img,[data-ee-district-art] img').count(),0);
 assert(await p.evaluate(async ({urls,selected})=>(await Promise.all(urls.map(async u=>{const ok=await fetch(u).then(r=>r.ok,()=>false);return ok===(u===selected);}))).every(Boolean),{urls,selected}));
 assert(await gateway.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await panel.locator('[data-ee="attractions-filter"][data-key="stone"]').click();
 assert.equal(await gateway.isVisible(),false);assert.equal(await gateway.locator("img").count(),0);
 assert(await p.evaluate(async u=>fetch(u).then(()=>false,()=>true),selected));
 await panel.locator('[data-ee="attractions-back"]').click();assert(await map.isVisible());
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.key),"water");
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.ee),"park-area");
 assert.deepEqual(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("five park artworks are independently verified and released by district or image OFF",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,crypto=require("node:crypto"),catalog=require("./entrance.js"),drafts=[catalog.PARK_ART_DRAFT,catalog.PARK_MOUNTAIN_DRAFT,catalog.PARK_WATER_DRAFT,catalog.PARK_CANYON_DRAFT,catalog.PARK_STONE_DRAFT];let source=fs.readFileSync(path.join(root,"flight/entrance.js"),"utf8");const files=[];
 for(const [i,draft] of drafts.entries()){
  const encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle=["#254b72","#a9d4f0","#12a5b3","#c56b39","#d1b27d"][i];ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",.8).split(",")[1];},i);
  const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex"),old='bytes:'+draft.bytes+',sha256:"'+draft.sha256+'"';
  assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');files.push({name:draft.name,mimeType:"image/webp",buffer:bytes});
 }
 await p.route(/\/flight\/entrance\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="park-map-jump"]').click();
 const controls=p.locator(ee+" [data-ee-park-art-controls]"),park=p.locator(ee+" [data-ee-park-panorama]"),mountain=p.locator(ee+" [data-ee-mountain-art]"),mountainInput=controls.locator("[data-ee-mountain-art-file]"),water=p.locator(ee+" [data-ee-water-art]"),waterInput=controls.locator("[data-ee-water-art-file]"),canyon=p.locator(ee+" [data-ee-canyon-art]"),canyonInput=controls.locator("[data-ee-canyon-art-file]"),stone=p.locator(ee+" [data-ee-stone-art]"),stoneInput=controls.locator("[data-ee-stone-art-file]");
 await controls.locator("summary").click();
 await controls.locator("[data-ee-park-art-file]").setInputFiles(files[0]);await park.waitFor({state:"visible"});
 const parkUrl=await park.locator("img").getAttribute("src");
 await mountainInput.setInputFiles(files[0]);await p.waitForFunction(()=>document.querySelector("[data-ee-mountain-art-status]")?.textContent.includes("一致しません"));
 assert.equal(await mountain.count(),0);assert(await park.isVisible());
 await mountainInput.setInputFiles(files[1]);await mountain.waitFor({state:"visible"});
 assert.equal(await mountain.locator("img").evaluate(n=>n.naturalWidth),1536);assert((await mountain.locator("figcaption").textContent()).includes("AI生成"));
 assert.equal(await mountain.evaluate(n=>n.closest(".ee-park-district")?.dataset.theme),"mountain");
 assert.equal(await park.locator("img").getAttribute("src"),parkUrl);
 const url=await mountain.locator("img").getAttribute("src");assert.notEqual(url,parkUrl);
 await waterInput.setInputFiles(files[1]);await p.waitForFunction(()=>document.querySelector("[data-ee-water-art-status]")?.textContent.includes("一致しません"));
 assert.equal(await water.count(),0);assert(await mountain.isVisible());assert(await park.isVisible());
 await waterInput.setInputFiles(files[2]);await water.waitFor({state:"visible"});
 assert.equal(await water.locator("img").evaluate(n=>n.naturalWidth),1536);
 assert.equal(await water.evaluate(n=>n.closest(".ee-park-district")?.dataset.theme),"water");
 assert((await water.locator("figcaption").textContent()).includes("サンゴ礁が実際に隣接"));
 assert.equal(await water.evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
 const waterUrl=await water.locator("img").getAttribute("src");
 await canyonInput.setInputFiles(files[2]);await p.waitForFunction(()=>document.querySelector("[data-ee-canyon-art-status]")?.textContent.includes("一致しません"));
 assert.equal(await canyon.count(),0);assert(await water.isVisible());assert(await mountain.isVisible());assert(await park.isVisible());
 await canyonInput.setInputFiles(files[3]);await canyon.waitFor({state:"visible"});
 assert.equal(await canyon.locator("img").evaluate(n=>n.naturalWidth),1536);
 assert.equal(await canyon.evaluate(n=>n.closest(".ee-park-district")?.dataset.theme),"canyon");
 assert((await canyon.locator("figcaption").textContent()).includes("地層の厚み"));
 assert.equal(await canyon.evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
 const canyonUrl=await canyon.locator("img").getAttribute("src");
 await stoneInput.setInputFiles(files[3]);await p.waitForFunction(()=>document.querySelector("[data-ee-stone-art-status]")?.textContent.includes("一致しません"));
 assert.equal(await stone.count(),0);assert(await canyon.isVisible());assert(await water.isVisible());assert(await mountain.isVisible());assert(await park.isVisible());
 await stoneInput.setInputFiles(files[4]);await stone.waitFor({state:"visible"});
 assert.equal(await stone.locator("img").evaluate(n=>n.naturalWidth),1536);
 assert.equal(await stone.evaluate(n=>n.closest(".ee-park-district")?.dataset.theme),"stone");
 assert((await stone.locator("figcaption").textContent()).includes("歴史的景観"));
 assert.equal(await stone.evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
 const stoneUrl=await stone.locator("img").getAttribute("src");assert.equal(new Set([parkUrl,url,waterUrl,canyonUrl,stoneUrl]).size,5);
 await controls.locator('[data-ee="stone-art-clear"]').click();assert.equal(await stone.count(),0);assert(await canyon.isVisible());assert(await water.isVisible());assert(await mountain.isVisible());assert(await park.isVisible());
 assert(await p.evaluate(async url=>fetch(url).then(()=>false,()=>true),stoneUrl));
 await stoneInput.setInputFiles(files[4]);await stone.waitFor({state:"visible"});const nextStoneUrl=await stone.locator("img").getAttribute("src");
 await controls.locator('[data-ee="canyon-art-clear"]').click();assert.equal(await canyon.count(),0);assert(await water.isVisible());assert(await mountain.isVisible());assert(await park.isVisible());
 assert(await p.evaluate(async url=>fetch(url).then(()=>false,()=>true),canyonUrl));
 await canyonInput.setInputFiles(files[3]);await canyon.waitFor({state:"visible"});const nextCanyonUrl=await canyon.locator("img").getAttribute("src");
 await controls.locator('[data-ee="water-art-clear"]').click();assert.equal(await water.count(),0);assert(await mountain.isVisible());assert(await park.isVisible());
 assert(await p.evaluate(async url=>fetch(url).then(()=>false,()=>true),waterUrl));
 await waterInput.setInputFiles(files[2]);await water.waitFor({state:"visible"});const nextWaterUrl=await water.locator("img").getAttribute("src");
 await controls.locator('[data-ee="mountain-art-clear"]').click();assert.equal(await mountain.count(),0);assert(await park.isVisible());assert(await water.isVisible());
 assert(await p.evaluate(async url=>fetch(url).then(()=>false,()=>true),url));
 await mountainInput.setInputFiles(files[1]);await mountain.waitFor({state:"visible"});const nextUrl=await mountain.locator("img").getAttribute("src");
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await park.locator("img").count(),0);assert.equal(await mountain.count(),0);assert.equal(await water.count(),0);assert.equal(await canyon.count(),0);assert.equal(await stone.count(),0);
 assert(await p.evaluate(async urls=>(await Promise.all(urls.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),[parkUrl,nextUrl,nextWaterUrl,nextCanyonUrl,nextStoneUrl]));
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("local fictional park panorama is verified before display and released on exit or image OFF",async()=>{const x=await newPage(320,720,{images:true});try{
 const p=x.page,crypto=require("node:crypto"),draft=require("./entrance.js").PARK_ART_DRAFT;
 const encoded=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle="#315e83";ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",.8).split(",")[1];});
 const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex"),old='bytes:'+draft.bytes+',sha256:"'+draft.sha256+'"';
 let source=fs.readFileSync(path.join(root,"flight/entrance.js"),"utf8");assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');
 await p.route(/\/flight\/entrance\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="park-map-jump"]').click();
 const controls=p.locator(ee+" [data-ee-park-art-controls]"),figure=p.locator(ee+" [data-ee-park-panorama]"),input=controls.locator("[data-ee-park-art-file]");
 await controls.locator("summary").click();
 assert.equal(await figure.isVisible(),false);assert.equal(await figure.locator("img").count(),0);
 const before=await p.evaluate(()=>JSON.stringify(localStorage));
 const file={name:draft.name,mimeType:"image/webp",buffer:bytes};
 await input.setInputFiles({...file,buffer:Buffer.alloc(bytes.length)});
 await p.waitForFunction(()=>document.querySelector("[data-ee-park-art-status]")?.textContent.includes("一致しません"));assert.equal(await figure.isVisible(),false);
 await input.setInputFiles(file);await figure.waitFor({state:"visible"});assert.equal(await figure.locator("img").evaluate(n=>n.naturalWidth),1536);
 assert((await figure.locator("figcaption").textContent()).includes("架空のパーク景観"));
 assert(await figure.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 const url=await figure.locator("img").getAttribute("src");assert(url.startsWith("blob:"));
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await controls.isVisible(),false);assert.equal(await figure.locator("img").count(),0);
 assert(await p.evaluate(async url=>fetch(url).then(()=>false,()=>true),url));
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await figure.isVisible(),false);
 if(!await controls.evaluate(n=>n.open))await controls.locator("summary").click();
 await input.setInputFiles(file);await figure.waitFor({state:"visible"});const second=await figure.locator("img").getAttribute("src");
 await p.locator(ee+' [data-ee="park-area"][data-key="water"]').click();assert.equal(await figure.locator("img").count(),0);
 assert(await p.evaluate(async url=>fetch(url).then(()=>false,()=>true),second));
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("visual park map uses twelve credited landmarks with image-off and focused direct navigation",async()=>{const x=await newPage(320,720,{images:true});try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="park-map-jump"]').click();
 const map=p.locator(ee+" .ee-park-map"),tiles=map.locator("[data-park-site]");
 assert.equal(await map.locator(".ee-park-district").count(),4);assert.equal(await tiles.count(),12);
 assert.deepEqual(await map.locator(".ee-park-district").evaluateAll(ns=>ns.map(n=>n.querySelectorAll("[data-park-site]").length)),[3,2,1,6]);
 assert.equal(await tiles.locator("img").count(),12);
 const sceneMetadata=require("./flight.js").SCENES;
 const credits=await tiles.evaluateAll(ns=>ns.map(n=>({key:n.dataset.parkSite,links:Array.from(n.querySelectorAll(".ee-park-scene-credit a"),a=>a.getAttribute("href"))})));
 assert.equal(new Set(credits.map(c=>c.key)).size,12);
 for(const c of credits){const scene=sceneMetadata[c.key];assert(scene);assert.deepEqual(c.links,[scene.source,scene.licenseUrl]);}
 assert.equal(await tiles.locator('[data-ee="park-site"]').count(),12);
 assert(await map.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await p.locator(ee+' [data-ee="images"]').click();
 assert.equal(await tiles.locator("img").count(),0);assert.equal(await tiles.locator(".ee-park-scene-fallback").count(),12);
 assert.equal(await tiles.locator(".ee-park-scene-credit a").count(),24);
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await tiles.locator("img").count(),12);
 await map.locator('[data-ee="park-site"][data-key="w-154"]').click();
 const panel=p.locator(ee+" [data-ee-scenic]");assert(await panel.isVisible());assert.equal(await panel.locator("[data-scenic-key]").count(),2);
 assert.equal(await p.evaluate(()=>document.activeElement.closest("[data-scenic-key]")?.dataset.scenicKey),"w-154");
 assert.equal(await map.locator("img").count(),0);
 await panel.locator('[data-ee="attractions-back"]').click();assert(await map.isVisible());assert.equal(await tiles.locator("img").count(),12);
 assert.equal(await p.evaluate(()=>document.activeElement.dataset.key),"w-154");assert.equal(await p.evaluate(()=>document.activeElement.dataset.ee),"park-site");
 assert.equal(await map.locator('[data-ee="park-site"]').count(),12);
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("visual park map retains all landmark buttons and source links on remote photo failure",async()=>{const x=await newPage(900,800);try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="park-map-jump"]').click();
 const map=p.locator(ee+" .ee-park-map");
 const last=map.locator('[data-park-site="himeji"]');
 await last.scrollIntoViewIfNeeded();await last.locator(".ee-park-scene-fallback").waitFor({state:"visible",timeout:10000});
 assert.equal(await map.locator('[data-ee="park-site"]').count(),12);assert.equal(await last.locator(".ee-park-scene-credit a").count(),2);
 await last.locator('[data-ee="park-site"]').click();assert(await p.locator(ee+" [data-ee-scenic]").isVisible());assert.equal(await p.evaluate(()=>document.activeElement.closest("[data-scenic-key]")?.dataset.scenicKey),"himeji");
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("scenic attraction directory filters twelve locations and opens a matching exhibit without WebGL",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-ee="attractions-open"]').click();
 const panel=p.locator(ee+" [data-ee-scenic]");await panel.waitFor({state:"visible"});
 assert.equal(await panel.locator("[data-scenic-key]").count(),12);
 assert.equal(await panel.locator('[data-ee="attractions-ride"]:enabled').count(),0);
 assert.equal(await panel.locator('[data-ee="attractions-exhibit"]:enabled').count(),12);
 assert.equal(await panel.locator(".ee-scenic-media").filter({hasText:"実写映像あり"}).count(),4);
 await panel.locator('[data-ee="attractions-filter"][data-key="water"]').click();
 assert.equal(await panel.locator("[data-scenic-key]").count(),2);
 assert.equal(await panel.locator('[data-ee="attractions-filter"][data-key="water"]').getAttribute("aria-pressed"),"true");
 await p.locator(ee+' [data-ee="images"]').click();
 assert.equal(await panel.locator("img").count(),0);
 assert.equal(await panel.locator("[data-scenic-key]").count(),2);
 await p.locator(ee+' [data-ee="images"]').click();
 assert.equal(await panel.locator("[data-scenic-key]").count(),2);
 assert(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await panel.locator('[data-ee="attractions-exhibit"][data-key="w-154"]').click();await visible(p,em+"[open]");
 assert.equal(await p.locator(ee).isVisible(),false);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("scenic directory launches exactly one named attraction and keeps the original park entrance",async()=>{const x=await newPage(1000,820,{map:true,images:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"flight");
 await p.locator(ee+' [data-ee="attractions-open"]').click();
 const panel=p.locator(ee+" [data-ee-scenic]");await panel.locator('[data-ee="attractions-filter"][data-key="canyon"]').click();
 assert.equal(await panel.locator("[data-scenic-key]").count(),1);
 await panel.locator('[data-ee="attractions-back"]').click();
 assert.equal(await panel.isVisible(),false);assert(await p.locator(ee+' [data-ee="attractions-open"]').isVisible());
 await p.locator(ee+' [data-ee="attractions-open"]').click();
 await panel.locator('[data-ee="attractions-ride"][data-key="w-75"]').click();
 const root=p.locator("#ef-root");await root.waitFor({state:"visible"});
 assert.equal(await root.locator("[data-ef-step]").textContent(),"1 / 1");
 assert((await root.locator("[data-ef-attraction]").textContent()).includes("大地に刻まれた大峡谷"));
 assert.equal(await root.getAttribute("data-attraction-theme"),"canyon");
 await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("named attractions follow route stops, hide in wide mode and clear on night or unsupported sites",async()=>{const x=await newPage(1000,820,{map:true,images:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"flight");await p.locator(ee+' [data-key="flight"]').first().click();
 const root=p.locator("#ef-root"),label=root.locator("[data-ef-attraction]"),next=root.locator('[data-ef="next"]');
 const selectRoute=key=>root.locator('[data-ef="route"][data-ef-key="'+key+'"]').click();
 await selectRoute("world");
 const expected=[["雲の向こうの富士山","mountain"],["山の尾根をつなぐ長城","stone"],["森と水に囲まれた寺院","stone"],["砂漠の巨大建築","stone"],["大地に刻まれた大峡谷","canyon"],["山あいの石の街","stone"],["水しぶきの大パノラマ","water"],["青い海のサンゴ礁","water"]];
 for(const [i,[title,theme]] of expected.entries()){
  assert((await label.textContent()).includes(title));assert(await label.isVisible());assert.equal(await root.getAttribute("data-attraction-theme"),theme);assert.equal(await root.locator("[data-ef-step]").textContent(),(i+1)+" / 8");
  if(i===0){await root.locator('[data-ef="wide"]').click();assert.equal(await label.isVisible(),false);await root.locator('[data-ef="wide"]').click();assert(await label.isVisible());}
  if(i===4){await p.waitForFunction(()=>document.querySelector("[data-ef-scene]")?.dataset.cameraStyle==="canyon");assert.equal(await root.locator("[data-ef-scene] img").evaluate(n=>getComputedStyle(n).animationName),"none");}
  if(i<expected.length-1)await next.click();
 }
 await root.locator('[data-ef="flight-settings"]').click();await root.locator('[data-ef-view="flying"] [data-ef="lobby"]').click();assert.equal(await root.getAttribute("data-attraction-theme"),null);assert.equal(await label.textContent(),"");
 await selectRoute("night");assert.equal(await label.isVisible(),false);assert.equal(await root.getAttribute("data-attraction-theme"),null);
 await root.locator('[data-ef="flight-settings"]').click();await root.locator('[data-ef-view="flying"] [data-ef="lobby"]').click();await selectRoute("japan");assert.equal(await label.isVisible(),false);assert.equal(await root.getAttribute("data-attraction-theme"),null);
 await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("history theater compares four sites without map and separates evidence from local art",async()=>{const x=await newPage(390,844,{images:true});try{const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-key="history-gallery"]').click();await visible(p,em+"[open]");assert.equal(await p.locator(em+' [data-em="card"]').count(),4);await p.locator(em+' [data-em="card"][data-key="w-668"]').click();assert.equal(await p.locator(em+" [data-em-compare]").count(),3);assert((await p.locator(em+' [data-em-compare="history"]').textContent()).includes("1866年"));assert((await p.locator(em+' [data-em-compare="then"]').textContent()).includes("12世紀"));await p.locator(em+' [data-em-evidence-answer="1"]').click();assert((await p.locator(em+" [data-em-evidence-feedback]").textContent()).includes("もう一度"));await p.locator(em+' [data-em-evidence-answer="0"]').click();assert((await p.locator(em+" [data-em-evidence-feedback]").textContent()).includes("正解"));await p.locator(em+" .em-local-preview summary").click();await p.locator(em+" [data-em-compare-file]").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:pixel});await visible(p,em+" .em-local-preview .em-compare-image img");assert((await p.locator(em+" .em-local-preview").textContent()).includes("未検証"));await p.locator(em+" [data-em-compare-clear]").click();assert.equal(await p.locator(em+" .em-local-preview img").count(),0);await p.locator(em+' [data-em="photo"]').click();assert.equal(await p.locator(em+" .em-compare-card img").count(),0);assert.equal(await p.locator(em+" .em-local-preview").count(),0);assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);await p.locator(em+' [data-em="close"]').click();assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("atlas compares two credited photos independently and preserves museum records",async()=>{const x=await newPage(1000,820,{images:true});try{
 const p=x.page,highRequests=[];p.on("request",r=>{if(/upload\.wikimedia\.org\/wikipedia\/commons\/|\/3840px-/.test(r.url()))highRequests.push(r.url());});
 await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-key="atlas"]').click();await visible(p,em+"[open]");assert.equal(await p.locator(em+' [data-em="atlas-toggle"]').count(),12);
 await p.locator(em+' [data-em="atlas-preset"][data-key="mountains"]').click();await visible(p,em+' [data-em-atlas-pane="fuji"] img:not([hidden])');await visible(p,em+' [data-em-atlas-pane="w-120"] img:not([hidden])');
 const a=p.locator(em+' [data-em-atlas-pane="fuji"]'),b=p.locator(em+' [data-em-atlas-pane="w-120"]');assert.equal(highRequests.length,0);
 await a.locator("[data-em-atlas-quality]").click();await p.waitForFunction(()=>document.querySelector('[data-em-atlas-pane="fuji"] [data-em-atlas-status]')?.textContent.startsWith("高精細表示："));assert.equal(await a.locator("[data-em-atlas-quality]").getAttribute("aria-pressed"),"true");assert.equal(await b.locator("[data-em-atlas-quality]").getAttribute("aria-pressed"),"false");
 await a.locator("[data-em-atlas-zoom]").click();assert(await a.locator(".em-atlas-image").evaluate(n=>n.classList.contains("is-zoomed")));assert.equal(await b.locator(".em-atlas-image").evaluate(n=>n.classList.contains("is-zoomed")),false);
 await a.locator('[data-em="atlas-detail"]').click();await visible(p,em+" [data-em-detail] h2");assert.equal(await p.locator(em+" [data-em-atlas-pane]").count(),0);await p.locator(em+' [data-em="list"]').click();assert.equal(await p.locator(em+" [data-em-atlas-pane]").count(),2);
 await p.locator(em+' [data-em="atlas-toggle"][data-key="fuji"]').click();assert.equal(await p.locator(em+" [data-em-atlas-pane]").count(),1);await p.locator(em+' [data-em="atlas-toggle"][data-key="himeji"]').click();assert.equal(await p.locator(em+" [data-em-atlas-pane]").count(),2);
 await p.locator(em+' [data-em="photo"]').click();assert.equal(await p.locator(em+" [data-em-atlas-pane] img").count(),0);assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);
 await p.locator(em+' [data-em="close"]').click();assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("atlas high resolution failure falls back to standard and narrow comparison stays within viewport",async()=>{const x=await newPage(320,568,{images:true});try{const p=x.page;await p.route("**/3840px-*",r=>r.abort());await p.goto(origin);await p.locator(ee+' [data-key="atlas"]').click();await p.locator(em+' [data-em="atlas-preset"][data-key="valleys"]').click();const a=p.locator(em+' [data-em-atlas-pane="w-308"]');await visible(p,em+' [data-em-atlas-pane="w-308"] img:not([hidden])');await a.locator("[data-em-atlas-quality]").click();await p.waitForFunction(()=>document.querySelector('[data-em-atlas-pane="w-308"] [data-em-atlas-status]')?.textContent.startsWith("高精細取得失敗・標準表示："));assert.equal(await a.locator("[data-em-atlas-quality]").getAttribute("aria-pressed"),"false");assert.equal(await p.locator(em+" [data-em-atlas]").evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("park zones organize all attractions and allow returning from museum and missions without WebGL",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");assert.equal(await p.locator(ee+" [data-ee-zone]").count(),3);assert.equal(await p.locator(ee+" [data-ee-zone] .ee-card-action").count(),14);
 await p.locator(ee+' [data-ee="zone"][data-zone="observe"]').click();assert.equal(await p.evaluate(()=>document.activeElement.id),"ee-zone-observe");assert.equal(await p.locator(ee+' [data-ee-zone="observe"] .ee-card-action').count(),7);
 await p.locator(ee+' [data-key="atlas"]').click();await visible(p,em+"[open]");await p.locator(em+' [data-em="park"]').click();await visible(p,ee+"[open]");assert.equal(await p.locator(em).isVisible(),false);
 await p.locator(ee+' [data-ee="zone"][data-zone="explore"]').click();await p.locator(ee+' [data-ee-zone="explore"] [data-key="expedition"]').click();await visible(p,ex+"[open]");await p.locator(ex+' [data-ex="park"]').click();await visible(p,ee+"[open]");assert.equal(await p.locator(ex).isVisible(),false);assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("completed scenic flight opens matching formation theater and skipped sites earn no suggestions",async()=>{const x=await newPage(1000,820,{map:true,images:true,motion:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"cinema");await p.clock.install();await p.locator(ee+' [data-key="cinema"]').click();
 const root=p.locator("#ef-root"),arrive=root.locator('[data-ef="arrive-view"]'),step=root.locator("[data-ef-step]");
 await arrive.click();assert.equal(await root.getAttribute("data-theater-phase"),"view");
 await p.clock.fastForward(41000);assert.equal(await step.textContent(),"2 / 3");
 await root.locator('[data-ef="next"]').click();await root.locator('[data-ef="next"]').click();await visible(p,'#ef-root [data-ef-view="done"]');
 const choices=root.locator('[data-ef="park-next"][data-ef-key^="geology:"]');
 assert.deepEqual(await choices.evaluateAll(ns=>ns.map(n=>n.dataset.efKey)),["geology:fuji"]);
 const before=await p.evaluate(()=>JSON.stringify(localStorage));assert.deepEqual(await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem("sekaiisan-earth-flight-v1")).visits)),["fuji"]);
 await choices.click();await visible(p,em+"[open]");
 const g=p.locator(em+" [data-em-geology]"),toggle=g.locator("[data-em-geology-theater-toggle]");
 assert.equal(await toggle.getAttribute("aria-pressed"),"true");assert.equal(await g.locator("[data-em-geology-chapter-progress]").evaluate(n=>n.value),1);assert(await toggle.evaluate(n=>n===document.activeElement));
 await p.locator(em+' [data-em="close"]').click();assert(await root.locator('[data-ef-view="done"]').isVisible());
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("story completion can visit mission board and return; park exit confirmation protects temporary notes",async()=>{const x=await newPage(768,900,{map:true,images:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"flight");await p.locator(ee+' [data-key="flight"]').first().click();await p.locator('#ef-root [data-ef="story-route"][data-ef-key="nature-water"]').click();
 for(let i=0;i<3;i++)await p.locator('#ef-root [data-ef="next"]').click();
 await visible(p,'#ef-root [data-ef-next-park]');assert.equal(await p.locator('#ef-root [data-ef="park-next"]').count(),1);
 const note=p.locator("[data-ef-story-note]").first();await note.fill("メモを残している");
 await p.locator('#ef-root [data-ef="park-next"][data-ef-key="missions"]').click();await visible(p,ex+"[open]");await p.locator(ex+' [data-ex="close"]').click();assert.equal(await note.inputValue(),"メモを残している");
 const park=p.locator('#ef-root [data-ef="park"]');p.once("dialog",d=>d.dismiss());await park.click();assert.equal(await note.inputValue(),"メモを残している");assert(await p.locator('#ef-root [data-ef-view="done"]').isVisible());
 for(const action of ["passport","lobby","exit"]){p.once("dialog",d=>d.dismiss());await p.locator('#ef-root [data-ef="'+action+'"]:visible').first().click();assert.equal(await note.inputValue(),"メモを残している");assert(await p.locator('#ef-root [data-ef-view="done"]').isVisible());}
 p.once("dialog",d=>d.dismiss());await p.keyboard.press("Escape");assert.equal(await note.inputValue(),"メモを残している");
 p.once("dialog",d=>d.accept());await park.click();await visible(p,ee+"[open]");assert.equal(await p.locator("#ef-root").isVisible(),false);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("multi-angle gallery opens four exhibits, switches media, compares and zooms with no map",async()=>{const x=await newPage(1000,820,{images:true});try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-key="gallery"]').click();await visible(p,em+"[open]");assert.equal(await p.locator(em+' [data-em="card"]').count(),4);
 await p.locator(em+' [data-em="card"][data-key="w-86"]').click();await visible(p,em+" [data-em-deep-gallery]");assert.equal(await p.locator(em+' .em-gallery-tray [data-em="gallery-select"]').count(),5);
 await p.locator(em+' .em-gallery-tray [data-em="gallery-select"][data-key="pyramid-complex"]').click();await visible(p,em+' [data-em-gallery-primary="pyramid-complex"] .em-image img');assert((await p.locator(em+' [data-em-gallery-primary="pyramid-complex"] [data-em-original-size]').textContent()).includes("15,000"));assert((await p.locator(em+" [data-em-display-size]").textContent()).includes("1 × 1 px"));
 await p.locator(em+' [data-em="gallery-compare"][data-key="archive"]').click();await visible(p,em+' [data-em-gallery-secondary="archive"]');assert((await p.locator(em+' [data-em-gallery-secondary="archive"]').textContent()).includes("1857年"));
 await p.locator(em+' [data-em="high"]').click();await visible(p,em+' [data-em-gallery-primary="pyramid-complex"] .em-image img');await p.locator(em+' [data-em="zoom"][data-key="1"]').click();assert.equal(await p.locator(em+" .em-zoom").textContent(),"1.5倍");
 await p.locator(em+' [data-em-gallery-secondary="archive"] [data-em="gallery-select"]').click();assert(await p.locator(em+' [data-em-gallery-primary="archive"]').isVisible());assert(await p.locator(em+' [data-em-gallery-secondary="pyramid-complex"]').isVisible());
 await p.locator(em+' [data-em="photo"]').click();assert.equal(await p.locator(em+" [data-em-deep-gallery] img").count(),0);assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);
 await p.locator(em+' [data-em="park"]').click();await visible(p,ee+"[open]");assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("gallery mobile distinguishes missing reconstruction and retained historical source",async()=>{const x=await newPage(320,568,{images:true});try{const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="card"][data-key="himeji"]').click();assert.equal(await p.locator(em+' .em-gallery-tray [data-em="gallery-select"]').count(),5);assert((await p.locator(em+" [data-em-deep-gallery]").textContent()).includes("専門監修は未実施"));await p.locator(em+' .em-gallery-tray [data-em="gallery-select"][data-key="stone-wall"]').click();await visible(p,em+' [data-em-gallery-primary="stone-wall"] .em-image img');assert.equal(await p.locator(em+" [data-em-deep-gallery]").evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("gallery combines structural illustration metadata and temporary local image with real photos",async()=>{const x=await newPage(768,900,{images:true});try{const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="card"][data-key="w-274"]').click();assert.equal(await p.locator(em+' .em-gallery-tray [data-em="gallery-select"]').count(),5);assert((await p.locator(em+' .em-gallery-tray [data-key="structure"]').textContent()).includes("AI構造解説"));await p.locator(em+' .em-gallery-tray [data-key="terraces"]').click();await p.locator(em+" .em-gallery-local-controls summary").click();await p.locator(em+" [data-em-gallery-file]").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:pixel});await visible(p,em+' [data-em-gallery-secondary="local"] img');assert((await p.locator(em+' [data-em-gallery-secondary="local"]').textContent()).includes("未検証"));await p.locator(em+' .em-gallery-tray [data-key="stone-walls"]').click();await visible(p,em+' [data-em-gallery-secondary="local"] img');await p.locator(em+' [data-em="photo"]').click();assert.equal(await p.locator(em+' [data-em-gallery-secondary="local"]').count(),0);assert.equal(await p.locator(em+" [data-em-gallery-file]").count(),0);assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("Angkor recommended photo and illustration pair distinguishes evidence and handles missing asset",async()=>{const x=await newPage(768,900,{images:true});try{const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="card"][data-key="w-668"]').click();assert.equal(await p.locator(em+' .em-gallery-tray [data-em="gallery-select"]').count(),5);await p.locator(em+' [data-em="gallery-preset"][data-key="art"]').click();await visible(p,em+' [data-em-gallery-primary="western-causeway"] .em-image img');await visible(p,em+' [data-em-gallery-secondary="layout"]');assert((await p.locator(em+' [data-em-gallery-secondary="layout"]').textContent()).includes("実写ではない"));assert((await p.locator(em+" [data-em-gallery-preset-question]").textContent()).includes("実際の写真"));await p.locator(em+' [data-em="photo"]').click();assert.equal(await p.locator(em+" [data-em-deep-gallery] img").count(),0);assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("Himeji art pair, observation points and verified pack rejection are available on mobile",async()=>{const x=await newPage(390,844,{images:true});try{const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+" .em-asset-pack summary").click();await p.locator(em+" [data-em-asset-files]").setInputFiles({name:"himeji-v126.webp",mimeType:"image/webp",buffer:pixel});await p.waitForFunction(()=>document.querySelector("[data-em-asset-status]")?.textContent.includes("不一致：1枚"));await p.locator(em+' [data-em="card"][data-key="himeji"]').click();assert.equal(await p.locator(em+" [data-em-asset-files]").count(),1);assert.equal(await p.locator(em+" [data-em-list] [data-em-asset-files]").count(),0);await p.locator(em+' [data-em="gallery-preset"][data-key="art"]').click();await visible(p,em+' [data-em-gallery-secondary="castle"]');assert((await p.locator(em+' [data-em-gallery-secondary="castle"]').textContent()).includes("実写ではない"));await p.locator(em+' .em-gallery-tray [data-key="castle"]').click();assert.equal(await p.locator(em+' [data-em="gallery-focus"]').count(),3);await p.locator(em+' [data-em="gallery-focus"][data-key="roof"]').click();assert((await p.locator(em+' [data-em-focus-status]').textContent()).includes("重なる屋根"));await p.locator(em+' [data-em="photo"]').click();assert.equal(await p.locator(em+" [data-em-asset-files]").count(),0);assert.equal(await p.locator(em+" [data-em-deep-gallery] img").count(),0);await p.locator(em+' [data-em="list"]').click();assert.equal(await p.locator(em+" [data-em-detail] [data-em-deep-gallery]").count(),0);assert.equal(await p.locator(em+" [data-em-asset-files]").count(),0);await p.locator(em+' [data-em="photo"]').click();assert.equal(await p.locator(em+" [data-em-asset-files]").count(),1);await p.locator(em+' [data-em="card"][data-key="himeji"]').click();assert.equal(await p.locator(em+" [data-em-asset-files]").count(),1);assert.equal(await p.locator(em+" [data-em-list] [data-em-asset-files]").count(),0);assert.deepEqual(x.errors,[]);}finally{await x.close();}});

test("multi-angle gallery supports independent secondary zoom and high-resolution fallback",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page;await p.route("**/3840px-*",r=>r.abort());await p.goto(origin);
 await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="card"][data-key="w-86"]').click();
 await p.locator(em+' [data-em="gallery-preset"][data-key="perspective"]').click();
 const primary=p.locator(em+' [data-em-gallery-primary="pyramid-complex"]'),secondary=p.locator(em+' [data-em-gallery-secondary="great-pyramid"]');
 await primary.locator(".em-image img").waitFor({state:"visible"});
 await secondary.locator(".em-secondary-viewer img:not([hidden])").waitFor({state:"visible"});
 await primary.locator('[data-em="zoom"][data-key="1"]').click();
 await secondary.locator("[data-em-secondary-plus]").click();await secondary.locator("[data-em-secondary-plus]").click();
 assert.equal(await primary.locator(".em-zoom").textContent(),"1.5倍");
 assert.equal(await secondary.locator("[data-em-secondary-zoom]").textContent(),"2倍");
 await secondary.locator("[data-em-secondary-quality]").click();
 await p.waitForFunction(()=>document.querySelector('[data-em-gallery-secondary="great-pyramid"] [data-em-secondary-status]')?.textContent.startsWith("高精細取得失敗・標準表示："));
 assert.equal(await secondary.locator("[data-em-secondary-quality]").getAttribute("aria-pressed"),"false");
 assert.equal(await secondary.locator("[data-em-secondary-zoom]").textContent(),"全体");
 assert.equal(await primary.locator(".em-zoom").textContent(),"1.5倍");
 assert.equal(await p.locator(em+" [data-em-deep-gallery]").evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
 await p.locator(em+' [data-em="photo"]').click();
 assert.equal(await p.locator(em+" [data-em-deep-gallery] img").count(),0);
 assert.equal(await p.locator(em+" [data-em-secondary-quality]").count(),0);
 assert((await primary.textContent()).includes("原本・出典"));
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("five-lens navigation switches evidence pairs without WebGL and preserves image OFF",async()=>{const x=await newPage(320,740,{images:true});try{
 const p=x.page;await p.goto(origin);
 await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="card"][data-key="himeji"]').click();
 const lenses=p.locator(em+' [data-em="gallery-lens"]');
 assert.equal(await lenses.count(),5);
 for(const [id,primary,secondary] of [["overview","overview",null],["near","keep-wall",null],["detail","stone-wall",null],["structure","castle","keep-wall"],["history","archive","overview"]]){
   const b=p.locator(em+' [data-em="gallery-lens"][data-key="'+id+'"]');await b.click();
   assert.equal(await b.getAttribute("aria-pressed"),"true");
   assert.equal(await p.locator(em+' [data-em="gallery-lens"][aria-pressed="true"]').count(),1);
   assert.equal(await p.locator(em+" [data-em-gallery-primary]").getAttribute("data-em-gallery-primary"),primary);
   const other=p.locator(em+" [data-em-gallery-secondary]");
   assert.equal(await other.count(),secondary?1:0);if(secondary)assert.equal(await other.getAttribute("data-em-gallery-secondary"),secondary);
   assert((await p.locator(em+" [data-em-lens-question]").textContent()).includes("ミッション"));
 }
 await p.locator(em+' [data-em="photo"]').click();
 await p.locator(em+' [data-em="gallery-lens"][data-key="structure"]').click();
 assert.equal(await p.locator(em+" [data-em-deep-gallery] img").count(),0);
 assert((await p.locator(em+' [data-em-gallery-primary="castle"]').textContent()).includes("実写ではない"));
 assert((await p.locator(em+" [data-em-lens-question]").textContent()).includes("実測図ではない"));
 assert.equal(await p.locator(em+" [data-em-deep-gallery]").evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
 await p.locator(em+' .em-gallery-tray [data-key="stone-wall"]').click();
 assert((await p.locator(em+" [data-em-lens-question]").textContent()).includes("自由観察中"));
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("geology lab works on a narrow display without WebGL, preserves the stage across photo changes and allows retries",async()=>{const x=await newPage(320,740,{images:true});try{
 const p=x.page;await p.goto(origin);
 await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 assert.equal(await p.locator(em+' [data-em="card"]').count(),3);
 await p.locator(em+' [data-em="card"][data-key="fuji"]').click();
 const g=p.locator(em+" [data-em-geology]");
 assert.equal(await g.locator("[data-em-geology-step]").count(),4);
 assert((await g.textContent()).includes("文化遺産"));
 await g.locator("[data-em-geology-next]").click();
 assert((await g.locator("[data-em-geology-stage]").textContent()).includes("噴火と溶岩"));
 await g.locator('[data-em-geology-step="3"]').click();
 assert.equal(await g.locator("[data-em-geology-next]").isDisabled(),true);
 await g.locator('[data-em-geology-answer="0"]').click();assert((await g.locator("[data-em-geology-result]").textContent()).includes("もう一度"));
 await g.locator('[data-em-geology-answer="1"]').click();assert((await g.locator("[data-em-geology-result]").textContent()).includes("正解"));
 await p.locator(em+' [data-em="photo"]').click();
 assert.equal(await g.locator("img").count(),0);
 assert.equal(await g.locator('[data-em-geology-step="3"]').getAttribute("aria-pressed"),"true");
 assert((await g.locator("[data-em-geology-result]").textContent()).includes("正解"));
 assert.equal(await g.evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
 await p.locator(em+' [data-em="list"]').click();await p.locator(em+' [data-em="card"][data-key="w-75"]').click();
 assert((await g.locator("[data-em-geology-stage]").textContent()).includes("岩ができる"));
 assert((await g.locator("[data-em-geology-result]").textContent()).includes("答えを選んで"));
 await g.locator('[data-em-geology-answer="0"]').click();assert((await g.locator("[data-em-geology-result]").textContent()).includes("正解"));
 await p.locator(em+' [data-em="list"]').click();await p.locator(em+' [data-em="card"][data-key="w-308"]').click();
 await g.locator('[data-em-geology-step="2"]').click();assert((await g.locator("[data-em-geology-stage]").textContent()).includes("U字谷"));
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("geology formation art is stage-specific, supports local preview and releases it on photo OFF",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();
 await p.locator(em+' [data-em="filter"][data-key="geology"]').click();await p.locator(em+' [data-em="card"][data-key="fuji"]').click();
 const g=p.locator(em+" [data-em-geology]"),art=g.locator("[data-em-geology-art]");
 assert((await art.textContent()).includes("形成イラスト"));
 await g.locator("[data-em-geology-stage-teacher] summary").click();await g.locator("[data-em-geology-art-file]").setInputFiles({name:"sample.png",mimeType:"image/png",buffer:pixel});
 await p.waitForFunction(()=>document.querySelector("[data-em-geology-art-status]")?.textContent.includes("端末内試作・未検証"));
 const stage0=await art.locator("img:not([hidden])").getAttribute("src");assert(stage0.startsWith("blob:"));
 await art.locator("[data-em-geology-art-zoom]").click();assert.equal(await art.locator("[data-em-geology-art-zoom]").getAttribute("aria-pressed"),"true");
 await g.locator('[data-em-geology-step="1"]').click();
 assert.equal(await art.locator('img[src^="blob:"]').count(),0);
 await g.locator("[data-em-geology-stage-teacher] summary").click();await g.locator("[data-em-geology-art-file]").setInputFiles({name:"sample2.png",mimeType:"image/png",buffer:pixel});
 await p.waitForFunction(()=>document.querySelector("[data-em-geology-art-status]")?.textContent.includes("端末内試作・未検証"));
 const stage1=await art.locator("img:not([hidden])").getAttribute("src");assert.notEqual(stage0,stage1);
 await g.locator('[data-em-geology-step="0"]').click();await art.locator("img:not([hidden])").waitFor({state:"visible"});assert.equal(await art.locator("img").getAttribute("src"),stage0);
 await p.locator(em+' [data-em="photo"]').click();assert.equal(await art.locator("img").count(),0);assert.equal(await g.locator("[data-em-geology-art-file]").count(),0);assert.equal(await g.locator("[data-em-geology-stage-teacher]").isVisible(),false);
 assert.equal(await p.evaluate(async urls=>(await Promise.all(urls.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),[stage0,stage1]),true);
 await p.locator(em+' [data-em="photo"]').click();assert.equal(await art.locator('img[src^="blob:"]').count(),0);
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("geology continuous observation is opt-in, pausable, restartable and stops after the fourth stage",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page;await p.goto(origin);
 await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();await p.locator(em+' [data-em="card"][data-key="fuji"]').click();
 const g=p.locator(em+" [data-em-geology]"),play=g.locator("[data-em-geology-play]"),stage=g.locator("[data-em-geology-stage]");
 await p.clock.install();
 await p.clock.fastForward(11000);assert((await stage.textContent()).includes("以前の火山"));assert.equal(await play.getAttribute("aria-pressed"),"false");
 await play.click();await p.clock.fastForward(11000);assert((await stage.textContent()).includes("噴火と溶岩"));
 await play.click();await p.clock.fastForward(21000);assert((await stage.textContent()).includes("噴火と溶岩"));
 await g.locator('[data-em-geology-speed="20000"]').click();await play.click();await p.clock.fastForward(11000);assert((await stage.textContent()).includes("噴火と溶岩"));
 await p.clock.fastForward(10000);assert((await stage.textContent()).includes("山の形が変わる"));
 await p.clock.fastForward(21000);assert((await stage.textContent()).includes("今の富士山"));
 await p.clock.fastForward(21000);assert.equal(await play.getAttribute("aria-pressed"),"false");assert((await g.locator("[data-em-geology-playback-status]").textContent()).includes("観察が終わった"));
 await g.locator("[data-em-geology-restart]").click();assert((await stage.textContent()).includes("以前の火山"));
 await play.click();await g.locator('[data-em-geology-step="2"]').click();assert.equal(await play.getAttribute("aria-pressed"),"false");
 await play.click();await p.locator(em+' [data-em="photo"]').click();assert.equal(await play.getAttribute("aria-pressed"),"false");await p.clock.fastForward(21000);assert((await stage.textContent()).includes("山の形が変わる"));
 await play.click();await p.locator(em+' [data-em="list"]').click();await p.clock.fastForward(21000);assert.equal(await p.locator(em+" [data-em-geology]").count(),0);
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("geology stage comparison is optional, displays six pairs and retains text when images are OFF",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();
 await p.locator(em+' [data-em="filter"][data-key="geology"]').click();await p.locator(em+' [data-em="card"][data-key="fuji"]').click();
 const g=p.locator(em+" [data-em-geology]"),compare=g.locator("[data-em-geology-comparison]"),toggle=compare.locator("[data-em-geology-compare-toggle]"),art=g.locator("[data-em-geology-art]");
 assert.equal(await toggle.getAttribute("aria-expanded"),"false");
 await g.locator("[data-em-geology-stage-teacher] summary").click();await g.locator("[data-em-geology-art-file]").setInputFiles({name:"stage1.png",mimeType:"image/png",buffer:pixel});
 await p.waitForFunction(()=>document.querySelector("[data-em-geology-art-status]")?.textContent.includes("端末内試作・未検証"));
 const first=await art.locator("img:not([hidden])").getAttribute("src");
 await g.locator('[data-em-geology-step="1"]').click();
 await g.locator("[data-em-geology-stage-teacher] summary").click();await g.locator("[data-em-geology-art-file]").setInputFiles({name:"stage2.png",mimeType:"image/png",buffer:pixel});
 await p.waitForFunction(()=>document.querySelector("[data-em-geology-art-status]")?.textContent.includes("端末内試作・未検証"));
 const second=await art.locator("img:not([hidden])").getAttribute("src");
 await toggle.click();assert.equal(await toggle.getAttribute("aria-expanded"),"true");
 assert.equal(await compare.locator("[data-em-geology-pair]").count(),6);
 await compare.locator('[data-em-geology-pair="0-1"]').click();
 assert.equal(await compare.locator('[data-em-geology-compare-pane="0"] img').getAttribute("src"),first);
 assert.equal(await compare.locator('[data-em-geology-compare-pane="1"] img').getAttribute("src"),second);
 assert((await compare.locator("[data-em-geology-compare-question]").textContent()).includes("積み重なった"));
 const before=compare.locator('[data-em-geology-compare-pane="0"]'),after=compare.locator('[data-em-geology-compare-pane="1"]');
 const single=compare.locator('[data-em-geology-compare-view="single"]'),both=compare.locator('[data-em-geology-compare-view="side-by-side"]');
 assert.equal(await both.getAttribute("aria-pressed"),"true");
 await single.click();assert.equal(await single.getAttribute("aria-pressed"),"true");assert.equal(await before.isVisible(),true);assert.equal(await after.isVisible(),false);
 await compare.locator('[data-em-geology-compare-side="1"]').click();assert.equal(await before.isVisible(),false);assert.equal(await after.isVisible(),true);
 const zoom=after.locator('[data-em-geology-compare-zoom="1"]');await zoom.click();assert.equal(await zoom.getAttribute("aria-pressed"),"true");assert.equal(await after.locator(".em-geology-compare-image.is-zoomed").count(),1);
 assert.equal(await compare.evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
 await zoom.click();assert.equal(await zoom.getAttribute("aria-pressed"),"false");
 await both.click();assert.equal(await before.isVisible(),true);assert.equal(await after.isVisible(),true);assert.equal(await compare.locator("[data-em-geology-compare-sides]").isVisible(),false);
 await single.click();await compare.locator('[data-em-geology-pair="0-3"]').click();assert.equal(await compare.locator('[data-em-geology-compare-side="0"]').getAttribute("aria-pressed"),"true");
 await compare.locator('[data-em-geology-pair="0-1"]').click();await compare.locator('[data-em-geology-compare-view="side-by-side"]').click();
 assert.equal(await compare.evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
 await p.locator(em+' [data-em="photo"]').click();assert.equal(await toggle.getAttribute("aria-expanded"),"true");assert.equal(await compare.locator("img").count(),0);
 assert.equal(await compare.locator('[data-em-geology-pair="0-1"]').getAttribute("aria-pressed"),"true");
 await g.locator("[data-em-geology-play]").click();assert.equal(await toggle.getAttribute("aria-expanded"),"false");
 await toggle.click();assert.equal(await g.locator("[data-em-geology-play]").getAttribute("aria-pressed"),"false");
 assert.equal(await compare.locator('[data-em-geology-pair="0-3"]').getAttribute("aria-pressed"),"true");
 await p.locator(em+' [data-em="list"]').click();await p.locator(em+' [data-em="card"][data-key="w-75"]').click();
 assert.equal(await toggle.getAttribute("aria-expanded"),"false");
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("geology draft packs reject changed bytes, skip other sites, and hide in image-off mode",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();
 await p.locator(em+' [data-em="filter"][data-key="geology"]').click();await p.locator(em+' [data-em="card"][data-key="fuji"]').click();
 const g=p.locator(em+" [data-em-geology]"),pack=g.locator("[data-em-geology-draft-pack]");
 assert((await pack.textContent()).includes("fuji-1.webp、fuji-2.webp、fuji-3.webp、fuji-4.webp"));
 for(const i of [0,1,2,3])assert.equal(await g.locator('[data-em-geology-art-state="'+i+'"]').textContent(),"試作あり・未読込");
 await pack.locator("summary").click();
 await pack.locator("[data-em-geology-draft-files]").setInputFiles([
 {name:"fuji-4.webp",mimeType:"image/webp",buffer:Buffer.alloc(647552)},
 {name:"fuji-3.webp",mimeType:"image/webp",buffer:Buffer.alloc(534932)},
 {name:"fuji-2.webp",mimeType:"image/webp",buffer:Buffer.alloc(702848)},
 {name:"fuji-1.webp",mimeType:"image/webp",buffer:Buffer.alloc(732588)},
 {name:"w-75-1.webp",mimeType:"image/webp",buffer:pixel}
 ]);
 await p.waitForFunction(()=>document.querySelector("[data-em-geology-draft-status]")?.textContent.includes("不一致：4枚／別の遺産：1枚"));
 assert((await pack.textContent()).includes("照合一致：0枚"));assert.equal(await g.locator('img[src^="blob:"]').count(),0);
 await p.locator(em+' [data-em="photo"]').click();assert.equal(await pack.isVisible(),false);assert.equal(await g.locator("[data-em-geology-draft-files]").count(),0);
 await p.locator(em+' [data-em="photo"]').click();await p.locator(em+' [data-em="list"]').click();await p.locator(em+' [data-em="card"][data-key="w-308"]').click();assert.equal(await pack.isVisible(),true);
 assert((await pack.textContent()).includes("w-308-1.webp、w-308-2.webp、w-308-3.webp、w-308-4.webp"));
 for(const i of [0,1,2,3])assert.equal(await g.locator('[data-em-geology-art-state="'+i+'"]').textContent(),"試作あり・未読込");
 await pack.locator("summary").click();
 await pack.locator("[data-em-geology-draft-files]").setInputFiles([
 {name:"w-308-4.webp",mimeType:"image/webp",buffer:Buffer.alloc(694376)},
 {name:"w-308-3.webp",mimeType:"image/webp",buffer:Buffer.alloc(789162)},
 {name:"w-308-2.webp",mimeType:"image/webp",buffer:Buffer.alloc(727284)},
 {name:"w-308-1.webp",mimeType:"image/webp",buffer:Buffer.alloc(815278)},
 {name:"w-75-4.webp",mimeType:"image/webp",buffer:pixel}
 ]);
 await p.waitForFunction(()=>document.querySelector("[data-em-geology-draft-status]")?.textContent.includes("不一致：4枚／別の遺産：1枚"));
 assert.equal(await g.locator('img[src^="blob:"]').count(),0);
 await g.locator('[data-em-geology-step="1"]').click();
 await g.locator("[data-em-geology-compare-toggle]").click();
 await g.locator('[data-em-geology-pair="0-1"]').click();
 assert.equal(await g.locator('[data-em-geology-pair="0-1"]').getAttribute("aria-pressed"),"true");
 await g.locator('[data-em-geology-pair="1-2"]').click();assert((await g.locator("[data-em-geology-compare-question]").textContent()).includes("氷河"));
 await g.locator('[data-em-geology-pair="2-3"]').click();assert((await g.locator("[data-em-geology-compare-question]").textContent()).includes("後退"));
 await p.locator(em+' [data-em="photo"]').click();
 assert.equal(await g.locator('[data-em-geology-art-state="0"]').textContent(),"画像OFF");
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("Grand Canyon has four distinct draft stages and excludes renamed or changed assets",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();
 await p.locator(em+' [data-em="filter"][data-key="geology"]').click();await p.locator(em+' [data-em="card"][data-key="w-75"]').click();
 const g=p.locator(em+" [data-em-geology]"),pack=g.locator("[data-em-geology-draft-pack]");
 assert((await pack.textContent()).includes("w-75-1.webp、w-75-2.webp、w-75-3.webp、w-75-4.webp"));
 for(const i of [0,1,2,3])assert.equal(await g.locator('[data-em-geology-art-state="'+i+'"]').textContent(),"試作あり・未読込");
 await pack.locator("summary").click();
 await pack.locator("[data-em-geology-draft-files]").setInputFiles([
 {name:"w-75-4.webp",mimeType:"image/webp",buffer:Buffer.alloc(863118)},
 {name:"w-75-3.webp",mimeType:"image/webp",buffer:Buffer.alloc(741824)},
 {name:"w-75-2.webp",mimeType:"image/webp",buffer:Buffer.alloc(686716)},
 {name:"w-75-1.webp",mimeType:"image/webp",buffer:Buffer.alloc(843754)},
 {name:"fuji-1.webp",mimeType:"image/webp",buffer:pixel}
 ]);
 await p.waitForFunction(()=>document.querySelector("[data-em-geology-draft-status]")?.textContent.includes("不一致：4枚／別の遺産：1枚"));
 assert((await pack.textContent()).includes("照合一致：0枚"));
 assert.equal(await g.locator('img[src^="blob:"]').count(),0);
 await g.locator('[data-em-geology-step="1"]').click();assert((await g.locator("[data-em-geology-stage]").textContent()).includes("大地が持ち上がる"));
 await g.locator("[data-em-geology-compare-toggle]").click();await g.locator('[data-em-geology-pair="0-1"]').click();
 assert((await g.locator("[data-em-geology-compare-question]").textContent()).includes("高くなった"));
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("session-wide verified geology drafts survive switching sites but are released by image OFF",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,crypto=require("node:crypto"),m=require("./museum.js");
 const entries=m.GEOLOGY_KEYS.map(k=>m.geologyDraftsFor(k)[0]);
 let source=fs.readFileSync(path.join(root,"flight/museum.js"),"utf8");
 const files=[];
 // Test-only WebP fixtures with a test-only manifest. No production assets are changed.
 for(let i=0;i<entries.length;i++){
   const e=entries[i],encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle=["#bd6838","#3966ab","#30856c"][i];ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",0.8).split(",")[1];},i);
   const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex"),old='bytes:'+e.bytes+',sha256:"'+e.sha256+'"';
   assert.equal(source.split(old).length,2);
   source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');
   files.push({name:e.src.split("/").pop(),mimeType:"image/webp",buffer:bytes});
 }
 await p.route(/\/flight\/museum\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin);
 await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const pack=p.locator(em+" [data-em-geology-session-pack]");
 await pack.locator("summary").click();await pack.locator("[data-em-geology-session-files]").setInputFiles(files);
 await p.waitForFunction(()=>document.querySelector("[data-em-geology-session-status]")?.textContent.includes("照合一致：3枚／不一致：0枚"));
 const urls=[];
 for(const e of entries){
   await p.locator(em+' [data-em="card"][data-key="'+e.site+'"]').click();
   const g=p.locator(em+" [data-em-geology]"),art=g.locator("[data-em-geology-art]");
   await p.waitForFunction(()=>document.querySelector("[data-em-geology-art-status]")?.textContent.includes("ファイル照合済み"));
   assert.equal(await g.locator('[data-em-geology-art-state="0"]').textContent(),"照合済み試作");
   const image=art.locator("img:not([hidden])");assert.equal(await image.evaluate(n=>n.naturalWidth),1536);
   urls.push(await image.getAttribute("src"));await p.locator(em+' [data-em="list"]').click();
   assert((await pack.locator("[data-em-geology-session-count]").textContent()).includes("3 /"));
 }
 assert.equal(new Set(urls).size,3);
 assert.equal(await p.evaluate(async urls=>(await Promise.all(urls.map(u=>fetch(u).then(r=>r.ok,()=>false)))).every(Boolean),urls),true);
 await p.locator(em+' [data-em="photo"]').click();
 assert.equal(await pack.count(),0);
 assert.equal(await p.evaluate(async urls=>(await Promise.all(urls.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),urls),true);
 await p.locator(em+' [data-em="photo"]').click();assert((await pack.locator("[data-em-geology-session-count]").textContent()).includes("0 /"));
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("v2.7 visual geology worksheet prints two A4 pages, accepts verified drafts only and keeps data untouched",async()=>{const x=await newPage(390,844);try{
 const p=x.page,m=require("./museum.js"),crypto=require("node:crypto");
 const entries=m.geologyDraftsFor("w-308").filter(e=>[1,3].includes(e.stage));
 let source=fs.readFileSync(path.join(root,"flight/museum.js"),"utf8");
 const files=[];
 for(let i=0;i<entries.length;i++){
   const e=entries[i],encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle=["#3966ab","#30856c"][i];ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",0.8).split(",")[1];},i);
   const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex"),old='bytes:'+e.bytes+',sha256:"'+e.sha256+'"';
   assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');
   files.push({name:e.src.split("/").pop(),mimeType:"image/webp",buffer:bytes});
 }
 await p.route(/\/flight\/museum\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin+"/flight/pack/preview.html");assert.equal(await p.locator(".sheet").count(),5);
 await p.locator('a.pack-card[href="geology-observation.html"]').click();
 assert.equal(await p.locator(".sheet").count(),2);
 assert.equal(await p.locator("svg.model").count(),4);
 assert.equal(await p.locator("img[data-art]:not([hidden])").count(),0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 await p.locator("#assets").setInputFiles([{name:"w-308-2.webp",mimeType:"image/webp",buffer:Buffer.alloc(files[0].buffer.length)}]);
 await p.waitForFunction(()=>document.querySelector("#asset-status").textContent.includes("照合一致：0枚／不一致：1枚"));
 await p.locator("#assets").setInputFiles(files);
 await p.waitForFunction(()=>document.querySelector("#asset-status").textContent.includes("照合一致：2枚／不一致：0枚"));
 assert.equal(await p.locator("img[data-art]:not([hidden])").count(),2);
 const urls=await p.locator("img[data-art]").evaluateAll(nodes=>nodes.map(n=>n.src));
 await p.emulateMedia({media:"print"});
 const count=pdf=>(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length;
 assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),2);
 await p.emulateMedia({media:"screen"});await p.locator("#mono").click();
 assert.equal(await p.locator("#mono").getAttribute("aria-pressed"),"true");
 assert(await p.evaluate(()=>document.body.classList.contains("grayscale")));
 await p.emulateMedia({media:"print"});assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),2);
 await p.emulateMedia({media:"screen"});await p.locator("#clear").click();
 assert.equal(await p.locator("img[data-art]:not([hidden])").count(),0);
 assert(await p.evaluate(async us=>(await Promise.all(us.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),urls));
 assert.equal(await p.evaluate(()=>localStorage.length),0);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("v2.7 cross-site geology process worksheet verifies both sites, prints and clears previews",async()=>{const x=await newPage(390,844);try{
 const p=x.page,m=require("./museum.js"),crypto=require("node:crypto");
 const entries=[m.geologyDraftsFor("fuji").find(e=>e.stage===1),m.geologyDraftsFor("w-75").find(e=>e.stage===2)];
 let source=fs.readFileSync(path.join(root,"flight/museum.js"),"utf8");
 const files=[];
 for(let i=0;i<entries.length;i++){
   const e=entries[i],encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle=["#3966ab","#30856c"][i];ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",0.8).split(",")[1];},i);
   const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex"),old='bytes:'+e.bytes+',sha256:"'+e.sha256+'"';
   assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');
   files.push({name:e.src.split("/").pop(),mimeType:"image/webp",buffer:bytes});
 }
 await p.route(/\/flight\/museum\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin+"/flight/pack/preview.html");assert.equal(await p.locator(".sheet").count(),5);
 await p.locator('a.pack-card[href="geology-process.html"]').click();
 assert.equal(await p.locator(".sheet").count(),2);
 assert.equal(await p.locator("svg.model").count(),4);
 assert.equal(await p.locator("img[data-art]:not([hidden])").count(),0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 await p.locator("#assets").setInputFiles([{name:"fuji-2.webp",mimeType:"image/webp",buffer:Buffer.alloc(files[0].buffer.length)}]);
 await p.waitForFunction(()=>document.querySelector("#asset-status").textContent.includes("照合一致：0枚／不一致：1枚"));
 await p.locator("#assets").setInputFiles([{...files[0],name:files[1].name}]);
 await p.waitForFunction(()=>document.querySelector("#asset-status").textContent.includes("照合一致：0枚／不一致：1枚"));
 assert.equal(await p.locator("img[data-art]:not([hidden])").count(),0);
 await p.locator("#assets").setInputFiles(files);
 await p.waitForFunction(()=>document.querySelector("#asset-status").textContent.includes("照合一致：2枚／不一致：0枚"));
 assert.equal(await p.locator("img[data-art]:not([hidden])").count(),2);
 const urls=await p.locator("img[data-art]").evaluateAll(nodes=>nodes.map(n=>n.src));
 await p.emulateMedia({media:"print"});
 const count=pdf=>(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length;
 assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),2);
 await p.emulateMedia({media:"screen"});await p.locator("#mono").click();
 assert.equal(await p.locator("#mono").getAttribute("aria-pressed"),"true");
 assert(await p.evaluate(()=>document.body.classList.contains("grayscale")));
 await p.emulateMedia({media:"print"});assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),2);
 await p.emulateMedia({media:"screen"});await p.locator("#clear").click();
 assert.equal(await p.locator("img[data-art]:not([hidden])").count(),0);
 assert(await p.evaluate(async us=>(await Promise.all(us.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),urls));
 assert.equal(await p.evaluate(()=>localStorage.length),0);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("v2.7 Himeji evidence worksheet loads images only on request, preserves fallback and prints two A4 pages",async()=>{const x=await newPage(390,844);try{
 const p=x.page,requests=[];
 await p.route(/thumb\.wikimedia\.org\/.*Himeji/i,route=>{const u=route.request().url();requests.push(u);return u.includes("Early-Meiji")?route.abort():route.fulfill({status:200,contentType:"image/png",body:pixel});});
 await p.goto(origin+"/flight/pack/preview.html");assert.equal(await p.locator(".sheet").count(),5);
 await p.locator('a.pack-card[href="himeji-evidence.html"]').click();
 assert.equal(await p.locator(".sheet").count(),2);assert.equal(await p.locator("svg.model").count(),2);
 assert.equal(await p.locator("img[data-source][src]").count(),0);assert.equal(requests.length,0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 await p.locator("#load").click();
 await p.waitForFunction(()=>document.querySelector("#asset-status").textContent.includes("表示：1枚／取得できなかった資料：1枚"));
 assert.equal(requests.length,2);assert.equal(await p.locator('img[data-source="modern"]').isVisible(),true);
 assert.equal(await p.locator('[data-fallback="archive"]').isVisible(),true);
 assert.equal(await p.locator('[data-fallback="modern"]').isVisible(),false);
 const count=pdf=>(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length;
 await p.emulateMedia({media:"print"});assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),2);
 await p.emulateMedia({media:"screen"});await p.locator("#hide").click();
 assert.equal(await p.locator("img[data-source][src]").count(),0);assert.equal(await p.locator(".photo-fallback:visible").count(),2);
 await p.locator("#mono").click();assert.equal(await p.locator("#mono").getAttribute("aria-pressed"),"true");
 await p.emulateMedia({media:"print"});assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),2);
 assert.equal(await p.evaluate(()=>localStorage.length),0);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("v2.7 stone architecture worksheet prints two A4 pages, loads photos explicitly and retains the diagrams on failure",async()=>{const x=await newPage(390,844);try{
 const p=x.page,requests=[];let fail=true;
 await p.route(/thumb\.wikimedia\.org\/.*(?:The_Giza_pyramid_complex|Terraces_at_Machu_Picchu)/i,route=>{const u=route.request().url();requests.push(u);return fail&&u.includes("Terraces_at_Machu_Picchu")?route.abort():route.fulfill({status:200,contentType:"image/png",body:pixel});});
 await p.goto(origin+"/flight/pack/preview.html");assert.equal(await p.locator(".sheet").count(),5);await p.locator('a.pack-card[href="stone-land.html"]').click();
 assert.equal(await p.locator(".sheet").count(),2);assert.equal(await p.locator("svg.model").count(),4);assert.equal(await p.locator("img[data-source][src]").count(),0);assert.equal(requests.length,0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 await p.locator("#load").click();await p.waitForFunction(()=>document.querySelector("#asset-status").textContent.includes("表示：1枚／取得できなかった資料：1枚"));
 assert.equal(requests.length,2);assert.equal(await p.locator('img[data-source="giza"]').isVisible(),true);assert.equal(await p.locator('[data-fallback="machu"]').isVisible(),true);
 assert.equal(await p.locator("svg.model").count(),4);
 await p.locator("#hide").click();assert.equal(await p.locator("img[data-source][src]").count(),0);assert.equal(await p.locator(".photo-fallback:visible").count(),2);
 fail=false;await p.locator("#load").click();await p.waitForFunction(()=>document.querySelector("#asset-status").textContent.includes("表示：2枚／取得できなかった資料：0枚"));
 assert.equal(await p.locator("img[data-source]:visible").count(),2);
 const count=pdf=>(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length;
 await p.emulateMedia({media:"print"});assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),2);
 await p.emulateMedia({media:"screen"});await p.locator("#hide").click();await p.locator("#mono").click();assert.equal(await p.locator("#mono").getAttribute("aria-pressed"),"true");
 await p.emulateMedia({media:"print"});assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),2);
 assert.equal(await p.evaluate(()=>localStorage.length),0);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("installed geology preview is explicit, verified, and released on image OFF",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,m=require("./museum.js"),{createHash}=require("node:crypto"),requests=[],fixtures=new Map();
 let source=fs.readFileSync(path.join(root,"flight/museum.js"),"utf8");
 const entries=m.GEOLOGY_KEYS.map(key=>m.geologyDraftsFor(key)[0]);
 for(let i=0;i<entries.length;i++){
  const e=entries[i],encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle=["#bd6838","#3966ab","#30856c"][i];ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",0.8).split(",")[1];},i);
  const bytes=Buffer.from(encoded,"base64"),hash=createHash("sha256").update(bytes).digest("hex"),old='bytes:'+e.bytes+',sha256:"'+e.sha256+'"';
  assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');
  fixtures.set(path.basename(e.src),i===2?Buffer.alloc(bytes.length):bytes);
 }
 await p.route(/\/flight\/museum\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.route(/\/\.geology-preview\/[^/?]+\.webp$/,route=>{const name=route.request().url().split("/").pop();requests.push(name);const b=fixtures.get(name);return b?route.fulfill({status:200,contentType:"image/webp",body:b}):route.fulfill({status:404,body:"not found"});});
 await p.goto(origin);
 await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const pack=p.locator(em+" [data-em-geology-session-pack]");await pack.locator("summary").click();assert.equal(requests.length,0);
 await pack.locator("[data-em-geology-installed-load]").click();
 await p.waitForFunction(()=>document.querySelector("[data-em-geology-session-status]")?.textContent.includes("ローカル照合一致：2枚／未配置・不一致：10枚"));
 assert.equal(requests.length,12);assert.equal(new Set(requests).size,12);
 const urls=[];
 for(const e of entries.slice(0,2)){
  await p.locator(em+' [data-em="card"][data-key="'+e.site+'"]').click();
  const g=p.locator(em+" [data-em-geology]");
  await p.waitForFunction(()=>document.querySelector("[data-em-geology-art-status]")?.textContent.includes("ファイル照合済み"));
  const image=g.locator("[data-em-geology-art] img:not([hidden])");assert.equal(await image.evaluate(n=>n.naturalWidth),1536);
  urls.push(await image.getAttribute("src"));await p.locator(em+' [data-em="list"]').click();
 }
 await p.locator(em+' [data-em="card"][data-key="'+entries[2].site+'"]').click();
 assert.equal(await p.locator(em+' [data-em-geology-art-state="0"]').textContent(),"試作あり・未読込");
 await p.locator(em+' [data-em="list"]').click();
 await p.locator(em+' [data-em="photo"]').click();assert.equal(await pack.count(),0);
 assert(await p.evaluate(async us=>(await Promise.all(us.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),urls));
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("geology inquiry links to comparison, supports retry and completion with images off without saving",async()=>{const x=await newPage(320,720);try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-ee="launch"][data-key="museum"]').first().click();
 await p.locator(em+' [data-em="filter"][data-key="geology"]').click();await p.locator(em+' [data-em="card"][data-key="w-308"]').click();
 await p.locator(em+' [data-em="photo"]').click();
 const g=p.locator(em+" [data-em-geology]"),lab=g.locator("[data-em-geology-mission]"),progress=lab.locator("[data-em-geology-mission-progress]");
 assert.equal(await lab.locator("[data-em-geology-mission-task]").count(),3);
 await lab.locator("[data-em-geology-mission-compare]").click();assert.equal(await g.locator('[data-em-geology-pair="1-3"]').getAttribute("aria-pressed"),"true");assert.equal(await g.locator('[data-em-geology-compare-view="single"]').getAttribute("aria-pressed"),"true");assert.equal(await g.locator("[data-em-geology-comparison] img").count(),0);
 await lab.locator('[data-em-geology-mission-choice="0-0"]').click();assert((await progress.textContent()).includes("0 / 3"));assert((await lab.locator("[data-em-geology-mission-feedback]").first().textContent()).includes("もう一度"));
 for(const id of ["0-2","1-0","2-1"])await lab.locator('[data-em-geology-mission-choice="'+id+'"]').click();assert((await progress.textContent()).includes("3 / 3"));assert.equal(await lab.locator("[data-em-geology-mission-choice]:disabled").count(),9);
 await lab.locator("[data-em-geology-mission-reset]").click();assert((await progress.textContent()).includes("0 / 3"));assert.equal(await lab.locator("[data-em-geology-mission-choice]:enabled").count(),9);
 assert(await lab.evaluate(n=>n.scrollWidth<=n.clientWidth+2));assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("geology theater enlarges the existing art, tracks chapters, stops playback and returns to inquiry without saving",async()=>{const x=await newPage(320,720,{images:true});try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();await p.locator(em+' [data-em="card"][data-key="fuji"]').click();
 const g=p.locator(em+" [data-em-geology]"),screen=g.locator("[data-em-geology-screen]"),toggle=g.locator("[data-em-geology-theater-toggle]"),chapter=g.locator("[data-em-geology-chapter]"),progress=g.locator("[data-em-geology-chapter-progress]"),play=g.locator("[data-em-geology-play]"),art=g.locator("[data-em-geology-art]"),forward=g.locator("[data-em-geology-theater-continue]");
 assert.equal(await chapter.isVisible(),false);assert.equal(await toggle.getAttribute("aria-pressed"),"false");
 const teacher=g.locator("[data-em-geology-stage-teacher]"),teacherDetails=teacher.locator("details");
 assert.equal(await teacherDetails.evaluate(n=>n.open),false);assert.equal(await screen.locator("[data-em-geology-art-file]").count(),0);
 assert(await g.evaluate(n=>{const before=(a,b)=>!!(n.querySelector(a).compareDocumentPosition(n.querySelector(b))&Node.DOCUMENT_POSITION_FOLLOWING);return before("[data-em-geology-screen]","[data-em-geology-mission]")&&before("[data-em-geology-mission]","[data-em-geology-stage-teacher]")&&before("[data-em-geology-next]","[data-em-geology-play]");}));
 assert.equal(await screen.locator(".em-geology-art-frame.is-unavailable[tabindex]").count(),0);
 await g.locator("[data-em-geology-stage-teacher] summary").click();await g.locator("[data-em-geology-art-file]").setInputFiles({name:"stage1.png",mimeType:"image/png",buffer:pixel});await art.locator("img:not([hidden])").waitFor({state:"visible"});const url=await art.locator("img").getAttribute("src");
 assert.equal(await teacherDetails.evaluate(n=>n.open),true);assert((await teacher.locator("[data-em-geology-teacher-status]").textContent()).includes("表示中"));
 await toggle.click();assert.equal(await toggle.getAttribute("aria-pressed"),"true");assert.equal(await chapter.isVisible(),true);assert.equal(await progress.evaluate(n=>n.value),1);assert.equal(await art.locator("img").getAttribute("src"),url);assert.equal(await screen.evaluate(n=>Array.from(n.children).indexOf(n.querySelector("[data-em-geology-art]"))<Array.from(n.children).indexOf(n.querySelector("[data-em-geology-stage]"))),true);
 assert.equal(await play.getAttribute("aria-pressed"),"false");assert.equal(await forward.isVisible(),false);assert.equal(await screen.evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
 await p.clock.install();await p.clock.fastForward(11000);assert.equal(await progress.evaluate(n=>n.value),1);await play.click();await p.clock.fastForward(11000);assert.equal(await progress.evaluate(n=>n.value),2);assert((await chapter.textContent()).includes("噴出物が積み重なる"));assert.equal(await teacherDetails.evaluate(n=>n.open),false);assert((await teacher.locator("summary").textContent()).includes("第2段階"));
 await toggle.click();assert.equal(await play.getAttribute("aria-pressed"),"false");assert.equal(await chapter.isVisible(),false);await p.clock.fastForward(21000);assert.equal(await progress.evaluate(n=>n.value),2);
 await toggle.click();await g.locator('[data-em-geology-step="3"]').click();assert.equal(await progress.evaluate(n=>n.value),4);assert.equal(await forward.isVisible(),true);await forward.click();assert.equal(await toggle.getAttribute("aria-pressed"),"false");assert.equal(await p.evaluate(()=>document.activeElement.hasAttribute("data-em-geology-mission-compare")),true);
 await toggle.click();await p.locator(em+' [data-em="photo"]').click();assert.equal(await toggle.getAttribute("aria-pressed"),"false");assert.equal(await screen.locator("img").count(),0);await toggle.click();assert.equal(await progress.evaluate(n=>n.value),4);assert((await art.textContent()).includes("画像OFF"));
 await g.locator("[data-em-geology-restart]").click();assert.equal(await progress.evaluate(n=>n.value),1);assert.equal(await forward.isVisible(),false);assert.equal(await screen.evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("cross-site geology exhibition compares verified session art, switches questions, clears previews and opens formation stages",async()=>{const x=await newPage(320,740,{images:true});try{
 const p=x.page,m=require("./museum.js"),crypto=require("node:crypto");let source=fs.readFileSync(path.join(root,"flight/museum.js"),"utf8");const files=[];
 const entries=[["fuji",1],["w-75",2],["w-308",2]].map(([key,stage])=>m.geologyDraftsFor(key).find(e=>e.stage===stage));
 for(let i=0;i<entries.length;i++){const e=entries[i],encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle=["#3966ab","#30856c","#c28c45"][i];ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",0.8).split(",")[1];},i);const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex"),old='bytes:'+e.bytes+',sha256:"'+e.sha256+'"';assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');files.push({name:e.src.split("/").pop(),mimeType:"image/webp",buffer:bytes});}
 await p.route(/\/flight\/museum\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const cross=p.locator(em+" [data-em-geology-cross]"),toggle=cross.locator("[data-em-geology-cross-toggle]"),pack=p.locator(em+" [data-em-geology-session-pack]");
 assert.equal(await toggle.getAttribute("aria-expanded"),"false");await toggle.click();assert.equal(await cross.locator("[data-em-geology-cross-pane]").count(),2);assert.equal(await cross.locator("img").count(),0);
 await pack.locator("summary").click();await pack.locator("[data-em-geology-session-files]").setInputFiles(files);await p.waitForFunction(()=>document.querySelector("[data-em-geology-session-status]")?.textContent.includes("照合一致：3枚"));
 await p.waitForFunction(()=>document.querySelectorAll("[data-em-geology-cross] img:not([hidden])").length===2);assert.equal(await cross.locator("img:not([hidden])").count(),2);
 const urls=await cross.locator("img").evaluateAll(ns=>ns.map(n=>n.src));assert(urls.every(u=>u.startsWith("blob:")));
 const reveal=cross.locator("[data-em-geology-cross-reveal]"),answer=cross.locator("[data-em-geology-cross-answer]");assert.equal(await answer.isVisible(),false);await reveal.click();assert.equal(await answer.isVisible(),true);
 await cross.locator('[data-em-geology-cross-pair="water-ice"]').click();assert.equal(await answer.isVisible(),false);assert.equal(await cross.locator('[data-em-geology-cross-pane="w-308"]').count(),1);
 await p.waitForFunction(()=>document.querySelectorAll("[data-em-geology-cross] img:not([hidden])").length===2);assert.equal(await cross.locator("img:not([hidden])").count(),2);assert(await cross.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await cross.locator('[data-em-geology-cross-pair="mountain-valley"]').click();assert.equal(await cross.locator("img").count(),1);
 await pack.locator("[data-em-geology-session-clear]").click();assert.equal(await cross.locator("img").count(),0);assert(await p.evaluate(async us=>(await Promise.all(us.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),urls));
 await p.locator(em+' [data-em="photo"]').click();await toggle.click();assert.equal(await cross.locator("img").count(),0);await cross.locator('[data-em-geology-cross-pair="water-ice"]').click();await reveal.click();assert.equal(await answer.isVisible(),true);
 await cross.locator('[data-em-geology-cross-visit="w-308"]').click();assert.equal(await p.locator(em+' [data-em-geology-step="2"]').getAttribute("aria-pressed"),"true");assert.equal(await p.locator(em+" [data-em-geology-theater-toggle]").getAttribute("aria-pressed"),"true");assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("qualitative geology lab supports predictions, five bounded steps, undo, reset, text-only and theater",async()=>{const x=await newPage(320,740,{images:true});try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const lab=p.locator(em+" [data-em-geology-model]"),toggle=lab.locator("[data-em-geology-model-toggle]"),count=lab.locator("[data-em-geology-model-step]"),canvas=lab.locator("canvas"),feedback=lab.locator("[data-em-geology-model-feedback]"),action=id=>lab.locator('[data-em-geology-model-action="'+id+'"]');
 assert.equal(await toggle.getAttribute("aria-expanded"),"false");await toggle.click();assert((await count.textContent()).includes("0 / 5"));assert.equal(await canvas.count(),1);assert.equal(await action("undo").isDisabled(),true);
 const initial=await canvas.evaluate(c=>c.toDataURL());await lab.locator('[data-em-geology-model-prediction="0"]').click();await action("advance").click();assert((await count.textContent()).includes("1 / 5"));assert((await feedback.textContent()).includes("予想と同じ"));assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),initial);assert.equal(await lab.locator('[data-em-geology-model-prediction="0"]').isDisabled(),true);
 await action("undo").click();assert((await count.textContent()).includes("0 / 5"));assert.equal(await canvas.evaluate(c=>c.toDataURL()),initial);
 for(let i=0;i<5;i++)await action("advance").click();assert.equal(await action("advance").isDisabled(),true);assert((await count.textContent()).includes("5 / 5"));const final=await canvas.evaluate(c=>c.toDataURL());await action("outline").click();assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),final);
 await action("reset").click();assert((await count.textContent()).includes("0 / 5"));assert.equal(await action("undo").isDisabled(),true);
 await lab.locator('[data-em-geology-model-mode="river"]').click();await lab.locator('[data-em-geology-model-prediction="0"]').click();await action("advance").click();assert((await feedback.textContent()).includes("予想とは違った"));
 await lab.locator('[data-em-geology-model-mode="glacier"]').click();assert((await count.textContent()).includes("0 / 5"));assert(await lab.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await p.locator(em+' [data-em="photo"]').click();await toggle.click();assert.equal(await canvas.count(),0);assert.equal(await action("outline").isVisible(),false);await lab.locator('[data-em-geology-model-mode="glacier"]').click();await action("advance").click();assert((await lab.locator("[data-em-geology-model-observation]").textContent()).includes("U字谷"));
 await lab.locator("[data-em-geology-model-visit]").click();assert.equal(await p.locator(em+' [data-em-geology-step="2"]').getAttribute("aria-pressed"),"true");assert.equal(await p.locator(em+" [data-em-geology-theater-toggle]").getAttribute("aria-pressed"),"true");assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("geology lab worksheet opens from experiment lab and prints two or selected one page in color and mono",async()=>{const x=await newPage(320,740);try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const link=p.locator(em+" [data-em-geology-model-worksheet]");assert.equal(await link.getAttribute("href"),"./flight/pack/geology-experiment.html");assert.equal(await link.getAttribute("target"),"_blank");const href=await link.evaluate(a=>a.href);
 const snapshot=()=>p.evaluate(()=>[localStorage,sessionStorage].map(storage=>Object.fromEntries(Array.from({length:storage.length},(_,i)=>storage.key(i)).sort().map(k=>[k,storage.getItem(k)]))));
 const before=await snapshot();await p.goto(href);assert.deepEqual(await snapshot(),before);
 assert.equal(await p.locator(".sheet").count(),2);assert.equal(await p.locator("svg.model").count(),9);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const count=pdf=>(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length;
 await p.emulateMedia({media:"print"});assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),2);
 await p.emulateMedia({media:"screen"});await p.locator("#mono").click();assert.equal(await p.locator("#mono").getAttribute("aria-pressed"),"true");assert.equal(await p.locator(".sheet").first().evaluate(n=>getComputedStyle(n).filter),"none");assert.equal(await p.locator(".model").first().evaluate(n=>getComputedStyle(n).filter),"grayscale(1)");await p.emulateMedia({media:"print"});assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),2);
 for(const mode of ["student","teacher"]){await p.emulateMedia({media:"screen"});await p.locator('[data-print-mode="'+mode+'"]').click();assert.equal(await p.locator(".sheet:visible").count(),2);await p.emulateMedia({media:"print"});assert.equal(await p.locator(".sheet:visible").count(),1);assert.equal(count(await p.pdf({preferCSSPageSize:true,printBackground:true})),1);}
 await p.emulateMedia({media:"screen"});assert.deepEqual(await snapshot(),before);await p.reload();assert.equal(await p.locator('[data-print-mode="all"]').getAttribute("aria-pressed"),"true");assert.deepEqual(await snapshot(),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("geology worksheet in a fresh context never creates storage and works without app initialization",async()=>{const x=await newPage(768,1024);try{
 const p=x.page;await p.goto(origin+"/flight/pack/geology-experiment.html");
 assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
 await p.locator("#mono").click();await p.locator('[data-print-mode="student"]').click();
 await p.emulateMedia({media:"print"});assert.equal(await p.locator(".sheet:visible").count(),1);
 await p.emulateMedia({media:"screen"});assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
 await p.reload();assert.equal(await p.locator('[data-print-mode="all"]').getAttribute("aria-pressed"),"true");assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("direct geology attraction opens from the park without WebGL and returns without new records",async()=>{for(const [width,height] of [[320,740],[768,1024]]){const x=await newPage(width,height);try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");await wait(p,()=>document.querySelector("[data-ee-ready]").textContent.includes("準備できませんでした"));
 const before=await p.evaluate(()=>JSON.stringify(localStorage));
 const button=p.locator(ee+' [data-ee-zone="observe"] [data-ee="launch"][data-key="geology"]');
 assert.equal(await button.count(),1);assert(await button.isEnabled());assert((await button.boundingBox()).height>=48);
 await button.click();await visible(p,em+"[open]");
 const entry=p.locator(em+" [data-em-geology-entry]");await entry.waitFor({state:"visible"});assert.equal(await entry.locator("[data-em-geology-entry-site]").count(),3);assert.equal(await entry.locator("[data-em-geology-entry-route]").count(),2);
 assert.equal(await p.locator(em+' [data-em="filter"][data-key="geology"]').getAttribute("aria-pressed"),"true");
 await entry.locator('[data-em-geology-entry-site="fuji"]').click();assert.equal(await p.locator(em+" [data-em-geology-theater-toggle]").getAttribute("aria-pressed"),"true");
 await p.locator(em+' [data-em="park"]').click();await visible(p,ee+"[open]");assert.equal(await p.locator(em).isVisible(),false);assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}});


test("geology park entry opens theater, comparison and lab directly without forcing an order or saving",async()=>{const x=await newPage(320,740);try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const entry=p.locator(em+" [data-em-geology-entry]"),cross=p.locator(em+" [data-em-geology-cross-toggle]"),lab=p.locator(em+" [data-em-geology-model-toggle]");
 assert.equal(await entry.locator("[data-em-geology-entry-site]").count(),3);assert.equal(await entry.locator("[data-em-geology-entry-route]").count(),2);assert(await entry.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 for(const button of await entry.locator("[data-em-geology-entry-site], [data-em-geology-entry-route]").all()){assert((await button.boundingBox()).height>=48);}
 await entry.locator('[data-em-geology-entry-route="experiment"]').click();assert.equal(await lab.getAttribute("aria-expanded"),"true");assert(await lab.evaluate(n=>n===document.activeElement));
 await entry.locator('[data-em-geology-entry-route="experiment"]').click();assert.equal(await lab.getAttribute("aria-expanded"),"true");
 await entry.locator('[data-em-geology-entry-route="compare"]').click();assert.equal(await cross.getAttribute("aria-expanded"),"true");assert(await cross.evaluate(n=>n===document.activeElement));
 await entry.locator('[data-em-geology-entry-site="w-308"]').click();const theater=p.locator(em+" [data-em-geology-theater-toggle]");assert.equal(await theater.getAttribute("aria-pressed"),"true");assert.equal(await p.locator(em+' [data-em-geology-step="0"]').getAttribute("aria-pressed"),"true");assert(await theater.evaluate(n=>n===document.activeElement));
 await p.locator(em+' [data-em="list"]').click();await p.locator(em+' [data-em="photo"]').click();assert.equal(await entry.isVisible(),true);await entry.locator('[data-em-geology-entry-route="experiment"]').click();assert.equal(await lab.getAttribute("aria-expanded"),"true");assert.equal(await p.locator(em+" [data-em-geology-model-canvas]").count(),0);assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("geology entrance fictional artwork is verified locally, separate from geology drafts, and released on exit or photo off",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,m=require("./museum.js"),crypto=require("node:crypto"),e=m.GEOLOGY_PARK_DRAFT;
 const encoded=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle="#235d75";ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",0.8).split(",")[1];});const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex");
 let source=fs.readFileSync(path.join(root,"flight/museum.js"),"utf8"),old='bytes:'+e.bytes+',sha256:"'+e.sha256+'"';assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');
 await p.route(/\/flight\/museum\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const area=p.locator(em+" [data-em-geology-entry-art]"),input=area.locator("[data-em-geology-entry-art-file]"),frame=area.locator("figure"),status=area.locator("[data-em-geology-entry-art-status]");assert.equal(await frame.isVisible(),false);
 await area.locator("summary").click();await input.setInputFiles({name:e.src,mimeType:"image/webp",buffer:Buffer.alloc(bytes.length)});await p.waitForFunction(()=>document.querySelector("[data-em-geology-entry-art-status]")?.textContent.includes("照合不一致"));assert.equal(await frame.isVisible(),false);
 const load=async()=>{await input.setInputFiles({name:e.src,mimeType:"image/webp",buffer:bytes});await frame.waitFor({state:"visible"});assert((await status.textContent()).includes("照合一致"));return frame.locator("img").getAttribute("src");};
 const url=await load();assert(url.startsWith("blob:"));assert((await frame.textContent()).includes("架空"));assert.equal(await p.locator(em+" [data-em-geology-session-count]").textContent().then(t=>t.includes("0 /")),true);
 await p.locator(em+' [data-em="photo"]').click();assert.equal(await area.count(),0);assert(await p.evaluate(u=>fetch(u).then(()=>false,()=>true),url));
 await p.locator(em+' [data-em="photo"]').click();await area.locator("summary").click();const url2=await load();await p.locator(em+' [data-em-geology-entry-site="fuji"]').click();assert.equal(await area.count(),0);assert(await p.evaluate(u=>fetch(u).then(()=>false,()=>true),url2));assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("geology entrance and theater concept previews coexist and release independently",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,m=require("./museum.js"),crypto=require("node:crypto");let source=fs.readFileSync(path.join(root,"flight/museum.js"),"utf8");const files=[];
 for(const [i,e] of [m.GEOLOGY_PARK_DRAFT,m.GEOLOGY_THEATER_DRAFT].entries()){
   const encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle=["#235d75","#c68b50"][i];ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",0.8).split(",")[1];},i);const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex");const old='bytes:'+e.bytes+',sha256:"'+e.sha256+'"';assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');files.push({name:e.src,mimeType:"image/webp",buffer:bytes});
 }
 await p.route(/\/flight\/museum\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const area=p.locator(em+" [data-em-geology-entry-art]"),theater=p.locator(em+" [data-em-geology-theater-art]"),entryFile=area.locator("[data-em-geology-entry-art-file]"),theaterFile=theater.locator("[data-em-geology-theater-art-file]");
 await area.locator("summary").click();await theater.locator("summary").click();assert((await area.locator("button").boundingBox()).height>=48);assert((await theater.locator("button").boundingBox()).height>=48);
 await theaterFile.setInputFiles(files[0]);await p.waitForFunction(()=>document.querySelector("[data-em-geology-theater-art-status]")?.textContent.includes("照合不一致"));assert.equal(await theater.locator("figure").isVisible(),false);
 await entryFile.setInputFiles(files[0]);await area.locator("figure").waitFor({state:"visible"});await theaterFile.setInputFiles(files[1]);await theater.locator("figure").waitFor({state:"visible"});
 const u1=await area.locator("img").getAttribute("src"),u2=await theater.locator("img").getAttribute("src");assert.notEqual(u1,u2);assert(u1.startsWith("blob:")&&u2.startsWith("blob:"));assert((await theater.locator("figcaption").textContent()).includes("架空"));
 await theater.locator("[data-em-geology-theater-art-clear]").click();assert.equal(await theater.locator("figure").isVisible(),false);assert.equal(await area.locator("figure").isVisible(),true);assert(await p.evaluate(u=>fetch(u).then(()=>false,()=>true),u2));assert(await p.evaluate(u=>fetch(u).then(r=>r.ok,()=>false),u1));
 await theaterFile.setInputFiles(files[1]);await theater.locator("figure").waitFor({state:"visible"});const u3=await theater.locator("img").getAttribute("src");await p.locator(em+' [data-em="photo"]').click();assert.equal(await area.count(),0);assert.equal(await theater.count(),0);assert(await p.evaluate(async urls=>(await Promise.all(urls.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),[u1,u3]));assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("cross exhibition concept art is independent of comparison pairs and removed when images are off",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,m=require("./museum.js"),crypto=require("node:crypto"),e=m.GEOLOGY_CROSS_DRAFT;
 const encoded=await p.evaluate(()=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle="#a45d43";ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",0.8).split(",")[1];});const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex");
 let source=fs.readFileSync(path.join(root,"flight/museum.js"),"utf8"),old='bytes:'+e.bytes+',sha256:"'+e.sha256+'"';assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');
 await p.route(/\/flight\/museum\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const cross=p.locator(em+" [data-em-geology-cross]"),area=cross.locator("[data-em-geology-cross-art]"),input=area.locator("[data-em-geology-cross-art-file]"),frame=area.locator("figure"),toggle=cross.locator("[data-em-geology-cross-toggle]");
 assert.equal(await cross.locator("img").count(),0);await area.locator("summary").click();assert((await area.locator("button").boundingBox()).height>=48);
 await input.setInputFiles({name:e.src,mimeType:"image/webp",buffer:Buffer.alloc(bytes.length)});await p.waitForFunction(()=>document.querySelector("[data-em-geology-cross-art-status]")?.textContent.includes("照合不一致"));assert.equal(await frame.isVisible(),false);
 await input.setInputFiles({name:e.src,mimeType:"image/webp",buffer:bytes});await frame.waitFor({state:"visible"});const url=await frame.locator("img").getAttribute("src");assert(url.startsWith("blob:"));assert((await frame.textContent()).includes("架空"));
 await toggle.click();await cross.locator('[data-em-geology-cross-pair="water-ice"]').click();assert.equal(await frame.locator("img").getAttribute("src"),url);assert.equal(await cross.locator("[data-em-geology-cross-pane] img").count(),0);
 await area.locator("[data-em-geology-cross-art-clear]").click();assert.equal(await cross.locator("img").count(),0);assert(await p.evaluate(u=>fetch(u).then(()=>false,()=>true),url));
 await input.setInputFiles({name:e.src,mimeType:"image/webp",buffer:bytes});await frame.waitFor({state:"visible"});const url2=await frame.locator("img").getAttribute("src");await p.locator(em+' [data-em="photo"]').click();assert.equal(await area.count(),0);assert(await p.evaluate(u=>fetch(u).then(()=>false,()=>true),url2));assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("all four geology concept previews coexist, lab interaction preserves its art, and exit releases every URL",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,m=require("./museum.js"),crypto=require("node:crypto"),drafts=[m.GEOLOGY_PARK_DRAFT,m.GEOLOGY_THEATER_DRAFT,m.GEOLOGY_CROSS_DRAFT,m.GEOLOGY_LAB_DRAFT],slots=["entry","theater","cross","lab"];let source=fs.readFileSync(path.join(root,"flight/museum.js"),"utf8");const files=[];
 for(const [i,e] of drafts.entries()){
   const encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle=["#235d75","#c68b50","#a45d43","#74906b"][i];ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",0.8).split(",")[1];},i);const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex"),old='bytes:'+e.bytes+',sha256:"'+e.sha256+'"';assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');files.push({name:e.src,mimeType:"image/webp",buffer:bytes});
 }
 await p.route(/\/flight\/museum\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const areas=slots.map(slot=>p.locator(em+' [data-em-geology-'+slot+'-art]'));const inputs=areas.map((area,i)=>area.locator('[data-em-geology-'+slots[i]+'-art-file]'));
 for(const area of areas){assert.equal(await area.locator("img").count(),0);await area.locator("summary").click();assert((await area.locator("button").boundingBox()).height>=48);}
 await inputs[3].setInputFiles(files[2]);await p.waitForFunction(()=>document.querySelector("[data-em-geology-lab-art-status]")?.textContent.includes("照合不一致"));assert.equal(await areas[3].locator("img").count(),0);
 for(const [i,area] of areas.entries()){await inputs[i].setInputFiles(files[i]);await area.locator("figure").waitFor({state:"visible"});assert((await area.locator("figcaption").textContent()).includes("架空"));}
 const urls=await Promise.all(areas.map(area=>area.locator("img").getAttribute("src")));assert.equal(new Set(urls).size,4);assert(urls.every(u=>u.startsWith("blob:")));
 const lab=p.locator(em+" [data-em-geology-model]");await lab.locator("[data-em-geology-model-toggle]").click();await lab.locator('[data-em-geology-model-mode="glacier"]').click();await lab.locator('[data-em-geology-model-action="advance"]').click();assert.equal(await areas[3].locator("img").getAttribute("src"),urls[3]);assert.equal(await lab.locator("canvas").count(),1);
 await areas[3].locator("[data-em-geology-lab-art-clear]").click();assert.equal(await areas[3].locator("img").count(),0);assert(await p.evaluate(u=>fetch(u).then(()=>false,()=>true),urls[3]));for(let i=0;i<3;i++)assert.equal(await areas[i].locator("img").getAttribute("src"),urls[i]);
 await inputs[3].setInputFiles(files[3]);await areas[3].locator("figure").waitFor({state:"visible"});urls[3]=await areas[3].locator("img").getAttribute("src");await p.locator(em+' [data-em="photo"]').click();for(const area of areas)assert.equal(await area.count(),0);assert(await p.evaluate(async us=>(await Promise.all(us.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),urls));assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("geology concept bulk loader routes reverse-order files, keeps independent controls and cancels pending work",async()=>{const x=await newPage(320,740,{images:true});try{
 const p=x.page,m=require("./museum.js"),crypto=require("node:crypto"),slots=Object.keys(m.GEOLOGY_CONCEPT_DRAFTS);let source=fs.readFileSync(path.join(root,"flight/museum.js"),"utf8");const files=[];
 for(const [i,e] of Object.values(m.GEOLOGY_CONCEPT_DRAFTS).entries()){
   const encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle=["#235d75","#c68b50","#a45d43","#74906b"][i];ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",0.8).split(",")[1];},i);const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex"),old='bytes:'+e.bytes+',sha256:"'+e.sha256+'"';assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');files.push({name:e.src,mimeType:"image/webp",buffer:bytes});
 }
 await p.route(/\/flight\/museum\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const pack=p.locator(em+" [data-em-geology-concept-pack]"),input=pack.locator("[data-em-geology-concept-files]"),count=pack.locator("[data-em-geology-concept-count]"),status=pack.locator("[data-em-geology-concept-status]"),clear=pack.locator("[data-em-geology-concept-clear]");
 const areas=slots.map(slot=>p.locator(em+' [data-em-geology-'+slot+'-art]'));await pack.locator("summary").click();assert.equal(await count.textContent(),"表示済み：0 / 4枚");assert(await clear.isDisabled());assert((await clear.boundingBox()).height>=48);assert(await pack.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await input.setInputFiles([...files].reverse());await p.waitForFunction(()=>document.querySelector("[data-em-geology-concept-status]")?.textContent.includes("照合一致：4枚／不一致・中止：0枚"));assert.equal(await count.textContent(),"表示済み：4 / 4枚");
 const urls=await Promise.all(areas.map(a=>a.locator("img").getAttribute("src")));assert.equal(new Set(urls).size,4);
 const hashes=await p.evaluate(async us=>Promise.all(us.map(async u=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await (await fetch(u)).arrayBuffer())),b=>b.toString(16).padStart(2,"0")).join(""))),urls);assert.deepEqual(hashes,files.map(f=>crypto.createHash("sha256").update(f.buffer).digest("hex")));
 await areas[3].locator("summary").click();await areas[3].locator("[data-em-geology-lab-art-clear]").click();assert.equal(await count.textContent(),"表示済み：3 / 4枚");assert(await p.evaluate(u=>fetch(u).then(()=>false,()=>true),urls[3]));
 await input.setInputFiles([{...files[3],buffer:Buffer.alloc(files[3].buffer.length)},files[0],files[0],{...files[1],name:"fuji-1.webp"}]);await p.waitForFunction(()=>document.querySelector("[data-em-geology-concept-status]")?.textContent.includes("照合一致：0枚／不一致・中止：4枚"));assert.equal(await count.textContent(),"表示済み：3 / 4枚");
 for(let i=0;i<3;i++)assert.equal(await areas[i].locator("img").getAttribute("src"),urls[i]);await input.setInputFiles(files[3]);await p.waitForFunction(()=>document.querySelector("[data-em-geology-concept-count]")?.textContent==="表示済み：4 / 4枚");urls[3]=await areas[3].locator("img").getAttribute("src");
 await clear.click();assert.equal(await count.textContent(),"表示済み：0 / 4枚");assert(await p.evaluate(async us=>(await Promise.all(us.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),urls));
 await p.evaluate(()=>{const original=crypto.subtle.digest.bind(crypto.subtle);let release;const gate=new Promise(r=>release=r);window.releaseConceptDigest=release;crypto.subtle.digest=async(...args)=>{await gate;return original(...args);};});
 await input.setInputFiles(files);await p.waitForFunction(()=>document.querySelector("[data-em-geology-concept-status]")?.textContent.includes("照合中"));await clear.click();await p.evaluate(()=>window.releaseConceptDigest());await p.waitForTimeout(80);assert.equal(await count.textContent(),"表示済み：0 / 4枚");for(const a of areas)assert.equal(await a.locator("img").count(),0);
 await input.setInputFiles(files);await p.waitForFunction(()=>document.querySelector("[data-em-geology-concept-count]")?.textContent==="表示済み：4 / 4枚");const finalUrls=await Promise.all(areas.map(a=>a.locator("img").getAttribute("src")));await p.locator(em+' [data-em="photo"]').click();assert.equal(await pack.count(),0);assert(await p.evaluate(async us=>(await Promise.all(us.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),finalUrls));assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("installed geology concept preview loads only on request and keeps separate existing art",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,m=require("./museum.js"),crypto=require("node:crypto");let source=fs.readFileSync(path.join(root,"flight/museum.js"),"utf8");const entries=Object.entries(m.GEOLOGY_CONCEPT_DRAFTS),fixtures=[];
 for(const [i,[slot,e]] of entries.entries()){
   const encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle=["#235d75","#c68b50","#a45d43","#74906b"][i];ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",0.8).split(",")[1];},i);
   const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex"),old='bytes:'+e.bytes+',sha256:"'+e.sha256+'"';assert.equal(source.split(old).length,2);source=source.replace(old,'bytes:'+bytes.length+',sha256:"'+hash+'"');fixtures.push({slot,name:e.src,bytes});
 }
 await p.route(/\/flight\/museum\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 let missing=false,calls=[];await p.route("**/.geology-concept-preview/*",route=>{const name=route.request().url().split("/").pop(),f=fixtures.find(x=>x.name===name);calls.push(name);return !f||missing&&f.slot==="lab"?route.fulfill({status:404,body:"missing"}):route.fulfill({status:200,contentType:"image/webp",body:f.bytes});});
 await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const pack=p.locator(em+" [data-em-geology-concept-pack]"),load=pack.locator("[data-em-geology-concept-installed]"),count=pack.locator("[data-em-geology-concept-count]"),clear=pack.locator("[data-em-geology-concept-clear]");await pack.locator("summary").click();assert.equal(calls.length,0);assert((await load.boundingBox()).height>=48);
 await load.click();await p.waitForFunction(()=>document.querySelector("[data-em-geology-concept-status]")?.textContent.includes("ローカル照合一致：4枚／未配置・不一致・中止：0枚"));assert.equal(await count.textContent(),"表示済み：4 / 4枚");assert.deepEqual(calls,fixtures.map(f=>f.name));
 const lab=p.locator(em+" [data-em-geology-lab-art]"),old=await lab.locator("img").getAttribute("src");missing=true;await load.click();await p.waitForFunction(()=>document.querySelector("[data-em-geology-concept-status]")?.textContent.includes("ローカル照合一致：3枚／未配置・不一致・中止：1枚"));assert.equal(await count.textContent(),"表示済み：4 / 4枚");assert.equal(await lab.locator("img").getAttribute("src"),old);
 const urls=await Promise.all(entries.map(([slot])=>p.locator(em+' [data-em-geology-'+slot+'-art] img').getAttribute("src")));await clear.click();assert.equal(await count.textContent(),"表示済み：0 / 4枚");assert(await p.evaluate(async us=>(await Promise.all(us.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),urls));assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("geology park handles all sixteen concept and formation assets independently",async()=>{const x=await newPage(390,844,{images:true});try{
 const p=x.page,m=require("./museum.js"),crypto=require("node:crypto"),concepts=Object.entries(m.GEOLOGY_CONCEPT_DRAFTS),formations=m.GEOLOGY_KEYS.flatMap(k=>m.geologyDraftsFor(k));
 let source=fs.readFileSync(path.join(root,"flight/museum.js"),"utf8");const files=[];
 const entries=[...concepts.map(([slot,e])=>({kind:"concept",slot,e})),...formations.map(e=>({kind:"formation",e}))];
 for(const [i,{kind,slot,e}] of entries.entries()){
   const encoded=await p.evaluate(i=>{const c=document.createElement("canvas");c.width=1536;c.height=1024;const ctx=c.getContext("2d");ctx.fillStyle="hsl("+i*21+",55%,45%)";ctx.fillRect(0,0,c.width,c.height);return c.toDataURL("image/webp",0.8).split(",")[1];},i);
   const bytes=Buffer.from(encoded,"base64"),hash=crypto.createHash("sha256").update(bytes).digest("hex");
   const old=e.src==="flight/assets/geology/fuji-4.webp"?'"bytes":'+e.bytes+',"sha256":"'+e.sha256+'"':'bytes:'+e.bytes+',sha256:"'+e.sha256+'"';
   const replacement=old.startsWith('"bytes"')?'"bytes":'+bytes.length+',"sha256":"'+hash+'"':'bytes:'+bytes.length+',sha256:"'+hash+'"';
   assert.equal(source.split(old).length,2,e.src);source=source.replace(old,replacement);
   files.push({kind,slot,e,name:e.src.split("/").pop(),mimeType:"image/webp",buffer:bytes});
 }
 await p.route(/\/flight\/museum\.js(?:\?|$)/,route=>route.fulfill({status:200,contentType:"text/javascript; charset=utf-8",body:source}));
 await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const concept=p.locator(em+" [data-em-geology-concept-pack]"),formation=p.locator(em+" [data-em-geology-session-pack]");
 await concept.locator("summary").click();await concept.locator("[data-em-geology-concept-files]").setInputFiles(files.filter(f=>f.kind==="concept").map(({name,mimeType,buffer})=>({name,mimeType,buffer})));
 await p.waitForFunction(()=>document.querySelector("[data-em-geology-concept-count]")?.textContent==="表示済み：4 / 4枚");
 await formation.locator("summary").click();await formation.locator("[data-em-geology-session-files]").setInputFiles(files.filter(f=>f.kind==="formation").map(({name,mimeType,buffer})=>({name,mimeType,buffer})));
 await p.waitForFunction(()=>document.querySelector("[data-em-geology-session-status]")?.textContent.includes("照合一致：12枚／不一致：0枚"));
 assert.equal(await concept.locator("[data-em-geology-concept-count]").textContent(),"表示済み：4 / 4枚");
 const conceptUrls=await Promise.all(concepts.map(([slot])=>p.locator(em+' [data-em-geology-'+slot+'-art] img').getAttribute("src")));assert.equal(new Set(conceptUrls).size,4);
 const urls=[];
 for(const site of m.GEOLOGY_KEYS){
   await p.locator(em+' [data-em="card"][data-key="'+site+'"]').click();
   const g=p.locator(em+" [data-em-geology]"),art=g.locator("[data-em-geology-art]");
   for(let stage=0;stage<4;stage++){
     await g.locator('[data-em-geology-step="'+stage+'"]').click();await p.waitForFunction(()=>document.querySelector("[data-em-geology-art-status]")?.textContent.includes("ファイル照合済み"));
     const image=art.locator("img:not([hidden])");assert.equal(await image.evaluate(n=>n.naturalWidth),1536);urls.push(await image.getAttribute("src"));
   }
   await p.locator(em+' [data-em="list"]').click();assert((await formation.locator("[data-em-geology-session-count]").textContent()).includes("12 /"));
 }
 assert.equal(new Set(urls).size,12);assert(await p.evaluate(async us=>(await Promise.all(us.map(u=>fetch(u).then(r=>r.ok,()=>false)))).every(Boolean),urls));assert(await p.evaluate(async us=>(await Promise.all(us.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),conceptUrls));
 await p.locator(em+' [data-em="photo"]').click();assert(await p.evaluate(async us=>(await Promise.all(us.map(u=>fetch(u).then(()=>false,()=>true)))).every(Boolean),urls));assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});



test("public-like geology candidate runs without local artwork files at phone, tablet and desktop sizes",async()=>{
 for(const [width,height] of [[320,740],[390,844],[844,390],[768,1024],[1440,900]]){
  const x=await newPage(width,height,{images:true});try{
   const p=x.page,publicOrigin="https://geology-release.test",privateRequests=[];
   p.on("request",r=>{if(/\.(?:geology(?:-concept)?|park-art(?:-compact)?)-preview(?:\/|$)/.test(r.url())||/\/flight\/assets\/geology\//.test(r.url()))privateRequests.push(r.url());});
   await p.route(publicOrigin+"/**",route=>{
    const u=new URL(route.request().url());if(!u.pathname.startsWith("/sekaiisan/"))return route.fulfill({status:404,body:"not found"});
    const rel=decodeURIComponent(u.pathname.slice("/sekaiisan/".length))||"index.html",filename=path.resolve(root,rel);
    if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile())return route.fulfill({status:404,body:"not found"});
    return route.fulfill({status:200,contentType:types[path.extname(filename)]||"application/octet-stream",body:fs.readFileSync(filename)});
   });
   await p.goto(publicOrigin+"/sekaiisan/");await visible(p,ee+"[open]");
   assert.equal(await p.evaluate(()=>location.hostname),"geology-release.test");
   await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
   const entry=p.locator(em+" [data-em-geology-entry]"),note=p.locator(em+" [data-em-geology-release-note]");
   assert((await note.textContent()).includes("形成イラストは準備中"));assert.equal(await p.locator(em+" [data-em-geology-concept-pack],"+em+" [data-em-geology-installed-load]").count(),0);
   assert.equal(await p.locator(em+" [data-em-geology-entry-art],"+em+" [data-em-geology-theater-art],"+em+" [data-em-geology-cross-art],"+em+" [data-em-geology-lab-art]").count(),0);
   assert(await entry.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
   await entry.locator('[data-em-geology-entry-route="compare"]').click();
   assert.equal(await p.locator(em+" [data-em-geology-cross-toggle]").getAttribute("aria-expanded"),"true");
   await entry.locator('[data-em-geology-entry-route="experiment"]').click();
   const lab=p.locator(em+" [data-em-geology-model]");assert.equal(await lab.locator("canvas").count(),1);
   await lab.locator('[data-em-geology-model-action="advance"]').click();
   await entry.locator('[data-em-geology-entry-site="fuji"]').click();
   const g=p.locator(em+" [data-em-geology]");assert.equal(await g.locator("[data-em-geology-theater-toggle]").getAttribute("aria-pressed"),"true");
   assert((await g.locator("[data-em-geology-art-status]").textContent()).includes("画像未登録"));
   await p.locator(em+' [data-em="photo"]').click();assert.equal(await g.locator("img").count(),0);
   assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(privateRequests,[]);assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
 }
});


test("geology park visual entrance prioritizes activities, uses credited photos and falls back without them",async()=>{for(const [width,height] of [[320,740],[390,844],[768,1024],[1440,900]]){const x=await newPage(width,height,{images:true});try{
 const p=x.page,requests=[],responses=[];
 // Verified RGB PNG (32x24); the historical 1px fixture has a bad IDAT CRC.
 const photoFixture=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAACAAAAAYCAIAAAAUMWhjAAAAJklEQVR4nGN0blvGQEvARFPTRy0YtWDUglELRi0YtWDUglELqAYA6kIBn2q0tXsAAAAASUVORK5CYII=","base64");
 const expected=new Set(["fuji","w-75","w-308"].map(k=>require("./flight.js").SCENES[k].src.replace("/1280px-","/330px-")));
 await p.route("https://thumb.wikimedia.org/**",route=>{const url=route.request().url();if(expected.has(url)){requests.push(url);return route.fulfill({status:200,contentType:"image/png",body:photoFixture});}return route.fallback();});
 p.on("response",r=>{if(expected.has(r.url()))responses.push({url:r.url(),status:r.status()});});
 await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const entry=p.locator(em+" [data-em-geology-entry]"),cards=entry.locator("[data-em-geology-entry-card]"),tools=p.locator(em+" [data-em-geology-teacher-tools]");
 assert.equal(await cards.count(),3);assert.equal(await cards.locator("img").count(),3);assert.equal(await cards.locator(".em-geology-entry-credit a").count(),6);
 for(const card of await cards.all()){
  await card.scrollIntoViewIfNeeded();const img=card.locator("img");assert.equal(await img.getAttribute("loading"),"eager");try{await card.locator(".em-geology-entry-photo[data-photo-ready=true] img").waitFor({state:"visible",timeout:10000});}catch(e){console.log("Geology thumbnail diagnostic:",JSON.stringify(await card.evaluate(n=>({state:n.querySelector(".em-geology-entry-photo")?.dataset.photoReady||null,src:n.querySelector("img")?.currentSrc||null,complete:n.querySelector("img")?.complete??null,naturalWidth:n.querySelector("img")?.naturalWidth??null,fallback:n.querySelector(".em-geology-entry-photo-fallback")?.textContent||null}))),JSON.stringify({requests,responses,messages:x.messages.slice(-15)}));throw e;}assert.equal(await img.evaluate(n=>getComputedStyle(n).opacity),"1");assert.equal(await card.locator(".em-geology-entry-photo-fallback").isVisible(),false);
  assert.deepEqual(await img.evaluate(n=>[n.naturalWidth,n.naturalHeight]),[32,24]);assert((await card.locator("button").boundingBox()).height>=48);assert(await card.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
  assert((await card.locator(".em-geology-entry-credit a").last().getAttribute("href")).startsWith("https://commons.wikimedia.org/"));
 }
 assert.deepEqual(new Set(requests),expected);assert(responses.every(r=>r.status===200));assert(await entry.evaluate(n=>n.scrollWidth<=n.clientWidth+2));assert(await tools.evaluate(n=>!!(document.querySelector("[data-em-geology-entry]").compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)));
 // Local artwork controls can precede the activities in DOM order (inside collapsed details).
 // Check the first visible activity, and preserve the complete intended activity sequence.
 assert.equal(await entry.locator("button:visible").first().getAttribute("data-em-geology-entry-site"),"fuji");
 const beforeControls=await entry.evaluate(n=>{const primary=n.querySelector("[data-em-geology-entry-site]"),teacher=n.querySelector("[data-em-geology-theater-art]");return !teacher||!!(primary.compareDocumentPosition(teacher)&Node.DOCUMENT_POSITION_FOLLOWING);});assert(beforeControls);
 assert.deepEqual(await entry.locator("[data-em-geology-entry-site],[data-em-geology-entry-route]").evaluateAll(ns=>ns.map(n=>n.dataset.emGeologyEntrySite||n.dataset.emGeologyEntryRoute)),["fuji","w-75","w-308","compare","experiment"]);
 assert.equal(await entry.locator("[data-em-geology-entry-site]:visible").count(),3);
 assert.equal(await entry.locator("[data-em-geology-entry-route]:visible").count(),2);
 await p.locator(em+' [data-em="photo"]').click();assert.equal(await cards.locator("img").count(),0);assert.equal(await cards.locator(".em-geology-entry-credit").count(),0);assert.equal(await tools.count(),0);
 await entry.locator('[data-em-geology-entry-route="experiment"]').click();assert.equal(await p.locator(em+" [data-em-geology-model-toggle]").getAttribute("aria-expanded"),"true");assert.equal(await p.locator(em+" [data-em-geology-model-canvas]").count(),0);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}
 const x=await newPage(320,740);try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 const entry=p.locator(em+" [data-em-geology-entry]");
 for(const card of await entry.locator("[data-em-geology-entry-card]").all()){
  await card.scrollIntoViewIfNeeded();await card.locator(".em-geology-entry-photo-fallback").filter({hasText:"写真を取得できません"}).waitFor({state:"visible"});
  const failed=card.locator("[data-photo-failed=true]");assert.equal(await failed.count(),1);assert((await failed.boundingBox()).height<=48);assert((await card.locator("button").textContent()).includes("シアターへ"));
 }
 await entry.locator('[data-em-geology-entry-site="fuji"]').click();assert.equal(await p.locator(em+" [data-em-geology-theater-toggle]").getAttribute("aria-pressed"),"true");assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});


test("geology journey links open matching experiments and comparisons with image-off, focus and read-only navigation",async()=>{for(const [width,height] of [[320,740],[844,390],[768,1024]]){const x=await newPage(width,height,{images:true});try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 await p.locator(em+' [data-em="photo"]').click();
 const entry=p.locator(em+" [data-em-geology-entry]"),lab=p.locator(em+" [data-em-geology-model]"),cross=p.locator(em+" [data-em-geology-cross]"),g=p.locator(em+" [data-em-geology]");
 const snapshot=()=>p.evaluate(()=>[localStorage,sessionStorage].map(s=>Object.fromEntries(Array.from({length:s.length},(_,i)=>s.key(i)).sort().map(k=>[k,s.getItem(k)]))));
 const before=await snapshot();
 for(const [site,mode,pair] of [["fuji","volcano","build-carve"],["w-75","river","build-carve"],["w-308","glacier","water-ice"]]){
  await entry.locator('[data-em-geology-entry-site="'+site+'"]').click();
  const journey=g.locator(".em-geology-journey");assert.equal(await journey.locator("button").count(),3);assert(await journey.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
  for(const button of await journey.locator("button").all())assert((await button.boundingBox()).height>=48);
  await g.locator("[data-em-geology-play]").click();assert.equal(await g.locator("[data-em-geology-play]").getAttribute("aria-pressed"),"true");
  await journey.locator('[data-em-geology-journey="experiment"]').click();assert.equal(await g.count(),0);
  const modeButton=lab.locator('[data-em-geology-model-mode="'+mode+'"]');assert.equal(await modeButton.getAttribute("aria-pressed"),"true");assert(await modeButton.evaluate(n=>n===document.activeElement));
  assert.equal(await lab.locator("canvas").count(),0);await lab.locator('[data-em-geology-model-action="advance"]').click();assert((await lab.locator("[data-em-geology-model-step]").textContent()).includes("1 / 5"));
  await lab.locator('[data-em-geology-journey="compare"]').click();
  const pairButton=cross.locator('[data-em-geology-cross-pair="'+pair+'"]');assert.equal(await pairButton.getAttribute("aria-pressed"),"true");assert(await pairButton.evaluate(n=>n===document.activeElement));
  await cross.locator('[data-em-geology-cross-experiment="'+mode+'"]').click();assert.equal(await modeButton.getAttribute("aria-pressed"),"true");assert((await lab.locator("[data-em-geology-model-step]").textContent()).includes("1 / 5"));
  await lab.locator('[data-em-geology-journey="entry"]').click();assert(await entry.locator("[data-em-geology-entry-site]").first().evaluate(n=>n===document.activeElement));
 }
 assert.deepEqual(await snapshot(),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}});


test("formation theaters connect directly with readable destination buttons, reset chapter and preserve records",async()=>{for(const [width,height] of [[320,740],[768,1024],[1440,900]]){const x=await newPage(width,height,{images:true});try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
 await p.locator(em+' [data-em="photo"]').click();
 const snapshot=()=>p.evaluate(()=>[localStorage,sessionStorage].map(s=>Object.fromEntries(Array.from({length:s.length},(_,i)=>s.key(i)).sort().map(k=>[k,s.getItem(k)]))));
 const before=await snapshot();await p.locator(em+' [data-em-geology-entry-site="fuji"]').click();
 const g=p.locator(em+" [data-em-geology]"),dest=g.locator("[data-em-geology-destinations]"),toggle=g.locator("[data-em-geology-theater-toggle]"),progress=g.locator("[data-em-geology-chapter-progress]");
 const targets=["fuji","w-75","w-308","fuji"];
 for(let i=0;i<targets.length;i++){
  const current=targets[i],expected=["fuji","w-75","w-308"].filter(k=>k!==current);
  assert.equal(await toggle.getAttribute("aria-pressed"),"true");assert.equal(await progress.evaluate(n=>n.value),1);
  assert(await toggle.evaluate(n=>n===document.activeElement));assert.deepEqual(await dest.locator("button").evaluateAll(ns=>ns.map(n=>n.dataset.emGeologyNextSite)),expected);
  assert(await dest.evaluate(n=>n.scrollWidth<=n.clientWidth+2));assert(await g.evaluate(n=>!!(n.querySelector("[data-em-geology-screen]").compareDocumentPosition(n.querySelector("[data-em-geology-destinations]"))&Node.DOCUMENT_POSITION_FOLLOWING)));
  for(const button of await dest.locator("button").all()){const b=await button.boundingBox();assert(b.height>=48);assert((await button.textContent()).includes("シアターへ"));assert(await button.evaluate(n=>n.scrollWidth<=n.clientWidth+2));}
  if(i===targets.length-1)break;
  await g.locator('[data-em-geology-step="2"]').click();assert.equal(await progress.evaluate(n=>n.value),3);
  await g.locator("[data-em-geology-play]").click();assert.equal(await g.locator("[data-em-geology-play]").getAttribute("aria-pressed"),"true");
  await dest.locator('[data-em-geology-next-site="'+targets[i+1]+'"]').click();assert.equal(await g.locator("[data-em-geology-play]").getAttribute("aria-pressed"),"false");
  assert.equal(await p.locator(em+" [data-em-geology-entry]").count(),0);assert.deepEqual(await snapshot(),before);
 }
 assert.deepEqual(await snapshot(),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}});


test("geology capture actual learning screens for visual review",{skip:!process.env.PARK_GEOLOGY_CAPTURE_DIR},async()=>{
 const dir=path.resolve(process.env.PARK_GEOLOGY_CAPTURE_DIR),assetRoot=process.env.PARK_GEOLOGY_ASSET_DIR?path.resolve(process.env.PARK_GEOLOGY_ASSET_DIR):null;
 const museum=require("./museum.js"),{readVerified}=require("./install-geology-preview.cjs"),shots=[];
 const actual=assetRoot?{concept:Object.values(museum.GEOLOGY_CONCEPT_DRAFTS).map(e=>{const f=path.join(assetRoot,"concept-webp",path.basename(e.src));readVerified(f,e);return f;}),formation:museum.GEOLOGY_KEYS.flatMap(k=>museum.geologyDraftsFor(k)).map(e=>{const f=path.join(assetRoot,"formation-webp",path.basename(e.src));readVerified(f,e);return f;})}:null;
 fs.mkdirSync(dir,{recursive:true});
 for(const [tag,width,height] of [["phone",390,844],["tablet",768,1024],["desktop",1440,900]]){
  const x=await newPage(width,height);try{
   const p=x.page;
   const capture=async(id,title,target,position="center")=>{
    await target.evaluate((n,block)=>n.scrollIntoView({block,behavior:"instant"}),position);
    await p.evaluate(()=>document.fonts.ready);
    const filename=tag+"-"+id+".png";await p.screenshot({path:path.join(dir,filename),animations:"disabled",caret:"hide"});
    shots.push({filename,title,viewport:{width,height},media:actual?"verified local draft artwork where present; external photos blocked":"actual UI and canvas; external photos blocked; no draft artwork",records:"fresh isolated context"});
   };
   await p.goto(origin);await visible(p,ee+"[open]");await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="filter"][data-key="geology"]').click();
   const entry=p.locator(em+" [data-em-geology-entry]"),g=p.locator(em+" [data-em-geology]"),cross=p.locator(em+" [data-em-geology-cross]"),lab=p.locator(em+" [data-em-geology-model]");
   const snapshot=()=>p.evaluate(()=>[localStorage,sessionStorage].map(s=>Object.fromEntries(Array.from({length:s.length},(_,i)=>s.key(i)).sort().map(k=>[k,s.getItem(k)]))));
   const before=await snapshot();
   assert.equal(await entry.locator("[data-em-geology-entry-site]").count(),3);
   assert(await entry.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
   if(actual){
    const concept=p.locator(em+" [data-em-geology-concept-pack]"),formation=p.locator(em+" [data-em-geology-session-pack]");
    await concept.locator("summary").click();await concept.locator("[data-em-geology-concept-files]").setInputFiles(actual.concept);
    await p.waitForFunction(()=>document.querySelector("[data-em-geology-concept-count]")?.textContent==="表示済み：4 / 4枚");
    await formation.locator("summary").click();await formation.locator("[data-em-geology-session-files]").setInputFiles(actual.formation);
    await p.waitForFunction(()=>document.querySelector("[data-em-geology-session-status]")?.textContent.includes("照合一致：12枚／不一致：0枚"));
    for(const slot of ["entry","theater","cross","lab"]){
     const frame=p.locator(em+' [data-em-geology-'+slot+'-art] figure');await frame.waitFor({state:"visible"});
     assert.equal(await frame.locator("img").evaluate(n=>n.naturalWidth),1536);await capture("art-"+slot,"照合済みの未公開演出原画 "+slot,frame);
    }
   }
   await capture("01-entry","地形探究パークの入口",p.locator(em+" .em-geology-park-intro > strong"),"start");
   await capture("02-route","比較・実験への入口",entry.locator('[data-em-geology-entry-route="experiment"]'));
   await entry.locator('[data-em-geology-entry-site="w-308"]').click();await g.locator('[data-em-geology-step="2"]').click();
   assert.equal(await g.locator("[data-em-geology-theater-toggle]").getAttribute("aria-pressed"),"true");
   if(actual){
    await p.waitForFunction(()=>document.querySelector("[data-em-geology-art-status]")?.textContent.includes("ファイル照合済み"));
    const art=g.locator("[data-em-geology-art] img:not([hidden])");await art.waitFor({state:"visible"});assert.equal(await art.evaluate(n=>n.naturalWidth),1536);
    await capture("03-theater","ヨセミテ・形成シアター（照合済み試作）",art);
   }else await capture("03-theater","ヨセミテ・形成シアター（原画未登録）",g.locator("[data-em-geology-stage]"));
   const journey=g.locator(".em-geology-journey");await capture("04-journey","観察から関連実験・比較へ",journey.locator('[data-em-geology-journey="experiment"]'));
   await journey.locator('[data-em-geology-journey="compare"]').click();assert.equal(await cross.locator('[data-em-geology-cross-pair="water-ice"]').getAttribute("aria-pressed"),"true");
   await cross.locator("[data-em-geology-cross-reveal]").click();await capture("05-comparison","流水と氷河の比較展示",cross.locator("[data-em-geology-cross-question]"));
   await cross.locator('[data-em-geology-cross-experiment="glacier"]').click();assert.equal(await lab.locator('[data-em-geology-model-mode="glacier"]').getAttribute("aria-pressed"),"true");
   for(let i=0;i<5;i++)await lab.locator('[data-em-geology-model-action="advance"]').click();
   const canvas=lab.locator("[data-em-geology-model-canvas]");assert.equal(await canvas.count(),1);assert((await lab.locator("[data-em-geology-model-step]").textContent()).includes("5 / 5"));
   await capture("06-lab","氷河が谷を変える・模式断面実験",canvas);
   assert(await lab.evaluate(n=>n.scrollWidth<=n.clientWidth+2));assert.deepEqual(await snapshot(),before);assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
 }
 assert.equal(shots.length,actual?30:18);
 const manifest={kind:"actual development UI geology review",mode:actual?"local verified draft artwork; external photos blocked":"network blocked; image setting on; no artwork loaded",records:"fresh isolated context",publicationReady:false,shots};
 fs.writeFileSync(path.join(dir,"manifest.json"),JSON.stringify(manifest,null,2)+"\n");
 const esc=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const cards=shots.map(s=>'<figure><a href="'+esc(s.filename)+'"><img loading="lazy" src="'+esc(s.filename)+'" alt="'+esc(s.title)+'"></a><figcaption>'+esc(s.title)+' ｜ '+s.viewport.width+'×'+s.viewport.height+'</figcaption></figure>').join("");
 fs.writeFileSync(path.join(dir,"review.html"),'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>地形探究・実画面レビュー</title><style>body{margin:0;background:#102334;color:#edf5fa;font:16px/1.6 system-ui,sans-serif}main{max-width:1360px;margin:auto;padding:18px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px}figure{margin:0;padding:10px;border:1px solid #7894a7;background:#17394d;border-radius:10px}img{display:block;max-width:100%;height:auto;margin:auto}figcaption{padding:9px 0}h1{color:#ffe2a5}</style><main><h1>地形探究パーク｜実画面レビュー</h1><p>開発版のブラウザ画面。'+esc(manifest.mode)+'。実機・専門監修・公開承認とは別。</p><div class="grid">'+cards+'</div></main></html>');
});

// End-to-end learning result: context, local data, provenance and paper remain connected.
test("discovery comparison saves evidence, protects drafts and restores a reviewed backup without replacing older records",async()=>{const x=await newPage(390,844);try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
 const legacy={"sekaiisan-museum-v1":JSON.stringify({fuji:{note:"もとのメモ",favorite:true,observed:null}}),"sekaiisan-earth-flight-v1":JSON.stringify({visits:{fuji:{date:"2026-12-01"}},completed:{}}),"sekaiisan-study-nav-v1":JSON.stringify({version:1,grade:"g6",last:"castle"})};
 await p.evaluate(values=>Object.entries(values).forEach(([k,v])=>localStorage.setItem(k,v)),legacy);
 await p.locator(ee+' [data-ee="compare-start"]').click();await visible(p,em+"[open]");
 assert.deepEqual(await p.locator(em+" [data-em-atlas-pane]").evaluateAll(ns=>ns.map(n=>n.dataset.emAtlasPane)),["fuji","w-303"]);
 await p.locator(em+' [data-em-discovery="atlas"]').click();await visible(p,ed+"[open]");
 const observation=p.locator(ed+' [data-ed-field="observation"]');const literal='<img src=x onerror="window.bad=1">山と滝の形の違いを見つけた';
 await observation.fill(literal);await p.locator(ed+' [data-ed-field="reasoning"]').fill("写真の輪郭を手がかりに考えた。実際の大きさは写真だけで比べられない。");
 p.once("dialog",d=>d.dismiss());await p.keyboard.press("Escape");assert(await p.locator(ed).isVisible());assert.equal(await observation.inputValue(),literal);assert(await p.locator(em).isVisible());
 p.once("dialog",d=>d.dismiss());await p.evaluate(()=>location.hash="himeji");await p.waitForFunction(()=>location.hash==="");assert.equal(await observation.inputValue(),literal);assert.equal(await p.locator("#cardView").isVisible(),false);
 await p.locator(ed+' [data-ed="save"]').click();assert((await p.locator(ed+" [data-ed-status]").textContent()).includes("保存しました"));
 let saved=await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-discovery-v1")));assert.equal(saved.records.length,1);assert.deepEqual(saved.records[0].ref,{kind:"atlas",keys:["fuji","w-303"]});assert.equal(saved.records[0].observation,literal);assert.equal(await p.evaluate(()=>window.bad),undefined);
 const exportEvent=p.waitForEvent("download");await p.locator(ed+' [data-ed="export-text"]').click();const exported=await exportEvent,report=fs.readFileSync(await exported.path(),"utf8");assert(report.includes(literal));assert(report.includes("commons.wikimedia.org/wiki/File:"));assert(report.includes("Chensiyuan"));
 await p.locator(ed+' [data-ed="back"]').click();const backupEvent=p.waitForEvent("download");await p.locator(ed+' [data-ed="backup"]').click();const backupFile=await backupEvent,backup=JSON.parse(fs.readFileSync(await backupFile.path(),"utf8"));
 backup.records[0].observation="重複で上書きしてはいけない";backup.records.push({ref:{kind:"geology-model",modelId:"river",prediction:null,step:0},observation:"流れる水を調べたい",reasoning:"",question:"何を手がかりにできる？",createdAt:"2026-12-12T00:00:00.000Z",updatedAt:"2026-12-12T00:00:00.000Z"});
 await p.locator(ed+" [data-ed-file]").setInputFiles({name:"backup.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(backup))});
 await visible(p,ed+' [data-ed-view="import"]');assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-discovery-v1")).records.length),1);
 await p.locator(ed+' [data-ed="confirm-import"]').click();saved=await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-discovery-v1")));assert.equal(saved.records.length,2);assert.equal(saved.records[0].observation,literal);
 await p.locator(ed+" [data-ed-file]").setInputFiles({name:"future.json",mimeType:"application/json",buffer:Buffer.from('{"version":99,"records":[]}')});await p.waitForFunction(()=>document.querySelector('[data-ed-status]').textContent.includes("新しい版"));assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-discovery-v1")).records.length),2);
 assert.deepEqual(await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(legacy)),legacy);
 await p.locator(ed+' [data-ed="close"]').click();await p.locator(em+' [data-em="park"]').click();await visible(p,ee+"[open]");
 await p.locator(ee+' [data-ee="launch"][data-key="discovery"]').click();assert.equal(await p.locator(ed+" [data-ed-record]").count(),2);
 await p.reload();await p.locator("#ef-entrance-entry").click();await p.locator(ee+' [data-ee="launch"][data-key="discovery"]').click();assert.equal(await p.locator(ed+" [data-ed-record]").count(),2);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("discovery geology model records an unanswered prediction and restores the exact teaching step without stamps",async()=>{const x=await newPage(768,900);try{
 const p=x.page;await p.goto(origin);await p.locator(ee+' [data-key="geology"]').click();await p.locator(em+' [data-em-geology-entry-route="experiment"]').click();
 const lab=p.locator(em+" [data-em-geology-model]");await lab.locator('[data-em-geology-model-mode="river"]').click();for(let i=0;i<2;i++)await lab.locator('[data-em-geology-model-action="advance"]').click();
 await lab.locator('[data-em-discovery="geology-model"]').click();await visible(p,ed+"[open]");assert((await p.locator(ed+" .ed-clues").textContent()).includes("未選択"));assert((await p.locator(ed+" .ed-clues").textContent()).includes("2 / 5"));
 await p.locator(ed+' [data-ed-field="observation"]').fill("モデルで変わった場所を見つけた");await p.locator(ed+' [data-ed="save"]').click();
 const record=await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-discovery-v1")).records[0]);assert.deepEqual(record.ref,{kind:"geology-model",modelId:"river",prediction:null,step:2});
 await p.locator(ed+' [data-ed="return"]').click();assert.equal(await p.locator(ed).isVisible(),false);assert((await lab.locator("[data-em-geology-model-step]").textContent()).includes("2 / 5"));assert.equal(await lab.locator('[data-em-geology-model-prediction][aria-pressed="true"]').count(),0);
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("discovery in a live film explicitly pauses and preserves the current video and source",async()=>{const x=await newPage(1000,820,{map:true,images:true,films:true,motion:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();await p.locator('#ef-root [data-ef="arrive-view"]').click();
 await p.waitForFunction(()=>document.querySelector("#ef-root")?.classList.contains("ef-film-active"));
 await p.evaluate(()=>window.__discoveryVideo=document.querySelector("#ef-root video"));await p.locator('#ef-root [data-ef="discovery-current"]').click();await visible(p,ed+"[open]");
 assert((await p.locator(ed+" .ed-clues").textContent()).includes("実写映像"));assert.equal(await p.evaluate(()=>window.__discoveryVideo.paused),true);
 const at=await p.evaluate(()=>window.__discoveryVideo.currentTime);await p.locator(ed+' [data-ed-field="observation"]').fill("映像で見えた山の輪郭");await p.locator(ed+' [data-ed="save"]').click();
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-discovery-v1")).records[0]);assert.deepEqual(saved.ref,{kind:"flight",keys:["fuji"],media:"film",phase:"view"});
 await p.locator(ed+' [data-ed="return"]').click();assert.equal(await p.evaluate(()=>window.__discoveryVideo===document.querySelector("#ef-root video")),true);assert(Math.abs(await p.evaluate(()=>window.__discoveryVideo.currentTime)-at)<.1);assert.equal(await p.locator('#ef-root [data-ef="pause"]').textContent(),"再開");assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("discovery completed-flight comparison opens only the two observed stops",async()=>{const x=await newPage(1000,820,{map:true,images:true,motion:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"cinema");await p.clock.install();await p.locator(ee+' [data-key="cinema"]').click();
 for(let i=0;i<2;i++){await p.locator('#ef-root [data-ef="arrive-view"]').click();await p.clock.fastForward(41000);}
 await p.locator('#ef-root [data-ef="next"]').click();await visible(p,'#ef-root [data-ef-view="done"]');await p.locator('#ef-root [data-ef="park-next"][data-ef-key="atlas"]').click();
 assert.deepEqual(await p.locator(em+" [data-em-atlas-pane]").evaluateAll(ns=>ns.map(n=>n.dataset.emAtlasPane)),["fuji","w-303"]);await p.locator(em+' [data-em-discovery="atlas"]').click();assert.equal(await p.locator(ed+" .ed-site").count(),2);assert.equal(await p.locator(ed+" .ed-sites").textContent().then(t=>t.includes("ヨセミテ")),false);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("discovery responsive editor and color monochrome A4 preserve full learner text",async()=>{const x=await newPage(390,844);try{
 const p=x.page,dir=process.env.PARK_DISCOVERY_REVIEW_DIR;if(dir)fs.mkdirSync(dir,{recursive:true});await p.goto(origin);await p.locator(ee+' [data-ee="compare-start"]').click();await p.locator(em+' [data-em-discovery="atlas"]').click();
 const note="山と滝の形の違いを、資料の輪郭から見つけた。".repeat(10),reason="見たことと考えたことを分けた。".repeat(12),question="次は別の場所の写真も比べたい。";
 for(const [key,value] of Object.entries({observation:note,reasoning:reason,question}))await p.locator(ed+' [data-ed-field="'+key+'"]').fill(value);
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1440,900],[844,390]]){
  await p.setViewportSize({width,height});await p.locator(ed+" .ed-scroll").evaluate(n=>n.scrollTop=0);
  assert(await p.locator(ed+" .ed-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2),"discovery horizontal overflow "+width);
  assert(await p.locator(ed+' [data-ed="close"]').evaluate(n=>n.getBoundingClientRect().height>=48));assert(await p.locator(ed+" textarea").first().evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=16));
  if(dir)await p.screenshot({path:path.join(dir,"discovery-"+width+"x"+height+".png")});
 }
 await p.setViewportSize({width:1000,height:900});await p.evaluate(()=>window.print=()=>{window.__discoveryPrinted=true;});
 for(const mode of ["color","mono"]){
  if(mode==="mono")await p.locator(ed+' [data-ed="monochrome"]').click();await p.locator(ed+' [data-ed="print"]').click();assert.equal(await p.evaluate(()=>window.__discoveryPrinted),true);
  await p.emulateMedia({media:"print"});assert.equal(await p.locator('[data-ed-print-field="observation"] .ed-user-text').textContent(),note);assert.equal(await p.locator('[data-ed-print-field="reasoning"] .ed-user-text').textContent(),reason);assert.equal(await p.locator("[data-ed-print] .ed-sketch-box").count(),2);
  const pdf=await p.pdf({preferCSSPageSize:true,printBackground:true});const pages=(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length;assert(pages>=1&&pages<=6,"bounded A4 pages "+pages);
  if(dir)fs.writeFileSync(path.join(dir,"discovery-"+mode+".pdf"),pdf);await p.emulateMedia({media:"screen"});await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
 }
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("discovery saved globe evidence returns to its location after reload, with no invented photo evidence",async()=>{const x=await newPage(390,844);try{
 const p=x.page;await p.addInitScript(()=>localStorage.setItem("sekaiisan-discovery-v1",JSON.stringify({version:1,records:[{ref:{kind:"flight",keys:["fuji"],media:"map",phase:"view"},observation:"地球儀で位置を見つけた",reasoning:"",question:"",createdAt:"2026-12-12T00:00:00.000Z",updatedAt:"2026-12-12T00:00:00.000Z"}]})));
 await p.goto(origin);await p.locator(ee+' [data-key="discovery"]').click();await p.locator(ed+' [data-ed="edit"]').click();assert((await p.locator(ed+" .ed-clues").textContent()).includes("地球儀"));assert.equal(await p.locator(ed+' .ed-sources a[href*="commons.wikimedia.org"]').count(),0);
 await p.locator(ed+' [data-ed="return"]').click();await visible(p,"#cardView");assert((await p.locator("#cardView h2").textContent()).includes("富士山"));assert.equal(new URL(p.url()).hash,"#fuji");assert.equal(await p.locator(em).isVisible(),false);assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-earth-flight-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});
test("discovery module unavailable hides its activity actions while original museum remains usable",async()=>{const x=await newPage(390,844);try{
 const p=x.page;await p.route("**/flight/discovery.js?*",r=>r.abort());await p.goto(origin);const sheet=p.locator(ee+' [data-key="discovery"]');assert.equal(await sheet.isEnabled(),false);
 await p.locator(ee+' [data-key="museum"]').first().click();await p.locator(em+' [data-em="card"][data-key="fuji"]').click();assert.equal(await p.locator(em+" [data-em-discovery]:visible").count(),0);assert(await p.locator(em+" [data-em-note]").isVisible());assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});


test("local Muse intake lists 36 prompts, rejects duplicate files, previews only selected assets and exports review-only data",async()=>{
 for(const [width,height] of [[320,568],[1440,900]]){
 const x=await newPage(width,height);try{
  const p=x.page;await p.goto(origin+"/flight/muse-review.html");await visible(p,"#review-app");
  assert.equal(await p.locator("[data-slot]").count(),36);assert((await p.locator("#review-count").textContent()).startsWith("0 / 36"));
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert.equal(await p.locator("#review-prompt").getAttribute("href"),"https://docs.google.com/document/d/1TAAyYt3welSCHEzecZlaOI3fNC3gMl5tTSMUiNM_cPk/edit?tab=t.dkjcbdk8xvj2");
  await p.locator('[data-filter="HISTORY"]').click();assert.equal(await p.locator("[data-slot]").count(),12);await p.locator('[data-filter="ALL"]').click();
  const before=await p.evaluate(()=>JSON.stringify(localStorage));
  const webp=Buffer.from("UklGRjgAAABXRUJQVlA4ICwAAADwAQCdASoEAAQAAUAmJaACdLoB+AAETAAA/vSIh/5Z8/hs49/996A3gYAAAA==","base64");
  await p.locator("#review-files").setInputFiles([{name:"SEK-FUJI-FLIGHT-poster.webp",mimeType:"image/webp",buffer:webp},{name:"SEK-W-75-FLIGHT-1080p.mp4",mimeType:"video/mp4",buffer:Buffer.from("not-a-video")},{name:"SEK-W-75-FLIGHT-master.mp4",mimeType:"video/mp4",buffer:Buffer.from("a")},{name:"SEK-W-75-FLIGHT-master.mov",mimeType:"video/quicktime",buffer:Buffer.from("b")}]);
  assert((await p.locator("#review-intake").textContent()).includes("2件／保留 2件"));assert.equal(await p.locator("#review-rejected li").count(),2);
  assert((await p.locator("#review-count").textContent()).startsWith("2 / 36"));await p.locator('[data-preview="poster"]').click();
  await wait(p,()=>document.querySelector("#review-result").textContent.includes("要確認"));
  assert.equal(await p.locator("#review-media img").count(),1);assert((await p.locator("#review-result").textContent()).includes("4×4"));
  await p.locator("#review-checks input").first().check();await p.locator('[data-slot="SEK-W-75-FLIGHT"]').click();assert.equal(await p.locator("#review-media img").count(),0);
  await p.locator('[data-preview="1080p"]').click();await wait(p,()=>document.querySelector("#review-result").textContent.includes("要確認"));assert(await p.locator("#review-media video").evaluate(v=>v.paused&&v.muted));
  const downloadPromise=p.waitForEvent("download");await p.locator("#review-export").click();const download=await downloadPromise;const report=JSON.parse(fs.readFileSync(await download.path(),"utf8"));
  assert.equal(report.publicationReady,false);assert.equal(report.received.length,2);assert.equal(report.rejected.length,2);assert(report.received.every(r=>r.metadata?.ok===false));assert.deepEqual(report.review,[{id:"SEK-FUJI-FLIGHT",checked:["shape"]}]);
  await p.locator("#review-reset").click();assert((await p.locator("#review-count").textContent()).startsWith("0 / 36"));assert.equal(await p.locator("#review-media video").count(),0);assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}
});

test("gallery discovery saves exact photo and archive selections, keeps legacy sheets and restores the same pair",async()=>{
 for(const [width,height] of [[320,740],[1024,820]]){
 const x=await newPage(width,height,{images:true});try{
  const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
  const existing={ref:{kind:"atlas",keys:["fuji","w-75"]},observation:"前の記録",reasoning:"",question:"",createdAt:"2026-12-12T00:00:00.000Z",updatedAt:"2026-12-12T00:00:00.000Z"};
  await p.evaluate(record=>localStorage.setItem("sekaiisan-discovery-v1",JSON.stringify({version:1,records:[record]})),existing);
  await p.locator(ee+' [data-key="gallery"]').click();await p.locator(em+' [data-em="card"][data-key="himeji"]').click();
  const gallery=p.locator(em+" [data-em-deep-gallery]");
  await gallery.locator('[data-em="gallery-lens"][data-key="structure"]').click();
  assert.equal(await gallery.locator('[data-em-discovery="gallery"]:visible').count(),0);
  assert((await gallery.textContent()).includes("実写・歴史資料を選び直してください"));
  await gallery.locator('[data-em="gallery-lens"][data-key="history"]').click();
  const a=gallery.locator('[data-em-gallery-primary="archive"]'),b=gallery.locator('[data-em-gallery-secondary="overview"]');
  assert((await a.locator(".em-tag").textContent()).includes("資料A"));assert((await b.locator(".em-tag").textContent()).includes("資料B"));
  await p.locator(em+' [data-em="photo"]').click();assert.equal(await gallery.locator("img").count(),0);
  const snapshot=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k!=="sekaiisan-discovery-v1")));
  await gallery.locator('[data-em-discovery="gallery"]').click();await visible(p,ed+"[open]");
  const clues=p.locator(ed+" .ed-clues");assert((await clues.textContent()).includes("資料A")&&(await clues.textContent()).includes("資料B"));
  const sources=p.locator(ed+" .ed-sources");assert.equal(await sources.locator("ol li").count(),2);assert((await sources.textContent()).includes("建造当時"));
  await p.locator(ed+' [data-ed-field="observation"]').fill("古い資料と今の城の形を比べた");
  await p.locator(ed+' [data-ed="save"]').click();assert((await p.locator(ed+" [data-ed-status]").textContent()).includes("保存しました"));
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-discovery-v1")).records);
  const records=await read(),ref={kind:"gallery",key:"himeji",media:["archive","overview"]};assert.equal(records.length,2);assert.deepEqual(records[0],existing);assert.deepEqual(records[1].ref,ref);
  await p.evaluate(()=>window.print=()=>{window.__galleryPrinted=true;});
  await p.locator(ed+' [data-ed="print"]').click();assert(await p.evaluate(()=>window.__galleryPrinted));
  const sketch=await p.locator("[data-ed-print] .ed-sketch-box strong").allTextContents();assert.equal(sketch.length,2);assert(sketch[0].startsWith("資料A｜")&&sketch[1].startsWith("資料B｜"));
  await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
  await p.locator(ed+' [data-ed="return"]').click();assert(await a.isVisible());assert(await b.isVisible());
  await gallery.locator('[data-em="gallery-lens"][data-key="detail"]').click();await gallery.locator('[data-em-discovery="gallery"]').click();await visible(p,ed+"[open]");
  assert.equal(await p.locator(ed+' [data-ed-field="observation"]').inputValue(),"");
  await p.locator(ed+' [data-ed="back"]').click();assert.equal(await p.locator(ed+" [data-ed-record]").count(),2);
  await p.reload();if(!(await p.locator(ee).isVisible()))await p.locator("#ef-entrance-entry").click();
  await p.locator(ee+' [data-key="discovery"]').click();await visible(p,ed+"[open]");assert.equal(await p.locator(ed+" [data-ed-record]").count(),2);
  await p.locator(ed+" [data-ed-record]").filter({hasText:"姫路城"}).locator('[data-ed="edit"]').click();
  assert.equal(await p.locator(ed+' [data-ed-field="observation"]').inputValue(),"古い資料と今の城の形を比べた");
  await p.locator(ed+' [data-ed="return"]').click();await visible(p,em+"[open]");assert(await a.isVisible());assert(await b.isVisible());
  assert.deepEqual(await read(),records);assert.deepEqual(await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(snapshot)),snapshot);
  assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),null);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}
});

test("discovery review searches and filters saved sheets without modifying their data",async()=>{const x=await newPage(320,760);try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
 const saved={version:1,records:[
  {ref:{kind:"atlas",keys:["fuji","w-303"]},observation:"写真のヒント",reasoning:"形をくらべた",question:"",createdAt:"2026-12-12T00:00:00.000Z",updatedAt:"2026-12-12T00:00:00.000Z"},
  {ref:{kind:"geology-model",modelId:"river",prediction:null,step:0},observation:"川の流れ",reasoning:"",question:"次の谷は？",createdAt:"2026-12-12T00:00:00.000Z",updatedAt:"2026-12-12T01:00:00.000Z"}
 ]};
 const raw=JSON.stringify(saved);await p.evaluate(v=>localStorage.setItem("sekaiisan-discovery-v1",v),raw);
 await p.locator(ee+' [data-ee="launch"][data-key="discovery"]').click();await visible(p,ed+"[open]");
 const search=p.locator(ed+" [data-ed-search]"),cards=p.locator(ed+" [data-ed-record]");
 assert.equal(await cards.count(),2);
 await search.fill("ひんと");assert.equal(await cards.count(),1);assert(await search.evaluate(n=>document.activeElement===n));assert((await cards.first().textContent()).includes("写真のヒント"));
 await search.fill("富士山");assert.equal(await cards.count(),1);
 await search.fill("存在しない");assert.equal(await cards.count(),0);assert((await p.locator(ed+" .ed-empty").textContent()).includes("条件に合う"));
 await p.locator(ed+' [data-ed="list-clear"]').click();assert.equal(await cards.count(),2);
 await p.locator(ed+' [data-ed-group="geology"]').click();assert.equal(await cards.count(),1);
 await p.locator(ed+' [data-ed-questions]').click();assert.equal(await cards.count(),1);assert((await cards.first().textContent()).includes("次の谷は？"));
 await p.locator(ed+' [data-ed-group="museum"]').click();assert.equal(await cards.count(),0);
 await p.locator(ed+' [data-ed="list-clear"]').click();assert.equal(await cards.count(),2);
 await search.fill("ひんと");await cards.first().locator('[data-ed="edit"]').click();
 assert.equal(await p.locator(ed+' [data-ed-field="observation"]').inputValue(),"写真のヒント");
 await p.locator(ed+' [data-ed="back"]').click();assert.equal(await search.inputValue(),"ひんと");assert.equal(await cards.count(),1);
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-discovery-v1")),raw);
 assert(await p.locator(ed+' [data-ed-content]').evaluate(n=>n.scrollWidth<=n.clientWidth+1));assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("civilization comparison opens from the entrance and works without map or external media",async()=>{const x=await newPage(320,760);try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");const link=p.locator(ee+" [data-ee-civilization]");assert.equal(await link.getAttribute("href"),"flight/civilization.html");assert.equal(await link.getAttribute("target"),"_blank");
 await p.evaluate(()=>localStorage.setItem("sekaiisan-museum-v1","TEST_KEEP"));
 await p.goto(origin+"/flight/civilization.html");await visible(p,'[data-cv-site="w-668"]');
 assert.equal(await p.locator("[data-cv-era]").count(),3);assert.equal(await p.locator("[data-cv-site]").count(),2);
 await p.locator('[data-cv-note="similar"]').fill("祈りの建築");
 await p.locator('[data-cv-era="c15"]').click();assert.equal(await p.locator("[data-cv-site]").count(),2);assert((await p.locator('[data-cv-site="w-439"]').textContent()).includes("瀋陽"));
 await p.locator('[data-cv-choice="1"]').click();assert((await p.locator("[data-cv-feedback]").textContent()).includes("正解"));
 await p.locator('[data-cv-era="c17"]').click();assert.equal(await p.locator('[data-cv-globe="himeji"]').getAttribute("href"),"../index.html#himeji");
 assert.equal(await p.locator('[data-cv-note="similar"]').inputValue(),"");await p.locator('[data-cv-era="c12"]').click();assert.equal(await p.locator('[data-cv-note="similar"]').inputValue(),"祈りの建築");
 const dl=p.waitForEvent("download");await p.locator("[data-cv-export]").click();const file=await dl;assert(fs.readFileSync(await file.path(),"utf8").includes("祈りの建築"));
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),"TEST_KEEP");assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await p.setViewportSize({width:1440,height:900});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("architecture exploration preserves session discoveries, compares three models and leaves saved records untouched",async()=>{const x=await newPage(320,760);try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
 const link=p.locator(ee+" [data-ee-architecture]");assert.equal(await link.getAttribute("href"),"flight/architecture.html");assert.equal(await link.getAttribute("target"),"_blank");
 await p.evaluate(()=>localStorage.setItem("sekaiisan-museum-v1","TEST_KEEP"));const before=await p.evaluate(()=>JSON.stringify(localStorage));
 await p.goto(origin+"/flight/architecture.html");await visible(p,"[data-ar-total]");
 assert.equal(await p.locator("[data-ar-site]").count(),3);assert.equal(await p.locator("[data-ar-part]").count(),3);
 await p.locator('[data-ar-part="shape"]').click();await p.locator('[data-ar-part="shape"]').click();assert((await p.locator("[data-ar-total]").textContent()).includes("1 / 9"));
 await p.locator('[data-ar-level="plus"]').click();await p.locator('[data-ar-level="plus"]').click();
 assert.deepEqual(await p.locator("[data-ar-width]").evaluateAll(ns=>ns.map(n=>n.dataset.arWidth)),["64","82","100"]);
 await p.locator('[data-ar-shape="straight"]').click();assert.deepEqual(await p.locator("[data-ar-width]").evaluateAll(ns=>ns.map(n=>n.dataset.arWidth)),["100","100","100"]);
 await p.locator('[data-ar-site="himeji"]').click();await p.locator('[data-ar-part="wood"]').click();await p.locator('[data-ar-layer="wood"]').click();assert((await p.locator('[data-ar-component="wood"]').textContent()).includes("建物を支える"));
 await p.locator('[data-ar-site="machu"]').click();await p.locator('[data-ar-part="water"]').click();for(let i=0;i<3;i++)await p.locator("[data-ar-rain]").click();
 assert(await p.locator("[data-ar-rain]").isDisabled());assert((await p.locator('[data-ar-water="remaining"]').textContent()).includes("3 個"));
 await p.locator('[data-ar-outlet="no"]').click();assert((await p.locator('[data-ar-water="remaining"]').textContent()).includes("9 個"));
 await p.locator('[data-ar-answer="2"]').click();assert((await p.locator("[data-ar-feedback]").textContent()).includes("正解"));
 await p.locator('[data-ar-site="giza"]').click();assert((await p.locator("[data-ar-total]").textContent()).includes("3 / 9"));assert.equal(await p.locator("[data-ar-width]").count(),3);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await p.setViewportSize({width:1440,height:900});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("living culture compares scoped source examples, preserves pair notes and leaves storage untouched",async()=>{const x=await newPage(320,760);try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
 const link=p.locator(ee+" [data-ee-culture]");assert.equal(await link.getAttribute("href"),"flight/culture.html");assert.equal(await link.getAttribute("target"),"_blank");
 await p.evaluate(()=>localStorage.setItem("sekaiisan-museum-v1","TEST_KEEP"));const before=await p.evaluate(()=>JSON.stringify(localStorage));
 await p.goto(origin+"/flight/culture.html");await visible(p,'[data-cu-practice="washoku"]');
 assert.equal(await p.locator("[data-cu-country]").count(),3);assert.equal(await p.locator("[data-cu-choice]").count(),6);
 await p.locator('[data-cu-note="similar"]').fill("地域の食材");
 await p.locator('[data-cu-preset="cloth"]').click();assert.equal(await p.locator("[data-cu-practice]").count(),2);assert((await p.locator('[data-cu-practice="taquile"]').textContent()).includes("別の場所"));
 await p.locator('[data-cu-filter-country="kh"]').click();await p.locator('[data-cu-filter-theme="food"]').click();assert.equal(await p.locator("[data-cu-choice]").count(),0);
 await p.locator('[data-cu-filter-theme="all"]').click();assert.equal(await p.locator("[data-cu-choice]").count(),2);
 await p.locator('[data-cu-slot="1"]').click();await p.locator('[data-cu-choice="krama"]').click();
 assert.deepEqual(await p.locator("[data-cu-practice]").evaluateAll(ns=>ns.map(n=>n.dataset.cuPractice)),["taquile","krama"]);
 await p.locator('[data-cu-quiz="scope"] [data-cu-answer="2"]').click();assert((await p.locator('[data-cu-feedback="scope"]').textContent()).includes("正解"));
 await p.locator('[data-cu-preset="food"]').click();assert.equal(await p.locator('[data-cu-note="similar"]').inputValue(),"地域の食材");
 const dl=p.waitForEvent("download");await p.locator("[data-cu-export]").click();const file=await dl;const report=fs.readFileSync(await file.path(),"utf8");assert(report.includes("地域の食材"));assert(report.includes("無形文化遺産の出典"));
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.setViewportSize({width:1440,height:900});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("conservation mission rejects overspending, preserves initial plan and explains revised choices without touching storage",async()=>{const x=await newPage(320,760);try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");const link=p.locator(ee+" [data-ee-conservation]");assert.equal(await link.getAttribute("href"),"flight/conservation.html");assert.equal(await link.getAttribute("target"),"_blank");
 await p.evaluate(()=>localStorage.setItem("sekaiisan-museum-v1","TEST_KEEP"));const before=await p.evaluate(()=>JSON.stringify(localStorage));
 await p.goto(origin+"/flight/conservation.html");await visible(p,"[data-co-budget]");assert.equal(await p.locator("[data-co-mission]").count(),3);assert.equal(await p.locator("[data-co-action]").count(),5);
 assert(await p.locator("[data-co-reveal]").isDisabled());
 for(const id of ["route","survey","dialogue"])await p.locator('[data-co-action="'+id+'"]').click();
 assert((await p.locator("[data-co-budget]").textContent()).includes("使用 9 / 10"));await p.locator('[data-co-action="guide"]').click();assert((await p.locator("[data-co-feedback]").textContent()).includes("予算を超える"));assert.equal(await p.locator('[data-co-action="guide"]').getAttribute("aria-pressed"),"false");
 await p.locator("[data-co-reveal]").click();assert(await p.locator("[data-co-event]").isVisible());assert(await p.locator("[data-co-reveal]").isDisabled());
 await p.locator('[data-co-action="survey"]').click();await p.locator('[data-co-action="guide"]').click();
 assert((await p.locator("[data-co-baseline]").textContent()).includes("取り消し：石の傷みと歩道を調べる"));assert((await p.locator("[data-co-budget]").textContent()).includes("使用 8 / 10"));
 await p.locator('[data-co-note="reason"]').fill("安全を確認する");await p.locator('[data-co-note="review"]').fill("地域の人と相談");
 await p.locator('[data-co-mission="reef"]').click();assert((await p.locator("[data-co-budget]").textContent()).includes("使用 0 / 10"));
 await p.locator('[data-co-mission="machu"]').click();assert.equal(await p.locator('[data-co-note="reason"]').inputValue(),"安全を確認する");assert(await p.locator("[data-co-event]").isVisible());
 const dl=p.waitForEvent("download");await p.locator("[data-co-export]").click();const file=await dl;const report=fs.readFileSync(await file.path(),"utf8");assert(report.includes("安全を確認する"));assert(report.includes("地域の人と相談"));assert(report.includes("教材用の仮定"));
 await p.locator("[data-co-reset]").click();assert((await p.locator("[data-co-budget]").textContent()).includes("使用 0 / 10"));assert.equal(await p.locator('[data-co-note="reason"]').inputValue(),"安全を確認する");
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.setViewportSize({width:1440,height:900});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("theme routes respect map readiness and retain existing navigation and records",async()=>{const x=await newPage(320,760);try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
 const hub=p.locator(ee+" .ee-theme-hub"),courses=hub.locator("[data-ee-theme-course]");
 await p.evaluate(()=>localStorage.setItem("sekaiisan-museum-v1","TEST_KEEP"));const before=await p.evaluate(()=>JSON.stringify(localStorage));
 await p.locator(ee+' [data-ee="theme-jump"]').click();assert.equal(await p.evaluate(()=>document.activeElement.id),"ee-theme-title");
 assert.equal(await courses.count(),5);assert.equal(await hub.locator("[data-ee-theme-course]:visible").count(),5);
 assert.equal(await hub.locator(".ee-theme-step").count(),15);assert.equal(await p.locator(ee+" [data-ee-zone] .ee-card-action").count(),14);
 assert(await hub.locator('[data-theme-target="cinema"]').isDisabled());assert(await hub.locator('[data-theme-target="geology"]').isEnabled());
 await hub.locator('[data-theme-id="history"]').click();assert.equal(await hub.locator("[data-ee-theme-course]:visible").count(),1);
 assert(await hub.locator('[data-ee-civilization]').isVisible());assert(await hub.locator('[data-ee-architecture]').isVisible());assert.equal(await hub.locator('[data-theme-id="history"]').getAttribute("aria-pressed"),"true");
 const pop=p.waitForEvent("popup");await hub.locator('[data-ee-civilization]').click();const child=await pop;await child.waitForLoadState("domcontentloaded");assert(new URL(child.url()).pathname.endsWith("/flight/civilization.html"));await child.close();
 await p.locator(ee+' [data-ee="study-open"]').click();assert(!(await hub.isVisible()));
 await p.locator(ee+' [data-ee="study-back"]').click();assert(await hub.isVisible());assert.equal(await hub.locator("[data-ee-theme-course]:visible").count(),1);
 await hub.locator('[data-theme-id="all"]').click();assert.equal(await hub.locator("[data-ee-theme-course]:visible").count(),5);
 await hub.locator('[data-theme-id="nature"]').click();assert(await hub.locator('[data-theme-target="geology"]').isVisible());
 assert(await p.locator(ee+" .ee-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await p.setViewportSize({width:1440,height:900});assert(await p.locator(ee+" .ee-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
 await hub.locator('[data-theme-target="geology"]').click();await visible(p,em+"[open]");assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("local Muse reviewer verifies file SHA-256 against the technical report without changing storage",async()=>{const x=await newPage(320,760);try{
 const p=x.page;await p.goto(origin+"/flight/muse-review.html");await visible(p,"#review-app");const before=await p.evaluate(()=>JSON.stringify(localStorage));
 const bytes=Buffer.from("synthetic fixture"),name="SEK-FUJI-FLIGHT-1080p.mp4",hash=require("node:crypto").createHash("sha256").update(bytes).digest("hex");
 const report={version:1,status:"local-technical-review-only",publicationReady:false,files:[{id:"SEK-FUJI-FLIGHT",role:"1080p",name,bytes:bytes.length,sha256:hash}]};
 await p.locator("#review-files").setInputFiles([{name,mimeType:"video/mp4",buffer:bytes}]);
 const input=p.locator("#review-technical"),setReport=async data=>input.setInputFiles({name:"sekaiisan-muse-technical.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(data))});
 await setReport(report);await wait(p,()=>document.querySelector("#review-technical-status").textContent.includes("1件を読込"));
 await p.locator('[data-identity-role="1080p"]').click();await wait(p,()=>document.querySelector('[data-identity-status="1080p"]')?.textContent.includes("SHA-256一致"));
 const dl=p.waitForEvent("download");await p.locator("#review-export").click();const exported=JSON.parse(fs.readFileSync(await (await dl).path(),"utf8"));assert.equal(exported.publicationReady,false);assert.deepEqual(exported.technicalIdentity,[{id:"SEK-FUJI-FLIGHT",role:"1080p",state:"match"}]);
 await setReport({...report,files:[{...report.files[0],sha256:"b".repeat(64)}]});await wait(p,()=>document.querySelector("#review-technical-status").textContent.includes("1件を読込"));
 await p.locator('[data-identity-role="1080p"]').click();await wait(p,()=>document.querySelector('[data-identity-status="1080p"]')?.textContent.includes("SHA-256不一致"));
 await setReport({...report,publicationReady:true});await wait(p,()=>document.querySelector("#review-technical-status").textContent.includes("読込できませんでした"));assert.equal(await p.locator("[data-identity-role]").count(),0);
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 }finally{await x.close();}});

test("area gate previews one credited photograph, falls back without WebGL and releases media on navigation",async()=>{const x=await newPage(320,760,{images:true});try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
 const gate=p.locator(ee+" [data-ee-theme-gate]"),hub=p.locator(ee+" .ee-theme-hub");
 assert(!(await gate.isVisible()));await p.evaluate(()=>localStorage.setItem("sekaiisan-museum-v1","TEST_KEEP"));
 await p.locator(ee+' [data-ee="theme-jump"]').click();await hub.locator('[data-theme-id="nature"]').click();assert(await gate.isVisible());
 assert.equal(await gate.getAttribute("data-gate-id"),"nature");
 assert.equal(await gate.locator("[data-ee-gate-target]").getAttribute("data-ee-gate-target"),"geology");
 assert((await gate.locator("[data-ee-gate-ready]").textContent()).includes("今すぐ"));
 if((await p.locator(ee+' [data-ee="images"]').getAttribute("aria-pressed"))==="false")await p.locator(ee+' [data-ee="images"]').click();
 await wait(p,()=>document.querySelector('[data-ee-gate-photo] img')?.complete===true);
 assert.equal(await gate.locator("img").count(),1);assert.equal(await gate.locator("[data-ee-gate-credit] a").count(),2);
 await p.emulateMedia({reducedMotion:"reduce"});assert.equal(await gate.locator("img").evaluate(n=>getComputedStyle(n).transitionDuration),"0s");
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await gate.locator("img").count(),0);assert((await gate.locator("[data-ee-gate-credit]").textContent()).includes("景観写真なし"));
 await hub.locator('[data-theme-id="future"]').click();assert.equal(await gate.getAttribute("data-gate-id"),"future");assert.equal(await gate.locator("[data-ee-gate-target]").getAttribute("href"),"flight/conservation.html");assert.equal(await gate.locator("[data-ee-gate-target]").getAttribute("target"),"_blank");
 await hub.locator('[data-theme-id="all"]').click();assert(!(await gate.isVisible()));assert.equal(await gate.locator("img").count(),0);
 await hub.locator('[data-theme-id="history"]').click();await p.locator(ee+' [data-ee="study-open"]').click();assert(!(await gate.isVisible()));assert.equal(await gate.locator("img").count(),0);
 await p.locator(ee+' [data-ee="study-back"]').click();assert(await gate.isVisible());assert.equal(await gate.getAttribute("data-gate-id"),"history");
 assert(await p.locator(ee+" .ee-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await p.setViewportSize({width:1440,height:900});assert(await p.locator(ee+" .ee-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 await hub.locator('[data-theme-id="nature"]').click();await gate.locator("[data-ee-gate-target]").click();await visible(p,em+"[open]");assert.equal(await gate.locator("img").count(),0);
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),"TEST_KEEP");assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("cinematic photographic prologue is opt-in, finite, manually selectable and stops when leaving or reducing motion",async()=>{const x=await newPage(320,760,{images:true,motion:true});try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
 const hero=p.locator(ee+" .ee-hero"),toggle=hero.locator('[data-ee="preview-toggle"]'),index=hero.locator("[data-ee-hero-index]");
 if((await p.locator(ee+' [data-ee="images"]').getAttribute("aria-pressed"))==="false")await p.locator(ee+' [data-ee="images"]').click();
 await visible(p,ee+" [data-ee-preview-controls]");assert.equal(await toggle.getAttribute("aria-pressed"),"false");assert.equal(await hero.locator('[data-ee="hero-scene"]').count(),4);assert.equal(await index.textContent(),"1 / 4");
 await p.evaluate(()=>localStorage.setItem("sekaiisan-museum-v1","TEST_KEEP"));
 await p.clock.install();
 await p.clock.fastForward(9000);assert.equal(await index.textContent(),"1 / 4");
 await hero.locator('[data-scene-index="2"]').click();assert.equal(await index.textContent(),"3 / 4");assert((await hero.locator("[data-ee-hero-location]").textContent()).includes("イグアス"));
 await toggle.click();assert.equal(await toggle.getAttribute("aria-pressed"),"true");assert.equal(await index.textContent(),"1 / 4");
 await p.clock.fastForward(8001);assert.equal(await index.textContent(),"2 / 4");
 await toggle.click();assert.equal(await toggle.getAttribute("aria-pressed"),"false");await p.clock.fastForward(9000);assert.equal(await index.textContent(),"2 / 4");
 await toggle.click();for(let i=0;i<4;i++)await p.clock.fastForward(8001);
 assert.equal(await index.textContent(),"4 / 4");assert.equal(await toggle.getAttribute("aria-pressed"),"false");assert((await hero.locator("[data-ee-preview-note]").textContent()).includes("ここまで"));
 await toggle.click();await p.locator(ee+' [data-ee="study-open"]').click();assert.equal(await hero.locator("[data-ee-photo] img").count(),0);await p.locator(ee+' [data-ee="study-back"]').click();assert.equal(await toggle.getAttribute("aria-pressed"),"false");
 await toggle.click();await p.emulateMedia({reducedMotion:"reduce"});await wait(p,()=>document.querySelector('[data-ee="preview-toggle"]').disabled);assert.equal(await toggle.getAttribute("aria-pressed"),"false");
 await hero.locator('[data-scene-index="3"]').click();assert.equal(await index.textContent(),"4 / 4");assert.equal(await hero.locator('[data-ee="hero-scene"][aria-pressed="true"]').count(),1);
 await p.locator(ee+' [data-ee="images"]').click();assert.equal(await hero.locator("[data-ee-photo] img").count(),0);assert(!(await hero.locator("[data-ee-preview-controls]").isVisible()));
 assert(await p.locator(ee+" .ee-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2));await p.setViewportSize({width:1440,height:900});assert(await p.locator(ee+" .ee-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-museum-v1")),"TEST_KEEP");assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("area wayfinder moves between bounded gates and returns from a native attraction to the selected area",async()=>{const x=await newPage(320,760);try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
 const hub=p.locator(ee+" .ee-theme-hub"),nav=hub.locator("[data-ee-area-wayfinder]"),gate=hub.locator("[data-ee-theme-gate]");
 const current=nav.locator("[data-ee-area-current]"),next=nav.locator('[data-area-direction="next"]'),prev=nav.locator('[data-area-direction="previous"]');
 const before=await p.evaluate(()=>JSON.stringify(localStorage));
 assert.equal(await current.textContent(),"全エリア");assert(!(await next.isVisible()));assert(!(await prev.isVisible()));
 await hub.locator('[data-theme-id="nature"]').click();assert.equal(await current.textContent(),"自然のふしぎ");assert(!(await prev.isVisible()));assert(await next.isVisible());
 await next.click();assert.equal(await current.textContent(),"歴史と建築");assert.equal(await gate.getAttribute("data-gate-id"),"history");assert.equal(await p.evaluate(()=>document.activeElement.id),"ee-theme-gate-title");
 await next.click();assert.equal(await current.textContent(),"文化とくらし");await next.click();assert.equal(await current.textContent(),"地球を守る未来");await next.click();assert.equal(await current.textContent(),"自分だけの世界旅行");assert(!(await next.isVisible()));
 await prev.click();assert.equal(await current.textContent(),"地球を守る未来");await nav.locator('[data-ee="area-all"]').click();assert.equal(await current.textContent(),"全エリア");assert(!(await gate.isVisible()));assert.equal(await hub.locator("[data-ee-theme-course]:visible").count(),5);
 await hub.locator('[data-theme-id="history"]').click();await nav.locator('[data-ee="area-home"]').click();assert.equal(await current.textContent(),"全エリア");assert.equal(await p.evaluate(()=>document.activeElement.id),"ee-title");
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
 await hub.locator('[data-theme-id="nature"]').click();await gate.locator("[data-ee-gate-target]").click();await visible(p,em+"[open]");
 await p.locator(em+' [data-em="park"]').click();await visible(p,ee+"[open]");assert.equal(await current.textContent(),"自然のふしぎ");assert.equal(await p.evaluate(()=>document.activeElement.id),"ee-theme-gate-title");assert(await gate.isVisible());
 assert(await p.locator(ee+" .ee-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2));await p.setViewportSize({width:1440,height:900});assert(await p.locator(ee+" .ee-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("read-only passport combines legacy record counts without rewriting records and opens existing detail views",async()=>{const x=await newPage(320,760);try{
 const p=x.page;await p.addInitScript(()=>{
  const d="2026-12-12T00:00:00.000Z";
  localStorage.setItem("sekaiisan-earth-flight-v1",JSON.stringify({visits:{fuji:{date:d},"w-303":{date:d}},completed:{}}));
  localStorage.setItem("sekaiisan-museum-v1",JSON.stringify({fuji:{observed:d,note:"PRIVATE_TEST"},himeji:{observed:d}}));
  localStorage.setItem("sekaiisan-pilot-stamps-v1",JSON.stringify({fuji:d}));localStorage.setItem("sekaiisan-time-stamps-v1",JSON.stringify({"w-86":d}));
  localStorage.setItem("sekaiisan-discovery-v1",JSON.stringify({version:1,records:[{ref:{kind:"flight",keys:["fuji"],media:"map",phase:"view"},observation:"PRIVATE_SHEET",reasoning:"",question:"",createdAt:d,updatedAt:d}]}));
 });await p.goto(origin);await visible(p,ee+"[open]");
 const dashboard=p.locator(ee+" [data-ee-passport-overview]"),metric=id=>dashboard.locator('[data-ee-passport-metric="'+id+'"] [data-ee-passport-value]');
 const before=await p.evaluate(()=>JSON.stringify(localStorage));
 await p.locator(ee+' [data-ee="passport-jump"]').click();assert.equal(await p.evaluate(()=>document.activeElement.id),"ee-passport-overview-title");
 assert.equal(await dashboard.locator("[data-ee-passport-metric]").count(),7);
 assert((await metric("visits").textContent()).startsWith("2 / "));assert.equal(await metric("observed").textContent(),"2 か所");assert.equal(await metric("pilot").textContent(),"1 か所");assert.equal(await metric("time").textContent(),"1 / 4 種類");assert.equal(await metric("discovery").textContent(),"1 / 20 件");assert.equal(await metric("scenic").textContent(),"3 / 12 地点");
 assert(await dashboard.locator('[data-record-target="passport"]').isDisabled());assert(await dashboard.locator('[data-record-target="discovery"]').isEnabled());
 const dl=p.waitForEvent("download");await dashboard.locator('[data-ee="passport-export"]').click();const report=fs.readFileSync(await (await dl).path(),"utf8");assert(report.includes("特選絶景コレクション：3 / 12 地点"));assert(!report.includes("PRIVATE_TEST"));assert(!report.includes("PRIVATE_SHEET"));
 await dashboard.locator('[data-record-target="collection"]').click();await visible(p,ee+" [data-ee-collection]");assert(!(await dashboard.isVisible()));await p.locator(ee+' [data-ee="collection-back"]').click();assert(await dashboard.isVisible());
 await dashboard.locator('[data-record-target="discovery"]').click();await visible(p,ed+"[open]");await p.locator(ed+' [data-ed="close"]').click();await p.locator("#ef-entrance-entry").click();await visible(p,ee+"[open]");assert.equal(await metric("discovery").textContent(),"1 / 20 件");
 assert(await p.locator(ee+" .ee-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2));await p.setViewportSize({width:1440,height:900});assert(await p.locator(ee+" .ee-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2));
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("four learning attractions export portable evidence and the existing discovery import preserves legacy records",async()=>{const x=await newPage(320,760);try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
 const old={ref:{kind:"flight",keys:["fuji"],media:"map",phase:"view"},observation:"既存の記録",reasoning:"",question:"",createdAt:"2026-12-12T00:00:00.000Z",updatedAt:"2026-12-12T00:00:00.000Z"};
 await p.evaluate(record=>localStorage.setItem("sekaiisan-discovery-v1",JSON.stringify({version:1,records:[record]})),old);
 const before=await p.evaluate(()=>JSON.stringify(localStorage)),files=[];
 const routes=[
  ["civilization","c15",'[data-cv-note="similar"]',["c15"]],
  ["architecture","himeji",'[data-ar-note="observation"]',["himeji"]],
  ["culture","krama,taquile",'[data-cu-note="similar"]',["krama","taquile"]],
  ["conservation","reef",'[data-co-note="reason"]',["reef"]]
 ];
 for(const [activity,lesson,field,ids] of routes){
  await p.goto(origin+"/flight/"+activity+".html?lesson="+lesson);
  await visible(p,field);await p.locator(field).fill("資料から考えた "+activity);
  const download=p.waitForEvent("download");await p.locator("[data-learning-export]").click();
  const bytes=fs.readFileSync(await (await download).path()),data=JSON.parse(bytes);
  assert.equal(data.version,1);assert.equal(data.records.length,1);assert.deepEqual(data.records[0].ref,{kind:"learning",activity,ids});
  assert(JSON.stringify(data.records[0]).includes("資料から考えた "+activity));files.push(bytes);
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 }
 await p.goto(origin);if(!await p.locator(ee).isVisible())await p.locator("#ef-entrance-entry").click();await visible(p,ee+"[open]");
 await p.locator(ee+' [data-ee="launch"][data-key="discovery"]').first().click();await visible(p,ed+"[open]");
 for(const bytes of files){
  const previous=await p.evaluate(()=>localStorage.getItem("sekaiisan-discovery-v1"));
  await p.locator(ed+" [data-ed-file]").setInputFiles({name:"lesson.json",mimeType:"application/json",buffer:bytes});await visible(p,ed+' [data-ed-view="import"]');
  assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-discovery-v1")),previous);
  await p.locator(ed+' [data-ed="confirm-import"]').click();
 }
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem("sekaiisan-discovery-v1")));assert.equal(saved.records.length,5);assert.deepEqual(saved.records[0],old);
 await p.locator(ed+' [data-ed-group="learning"]').click();assert.equal(await p.locator(ed+" [data-ed-record]").count(),4);
 const card=p.locator(ed+" [data-ed-record]").filter({hasText:"15世紀・都市と政治・暮らし"});await card.locator('[data-ed="edit"]').click();assert.equal(await p.locator(ed+' [data-ed-field="observation"]').inputValue(),"資料から考えた civilization");
 const pop=p.context().waitForEvent("page");await p.locator(ed+' [data-ed="return"]').click();const child=await pop;await child.waitForLoadState("domcontentloaded");assert(new URL(child.url()).pathname.endsWith("/flight/civilization.html"));assert.equal(new URL(child.url()).searchParams.get("lesson"),"c15");assert.equal(await child.locator('[data-cv-era="c15"]').getAttribute("aria-pressed"),"true");await child.close();
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}});

test("compact entrance prioritizes grade and free exploration before records at small viewports",async()=>{
 for(const [width,height] of [[320,568],[375,667],[390,844]]){
  const x=await newPage(width,height);try{
   const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
   const entry=p.locator(ee+' [data-ee="study-open"]'),free=p.locator(ee+' [data-ee="attractions-open"]'),passport=p.locator(ee+' [data-ee="passport-jump"]');
   for(const el of [entry,free]){const r=await el.boundingBox();assert(r&&r.height>=48&&r.y>=0&&r.y+r.height<=height,"Initial action outside viewport "+width+"×"+height+" "+JSON.stringify(r));}
   assert(await entry.evaluate(n=>!!(n.compareDocumentPosition(document.querySelector('[data-ee="passport-jump"]'))&Node.DOCUMENT_POSITION_FOLLOWING)));
   assert((await passport.boundingBox()).height>=48);
   await passport.click();assert.equal(await p.evaluate(()=>document.activeElement.id),"ee-passport-overview-title");
   assert(await p.locator(ee+" .ee-scroll").evaluate(n=>n.scrollWidth<=n.clientWidth+2));assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
 }
});

test("shared learning navigation jumps to current writing sections and explains explicit import without mutating data",async()=>{
 for(const [width,height] of [[320,568],[1440,900]]){
  const x=await newPage(width,height);try{
   const p=x.page;
   for(const [page,lesson] of [["civilization","c15"],["architecture","himeji"],["culture","krama,taquile"],["conservation","reef"]]){
    await p.goto(origin+"/flight/"+page+".html?lesson="+lesson);
    const nav=p.locator("[data-learning-nav]"),start=nav.locator('[data-learning-jump="start"]'),writing=nav.locator('[data-learning-jump="writing"]'),guide=p.locator("[data-learning-guide]");
    await visible(p,'[data-learning-jump="writing"]');
    const before=await p.evaluate(()=>JSON.stringify(localStorage));
    for(const b of [start,writing])assert((await b.boundingBox()).height>=48);
    await start.click();assert(await p.evaluate(()=>document.activeElement===document.querySelector("main h2")));
    await writing.click();assert(await p.evaluate(()=>document.activeElement===document.querySelector("[data-learning-export]").closest("section").querySelector("h2,h3")));
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    await guide.locator("summary").click();assert(await guide.evaluate(e=>e.open));
    const link=guide.locator("[data-learning-import-entry]");assert.equal(await link.getAttribute("target"),"_blank");assert.equal(await link.getAttribute("href"),"../index.html");assert((await link.boundingBox()).height>=48);
    assert((await guide.textContent()).includes("上書きしません"));assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
    const panel=p.locator("[data-learning-actions]"),copy=panel.locator("[data-learning-copy]"),fallback=panel.locator("[data-learning-copy-text]"),status=panel.locator("[data-learning-copy-status]");
    assert(await panel.isVisible());assert((await copy.boundingBox()).height>=48);
    await p.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async text=>{window.__testCopied=text;}}}));
    await copy.click();assert((await status.textContent()).includes("まだありません"));assert(!(await fallback.isVisible()));
    const notes=p.locator("[data-learning-export]").locator("xpath=ancestor::section[1]").locator("textarea:visible").first();
    await notes.fill("TEST_OBSERVATION");
    await copy.click();await p.waitForFunction(()=>window.__testCopied?.includes("TEST_OBSERVATION")&&document.querySelector("[data-learning-copy-status]").textContent.includes("コピーしました"));assert(!(await fallback.isVisible()));
    await p.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async()=>{throw Error("denied");}}}));
    await copy.click();await fallback.waitFor({state:"visible"});assert((await fallback.inputValue()).includes("TEST_OBSERVATION"));assert(await fallback.evaluate(e=>e===document.activeElement));
    await panel.locator("[data-learning-back]").click();assert(!(await fallback.isVisible()));assert.equal(await fallback.inputValue(),"");assert.equal(await notes.inputValue(),"TEST_OBSERVATION");assert(await p.evaluate(()=>document.activeElement===document.querySelector("main h2")));
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
    await p.emulateMedia({media:"print"});assert(!(await nav.isVisible()));assert(!(await guide.isVisible()));assert(!(await panel.isVisible()));await p.emulateMedia({media:"screen"});
   }
   assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
 }
});

test("RC3 classroom and tablet viewports scale the entrance and learning pages without changing records or print",async()=>{
 for(const [width,height] of [[390,844],[768,1024],[1920,1080]]){
  const x=await newPage(width,height,{map:true});try{
   const p=x.page;await p.goto(origin);await visible(p,ee);
   const entrance=p.locator(ee),option=entrance.locator(".ee-start-option:visible,.ee-start-options .ee-study-main:visible").first();
   await option.waitFor({state:"visible"});
   const size=await option.boundingBox();assert(size.height>=48);
   if(width===768)assert(size.height>=96);
   if(width===1920){assert(size.height>=112);assert(await entrance.locator(".ee-hero h1").evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=72));}
   assert(await entrance.evaluate(n=>n.scrollWidth<=n.clientWidth+2));
   const before=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
   for(const [page,lesson] of [["civilization","c15"],["architecture","himeji"],["culture","krama,taquile"],["conservation","reef"]]){
    await p.goto(origin+"/flight/"+page+".html?lesson="+lesson);
    const nav=p.locator("[data-learning-nav]"),writing=nav.locator('[data-learning-jump="writing"]');
    await writing.waitFor({state:"visible"});
    const buttonStyle=await writing.evaluate(n=>({font:parseFloat(getComputedStyle(n).fontSize),height:n.getBoundingClientRect().height}));
    assert(buttonStyle.height>=48);
    if(width===390)assert(buttonStyle.font>=16);
    if(width===1920){assert(buttonStyle.height>=60&&buttonStyle.font>=20);assert(await p.locator("main h2").first().evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=36));}
    await writing.click();
    const notes=p.locator("[data-learning-export]").locator("xpath=ancestor::section[1]").locator("textarea:visible").first();
    await notes.fill("RC3_LAYOUT");
    assert(await notes.evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>=16));
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    await p.emulateMedia({media:"print"});assert(!(await nav.isVisible()));assert(!(await p.locator("[data-learning-actions]").isVisible()));await p.emulateMedia({media:"screen"});
    assert.equal(await notes.inputValue(),"RC3_LAYOUT");assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),before);
   }
   assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
 }
});

test("local Muse rehearsal switches exact chapters and preview sizes without autoplay or changing records",async()=>{
 for(const [width,height] of [[320,740],[1440,900]]){
  const x=await newPage(width,height);try{
   const p=x.page;await p.goto(origin+"/flight/muse-review.html");await visible(p,"#review-app");const before=await p.evaluate(()=>JSON.stringify(localStorage));
   const chapters=p.locator("#review-chapters"),flight=chapters.locator('[data-chapter="SEK-FUJI-FLIGHT"]'),history=chapters.locator('[data-chapter="SEK-FUJI-HISTORY"]'),observe=chapters.locator('[data-chapter="SEK-FUJI-OBSERVE"]');
   assert.equal(await chapters.locator("button").count(),3);assert((await p.locator("#review-rehearsal-count").textContent()).startsWith("0 / 3"));
   const webp=Buffer.from("UklGRjgAAABXRUJQVlA4ICwAAADwAQCdASoEAAQAAUAmJaACdLoB+AAETAAA/vSIh/5Z8/hs49/996A3gYAAAA==","base64");
   await p.locator("#review-files").setInputFiles([{name:"SEK-FUJI-FLIGHT-720p.mp4",mimeType:"video/mp4",buffer:Buffer.from("test only")},{name:"SEK-FUJI-FLIGHT-1080p.mp4",mimeType:"video/mp4",buffer:Buffer.from("high test only")},{name:"SEK-FUJI-HISTORY-poster.webp",mimeType:"image/webp",buffer:webp},{name:"SEK-W-75-OBSERVE-720p.mp4",mimeType:"video/mp4",buffer:Buffer.from("other site")}]);
   assert((await p.locator("#review-rehearsal-count").textContent()).startsWith("1 / 3"));assert((await flight.textContent()).includes("720p"));assert((await history.textContent()).includes("静止画"));
   await flight.click();assert.equal(await p.locator("#review-media video").count(),1);assert(await p.locator("#review-media video").evaluate(v=>v.paused&&v.muted&&!v.autoplay));
   await p.locator('[data-rehearsal-mode="high"]').click();assert.equal(await p.locator("#review-media video").count(),0);assert((await flight.textContent()).includes("1080p"));
   await history.click();await p.locator("#review-media img").waitFor();assert.equal(await p.locator("#review-media video").count(),0);
   assert((await p.locator("#review-id").textContent()).startsWith("SEK-FUJI-HISTORY"));assert.equal(await history.getAttribute("aria-pressed"),"true");
   const image=p.locator("#review-media img"),src=await image.getAttribute("src"),size=p.locator("#review-theater-toggle");
   await size.click();assert.equal(await size.getAttribute("aria-pressed"),"true");assert.equal(await image.getAttribute("src"),src);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await size.click();assert.equal(await image.getAttribute("src"),src);
   await observe.click();assert.equal(await p.locator("#review-media img, #review-media video").count(),0);assert((await p.locator("#review-result").textContent()).includes("未受領"));
   await p.locator('[data-rehearsal-mode="silent"]').click();assert((await p.locator("#review-rehearsal-count").textContent()).startsWith("0 / 3"));
   await p.locator('[data-slot="SEK-W-75-OBSERVE"]').click();assert.equal(await chapters.locator('[data-chapter^="SEK-W-75-"]').count(),3);
   await p.locator("#review-reset").click();assert((await p.locator("#review-rehearsal-count").textContent()).startsWith("0 / 3"));assert.equal(await p.locator("#review-media img, #review-media video").count(),0);
   assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
 }
});

test("RC5 blank classroom handout excludes both saved and unsaved learner text and preserves the source and draft",async()=>{
 const x=await newPage(390,844);try{
  const p=x.page;await p.goto(origin);await p.locator(ee+' [data-ee="compare-start"]').click();await p.locator(em+' [data-em-discovery="atlas"]').click();
  const dialog=p.locator(ed),field=k=>dialog.locator('[data-ed-field="'+k+'"]'),blank=dialog.locator('[data-ed="print-blank"]'),filled=dialog.locator('[data-ed="print-filled"]');
  await field("observation").fill("PRIVATE_SAVED_RC5");await dialog.locator('[data-ed="save"]').click();await field("reasoning").fill("PRIVATE_DRAFT_RC5");await field("question").fill("PRIVATE_QUESTION_RC5");
  const saved=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
  assert.equal(await filled.getAttribute("aria-pressed"),"true");assert((await blank.boundingBox()).height>=48);
  await p.evaluate(()=>window.print=()=>{window.dispatchEvent(new Event("beforeprint"));});
  await blank.click();assert.equal(await blank.getAttribute("aria-pressed"),"true");assert.equal(await filled.getAttribute("aria-pressed"),"false");
  for(const mode of ["color","mono"]){
   if(mode==="mono")await dialog.locator('[data-ed="monochrome"]').click();
   await dialog.locator('[data-ed="print"]').click();
   await p.emulateMedia({media:"print"});
   const print=p.locator("[data-ed-print]");assert(await print.isVisible());assert((await print.locator("h1").textContent()).includes("空欄"));
   assert.equal(await print.locator(".ed-user-text").count(),3);
   for(const node of await print.locator(".ed-user-text").all())assert.equal(await node.textContent(),"");
   assert(!(await print.textContent()).includes("PRIVATE_"));
   assert.equal(await print.locator(".ed-sketch-box").count(),2);assert(await print.locator(".ed-print-sources a").count()>0);
   const pdf=await p.pdf({preferCSSPageSize:true,printBackground:true});const pages=(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length;assert(pages>=1&&pages<=6);
   await p.emulateMedia({media:"screen"});await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
  }
  assert.equal(await field("observation").inputValue(),"PRIVATE_SAVED_RC5");assert.equal(await field("reasoning").inputValue(),"PRIVATE_DRAFT_RC5");assert.equal(await field("question").inputValue(),"PRIVATE_QUESTION_RC5");
  assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),saved);
  await filled.click();await dialog.locator('[data-ed="print"]').click();assert.equal(await p.locator('[data-ed-print-field="reasoning"] .ed-user-text').textContent(),"PRIVATE_DRAFT_RC5");
  await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});
test("RC5 teacher time routes link existing printable materials and never alter the five-page pack",async()=>{
 for(const [width,height] of [[320,844],[1440,900]]){const x=await newPage(width,height);try{
  const p=x.page;await p.goto(origin+"/flight/pack/preview.html");const planner=p.locator(".pack-lesson-plans");
  assert.equal(await planner.locator("details").count(),3);
  for(const time of ["5","15","45"]){const d=planner.locator('[data-pack-lesson="'+time+'"]');assert(!(await d.evaluate(n=>n.open)));const summary=d.locator("summary");assert((await summary.boundingBox()).height>=48);await summary.click();assert(await d.evaluate(n=>n.open));assert(await d.locator("li").count()>=3);}
  assert.equal(await planner.locator("a").count(),6);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await p.emulateMedia({media:"print"});assert(!(await planner.isVisible()));assert.equal(await p.locator(".sheet:visible").count(),5);
  const pdf=await p.pdf({preferCSSPageSize:true,printBackground:true});assert.equal((pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,5);
  await p.emulateMedia({media:"screen"});assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}
});

test("final candidate serves only its packaged 39 files at the production subpath and runs learning without Muse",async()=>{
 const os=require("node:os"),{build,verifyCandidate,PUBLIC_FILES,LOCAL_ONLY,CANDIDATE}=require("./package-public-candidate.cjs");
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"heritage-final-runtime-"));let isolated,x;
 try{
  const out=path.join(tmp,"candidate"),result=build(out,root);assert.equal(result.candidate,CANDIDATE);assert.equal(result.publicationReady,false);
  assert.equal(verifyCandidate(out,result.commit,root).files,39);
  const site=path.join(out,"site"),prefix="/sekaiisan/",allow=new Set(PUBLIC_FILES);
  isolated=http.createServer((req,res)=>{
   let url;try{url=new URL(req.url,"http://localhost");}catch{res.writeHead(400);return res.end();}
   if(!url.pathname.startsWith(prefix)){res.writeHead(404);return res.end("not found");}
   let name;try{name=decodeURIComponent(url.pathname.slice(prefix.length))||"index.html";}catch{res.writeHead(400);return res.end();}
   if(!allow.has(name)){res.writeHead(404);return res.end("not found");}
   res.setHeader("Content-Type",types[path.extname(name)]||(name.endsWith(".json")?"application/json; charset=utf-8":"application/octet-stream"));
   fs.createReadStream(path.join(site,name)).pipe(res);
  });
  await new Promise(r=>isolated.listen(0,"127.0.0.1",r));
  const host="http://127.0.0.1:"+isolated.address().port,base=host+prefix;
  x=await newPage(390,844);const p=x.page;
  await p.route("**/*",route=>route.request().url().startsWith(host+"/")?route.continue():route.abort());
  const manifest=JSON.parse(fs.readFileSync(path.join(out,"candidate-manifest.json"),"utf8")),hash=require("node:crypto");
  for(const file of manifest.files){
   const response=await p.request.get(base+file.path);assert.equal(response.status(),200,file.path);
   const bytes=await response.body();assert.equal(bytes.length,file.bytes,file.path);assert.equal(hash.createHash("sha256").update(bytes).digest("hex"),file.sha256,file.path);
  }
  for(const name of [...LOCAL_ONLY,"candidate-manifest.json","flight/browser-smoke.cjs","README.md","flight/assets/muse/SEK-FUJI-FLIGHT-1080p.mp4"])assert.equal((await p.request.get(base+name)).status(),404,name);
  assert.equal((await p.request.get(host+"/index.html")).status(),404);
  const missing=[];p.on("response",response=>{if(response.url().startsWith(base)&&response.status()>=400)missing.push(response.url());});
  await p.goto(base);await visible(p,ee+"[open]");
  const runtime=await p.evaluate(()=>({films:window.EarthCinema?.KEYS?.length,discovery:!!window.EarthDiscovery,review:!!window.EarthMuseReview}));
  assert.deepEqual(runtime,{films:4,discovery:true,review:false});
  await p.locator(ee+' [data-ee="compare-start"]').click();await visible(p,em+"[open]");
  await p.locator(em+' [data-em-discovery="atlas"]').click();await visible(p,ed+"[open]");
  await p.locator(ed+' [data-ed-field="observation"]').fill("RC6_PACKAGED_FIXTURE");
  await p.locator(ed+' [data-ed="save"]').click();assert((await p.locator(ed+" [data-ed-status]").textContent()).includes("保存しました"));
  const saved=await p.evaluate(()=>localStorage.getItem("sekaiisan-discovery-v1"));assert(saved&&saved.includes("RC6_PACKAGED_FIXTURE"));
  await p.locator(ed+' [data-ed="close"]').click();
  await p.goto(base+"index.html#himeji");await visible(p,"#cardView");assert((await p.locator("#cardView h2").textContent()).includes("姫路城"));
  for(const [page,lesson] of [["civilization","c15"],["architecture","himeji"],["culture","krama,taquile"],["conservation","reef"]]){
   await p.goto(base+"flight/"+page+".html?lesson="+lesson);await visible(p,'[data-learning-jump="writing"]');
   await p.locator('[data-learning-jump="writing"]').click();assert(await p.locator("[data-learning-export]").isVisible());
   assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-discovery-v1")),saved);
  }
  await p.goto(base+"flight/guide.html");await visible(p,"#teachers");
  await p.goto(base+"flight/pack/preview.html");assert.equal(await p.locator("main>.sheet").count(),5);assert.equal(await p.locator(".pack-lesson-plans details").count(),3);
  const pdf=await p.pdf({preferCSSPageSize:true,printBackground:true});assert.equal((pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)||[]).length,5);
  assert.equal(await p.evaluate(()=>localStorage.getItem("sekaiisan-discovery-v1")),saved);
  assert.deepEqual(missing,[]);assert.deepEqual(x.errors,[]);
 }finally{
  if(x)await x.close();if(isolated?.listening)await new Promise(r=>isolated.close(r));fs.rmSync(tmp,{recursive:true,force:true});
 }
});

test("immersive flight hides learning chrome, preserves media and exits without skipping",async()=>{
 const x=await newPage(1000,820,{map:true,images:true,films:true,motion:true});try{
 const p=x.page;await holdFirstVideoFrame(p);await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();const flight=p.locator("#ef-root");await flight.locator('[data-ef="arrive-view"]').click();await p.waitForFunction(()=>window.__heldFilmFrames.some(f=>f.args&&!f.cancelled));await p.evaluate(()=>window.__deliverFilmFrames(false));await p.waitForFunction(()=>document.querySelector("#ef-root")?.dataset.scenery==="film");
 const step=await flight.locator("[data-ef-step]").textContent();await p.evaluate(()=>{const r=document.querySelector("#ef-root");r.querySelector('[data-ef="immersive"]').click();});assert(await flight.locator(".ef-immersive-surface").isVisible());assert(!(await flight.locator(".ef-head").isVisible()));assert(!(await flight.locator(".ef-flight").isVisible()));assert(await flight.locator(".ef-immersive-credit a").first().isVisible());await p.keyboard.press("Escape");assert(!(await flight.locator(".ef-immersive-surface").isVisible()));assert(await flight.locator(".ef-flight").isVisible());assert.equal(await flight.locator("[data-ef-step]").textContent(),step);assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});

test("immersive photo and film credits stay separate from map attribution and links remain clickable",async()=>{
 const sizes=[[1366,850],[844,390],[390,844],[1920,1080]];
 for(const medium of ["photo","film"]){
  const x=await newPage(1366,850,{map:true,images:true,films:medium==="film",motion:true});
  try{
   const p=x.page,flight=p.locator("#ef-root");
   // Exercise the full, wrapping GSI + Sentinel attribution even with external requests blocked.
   await p.route(/^https:\/\/(?:cyberjapandata\.gsi\.go\.jp|tiles\.maps\.eox\.at)\//,
    route=>route.fulfill({contentType:"image/png",headers:{"access-control-allow-origin":"*"},body:pixel}));
   await p.goto(origin);await mapReady(x,"cinema");
   await p.locator("#attrib").getByText(/Sentinel-2/).waitFor();
   await p.locator(ee+' [data-key="cinema"]').click();
   await flight.locator('[data-ef="arrive-view"]').click();
   await p.waitForFunction(kind=>document.querySelector("#ef-root").dataset.scenery===kind,medium);
   // Keep the same decoded Fuji photograph or movie frame through each rotation and resize.
   await flight.locator('[data-ef="pause"]').click();
   await flight.locator('[data-ef="flight-settings"]').click();
   await flight.locator('[data-ef="immersive"]').click();
   await flight.locator(".ef-immersive-credit").waitFor({state:"visible"});
   const source=medium==="photo"?require("./flight.js").SCENES.fuji:require("./cinema.js").FILMS.fuji;
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    const layout=await flight.evaluate(async root=>{
     await document.fonts.ready;
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     const media=root.querySelector(".ef-immersive-credit"),map=document.querySelector("#attrib");
     function inspect(node){
      const {left,top,right,bottom,width,height}=node.getBoundingClientRect();
      const visible=node.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&width>0&&height>0&&left>=0&&top>=0&&right<=innerWidth&&bottom<=innerHeight;
      const hit=document.elementFromPoint(left+width/2,top+height/2);
      return {left,top,right,bottom,visible,centerHit:node.contains(hit)};
     }
     const links=[...media.querySelectorAll("a")].map(a=>({href:a.href,...inspect(a)}));
     return {size:[innerWidth,innerHeight],scenery:root.dataset.scenery,media:inspect(media),map:inspect(map),mapText:map.innerText,links};
    });
    const {media,map,links}=layout,tag=medium+" "+width+"x"+height;
    assert.deepEqual(layout.size,[width,height],tag);assert.equal(layout.scenery,medium,tag);
    assert.match(layout.mapText,/Natural Earth.*地理院タイル[\s\S]*Sentinel-2/,tag);
    assert(map.visible&&map.centerHit,tag+" map attribution obscured or offscreen: "+JSON.stringify(map));
    assert(media.visible,tag+" media credit offscreen: "+JSON.stringify(media));
    assert(media.bottom<=map.top||map.bottom<=media.top||media.right<=map.left||map.right<=media.left,tag+" overlapping credits: "+JSON.stringify({media,map}));
    assert.deepEqual(links.map(a=>a.href),[source.source,source.licenseUrl],tag);
    for(const link of links)assert(link.visible&&link.centerHit,tag+" inaccessible credit link: "+JSON.stringify(link));
   }
   assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
 }
});

test("immersive controls hide after idle and return on tap at phone and classroom sizes",async()=>{
 for(const [width,height] of [[844,390],[1920,1080]]){const x=await newPage(width,height,{map:true,images:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"cinema");await p.locator(ee+' [data-key="cinema"]').click();const flight=p.locator("#ef-root");await flight.locator('[data-ef="pause"]').click();await flight.locator('[data-ef="flight-settings"]').click();await flight.locator('[data-ef="immersive"]').click();
 await p.waitForFunction(()=>document.querySelector("#ef-root").classList.contains("ef-immersive-idle"));assert(!(await flight.locator(".ef-immersive-menu").isVisible()));await flight.locator(".ef-immersive-surface").click({position:{x:width/2,y:height/2}});assert(await flight.locator('[data-ef="immersive-exit"]').isVisible());await flight.locator('[data-ef="immersive-exit"]').click();assert(await flight.locator(".ef-flight").isVisible());assert.equal(await flight.locator('[data-ef="pause"]').textContent(),"再開");assert.deepEqual(x.errors,[]);
 }finally{await x.close();}}
});

test("lobby immersive preference starts the selected flight without changing storage",async()=>{
 const x=await newPage(1000,820,{map:true,images:true,motion:true});try{
 const p=x.page;await p.goto(origin);await mapReady(x,"flight");await p.locator(ee+' [data-key="flight"]').first().click();const flight=p.locator("#ef-root"),toggle=flight.locator('[data-ef="immersive-next"]');await flight.locator('[data-ef-view="lobby"] details').first().locator("summary").click();await toggle.waitFor({state:"visible"});const saved=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));await toggle.click();assert.equal(await toggle.getAttribute("aria-pressed"),"true");assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),saved);await flight.locator('[data-ef="film-tour"]').click();assert(await flight.locator(".ef-immersive-surface").isVisible());await flight.locator('[data-ef="immersive-exit"]').click();assert(await flight.locator(".ef-flight").isVisible());assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});

test("immersive-first lobby and entrance at four viewport sizes",async()=>{
 const sizes=[[390,844],[844,390],[1366,850],[1920,1080]];
 const shots=process.env.PARK_IMMERSIVE_REVIEW_DIR;
 if(shots)fs.mkdirSync(shots,{recursive:true});
 for(const [width,height] of sizes){
  const tag=width+"x"+height,x=await newPage(width,height,{map:true,images:true,motion:width!==390});
  try{
   const p=x.page;await p.addInitScript(()=>{
    // Simulate an iPhone-like implementation without the fullscreen API.
    if(innerWidth===390)Object.defineProperty(Element.prototype,"requestFullscreen",{value:undefined,configurable:true});
    else{
     const request=Element.prototype.requestFullscreen;
     if(request)Element.prototype.requestFullscreen=function(...args){window.__immersiveFullscreenGesture=navigator.userActivation.isActive;return request.apply(this,args);};
    }
   });
   await p.goto(origin);await mapReady(x,"cinema");
   const entrance=p.locator(ee+' [data-ee="immersive-launch"]'),normal=p.locator(ee+' [data-ee="launch"][data-key="cinema"]');
   assert(await entrance.isEnabled(),tag);assert(await normal.isEnabled(),tag);
   const mainBox=await entrance.boundingBox(),subBox=await normal.boundingBox();
   const feature=p.locator(ee+" .ee-feature"),featureBox=await feature.boundingBox();
   assert(mainBox.height>=64&&subBox.height>=44&&mainBox.height>subBox.height&&mainBox.width>subBox.width,tag);
   assert(Math.abs(mainBox.width-featureBox.width)<1&&subBox.y>=mainBox.y+mainBox.height,tag);
   assert(mainBox.x>=0&&mainBox.y>=0&&mainBox.x+mainBox.width<=width&&mainBox.y+mainBox.height<=height,tag+" "+JSON.stringify(mainBox));
   assert(await entrance.evaluate(e=>new Promise(resolve=>{
    const observer=new IntersectionObserver(([entry])=>{observer.disconnect();resolve(entry.intersectionRatio>.999);});
    observer.observe(e);
   })),tag+" primary clipped");
   for(const line of [entrance.locator("span"),feature.locator(".ee-film-note")]){
    assert(await line.evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects().length===1&&e.scrollWidth<=e.clientWidth+1;}),tag+" wrapped caption");
   }
   console.log("Entrance buttons",tag,JSON.stringify({mainBox,subBox}));
   if(shots){await p.mouse.move(0,0);await p.screenshot({path:path.join(shots,"entrance-"+tag+".png"),timeout:60000});}
   await p.locator(ee+' [data-ee="launch"][data-key="flight"]').first().click();
   const root=p.locator("#ef-root");
   const lobby=root.locator('[data-ef-view="lobby"]'),primary=lobby.locator('[data-ef="immersive-feature"]');
   await lobby.waitFor({state:"visible"});
   const rect=await primary.boundingBox();assert(rect&&rect.height>=64&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=height,tag+" "+JSON.stringify(rect));
   const metrics=await lobby.evaluate(el=>{
    const visible=n=>n.getClientRects().length&&n.checkVisibility({checkVisibilityCSS:true});
    const sels=["h2","h3","summary","button",".ef-route-credit",".ef-route strong",".ef-route-desc",".ef-route-meta",".ef-route-no"];
    const items=[...el.querySelectorAll(sels.join(","))].filter(visible);
    const rects=items.map(n=>({n,r:n.getBoundingClientRect()})),overlap=[];
    for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
     const {n:a,r:A}=rects[i],{n:b,r:B}=rects[j];
     if(a.contains(b)||b.contains(a))continue;
     if(Math.min(A.right,B.right)-Math.max(A.left,B.left)>1&&Math.min(A.bottom,B.bottom)-Math.max(A.top,B.top)>1)overlap.push([a.textContent,b.textContent]);
    }
    return {scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,docOverflow:document.documentElement.scrollWidth-innerWidth,overlap};
   });
   assert(metrics.scrollWidth-metrics.clientWidth<=2,tag+" "+JSON.stringify(metrics));
   assert(metrics.docOverflow<=2,tag);assert.deepEqual(metrics.overlap,[],tag);
   console.log("Immersive lobby size",tag,JSON.stringify(metrics));
   assert.equal(await lobby.locator("details[open]").count(),0,tag);
   assert.equal(await lobby.locator(".ef-route-credit").count()>0,true,tag);
   assert.equal(await lobby.locator('details [data-ef="sources"],details .ef-route-credit').count(),0,tag);
   if(shots){await p.mouse.move(0,0);await p.screenshot({path:path.join(shots,"lobby-"+tag+".png"),timeout:60000});}
   if(width===844){
    // Explicit OFF case with motion enabled; this remains an immersive photo/map flight.
    const more=lobby.locator("details").first();await more.locator("summary").focus();await p.keyboard.press("Enter");
    const film=more.locator('[data-ef="film"]');
    for(let i=0;i<3&&(await film.textContent())!=="映像：OFF";i++)await film.click();
    assert.equal(await film.textContent(),"映像：OFF");
    await more.locator("summary").click();
   }
   const saved=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
   await primary.click();assert(await root.locator(".ef-immersive-surface").isVisible(),tag);
   assert.equal(await root.locator("[data-ef-step]").textContent(),"1 / 3",tag);
   assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),saved,tag);
   if(width!==390)assert.equal(await p.evaluate(()=>window.__immersiveFullscreenGesture),true,tag);
   if(width===390||width===844){assert.equal(await root.locator("[data-ef-film-layer] video").count(),0,tag);}
   // Controls intentionally auto-hide; focus the visible menu action before returning.
   await root.locator('[data-ef="immersive-menu"]').focus();
   await p.keyboard.press("Enter");
   const exit=root.locator('[data-ef="immersive-exit"]');await exit.focus();await exit.click();
   await root.locator('.ef-head [data-ef="exit"]').click();
   await p.locator("#ef-entrance-entry").click();
   await entrance.waitFor({state:"visible"});
   await mapReady(x,"cinema");
   const entranceSaved=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
   await entrance.click();assert(await root.locator(".ef-immersive-surface").isVisible(),tag);
   assert.equal(await root.locator("[data-ef-step]").textContent(),"1 / 3",tag);
   assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),entranceSaved,tag);
   assert.deepEqual(x.errors,[],tag);
  }finally{await x.close();}
 }
});

test("lobby additional settings retain all six actions and disclosures are keyboard accessible",async()=>{
 const x=await newPage(390,844,{map:true,images:true,motion:true});
 try{
  const p=x.page;await p.goto(origin);await mapReady(x,"flight");await p.locator(ee+' [data-key="flight"]').first().click();
  const root=p.locator("#ef-root"),lobby=root.locator('[data-ef-view="lobby"]'),details=lobby.locator("details").first();
  const summaries=lobby.locator(".ef-lobby-details > summary");
  assert.deepEqual(await summaries.allTextContents(),["ほかの設定","先生・保護者の方へ","映像・写真について"]);
  for(const summary of await summaries.all()){
   const icon=summary.locator('.ef-disclosure-icon[aria-hidden="true"]');
   assert.equal(await summary.evaluate(e=>getComputedStyle(e).listStyleType),"none");
   await summary.focus();
   for(const arrow of ["▽","△"]){
    assert.equal(await icon.evaluate(e=>getComputedStyle(e,"::after").content),JSON.stringify(arrow));
    await p.keyboard.press("Enter");
   }
  }
  assert.equal(await details.locator("button[data-ef]").count(),6);
  for(const name of ["immersive-next","film","terrain","photos","narration","passport"])assert(!(await details.locator('[data-ef="'+name+'"]').isVisible()));
  await details.locator("summary").focus();await p.keyboard.press("Enter");assert.equal(await details.getAttribute("open"),"");
  for(const name of ["immersive-next","terrain","photos","narration"]){
   const b=details.locator('[data-ef="'+name+'"]'),before=await b.getAttribute("aria-pressed");
   await b.click();assert.notEqual(await b.getAttribute("aria-pressed"),before,name);await b.click();
  }
  const film=details.locator('[data-ef="film"]'),label=await film.textContent();await film.click();assert.notEqual(await film.textContent(),label);
  const saved=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
  await details.locator('[data-ef="passport"]').click();assert(await root.locator('[data-ef-view="passport"]').isVisible());
  await root.locator('[data-ef-view="passport"] [data-ef="lobby"]').click();
  assert.equal(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),saved);
  await lobby.locator('[data-ef="course-jump"]').click();assert.equal(await p.evaluate(()=>document.activeElement.id),"ef-course-title");
  assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});

test("immersive route cards, media inventory and visit-only recommendations",async()=>{
 const {ROUTES,SCENES}=require("./flight.js"),{KEYS,FILMS}=require("./cinema.js");
 const ids=["film-tour","japan","nature","world","history","night"];
 const shots=process.env.PARK_IMMERSIVE_REVIEW_DIR;
 if(shots)fs.mkdirSync(shots,{recursive:true});
 for(const [width,height] of [[390,844],[844,390],[1366,850],[1920,1080]]){
  const tag=width+"x"+height,x=await newPage(width,height,{map:true,images:true,motion:width!==390});
  try{
   const p=x.page;await p.goto(origin);await mapReady(x,"flight");
   await p.locator(ee+' [data-key="flight"]').first().click();
   const root=p.locator("#ef-root"),lobby=root.locator('[data-ef-view="lobby"]'),done=root.locator('[data-ef-view="done"]');
   const cards=lobby.locator(".ef-choice"),next=done.locator(".ef-choice");
   const keys=loc=>loc.evaluateAll(nodes=>nodes.map(b=>b.dataset.efKey));
   const shot=async name=>{if(shots){await p.mouse.move(0,0);await p.screenshot({path:path.join(shots,name+"-"+tag+".png"),timeout:60000});}};
   const fits=async el=>assert(await el.evaluate(n=>n.scrollWidth<=n.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1),tag);
   await lobby.waitFor({state:"visible"});await fits(lobby);
   assert.deepEqual(await keys(cards),ids,tag);
   const bounds=await cards.evaluateAll(nodes=>nodes.map(b=>{
    const r=b.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(b.querySelector(".ef-choice-sub"));
    return {top:r.top,height:r.height,lines:range.getClientRects().length,overflow:b.scrollWidth-b.clientWidth};
   }));
   assert.equal(new Set(bounds.map(b=>b.top)).size,width===390?1:width===844?3:2,tag);
   for(const [i,id] of ids.entries()){
    const data=id==="film-tour"?KEYS:ROUTES.find(r=>r.id===id).keys;
    const films=data.filter(k=>Object.hasOwn(FILMS,k)).length,photos=data.filter(k=>Object.hasOwn(SCENES,k)).length;
    assert.equal(await cards.nth(i).locator(".ef-choice-badge").textContent(),id==="night"?"地球儀で昼夜":(films?"実写"+films+"・":"")+"写真"+photos);
    assert((await cards.nth(i).locator(".ef-choice-meta").textContent()).startsWith(data.length+"地点"));
    assert(bounds[i].height>=64&&bounds[i].lines===1&&bounds[i].overflow<=1,tag+id+JSON.stringify(bounds[i]));
   }
   if(width===390){
    assert(await cards.first().isDisabled());assert(await cards.first().locator(".ef-choice-reason").isVisible());
    assert(await lobby.locator(".ef-choice-list").evaluate(n=>n.scrollWidth>n.clientWidth));
   }
   await shot("choices");
   if(width===390){
    await cards.last().scrollIntoViewIfNeeded();
    await shot("night");
    await cards.first().scrollIntoViewIfNeeded();
   }
   const storage=()=>p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
   if(width===844){
    const more=lobby.locator("details").first(),film=more.locator('[data-ef="film"]');
    await more.locator("summary").click();
    for(let i=0;i<3&&(await film.textContent())!=="映像：OFF";i++)await film.click();
    assert.equal(await film.textContent(),"映像：OFF");
    await more.locator("summary").click();
   }
   await p.clock.install();
   const saved=await storage();await cards.nth(1).click();
   const active=root.locator(".ef-immersive-surface");
   assert(await active.isVisible());assert.equal(await storage(),saved);
   assert.equal(await root.locator("[data-ef-course]").textContent(),"日本の空の旅");
   // Advance via the existing next action without leaving immersive mode.
   const finishTrip=async count=>{
    for(let i=0;i<count;i++)await root.locator('[data-ef="next"]').dispatchEvent("click");
    await done.waitFor({state:"visible",timeout:5000});await fits(done);
   };
   // Let every phase finish so the arrival screenshot includes real visit records.
   for(let i=0;i<30&&!(await done.isVisible());i++)await p.clock.fastForward(45000);
   await done.waitFor({state:"visible",timeout:5000});await fits(done);
   assert.match(await done.locator("[data-ef-summary]").textContent(),/7 か所/);
   assert.deepEqual(await keys(next),width===390?["nature","world"]:["film-tour","nature"]);
   await shot("arrival");
   if(width===844){
    await next.first().click();assert(await active.isVisible());
    assert.equal(await root.locator("[data-ef-step]").textContent(),"1 / 4");
    assert.equal(await root.locator('[data-ef-view="flying"] [data-ef="film"]').textContent(),"映像：標準");
   }
   if(width===1366){
    for(const id of ["film-tour","nature","world","history","night"]){
     assert.equal((await keys(next))[0],id);
     if(id==="night"){
      assert.equal(await next.first().locator(".ef-choice-badge").textContent(),"地球儀で昼夜");
      assert((await next.first().locator(".ef-choice-meta").textContent()).startsWith("7地点"));
     }
     await next.first().click();assert(await active.isVisible());
     await finishTrip(id==="film-tour"?KEYS.length:ROUTES.find(r=>r.id===id).keys.length);
    }
    assert.equal(await next.count(),0);assert(!(await done.locator("[data-ef-suggestions]").isVisible()));
   }
   if(width===390){
    await done.locator('[data-ef="lobby"]').click();
    await lobby.locator('[data-ef="route"][data-ef-key="japan"]').click();
    assert(!(await active.isVisible()));await finishTrip(7);assert.equal(await next.count(),0);
   }
   assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
 }
});

for(const scenario of ["terrain","timeout","off","media-fail","photo-error","next","exit","gentle","dem-error"])test("Fuji summit "+scenario,async()=>{
 const timeout=scenario==="timeout",mobile=timeout||scenario==="off";
 const x=await newPage(mobile?390:1366,mobile?844:850,{map:true,motion:true});
 try{
  const p=x.page,tiles=[];
  p.on("request",r=>{const z=r.url().match(/seamlessphoto\/(\d+)\//);if(z)tiles.push(Number(z[1]));});
  await p.route("https://cyberjapandata.gsi.go.jp/**",r=>r.fulfill({contentType:"image/png",headers:{"access-control-allow-origin":"*"},body:pixel}));
  await p.goto(origin);await p.waitForFunction(()=>document.querySelector('#ef-entrance-dialog [data-ee="launch"][data-key="flight"]')?.disabled===false,undefined,{timeout:60000});
  await p.locator("#attrib [data-landsat]").waitFor({state:"attached"});
  await p.evaluate(({timeout,scenario})=>{
   // Offline DEM stand-in. Keep the real MapLibre camera and sky.
   const proto=maplibregl.Map.prototype,add=proto.addSource,ease=proto.easeTo;
   const loaded=proto.isSourceLoaded,jump=proto.jumpTo;
   proto.isSourceLoaded=function(id){return id==="ef-dem"?!timeout:loaded.call(this,id);};
   proto.queryTerrainElevation=()=>3760;
   proto.jumpTo=function(o,...args){
    if(o.pitch===42&&this.getSource("photo")?.maxzoom===13){
     window.summitMap=this;window.beginWait??=performance.now();
    }
    return jump.call(this,o,...args);
   };
   proto.addSource=function(id,s){return id==="ef-dem"?this:add.call(this,id,s);};
   proto.setTerrain=function(t){this.testTerrain=t;return this;};
   proto.getTerrain=function(){return this.testTerrain;};
   proto.easeTo=function(o,...args){
    if(o.pitch===42&&o.duration===6500){
     window.summitMap=this;window.approachCap=this.getSource("photo").maxzoom;
     window.originalSky=JSON.stringify(this.getSky());
     if(scenario==="photo-error")this.fire("error",{sourceId:"photo",error:new Error("approach")});
    }
    if(window.approachCap&&o.duration>=14000)window.viewTime=performance.now();
    if(o.pitch===75&&o.easing){
     window.summitMap=this;
     window.tiltStart=performance.now();window.track=[this.getPitch(),42+33*o.easing(.5),o.pitch,o.duration];
    }
    return ease.call(this,o,...args);
   };
  },{timeout,scenario});
  await p.locator(ee+' [data-key="flight"]').first().click();
  const root=p.locator("#ef-root");
  await root.locator('[data-ef-view="lobby"] details').first().locator("summary").click();
  const terrain=root.locator('[data-ef-view="lobby"] [data-ef="terrain"]');
  await terrain.click();
  if(scenario==="off"){
   const lobby=root.locator('[data-ef-view="lobby"]'),film=lobby.locator('[data-ef="film"]');
   for(let n=0;n<4&&!/OFF/.test(await film.innerText());n++)await film.click();
   assert.match(await film.innerText(),/OFF/);
   await lobby.locator('[data-ef="photos"]').click();
  }
  await root.locator('[data-ef="immersive-feature"]').click();
  await p.waitForFunction(()=>window.approachCap,undefined,{timeout:45000});
  const restored=async()=>p.waitForFunction(()=>summitMap.getSource("photo").maxzoom===18&&summitMap.getMaxPitch()===60&&JSON.stringify(summitMap.getSky())===originalSky,undefined,{timeout:5000});
  const click=action=>root.locator('[data-ef="'+action+'"]').first().evaluate(b=>b.click());
  if(scenario==="photo-error"){
   await p.waitForFunction(()=>window.viewTime,undefined,{timeout:25000});
   assert(await p.evaluate(()=>!window.track&&summitMap.getSource("photo").maxzoom===13));
   await click("lobby");await restored();return;
  }
  assert.equal(await p.evaluate(()=>window.approachCap),13);
  await p.waitForFunction(()=>window.beginWait,undefined,{timeout:20000});
  assert(tiles.length&&!tiles.some(z=>z>=14),"GSI zooms "+tiles.join(","));
  assert.equal(await p.evaluate(()=>summitMap.getSource("photo").maxzoom),13);
  const credit=p.locator('#attrib a[href*="mapterhorn.com"]');
  await credit.click({trial:true});
  assert(await p.locator("#attrib [data-landsat]").isVisible());
  if(timeout){
   const toggle=root.locator('[data-ef="immersive-pause"]');
   await toggle.evaluate(b=>b.click());
   await p.waitForTimeout(350);
   assert(await p.evaluate(()=>!window.track&&!window.viewTime));
   await toggle.evaluate(b=>b.click());
   await p.waitForFunction(()=>window.viewTime,undefined,{timeout:20000});
   assert(await p.evaluate(()=>!window.track&&viewTime-beginWait>=7990&&summitMap.getSource("photo").maxzoom===13));
   await click("lobby");await restored();assert.deepEqual(x.errors,[]);return;
  }
  await p.waitForFunction(()=>window.track,undefined,{timeout:40000});
  const [start,mid,end,duration]=await p.evaluate(()=>window.track);
  assert(Math.abs(start-42)<1);assert.equal(Math.round(mid),65);assert.equal(end,75);assert.equal(duration,6000);
  if(scenario==="off"||scenario==="media-fail"){
   await p.waitForFunction(()=>window.viewTime,undefined,{timeout:18000});
   assert(await p.evaluate(()=>viewTime-tiltStart>=8000&&summitMap.getSource("photo").maxzoom===13));
   assert(!tiles.some(z=>z>=14));
   await click(scenario==="off"?"immersive-exit":"lobby");
  }else if(scenario==="dem-error")await p.evaluate(()=>summitMap.fire("error",{sourceId:"ef-dem",error:new Error("terrain")}));
  else await click(scenario);
  await restored();
  if(scenario!=="terrain")return;
  await p.waitForFunction(()=>!summitMap.getTerrain()&&summitMap.getPitch()<43);
  assert.equal(await p.evaluate(()=>summitMap.getSource("photo").maxzoom),18);
  assert(!await credit.isVisible());
  assert.deepEqual(await p.evaluate(()=>[summitMap.getMaxPitch(),summitMap.getSky()["fog-color"]]),[60,undefined]);
  assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});
