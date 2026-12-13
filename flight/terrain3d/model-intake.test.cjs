"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
test("GLB and embedded glTF share validated static geometry and official loader",async()=>{
 const {preflight,classify,SLOTS}=await import("./model-intake.mjs"),{fixture,embeddedFixture}=await import("./model-fixture.mjs"),{loadReviewedScene}=await import("./model-loader.mjs"),{disposeObject}=await import("./renderer.mjs");
 assert.equal(SLOTS.length,3);assert.equal(classify(SLOTS[0].id+".glb",SLOTS[0].id),".glb");assert.equal(classify("unrelated.glb",SLOTS[0].id),null);
 for(const [bytes,ext] of [[fixture().glb(),".glb"],[embeddedFixture(),".gltf"]]){
  const v=preflight(bytes,ext);assert.equal(v.stats.triangles,1);assert.equal(v.stats.vertices,3);assert.equal(v.stats.nodes,1);
  const s=await loadReviewedScene(v);let count=0;s.traverse(o=>{if(o.isMesh)count++;});assert.equal(count,1);disposeObject(s);
 }
});
test("rejects invalid chunks, external files, extensions, textures and malformed geometry",async()=>{
 const {preflight,encodeGLB,LIMITS}=await import("./model-intake.mjs"),{fixture}=await import("./model-fixture.mjs");
 const invalid=[d=>d.buffers[0].uri="https://example.invalid/model.bin",d=>d.extensionsUsed=["KHR_draco_mesh_compression"],d=>d.images=[{uri:"https://example.invalid/texture.png"}],d=>d.nodes[0].children=[0],d=>d.scenes[0].nodes=[0,0],d=>d.accessors[0].count=180000,d=>d.bufferViews[0].byteLength=999999,d=>d.meshes[0].primitives[0].mode=1,d=>d.nodes[0].scale=[0,1,1],d=>d.materials[0].pbrMetallicRoughness.baseColorTexture={index:0},d=>d.animations=[{}],d=>d.nodes.push({mesh:0}),d=>d.meshes[0].primitives[0].attributes.POSITION=44];
 for(const mutate of invalid){const {doc,binary}=fixture();mutate(doc);assert.throws(()=>preflight(encodeGLB(doc,binary),".glb"));}
 const bytes=fixture().glb();new DataView(bytes).setUint32(8,0,true);assert.throws(()=>preflight(bytes,".glb"));
 assert.throws(()=>preflight(new ArrayBuffer(LIMITS.fileBytes+1),".glb"));
 const f=fixture();new DataView(f.binary.buffer).setFloat32(0,NaN,true);assert.throws(()=>preflight(f.glb(),".glb"));
 const e=fixture();e.doc.buffers[0].uri="outside.bin";assert.throws(()=>preflight(new TextEncoder().encode(JSON.stringify(e.doc)).buffer,".gltf"));
});
test("mesh placements count separately and actual bounds replace claimed bounds",async()=>{
 const {preflight}=await import("./model-intake.mjs"),{fixture}=await import("./model-fixture.mjs");
 const f=fixture();f.doc.nodes.push({mesh:0,translation:[2,0,0]});f.doc.scenes[0].nodes.push(1);f.doc.accessors[0].min=[-1e99,-1e99,-1e99];f.doc.accessors[0].max=[1e99,1e99,1e99];
 const v=preflight(f.glb(),".glb");assert.equal(v.stats.triangles,2);assert.equal(v.stats.vertices,6);assert.equal(v.stats.instances,2);
 const bytes=new Uint8Array(v.buffer),jl=new DataView(v.buffer).getUint32(12,true),d=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+jl)));
 assert.deepEqual(d.accessors[0].min,[0,0,0]);assert.deepEqual(d.accessors[0].max,[1,1,0]);
});
test("addon source import path is the only difference from upstream; public candidate excludes review",()=>{
 const lock=JSON.parse(fs.readFileSync(path.join(__dirname,"vendor-lock.json"),"utf8"));
 for(const [name,sha] of Object.entries(lock.addons.sourceBlobs)){
  const s=fs.readFileSync(path.join(__dirname,"vendor",name),"utf8");
  assert.equal(s.split("from '../../three.module.min.js';").length,2);
  const b=Buffer.from(s.replace("from '../../three.module.min.js';","from 'three';"));
  assert.equal(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),sha);
 }
 const {PUBLIC_FILES}=require("../package-public-candidate.cjs");assert.equal(PUBLIC_FILES.length,39);assert(!PUBLIC_FILES.some(p=>p.includes("terrain3d")));
});
