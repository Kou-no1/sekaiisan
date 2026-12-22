"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const museum=require("../museum.js"),dir=__dirname;
test("all 18 state profiles and the cut plane match canonical museum data",async()=>{
 const {createModel,IDS}=await import("./model.mjs"),m=createModel(museum);
 for(const id of IDS)for(let step=0;step<=5;step++){
  const p=m.profile(id,step);assert.deepEqual(p,museum.geologyModelProfile(id,step));assert(Object.isFrozen(p));
  for(let i=0;i<81;i++)assert(Math.abs(m.heightAt(id,step,(i-40)/40,0)-p[i])<1e-10);
  for(const cut of [true,false])for(const segments of [40,80]){
   const d=m.mesh(id,step,{cut,segments});
   assert(d.positions.every(Number.isFinite));assert(d.indices.every(i=>Number.isInteger(i)&&i>=0&&i<d.positions.length/3));
   assert(d.walls.every(Number.isFinite));assert(d.bands.every(b=>b.every(Number.isFinite)));
   assert(d.triangles<=16000);assert.equal(d.bands.length===0,!cut);
   if(cut){for(let i=0;i<=segments;i++){const at=(segments/2*(segments+1)+i)*3;assert(Math.abs(d.positions[at+2])<1e-12);assert(Math.abs(d.positions[at+1]-p[i*(80/segments)])<1e-10);}}
  }
 }
});
test("bounded operation, prediction, undo and reset do not alter canonical data or require storage",async()=>{
 const {createModel}=await import("./model.mjs"),m=createModel(museum);
 for(const id of ["volcano","river","glacier"]){
  let s=m.initial(id);assert.equal(s.prediction,null);
  s=m.transition(s,{type:"predict",value:m.meta(id).correct});
  for(let i=0;i<9;i++)s=m.transition(s,{type:"advance"});
  assert.equal(s.step,5);assert(m.describe(s).includes("一致"));
  for(let i=0;i<9;i++)s=m.transition(s,{type:"undo"});assert.equal(s.step,0);
  assert.equal(m.transition(s,{type:"predict",value:7}),s);assert.equal(m.transition(s,{type:"select",id:"unknown"}),s);
  assert.deepEqual(m.transition(s,{type:"reset"}),m.initial(id));
  assert.equal(m.profile(id,6),null);assert.throws(()=>m.mesh(id,0,{segments:10000}));
 }
 assert(m.heightAt("volcano",5,0,0)>m.heightAt("volcano",0,0,0));
 assert(m.heightAt("river",5,0,0)<m.heightAt("river",0,0,0));
 assert(m.heightAt("glacier",5,.4,0)<m.heightAt("glacier",0,.4,0));
});
test("vendored renderer bytes and MIT notice match upstream lock, and RC6 excludes the prototype",async()=>{
 const lock=JSON.parse(fs.readFileSync(path.join(dir,"vendor-lock.json")));
 for(const [name,sha] of Object.entries(lock.files)){
  const b=fs.readFileSync(path.join(dir,"vendor",name));
  assert.equal(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha);
 }
 assert.equal(lock.version,"0.180.0");
 const T=await import("./vendor/three.module.min.js");assert.equal(T.REVISION,"180");
 const {PUBLIC_FILES}=require("../package-public-candidate.cjs");assert.equal(PUBLIC_FILES.length,39);assert(!PUBLIC_FILES.some(n=>n.includes("terrain3d")));
});
