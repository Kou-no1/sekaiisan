"use strict";
// Browser smoke tests use a local static server and controlled external failures.
// First run failure scenarios; map-enabled tests use local MapLibre and software WebGL.
const {test}=require("node:test"),assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".svg":"image/svg+xml",".ico":"image/x-icon"};
const vendor=path.join(root,'node_modules','maplibre-gl','dist');
const maplibreName='maplibre-gl.js';
const pixel=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+Xv7sAAAAASUVORK5CYII=","base64");
const cinemaFixture=Buffer.from("GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAMfEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggMJ7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAn0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIMmni68YE0aCcgQAitZyDdW5kiIEAhoVWX1ZQOYOBASPjg4QJ7yGq4JCwgUC6gSSagQJVsIRVuYEBElTDZ0B/c3OfY8CAZ8iZRaOHRU5DT0RFUkSHjExhdmY2MS43LjEwM3Nz2mPAi2PFiDJp4uvGBNGgZ8ilRaOHRU5DT0RFUkSHmExhdmM2MS4xOS4xMDEgbGlidnB4LXZwOWfIoUWjiERVUkFUSU9ORIeTMDA6MDA6MDIuMDAwMDAwMDAwAB9DtnVBW+eBAKPkgQAAgIJJg0IAA/ACNgA4JBwYQgAAoGgxD0j2TWRgAAB+Qd///3Ng8UYn03Iav//7VELidojkSg6O7O2vWhGwA4H/6lzFetXJT4EDwRAKI+yXHXLK37oyZsXjmyJ9hjHI67t4AKOUgQCnAIYAQJKcAElAAAMgAABUAACjlIEBTQCGAECSnABKwAADIAAAVAAAo5SBAfQAhgBAkpwAScAAAyAAAFQAAKOUgQKbAIYAQJKcAEigAAMgAABUAACjlIEDQQCGAECSnABHgAADIAAAVAAAo5SBA+gAhgBAkpwARuAAAyAAAFQAAKOUgQSPAIYAQJKcAEZAAAMgAABUAACjlIEFNQCGAECSnABFwAADIAAAVAAAo5SBBdwAhgBAkpwARUAAAyAAAFQAAKOUgQaDAIYAwJKcAEEAAAMgAABUAACjlIEHKQCGAECSnABE4AADIAAAVAAAHFO7a5G7j7OBALeK94EB8YIBqPCBAw==","base64");
let server,browser,origin;
test.before(async()=>{
 server=http.createServer((req,res)=>{const rel=decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\/+/,"")||"index.html";if(rel==="__map-probe"){res.setHeader("Content-Type","text/html; charset=utf-8");return res.end('<!doctype html><html><head><style>#map{width:480px;height:320px}</style></head><body><div id="map"></div><script src="/__vendor/maplibre-gl.js"></script><script>window.probe={phase:"construct"};try{const map=new maplibregl.Map({container:"map",style:{version:8,projection:{type:"globe"},sources:{},layers:[{id:"sea",type:"background",paint:{"background-color":"#1b5a8c"}}]},center:[0,0],zoom:1});map.on("error",e=>{window.probe.error=e.error?.message||String(e.error)});map.on("load",()=>window.probe.phase="ready");}catch(e){window.probe.error=String(e)}</script></body></html>');}if(rel==="__vendor/maplibre-gl.js"){res.setHeader("Content-Type","application/javascript");return fs.createReadStream(path.join(vendor,maplibreName)).pipe(res);}const filename=path.resolve(root,rel);if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){res.writeHead(404);return res.end("not found");}res.setHeader("Content-Type",types[path.extname(filename)]||"application/octet-stream");fs.createReadStream(filename).pipe(res);});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));origin="http://127.0.0.1:"+server.address().port;browser=await chromium.launch({headless:true,channel:"chromium",args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
});
test.after(async()=>{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));});
async function newPage(width,height,opts={}){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:opts.motion?"no-preference":"reduce"});const page=await context.newPage(),errors=[],messages=[];
 page.on("pageerror",e=>{errors.push(String(e));messages.push("pageerror: "+e.message);});
 page.on("console",m=>{if(["error","warning"].includes(m.type()))messages.push(m.type()+": "+m.text().slice(0,700));});
 page.on("requestfailed",r=>{if(/maplibre|__vendor|blob:/.test(r.url()))messages.push("failed: "+r.url().slice(0,300)+" "+r.failure()?.errorText);});
 await page.route("**/*",route=>{const url=route.request().url();if(url.startsWith(origin+"/"))return route.continue();if(opts.map&&/maplibre-gl@5\.24\.1\/dist\/maplibre-gl\.(js|css)(?:\?|$)/.test(url)){const css=url.includes(".css");messages.push("MapLibre fixture: "+url);return route.fulfill({status:200,contentType:css?"text/css":"application/javascript",headers:{"access-control-allow-origin":"*"},body:fs.readFileSync(path.join(vendor,css?"maplibre-gl.css":maplibreName))});}if(/\/transcoded\/.*\.vp9\.webm$/.test(url)){if(opts.films)return route.fulfill({status:200,contentType:"video/webm",body:cinemaFixture});return route.abort();}if(opts.images&&/wikimedia\.org/.test(url))return route.fulfill({status:200,contentType:"image/png",body:pixel});return route.abort();});
 return {page,errors,messages,close:()=>context.close()};
}
const ee="#ef-entrance-dialog",em="#ef-museum-dialog",ex="#ef-expedition-dialog";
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
 await p.locator('#ef-root [data-ef="museum-current"]').click();await visible(p,em+"[open]");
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

