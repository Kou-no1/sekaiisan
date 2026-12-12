"use strict";
// Unreviewed geology images stay local. This does not register release assets or change tracked data.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const museum=require("./museum.js"),{webpSize}=require("./check-reconstruction.cjs");
const DIR=".geology-preview",REPO=path.resolve(__dirname,"..");
function readVerified(file,m){
 const stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.size!==m.bytes)throw Error("File missing, not regular, or size mismatch: "+m.src);
 const bytes=fs.readFileSync(file),size=webpSize(bytes);
 if(bytes.length!==m.bytes||size[0]!==m.width||size[1]!==m.height||crypto.createHash("sha256").update(bytes).digest("hex")!==m.sha256)throw Error("Image verification failed: "+m.src);
 return bytes;
}
function install(source,root=REPO,catalog=museum.GEOLOGY_DRAFTS){
 const entries=museum.GEOLOGY_KEYS.flatMap(key=>museum.geologyDraftsFor(key,catalog));
 if(entries.length!==12||new Set(entries.map(m=>m.src)).size!==12)throw Error("Expected all twelve unique draft slots");
 if(!fs.readFileSync(path.join(root,".gitignore"),"utf8").split(/\r?\n/).includes("/"+DIR+"/"))throw Error("Missing local preview ignore rule; refusing installation");
 const sourceDir=path.resolve(source),destination=path.join(root,DIR);
 // Validate every source before creating any destination file.
 const checked=entries.map(m=>{const name=path.basename(m.src);return {m,name,bytes:readVerified(path.join(sourceDir,name),m)};});
 const total=checked.reduce((sum,item)=>sum+item.bytes.length,0);
 if(fs.existsSync(destination)){
  if(!fs.lstatSync(destination).isDirectory())throw Error("Existing preview path is not a directory");
  const actual=fs.readdirSync(destination).sort(),expected=checked.map(x=>x.name).sort();
  if(actual.join("\n")!==expected.join("\n"))throw Error("Existing local preview differs; move it aside manually. No overwrite.");
  for(const item of checked)readVerified(path.join(destination,item.name),item.m);
  return {state:"already-installed",count:checked.length,bytes:total,destination};
 }
 // Same-filesystem staging; no partial installation if a source fails verification.
 const staging=fs.mkdtempSync(path.join(root,".geology-preview-install-"));
 try{
  for(const item of checked)fs.writeFileSync(path.join(staging,item.name),item.bytes,{flag:"wx"});
  if(fs.existsSync(destination))throw Error("Preview directory appeared; no overwrite");
  fs.renameSync(staging,destination);
 }finally{if(fs.existsSync(staging))fs.rmSync(staging,{recursive:true,force:true});}
 return {state:"installed",count:checked.length,bytes:total,destination};
}
if(require.main===module){try{
 const [source,...extra]=process.argv.slice(2);
 if(!source||extra.length)throw Error("Usage: node flight/install-geology-preview.cjs <extracted-WebP-directory>");
 console.log(JSON.stringify(install(source),null,2));
 console.log("未監修試作・ローカル専用。127.0.0.1 に限定した開発サーバーで表示してください。公開・git add -f は行わないでください。");
}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={install,readVerified};
