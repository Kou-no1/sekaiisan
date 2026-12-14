import {createModel,IDS} from "./model.mjs";
const $=id=>document.getElementById(id);
function start(){
 const model=createModel(window.EarthMuseum);
 let state=model.initial(),cut=true,outline=true,quality="standard",viewer=null,loading=false,sequence=0,disposed=false;
 const modeButtons=new Map(),predictionButtons=[];
 function button(label,action){const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",action);return b;}
 for(const id of IDS){const b=button(model.meta(id).label,()=>{state=model.transition(state,{type:"select",id});paintPrediction();update();});b.dataset.mode=id;modeButtons.set(id,b);$("modes").append(b);}
 function paintPrediction(){
  const m=model.meta(state.id);$("theme").textContent=m.label;$("question").textContent=m.prediction;
  $("predictions").replaceChildren();predictionButtons.length=0;
  m.options.forEach((label,value)=>{const b=button(label,()=>{state=model.transition(state,{type:"predict",value});update();});b.dataset.prediction=String(value);predictionButtons.push(b);$("predictions").append(b);});
 }
 function draw2d(){
  const canvas=$("section2d"),g=canvas.getContext("2d");if(!g)return;
  const {width:w,height:h}=canvas,pad=28,base=h-30,x=i=>pad+(w-2*pad)*i/80,y=v=>base-v*(base-24);
  const profile=model.profile(state.id,state.step),first=model.profile(state.id,0);
  const trace=arr=>{g.moveTo(x(0),y(arr[0]));for(let i=1;i<arr.length;i++)g.lineTo(x(i),y(arr[i]));};
  g.fillStyle="#e6eff3";g.fillRect(0,0,w,h);
  g.beginPath();trace(profile);g.lineTo(x(80),base);g.lineTo(x(0),base);g.closePath();g.fillStyle=state.id==="glacier"?"#9ca3a3":"#ad8b67";g.fill();
  if(state.id==="volcano"){
   const colors=["#d6a76b","#a96443","#e0b88a","#945949","#c58a5b"];
   for(let k=1;k<=state.step;k++){const hi=model.profile(state.id,k),lo=model.profile(state.id,k-1);g.beginPath();trace(hi);for(let i=80;i>=0;i--)g.lineTo(x(i),y(lo[i]));g.closePath();g.fillStyle=colors[k-1];g.fill();g.strokeStyle="#584132";g.lineWidth=1;g.stroke();}
  }else if(state.id==="river"){
   g.save();g.beginPath();trace(profile);g.lineTo(x(80),base);g.lineTo(x(0),base);g.closePath();g.clip();
   const colors=["#d3a46c","#a96947","#e1c293","#b5845f","#d9b48b","#98694f"];
   for(let i=0;i<9;i++){g.fillStyle=colors[i%colors.length];g.fillRect(pad,y((i+1)/9),w-2*pad,(base-24)/9+1);g.beginPath();g.moveTo(pad,y(i/9));g.lineTo(w-pad,y(i/9));g.strokeStyle="#674c3d";g.lineWidth=1;g.stroke();}g.restore();
  }
  g.beginPath();trace(profile);g.strokeStyle="#4b382b";g.lineWidth=4;g.stroke();
  if(outline&&state.step){g.beginPath();trace(first);g.strokeStyle="#fff";g.lineWidth=6;g.stroke();g.setLineDash([10,7]);g.strokeStyle="#173f61";g.lineWidth=3;g.stroke();g.setLineDash([]);}
  g.fillStyle="#344958";g.font="18px system-ui,sans-serif";g.textAlign="center";g.fillText("模式断面・縮尺なし",w/2,h-7);
  canvas.setAttribute("aria-label",model.meta(state.id).label+"、"+state.step+"回。"+model.describe(state));
 }
 function update(){
  const m=model.meta(state.id);
  for(const [id,b] of modeButtons)b.setAttribute("aria-pressed",String(state.id===id));
  predictionButtons.forEach((b,i)=>b.setAttribute("aria-pressed",String(state.prediction===i)));
  $("step").textContent=state.step+" / 5 回";$("progress").value=state.step;
  $("advance").textContent=m.action;$("advance").disabled=state.step>=5;$("undo").disabled=state.step===0;
  $("observation").textContent=model.describe(state);$("explanation").textContent=state.step?m.explanation:"まず操作して、はじめの形と比べよう。";
  $("source").href="../../index.html#"+m.site;
  $("outline").setAttribute("aria-pressed",String(outline));$("outline").textContent="はじめの断面："+(outline?"ON":"OFF");
  $("cut").setAttribute("aria-pressed",String(cut));$("cut").textContent="断面："+(cut?"ON":"OFF");
  $("quality").setAttribute("aria-pressed",String(quality==="low"));$("quality").textContent=quality==="low"?"軽量表示：ON":"軽量表示";
  $("legend").textContent=viewer&&!cut?"全体模型。初めの輪郭線は断面ONで確認できます。":"実線・色面＝現在の断面。点線＝はじめの断面（比較ON時）。";
  draw2d();
  if(viewer)try{viewer.setModel(model.mesh(state.id,state.step,{cut,segments:quality==="low"?40:80}),state.id,cut,outline&&state.step>0);}catch{show2d("3D模型の更新に失敗しました。2D図解を使えます。");}
 }
 function show2d(message="2D断面で学習できます。"){
  sequence++;loading=false;const old=viewer;viewer=null;old?.dispose();
  $("show3d").disabled=false;$("show3d").setAttribute("aria-pressed","false");$("show2d").setAttribute("aria-pressed","true");
  $("stage3d").hidden=true;$("section2d").hidden=false;$("view-controls").hidden=true;
  $("display-status").textContent=message;draw2d();$("legend").textContent="実線＝現在の断面。点線＝はじめの断面（比較ON時）。";
 }
 async function show3d(){
  if(disposed||loading||viewer)return;
  const token=++sequence;loading=true;$("show3d").disabled=true;$("display-status").textContent="3D模型を準備しています。";
  try{
   const {mountTerrain}=await import("./renderer.mjs");if(token!==sequence||disposed)return;
   $("stage3d").hidden=false;viewer=mountTerrain($("stage3d"),{onError:message=>show2d(message)});
   viewer.setQuality(quality);$("section2d").hidden=true;$("view-controls").hidden=false;
   $("show3d").setAttribute("aria-pressed","true");$("show2d").setAttribute("aria-pressed","false");
   $("display-status").textContent="3D模式模型。実地形や測量データではありません。";update();
  }catch{if(token===sequence&&!disposed)show2d("3Dを読み込めませんでした。2D断面で同じ学習を続けられます。");}
  finally{if(token===sequence){loading=false;$("show3d").disabled=false;}}
 }
 for(const id of ["advance","undo","reset"]){$(id).addEventListener("click",()=>{state=model.transition(state,{type:id});update();});}
 $("outline").addEventListener("click",()=>{outline=!outline;update();});
 $("cut").addEventListener("click",()=>{cut=!cut;update();});
 $("quality").addEventListener("click",()=>{quality=quality==="low"?"standard":"low";viewer?.setQuality(quality);update();});
 $("show2d").addEventListener("click",()=>show2d());$("show3d").addEventListener("click",show3d);
 for(const b of document.querySelectorAll("[data-view]"))b.addEventListener("click",()=>viewer?.changeView(b.dataset.view));
 window.addEventListener("pagehide",()=>{disposed=true;show2d();});
 window.addEventListener("pageshow",()=>{disposed=false;});
 paintPrediction();$("app").hidden=false;update();
}
function boot(){try{start();}catch{$("app").hidden=true;$("fatal").hidden=false;}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