test("master v2.3: six learning purposes, unique destination cards, 48px targets and first view",async()=>{
 for(const [w,h] of [[320,568],[375,667],[390,844],[768,1024],[1024,768],[1440,900],[844,390]]){
  const x=await newPage(w,h,{images:false});try{const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
   const v=await p.locator(ee).evaluate(d=>{const grid=d.querySelector("[data-ee-grid]"),buttons=[...grid.querySelectorAll("button[data-ee=launch]")],scroll=d.querySelector(".ee-scroll"),first=buttons[0].getBoundingClientRect();return {count:buttons.length,keys:buttons.map(b=>b.dataset.key),visibleFirst:first.top<scroll.getBoundingClientRect().bottom,overflow:scroll.scrollWidth-scroll.clientWidth,sizes:buttons.map(b=>[b.getBoundingClientRect().width,b.getBoundingClientRect().height]),records:d.querySelectorAll("[data-ee-records] button").length};});
   assert.equal(v.count,6);assert.equal(new Set(v.keys).size,6);assert.equal(v.records,2);assert(v.visibleFirst,"first learning card not in viewport at "+w+"x"+h);assert(v.overflow<=2,"horizontal overflow at "+w);assert(v.sizes.every(([a,b])=>a>=48&&b>=48));
   assert.equal(await p.locator(ee+' [data-ee="launch"][data-key="museum"]').count(),1);
   assert(await p.locator(ee+' [data-ee="launch"][data-key="museum"]').isEnabled());
   assert(await p.locator(ee+' [data-ee="launch"][data-key="cinema"]').isDisabled());assert.deepEqual(x.errors,[]);
  }finally{await x.close();}
 }
});
test("cinema can launch in one action and reduced motion is explicit",async()=>{
 const x=await newPage(1000,820,{map:true,images:true,films:true,motion:true});try{const p=x.page;await p.goto(origin);await mapReady(x,"flight");
 const b=p.locator(ee+' [data-ee="launch"][data-key="cinema"]');assert(await b.isEnabled());
 await p.locator(ee+' [data-ee="motion"]').click();assert(await b.isDisabled());assert((await b.textContent()).includes("通常"));
 await p.locator(ee+' [data-ee="motion"]').click();assert(await b.isEnabled());await b.click();await visible(p,'#ef-root [data-ef-view="flying"]');
 assert((await p.locator("[data-ef-course]").textContent()).includes("実写シネマ"));await p.getByRole("button",{name:"フライトを閉じて地球儀へ戻る",exact:true}).click();assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});
