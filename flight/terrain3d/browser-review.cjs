"use strict";
// Local-only controlled browser QA; never contacts external sites.
const {test}=require("node:test"),assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const root=path.resolve(__dirname,"../.."),prefix="/sekaiisan/",allow=new Set(["flight/museum.js","flight/architecture.js",...["hub.html","index.html","architecture.html","architecture-model.mjs","architecture-app.mjs","comparison.html","comparison-model.mjs","comparison-app.mjs","model-review.html","model-review.mjs","model-intake.mjs","model-loader.mjs","vendor/addons/loaders/GLTFLoader.js","vendor/addons/utils/BufferGeometryUtils.js","terrain.css","model.mjs","app.mjs","renderer.mjs","vendor/three.module.min.js","vendor/three.core.min.js","vendor/LICENSE"].map(p=>"flight/terrain3d/"+p)]);
let server,browser,origin;
test.before(async()=>{
 server=http.createServer((req,res)=>{const pathname=new URL(req.url,"http://localhost").pathname;if(!pathname.startsWith(prefix)||!allow.has(pathname.slice(prefix.length))){res.writeHead(404);return res.end();}const file=path.join(root,pathname.slice(prefix.length));res.setHeader("Content-Type",file.endsWith(".html")?"text/html; charset=utf-8":file.endsWith(".css")?"text/css":/\.m?js$/.test(file)?"application/javascript":"text/plain");fs.createReadStream(file).pipe(res);});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));origin="http://127.0.0.1:"+server.address().port+prefix;
 browser=await chromium.launch({headless:true,channel:"chromium",args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
});
test.after(async()=>{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));});
async function pageAt(width,height,block=false,page="index.html"){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:"reduce"}),p=await context.newPage(),errors=[],requests=[];
 p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>requests.push(r.url()));
 await p.route("**/*",route=>!route.request().url().startsWith(origin)||block&&route.request().url().includes("/vendor/")?route.abort():route.continue());
 await p.goto(origin+"flight/terrain3d/"+page);await p.locator("#app").waitFor({state:"visible"});return {p,context,errors,requests};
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

