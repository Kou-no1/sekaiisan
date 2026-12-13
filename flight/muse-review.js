/* Local-only Muse intake; never changes the public cinema catalog or learning records. */
(function(root){
"use strict";
const ROWS=[["fuji","富士山",["t.dkjcbdk8xvj2","t.sfejq7546n27","t.9cu8xoxi657u"]],["w-303","イグアスの滝",["t.c1y6whdiipki","t.m8q75ijkcq2g","t.oyhmmc2s2ay"]],["w-308","ヨセミテ",["t.es4abdcj81j5","t.2je2147qwal5","t.8y4ge3vsljku"]],["w-86","ギザのピラミッド",["t.dxst22s13yb4","t.u74vrm2vlku4","t.meysmjrt9gr9"]],["w-274","マチュ・ピチュ",["t.mn87y85tye4z","t.w3xg5fawh2lv","t.exaz7ws8fp34"]],["himeji","姫路城",["t.x62r1v2jydw","t.5mvem3whe2t","t.17e02is57ush"]],["w-120","エベレスト",["t.9r74mq9zwo7p","t.flyh6ajw1h7w","t.yzc8139ylj6g"]],["w-252","タージ・マハル",["t.b05vd2q5oivc","t.8c5dgteeqm9c","t.a6b81p5wd107"]],["w-438","万里の長城",["t.metjxoazv9r7","t.sqd5kvc9bvcc","t.lko8fda926dm"]],["w-668","アンコール",["t.d2cn3xba0mmd","t.epw576jd7jwh","t.77tcfrfkw18q"]],["w-75","グランドキャニオン",["t.q0bmtx5qn73t","t.1bw5vqw01j2y","t.qbknd4d4marp"]],["w-154","グレート・バリア・リーフ",["t.f6f66r7mnax2","t.agka1imoz09y","t.eqq54j71xumu"]]];
const DOC="https://docs.google.com/document/d/1TAAyYt3welSCHEzecZlaOI3fNC3gMl5tTSMUiNM_cPk/edit?tab=";
const TYPES=[["FLIGHT","絶景フライト"],["HISTORY","成り立ち・歴史"],["OBSERVE","詳細観察"]];
const PRIOR=Object.freeze({"SEK-W-274-FLIGHT":"EX-SEKAIISAN-VID-001","SEK-W-75-FLIGHT":"EX-SEKAIISAN-VID-002","SEK-W-154-FLIGHT":"EX-SEKAIISAN-VID-004"});
const SLOTS=Object.freeze(ROWS.flatMap(([key,name,tabs],i)=>TYPES.map(([type,label],j)=>{const id="SEK-"+key.toUpperCase()+"-"+type;return Object.freeze({id,key,name,type,label,number:i*3+j+1,tabId:tabs[j],prompt:DOC+tabs[j],prior:PRIOR[id]||null});})));
const byId=new Map(SLOTS.map(s=>[s.id,s]));
const MB=1024*1024;
// Filename suffixes are the intake convention, not a claim that Muse will deliver them verbatim.
const ROLES=Object.freeze([
 ["master","高画質原本",["master.mp4","master.mov"],2048*MB,["video/mp4","video/quicktime"]],
 ["1080p","Web 1080p",["1080p.mp4"],80*MB,["video/mp4"]],
 ["720p","Web 720p",["720p.mp4"],40*MB,["video/mp4"]],
 ["poster","ポスター",["poster.webp"],8*MB,["image/webp"]],
 ["silent","無音版",["silent.mp4"],80*MB,["video/mp4"]],
 ["captions","字幕テキスト",["captions.txt","captions.srt"],256*1024,["text/plain","application/x-subrip","text/srt","application/octet-stream"]],
 ["notes","出典・権利メモ",["notes.txt"],256*1024,["text/plain"]]
].map(([id,label,suffixes,maxBytes,mime])=>Object.freeze({id,label,suffixes:Object.freeze(suffixes),maxBytes,mime:Object.freeze(mime)})));
const byRole=new Map(ROLES.map(r=>[r.id,r]));
const names=new Map(SLOTS.flatMap(s=>ROLES.flatMap(r=>r.suffixes.map(x=>[s.id+"-"+x,{id:s.id,role:r.id}]))));
const CHECKS=Object.freeze([["shape","地点・地形・建物の形と位置"],["time","史実・推定・時間圧縮の区別"],["label","全編のAI生成表示・右下ブランド"],["quality","映像の連続性・酔いにくさ・音"],["rights","出典・権利・未確認事項のメモ"]].map(Object.freeze));
function localAllowed(loc){return !!loc&&["http:","https:"].includes(loc.protocol)&&["127.0.0.1","localhost","[::1]"].includes(loc.hostname);}
function classify(file){
 if(!file||typeof file.name!=="string"||!names.has(file.name))return {ok:false,reason:"unrecognized"};
 const item=names.get(file.name),role=byRole.get(item.role);
 if(!Number.isSafeInteger(file.size)||file.size<=0||file.size>role.maxBytes)return {...item,ok:false,reason:"size"};
 if(typeof file.type!=="string"||(file.type&&!role.mime.includes(file.type)&&file.type!=="application/octet-stream"))return {...item,ok:false,reason:"type"};
 return {...item,ok:true};
}
function planFiles(files){
 if(!Array.isArray(files)||files.length>500)return null;
 const items=files.map(file=>({file,result:classify(file)})),counts=new Map();
 for(const {result:r} of items)if(r.id){const k=r.id+":"+r.role;counts.set(k,(counts.get(k)||0)+1);}
 const accepted=[],rejected=[];
 for(const {file,result:r} of items){const k=r.id+":"+r.role;if(r.id&&counts.get(k)>1)rejected.push({name:file.name,reason:"duplicate"});else if(!r.ok)rejected.push({name:String(file?.name||"不明"),reason:r.reason});else accepted.push({id:r.id,role:r.role,file});}
 return {accepted,rejected};
}
// Local three-chapter rehearsal. Choose only accepted files of the exact production slot.
// A poster is a still image, never a completed or approved film.
const REHEARSAL_MODES=Object.freeze(["standard","high","silent"]);
function chapterPlan(key,plan,mode="standard"){
 if(!REHEARSAL_MODES.includes(mode))return [];
 const priorities=mode==="high"?["1080p","720p","poster"]:mode==="silent"?["silent","poster"]:["720p","1080p","poster"];
 const accepted=Array.isArray(plan?.accepted)?plan.accepted:[];
 return SLOTS.filter(s=>s.key===key).map(slot=>{
  let entry=null;
  for(const role of priorities){entry=accepted.find(x=>x.id===slot.id&&x.role===role)||null;if(entry)break;}
  return {slot,entry,role:entry?.role||null,medium:entry?entry.role==="poster"?"poster":"video":"missing"};
 });
}
function checkMetadata(role,meta){
 if(!["1080p","720p","poster","silent"].includes(role)||!meta||!Number.isFinite(meta.width)||!Number.isFinite(meta.height)||meta.width<=0||meta.height<=0)return {ok:false,reason:"metadata"};
 const {width,height,duration}=meta;
 if(role==="poster")return {ok:width>=1280&&height>=720&&Math.abs(width/height-16/9)<.015,reason:"poster-dimensions"};
 if(!Number.isFinite(duration)||duration<23.5||duration>24.5)return {ok:false,reason:"duration"};
 const ok=role==="1080p"?width===1920&&height===1080:role==="720p"?width===1280&&height===720:(width===1920&&height===1080)||(width===1280&&height===720);
 return {ok,reason:"video-dimensions"};
}

const TECH_REPORT_MAX=2*MB, BROWSER_HASH_MAX=80*MB;
function readTechnicalReport(text){
 if(typeof text!=="string"||text.length>TECH_REPORT_MAX)return null;
 let data;try{data=JSON.parse(text);}catch{return null;}
 if(!data||data.version!==1||data.status!=="local-technical-review-only"||data.publicationReady!==false||!Array.isArray(data.files)||data.files.length>500)return null;
 const index=new Map();
 for(const row of data.files){
  if(!row||typeof row.name!=="string"||!Number.isSafeInteger(row.bytes))return null;
  const c=classify({name:row.name,size:row.bytes,type:""});
  if(!c.ok||c.id!==row.id||c.role!==row.role||!(row.sha256===null||typeof row.sha256==="string"&&/^[a-f0-9]{64}$/.test(row.sha256)))return null;
  const k=c.id+":"+c.role;if(index.has(k))return null;
  index.set(k,Object.freeze({id:c.id,role:c.role,name:row.name,bytes:row.bytes,sha256:row.sha256}));
 }
 return index;
}
function compareIdentity(entry,expected,digest){
 if(!expected)return "not-in-report";
 if(!expected.sha256)return "no-hash";
 if(entry?.file?.name!==expected.name||entry?.file?.size!==expected.bytes)return "name-or-size-mismatch";
 if(entry.role==="master"||entry.file.size>BROWSER_HASH_MAX)return "cli-only";
 if(typeof digest!=="string"||! /^[a-f0-9]{64}$/.test(digest))return "unverified";
 return digest===expected.sha256?"match":"hash-mismatch";
}
function makeReport(plan,metadata,review,identity=new Map()){
 const rows=(plan?.accepted||[]).map(x=>({id:x.id,role:x.role,name:x.file.name,bytes:x.file.size,metadata:metadata.get(x.id+":"+x.role)||null}));
 return {version:1,status:"local-review-only",publicationReady:false,scope:"browser metadata, local file identity and self-reported review only; no codec, rights, content or device certification",received:rows,rejected:plan?.rejected||[],review:SLOTS.map(s=>({id:s.id,checked:CHECKS.filter(([id])=>review.get(s.id)?.has(id)).map(([id])=>id)})).filter(s=>s.checked.length),technicalIdentity:rows.flatMap(r=>{const v=identity.get(r.id+":"+r.role);return v?[{id:r.id,role:r.role,state:v}]:[];})};
}
const api={SLOTS,ROLES,CHECKS,REHEARSAL_MODES,localAllowed,classify,planFiles,chapterPlan,checkMetadata,readTechnicalReport,compareIdentity,makeReport};
if(typeof module==="object"&&module.exports){module.exports=api;return;}
if(!root.document)return;
root.EarthMuseReview=api;
const doc=root.document,$=id=>doc.getElementById(id);
function start(){
 if(!localAllowed(root.location)){$("review-blocked").hidden=false;return;}
 $("review-app").hidden=false;
 let selected=SLOTS[0],filter="ALL",plan={accepted:[],rejected:[]},metadata=new Map(),review=new Map(),objectUrl=null,epoch=0,timeout=0;
 let technicalIndex=null,identity=new Map(),identityEpoch=0,reportEpoch=0,hashBusy=false,rehearsalMode="standard";
 const reason={unrecognized:"命名規則外",duplicate:"同じ枠の重複（両方保留）",size:"空または容量上限超過",type:"ファイル形式が不一致",metadata:"寸法を取得できない",duration:"24秒±0.5秒の範囲外","poster-dimensions":"ポスターの寸法・比率","video-dimensions":"動画の寸法",decode:"読み込み失敗・未対応形式"};
 function element(tag,content){const e=doc.createElement(tag);if(content!==undefined)e.textContent=content;return e;}
 function button(text,fn){const b=element("button",text);b.type="button";b.addEventListener("click",fn);return b;}
 function received(id,role){return plan.accepted.find(x=>x.id===id&&x.role===role);}
 function stopPreview(){epoch++;if(timeout){root.clearTimeout(timeout);timeout=0;}const host=$("review-media");for(const v of host.querySelectorAll("video")){v.pause();v.removeAttribute("src");v.load();}host.replaceChildren();if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}$("review-result").textContent="動画・画像を選ぶとここにプレビューが表示されます。";}
 function renderList(){
 const host=$("review-list");host.replaceChildren();
 for(const s of SLOTS.filter(s=>filter==="ALL"||s.type===filter)){
 const count=plan.accepted.filter(x=>x.id===s.id).length,b=button(String(s.number).padStart(2,"0")+" "+s.name+"｜"+s.label,()=>{stopPreview();selected=s;renderList();renderDetail();$("review-detail-title").focus();});
 b.className="slot";b.dataset.slot=s.id;b.setAttribute("aria-pressed",String(s===selected));b.append(element("small",count+" / "+ROLES.length+" ファイル"));host.append(b);
 }
 $("review-count").textContent=SLOTS.filter(s=>plan.accepted.some(x=>x.id===s.id)).length+" / 36 枠に受領ファイルあり（選択中のファイルのみ）";
 }
 const identityLabels={"not-in-report":"検査JSONに同じ枠がありません","no-hash":"検査JSONにハッシュがありません","name-or-size-mismatch":"名前・容量が不一致","cli-only":"原本・大容量はCLIで照合","unverified":"SHA-256未照合","match":"SHA-256一致（内容・権利の承認ではない）","hash-mismatch":"SHA-256不一致","error":"照合に失敗しました"};
 function identityKey(entry){return entry.id+":"+entry.role;}
 function currentIdentity(entry){const key=identityKey(entry);return identity.get(key)||compareIdentity(entry,technicalIndex?.get(key),null);}
 async function verifyIdentity(entry){
  if(hashBusy||!technicalIndex)return;
  const key=identityKey(entry),expected=technicalIndex.get(key),initial=compareIdentity(entry,expected,null);
  if(initial!=="unverified"){identity.set(key,initial);renderDetail();return;}
  const token=identityEpoch;hashBusy=true;
  $("review-technical-status").textContent="選んだファイルのSHA-256を端末内で計算中…";
  let result;
  try{
   const bytes=await entry.file.arrayBuffer(),hash=await root.crypto.subtle.digest("SHA-256",bytes);
   const digest=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");
   result=compareIdentity(entry,expected,digest);
  }catch{result="error";}
  hashBusy=false;
  if(token!==identityEpoch)return;
  identity.set(key,result);$("review-technical-status").textContent=entry.file.name+"： "+identityLabels[result];
  renderDetail();doc.querySelector('[data-identity-role="'+entry.role+'"]')?.focus({preventScroll:true});
 }
 async function loadTechnical(file){
  const ticket=++reportEpoch;identityEpoch++;technicalIndex=null;identity=new Map();
  if(!file){$("review-technical-status").textContent="検査JSON未選択。公開承認は行いません。";renderDetail();return;}
  $("review-technical-status").textContent="検査JSONを確認中…";renderDetail();
  let index=null;try{if(file.size<=TECH_REPORT_MAX)index=readTechnicalReport(await file.text());}catch{}
  if(ticket!==reportEpoch)return;
  technicalIndex=index;identityEpoch++;
  $("review-technical-status").textContent=index?"検査JSON "+index.size+"件を読込。ファイルごとにSHA-256を照合してください（未承認）。":"検査JSONの形式・容量・枠を確認してください。読込できませんでした。";
  renderDetail();
 }
 function renderRehearsal(){
  const chapters=chapterPlan(selected.key,plan,rehearsalMode),host=$("review-chapters");
  $("review-rehearsal-title").textContent=selected.name+"｜3章の上映確認";
  $("review-rehearsal-count").textContent=chapters.filter(c=>c.medium==="video").length+" / 3 章に動画候補あり。静止画や未受領の章は動画に数えません。";
  host.replaceChildren();
  for(const [i,c] of chapters.entries()){
   const b=button((i+1)+"｜"+c.slot.label,()=>{
    stopPreview();selected=c.slot;renderList();renderDetail();
    if(c.entry)preview(c.entry);else $("review-result").textContent="この章の選択条件に合う素材は未受領です。他の遺産の素材では代用しません。";
    $("review-chapters").querySelector('[data-chapter="'+c.slot.id+'"]')?.focus({preventScroll:true});
   });
   b.dataset.chapter=c.slot.id;b.setAttribute("aria-pressed",String(selected.id===c.slot.id));
   b.append(element("small",c.medium==="missing"?"該当素材なし":c.medium==="poster"?"静止画候補":byRole.get(c.role).label+"・動画候補"));
   host.append(b);
  }
  for(const b of doc.querySelectorAll("[data-rehearsal-mode]"))b.setAttribute("aria-pressed",String(b.dataset.rehearsalMode===rehearsalMode));
 }
 function renderDetail(){
 $("review-detail-title").textContent=String(selected.number).padStart(2,"0")+" "+selected.name+"｜"+selected.label;
 $("review-id").textContent=selected.id+(selected.prior?" ／ 既存台帳 "+selected.prior:"");
 $("review-prompt").href=selected.prompt;
 renderRehearsal();
 const host=$("review-roles");host.replaceChildren();
 for(const r of ROLES){const entry=received(selected.id,r.id),row=element("div");row.className="role";const label=element("div");label.append(element("strong",r.label),element("small",entry?entry.file.name+"（"+(entry.file.size/MB).toFixed(2)+" MB）":selected.id+"-"+r.suffixes[0]));row.append(label);row.append(element("span",entry?"受領候補":"未受領"));if(entry&&["1080p","720p","poster","silent"].includes(r.id)){const b=button("プレビュー",()=>preview(entry));b.dataset.preview=r.id;row.append(b);}
 if(entry&&technicalIndex){
  const group=element("div");group.className="identity-row";
  const result=element("span",identityLabels[currentIdentity(entry)]);result.dataset.identityStatus=r.id;group.append(result);
  if(compareIdentity(entry,technicalIndex.get(identityKey(entry)),null)==="unverified"){const b=button("SHA-256を照合",()=>verifyIdentity(entry));b.dataset.identityRole=r.id;group.append(b);}
  row.append(group);
 }
 host.append(row);}
 const c=$("review-checks");c.replaceChildren();for(const [id,label] of CHECKS){const row=element("label"),b=element("input");b.type="checkbox";b.checked=review.get(selected.id)?.has(id)||false;b.addEventListener("change",()=>{const set=review.get(selected.id)||new Set();if(b.checked)set.add(id);else set.delete(id);review.set(selected.id,set);});row.append(b,doc.createTextNode(" "+label));c.append(row);}
 }
 function preview(entry){
 stopPreview();const token=epoch,k=entry.id+":"+entry.role,host=$("review-media"),isImage=entry.role==="poster";
 const media=element(isImage?"img":"video");if(isImage)media.alt=selected.name+"の未承認生成ポスター";else{media.controls=true;media.muted=true;media.defaultMuted=true;media.playsInline=true;media.preload="metadata";media.setAttribute("aria-label",selected.name+"の未承認生成映像");}
 const finish=(m,result)=>{if(token!==epoch)return;if(timeout){root.clearTimeout(timeout);timeout=0;}metadata.set(k,{...m,ok:result.ok,reason:result.ok?null:result.reason});$("review-result").textContent=(result.ok?"寸法・時間の基本条件に一致":"基本確認：要確認（"+(reason[result.reason]||result.reason)+"）")+(m.width?" ／ "+m.width+"×"+m.height:"")+(Number.isFinite(m.duration)?" ／ "+m.duration.toFixed(2)+"秒":"")+"。内容・権利・公開承認は別途。";};
 media.addEventListener(isImage?"load":"loadedmetadata",()=>{const m={width:isImage?media.naturalWidth:media.videoWidth,height:isImage?media.naturalHeight:media.videoHeight};if(!isImage)m.duration=Number.isFinite(media.duration)?media.duration:null;finish(m,checkMetadata(entry.role,m));});
 media.addEventListener("error",()=>finish({},{ok:false,reason:"decode"}));
 try{objectUrl=URL.createObjectURL(entry.file);host.append(media);timeout=root.setTimeout(()=>finish({},{ok:false,reason:"decode"}),10000);media.src=objectUrl;}catch(e){finish({},{ok:false,reason:"decode"});}
 }
 function load(files){stopPreview();identityEpoch++;identity=new Map();metadata=new Map();review=new Map();plan=planFiles(Array.from(files))||{accepted:[],rejected:[{name:"選択全体",reason:"500ファイル以内で選び直してください"}]};
 $("review-intake").textContent="受領候補 "+plan.accepted.length+"件／保留 "+plan.rejected.length+"件。選び直すと今回の確認状態を初期化します。";
 const rejected=$("review-rejected");rejected.replaceChildren();for(const r of plan.rejected)rejected.append(element("li",r.name+"： "+(reason[r.reason]||r.reason)));renderList();renderDetail();}
 for(const b of doc.querySelectorAll("[data-rehearsal-mode]"))b.addEventListener("click",()=>{
  const mode=b.dataset.rehearsalMode;if(!REHEARSAL_MODES.includes(mode)||mode===rehearsalMode)return;
  stopPreview();rehearsalMode=mode;renderRehearsal();
 });
 $("review-theater-toggle").addEventListener("click",()=>{
  const expanded=$("review-theater").classList.toggle("is-expanded");
  $("review-theater-toggle").setAttribute("aria-pressed",String(expanded));
  $("review-theater-toggle").textContent=expanded?"通常サイズに戻す":"大画面で確認する";
 });
 $("review-files").addEventListener("change",e=>load(e.target.files));
 $("review-technical").addEventListener("change",e=>loadTechnical(e.target.files[0]));
 $("review-technical-clear").addEventListener("click",()=>{$("review-technical").value="";loadTechnical(null);});
 for(const b of doc.querySelectorAll("[data-filter]"))b.addEventListener("click",()=>{filter=b.dataset.filter;for(const x of doc.querySelectorAll("[data-filter]"))x.setAttribute("aria-pressed",String(x===b));renderList();});
 $("review-reset").addEventListener("click",()=>{$("review-files").value="";load([]);});
 $("review-export").addEventListener("click",()=>{const data=JSON.stringify(makeReport(plan,metadata,review,identity),null,2)+"\n",url=URL.createObjectURL(new Blob([data],{type:"application/json"})),a=element("a");a.href=url;a.download="sekaiisan-muse-review.json";doc.body.append(a);a.click();a.remove();root.setTimeout(()=>URL.revokeObjectURL(url),1000);});
 root.addEventListener("pagehide",stopPreview);
 doc.addEventListener("visibilitychange",()=>{if(doc.hidden)for(const v of $("review-media").querySelectorAll("video"))v.pause();});
 renderList();renderDetail();
}
if(doc.readyState==="loading")doc.addEventListener("DOMContentLoaded",start,{once:true});else start();
})(typeof window!=="undefined"?window:globalThis);
