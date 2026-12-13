"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),ui=require("./learning-ui.js");
test("shared lesson navigation targets only the start and existing evidence form",()=>{
 const start={},writing={},doc={querySelector:s=>s==="main h2"?start:s==="[data-learning-export]"?{closest:()=>({querySelector:()=>writing})}:null};
 assert.equal(ui.targetFor(doc,"start"),start);assert.equal(ui.targetFor(doc,"writing"),writing);assert.equal(ui.targetFor(doc,"bad"),null);assert.equal(ui.targetFor({querySelector:()=>null},"writing"),null);
 assert.equal(ui.focusTarget(null),false);
 const calls=[],target={hasAttribute:()=>false,scrollIntoView:x=>calls.push(x),focus:x=>calls.push(x)};assert(ui.focusTarget(target));assert.equal(target.tabIndex,-1);assert.deepEqual(calls,[{block:"start",behavior:"instant"},{preventScroll:true}]);
});
test("all four standalone pages include shared navigation and both runtime assets are packaged",()=>{
 for(const page of ["civilization","architecture","culture","conservation"]){
  const html=fs.readFileSync(path.join(__dirname,page+".html"),"utf8");
  for(const part of ["data-learning-nav",'data-learning-jump="writing"',"data-learning-guide","data-learning-import-entry",'href="../index.html" target="_blank" rel="noopener noreferrer"',"learning-ui.js?rev=","learning-ui.css?rev="])assert(html.includes(part),page+" "+part);
 }
 const {FILES}=require("./package-release-preview.cjs");assert(FILES.includes("flight/learning-ui.js"));assert(FILES.includes("flight/learning-ui.css"));
});

test("copy text includes only nonempty visible active activity notes with labels, not old hidden inputs",()=>{
 assert.equal(ui.noteText([{label:"見えたこと",value:" 石 "},{label:"考え",value:"   "},{label:"次の問い",value:"水は？\nどう流れる？"}]),"見えたこと\n石\n\n次の問い\n水は？\nどう流れる？");
 const field=(label,value,hidden=false)=>({labels:[{textContent:label}],value,closest:()=>hidden?{}:null});
 const section={querySelectorAll:s=>{assert.equal(s,"textarea");return [field("観察","石"),field("非表示","PRIVATE_OLD",true),field("理由","")];}};
 assert.equal(ui.currentNotes({querySelector:s=>{assert.equal(s,"[data-learning-export]");return {closest:()=>section};}}),"観察\n石");
 assert.equal(ui.currentNotes({querySelector:()=>null}),"");
});
test("four learning pages expose explicit copy fallback and safe separate-tab return links",()=>{
 for(const page of ["civilization","architecture","culture","conservation"]){
  const html=fs.readFileSync(path.join(__dirname,page+".html"),"utf8");
  for(const part of ["data-learning-actions hidden","data-learning-copy>","data-learning-back>","data-learning-copy-status","data-learning-copy-text","readonly hidden"])assert(html.includes(part),page+" "+part);
  assert(!/<a(?: class="cv-back")? href="\.\.\/index\.html">/.test(html),page+" unsafe same-tab return");
 }
});
