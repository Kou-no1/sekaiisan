"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {auditCandidate}=require("./check-geology-release.cjs"),{PARK_ART_SLOTS,PARK_COMPACT_SLOTS}=require("./entrance.js");
test("release gate rejects registered park draft artwork names outside ignored preview directories",()=>{
 const blocked=[];
 for(const m of Object.values(PARK_ART_SLOTS)){
   const stem=m.name.replace(/\.webp$/,"");
   blocked.push("flight/assets/park/"+m.name,"art-review/"+stem+"-original.png","compact/"+stem+"-768.webp","full/"+stem+"-1536.webp","export/"+stem.toUpperCase()+"-COMPACT.WEBP");
 }
 for(const m of Object.values(PARK_COMPACT_SLOTS))blocked.push("another-folder/"+m.name);
 const result=auditCandidate(blocked);
 assert.equal(result.ok,false);
 for(const path of blocked)assert(result.errors.some(e=>e.endsWith(": "+path)),path);
});
test("release gate allows code and documentation while rejecting local preview directories",()=>{
 const safe=["flight/entrance.js","flight/guide.html","flight/guide-video.srt","README.md","flight/assets/other/approved-icon.png"];
 assert.equal(auditCandidate(safe).ok,true);
 const paths=[".park-art-preview/example.webp",".park-art-preview-install-123/example.txt",".park-art-compact-preview/example.webp",".park-art-compact-preview-install-123/example.txt"];
 const result=auditCandidate(paths);assert.equal(result.ok,false);assert.equal(result.errors.length,4);
});
