"use strict";
// Builds only the explicit, tracked runtime files into a local review artifact. Never deploys.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{execFileSync}=require("node:child_process");
const {ASSETS,stamp}=require("./stamp-release-assets.cjs");
const {auditTracked}=require("./check-geology-release.cjs");
const ROOT=path.resolve(__dirname,"..");
const FILES=Object.freeze(["index.html","favicon.ico","favicon.svg","apple-touch-icon.png",...ASSETS,
 "flight/guide.html","flight/pack/preview.html","flight/pack/geology-observation.html","flight/pack/geology-process.html",
 "flight/pack/geology-experiment.html","flight/pack/himeji-evidence.html","flight/pack/stone-land.html","flight/pack/worksheet-catalog.json",
 "flight/civilization.html","flight/civilization.js","flight/architecture.html","flight/architecture.js","flight/architecture.css","flight/culture.html","flight/culture.css","flight/culture.js","flight/conservation.html","flight/conservation.js","flight/conservation.css","flight/learning-ui.js","flight/learning-ui.css","flight/local-preview.md","flight/muse-review.html","flight/muse-review.js","flight/muse-review.md","flight/muse-technical.cjs"]);
function checkEntries(entries){
 if(!Array.isArray(entries)||entries.length!==FILES.length)throw Error("Incomplete preview file list");
 const byName=new Map(entries.map(e=>[e.name,e]));
 if(byName.size!==FILES.length||FILES.some(name=>!byName.has(name)))throw Error("Unexpected preview file list");
 for(const e of entries){if(e.type!=="blob"||!/^100(?:644|755)$/.test(e.mode)||!/^[a-f0-9]{40}$/.test(e.sha))throw Error("Expected regular tracked file: "+e.name);}
 return true;
}
function git(root,args,encoding){return execFileSync("git",args,{cwd:root,encoding,maxBuffer:16*1024*1024});}
function build(destination,root=ROOT){
 root=path.resolve(root);destination=path.resolve(destination);
 const relative=path.relative(root,destination);
 if(!relative||(!relative.startsWith(".."+path.sep)&&relative!==".."&&!path.isAbsolute(relative)))throw Error("Choose a new output directory outside the repository");
 if(fs.existsSync(destination))throw Error("Output already exists; choose a new directory");
 const audit=auditTracked(root);if(!audit.ok)throw Error(audit.errors.join("\n"));
 const commit=git(root,["rev-parse","HEAD"],"utf8").trim();
 const raw=git(root,["ls-tree","-r","-z","--full-tree",commit,"--",...FILES],"utf8").split("\0").filter(Boolean);
 const entries=raw.map(line=>{const m=line.match(/^([0-9]+) (\w+) ([a-f0-9]+)\t(.+)$/);if(!m)throw Error("Unexpected git tree entry");return {mode:m[1],type:m[2],sha:m[3],name:m[4]};});
 checkEntries(entries);
 const data=new Map(entries.map(e=>[e.name,git(root,["cat-file","blob",e.sha])]));
 const cache=stamp(data.get("index.html").toString("utf8"),name=>data.get(name));
 if(cache.changed)throw Error("Stale cache revision in committed HTML");
 const parent=path.dirname(destination);
 if(!fs.statSync(parent).isDirectory())throw Error("Output parent must be an existing directory");
 const staging=fs.mkdtempSync(path.join(parent,"park-preview-"));
 try{
  for(const [name,bytes] of data){const target=path.join(staging,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes,{flag:"wx"});}
  fs.writeFileSync(path.join(staging,"README-START.txt"),data.get("flight/local-preview.md"),{flag:"wx"});
  const manifest={status:"unpublished-local-review",commit,externalMedia:"requires network; not verified by package",files:entries.map(e=>({path:e.name,bytes:data.get(e.name).length,sha256:crypto.createHash("sha256").update(data.get(e.name)).digest("hex")}))};
  fs.writeFileSync(path.join(staging,"preview-manifest.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx"});
  if(fs.existsSync(destination))throw Error("Output appeared; refusing overwrite");
  fs.renameSync(staging,destination);
  return {ok:true,commit,files:FILES.length,destination};
 }finally{if(fs.existsSync(staging))fs.rmSync(staging,{recursive:true,force:true});}
}
if(require.main===module){try{
 const [destination,...extra]=process.argv.slice(2);if(!destination||extra.length)throw Error("Usage: node flight/package-release-preview.cjs <new-directory-outside-repository>");
 console.log(JSON.stringify(build(destination),null,2));
}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={FILES,checkEntries,build};
