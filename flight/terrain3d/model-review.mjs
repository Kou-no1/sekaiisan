import {SLOTS,LIMITS,classify,preflight} from "./model-intake.mjs";
const $=id=>document.getElementById(id),checks=[
 ["shape","参照資料と形状・比率・部位が一致している"],
 ["scope","現存・推定・模式模型の区別が明確"],
 ["origin","制作元と元資料を確認した"],
 ["rights","商用利用・改変・再配布・クレジット条件を確認した"],
 ["device","実機で視認性と性能を確認した"]
];
function start(){
 if(!["http:","https:"].includes(location.protocol)||!["localhost","127.0.0.1","[::1]"].includes(location.hostname)){$("blocked").hidden=false;return;}
 $("app").hidden=false;
 let slot=SLOTS[0],validated=null,identity=null,viewer=null,sequence=0,previewSequence=0,reading=false,loading=false,quality="low",previewed=false;
 const buttons=[];
 for(const s of SLOTS){const b=document.createElement("button");b.type="button";b.textContent=s.label;b.dataset.slot=s.id;b.addEventListener("click",()=>{if(s===slot)return;slot=s;clear();renderSlot();});buttons.push(b);$("slots").append(b);}
 for(const [id,label] of checks){const row=document.createElement("label"),input=document.createElement("input");input.type="checkbox";input.dataset.check=id;row.append(input,document.createTextNode(" "+label));$("checks").append(row);}
 function renderSlot(){buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.slot===slot.id)));$("expected").textContent="ファイル名： "+slot.id+".glb または "+slot.id+".gltf";$("lesson").href="../architecture.html?lesson="+slot.site;}
 function refreshButtons(){$("preview").disabled=!validated||reading||loading||!!viewer;$("close-preview").disabled=!viewer&&!loading;$("report").disabled=!identity||reading||loading;}
 function closePreview(message="3D表示を閉じました。"){
  previewSequence++;loading=false;const old=viewer;viewer=null;old?.dispose();$("stage").hidden=true;$("view-controls").hidden=true;$("fallback").hidden=false;$("display-status").textContent=message;refreshButtons();
 }
 function clear(resetInput=true){
  sequence++;reading=false;validated=null;identity=null;previewed=false;closePreview("ファイルの基本検査後に選択できます。");
  if(resetInput)$("file").value="";
  $("metadata").hidden=true;$("facts").replaceChildren();$("hash").textContent="";$("intake-status").textContent="未選択";
  $("memo").value="";document.querySelectorAll("[data-check]").forEach(b=>b.checked=false);refreshButtons();
 }
 function showFacts(v){
  const host=$("facts");host.replaceChildren();
  for(const [key,label] of [["format","形式"],["bytes","原本容量（バイト）"],["triangles","三角形"],["vertices","頂点（配置分を含む）"],["nodes","ノード"],["meshes","メッシュ"],["instances","メッシュ配置"],["materials","材質"]]){
   const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=label;dd.textContent=String(v[key]);dd.dataset.fact=key;host.append(dt,dd);
  }
 }
 async function read(file){
  clear(false);if(!file)return;
  const token=sequence,ext=classify(file.name,slot.id);
  if(!ext||file.size<=0||file.size>LIMITS.fileBytes){$("intake-status").textContent="保留：ファイル名または容量が条件に合いません。";return;}
  reading=true;refreshButtons();$("intake-status").textContent="端末内でファイルを検査しています。";
  try{
   const bytes=await file.arrayBuffer();if(token!==sequence)return;
   const v=preflight(bytes,ext);let digest=null;
   try{digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");}catch{}
   if(token!==sequence)return;
   validated=v;identity={name:file.name,sha256:digest,stats:v.stats};
   showFacts(v.stats);$("hash").textContent=digest||"取得できませんでした";$("metadata").hidden=false;
   $("intake-status").textContent="基本条件に一致（未承認）。素材の正確性・権利・実機は別に確認してください。";
  }catch(e){if(token===sequence)$("intake-status").textContent="保留："+String(e.message||"基本検査に失敗").slice(0,220);}
  finally{if(token===sequence){reading=false;refreshButtons();}}
 }
 async function openPreview(){
  if(!validated||loading||viewer)return;
  const token=++previewSequence,v=validated;loading=true;refreshButtons();$("display-status").textContent="3D描画を準備しています。";
  let object=null,disposeObject=null;
  try{
   const renderer=await import("./renderer.mjs");disposeObject=renderer.disposeObject;
   if(token!==previewSequence)return;
   const {loadReviewedScene}=await import("./model-loader.mjs");if(token!==previewSequence)return;
   object=await loadReviewedScene(v);
   if(token!==previewSequence){disposeObject(object);object=null;return;}
   $("stage").hidden=false;viewer=renderer.mountTerrain($("stage"),{ariaLabel:"未承認の静的建築模型。矢印キーと拡大縮小で確認。",onError:()=>{if(token===previewSequence)closePreview("描画を継続できません。2D教材を利用してください。");}});
   viewer.setQuality(quality);viewer.setImportedScene(object);object=null;previewed=true;
   $("view-controls").hidden=false;$("display-status").textContent="未承認モデルの確認表示中。表示サイズは正規化しています。";
  }catch{if(object)disposeObject?.(object);if(token===previewSequence)closePreview("3Dを表示できませんでした。基本検査結果は残ります。2D教材を利用してください。");}
  finally{if(token===previewSequence){loading=false;refreshButtons();}}
 }
 function exportReport(){
  if(!identity||reading||loading)return;
  const data={version:1,status:"local-model-review-only",publicationReady:false,slot:slot.id,file:identity,previewOpened:previewed,selfChecks:checks.filter(([id])=>document.querySelector('[data-check="'+id+'"]').checked).map(([id])=>id),memo:$("memo").value.slice(0,1000),scope:"Limited static mesh checks, viewing and self-reported notes only; not geometry accuracy, licensing, security or publication certification."};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="sekaiisan-model-review.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 $("file").addEventListener("change",e=>read(e.target.files[0]));$("clear").addEventListener("click",()=>clear());$("preview").addEventListener("click",openPreview);$("close-preview").addEventListener("click",()=>closePreview());$("report").addEventListener("click",exportReport);
 $("quality").addEventListener("click",()=>{quality=quality==="low"?"standard":"low";$("quality").setAttribute("aria-pressed",String(quality==="low"));$("quality").textContent="軽量表示："+(quality==="low"?"ON":"OFF");viewer?.setQuality(quality);});
 for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",()=>viewer?.changeView(b.dataset.view));
 window.addEventListener("pagehide",()=>{sequence++;reading=false;closePreview();});
 renderSlot();refreshButtons();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
