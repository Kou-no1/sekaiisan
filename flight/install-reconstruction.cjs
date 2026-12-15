"use strict";
// Copies only the exact verified reconstruction file. Does not invoke git or deploy.
const fs=require("node:fs"),path=require("node:path"),{verifyBytes,inspect,manifests}=require("./check-reconstruction.cjs");
function install(root,source,manifest){
 const data=fs.readFileSync(source);verifyBytes(data,manifest);
 const target=path.join(root,manifest.src);
 if(fs.existsSync(target)){inspect(root,manifest,true);return {state:"already-installed",path:manifest.src};}
 fs.mkdirSync(path.dirname(target),{recursive:true});
 fs.writeFileSync(target,data,{flag:"wx"});return inspect(root,manifest,true);
}
if(require.main===module){try{const source=process.argv[2];if(!source)throw Error("Usage: node flight/install-reconstruction.cjs /path/to/original-asset.webp");const root=path.resolve(__dirname,"..");const manifest=manifests(root).find(m=>path.basename(m.src)===path.basename(source));if(!manifest)throw Error("Unknown asset filename; use the original WebP filename");console.log(JSON.stringify(install(root,source,manifest),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={install};
