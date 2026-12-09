"use strict";
// Run with --require-assets before publishing a release containing the reconstruction.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
function webpSize(buf){
 if(buf.length<30||buf.toString("ascii",0,4)!=="RIFF"||buf.toString("ascii",8,12)!=="WEBP")throw Error("invalid WebP");
 const tag=buf.toString("ascii",12,16);
 if(tag==="VP8X")return [1+buf.readUIntLE(24,3),1+buf.readUIntLE(27,3)];
 if(tag==="VP8 "&&buf[23]===0x9d&&buf[24]===1&&buf[25]===0x2a)return [buf.readUInt16LE(26)&0x3fff,buf.readUInt16LE(28)&0x3fff];
 if(tag==="VP8L"&&buf[20]===0x2f){const b=buf.readUInt32LE(21);return [1+(b&0x3fff),1+((b>>>14)&0x3fff)];}
 throw Error("unsupported WebP header");
}
function validManifest(manifest){
 if(!/^flight\/assets\/reconstructions\/[a-z0-9-]+\.webp$/.test(manifest.src)||!/^([a-f0-9]{64})$/.test(manifest.sha256)||!Number.isInteger(manifest.width)||!Number.isInteger(manifest.height)||manifest.width<1||manifest.height<1||!Number.isInteger(manifest.bytes)||manifest.bytes<1)throw Error("invalid manifest");
}
function verifyBytes(b,manifest){validManifest(manifest);const hash=crypto.createHash("sha256").update(b).digest("hex"),[w,h]=webpSize(b);if(hash!==manifest.sha256||w!==manifest.width||h!==manifest.height||b.length!==manifest.bytes)throw Error("Asset mismatch: "+manifest.src);return {state:"verified",path:manifest.src,width:w,height:h,bytes:b.length,sha256:hash};}
function inspect(root,manifest,required=false){
 validManifest(manifest);const filename=path.join(root,manifest.src);
 if(!fs.existsSync(filename)){if(required)throw Error("Missing asset: "+manifest.src);return {state:"missing",path:manifest.src};}
 return verifyBytes(fs.readFileSync(filename),manifest);
}
function manifests(root){return ["w-86.json","w-274-v124.json","w-668-v125.json","himeji-v126.json"].map(name=>JSON.parse(fs.readFileSync(path.join(root,"flight/assets/reconstructions",name),"utf8")));}
if(require.main===module){const root=path.resolve(__dirname,"..");try{for(const m of manifests(root)){const result=inspect(root,m,process.argv.includes("--require-assets"));console.log(JSON.stringify(result,null,2));if(result.state==="missing")console.log("Preview remains available via local file selection; release gate is not satisfied.");}}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={webpSize,inspect,verifyBytes,manifests};
