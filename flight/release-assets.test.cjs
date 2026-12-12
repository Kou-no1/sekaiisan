"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {ASSETS,revision,stamp,run}=require("./stamp-release-assets.cjs");
const fixture=()=>ASSETS.map(name=>'<script src="'+name+'?v=1.26.0"></script>').join("\n")+'\n<div id="legacy-data">unchanged</div>';
test("release asset stamping is deterministic, changes only revision strings, and rejects missing or duplicate references",()=>{
 const input=fixture(),read=name=>Buffer.from("asset:"+name),first=stamp(input,read);
 assert.equal(first.changed,true);assert.equal(Object.keys(first.revisions).length,14);
 assert.equal(first.html.replace(/&amp;rev=[0-9a-f]{12}/g,""),input);
 assert.equal(stamp(first.html,read).changed,false);
 const changed=stamp(first.html,name=>Buffer.from("asset:"+name+(name==="flight/museum.js"?" updated":"")));
 assert.equal(changed.changed,true);
 assert.deepEqual(Object.keys(changed.revisions).filter(name=>changed.revisions[name]!==first.revisions[name]),["flight/museum.js"]);
 assert.throws(()=>stamp(input+'\n'+input,read),/duplicate/);
 assert.throws(()=>stamp(input.split("\n").slice(1).join("\n"),read),/Missing/);
 assert.equal(revision(Buffer.from("hello\n")),"ce013625030b");
});
test("release cache check never writes until explicitly requested",()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"park-release-assets-"));
 try{
  fs.mkdirSync(path.join(root,"flight"));const input=fixture(),filename=path.join(root,"index.html");fs.writeFileSync(filename,input);
  for(const name of ASSETS)fs.writeFileSync(path.join(root,name),"asset:"+name);
  const before=run(root,false);assert.equal(before.ok,false);assert.equal(before.written,false);assert.equal(fs.readFileSync(filename,"utf8"),input);
  assert.equal(run(root,true).written,true);assert.equal(run(root,false).ok,true);
  fs.appendFileSync(path.join(root,"flight/museum.js")," changed");assert.equal(run(root,false).ok,false);
  assert.equal(run(root,true).written,true);assert.equal(run(root,false).ok,true);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test("current release candidate index matches all fourteen tracked JS and CSS files",()=>{
 const result=run(path.resolve(__dirname,".."),false);
 assert.equal(result.ok,true,"Run node flight/stamp-release-assets.cjs --write before final candidate verification");
 assert.equal(Object.keys(result.revisions).length,14);
});