test("architecture 3D uses the same stack widths, selected parts and water counts as the accessible 2D view",async()=>{
 for(const [width,height] of [[320,740],[768,1024],[1440,900]]){
  const {p,context,errors,requests}=await pageAt(width,height,false,"architecture.html");
  try{
   assert.equal(requests.some(u=>u.includes("renderer.mjs")||u.includes("/vendor/")),false);
   const act=id=>p.locator('[data-action="'+id+'"]'),choose=id=>p.locator('[data-site="'+id+'"]'),part=id=>p.locator('[data-part="'+id+'"]');
   for(let i=0;i<4;i++)await act("plus").click();
   assert(await act("plus").isDisabled());assert((await p.locator("#result").textContent()).includes("100・82・64・46・28"));
   await p.locator("#notes").fill("TEST_GIZA");await p.locator('[data-answer="0"]').click();await p.locator("#check").click();assert((await p.locator("#feedback").textContent()).includes("一致"));
   await p.locator("#show3d").click();await p.locator("#view-controls").waitFor({state:"visible"});
   await p.locator('[data-view="front"]').click();await p.locator("#stage3d canvas").click();assert.equal(await part("shape").getAttribute("aria-pressed"),"true");
   assert((await p.locator("#part-detail").textContent()).includes("全体の輪郭"));
   await p.locator('[data-view="top"]').click();await p.locator('[data-view="in"]').click();await p.locator('[data-view="reset"]').click();
   await act("straight").click();assert((await p.locator("#result").textContent()).includes("100・100・100・100・100"));
   await choose("himeji").click();await act("explode").click();assert.equal(await act("explode").getAttribute("aria-pressed"),"true");
   await part("wood").click();assert((await p.locator("#part-detail").textContent()).includes("木の構造"));await act("layer-wood").click();assert((await p.locator("#part-detail").textContent()).includes("非表示"));
   assert((await p.locator("#result").textContent()).includes("2 / 3"));await act("layer-wood").click();await act("explode").click();
   await p.locator("#notes").fill("TEST_HIMEJI");
   await choose("machu").click();for(let i=0;i<3;i++)await act("rain").click();assert(await act("rain").isDisabled());
   assert((await p.locator('[data-count="remaining"] strong').textContent()).includes("3個"));assert.equal(await p.locator('[data-count="remaining"] .filled').count(),3);
   await act("closed").click();assert.equal(await p.locator('[data-count="remaining"] .filled').count(),9);assert((await p.locator("#result").textContent()).includes("9 − 出た水 0 = 残った水 9"));
   await p.locator("#quality").click();assert.equal(await p.locator("#quality").getAttribute("aria-pressed"),"true");
   await p.locator("#stage3d canvas").evaluate(c=>c.dispatchEvent(new Event("webglcontextlost",{cancelable:true})));
   await p.locator("#section2d").waitFor({state:"visible"});assert.equal(await p.locator("#stage3d canvas").count(),0);assert.equal(await p.locator('[data-count="remaining"] .filled').count(),9);
   await choose("giza").click();assert.equal(await p.locator("#notes").inputValue(),"TEST_GIZA");assert((await p.locator("#result").textContent()).includes("100・100・100・100・100"));
   await choose("himeji").click();assert.equal(await p.locator("#notes").inputValue(),"TEST_HIMEJI");
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert((await p.locator("#show3d").boundingBox()).height>=48);
   assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.deepEqual(errors,[]);
   assert(requests.every(u=>u.startsWith(origin)));
  }finally{await context.close();}
 }
});
test("architecture blocked Three.js keeps the same prediction, part buttons and count-based task in 2D",async()=>{
 const {p,context,errors}=await pageAt(390,844,true,"architecture.html");
 try{
  await p.locator('[data-site="machu"]').click();await p.locator('[data-action="rain"]').click();await p.locator('[data-answer="2"]').click();
  await p.locator("#show3d").click();await p.waitForFunction(()=>document.querySelector("#display-status").textContent.includes("読み込めません"));
  assert(await p.locator("#section2d").isVisible());assert.equal(await p.locator('[data-count="remaining"] .filled').count(),1);
  await p.locator('[data-action="closed"]').click();assert.equal(await p.locator('[data-count="remaining"] .filled').count(),3);
  await p.locator('[data-part="water"]').click();assert((await p.locator("#part-detail").textContent()).includes("水の通り道"));
  assert.equal(await p.locator('[data-answer="2"]').getAttribute("aria-pressed"),"true");
  await p.locator("#check").click();assert((await p.locator("#feedback").textContent()).includes("一致"));assert.deepEqual(errors,[]);
 }finally{await context.close();}
});

