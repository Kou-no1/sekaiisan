"use strict";
// Browser smoke tests use a local static server and controlled external failures.
// First run failure scenarios; map-enabled tests use local MapLibre and software WebGL.
const {test}=require("node:test"),assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".svg":"image/svg+xml",".ico":"image/x-icon"};
const pixel=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+Xv7sAAAAASUVORK5CYII=","base64");
let server,browser,origin;
test.before(async()=>{
 server=http.createServer((req,res)=>{const rel=decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\/+/,"")||"index.html";const filename=path.resolve(root,rel);if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){res.writeHead(404);return res.end("not found");}res.setHeader("Content-Type",types[path.extname(filename)]||"application/octet-stream");fs.createReadStream(filename).pipe(res);});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));origin="http://127.0.0.1:"+server.address().port;browser=await chromium.launch({headless:true,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
});
test.after(async()=>{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));});
async function newPage(width,height,opts={}){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:"reduce"});const page=await context.newPage(),errors=[];
 page.on("pageerror",e=>errors.push(String(e)));
 await page.route("**/*",route=>{const url=route.request().url();if(url.startsWith(origin+"/"))return route.continue();if(opts.map&&/maplibre-gl@5\.24\.1\/dist\/maplibre-gl\.(js|css)(?:\?|$)/.test(url)){const css=url.includes(".css");return route.fulfill({status:200,contentType:css?"text/css":"text/javascript",body:fs.readFileSync(path.join(root,"node_modules","maplibre-gl","dist",css?"maplibre-gl.css":"maplibre-gl.js"))});}if(opts.images&&/wikimedia\.org/.test(url))return route.fulfill({status:200,contentType:"image/png",body:pixel});return route.abort();});
 return {page,errors,close:()=>context.close()};
}
const ee="#ef-entrance-dialog",em="#ef-museum-dialog",ex="#ef-expedition-dialog";
const visible=async(p,s)=>{await p.locator(s).waitFor({state:"visible",timeout:10000});};
const wait=async(p,fn)=>p.waitForFunction(fn,null,{timeout:10000});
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

test("actual MapLibre globe: flight, pause, museum return, skip and restore",async()=>{
 const x=await newPage(1000,820,{map:true,images:true});try{
 const p=x.page;await p.goto(origin);await visible(p,ee+"[open]");
 await p.waitForFunction(()=>document.querySelector('#ef-entrance-dialog [data-ee="launch"][data-key="flight"]')?.disabled===false,null,{timeout:35000});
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
 await p.locator('#ef-root [data-ef="exit"]').click();await p.locator("#ef-root").waitFor({state:"hidden"});
 assert.equal(await p.locator("#panel").evaluate(e=>e.inert),false);
 assert.equal(await p.locator("#map").evaluate(e=>e.inert),false);
 assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});
test("actual MapLibre globe: manual pilot arrival records a stamp",async()=>{
 const x=await newPage(900,850,{map:true});try{
 const p=x.page;await p.goto(origin);await p.waitForFunction(()=>document.querySelector('#ef-entrance-dialog [data-ee="launch"][data-key="pilot"]')?.disabled===false,null,{timeout:35000});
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
 await p.locator('#ef-root [data-ef="exit"]').click();assert.deepEqual(x.errors,[]);
 }finally{await x.close();}
});
