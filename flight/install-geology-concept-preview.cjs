"use strict";
// Keep concept artwork separate from teaching drafts and release assets.
const fs=require("node:fs"),path=require("node:path");
const museum=require("./museum.js"),{readVerified}=require("./install-geology-preview.cjs");
const DIR=".geology-concept-preview",STAGING=DIR+"-install-",REPO=path.resolve(__dirname,"..");
function statIfPresent(p){try{return fs.lstatSync(p);}catch(e){if(e.code==="ENOENT")return null;throw e;}}
function install(source,root=REPO,catalog=museum.GEOLOGY_CONCEPT_DRAFTS){
 const entries=Object.entries(museum.GEOLOGY_CONCEPT_DRAFTS).map(([slot,expected])=>{
   const m=catalog?.[slot];
   if(!m||m.src!==expected.src||m.status!=="draft"||m.width!==expected.width||m.height!==expected.height||!Number.isInteger(m.bytes)||m.bytes<1||m.bytes>12*1024*1024||!(/^[a-f0-9]{64}$/).test(m.sha256))throw Error("Invalid concept manifest: "+slot);
   return m;
 });
 const rules=fs.readFileSync(path.join(root,".gitignore"),"utf8").split(/\r?\n/);
 if(!rules.includes("/"+DIR+"/")||!rules.includes("/"+STAGING+"*/"))throw Error("Missing local preview ignore rules; refusing installation");
 const sourceDir=path.resolve(source),destination=path.join(root,DIR);
 const checked=entries.map(m=>({m,name:m.src,bytes:readVerified(path.join(sourceDir,m.src),m)}));
 const total=checked.reduce((sum,item)=>sum+item.bytes.length,0);
 const existing=statIfPresent(destination);
 if(existing){
   if(!existing.isDirectory())throw Error("Existing preview path is not a regular directory; no overwrite");
   const actual=fs.readdirSync(destination).sort(),expected=checked.map(x=>x.name).sort();
   if(actual.join("\n")!==expected.join("\n"))throw Error("Existing local preview differs; move it aside manually. No overwrite.");
   for(const item of checked)readVerified(path.join(destination,item.name),item.m);
   return {state:"already-installed",count:checked.length,bytes:total,destination};
 }
 const staging=fs.mkdtempSync(path.join(root,STAGING));
 try{
   for(const item of checked)fs.writeFileSync(path.join(staging,item.name),item.bytes,{flag:"wx"});
   if(statIfPresent(destination))throw Error("Preview directory appeared; no overwrite");
   fs.renameSync(staging,destination);
 }finally{if(statIfPresent(staging))fs.rmSync(staging,{recursive:true,force:true});}
 return {state:"installed",count:checked.length,bytes:total,destination};
}
if(require.main===module){try{
 const [source,...extra]=process.argv.slice(2);
 if(!source||extra.length)throw Error("Usage: node flight/install-geology-concept-preview.cjs <extracted-webp-directory>");
 console.log(JSON.stringify(install(source),null,2));
 console.log("未公開試作・ローカル専用。127.0.0.1 に限定した開発サーバーで表示してください。公開用コピーや git add -f は行わないでください。");
}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={install};
