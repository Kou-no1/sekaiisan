"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),crypto=require("node:crypto");
const {CANDIDATE,RELEASE_SCOPE,LOCAL_ONLY,PUBLIC_FILES,localTarget,auditPublic,build,verifyCandidate}=require("./package-public-candidate.cjs"),{FILES}=require("./package-release-preview.cjs");
const root=path.resolve(__dirname,"..");
test("public candidate separates all local-only review tools and retains all learning and print pages",()=>{
 assert.equal(LOCAL_ONLY.length,5);assert.equal(PUBLIC_FILES.length,FILES.length-5);assert.equal(new Set(PUBLIC_FILES).size,PUBLIC_FILES.length);
 for(const n of LOCAL_ONLY){assert(FILES.includes(n));assert(!PUBLIC_FILES.includes(n));}
 for(const n of ["index.html","flight/guide.html","flight/civilization.html","flight/architecture.html","flight/culture.html","flight/conservation.html","flight/learning-ui.js","flight/pack/preview.html","flight/pack/worksheet-catalog.json"])assert(PUBLIC_FILES.includes(n));
 assert.deepEqual(localTarget("flight/pack/preview.html","../../"),{name:"index.html",revision:null});
 assert.deepEqual(localTarget("flight/architecture.html","discovery.js?v=1&amp;rev=abc"),{name:"flight/discovery.js",revision:"abc"});
 assert.throws(()=>localTarget("flight/guide.html","../../escape.html"),/outside site/);
 assert.throws(()=>localTarget("index.html","javascript:alert(1)"),/Unsupported/);
 assert.equal(localTarget("index.html","https://example.com/x").external,true);
});
test("audit covers all static HTML runtime references, blocks missing dependencies, stale revisions and local-only leaks",()=>{
 const bytes=new Map(PUBLIC_FILES.map(n=>[n,fs.readFileSync(path.join(root,n))]));
 const result=auditPublic(bytes);assert(result.ok,result.errors.join("\n"));assert(result.htmlPages>=12);assert(result.localReferences>=40);
 const inline=new Map(bytes);inline.set("flight/guide.html",Buffer.concat([bytes.get("flight/guide.html"),Buffer.from('<script>const example=\'<a href="dynamic-only.html">\';</script><!-- <a href="comment-only.html"> -->')]));assert(auditPublic(inline).ok);
 const missing=new Map(bytes);missing.delete("flight/learning-ui.js");assert(!auditPublic(missing).ok);
 const stale=new Map(bytes);stale.set("flight/learning-ui.css",Buffer.from("changed"));assert(auditPublic(stale).errors.some(s=>s.includes("stale or absent asset revision")));
 const leaked=new Map(bytes);leaked.set("flight/muse-review.html",Buffer.from("local"));assert(!auditPublic(leaked).ok);
 const bad=new Map(bytes);bad.set("flight/guide.html",Buffer.concat([bytes.get("flight/guide.html"),Buffer.from('<a href="missing.html">broken</a>')]));assert(auditPublic(bad).errors.some(s=>s.includes("missing local reference")));
});
test("public runtime candidate has exact hashes, no local tools, no overwrite and no deployment",()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"heritage-public-candidate-"));
 try{
  const out=path.join(tmp,"candidate"),result=build(out,root);assert(result.ok);assert.equal(result.publicationReady,false);
  const manifest=JSON.parse(fs.readFileSync(path.join(out,"candidate-manifest.json"),"utf8"));assert.equal(manifest.publicationReady,false);assert.equal(manifest.status,"unpublished-public-runtime-candidate");assert.equal(manifest.candidate,CANDIDATE);assert.deepEqual(manifest.releaseScope,RELEASE_SCOPE);
  assert.deepEqual(manifest.files.map(r=>r.path).sort(),[...PUBLIC_FILES].sort());
  for(const item of manifest.files){const b=fs.readFileSync(path.join(out,"site",item.path));assert.equal(b.length,item.bytes);assert.equal(crypto.createHash("sha256").update(b).digest("hex"),item.sha256);}
  for(const n of LOCAL_ONLY)assert(!fs.existsSync(path.join(out,"site",n)));
  assert.throws(()=>build(out,root),/already exists/);
  assert.throws(()=>build(path.join(root,"never-write-public-candidate"),root),/outside the repository/);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});

test("extracted public candidate rejects missing, extra, symlink and forged content even with matching manifest",()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"heritage-verify-candidate-"));
 try{
  const out=path.join(tmp,"candidate"),result=build(out,root),commit=result.commit;
  const mp=path.join(out,"candidate-manifest.json"),manifestBytes=fs.readFileSync(mp),file=path.join(out,"site","index.html"),original=fs.readFileSync(file);
  assert.equal(verifyCandidate(out,commit,root).files,PUBLIC_FILES.length);
  assert.throws(()=>verifyCandidate(out,"HEAD",root),/explicit full Git commit SHA/);
  const extra=path.join(out,"site","unapproved-video.mp4");fs.writeFileSync(extra,"fake");assert.throws(()=>verifyCandidate(out,commit,root),/Unexpected runtime file/);fs.unlinkSync(extra);
  const empty=path.join(out,"site","unexpected");fs.mkdirSync(empty);assert.throws(()=>verifyCandidate(out,commit,root),/Unexpected runtime directory/);fs.rmdirSync(empty);
  fs.unlinkSync(file);assert.throws(()=>verifyCandidate(out,commit,root),/Missing runtime files/);
  fs.symlinkSync(mp,file);assert.throws(()=>verifyCandidate(out,commit,root),/Symlink not allowed/);fs.unlinkSync(file);
  const changed=Buffer.from(original);changed[0]^=1;fs.writeFileSync(file,changed);
  assert.throws(()=>verifyCandidate(out,commit,root),/Manifest hash mismatch/);
  const m=JSON.parse(manifestBytes),entry=m.files.find(e=>e.path==="index.html");entry.sha256=crypto.createHash("sha256").update(changed).digest("hex");
  fs.writeFileSync(mp,JSON.stringify(m));assert.throws(()=>verifyCandidate(out,commit,root),/Committed bytes mismatch/);
  fs.writeFileSync(file,original);fs.writeFileSync(mp,manifestBytes);
  const wrong=JSON.parse(manifestBytes);wrong.publicationReady=true;fs.writeFileSync(mp,JSON.stringify(wrong));assert.throws(()=>verifyCandidate(out,commit,root),/publication status mismatch/);
  const wrongScope=JSON.parse(manifestBytes);wrongScope.releaseScope.museIncluded=36;fs.writeFileSync(mp,JSON.stringify(wrongScope));assert.throws(()=>verifyCandidate(out,commit,root),/release scope mismatch/);
  fs.writeFileSync(mp,manifestBytes);assert(verifyCandidate(out,commit,root).ok);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});

test("final candidate records the split between existing external films and unreceived generated material",()=>{
 const cinema=require("./cinema.js"),muse=require("./muse-review.js");
 assert.equal(CANDIDATE,"1.40-rc.6");
 assert.equal(RELEASE_SCOPE.documentaryCatalogEntries,cinema.KEYS.length);
 assert.equal(RELEASE_SCOPE.musePlanned,muse.SLOTS.length);
 assert.equal(RELEASE_SCOPE.museIncluded,0);assert.equal(RELEASE_SCOPE.unapprovedArtIncluded,false);assert.equal(RELEASE_SCOPE.manualAcceptance,"pending");
 assert.equal(PUBLIC_FILES.length,39);
 assert(PUBLIC_FILES.every(p=>!p.startsWith("flight/assets/muse/")&&!LOCAL_ONLY.includes(p)));
});
