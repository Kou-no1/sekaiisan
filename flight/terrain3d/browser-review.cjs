"use strict";
// Local-only controlled browser QA; never contacts external sites.
const {test}=require("node:test"),assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.resolve(__dirname,"../.."),prefix="/sekaiisan/",allow=new Set(["flight/museum.js",...["index.html","terrain.css","model.mjs","app.mjs","renderer.mjs","vendor/three.module.min.js","vendor/three.core.min.js","vendor/LICENSE"].map(p=>"flight/terrain3d/"+p)]);
let server,browser,origin;
test.before(async()=>{
 server=http.createServer((req,res)=>{const pathname=new URL(req.url,"http://localhost").pathname;if(!pathname.startsWith(prefix)||!allow.has(pathname.slice(prefix.length))){res.writeHead(404);return res.end();}const file=path.join(root,pathname.slice(prefix.length));res.setHeader("Content-Type",file.endsWith(".html")?"text/html; charset=utf-8":file.endsWith(".css")?"text/css":/\.m?js$/.test(file)?"application/javascript":"text/plain");fs.createReadStream(file).pipe(res);});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));origin="http://127.0.0.1:"+server.address().port+prefix;
 browser=await chromium.launch({headless:true,channel:"chromium",args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
});
test.after(async()=>{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));});
async function pageAt(width,height,block=false){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:"reduce"}),p=await context.newPage(),errors=[],requests=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>requests.push(r.url()));
 await p.route("**/*",route=>!route.request().url().startsWith(origin)||block&&route.request().url().includes("/vendor/")?route.abort():route.continue());
 await p.goto(origin+"flight/terrain3d/index.html");await p.locator("#app").waitFor({state:"visible"});return {p,context,errors,requests};
}
test("3D lazy loading, 3 types, touch-size buttons, section and fallback preserve state",async()=>{
 for(const [width,height] of [[320,720],[768,1024],[1440,900]]){
  const {p,context,errors,requests}=await pageAt(width,height);
  try{
   assert.equal(requests.some(u=>u.includes("renderer.mjs")||u.includes("/vendor/")),false);
   await p.locator('[data-mode="river"]').click();await p.locator('[data-prediction="1"]').click();await p.locator("#advance").click();
   assert.equal(await p.locator("#step").textContent(),"1 / 5 回");
   await p.locator("#notes").fill("TEST_3D");
   await p.locator("#show3d").click();await p.locator("#stage3d canvas").waitFor({state:"visible"});
   await p.locator("#view-controls").waitFor({state:"visible"});
   for(const action of ["left","top","in","reset"])await p.locator('[data-view="'+action+'"]').click();
   const canvas=p.locator("#stage3d canvas");await canvas.focus();await p.keyboard.press("ArrowRight");
   await p.locator("#cut").click();assert.equal(await p.locator("#cut").getAttribute("aria-pressed"),"false");
   await p.locator("#quality").click();assert.equal(await p.locator("#quality").getAttribute("aria-pressed"),"true");
   for(const mode of ["volcano","glacier","river"]){await p.locator('[data-mode="'+mode+'"]').click();await p.locator("#advance").click();}
   await p.locator("#show2d").click();assert.equal(await canvas.count(),0);assert(await p.locator("#section2d").isVisible());assert.equal(await p.locator("#step").textContent(),"1 / 5 回");assert.equal(await p.locator("#notes").inputValue(),"TEST_3D");
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   assert((await p.locator("#show3d").boundingBox()).height>=48);
   assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.deepEqual(errors,[]);
   assert(requests.every(u=>u.startsWith(origin)));
  }finally{await context.close();}
 }
});
test("blocked module leaves the same model and controls working in 2D",async()=>{
 const {p,context,errors}=await pageAt(390,844,true);
 try{
  await p.locator('[data-mode="glacier"]').click();await p.locator("#advance").click();await p.locator("#show3d").click();
  await p.waitForFunction(()=>document.querySelector("#display-status").textContent.includes("読み込めません"));
  assert(await p.locator("#section2d").isVisible());assert.equal(await p.locator("#step").textContent(),"1 / 5 回");
  await p.locator("#advance").click();assert.equal(await p.locator("#step").textContent(),"2 / 5 回");assert.deepEqual(errors,[]);
 }finally{await context.close();}
});
test("WebGL context loss switches to 2D without dropping the experiment or text",async()=>{
 const {p,context,errors}=await pageAt(390,844);
 try{
  await p.locator("#advance").click();await p.locator("#notes").fill("TEST_CONTEXT_LOST");
  await p.locator("#show3d").click();await p.locator("#view-controls").waitFor({state:"visible"});
  await p.locator("#stage3d canvas").evaluate(c=>c.dispatchEvent(new Event("webglcontextlost",{cancelable:true})));
  await p.locator("#section2d").waitFor({state:"visible"});assert.equal(await p.locator("#stage3d canvas").count(),0);
  assert.equal(await p.locator("#step").textContent(),"1 / 5 回");assert.equal(await p.locator("#notes").inputValue(),"TEST_CONTEXT_LOST");assert.deepEqual(errors,[]);
 }finally{await context.close();}
});
