"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),crypto=require("node:crypto"),{execFileSync}=require("node:child_process");
const {FILES,checkEntries,build}=require("./package-release-preview.cjs");
test("local release preview allows only exact regular tracked runtime paths",()=>{
 const entries=FILES.map(name=>({name,type:"blob",mode:"100644",sha:"a".repeat(40)}));
 assert(checkEntries(entries));assert.equal(new Set(FILES).size,FILES.length);
 assert.throws(()=>checkEntries(entries.slice(1)),/Incomplete/);
 assert.throws(()=>checkEntries([{...entries[0],name:"flight/assets/park/park-panorama-draft.webp"},...entries.slice(1)]),/Unexpected/);
 assert.throws(()=>checkEntries([{...entries[0],mode:"120000"},...entries.slice(1)]),/regular/);
 assert.throws(()=>checkEntries([{...entries[0],sha:"bad"},...entries.slice(1)]),/regular/);
});
test("local preview packages committed files with exact hashes, no replacement and no test assets",()=>{
 const root=path.resolve(__dirname,".."),dir=fs.mkdtempSync(path.join(os.tmpdir(),"park-release-package-"));
 try{
  const dest=path.join(dir,"preview"),result=build(dest,root);
  assert.equal(result.ok,true);assert.equal(result.files,FILES.length);
  const manifest=JSON.parse(fs.readFileSync(path.join(dest,"preview-manifest.json"),"utf8"));
  assert.equal(manifest.status,"unpublished-local-review");
  assert.equal(manifest.commit,execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim());
  assert.deepEqual(manifest.files.map(e=>e.path).sort(),[...FILES].sort());
  for(const item of manifest.files){
    const bytes=fs.readFileSync(path.join(dest,item.path));
    assert.equal(bytes.length,item.bytes);assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"),item.sha256);
  }
  const actual=[];function walk(folder){for(const item of fs.readdirSync(folder,{withFileTypes:true})){const p=path.join(folder,item.name);if(item.isDirectory())walk(p);else{assert(item.isFile());actual.push(path.relative(dest,p).split(path.sep).join("/"));}}}walk(dest);
  assert.deepEqual(actual.sort(),[...FILES,"README-START.txt","preview-manifest.json"].sort());
  assert.throws(()=>build(dest,root),/already exists/);
  assert.throws(()=>build(path.join(root,"never-write-preview"),root),/outside the repository/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
