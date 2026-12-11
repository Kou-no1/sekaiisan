"use strict";
// Draft-only release candidate gate. This is not approval to deploy or distribute.
const path=require("node:path"),{execFileSync}=require("node:child_process"),m=require("./museum.js");
const ROOT=path.resolve(__dirname,"..");
function auditCandidate(tracked,formation=m.GEOLOGY_DRAFTS,concepts=m.GEOLOGY_CONCEPT_DRAFTS,official=m.GEOLOGY_ART){
 const errors=[];
 if(!Array.isArray(tracked)||tracked.some(p=>typeof p!=="string"))throw new TypeError("Expected tracked path array");
 const draftList=Array.isArray(formation)?formation:[];
 const conceptList=Object.values(concepts||{});
 if(draftList.length!==12||new Set(draftList.map(d=>d.site+":"+d.stage)).size!==12||draftList.some(d=>d.status!=="draft"))errors.push("Expected 12 distinct unapproved formation slots");
 if(conceptList.length!==4||new Set(conceptList.map(d=>d.src)).size!==4||conceptList.some(d=>d.status!=="draft"))errors.push("Expected 4 distinct unapproved concept slots");
 if(!Array.isArray(official)||official.length!==0)errors.push("This draft-only gate must be revised explicitly before registering approved formation images");
 const blocked=new Set();
 for(const d of [...draftList,...conceptList]){
   const name=path.posix.basename(d.src),stem=name.replace(/\.webp$/i,"");
   blocked.add(name.toLowerCase());blocked.add((stem+".png").toLowerCase());blocked.add((stem+"-original.png").toLowerCase());blocked.add((stem+".jpg").toLowerCase());blocked.add((stem+".jpeg").toLowerCase());
 }
 for(const raw of tracked){
   const name=raw.replaceAll("\\","/").replace(/^\.\//,""),parts=name.split("/");
   const local=parts.some(p=>/^\.(?:geology(?:-concept)?|park-art(?:-compact)?)-preview(?:$|-install-)/.test(p));
   const candidateAsset=/^flight\/assets\/geology\/.*\.(?:webp|png|jpe?g|avif)$/i.test(name);
   if(local||candidateAsset||blocked.has(parts.at(-1).toLowerCase()))errors.push("Unapproved or local-only asset is tracked: "+raw);
 }
 return {ok:errors.length===0,errors,formationDrafts:draftList.length,conceptDrafts:conceptList.length,officialCount:Array.isArray(official)?official.length:null,trackedCount:tracked.length};
}
function auditTracked(root=ROOT){const tracked=execFileSync("git",["ls-files","-z"],{cwd:root,encoding:"utf8",maxBuffer:16*1024*1024}).split("\0").filter(Boolean);return auditCandidate(tracked);}
if(require.main===module){try{const result=auditTracked();console.log(JSON.stringify(result,null,2));if(!result.ok)process.exitCode=1;}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={auditCandidate,auditTracked};
