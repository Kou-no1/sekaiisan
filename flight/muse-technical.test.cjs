"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),fsp=require("node:fs/promises"),path=require("node:path"),os=require("node:os"),crypto=require("node:crypto");
const m=require("./muse-technical.cjs"),r=require("./muse-review.js"),c=require("./cinema.js");
const meta=(codec="h264",w=1920,h=1080,duration="24",audio=true)=>({format:{format_name:"mov,mp4,m4a,3gp,3g2,mj2",duration},streams:[{codec_type:"video",codec_name:codec,width:w,height:h,avg_frame_rate:"24/1"},...(audio?[{codec_type:"audio",codec_name:"aac"}]:[])]});
test("technical metadata identifies dimensions, duration, codec, fps and silent track presence without granting approval",()=>{
 assert(m.summarizeProbe("1080p",meta()).ok);assert(m.summarizeProbe("720p",meta("h264",1280,720)).ok);
 assert(m.summarizeProbe("1080p",meta("hevc")).flags.includes("web-codec-not-h264"));
 assert(m.summarizeProbe("1080p",meta("h264",1920,1080,"25")).flags.includes("duration"));
 assert(m.summarizeProbe("1080p",meta("h264",1280,720)).flags.includes("video-dimensions"));
 assert(m.summarizeProbe("silent",meta()).flags.includes("silent-audio-track-present"));assert(m.summarizeProbe("silent",meta("h264",1920,1080,"24",false)).ok);
 assert(m.summarizeProbe("master",meta()).flags.includes("master-target-dimensions"));
 assert(m.summarizeProbe("master",meta("hevc",3840,2160)).ok);
 assert(m.summarizeProbe("poster",{format:{format_name:"webp_pipe"},streams:[{codec_type:"video",codec_name:"webp",width:1280,height:720}]}).ok);
 assert.equal(m.fps("30000/1001"),29.97);assert.equal(m.fps("0/0"),null);assert.equal(m.fps("bad"),null);
});
test("ffprobe is bounded and network protocols are excluded, and failures remain unverified",()=>{
 const runner=(cmd,args,opts)=>{assert.equal(cmd,"ffprobe");assert(args.includes("file,pipe"));assert(args.includes("/tmp/input.mp4"));assert.equal(opts.timeout,15000);return {status:0,stdout:JSON.stringify(meta())};};
 assert(m.probeMedia("/tmp/input.mp4","1080p",runner).ok);
 assert.equal(m.probeMedia("x","1080p",()=>({error:{code:"ENOENT"}})).reason,"ffprobe-unavailable");
 assert.equal(m.probeMedia("x","1080p",()=>({status:1})).reason,"ffprobe-failed");
 assert.equal(m.probeMedia("x","1080p",()=>({status:0,stdout:"not JSON"})).reason,"ffprobe-json");
});
test("directory intake hashes exact files, rejects duplicates and directories, and never touches source files",async()=>{
 const dir=await fsp.mkdtemp(path.join(os.tmpdir(),"heritage-muse-"));
 try{
  const files={"SEK-FUJI-FLIGHT-1080p.mp4":"fixture-v1","SEK-FUJI-FLIGHT-720p.mp4":"720","SEK-FUJI-FLIGHT-poster.webp":"poster","SEK-FUJI-FLIGHT-silent.mp4":"silent","SEK-FUJI-FLIGHT-master.mp4":"master1","SEK-FUJI-FLIGHT-master.mov":"master2","SEK-FUJI-FLIGHT-notes.txt":"private text not in report","wrong.mp4":"wrong"};
  for(const [name,value] of Object.entries(files))await fsp.writeFile(path.join(dir,name),value);
  await fsp.mkdir(path.join(dir,"nested"));
  const fake=(name,role)=>({ok:true,reason:null,flags:[],metadata:{codec:role==="poster"?"webp":"h264"}});
  const report=await m.inspectDirectory(dir,{probe:fake});assert.equal(report.publicationReady,false);assert.equal(report.status,m.STATUS);assert.equal(report.slots.length,36);assert.equal(report.summary.files,5);assert.equal(report.summary.hashed,5);assert.equal(report.summary.webBasicMatch,1);
  const first=report.files.find(x=>x.role==="1080p");assert.equal(first.sha256,crypto.createHash("sha256").update("fixture-v1").digest("hex"));
  assert.equal(report.files.find(x=>x.role==="notes").technical,null);assert(!JSON.stringify(report).includes("private text not in report"));
  assert.equal(report.rejected.filter(r=>r.reason==="duplicate").length,2);assert(report.rejected.some(r=>r.reason==="not-regular-file"));assert(!JSON.stringify(report).includes(dir));
  for(const [name,value] of Object.entries(files))assert.equal(await fsp.readFile(path.join(dir,name),"utf8"),value);
  await fsp.writeFile(path.join(dir,"SEK-FUJI-FLIGHT-1080p.mp4"),"fixture-v2");await fsp.unlink(path.join(dir,"SEK-FUJI-FLIGHT-720p.mp4"));await fsp.writeFile(path.join(dir,"SEK-FUJI-FLIGHT-captions.srt"),"new");
  const next=await m.inspectDirectory(dir,{probe:fake,previous:report});const states=Object.fromEntries(next.comparison.map(x=>[x.role,x.state]));
  assert.equal(states["1080p"],"changed");assert.equal(states["720p"],"missing");assert.equal(states.poster,"unchanged");assert.equal(states.captions,"new");
  assert.throws(()=>m.validatePrevious({...report,publicationReady:true}),/Invalid/);
  assert.throws(()=>m.validatePrevious({...report,files:[first,first]}),/Duplicate/);
  assert.throws(()=>m.validatePrevious({...report,files:[{...first,sha256:"not-a-hash"}]}),/Invalid/);
 }finally{await fsp.rm(dir,{recursive:true,force:true});}
});
test("output is exclusive and cannot be written into the input directory",async()=>{
 const dir=await fsp.mkdtemp(path.join(os.tmpdir(),"heritage-muse-output-"));
 try{
  const input=path.join(dir,"input");await fsp.mkdir(input);
  const out=path.join(dir,m.REPORT_NAME);
  await assert.rejects(m.run([input,path.join(input,m.REPORT_NAME)]),/outside/);
  await m.run([input,out]);const old=await fsp.readFile(out,"utf8");assert.equal(JSON.parse(old).publicationReady,false);
  await assert.rejects(m.run([input,out]),/already exists/);assert.equal(await fsp.readFile(out,"utf8"),old);
 }finally{await fsp.rm(dir,{recursive:true,force:true});}
});
test("technical script is in local package, reports are release-blocked, and actual film catalog remains four documentary videos",()=>{
 const {FILES}=require("./package-release-preview.cjs"),{auditCandidate}=require("./check-geology-release.cjs");
 assert(FILES.includes("flight/muse-technical.cjs"));
 assert(!auditCandidate(["output/"+m.REPORT_NAME]).ok);assert(auditCandidate(["flight/muse-technical.cjs"]).ok);
 assert.equal(r.SLOTS.length,36);assert.equal(c.KEYS.length,4);assert(c.KEYS.every(k=>c.FILMS[k].kind.startsWith("実写")));
});