test("two terrain panels share view, step and zoom, preserve before-after and recover together",async()=>{
 for(const [width,height] of [[320,740],[768,1024],[1440,900]]){
  const {p,context,errors,requests}=await pageAt(width,height,false,"comparison.html");
  try{
   assert.equal(requests.some(u=>u.includes("renderer.mjs")||u.includes("/vendor/")),false);
   const course=id=>p.locator('[data-course="'+id+'"]'),step=n=>p.locator('[data-step="'+n+'"]');
   assert.equal(await p.locator("[data-course]").count(),6);
   await course("water-ice").click();await step(5).click();
   assert((await p.locator("#stage-label-a").textContent()).includes("流水｜5回"));assert((await p.locator("#stage-label-b").textContent()).includes("氷河｜5回"));
   await p.locator("#prediction").fill("TEST_COMPARE_PREDICTION");await p.locator("#notes").fill("TEST_COMPARE_EVIDENCE");
   await p.locator("#show3d").click();await p.locator("#view-controls").waitFor({state:"visible"});
   assert.equal(await p.locator(".compare-stage canvas").count(),2);
   const read=async()=>Promise.all(["a","b"].map(async s=>JSON.parse(await p.locator("#stage-"+s).getAttribute("data-camera"))));
   const sync=async()=>{const [a,b]=await read();for(const k of ["yaw","pitch","zoom"])assert(Math.abs(a[k]-b[k])<1e-8,k);return a;};
   const original=await sync();
   await p.locator('[data-view="left"]').click();const rotated=await sync();assert.notEqual(rotated.yaw,original.yaw);
   await p.locator('[data-view="in"]').click();assert((await sync()).zoom>original.zoom);
   const canvas=p.locator("#stage-b canvas");await canvas.focus();await p.keyboard.press("ArrowUp");assert((await sync()).pitch>1.4);
   await p.locator('[data-view="reset"]').click();const reset=await sync();assert(Math.abs(reset.zoom-1)<1e-8);
   // Exercise actual drag on the second pane; the first one must follow.
   await canvas.scrollIntoViewIfNeeded();const rect=await canvas.boundingBox();const point={x:rect.x+rect.width/2,y:rect.y+rect.height/2};
   await p.mouse.move(point.x,point.y);await p.mouse.down();await p.mouse.move(point.x+25,point.y+8,{steps:3});await p.mouse.up();
   const moved=await sync();assert(Math.abs(moved.yaw-reset.yaw)>.1);
   await p.locator("#cut").click();assert.equal(await p.locator("#cut").getAttribute("aria-pressed"),"false");
   await p.locator("#quality").click();assert.equal(await p.locator("#quality").getAttribute("aria-pressed"),"true");await sync();
   for(const key of ["before-volcano","before-river","before-glacier"]){
    await course(key).click();await step(3).click();assert((await p.locator("#stage-label-a").textContent()).endsWith("0回"));assert((await p.locator("#stage-label-b").textContent()).endsWith("3回"));await sync();
   }
   await course("water-ice").click();await step(5).click();assert.equal(await p.locator("#notes").inputValue(),"TEST_COMPARE_EVIDENCE");assert.equal(await p.locator("#prediction").inputValue(),"TEST_COMPARE_PREDICTION");
   await p.locator("#reveal").click();assert(await p.locator("#explanation").isVisible());assert((await p.locator("#explanation").textContent()).includes("どちらも岩を削り"));
   await p.locator("#stage-b canvas").evaluate(c=>c.dispatchEvent(new Event("webglcontextlost",{cancelable:true})));
   await p.locator("#canvas-a").waitFor({state:"visible"});assert(await p.locator("#canvas-b").isVisible());assert.equal(await p.locator(".compare-stage canvas").count(),0);
   assert.equal(await p.locator("#step").textContent(),"5 / 5 回");assert.equal(await p.locator("#notes").inputValue(),"TEST_COMPARE_EVIDENCE");
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));assert((await p.locator("#show3d").boundingBox()).height>=48);
   assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.deepEqual(errors,[]);assert(requests.every(u=>u.startsWith(origin)));
  }finally{await context.close();}
 }
});
test("blocked Three.js preserves both comparison profiles and independent predictions",async()=>{
 const {p,context,errors}=await pageAt(390,844,true,"comparison.html");
 try{
  await p.locator('[data-course="before-river"]').click();await p.locator('[data-step="4"]').click();await p.locator("#prediction").fill("TEST_BLOCKED");
  const before=await p.locator("#facts-a").textContent(),after=await p.locator("#facts-b").textContent();
  await p.locator("#show3d").click();await p.waitForFunction(()=>document.querySelector("#display-status").textContent.includes("読み込めません"));
  assert(await p.locator("#canvas-a").isVisible());assert(await p.locator("#canvas-b").isVisible());assert.equal(await p.locator("#facts-a").textContent(),before);assert.equal(await p.locator("#facts-b").textContent(),after);
  assert.equal(await p.locator("#prediction").inputValue(),"TEST_BLOCKED");await p.locator("#advance").click();assert.equal(await p.locator("#step").textContent(),"5 / 5 回");assert.deepEqual(errors,[]);
 }finally{await context.close();}
});

