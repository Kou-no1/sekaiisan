"use strict";
// Local technical inspection only. No upload, deployment, approval, source-file mutation or learner storage.
const fs=require("node:fs"),fsp=require("node:fs/promises"),path=require("node:path"),crypto=require("node:crypto"),{spawnSync}=require("node:child_process");
const {SLOTS,ROLES,classify,planFiles,checkMetadata}=require("./muse-review.js");
const REPORT_NAME="sekaiisan-muse-technical.json",STATUS="local-technical-review-only",VERSION=1;
const VIDEO_ROLES=new Set(["master","1080p","720p","silent"]);
const MEDIA_ROLES=new Set([...VIDEO_ROLES,"poster"]);
const slotOrder=new Map(SLOTS.map((s,i)=>[s.id,i])),roleOrder=new Map(ROLES.map((r,i)=>[r.id,i]));
const fileKey=x=>x.id+":"+x.role;
const boundedString=s=>typeof s==="string"&&/^[a-zA-Z0-9_,.\/+-]{1,100}$/.test(s)?s:null;
const number=v=>v===null||v===undefined||v===""||!Number.isFinite(Number(v))?null:Number(v);
function fps(value){
 const m=typeof value==="string"&&value.match(/^(\d{1,9})\/(\d{1,9})$/);
 if(!m||+m[2]===0)return null;const n=+m[1]/+m[2];return n>0&&n<=1000?Math.round(n*1000)/1000:null;
}
function summarizeProbe(role,raw){
 if(!MEDIA_ROLES.has(role)||!raw||!Array.isArray(raw.streams)||raw.streams.length>64)return {ok:false,reason:"metadata-unavailable",flags:["metadata-unavailable"],metadata:null};
 const videos=raw.streams.filter(s=>s?.codec_type==="video"&&s.disposition?.attached_pic!==1),audio=raw.streams.filter(s=>s?.codec_type==="audio");
 const v=videos[0]||{},duration=number(v.duration)??number(raw.format?.duration);
 const meta={format:boundedString(raw.format?.format_name),codec:boundedString(v.codec_name),width:number(v.width),height:number(v.height),duration,fps:role==="poster"?null:fps(v.avg_frame_rate)||fps(v.r_frame_rate),videoTracks:videos.length,audioTracks:audio.length,audioCodecs:audio.map(s=>boundedString(s.codec_name))};
 const flags=[];
 if(videos.length!==1)flags.push("video-track-count");
 if(role==="poster"){
  if(meta.codec!=="webp")flags.push("poster-codec");
  if(!checkMetadata(role,meta).ok)flags.push("poster-dimensions");
 }else{
  if(!meta.format?.split(",").some(x=>x==="mov"||x==="mp4"))flags.push("container-format");
  if(role!=="master"&&meta.codec!=="h264")flags.push("web-codec-not-h264");
  if(role==="master"){
   if(meta.width!==3840||meta.height!==2160)flags.push("master-target-dimensions");
   if(duration===null||duration<23.5||duration>24.5)flags.push("duration");
  }else{
   const r=checkMetadata(role,meta);if(!r.ok)flags.push(r.reason);
  }
  if(meta.fps===null)flags.push("fps-unavailable");
  if(role==="silent"&&audio.length!==0)flags.push("silent-audio-track-present");
 }
 return {ok:flags.length===0,reason:flags[0]||null,flags,metadata:meta};
}
function probeMedia(filename,role,runner=spawnSync){
 const r=runner("ffprobe",["-v","error","-protocol_whitelist","file,pipe","-show_entries","stream=codec_type,codec_name,width,height,duration,avg_frame_rate,r_frame_rate,channels:stream_disposition=attached_pic:format=duration,format_name","-of","json","-i",filename],{encoding:"utf8",timeout:15000,maxBuffer:1024*1024,windowsHide:true});
 if(r.error?.code==="ENOENT")return {ok:false,reason:"ffprobe-unavailable",flags:["ffprobe-unavailable"],metadata:null};
 if(r.error||r.status!==0)return {ok:false,reason:"ffprobe-failed",flags:["ffprobe-failed"],metadata:null};
 try{return summarizeProbe(role,JSON.parse(r.stdout));}catch{return {ok:false,reason:"ffprobe-json",flags:["ffprobe-json"],metadata:null};}
}
const sameStat=(a,b)=>a.isFile()&&b.isFile()&&a.size===b.size&&a.mtimeMs===b.mtimeMs&&a.ctimeMs===b.ctimeMs&&a.ino===b.ino&&a.dev===b.dev;
async function hashFile(filename){
 const before=await fsp.lstat(filename);
 if(!before.isFile()||before.isSymbolicLink())throw Error("Not a regular file");
 const hash=crypto.createHash("sha256");let bytes=0;
 for await(const chunk of fs.createReadStream(filename)){hash.update(chunk);bytes+=chunk.length;}
 const after=await fsp.lstat(filename);
 if(!sameStat(before,after)||bytes!==before.size)throw Error("File changed during hashing");
 return {sha256:hash.digest("hex"),bytes,stat:after};
}
function summarizeSlots(rows){
 return SLOTS.map(s=>{
  const found=rows.filter(x=>x.id===s.id);
  const roles=Object.fromEntries(ROLES.map(r=>{const row=found.find(x=>x.role===r.id);return [r.id,!row?"missing":!row.sha256?"unverified":row.technical===null?"received-uninspected":row.technical.ok?"basic-match":"needs-review"];}));
  const webReady=["1080p","720p","poster","silent"].every(r=>roles[r]==="basic-match");
  return {id:s.id,received:found.length,roles,webBasicMatch:webReady,allSevenReceived:found.length===ROLES.length};
 });
}
function validatePrevious(data){
 if(!data||data.version!==VERSION||data.status!==STATUS||data.publicationReady!==false||!Array.isArray(data.files)||data.files.length>500)throw Error("Invalid previous technical report");
 const map=new Map();
 for(const row of data.files){
  if(!row||typeof row.name!=="string"||!Number.isSafeInteger(row.bytes)||row.bytes<=0)throw Error("Invalid previous file record");
  const c=classify({name:row.name,size:row.bytes,type:""});
  if(!c.ok||c.id!==row.id||c.role!==row.role||!(row.sha256===null||typeof row.sha256==="string"&&/^[a-f0-9]{64}$/.test(row.sha256)))throw Error("Invalid previous file identity");
  const k=fileKey(row);if(map.has(k))throw Error("Duplicate previous file identity");map.set(k,row);
 }
 return map;
}
function comparePrevious(previous,rows){
 const old=validatePrevious(previous),now=new Map(rows.map(r=>[fileKey(r),r])),changes=[];
 for(const [key,row] of now){
  const before=old.get(key);
  const state=!row.sha256||before&&!before.sha256?"unverified":!before?"new":before.sha256===row.sha256&&before.bytes===row.bytes?"unchanged":"changed";
  changes.push({id:row.id,role:row.role,state});
 }
 for(const [key,row] of old)if(!now.has(key))changes.push({id:row.id,role:row.role,state:"missing"});
 return changes;
}
async function inspectDirectory(directory,{probe=probeMedia,previous=null}={}){
 const root=path.resolve(directory),d=await fsp.lstat(root);if(!d.isDirectory()||d.isSymbolicLink())throw Error("Choose a regular local input directory");
 const entries=await fsp.readdir(root,{withFileTypes:true});if(entries.length>500)throw Error("Choose a directory containing at most 500 entries");
 const rejected=[],files=[];
 for(const e of entries){
  if(!e.isFile()||e.isSymbolicLink()){rejected.push({name:e.name,reason:"not-regular-file"});continue;}
  const stat=await fsp.lstat(path.join(root,e.name));
  if(!stat.isFile()||stat.isSymbolicLink()){rejected.push({name:e.name,reason:"not-regular-file"});continue;}
  files.push({name:e.name,size:stat.size,type:""});
 }
 const plan=planFiles(files);if(!plan)throw Error("Too many files");rejected.push(...plan.rejected);
 const rows=[];
 for(const e of plan.accepted){
  const filename=path.join(root,e.file.name);const row={id:e.id,role:e.role,name:e.file.name,bytes:e.file.size,sha256:null,technical:null,issue:null};
  try{
   const h=await hashFile(filename);if(h.bytes!==row.bytes)throw Error("File size changed");
   let technical=null;
   if(MEDIA_ROLES.has(e.role))technical=probe(filename,e.role);
   const after=await fsp.lstat(filename);if(!sameStat(h.stat,after))throw Error("File changed during inspection");
   row.sha256=h.sha256;row.technical=technical;
  }catch{row.issue="read-or-file-changed";}
  rows.push(row);
 }
 rows.sort((a,b)=>slotOrder.get(a.id)-slotOrder.get(b.id)||roleOrder.get(a.role)-roleOrder.get(b.role));
 rejected.sort((a,b)=>a.name.localeCompare(b.name,"en"));
 const slots=summarizeSlots(rows);
 return {version:VERSION,status:STATUS,publicationReady:false,scope:"Exact file hashes and limited local metadata only; not decoded-content, silence, rights, safety, historical accuracy, fast-start or device certification.",files:rows,rejected,slots,summary:{slots:slots.length,files:rows.length,hashed:rows.filter(r=>r.sha256).length,webBasicMatch:slots.filter(s=>s.webBasicMatch).length,allSevenReceived:slots.filter(s=>s.allSevenReceived).length,missing:slots.reduce((n,s)=>n+Object.values(s.roles).filter(v=>v==="missing").length,0)},comparison:previous?comparePrevious(previous,rows):null};
}
async function run(argv){
 const [input,output,flag,previousPath,...rest]=argv;
 if(!input||!output||rest.length||flag!==undefined&&(flag!=="--compare"||!previousPath))throw Error("Usage: node flight/muse-technical.cjs <input-directory> <output-directory>/"+REPORT_NAME+" [--compare <previous-report>]");
 const destination=path.resolve(output),source=path.resolve(input);
 if(path.basename(destination)!==REPORT_NAME)throw Error("Output filename must be "+REPORT_NAME);
 const relative=path.relative(source,destination);if(!relative.startsWith(".."+path.sep)&&relative!==".."&&!path.isAbsolute(relative))throw Error("Choose an output outside the input folder");
 if(fs.existsSync(destination))throw Error("Report already exists; choose another output folder");
 let previous=null;
 if(previousPath){const stat=await fsp.lstat(previousPath);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>2*1024*1024)throw Error("Invalid previous report file");previous=JSON.parse(await fsp.readFile(previousPath,"utf8"));validatePrevious(previous);}
 const result=await inspectDirectory(source,{previous});
 await fsp.writeFile(destination,JSON.stringify(result,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({status:result.status,publicationReady:false,summary:result.summary,rejected:result.rejected.length},null,2));
 return result;
}
if(require.main===module)run(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={REPORT_NAME,STATUS,VERSION,fps,summarizeProbe,probeMedia,hashFile,summarizeSlots,validatePrevious,comparePrevious,inspectDirectory,run};
