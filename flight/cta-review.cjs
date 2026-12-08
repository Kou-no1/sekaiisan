"use strict";
// Capture the real browser's layout with all external media requests blocked.
// Baseline is the stable pre-CTA revision; captures deliberately test the fallback UI.
const http=require("node:http"),fs=require("node:fs"),path=require("node:path"),{chromium}=require("playwright");
const after=path.resolve(__dirname,".."),before=process.env.EARTH_CTA_BASELINE,output=path.join(after,"qa-artifacts","cta-review");
if(!before||!fs.existsSync(path.join(before,"index.html")))throw Error("EARTH_CTA_BASELINE not available");
const types={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".ico":"image/x-icon",".svg":"image/svg+xml"};
function serve(dir){
 const root=path.resolve(dir);
 return new Promise(resolve=>{
  const s=http.createServer((req,res)=>{let p;try{p=path.resolve(root,decodeURIComponent(new URL(req.url,"http://localhost").pathname).replace(/^\/+/,"")||"index.html");}catch(e){res.writeHead(400);return res.end();}
    if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end();}
    res.setHeader("Content-Type",types[path.extname(p)]||"application/octet-stream");fs.createReadStream(p).pipe(res);});
  s.listen(0,"127.0.0.1",()=>resolve({s,origin:"http://127.0.0.1:"+s.address().port}));
 });
}
async function inspect(page,origin,name,width,height){
 await page.goto(origin);await page.locator("#ef-entrance-dialog[open]").waitFor({state:"visible",timeout:10000});
 await page.waitForFunction(()=>document.querySelector("[data-ee-ready]")?.textContent.includes("準備できませんでした"),null,{timeout:10000});
 await page.locator("#ef-entrance-dialog [data-ee=images]").click(); // same static, no-media settings on both versions
 const state=await page.locator("#ef-entrance-dialog").evaluate(d=>{
  const scroll=d.querySelector(".ee-scroll"),grid=d.querySelector("[data-ee-grid]"),cards=[...grid.querySelectorAll("button[data-ee=launch]")],first=cards[0].getBoundingClientRect(),view=scroll.getBoundingClientRect();
  const targets=[...d.querySelectorAll("button")].filter(b=>b.getClientRects().length).map(b=>({key:b.dataset.key||b.dataset.ee,w:Math.round(b.getBoundingClientRect().width),h:Math.round(b.getBoundingClientRect().height),disabled:b.disabled}));
  return {primaryCards:cards.length,firstCardTop:Math.round(first.top),firstCardBottom:Math.round(first.bottom),visiblePart:Math.max(0,Math.round(Math.min(first.bottom,view.bottom)-Math.max(first.top,view.top))),viewportBottom:Math.round(view.bottom),overflow:scroll.scrollWidth-scroll.clientWidth,targets};
 });
 await page.screenshot({path:path.join(output,name+"-"+width+"x"+height+".png"),animations:"disabled"});
 // Also capture the full mode list, including below the initial fold.
 if(width===390||width===1440){
  await page.locator(".ee-scroll").evaluate(el=>{el.scrollTop=el.querySelector(".ee-attractions").offsetTop;});
  await page.screenshot({path:path.join(output,name+"-"+width+"x"+height+"-cards.png"),animations:"disabled"});
 }
 return state;
}
(async()=>{fs.mkdirSync(output,{recursive:true});const servers=await Promise.all([serve(before),serve(after)]);let browser;
 try{browser=await chromium.launch({headless:true,args:["--no-sandbox"]});const report=[];
  for(const [width,height] of [[320,568],[375,667],[390,844],[768,1024],[1024,768],[1440,900],[844,390]]){
   const item={width,height};
   for(let i=0;i<2;i++){const context=await browser.newContext({viewport:{width,height},reducedMotion:"reduce"});const page=await context.newPage(),origin=servers[i].origin;
    try{await page.route("**/*",r=>r.request().url().startsWith(origin+"/")?r.continue():r.abort());item[i===0?"before":"after"]=await inspect(page,origin,i===0?"before":"after",width,height);}finally{await context.close();}
   }
   report.push(item);console.log("CTA layout "+width+"x"+height+": first card top "+item.before.firstCardTop+" -> "+item.after.firstCardTop+"; visible px "+item.before.visiblePart+" -> "+item.after.visiblePart+"; overflow "+item.after.overflow);
  }
  fs.writeFileSync(path.join(output,"layout-measurements.json"),JSON.stringify({mode:"external network blocked, images off",report},null,2));
 }finally{if(browser)await browser.close();await Promise.all(servers.map(x=>new Promise(r=>x.s.close(r))));}
})().catch(e=>{console.error(e);process.exitCode=1;});