test("local reviewer validates GLB, lazily opens Three.js, exports non-approved metadata and releases GPU",async()=>{
 const {fixture,embeddedFixture}=await import("./model-fixture.mjs");
 const {p,context,errors,requests}=await pageAt(390,844,false,"model-review.html");
 try{
  assert.equal(requests.some(u=>u.includes("/vendor/")),false);
  const name="SEK-3D-ARCH-GIZA-01.glb",bytes=Buffer.from(fixture().glb());
  await p.locator("#file").setInputFiles({name,mimeType:"model/gltf-binary",buffer:bytes});
  await p.waitForFunction(()=>document.querySelector("#intake-status").textContent.includes("基本条件に一致"));
  assert.equal(await p.locator('[data-fact="triangles"]').textContent(),"1");
  assert.equal(await p.locator("#hash").textContent(),require("node:crypto").createHash("sha256").update(bytes).digest("hex"));
  assert.equal(requests.some(u=>u.includes("/vendor/")),false);
  await p.locator("#preview").click();await p.locator("#view-controls").waitFor({state:"visible"});
  assert.equal(await p.locator("#stage canvas").count(),1);
  await p.locator('[data-view="left"]').click();await p.locator('[data-view="in"]').click();
  await p.locator("#stage canvas").focus();await p.keyboard.press("Home");
  await p.locator('[data-check="shape"]').check();await p.locator("#memo").fill("TEST_REVIEW");
  const dl=p.waitForEvent("download");await p.locator("#report").click();const report=JSON.parse(fs.readFileSync(await (await dl).path(),"utf8"));
  assert.equal(report.publicationReady,false);assert.equal(report.previewOpened,true);assert.equal(report.file.stats.triangles,1);assert.deepEqual(report.selfChecks,["shape"]);
  assert(!JSON.stringify(report).includes("base64"));
  await p.locator("#stage canvas").evaluate(c=>c.dispatchEvent(new Event("webglcontextlost",{cancelable:true})));await p.locator("#stage").waitFor({state:"hidden"});
  assert.equal(await p.locator("#stage canvas").count(),0);assert(await p.locator("#metadata").isVisible());
  await p.locator("#file").setInputFiles({name:"SEK-3D-ARCH-GIZA-01.gltf",mimeType:"model/gltf+json",buffer:Buffer.from(embeddedFixture())});
  await p.waitForFunction(()=>document.querySelector('[data-fact="format"]')?.textContent==="gltf");
  assert.equal(await p.locator("#memo").inputValue(),"");assert(!(await p.locator('[data-check="shape"]').isChecked()));
  await p.locator('[data-slot="SEK-3D-ARCH-HIMEJI-01"]').click();assert(await p.locator("#preview").isDisabled());assert(!(await p.locator("#metadata").isVisible()));
  assert(await p.evaluate(()=>localStorage.length+sessionStorage.length===0&&document.documentElement.scrollWidth<=innerWidth+2));
  assert.deepEqual(errors,[]);assert(requests.every(u=>u.startsWith(origin)));
 }finally{await context.close();}
});
test("invalid and blocked models cannot load external resources or become public",async()=>{
 const {fixture}=await import("./model-fixture.mjs");
 const {p,context,errors,requests}=await pageAt(320,740,true,"model-review.html");
 try{
  const name="SEK-3D-ARCH-GIZA-01.glb",f=fixture();f.doc.buffers[0].uri="https://example.invalid/model.bin";
  await p.locator("#file").setInputFiles({name,mimeType:"model/gltf-binary",buffer:Buffer.from(f.glb())});
  await p.waitForFunction(()=>document.querySelector("#intake-status").textContent.startsWith("保留"));assert(await p.locator("#preview").isDisabled());assert(await p.locator("#report").isDisabled());
  await p.locator("#file").setInputFiles({name,mimeType:"model/gltf-binary",buffer:Buffer.from(fixture().glb())});
  await p.waitForFunction(()=>document.querySelector("#intake-status").textContent.includes("基本条件に一致"));
  await p.locator("#preview").click();await p.waitForFunction(()=>document.querySelector("#display-status").textContent.includes("表示できませんでした"));
  assert(await p.locator("#metadata").isVisible());assert(await p.locator("#fallback").isVisible());assert.equal(await p.locator("#stage canvas").count(),0);
  assert.deepEqual(errors,[]);assert(requests.every(u=>u.startsWith(origin)));
 }finally{await context.close();}
});

