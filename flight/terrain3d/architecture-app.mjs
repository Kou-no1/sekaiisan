import {createArchitectureModel,IDS} from "./architecture-model.mjs";
const $=id=>document.getElementById(id);
const notesText={
 giza:"同じ高さの四角い段を積み、底面と横の輪郭を比較する。段数・幅は学習用の値で、実物の石の数・工法・強度ではありません。",
 himeji:"木・漆喰・屋根の役割を表した一般化した模型です。正面の壁は観察用に省略。実際の天守の部材配置・厚さ・寸法・分解手順ではありません。",
 machu:"段々の土地と独立した水の数え方の模型。雨1回＝3個、出口あり＝2個ずつ出るという仮定です。水の通る経路や現地の排水量・雨量を再現していません。青い立方体は残った水の数です。"
};
function start(){
 const model=createArchitectureModel(window.EarthArchitecture),states=new Map(IDS.map(id=>[id,model.initial(id)])),notes=new Map(IDS.map(id=>[id,""]));
 let current=IDS.includes(new URLSearchParams(location.search).get("site"))?new URLSearchParams(location.search).get("site"):"giza";
 let viewer=null,loading=false,sequence=0,disposed=false,quality="standard",checked=false;
 const siteButtons=new Map(),actions=[],answerButtons=[],partButtons=[];
 const state=()=>states.get(current),site=()=>model.site(current);
 function makeButton(text,fn){const b=document.createElement("button");b.type="button";b.textContent=text;b.addEventListener("click",fn);return b;}
 function set(a){states.set(current,model.transition(state(),a));if(a.type!=="part")checked=false;update();}
 for(const id of IDS){const b=makeButton(model.site(id).name,()=>{if(current===id)return;current=id;checked=false;build();update();});b.dataset.site=id;siteButtons.set(id,b);$("sites").append(b);}
 function build(){
  const s=site();$("site-name").textContent=s.name+"｜"+s.theme;$("intro").textContent=s.intro;$("question").textContent=s.question;$("model-note").textContent=notesText[current];
  $("source").href=s.source;$("globe").href="../../index.html#"+s.key;$("worksheet").href=current==="himeji"?"../pack/himeji-evidence.html":"../pack/stone-land.html";
  $("notes").value=notes.get(current);
  $("answers").replaceChildren();answerButtons.length=0;
  s.choices.forEach((label,value)=>{const b=makeButton(label,()=>set({type:"answer",value}));b.dataset.answer=String(value);answerButtons.push(b);$("answers").append(b);});
  $("parts").replaceChildren();partButtons.length=0;
  s.parts.forEach(([id,label])=>{const b=makeButton(label,()=>set({type:"part",id}));b.dataset.part=id;partButtons.push(b);$("parts").append(b);});
  $("controls").replaceChildren();actions.length=0;
  function add(id,label,action,status=()=>({})){
   const b=makeButton(label,()=>set(action));b.dataset.action=id;actions.push({b,label,status});$("controls").append(b);
  }
  if(current==="giza"){
   add("plus","1段ふやす",{type:"level",delta:1},s=>({disabled:s.levels===5}));
   add("minus","1段へらす",{type:"level",delta:-1},s=>({disabled:s.levels===1}));
   add("taper","上ほど細くする",{type:"shape",mode:"taper"},s=>({pressed:s.mode==="taper"}));
   add("straight","同じ幅にする",{type:"shape",mode:"straight"},s=>({pressed:s.mode==="straight"}));
  }else if(current==="himeji"){
   add("explode","部位を離して見る",{type:"explode"},s=>({pressed:s.exploded,text:s.exploded?"組み合わせて見る":"部位を離して見る"}));
   for(const [id,label] of s.parts)add("layer-"+id,label+"の表示",{type:"layer",id},s=>({pressed:s.layers.includes(id)}));
  }else{
   add("rain","雨を1回ふらせる",{type:"rain"},s=>({disabled:s.rain>=3}));
   add("dry","雨を0回にもどす",{type:"dry"},s=>({disabled:s.rain===0}));
   add("open","出口あり",{type:"outlet",value:true},s=>({pressed:s.outlet}));
   add("closed","出口なし",{type:"outlet",value:false},s=>({pressed:!s.outlet}));
  }
  add("reset","模型をはじめに戻す",{type:"reset"});
 }
 function draw2d(s,parts){
  const canvas=$("section2d"),g=canvas.getContext("2d");canvas.setAttribute("aria-label",site().name+"の説明用模式図。"+model.description(s));
  if(!g)return;
  const w=canvas.width,h=canvas.height;g.fillStyle="#e6eff3";g.fillRect(0,0,w,h);
  const scale=180,base=h-45,x=v=>w/2+v*scale,y=v=>base-v*scale;
  // Front projection for shape and material tasks. Water counts are separately visible as HTML.
  const list=parts.filter(p=>!p.id.startsWith("water-")&&p.id!=="tray"&&p.id!=="outlet").sort((a,b)=>a.center[2]-b.center[2]);
  if(current==="machu"){
   for(const p of list){const [cx,cy]=p.center,[pw,ph]=p.size;g.fillStyle="#"+p.color.toString(16).padStart(6,"0");g.fillRect(x(cx-pw/2),y(cy+ph/2),pw*scale,ph*scale);g.strokeStyle=s.part===p.part?"#16394b":"#6e685a";g.lineWidth=s.part===p.part?4:1.5;g.strokeRect(x(cx-pw/2),y(cy+ph/2),pw*scale,ph*scale);}
  }else for(const p of list){
   const [cx,cy]=p.center,[pw,ph]=p.size;g.beginPath();
   if(p.kind==="gable"){g.moveTo(x(cx-pw/2),y(cy-ph/2));g.lineTo(x(cx),y(cy+ph/2));g.lineTo(x(cx+pw/2),y(cy-ph/2));g.closePath();}
   else g.rect(x(cx-pw/2),y(cy+ph/2),pw*scale,ph*scale);
   g.fillStyle="#"+p.color.toString(16).padStart(6,"0");g.fill();g.strokeStyle=s.part===p.part?"#16394b":"#655b4f";g.lineWidth=s.part===p.part?4:1.4;g.stroke();
  }
  g.fillStyle="#324b59";g.font="19px system-ui,sans-serif";g.textAlign="center";g.fillText("正面の説明用模型・実寸ではない",w/2,h-12);
 }
 function update(){
  const s=state(),data=model.facts(s),parts=model.parts(s);
  for(const [id,b] of siteButtons)b.setAttribute("aria-pressed",String(id===current));
  answerButtons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===s.answer)));
  for(const {b,label,status} of actions){const v=status(s);b.disabled=!!v.disabled;b.textContent=v.text||label;if(typeof v.pressed==="boolean")b.setAttribute("aria-pressed",String(v.pressed));}
  $("result").textContent=model.description(s);
  $("water-counts").replaceChildren();$("water-counts").hidden=current!=="machu";
  if(current==="machu")for(const [key,label] of [["input","入った水"],["output","出た水"],["remaining","残った水"]]){
   const card=document.createElement("div"),text=document.createElement("strong"),dots=document.createElement("div");
   text.textContent=label+"："+data[key]+"個";card.dataset.count=key;card.append(text);dots.className="arch-dots";dots.setAttribute("aria-hidden","true");
   for(let i=0;i<9;i++){const dot=document.createElement("span");if(i<data[key])dot.className="filled";dots.append(dot);}
   card.append(dots);$("water-counts").append(card);
  }
  partButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.part===s.part)));
  const selected=site().parts.find(p=>p[0]===s.part);
  $("part-detail").textContent=selected?selected[1]+"｜"+selected[2]:"部位または資料を選ぶと、説明が読めます。";
  if(selected&&current==="giza"&&s.part!=="shape")$("part-detail").textContent+="（この項目は資料の説明のみで、模型に内部は追加しません。）";
  if(selected&&current==="himeji"&&!s.layers.includes(s.part))$("part-detail").textContent+="（現在は模型で非表示。）";
  $("feedback").hidden=!checked;
  $("feedback").textContent=!checked?"":(s.answer===null?"まだ予想を選んでいません。":s.answer===site().correct?"予想が資料と一致しました。":"予想と資料を比べ直そう。")+" "+site().explain;
  $("quality").setAttribute("aria-pressed",String(quality==="low"));$("quality").textContent=quality==="low"?"軽量表示：ON":"軽量表示";
  draw2d(s,parts);
  if(viewer)try{viewer.setParts(parts,s.part);}catch{show2d("3D模型の更新に失敗しました。2D図解を使えます。");}
 }
 function show2d(message="2D図解で学習できます。"){
  sequence++;loading=false;const old=viewer;viewer=null;old?.dispose();
  $("stage3d").hidden=true;$("section2d").hidden=false;$("view-controls").hidden=true;$("show3d").disabled=false;
  $("show3d").setAttribute("aria-pressed","false");$("show2d").setAttribute("aria-pressed","true");$("display-status").textContent=message;
  draw2d(state(),model.parts(state()));
 }
 async function show3d(){
  if(disposed||loading||viewer)return;
  const token=++sequence;loading=true;$("show3d").disabled=true;$("display-status").textContent="3D模型を準備しています。";
  try{
   const {mountTerrain}=await import("./renderer.mjs");if(token!==sequence||disposed)return;
   $("stage3d").hidden=false;viewer=mountTerrain($("stage3d"),{ariaLabel:"建築の説明用3D模型。矢印キーで視点を変え、プラスとマイナスで拡大縮小。部位は下のボタンでも選べます。",onError:message=>show2d(message),onPart:id=>set({type:"part",id})});
   viewer.setQuality(quality);$("section2d").hidden=true;$("view-controls").hidden=false;$("show3d").setAttribute("aria-pressed","true");$("show2d").setAttribute("aria-pressed","false");
   $("display-status").textContent="3D説明用模型。実物の再現ではありません。";update();
  }catch{if(token===sequence&&!disposed)show2d("3Dを読み込めませんでした。2D図解で同じ学習を続けられます。");}
  finally{if(token===sequence){loading=false;$("show3d").disabled=false;}}
 }
 $("notes").addEventListener("input",()=>notes.set(current,$("notes").value));
 $("check").addEventListener("click",()=>{checked=true;update();});
 $("quality").addEventListener("click",()=>{quality=quality==="low"?"standard":"low";viewer?.setQuality(quality);update();});
 $("show2d").addEventListener("click",()=>show2d());$("show3d").addEventListener("click",show3d);
 for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",()=>viewer?.changeView(b.dataset.view));
 window.addEventListener("pagehide",()=>{disposed=true;show2d();});window.addEventListener("pageshow",()=>{disposed=false;});
 build();$("app").hidden=false;update();
}
function boot(){try{start();}catch{$("app").hidden=true;$("fatal").hidden=false;}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
