/* Shared standalone lesson navigation. No new persistence, network requests or scoring. */
(function(root){
"use strict";
function targetFor(doc,kind){
 if(kind==="start")return doc.querySelector("main h2");
 if(kind!=="writing")return null;
 const button=doc.querySelector("[data-learning-export]");
 if(!button)return null;
 const section=button.closest("section");
 return section?.querySelector("h2,h3")||null;
}
function focusTarget(target){
 if(!target)return false;
 if(!target.hasAttribute("tabindex"))target.tabIndex=-1;
 target.scrollIntoView({block:"start",behavior:"instant"});target.focus({preventScroll:true});
 return true;
}
// Copy only the current activity's visible writing fields. No automatic saving.
function noteText(fields){
 return fields.filter(f=>typeof f.value==="string"&&f.value.trim()).map(f=>String(f.label||"発見").trim()+"\n"+f.value.trim()).join("\n\n");
}
function currentNotes(doc){
 const section=doc.querySelector("[data-learning-export]")?.closest("section");
 if(!section)return "";
 return noteText(Array.from(section.querySelectorAll("textarea")).filter(t=>!t.closest("[hidden]")).map(t=>({label:t.labels?.[0]?.textContent,value:t.value})));
}
function mountActions(doc){
 const panel=doc.querySelector("[data-learning-actions]");
 if(!panel)return;
 const copy=panel.querySelector("[data-learning-copy]"),back=panel.querySelector("[data-learning-back]"),status=panel.querySelector("[data-learning-copy-status]"),fallback=panel.querySelector("[data-learning-copy-text]");
 if(!copy||!back||!status||!fallback)return;
 panel.hidden=false;
 let generation=0;
 function clear(){
  generation++;fallback.hidden=true;fallback.value="";status.textContent="";
 }
 copy.addEventListener("click",async()=>{
  clear();const token=generation,text=currentNotes(doc);
  if(!text){status.textContent="表示中の発見メモがまだありません。先に発見を書こう。";return;}
  try{
   const clipboard=doc.defaultView?.navigator?.clipboard;
   if(!clipboard||typeof clipboard.writeText!=="function")throw Error("Clipboard unavailable");
   await clipboard.writeText(text);
   if(token===generation)status.textContent="表示中の発見メモをコピーしました。資料名や出典はTXT・JSONで持ち帰れます。";
  }catch(e){
   if(token!==generation)return;
   fallback.value=text;fallback.hidden=false;status.textContent="自動コピーできませんでした。下の文章を選択してコピーしてください。";fallback.focus();fallback.select();
  }
 });
 back.addEventListener("click",()=>{clear();focusTarget(targetFor(doc,"start"));});
 doc.addEventListener("input",e=>{if(e.target.matches?.("main textarea")&&!panel.contains(e.target))clear();});
 doc.addEventListener("click",e=>{if(e.target.closest?.("main button")&&!panel.contains(e.target))clear();});
 doc.defaultView?.addEventListener("pagehide",clear);
}
function mount(doc){
 const nav=doc.querySelector("[data-learning-nav]");if(!nav)return;
 mountActions(doc);
 for(const button of nav.querySelectorAll("[data-learning-jump]")){
  const kind=button.dataset.learningJump;
  if(!targetFor(doc,kind))continue;
  button.hidden=false;
  button.addEventListener("click",()=>focusTarget(targetFor(doc,kind)));
 }
}
const lib={targetFor,focusTarget,noteText,currentNotes,mount};
if(typeof module==="object"&&module.exports)module.exports=lib;
else{root.EarthLearningUI=lib;if(root.document){if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",()=>mount(root.document),{once:true});else mount(root.document);}}
})(typeof window!=="undefined"?window:globalThis);
