"use strict";
// Exact committed public-runtime candidate, never a deployment. Local review files stay separate.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{execFileSync}=require("node:child_process");
const {FILES}=require("./package-release-preview.cjs"),{revision,stamp}=require("./stamp-release-assets.cjs"),{auditTracked}=require("./check-geology-release.cjs");
const ROOT=path.resolve(__dirname,".."),CANDIDATE="1.40-rc.6";
const RELEASE_SCOPE=Object.freeze({stage:"final-technical-candidate",documentaryCatalogEntries:4,documentaryMedia:"external",musePlanned:36,museIncluded:0,unapprovedArtIncluded:false,manualAcceptance:"pending"});
const LOCAL_ONLY=Object.freeze(["flight/local-preview.md","flight/muse-review.html","flight/muse-review.js","flight/muse-review.md","flight/muse-technical.cjs"]);
const PUBLIC_FILES=Object.freeze(FILES.filter(p=>!LOCAL_ONLY.includes(p)));
const BASE="https://candidate.invalid/sekaiisan/";
const git=(root,args,encoding)=>execFileSync("git",args,{cwd:root,encoding,maxBuffer:16*1024*1024});
function localTarget(page,value){
 if(typeof value!=="string")throw Error("Expected URL");
 const raw=value.replace(/&amp;/g,"&").trim();
 if(!raw||raw.startsWith("#"))return null;
 if(/^https?:\/\/|^\/\//i.test(raw))return {external:true};
 if(/^data:/i.test(raw))return {embedded:true};
 if(/^[a-z][a-z0-9+.-]*:/i.test(raw)||raw.includes("\\")||raw.includes("${"))throw Error("Unsupported reference: "+raw);
 const u=new URL(raw,BASE+page);
 if(u.origin!==new URL(BASE).origin||!u.pathname.startsWith("/sekaiisan/"))throw Error("Reference outside site: "+raw);
 let name=decodeURIComponent(u.pathname.slice("/sekaiisan/".length));
 if(name.endsWith("/")||!name)name+="index.html";
 if(name.includes("\\")||name.split("/").some(p=>p===".."||p==="."))throw Error("Unsafe reference: "+raw);
 return {name,revision:u.searchParams.get("rev")};
}
function auditPublic(data){
 const errors=[],references=[];
 if(!(data instanceof Map))throw Error("Expected committed file map");
 const known=new Set(PUBLIC_FILES);
 for(const name of PUBLIC_FILES)if(!Buffer.isBuffer(data.get(name)))errors.push("Missing public runtime: "+name);
 for(const name of data.keys())if(!known.has(name))errors.push("Unexpected public runtime: "+name);
 for(const page of PUBLIC_FILES.filter(p=>p.endsWith(".html"))){
  const bytes=data.get(page);if(!Buffer.isBuffer(bytes))continue;
  const html=bytes.toString("utf8").replace(/<!--[\s\S]*?-->/g,"").replace(/(<script\b[^>]*>)[\s\S]*?<\/script\s*>/gi,"$1</script>").replace(/(<style\b[^>]*>)[\s\S]*?<\/style\s*>/gi,"$1</style>");
  // Static quoted attributes only; dynamic runtime links and remote availability use separate tests.
  for(const tag of html.matchAll(/<(a|link|script|img|source|video|audio|iframe)\b[^>]*>/gi)){
   for(const attr of tag[0].matchAll(/(?:^|\s)(href|src)\s*=\s*(["'])(.*?)\2/gi)){
    let target;try{target=localTarget(page,attr[3]);}catch(e){errors.push(page+": "+e.message);continue;}
    if(!target)continue;
    if(target.external||target.embedded)continue;
    references.push({page,target:target.name});
    if(!known.has(target.name)||!Buffer.isBuffer(data.get(target.name))){errors.push(page+": missing local reference "+target.name);continue;}
    if(["script","link"].includes(tag[1].toLowerCase())&&/\.(js|css)$/.test(target.name)&&target.revision!==revision(data.get(target.name)))errors.push(page+": stale or absent asset revision "+target.name);
   }
  }
 }
 if(data.has("index.html"))try{if(stamp(data.get("index.html").toString("utf8"),name=>data.get(name)).changed)errors.push("Main page cache revision mismatch");}catch(e){errors.push(e.message);}
 return {ok:!errors.length,errors,htmlPages:PUBLIC_FILES.filter(p=>p.endsWith(".html")).length,localReferences:references.length,files:PUBLIC_FILES.length};
}
// Recheck an extracted candidate against a trusted, independently specified Git commit.
// This is a read-only integrity check, not a signature or publication approval.
function verifyCandidate(destination,expectedCommit,root=ROOT){
 root=path.resolve(root);destination=path.resolve(destination);
 if(typeof expectedCommit!=="string"||!/^[a-f0-9]{40}$/.test(expectedCommit))throw Error("Expected an explicit full Git commit SHA");
 if(git(root,["cat-file","-t",expectedCommit],"utf8").trim()!=="commit")throw Error("Expected a Git commit");
 const requireDir=p=>{const s=fs.lstatSync(p);if(!s.isDirectory()||s.isSymbolicLink())throw Error("Expected regular directory: "+p);};
 requireDir(destination);
 const top=fs.readdirSync(destination).sort();
 if(top.join("\n")!=="candidate-manifest.json\nsite")throw Error("Unexpected candidate root entries");
 const manifestPath=path.join(destination,"candidate-manifest.json"),ms=fs.lstatSync(manifestPath);
 if(!ms.isFile()||ms.isSymbolicLink()||ms.size>256*1024)throw Error("Invalid candidate manifest file");
 const m=JSON.parse(fs.readFileSync(manifestPath,"utf8"));
 if(!m||m.candidate!==CANDIDATE||m.status!=="unpublished-public-runtime-candidate"||m.publicationReady!==false||m.commit!==expectedCommit)throw Error("Candidate identity, commit or publication status mismatch");
 if(JSON.stringify(m.releaseScope)!==JSON.stringify(RELEASE_SCOPE))throw Error("Candidate release scope mismatch");
 if(JSON.stringify(m.excludedLocalOnly)!==JSON.stringify(LOCAL_ONLY))throw Error("Local-only exclusion list mismatch");
 if(!Array.isArray(m.files)||m.files.length!==PUBLIC_FILES.length)throw Error("Candidate file count mismatch");
 const expected=new Set(PUBLIC_FILES),manifestEntries=new Map();
 for(const entry of m.files){
  if(!entry||typeof entry.path!=="string"||!expected.has(entry.path)||manifestEntries.has(entry.path)||!Number.isSafeInteger(entry.bytes)||entry.bytes<0||typeof entry.sha256!=="string"||!/^[a-f0-9]{64}$/.test(entry.sha256))throw Error("Invalid or duplicate candidate file entry");
  manifestEntries.set(entry.path,entry);
 }
 const site=path.join(destination,"site");requireDir(site);
 const expectedDirs=new Set();
 for(const name of expected){let dir=path.posix.dirname(name);while(dir!=="."){expectedDirs.add(dir);dir=path.posix.dirname(dir);}}
 const data=new Map(),digest=b=>crypto.createHash("sha256").update(b).digest("hex");
 function walk(directory,prefix=""){
  for(const name of fs.readdirSync(directory)){
   const rel=prefix+name,p=path.join(directory,name),s=fs.lstatSync(p);
   if(s.isSymbolicLink())throw Error("Symlink not allowed: "+rel);
   if(s.isDirectory()){if(!expectedDirs.has(rel))throw Error("Unexpected runtime directory: "+rel);walk(p,rel+"/");continue;}
   if(!s.isFile()||!expected.has(rel))throw Error("Unexpected runtime file: "+rel);
   const e=manifestEntries.get(rel);
   const source=git(root,["cat-file","blob",expectedCommit+":"+rel]);
   if(s.size!==e.bytes||s.size!==source.length)throw Error("Runtime size mismatch: "+rel);
   const b=fs.readFileSync(p);
   if(digest(b)!==e.sha256)throw Error("Manifest hash mismatch: "+rel);
   if(!b.equals(source))throw Error("Committed bytes mismatch: "+rel);
   data.set(rel,b);
  }
 }
 walk(site);
 if(data.size!==expected.size)throw Error("Missing runtime files");
 const audit=auditPublic(data);
 if(!audit.ok)throw Error(audit.errors.join("\n"));
 return {ok:true,candidate:CANDIDATE,publicationReady:false,commit:expectedCommit,files:data.size,htmlPages:audit.htmlPages,localReferences:audit.localReferences};
}
function build(destination,root=ROOT){
 root=path.resolve(root);destination=path.resolve(destination);
 const relative=path.relative(root,destination);
 if(!relative||(!relative.startsWith(".."+path.sep)&&relative!==".."&&!path.isAbsolute(relative)))throw Error("Choose a new output directory outside the repository");
 if(fs.existsSync(destination))throw Error("Output already exists; choose a new directory");
 const tracked=auditTracked(root);if(!tracked.ok)throw Error(tracked.errors.join("\n"));
 const commit=git(root,["rev-parse","HEAD"],"utf8").trim(),raw=git(root,["ls-tree","-r","-z","--full-tree",commit,"--",...PUBLIC_FILES],"utf8").split("\0").filter(Boolean);
 const entries=raw.map(line=>{const m=line.match(/^([0-9]+) (\w+) ([a-f0-9]{40})\t(.+)$/);if(!m||m[2]!=="blob"||!/^100(?:644|755)$/.test(m[1]))throw Error("Expected regular tracked file");return {name:m[4],sha:m[3]};});
 if(entries.length!==PUBLIC_FILES.length||new Set(entries.map(e=>e.name)).size!==PUBLIC_FILES.length)throw Error("Incomplete public runtime");
 const data=new Map(entries.map(e=>[e.name,git(root,["cat-file","blob",e.sha])]));
 const audit=auditPublic(data);if(!audit.ok)throw Error(audit.errors.join("\n"));
 const parent=path.dirname(destination);if(!fs.statSync(parent).isDirectory())throw Error("Output parent must be an existing directory");
 const staging=fs.mkdtempSync(path.join(parent,"public-candidate-"));
 try{
  for(const [name,bytes] of data){const target=path.join(staging,"site",name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes,{flag:"wx"});}
  const manifest={candidate:CANDIDATE,status:"unpublished-public-runtime-candidate",publicationReady:false,commit,scope:"Static local links and exact committed asset bytes; remote resources, physical devices, content and rights not certified.",releaseScope:RELEASE_SCOPE,excludedLocalOnly:LOCAL_ONLY,checks:audit,files:entries.map(e=>({path:e.name,bytes:data.get(e.name).length,sha256:crypto.createHash("sha256").update(data.get(e.name)).digest("hex")}))};
  fs.writeFileSync(path.join(staging,"candidate-manifest.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
  verifyCandidate(staging,commit,root);
  if(fs.existsSync(destination))throw Error("Output appeared; refusing overwrite");fs.renameSync(staging,destination);
  return {ok:true,candidate:CANDIDATE,publicationReady:false,commit,files:PUBLIC_FILES.length,htmlPages:audit.htmlPages,localReferences:audit.localReferences};
 }finally{if(fs.existsSync(staging))fs.rmSync(staging,{recursive:true,force:true});}
}
if(require.main===module){try{const args=process.argv.slice(2);let result;if(args[0]==="--verify"&&args.length===3)result=verifyCandidate(args[1],args[2]);else if(args.length===1&&args[0]!=="--verify")result=build(args[0]);else throw Error("Usage: node flight/package-public-candidate.cjs <new-directory> OR --verify <candidate-directory> <trusted-full-commit-sha>");console.log(JSON.stringify(result,null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={CANDIDATE,RELEASE_SCOPE,LOCAL_ONLY,PUBLIC_FILES,localTarget,auditPublic,build,verifyCandidate};
