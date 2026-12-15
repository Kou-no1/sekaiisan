"use strict";
// Local asset revisions for a release candidate. No storage changes, network requests or deployment.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const ROOT=path.resolve(__dirname,"..");
const ASSETS=Object.freeze(["flight/flight.css","flight/museum.css","flight/discovery.css","flight/scale.css","flight/expedition.css","flight/entrance.css","flight/quality.js","flight/entrance.js","flight/expedition.js","flight/scale.js","flight/museum.js","flight/discovery.js","flight/cinema.js","flight/flight.js"]);
function revision(bytes){
 if(!Buffer.isBuffer(bytes))throw new TypeError("Expected file bytes");
 return crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex").slice(0,12);
}
function stamp(html,read){
 if(typeof html!=="string"||typeof read!=="function")throw new TypeError("Expected HTML and asset reader");
 const seen=new Set(),revisions={};
 const output=html.replace(/((?:src|href)=")(flight\/[a-z-]+\.(?:js|css))\?v=([0-9.]+)(?:&amp;rev=[a-f0-9]{12})?"/g,(all,prefix,name,v)=>{
   if(!ASSETS.includes(name)||seen.has(name))throw Error("Unexpected or duplicate asset: "+name);
   seen.add(name);revisions[name]=revision(read(name));return prefix+name+"?v="+v+"&amp;rev="+revisions[name]+'"';
 });
 if(seen.size!==ASSETS.length||ASSETS.some(name=>!seen.has(name)))throw Error("Missing local JS/CSS reference");
 return {html:output,revisions,changed:output!==html};
}
function run(root=ROOT,write=false){
 const filename=path.join(root,"index.html"),old=fs.readFileSync(filename,"utf8"),result=stamp(old,name=>fs.readFileSync(path.join(root,name)));
 if(write&&result.changed)fs.writeFileSync(filename,result.html,"utf8");
 return {ok:write||!result.changed,changed:result.changed,written:write&&result.changed,revisions:result.revisions};
}
if(require.main===module){try{
 const args=process.argv.slice(2);if(args.length!==1||!["--check","--write"].includes(args[0]))throw Error("Usage: node flight/stamp-release-assets.cjs --check|--write");
 const result=run(ROOT,args[0]==="--write");console.log(JSON.stringify(result,null,2));if(!result.ok)process.exitCode=1;
}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={ASSETS,revision,stamp,run};
