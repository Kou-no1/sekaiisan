"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),m=require("./museum.js"),{auditCandidate}=require("./check-geology-release.cjs");
test("draft-only geology gate allows ordinary assets and rejects tracked local folders and unapproved art",()=>{
 const ok=auditCandidate(["index.html","apple-touch-icon.png","flight/museum.js","flight/geology-art-brief.md",".gitignore"]);
 assert.equal(ok.ok,true);assert.equal(ok.formationDrafts,12);assert.equal(ok.conceptDrafts,4);assert.equal(ok.officialCount,0);
 for(const name of [".geology-preview/fuji-1.webp",".geology-concept-preview-install-abc/other.webp",".park-art-preview/park-panorama-draft.webp",".park-art-compact-preview/x.webp","flight/assets/geology/new.avif","elsewhere/fuji-2-original.png","images/geology-lab-draft.webp","elsewhere/GEOLOGY-CROSS-DRAFT.PNG"]){const r=auditCandidate([name]);assert.equal(r.ok,false,name);assert(r.errors.some(e=>e.includes(name)),name);}
 assert.equal(auditCandidate([],m.GEOLOGY_DRAFTS.slice(1)).ok,false);assert.equal(auditCandidate([],m.GEOLOGY_DRAFTS,m.GEOLOGY_CONCEPT_DRAFTS,[{}]).ok,false);
});
