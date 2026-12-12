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
function mount(doc){
 const nav=doc.querySelector("[data-learning-nav]");if(!nav)return;
 for(const button of nav.querySelectorAll("[data-learning-jump]")){
  const kind=button.dataset.learningJump;
  if(!targetFor(doc,kind))continue;
  button.hidden=false;
  button.addEventListener("click",()=>focusTarget(targetFor(doc,kind)));
 }
}
const lib={targetFor,focusTarget,mount};
if(typeof module==="object"&&module.exports)module.exports=lib;
else{root.EarthLearningUI=lib;if(root.document){if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",()=>mount(root.document),{once:true});else mount(root.document);}}
})(typeof window!=="undefined"?window:globalThis);
