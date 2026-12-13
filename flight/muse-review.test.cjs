"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const m=require("./muse-review.js"),f=require("./flight.js"),c=require("./cinema.js");
const file=(name,type="video/mp4",size=1024)=>({name,type,size});
test("Muse registry maps exactly 36 independent prompt tabs onto 12 existing attractions",()=>{
 assert.equal(m.SLOTS.length,36);assert.equal(new Set(m.SLOTS.map(s=>s.id)).size,36);assert.equal(new Set(m.SLOTS.map(s=>s.tabId)).size,36);assert.deepEqual([...new Set(m.SLOTS.map(s=>s.key))].sort(),Object.keys(f.ATTRACTIONS).sort());
 for(const k of Object.keys(f.ATTRACTIONS))assert.deepEqual(m.SLOTS.filter(s=>s.key===k).map(s=>s.type),["FLIGHT","HISTORY","OBSERVE"]);
 assert.equal(m.SLOTS.filter(s=>s.prior).length,3);assert.equal(c.KEYS.length,4);assert(c.KEYS.every(k=>c.FILMS[k].kind.startsWith("実写")));
});
test("Muse intake accepts only exact known suffixes, rejects invalid sizes and duplicate roles",()=>{
 const good=file("SEK-FUJI-FLIGHT-1080p.mp4");assert.deepEqual(m.classify(good),{id:"SEK-FUJI-FLIGHT",role:"1080p",ok:true});
 for(const x of [file("sek-fuji-flight-1080p.mp4"),file("../SEK-FUJI-FLIGHT-1080p.mp4"),file("SEK-UNKNOWN-FLIGHT-1080p.mp4"),file(good.name,"image/png"),file(good.name,"video/mp4",0),file(good.name,"video/mp4",81*1024*1024)])assert.equal(m.classify(x).ok,false);
 const plan=m.planFiles([good,good,file("SEK-FUJI-FLIGHT-master.mp4"),file("SEK-FUJI-FLIGHT-master.mov","video/quicktime"),file("SEK-W-75-FLIGHT-720p.mp4")]);assert.equal(plan.accepted.length,1);assert.equal(plan.rejected.length,4);assert(plan.rejected.every(x=>x.reason==="duplicate"));assert.equal(m.planFiles(Array(501).fill(good)),null);
 assert(m.classify(file("SEK-FUJI-FLIGHT-poster.webp","image/webp")).ok);
});
test("Muse metadata checks are bounded and never imply a final approval",()=>{
 assert(m.checkMetadata("1080p",{width:1920,height:1080,duration:24}).ok);assert(m.checkMetadata("720p",{width:1280,height:720,duration:23.5}).ok);assert(m.checkMetadata("poster",{width:1280,height:720}).ok);
 for(const meta of [{width:1920,height:1080,duration:25},{width:1280,height:720,duration:24},{width:1920,height:1080,duration:Infinity},{width:0,height:1080,duration:24}])assert.equal(m.checkMetadata("1080p",meta).ok,false);
 assert.equal(m.checkMetadata("master",{width:3840,height:2160,duration:24}).ok,false);
 const good=file("SEK-FUJI-FLIGHT-1080p.mp4");const report=m.makeReport(m.planFiles([good]),new Map(),new Map([["SEK-FUJI-FLIGHT",new Set(m.CHECKS.map(c=>c[0]))]]));assert.equal(report.publicationReady,false);assert.equal(report.received.length,1);assert.equal(report.review[0].checked.length,5);assert(!JSON.stringify(report).includes("video/mp4"));
});
test("Muse review is loopback-only and not loaded by the public application",()=>{
 for(const hostname of ["127.0.0.1","localhost","[::1]"])assert(m.localAllowed({protocol:"http:",hostname}));
 for(const hostname of ["manabitane.jp","localhost.example.com","192.168.1.1"])assert(!m.localAllowed({protocol:"https:",hostname}));assert(!m.localAllowed({protocol:"file:",hostname:""}));
 const html=fs.readFileSync(path.join(__dirname,"muse-review.html"),"utf8"),index=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
 assert(html.includes("connect-src 'none'"));assert(html.includes("id=\"review-app\" hidden"));assert(!index.includes("muse-review"));
});