test("comparison exports only current course notes and canonical evidence without persistence",async()=>{
 const {p,context,errors}=await pageAt(390,844,true,"comparison.html");
 try{
  await p.locator("#notes").fill("OTHER_COURSE");
  await p.locator('[data-course="before-river"]').click();await p.locator('[data-step="4"]').click();
  await p.locator("#notes").fill("CURRENT_EVIDENCE");
  const pending=p.waitForEvent("download");await p.locator("#export-notes").click();
  const txt=fs.readFileSync(await (await pending).path(),"utf8");
  assert(txt.includes("CURRENT_EVIDENCE"));assert(!txt.includes("OTHER_COURSE"));assert(txt.includes("（未記入）"));assert(txt.includes("4 / 5"));assert(txt.includes("実測値ではありません"));assert(txt.includes("https://"));
  assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.deepEqual(errors,[]);
 }finally{await context.close();}
});

test("six comparison courses recommend matching free worksheets without changing notes",async()=>{
 const {p,context,errors}=await pageAt(390,844,true,"comparison.html");
 try{
  const pairs=[["build-carve","geology-process.html"],["water-ice","geology-observation.html"],["mountain-valley","geology-process.html"],["before-volcano","geology-process.html"],["before-river","geology-experiment.html"],["before-glacier","geology-observation.html"]];
  await p.locator("#notes").fill("KEEP_NOTE");
  for(const [id,file] of pairs){
   await p.locator('[data-course="'+id+'"]').click();
   assert.equal(await p.locator("#paper-recommended").getAttribute("href"),"../pack/"+file);
   assert.equal(await p.locator("#paper-recommended").getAttribute("target"),"_blank");
   assert((await p.locator("#paper-task").textContent()).includes("実際の寸法や年代"));
   assert(fs.existsSync(path.join(root,"flight","pack",file)));
  }
  await p.locator('[data-course="build-carve"]').click();assert.equal(await p.locator("#notes").inputValue(),"KEEP_NOTE");assert.deepEqual(errors,[]);
 }finally{await context.close();}
});

test("comparison print record includes current course only and clears after print",async()=>{
 const {p,context,errors}=await pageAt(390,844,true,"comparison.html");
 try{
  await p.locator("#notes").fill("OTHER_PRINT");
  await p.locator('[data-course="before-river"]').click();await p.locator('[data-step="5"]').click();await p.locator("#notes").fill("CURRENT_PRINT");
  await p.evaluate(()=>window.dispatchEvent(new Event("beforeprint")));await p.emulateMedia({media:"print"});
  const record=p.locator("#print-record");assert(await record.isVisible());assert.equal(await record.locator("canvas").count(),2);
  const text=await record.textContent();assert(text.includes("CURRENT_PRINT"));assert(!text.includes("OTHER_PRINT"));assert(text.includes("実測値ではありません"));assert(!(await p.locator("main").isVisible()));
  const pdf=await p.pdf({preferCSSPageSize:true});assert(pdf.length>1000);
  await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));await p.emulateMedia({media:"screen"});
  assert(!(await record.isVisible()));assert.equal(await record.locator("canvas").count(),0);assert.equal(await p.locator("#notes").inputValue(),"CURRENT_PRINT");assert.deepEqual(errors,[]);
 }finally{await context.close();}
});

test("static learning hub offers three reachable lessons without loading Three.js",async()=>{
 for(const width of [320,1440]){
  const context=await browser.newContext({viewport:{width,height:900}}),p=await context.newPage(),requests=[];
  p.on("request",r=>requests.push(r.url()));
  try{
   await p.goto(origin+"flight/terrain3d/hub.html");
   assert.equal(await p.locator(".hub-card").count(),3);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
   assert(!requests.some(u=>u.includes("/vendor/")));
   for(const file of ["index.html","architecture.html","comparison.html"]){
    await p.locator('.hub-card[href="'+file+'"]').click();await p.locator("#app").waitFor({state:"visible"});
    assert.equal(await p.locator('nav a[href="hub.html"]').getAttribute("target"),"_blank");
    await p.goto(origin+"flight/terrain3d/hub.html");
   }
   assert(!requests.some(u=>u.includes("/vendor/")));
  }finally{await context.close();}
 }
});
