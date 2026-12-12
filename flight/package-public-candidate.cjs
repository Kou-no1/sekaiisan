"use strict";
// Exact committed public-runtime candidate, never a deployment. Local review files stay separate.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{execFileSync}=require("node:child_process");
const {FILES}=require("./package-release-preview.cjs"),{revision,stamp}=require("./stamp-release-assets.cjs"),{auditTracked}=require("./check-geology-release.cjs");
const ROOT=path.resolve(__dirname,".."),CANDIDATE="1.40-rc.1";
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
  const manifest={candidate:CANDIDATE,status:"unpublished-public-runtime-candidate",publicationReady:false,commit,scope:"Static local links and exact committed asset bytes; remote resources, physical devices, content and rights not certified.",excludedLocalOnly:LOCAL_ONLY,checks:audit,files:entries.map(e=>({path:e.name,bytes:data.get(e.name).length,sha256:crypto.createHash("sha256").update(data.get(e.name)).digest("hex")}))};
  fs.writeFileSync(path.join(staging,"candidate-manifest.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
  if(fs.existsSync(destination))throw Error("Output appeared; refusing overwrite");fs.renameSync(staging,destination);
  return {ok:true,candidate:CANDIDATE,publicationReady:false,commit,files:PUBLIC_FILES.length,htmlPages:audit.htmlPages,localReferences:audit.localReferences};
 }finally{if(fs.existsSync(staging))fs.rmSync(staging,{recursive:true,force:true});}
}
if(require.main===module){try{const [dest,...rest]=process.argv.slice(2);if(!dest||rest.length)throw Error("Usage: node flight/package-public-candidate.cjs <new-directory-outside-repository>");console.log(JSON.stringify(build(dest),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={CANDIDATE,LOCAL_ONLY,PUBLIC_FILES,localTarget,auditPublic,build};
