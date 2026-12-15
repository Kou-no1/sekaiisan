"use strict";
// Local review only. Validate all five before staging; never register or publish draft art.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {PARK_ART_SLOTS,PARK_COMPACT_SLOTS}=require("./entrance.js"),{webpSize}=require("./check-reconstruction.cjs");
const REPO=path.resolve(__dirname,"..");
function readVerified(file,m){
 const stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.size!==m.bytes)throw Error("File missing, not regular, or size mismatch: "+m.name);
 const bytes=fs.readFileSync(file),[w,h]=webpSize(bytes);
 if(bytes.length!==m.bytes||w!==m.width||h!==m.height||crypto.createHash("sha256").update(bytes).digest("hex")!==m.sha256)throw Error("Image verification failed: "+m.name);
 return bytes;
}
function install(source,root=REPO,slots=PARK_ART_SLOTS,variant="full"){
 if(!["full","compact"].includes(variant))throw Error("Unknown artwork variant");
 const DIR=variant==="compact"?".park-art-compact-preview":".park-art-preview",status=variant==="compact"?"draft-candidate":"draft",entries=Object.values(slots);
 if(entries.length!==5||new Set(entries.map(m=>m.name)).size!==5||entries.some(m=>!/^park-[a-z]+-draft\.webp$/.test(m.name)||m.status!==status||!Number.isInteger(m.bytes)||m.bytes<=0||m.bytes>2*1024*1024))throw Error("Expected five bounded draft slots");
 const rules=fs.readFileSync(path.join(root,".gitignore"),"utf8").split(/\r?\n/);
 if(!rules.includes("/"+DIR+"/")||!rules.includes("/"+DIR+"-install-*/"))throw Error("Missing local preview ignore rule; refusing installation");
 const dir=path.resolve(source),destination=path.join(root,DIR);
 const checked=entries.map(m=>({m,bytes:readVerified(path.join(dir,m.name),m)})),total=checked.reduce((n,x)=>n+x.bytes.length,0);
 if(fs.existsSync(destination)){
  if(!fs.lstatSync(destination).isDirectory())throw Error("Existing preview path is not a directory");
  if(fs.readdirSync(destination).sort().join("\n")!==entries.map(m=>m.name).sort().join("\n"))throw Error("Existing preview differs; move it aside manually. No overwrite.");
  for(const m of entries)readVerified(path.join(destination,m.name),m);
  return {state:"already-installed",count:checked.length,bytes:total,destination};
 }
 const staging=fs.mkdtempSync(path.join(root,DIR+"-install-"));
 try{
  for(const x of checked)fs.writeFileSync(path.join(staging,x.m.name),x.bytes,{flag:"wx"});
  if(fs.existsSync(destination))throw Error("Preview directory appeared; no overwrite");
  fs.renameSync(staging,destination);
 }finally{if(fs.existsSync(staging))fs.rmSync(staging,{recursive:true,force:true});}
 return {state:"installed",count:checked.length,bytes:total,destination};
}
if(require.main===module){try{
 const args=process.argv.slice(2),compact=args[0]==="--compact";if(compact)args.shift();const [source,...extra]=args;
 if(!source||extra.length)throw Error("Usage: node flight/install-park-art-preview.cjs [--compact] <extracted-WebP-directory>");
 console.log(JSON.stringify(install(source,REPO,compact?PARK_COMPACT_SLOTS:PARK_ART_SLOTS,compact?"compact":"full"),null,2));
 console.log("未公開試作・127.0.0.1限定のローカル開発用。公開・git add -f は行わないでください。");
}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={install,readVerified};