test("browser imports only bounded technical identities and compares exact name, length and SHA-256",()=>{
 const row={id:"SEK-FUJI-FLIGHT",role:"1080p",name:"SEK-FUJI-FLIGHT-1080p.mp4",bytes:1024,sha256:"a".repeat(64)};
 const report={version:1,status:"local-technical-review-only",publicationReady:false,files:[row]},index=m.readTechnicalReport(JSON.stringify(report));
 const entry={id:row.id,role:row.role,file:file(row.name,"video/mp4",row.bytes)},expected=index.get(row.id+":"+row.role);
 assert.deepEqual(expected,row);assert.equal(m.compareIdentity(entry,expected,null),"unverified");assert.equal(m.compareIdentity(entry,expected,"a".repeat(64)),"match");assert.equal(m.compareIdentity(entry,expected,"b".repeat(64)),"hash-mismatch");assert.equal(m.compareIdentity(entry,{...expected,bytes:1023},"a".repeat(64)),"name-or-size-mismatch");
 assert.equal(m.compareIdentity(entry,{...expected,sha256:null},null),"no-hash");assert.equal(m.compareIdentity(entry,null,null),"not-in-report");
 const master={...row,role:"master",name:"SEK-FUJI-FLIGHT-master.mp4"};assert.equal(m.compareIdentity({role:"master",file:file(master.name,"video/mp4",master.bytes)},master,null),"cli-only");
 for(const bad of [{...report,publicationReady:true},{...report,files:[row,row]},{...report,files:[{...row,sha256:"bad"}]},{...report,files:[{...row,name:"bad.mp4"}]}])assert.equal(m.readTechnicalReport(JSON.stringify(bad)),null);
 const exported=m.makeReport(m.planFiles([entry.file]),new Map(),new Map(),new Map([[row.id+":"+row.role,"match"]]));assert.equal(exported.publicationReady,false);assert.deepEqual(exported.technicalIdentity,[{id:row.id,role:row.role,state:"match"}]);
});

test("rehearsal maps all 12 attractions into three exact slots and never substitutes another site or a duplicate",()=>{
 for(const key of Object.keys(f.ATTRACTIONS)){
  const rows=m.chapterPlan(key,{accepted:[]});assert.equal(rows.length,3);
  assert.deepEqual(rows.map(r=>r.slot.type),["FLIGHT","HISTORY","OBSERVE"]);assert(rows.every(r=>r.medium==="missing"&&r.entry===null&&r.slot.key===key));
 }
 const plan=m.planFiles([file("SEK-FUJI-FLIGHT-720p.mp4"),file("SEK-FUJI-FLIGHT-1080p.mp4"),file("SEK-FUJI-HISTORY-poster.webp","image/webp"),file("SEK-FUJI-OBSERVE-silent.mp4"),file("SEK-W-75-OBSERVE-720p.mp4")]);
 const roles=mode=>m.chapterPlan("fuji",plan,mode).map(r=>r.role);
 assert.deepEqual(roles("standard"),["720p","poster",null]);assert.deepEqual(roles("high"),["1080p","poster",null]);assert.deepEqual(roles("silent"),[null,"poster","silent"]);
 assert.deepEqual(m.chapterPlan("unknown",plan),[]);assert.deepEqual(m.chapterPlan("fuji",plan,"unknown"),[]);
 const dup=m.planFiles([file("SEK-FUJI-FLIGHT-720p.mp4"),file("SEK-FUJI-FLIGHT-720p.mp4")]);assert.equal(m.chapterPlan("fuji",dup)[0].medium,"missing");
 const onlyHigh=m.planFiles([file("SEK-FUJI-FLIGHT-1080p.mp4")]);assert.equal(m.chapterPlan("fuji",onlyHigh)[0].role,"1080p");
 const onlyLow=m.planFiles([file("SEK-FUJI-FLIGHT-720p.mp4")]);assert.equal(m.chapterPlan("fuji",onlyLow,"high")[0].role,"720p");
});
test("rehearsal remains in the local-only package and is never linked from the public site",()=>{
 const {PUBLIC_FILES}=require("./package-public-candidate.cjs");
 const html=fs.readFileSync(path.join(__dirname,"muse-review.html"),"utf8");
 assert(html.includes("review-chapters")&&html.includes("AI生成候補・未承認")&&html.includes("connect-src 'none'"));
 assert(!PUBLIC_FILES.includes("flight/muse-review.js"));assert(!PUBLIC_FILES.includes("flight/muse-review.html"));
});
