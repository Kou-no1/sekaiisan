import {createComparison} from "./comparison-model.mjs";
const $=id=>document.getElementById(id),slots=["a","b"];
const defaultView=()=>({yaw:.72,pitch:.48,zoom:1});
function start(){
 const model=createComparison(window.EarthMuseum),notes=new Map(model.courses.map(c=>[c.id,{prediction:"",notes:""}]));
 let state=model.initial(),view=defaultView(),viewers=[],loading=false,sequence=0,disposed=false,revealed=false;
 const courseButtons=[],stepButtons=[];
 function button(text,fn){const b=document.createElement("button");b.type="button";b.textContent=text;b.addEventListener("click",fn);return b;}
 function set(action){
  const next=model.transition(state,action);if(next===state)return;
  const changed=next.course!==state.course;state=next;
  if(changed){$("prediction").value=notes.get(state.course).prediction;$("notes").value=notes.get(state.course).notes;revealed=false;}
  update();
 }
 for(const c of model.courses){const b=button(c.label,()=>{if(c.id!==state.course)set({type:"course",id:c.id});});b.dataset.course=c.id;courseButtons.push(b);$(c.kind==="cross"?"cross-courses":"before-courses").append(b);}
 for(let n=0;n<=5;n++){const b=button(n+"回",()=>set({type:"step",value:n}));b.dataset.step=String(n);stepButtons.push(b);$("steps").append(b);}
 for(const key of ["prediction","notes"])$(key).addEventListener("input",()=>{notes.get(state.course)[key]=$(key).value;});
 function draw(slot,p){
  const canvas=$("canvas-"+slot),g=canvas.getContext("2d");canvas.setAttribute("aria-label",p.label+" "+p.title+"、"+p.step+"回。"+p.description);
  if(!g)return;
  const w=canvas.width,h=canvas.height,left=32,right=w-32,bottom=h-36,top=25,x=i=>left+(right-left)*i/80,y=v=>bottom-v*(bottom-top);
  const trace=arr=>{g.moveTo(x(0),y(arr[0]));for(let i=1;i<arr.length;i++)g.lineTo(x(i),y(arr[i]));};
  g.fillStyle="#e6eff3";g.fillRect(0,0,w,h);
  g.strokeStyle="#b5c6ce";g.lineWidth=1;g.setLineDash([3,5]);for(const level of [.25,.5,.75,1]){g.beginPath();g.moveTo(left,y(level));g.lineTo(right,y(level));g.stroke();}g.setLineDash([]);
  g.beginPath();trace(p.profile);g.lineTo(right,bottom);g.lineTo(left,bottom);g.closePath();g.fillStyle=p.id==="volcano"?"#b7976c":p.id==="river"?"#c4a280":"#99a3a3";g.fill();
  g.beginPath();trace(p.profile);g.lineWidth=3.5;g.strokeStyle="#473f36";g.stroke();
  if(state.outline&&p.step){g.beginPath();trace(p.initial);g.lineWidth=5;g.strokeStyle="#fff";g.stroke();g.setLineDash([8,6]);g.lineWidth=2.5;g.strokeStyle="#173f61";g.stroke();g.setLineDash([]);}
  g.fillStyle="#344958";g.font="15px system-ui,sans-serif";g.textAlign="center";g.fillText("模型の中央",w/2,h-12);g.beginPath();g.moveTo(w/2,bottom);g.lineTo(w/2,bottom+5);g.stroke();
 }
 function syncFrom(i,next){
  if(viewers.length!==2)return;
  view={...next};
  viewers[1-i].setView(view);
  view=viewers[1-i].getView();
  viewers[i].setView(view);
  syncCameraLabels();
 }
 function syncCameraLabels(){
  if(viewers.length!==2)return;
  slots.forEach((key,i)=>{$("stage-"+key).dataset.camera=JSON.stringify(viewers[i].getView());});
 }
 function update(){
  const c=model.course(state.course),panels=model.panels(state);
  for(const b of courseButtons)b.setAttribute("aria-pressed",String(b.dataset.course===state.course));
  for(const b of stepButtons)b.setAttribute("aria-pressed",String(Number(b.dataset.step)===state.step));
  $("question").textContent=c.question;
  const tasks={
   "build-carve":["geology-process.html","大地はどう変わる？","物質が加わる場所と削られる場所を、断面に印を付けて説明しよう。"],
   "water-ice":["geology-observation.html","谷のかたちを比べよう","谷底と側面をそれぞれなぞり、形の違いを説明しよう。"],
   "mountain-valley":["geology-process.html","大地はどう変わる？","山と谷の変化を比べ、物質が加わる場合と削られる場合を考えよう。"],
   "before-volcano":["geology-process.html","大地はどう変わる？","0回と5回の輪郭を描き、変化した場所を示そう。"],
   "before-river":["geology-experiment.html","地形実験の紙教材","0回と5回の谷底を比べ、変化した場所を記録しよう。"],
   "before-glacier":["geology-observation.html","谷のかたちを比べよう","0回と5回の谷底と側面を比べ、変化を説明しよう。"]
  };
  const [file,title,task]=tasks[c.id];
  $("paper-task").textContent=task+" 模型だけでは実際の寸法や年代は分かりません。";
  $("paper-recommended").href="../pack/"+file;
  $("paper-recommended").textContent="おすすめ："+title+"（別タブ）";
  $("condition").textContent=c.kind==="before"?"Aは0回に固定。Bだけを変化させる。同じ模型の前後を比較します。":"AとBを同じ操作回数で変化させる。異なる作用の現実の速度や年代が同じという意味ではありません。";
  $("step").textContent=state.step+" / 5 回";$("progress").value=state.step;$("advance").disabled=state.step===5;$("undo").disabled=state.step===0;
  for(const [id,flag,label] of [["cut",state.cut,"断面"],["outline",state.outline,"はじめの輪郭"],["quality",state.quality==="low","軽量表示"]]){$(id).setAttribute("aria-pressed",String(flag));$(id).textContent=label+"："+(flag?"ON":"OFF");}
  $("legend").textContent=viewers.length===2&&!state.cut?"全体模型。同じ視点・拡大率。最初の輪郭線は断面ONで表示。":"実線・色面＝現在の断面、点線＝最初の断面（比較ON時）。同じ模型座標で比較。";
  for(let i=0;i<2;i++){
   const p=panels[i],slot=slots[i];
   $("title-"+slot).textContent=p.label;$("stage-label-"+slot).textContent=p.title+"｜"+p.step+"回";
   $("facts-"+slot).textContent="模型内の中央の高さ："+p.centerStart+" → "+p.center+"（任意の0〜100目盛。実測値ではない）";
   $("observation-"+slot).textContent=p.description;
   const host=$("sources-"+slot);
   if(host.dataset.site!==p.site){host.dataset.site=p.site;host.replaceChildren();const link=document.createElement("a");link.href="../../index.html#"+p.site;link.textContent="実際の遺産を見る（別タブ）";link.target="_blank";link.rel="noopener noreferrer";host.append(link);for(const [label,url] of p.sources){const a=document.createElement("a");a.href=url;a.textContent=label+"（別タブ）";a.target="_blank";a.rel="noopener noreferrer";host.append(a);}}
   draw(slot,p);
  }
  $("reveal").setAttribute("aria-expanded",String(revealed));$("reveal").textContent=revealed?"資料の説明を閉じる":"資料の説明を読む";$("explanation").hidden=!revealed;$("explanation").textContent=revealed?c.explanation:"";
  if(viewers.length===2)try{const meshes=model.meshes(state);viewers.forEach((v,i)=>{v.setQuality(state.quality);v.setModel(meshes[i],panels[i].id,state.cut,state.outline&&panels[i].step>0);});syncCameraLabels();}catch{show2d("3D比較の更新に失敗しました。両方の2D断面に戻ります。");}
 }
 function show2d(message="両方の2D断面で比較できます。"){
  sequence++;loading=false;const old=viewers;viewers=[];old.forEach(v=>v.dispose());
  for(const slot of slots){$("stage-"+slot).hidden=true;delete $("stage-"+slot).dataset.camera;$("canvas-"+slot).hidden=false;}
  $("view-controls").hidden=true;$("show3d").disabled=false;$("show3d").setAttribute("aria-pressed","false");$("show2d").setAttribute("aria-pressed","true");$("display-status").textContent=message;update();
 }
 async function show3d(){
  if(disposed||loading||viewers.length)return;
  const token=++sequence;loading=true;$("show3d").disabled=true;$("display-status").textContent="ふたつの模型を準備しています。";
  try{
   const {mountTerrain}=await import("./renderer.mjs");if(token!==sequence||disposed)return;
   for(let i=0;i<2;i++){const slot=slots[i];$("stage-"+slot).hidden=false;
    const v=mountTerrain($("stage-"+slot),{comparison:true,ariaLabel:(i===0?"A":"B")+"の3D模式模型。両方の視点が連動します。矢印キーで視点、プラスとマイナスで拡大縮小。",onView:next=>syncFrom(i,next),onError:()=>{if(token===sequence)show2d("3D描画が利用できなくなりました。両方の2D断面で続けられます。");}});
    viewers.push(v);v.setView(view);
   }
   for(const slot of slots)$("canvas-"+slot).hidden=true;
   $("view-controls").hidden=false;$("show3d").setAttribute("aria-pressed","true");$("show2d").setAttribute("aria-pressed","false");$("display-status").textContent="3D比較：視点を連動しています。実測地形ではありません。";update();
  }catch{if(token===sequence&&!disposed)show2d("3Dを読み込めませんでした。両方の2D断面で学習できます。");}
  finally{if(token===sequence){loading=false;$("show3d").disabled=false;}}
 }
 for(const id of ["advance","undo","cut","outline","quality"])$(id).addEventListener("click",()=>set({type:id}));
 function preparePrint(){
  const c=model.course(state.course),record=notes.get(state.course),host=$("print-record");
  host.replaceChildren();
  function add(tag,value){const e=document.createElement(tag);e.textContent=value;host.append(e);}
  add("h1","3D地形比較・観察記録");
  add("h2",c.label+"｜操作 "+state.step+" / 5 回");
  add("p","模式模型・実測値ではありません。操作回数は実際の年月ではありません。");
  add("p","問い："+c.question);
  for(const [i,p] of model.panels(state).entries()){
   add("h3",p.label+" "+p.title+"｜"+p.step+"回");
   const canvas=document.createElement("canvas"),source=$("canvas-"+slots[i]);canvas.width=source.width;canvas.height=source.height;canvas.getContext("2d")?.drawImage(source,0,0);host.append(canvas);
   add("p","模型中央の高さ："+p.centerStart+" → "+p.center+"（任意目盛）");
   for(const [label,url] of p.sources)add("p",label+" "+url);
  }
  add("h3","予想");add("p",record.prediction.trim()||"（未記入）");
  add("h3","観察・考察");add("p",record.notes.trim()||"（未記入）");
  add("p","🌱まなびたね / manabitane.jp");
  host.hidden=false;
 }
 window.addEventListener("beforeprint",preparePrint);
 window.addEventListener("afterprint",()=>{$("print-record").hidden=true;$("print-record").replaceChildren();});
 $("print-notes").addEventListener("click",()=>{preparePrint();window.print();});
 $("export-notes").addEventListener("click",()=>{
  const c=model.course(state.course),panels=model.panels(state),record=notes.get(state.course);
  const lines=["まなびたね｜3D地形比較・観察記録",c.label,"操作回数："+state.step+" / 5","模式模型・実測値ではありません。操作回数は実際の年月ではありません。","問い："+c.question,...panels.flatMap(p=>[p.label+" "+p.title+"｜"+p.step+"回","模型中央の高さ："+p.centerStart+" → "+p.center+"（任意目盛）",...p.sources.map(([label,url])=>label+" "+url)]),"予想："+(record.prediction.trim()||"（未記入）"),"観察・考察："+(record.notes.trim()||"（未記入）")];
  const url=URL.createObjectURL(new Blob([lines.join("\n")+"\n"],{type:"text/plain;charset=utf-8"})),a=document.createElement("a");
  a.href=url;a.download="terrain-observation.txt";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  $("export-status").textContent="観察記録の保存を開始しました。";
 });
 $("reset").addEventListener("click",()=>set({type:"step",value:0}));
 $("reveal").addEventListener("click",()=>{revealed=!revealed;update();});
 $("show2d").addEventListener("click",()=>show2d());$("show3d").addEventListener("click",show3d);
 for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",()=>viewers[0]?.changeView(b.dataset.view));
 window.addEventListener("pagehide",()=>{disposed=true;show2d();});window.addEventListener("pageshow",()=>{disposed=false;});
 $("app").hidden=false;update();
}
function boot(){try{start();}catch{$("app").hidden=true;$("fatal").hidden=false;}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
