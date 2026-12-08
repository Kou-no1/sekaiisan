/* Earth Flight quality utilities 1.10.0 */
(function(root){const m=(function qualityModule(){
 "use strict";
 const VERSION="1.10.0";
 function mapState(ready,failed){return ready?"ready":failed?"failed":"loading";}
 function galleryUrl(src,width){
   if(typeof src!=="string"||!/^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/[a-f0-9]\/[a-f0-9]{2}\/[^/]+\/1280px-[^/]+$/.test(src))return src;
   const w=[330,960,1280].find(w=>w>=width)||1280;
   return src.replace("/1280px-","/"+w+"px-");
 }
 function cardSources(src){
   if(typeof src!=="string")return "";
   const small=galleryUrl(src,330),large=galleryUrl(src,960);
   return small===large?"":small+" 330w, "+large+" 960w";
 }
 function legacyTarget(target){
   return !!target&&typeof target.closest==="function"&&!target.closest("dialog, #ef-root")&&!!target.closest("#panel, .mapwrap");
 }
 function canLateScene(context,sceneUrl){
   return context.mode==="flying"&&!context.paused&&!context.night&&context.photos&&context.phase==="view"&&context.src===sceneUrl;
 }
 function libraryLoader(urls,env){
   // Browser timer methods must be invoked with the Window receiver.
   const schedule=(fn,ms)=>env.schedule(fn,ms),clear=id=>env.clear(id);
   return new Promise((resolve,reject)=>{
     let index=0;
     function attempt(){
       if(env.loaded()){resolve();return;}
       if(index>=urls.length){reject(Error("map library unavailable"));return;}
       const script=env.create(urls[index++]);let settled=false,timer=0;
       const complete=ok=>{
         if(settled)return;settled=true;clear(timer);script.onload=script.onerror=null;
         if(ok&&env.loaded()){resolve();return;}
         script.remove();attempt();
       };
       script.onload=()=>complete(true);script.onerror=()=>complete(false);
       timer=schedule(()=>complete(false),env.timeout||7000);
       try{env.append(script);}catch(e){complete(false);}
     }
     attempt();
   });
 }
 return {VERSION,mapState,galleryUrl,cardSources,legacyTarget,canLateScene,libraryLoader};
})();if(typeof module==='object'&&module.exports)module.exports=m;else root.EarthQuality=m;})(typeof window!=='undefined'?window:globalThis);
