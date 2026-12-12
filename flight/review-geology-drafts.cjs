"use strict";
// Offline draft QA only. No uploads, no writes to the museum or to its catalog.
// Usage: node flight/review-geology-drafts.cjs <extracted-pack-directory> <new-output.html>
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const museum=require("./museum.js"),{webpSize}=require("./check-reconstruction.cjs");
const TITLES={fuji:"富士山","w-75":"グランドキャニオン","w-308":"ヨセミテ"};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const hash=b=>crypto.createHash("sha256").update(b).digest("hex");
function verifyDraft(root,m){
 const stem=m.site+"-"+(m.stage+1);
 if(!museum.geologyFor(m.site)||!Number.isInteger(m.stage)||m.stage<0||m.stage>3||m.src!=="flight/assets/geology/"+stem+".webp"||m.status!=="draft")throw Error("Invalid catalog entry");
 const read=(suffix,limit)=>{const p=path.join(root,stem+suffix),stat=fs.lstatSync(p);if(!stat.isFile()||stat.size>limit)throw Error("Invalid file: "+stem+suffix);return fs.readFileSync(p);};
 const manifest=JSON.parse(read("-draft.json",65536).toString("utf8"));
 for(const k of ["site","stage","src","status","generated","width","height","bytes","sha256"])if(manifest[k]!==m[k])throw Error("Manifest mismatch: "+stem+" "+k);
 const bytes=read(".webp",12*1024*1024),[w,h]=webpSize(bytes);
 if(bytes.length!==m.bytes||hash(bytes)!==m.sha256||w!==m.width||h!==m.height)throw Error("WebP mismatch: "+stem);
 const png=read("-original.png",64*1024*1024);
 if(png.length<24||png.subarray(0,8).toString("hex")!=="89504e470d0a1a0a"||png.toString("ascii",12,16)!=="IHDR"||png.readUInt32BE(16)!==w||png.readUInt32BE(20)!==h)throw Error("Original PNG dimensions mismatch: "+stem);
 return {entry:m,bytes,pngBytes:png.length,pngSha256:hash(png)};
}
function createReview(root){
 const verified=new Map();
 for(const key of museum.GEOLOGY_KEYS){
  for(const m of museum.geologyDraftsFor(key))verified.set(key+":"+m.stage,verifyDraft(root,m));
 }
 const sections=museum.GEOLOGY_KEYS.map(key=>{
  const g=museum.geologyFor(key);
  const cards=g.steps.map(([title,body],i)=>{
   const v=verified.get(key+":"+i);
   const image=v?'<img loading="lazy" src="data:image/webp;base64,'+v.bytes.toString("base64")+'" alt="'+esc(v.entry.alt)+'">':'<div class="missing">原画準備中</div>';
   const note=v?'<p class="state">試作・未監修（ファイル照合済み）</p><p>'+esc(v.entry.notes)+'</p><details><summary>ファイル情報</summary><p>WebP '+v.entry.width+' × '+v.entry.height+' px / '+v.entry.bytes+' bytes</p><p>SHA-256: '+esc(v.entry.sha256)+'</p><p>PNG原本のSHA-256（今回計算）: '+esc(v.pngSha256)+'</p></details>':'<p class="state">未制作または未登録</p>';
   return '<article><h3>'+String(i+1).padStart(2,"0")+'　'+esc(title)+'</h3>'+image+'<p>'+esc(body)+'</p>'+note+'</article>';
  }).join("");
  return '<section><h2>'+esc(TITLES[key]||key)+'</h2><div class="grid">'+cards+'</div></section>';
 }).join("");
 return {count:verified.size,html:'<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; img-src data:; style-src &apos;unsafe-inline&apos;;"><title>地形形成イラスト素材レビュー</title><style>body{margin:0;background:#101c28;color:#eef5fa;font-family:system-ui,sans-serif;line-height:1.65}main{max-width:1450px;margin:auto;padding:clamp(14px,3vw,36px)}h1,h2{color:#ffdf9f}h1{font-size:clamp(24px,4vw,38px)}h2{border-top:1px solid #4b667a;padding-top:18px;margin-top:32px}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}article{min-width:0;background:#192e40;border:1px solid #415a6d;border-radius:14px;padding:16px}h3{margin:0 0 12px;font-size:20px}img{display:block;width:100%;height:auto;border-radius:8px}.missing{aspect-ratio:3/2;display:grid;place-items:center;background:#0d1923;border-radius:8px;color:#a7bac8}.state{color:#ffdf9f;font-weight:700}details{overflow-wrap:anywhere;font-size:13px;color:#bed2e0}summary{cursor:pointer}.intro{max-width:75ch}@media(max-width:640px){.grid{grid-template-columns:1fr}}@media print{body{background:#fff;color:#111}article{break-inside:avoid;background:#fff;color:#111}h1,h2,.state{color:#222}details{color:#444}}</style></head><body><main><h1>地形形成イラスト素材レビュー</h1><p class="intro">照合済み試作 '+verified.size+' / 12 枚。PNG原本の存在・寸法とWebPの容量・SHA-256・寸法を確認。生成画はすべて専門監修前の概念イメージです。実写・実測図・正確な歴史復元ではありません。原画の品質を比較するためのオフライン資料であり、正式公開を承認するものではありません。</p>'+sections+'</main></body></html>'};
}
if(require.main===module){
 try{const [root,out,...extra]=process.argv.slice(2);if(!root||!out||extra.length)throw Error("Usage: node flight/review-geology-drafts.cjs <extracted-pack-directory> <new-output.html>");const result=createReview(root);fs.writeFileSync(out,result.html,{flag:"wx"});console.log("Verified "+result.count+" draft assets; wrote "+out);}
 catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={verifyDraft,createReview};
