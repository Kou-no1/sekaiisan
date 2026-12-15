/* Earth Cinema 1.15.0 — licensed documentary video; no generated video. */
(function(root){const lib=(function filmModule(){
 "use strict";
 const VERSION="1.15.0";
 const data=[
  ["fuji","富士山の空撮","Fuji_aerial_stabilized_video.webm","4/4f","Nesnad / Hike395（安定化処理）","by-sa/3.0",33,1920,1080,1080,"実写・空撮","飛行機から見える富士山。山の輪郭と雲の位置の変化を観察しよう。",24000],
  ["w-303","イグアスの滝｜悪魔ののど笛","Iguazu_Falls,_Garganta_del_Diablo.webm","2/25","Arian Zwegers","by/2.0",32.936,1280,720,720,"実写・現地映像","激しく流れ落ちる水と立ちのぼる水しぶきを観察しよう。",24000],
  ["w-308","ヨセミテ｜ハーフドームの夕景","Sunset_on_Halfdome_timelapse_Yosemite_CA_2023-07-15_20-11-06_1.webm","4/4c","G. Edward Johnson","by/4.0",11.111,3840,2160,1080,"実写・タイムラプス","夕日の影が岩壁を移動する様子を見よう。空を流れるのは山火事の煙だよ。時間を短くした映像です。",14000],
  ["w-75","グランドキャニオン｜雲と光の変化","Grand_Canyon_National_Park_timelapse_from_Yaki_Point.webm","5/5d","Grand Canyon National Park Service","by/2.0",45,1280,720,720,"実写・タイムラプス","ヤキ・ポイントから見た谷。雲の動きと谷の明暗に注目しよう。約20分の景色を45秒に短くした映像です。",30000]
 ];
 const FILMS=Object.freeze(Object.fromEntries(data.map(([key,title,file,hash,author,license,duration,width,height,high,kind,caption,viewMs])=>{
  const f=encodeURIComponent(file),root="https://upload.wikimedia.org/wikipedia/commons/",dir=root+"transcoded/"+hash+"/"+f+"/"+f;
  return [key,Object.freeze({key,title,file,author,license:"CC "+license.replace("/"," ").toUpperCase(),licenseUrl:"https://creativecommons.org/licenses/"+license+"/",source:"https://commons.wikimedia.org/wiki/File:"+f,original:root+hash+"/"+f,duration,width,height,high,kind,caption,viewMs,sources:Object.freeze({standard:dir+".480p.vp9.webm",high:dir+"."+high+"p.vp9.webm"})})];
 })));
 const FEATURE_KEYS=Object.freeze(["fuji","w-303","w-308"]),KEYS=Object.freeze([...FEATURE_KEYS,"w-75"]),MODES=Object.freeze(["standard","high","off"]);
 const modeLabel=m=>m==="high"?"映像：高画質":m==="standard"?"映像：標準":"映像：OFF";
 function nextMode(m){return MODES[(MODES.indexOf(m)+1)%MODES.length];}
 function filmFor(key,context={}){
  if(!context.photos||context.gentle||context.night||!["standard","high"].includes(context.quality))return null;
  return FILMS[key]||null;
 }
 function viewDuration(key,context){return filmFor(key,context)?.viewMs||14000;}
 function canShow(current,requested){return !!current&&!!requested&&current.key===requested.key&&current.quality===requested.quality;}
 // Keep the photo or map underneath until the current video has a drawable frame.
 function mount(host,api={}){
  let current=null,generation=0,timeout=0;
  function clearTimer(){if(timeout){window.clearTimeout(timeout);timeout=0;}}
  function visual(on,clip){host.classList.toggle("is-playing",on);api.visual?.(on,clip);}
  function valid(c){return current===c&&c.generation===generation&&!c.failed;}
  function clearFrame(c){
   if(!c)return;
   c.frameVersion++;
   if(c.frameId!==null){try{if(c.frameKind==="video")c.video.cancelVideoFrameCallback?.(c.frameId);else window.cancelAnimationFrame(c.frameId);}catch(e){}}
   c.frameId=null;c.frameKind="";
  }
  function awaitFrame(c){
   if(!valid(c)||!c.wanted||!c.playing||c.visible||c.frameId!==null)return;
   const version=++c.frameVersion;
   const reveal=()=>{
    if(!valid(c)||!c.wanted||!c.playing||c.frameVersion!==version)return;
    c.frameId=null;c.frameKind="";
    if(c.video.readyState<2||!c.video.videoWidth||!c.video.videoHeight){awaitFrame(c);return;}
    clearTimer();c.visible=true;visual(true,c.clip);
   };
   if(c.frameAPI){try{c.frameKind="video";c.frameId=c.video.requestVideoFrameCallback(reveal);return;}catch(e){c.frameAPI=false;}}
   c.frameKind="animation";c.frameId=window.requestAnimationFrame(reveal);
  }
  function reset(){
   generation++;clearTimer();const c=current;current=null;host.hidden=true;visual(false,c?.clip);
   if(c){clearFrame(c);c.playRequest++;c.wanted=false;try{c.video.pause();c.video.removeAttribute("src");c.video.load();}catch(e){}}
   host.replaceChildren();
  }
  function fail(c,reason){
   if(!valid(c))return;
   clearTimer();clearFrame(c);c.playRequest++;c.failed=true;c.wanted=false;c.playing=false;
   try{c.video.pause();c.video.removeAttribute("src");c.video.load();}catch(e){}
   host.hidden=true;visual(false,c.clip);api.fallback?.(c.clip,reason);
  }
  function prepare(clip,quality){
   if(!clip||!clip.sources?.[quality]){reset();return false;}
   if(canShow(current,{key:clip.key,quality}))return !current.failed;
   reset();
   const v=document.createElement("video");
   const c={key:clip.key,quality,clip,video:v,generation,failed:false,wanted:false,playing:false,visible:false,ended:false,playRequest:0,frameId:null,frameKind:"",frameVersion:0,frameAPI:typeof v.requestVideoFrameCallback==="function"};
   current=c;
   v.muted=true;v.defaultMuted=true;v.playsInline=true;v.preload="auto";v.loop=false;
   v.setAttribute("muted","");v.setAttribute("playsinline","");v.setAttribute("aria-label",clip.title+"（"+clip.kind+"、音声なし）");
   if(!v.canPlayType("video/webm")){fail(c,"unsupported");return false;}
   v.addEventListener("playing",()=>{
    if(!valid(c))return;
    if(!c.wanted){v.pause();return;}
    c.playing=true;if(c.visible)clearTimer();else awaitFrame(c);
   });
   v.addEventListener("error",()=>{if(valid(c))fail(c,"network");});
   v.addEventListener("waiting",()=>{if(valid(c)&&c.wanted){c.playing=false;clearFrame(c);clearTimer();timeout=window.setTimeout(()=>fail(c,"buffering"),6000);}});
   v.addEventListener("ended",()=>{if(valid(c)){clearTimer();clearFrame(c);c.playRequest++;c.ended=true;c.wanted=false;c.playing=false;}});
   host.replaceChildren(v);host.hidden=false;
   v.src=clip.sources[quality];try{v.load();}catch(e){fail(c,"load");}
   return !c.failed;
  }
  function play(){
   const c=current;if(!c||c.failed)return false;if(c.ended||c.wanted)return true;
   const request=++c.playRequest;c.wanted=true;clearTimer();timeout=window.setTimeout(()=>fail(c,"timeout"),6000);
   try{const result=c.video.play();if(result?.catch)result.catch(()=>{if(valid(c)&&c.playRequest===request&&c.wanted&&!c.ended)fail(c,"autoplay");});}
   catch(e){fail(c,"autoplay");return false;}
   return true;
  }
  function pause(){clearTimer();if(current&&!current.failed){clearFrame(current);current.playRequest++;current.wanted=false;current.playing=false;try{current.video.pause();}catch(e){}}}
  return {prepare,play,pause,reset,active:()=>!!current?.visible&&!current.failed,state:()=>current?current.failed?"failed":current.ended?"ended":current.visible?"visible":"loading":"idle"};
 }
 return {VERSION,FILMS,KEYS,FEATURE_KEYS,MODES,modeLabel,nextMode,filmFor,viewDuration,canShow,mount};
})();if(typeof module==='object'&&module.exports)module.exports=lib;else root.EarthCinema=lib;})(typeof window!=='undefined'?window:globalThis);
