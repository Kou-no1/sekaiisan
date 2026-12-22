"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),museum=require("../museum.js");
test("six comparison courses preserve canonical order, 81 points and the before/after anchor",async()=>{
 const {createComparison}=await import("./comparison-model.mjs"),m=createComparison(museum);
 assert.equal(m.courses.length,6);assert.equal(new Set(m.courses.map(c=>c.id)).size,6);
 for(const c of m.courses){
  if(c.kind==="cross"){const original=museum.geologyCross(c.id);assert.equal(c.question,original.question);assert.equal(c.explanation,original.answer);assert.deepEqual(c.models.map(id=>museum.geologyModel(id).site),original.slots.map(s=>s[0]));}
  for(let step=0;step<=5;step++){
   const s={...m.initial(c.id),step},p=m.panels(s);
   assert.equal(p[0].step,c.kind==="before"?0:step);assert.equal(p[1].step,step);
   for(const v of p){
    assert.deepEqual(v.profile,museum.geologyModelProfile(v.id,v.step));assert.equal(v.profile.length,81);
    assert.equal(v.center,Math.round(v.profile[40]*1000)/10);assert.equal(v.centerStart,Math.round(v.initial[40]*1000)/10);
    assert(v.sources.length>0);assert(v.sources.every(([,url])=>url.startsWith("https://")));
   }
  }
 }
});
test("all 144 pair mesh combinations stay inside the two-view triangle budget and same coordinates",async()=>{
 const {createComparison}=await import("./comparison-model.mjs"),m=createComparison(museum);
 let count=0;
 for(const c of m.courses)for(let step=0;step<=5;step++)for(const cut of [true,false])for(const quality of ["standard","low"]){
  const s={...m.initial(c.id),step,cut,quality},models=m.meshes(s),p=m.panels(s),n=quality==="low"?20:40;
  assert.equal(models.length,2);assert(models.reduce((sum,d)=>sum+d.triangles,0)<=7040);
  for(let j=0;j<2;j++){
   const mesh=models[j];assert(mesh.positions.every(Number.isFinite));assert(mesh.indices.every(i=>i>=0&&i<mesh.positions.length/3));assert.equal(mesh.positions.length,3*(n+1)*(cut?n/2+1:n+1));
   if(cut)for(let i=0;i<=n;i++){const at=(n/2*(n+1)+i)*3;assert(Math.abs(mesh.positions[at+2])<1e-12);assert(Math.abs(mesh.positions[at+1]-p[j].profile[i*80/n])<1e-10);}
  }
  count++;
 }
 assert.equal(count,144);
});
test("comparison actions are bounded and leave existing data and the 39-file RC6 candidate untouched",async()=>{
 const {createComparison}=await import("./comparison-model.mjs"),m=createComparison(museum),original=JSON.stringify(museum.GEOLOGY_CROSS);
 let s=m.initial();for(let i=0;i<9;i++)s=m.transition(s,{type:"advance"});assert.equal(s.step,5);
 assert.equal(m.transition(s,{type:"step",value:6}),s);assert.equal(m.transition(s,{type:"course",id:"invalid"}),s);
 s=m.transition(s,{type:"cut"});s=m.transition(s,{type:"quality"});s=m.transition(s,{type:"course",id:"before-glacier"});assert.equal(s.step,0);assert.equal(s.cut,false);assert.equal(s.quality,"low");
 assert.equal(JSON.stringify(museum.GEOLOGY_CROSS),original);
 const {PUBLIC_FILES}=require("../package-public-candidate.cjs");assert.equal(PUBLIC_FILES.length,39);assert(!PUBLIC_FILES.some(p=>p.includes("terrain3d")));
});
