"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),canonical=require("../architecture.js");
test("all 10 stack combinations reproduce canonical widths and equal heights",async()=>{
 const {createArchitectureModel}=await import("./architecture-model.mjs"),m=createArchitectureModel(canonical);
 for(const mode of ["taper","straight"])for(let levels=1;levels<=5;levels++){
  const s={...m.initial("giza"),levels,mode},v=m.facts(s),parts=m.parts(s);
  assert.deepEqual(v.levels,canonical.stackModel(levels,mode));assert.equal(parts.length,levels);
  for(let i=0;i<levels;i++){
   assert(Math.abs(parts[i].size[0]/1.64*100-v.levels[i].width)<1e-9);
   assert.equal(parts[i].size[0],parts[i].size[2]);assert.equal(parts[i].size[1],.18);
  }
 }
 let s=m.initial("giza");for(let i=0;i<9;i++)s=m.transition(s,{type:"level",delta:1});assert.equal(s.levels,5);
 for(let i=0;i<9;i++)s=m.transition(s,{type:"level",delta:-1});assert.equal(s.levels,1);
});
test("all 16 Himeji visibility and separation states preserve stable part IDs and physical shape",async()=>{
 const {createArchitectureModel}=await import("./architecture-model.mjs"),m=createArchitectureModel(canonical),ids=["wood","plaster","roof"];
 for(let mask=0;mask<8;mask++){
  const s={...m.initial("himeji"),layers:ids.filter((_,i)=>mask&(1<<i))};
  const a=m.parts(s),b=m.parts({...s,exploded:true});assert.deepEqual(a.map(p=>p.id),b.map(p=>p.id));
  for(let i=0;i<a.length;i++){assert(s.layers.includes(a[i].part));assert.deepEqual(a[i].size,b[i].size);assert(b[i].center[1]>=a[i].center[1]);}
  assert.equal(new Set(a.map(p=>p.id)).size,a.length);
  assert(a.every(p=>p.size.every(n=>n>0&&Number.isFinite(n))&&p.center.every(Number.isFinite)));
 }
 assert.equal(m.transition(m.initial("himeji"),{type:"part",id:"wood"}).part,"wood");
 assert.equal(m.transition(m.initial("himeji"),{type:"part",id:"unknown"}).part,null);
});
test("all 8 water states conserve exact canonical counts and matching 3D markers",async()=>{
 const {createArchitectureModel}=await import("./architecture-model.mjs"),m=createArchitectureModel(canonical);
 for(const outlet of [true,false])for(let rain=0;rain<=3;rain++){
  const s={...m.initial("machu"),rain,outlet},v=m.facts(s);
  assert.deepEqual(v,canonical.waterModel(rain,outlet));assert.equal(v.input-v.output,v.remaining);
  assert.equal(m.parts(s).filter(p=>p.id.startsWith("water-")).length,v.remaining);
 }
 let s=m.initial("machu");for(let i=0;i<7;i++)s=m.transition(s,{type:"rain"});assert.equal(s.rain,3);
 assert.equal(m.transition(s,{type:"dry"}).rain,0);
 assert.equal(m.transition(s,{type:"answer",value:9}),s);
});
test("all site definitions and answer feedback derive from existing source data and public candidate is untouched",async()=>{
 const {createArchitectureModel,IDS}=await import("./architecture-model.mjs"),m=createArchitectureModel(canonical),before=JSON.stringify(canonical.SITES);
 for(const id of IDS){const s=m.initial(id),site=m.site(id);assert.equal(site,canonical.siteFor(id));assert.equal(m.transition(s,{type:"answer",value:site.correct}).answer,site.correct);assert.deepEqual(m.transition(s,{type:"reset"}),s);}
 assert.equal(JSON.stringify(canonical.SITES),before);
 const {PUBLIC_FILES}=require("../package-public-candidate.cjs");assert.equal(PUBLIC_FILES.length,39);assert(!PUBLIC_FILES.some(n=>n.includes("terrain3d")));
});
