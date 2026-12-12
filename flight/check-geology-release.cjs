"use strict";
// Draft-only release candidate gate. This is not approval to deploy or distribute.
const path=require("node:path"),{execFileSync}=require("node:child_process"),m=require("./museum.js");
const ROOT=path.resolve(__dirname,"..");
const {PARK_ART_SLOTS,PARK_COMPACT_SLOTS}=require("./entrance.js");
const musePrefixes=require("./muse-review.js").SLOTS.map(s=>s.id.toLowerCase()+"-");
function auditCandidate(tracked,formation=m.GEOLOGY_DRAFTS,concepts=m.GEOLOGY_CONCEPT_DRAFTS,official=m.GEOLOGY_ART){
 const errors=[];
 if(!Array.isArray(tracked)||tracked.some(p=>typeof p!=="string"))throw new TypeError("Expected tracked path array");
 const draftList=Array.isArray(formation)?formation:[];
 const conceptList=Object.values(concepts||{});
 if(draftList.length!==12||new Set(draftList.map(d=>d.site+":"+d.stage)).size!==12||draftList.some(d=>d.status!=="draft"))errors.push("Expected 12 distinct unapproved formation slots");
 if(conceptList.length!==4||new Set(conceptList.map(d=>d.src)).size!==4||conceptList.some(d=>d.status!=="draft"))errors.push("Expected 4 distinct unapproved concept slots");
 if(!Array.isArray(official)||official.length!==0)errors.push("This draft-only gate must be revised explicitly before registering approved formation images");
 const blocked=new Set();
 const parkFull=Object.values(PARK_ART_SLOTS),parkCompact=Object.values(PARK_COMPACT_SLOTS);
 if(parkFull.length!==5||parkCompact.length!==5||new Set(parkFull.map(d=>d.name)).size!==5||parkFull.some(d=>d.status!=="draft")||parkCompact.some(d=>d.status!=="draft-candidate")||parkCompact.some(d=>!parkFull.some(f=>f.name===d.name)))errors.push("Expected five unapproved park artwork pairs; review required before changing this gate");
 for(const d of [...draftList,...conceptList]){
   const name=path.posix.basename(d.src),stem=name.replace(/\.webp$/i,"");
   blocked.add(name.toLowerCase());blocked.add((stem+".png").toLowerCase());blocked.add((stem+"-original.png").toLowerCase());blocked.add((stem+".jpg").toLowerCase());blocked.add((stem+".jpeg").toLowerCase());
 }
 // The park review variants share names but have distinct dimensions and hashes.
 // Reject registered draft names even when copied outside the ignored preview folders.
 for(const d of [...parkFull,...parkCompact]){
   const stem=path.posix.basename(d.name).replace(/\.webp$/i,"").toLowerCase();
   for(const suffix of ["","-original","-full","-compact","-768","-1536"]){
     for(const ext of ["webp","png","jpg","jpeg","avif"])blocked.add(stem+suffix+"."+ext);
   }
 }
 for(const raw of tracked){
   const name=raw.replaceAll("\\","/").replace(/^\.\//,""),parts=name.split("/");
   const local=parts.some(p=>/^\.(?:geology(?:-concept)?|park-art(?:-compact)?)-preview(?:$|-install-)/.test(p));
   const candidateAsset=/^flight\/assets\/geology\/.*\.(?:webp|png|jpe?g|avif)$/i.test(name);
   const filename=parts.at(-1).toLowerCase();
   const museLocal=parts.some(p=>/^\.muse-(?:preview|intake)(?:$|-)/i.test(p));
   const museDraft=/^flight\/assets\/muse(?:\/|$)/i.test(name)||musePrefixes.some(prefix=>filename.startsWith(prefix))||["sekaiisan-muse-review.json","sekaiisan-muse-technical.json"].includes(filename);
   if(local||candidateAsset||museLocal||museDraft||blocked.has(filename))errors.push("Unapproved or local-only asset is tracked: "+raw);
 }
 return {ok:errors.length===0,errors,formationDrafts:draftList.length,conceptDrafts:conceptList.length,officialCount:Array.isArray(official)?official.length:null,trackedCount:tracked.length};
}
function auditTracked(root=ROOT){const tracked=execFileSync("git",["ls-files","-z"],{cwd:root,encoding:"utf8",maxBuffer:16*1024*1024}).split("\0").filter(Boolean);return auditCandidate(tracked);}
if(require.main===module){try{const result=auditTracked();console.log(JSON.stringify(result,null,2));if(!result.ok)process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={auditCandidate,auditTracked};
