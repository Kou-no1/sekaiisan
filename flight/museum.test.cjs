"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const m=require("./museum.js"),f=require("./flight.js");
const page=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const w=JSON.parse(page.match(/<script id="world" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const jp=[...page.matchAll(/^\{id:'([^']+)'[^\n]*?lat:([-\d.]+),lng:([-\d.]+)/gm)].map(a=>({key:a[1],name:a[1],lat:+a[2],lng:+a[3],country:"日本"}));
const jm=Function("return ("+page.match(/const JP_BASE\s*=\s*(\{[\s\S]*?\});/)[1]+")")();
const sites=jp.concat(w.s.filter(a=>!jm[a[0]]).map(a=>({key:"w-"+a[0],name:a[1],en:a[2],country:a[7].map(i=>w.c[i][1]).join("・")})));
test("museum catalog has 1273 unique sites, twelve photo displays and four history displays",()=>{assert.equal(sites.length,1273);assert.equal(new Set(sites.map(s=>s.key)).size,1273);for(const [kind,n] of [["all",1273],["photo",12],["history",4]])assert.equal(m.filterSites(sites,f.SCENES,f.TIME,{},"",kind).length,n);assert(m.filterSites(sites,f.SCENES,f.TIME,{},"ぺるー","photo").some(s=>s.key==="w-274"));});
test("museum photo URLs use original sizes up to 3840px and verify metadata",()=>{for(const k of Object.keys(f.SCENES)){const s=m.mediaFor(f.SCENES,f.TIME,f.RECONSTRUCTIONS,k,"now");assert(s.width>=1280&&s.height>0);assert.equal(m.imageUrl(s),s.src);assert(m.imageUrl(s,true));if(s.width>3840)assert(m.imageUrl(s,true).includes("/3840px-"));else assert(m.imageUrl(s,true).startsWith("https://upload.wikimedia.org/"));}for(const k of Object.keys(f.TIME)){const s=m.mediaFor(f.SCENES,f.TIME,f.RECONSTRUCTIONS,k,"history");assert(s.category.includes(s.date));assert(m.imageUrl(s,true));}assert.equal(m.imageUrl({src:"https://example.com/fake.jpg"},true),null);});
test("image opt-out and AI history art remain separate",()=>{assert.equal(m.mediaFor(f.SCENES,f.TIME,f.RECONSTRUCTIONS,"fuji","now",false),null);const a=m.mediaFor(f.SCENES,f.TIME,f.RECONSTRUCTIONS,"w-86","art");assert(a.generated&&a.category.includes("実写ではない"));assert.equal(m.imageUrl(a),a.src);assert.equal(m.mediaFor(f.SCENES,f.TIME,f.RECONSTRUCTIONS,"w-668","art"),null);});
test("zoom remains bounded across the five display levels",()=>{let v=1;for(const z of [1.5,2,3,4,4]){v=m.zoomStep(v,1);assert.equal(v,z);}for(const z of [3,2,1.5,1,1]){v=m.zoomStep(v,-1);assert.equal(v,z);}});
test("museum local records sanitize unknown keys and dates",()=>{const data={fuji:{favorite:true,note:"山".repeat(700),observed:"2026-12-08T00:00:00.000Z"},"w-86":{observed:"bad"},unknown:{favorite:true}};const records=m.readRecords({getItem:k=>{assert.equal(k,"sekaiisan-museum-v1");return JSON.stringify(data);}},sites);assert.equal(records.fuji.note.length,600);assert.equal(Object.keys(records).length,1);assert.deepEqual(m.readRecords({getItem:()=>"{bad"},sites),{});assert.deepEqual(m.filterSites(sites,f.SCENES,f.TIME,records,"","favorite").map(s=>s.key),["fuji"]);});
test("observation export excludes favorites without notes or stamps",()=>{const s=[{key:"fuji",name:"富士山",country:"日本"},{key:"w-86",name:"ギザ",country:"エジプト"}];const log=m.observationLog(s,{fuji:{note:"雪の境目"},"w-86":{favorite:true}});assert(log.includes("富士山"));assert(log.includes("雪の境目"));assert(!log.includes("ギザ"));});
test("discovery contexts resolve credited photo and historical sources without trusting imported text",()=>{
 const resolve=ref=>m.discoveryContext(ref,sites,f.SCENES,{},f.TIME),keys=["fuji","w-75"],ref={kind:"atlas",keys,source:"https://untrusted.invalid/",prompt:"injected answer",materials:[{source:"javascript:alert(1)"}]};
 const c=resolve(ref);assert.deepEqual(c.ref,{kind:"atlas",keys});assert.deepEqual(c.sites.map(s=>s.key),keys);assert.equal(c.prompt,m.atlasPrompt(keys));assert.deepEqual(c.materials.map(s=>s.source),keys.map(k=>f.SCENES[k].source));assert(c.materials.every(s=>s.kind==="photo"&&s.author&&s.license&&s.licenseUrl));assert(c.caution.includes("撮影条件")&&c.caution.includes("縮尺"));assert(!JSON.stringify(c).includes("injected")&&!JSON.stringify(c).includes("untrusted.invalid"));assert.notEqual(c.ref.keys,keys);
 c.ref.keys.push("himeji");assert.deepEqual(ref.keys,keys);assert.equal(resolve(ref).ref.keys.length,2);
 const photo=resolve({kind:"exhibit",keys:["himeji"],tab:"now"}),archive=resolve({tab:"history",keys:["himeji"],kind:"exhibit",stage:999});
 assert.equal(photo.materials[0].source,f.SCENES.himeji.source);assert.deepEqual(archive.ref,{kind:"exhibit",keys:["himeji"],tab:"history"});assert.equal(JSON.stringify(archive.ref),'{"kind":"exhibit","keys":["himeji"],"tab":"history"}');assert.equal(archive.materials[0].source,f.TIME.himeji.archive.source);assert.equal(archive.materials[0].kind,"archive");assert(archive.facts.some(fact=>fact.value===f.TIME.himeji.archive.date));assert(archive.caution.includes("建造当時"));
 for(const invalid of [null,[],{kind:"unknown"},{kind:"atlas",keys:[]},{kind:"atlas",keys:["fuji","fuji"]},{kind:"atlas",keys:["fuji","missing"]},{kind:"atlas",keys:["fuji","w-75","himeji"]},{kind:"atlas",keys:"fuji"},{kind:"exhibit",keys:["fuji"],tab:"history"},{kind:"exhibit",keys:["himeji"],tab:"art"},{kind:"exhibit",keys:["fuji","himeji"],tab:"now"}])assert.equal(resolve(invalid),null);
 assert.equal(m.discoveryContext({kind:"exhibit",keys:["himeji"],tab:"history"},sites,f.SCENES),null);
});
test("discovery geology references preserve real selections and distinguish an untouched model from a result",()=>{
 const resolve=ref=>m.discoveryContext(ref,sites,f.SCENES);
 for(const key of m.GEOLOGY_KEYS){const g=m.geologyFor(key);for(let stage=0;stage<g.steps.length;stage++){const c=resolve({stage,key,kind:"geology",observed:true});assert.deepEqual(c.ref,{kind:"geology",key,stage});assert(c.facts.some(fact=>fact.value===g.steps[stage][1]));assert.deepEqual(c.materials.map(x=>x.source),g.sources.map(x=>x[1]));assert.equal(c.observed,undefined);assert.equal(c.completed,undefined);}for(const stages of m.GEOLOGY_PAIRS){const c=resolve({kind:"geology-stages",key,stages});assert.deepEqual(c.ref,{kind:"geology-stages",key,stages});assert.equal(c.prompt,m.geologyComparison(key,...stages).question);assert.equal(c.facts.length,2);}}
 for(const pair of m.GEOLOGY_CROSS){const c=resolve({kind:"geology-cross",pairId:pair.id});assert.deepEqual(c.sites.map(s=>s.key),pair.slots.map(x=>x[0]));assert.equal(c.prompt,pair.question);assert.equal(c.materials.length,new Set(c.materials.map(x=>x.source)).size);assert(!c.facts.some(fact=>fact.value===pair.answer));}
 for(const model of m.GEOLOGY_MODELS){const empty=resolve({kind:"geology-model",modelId:model.id,prediction:null,step:0});assert.deepEqual(empty.ref,{kind:"geology-model",modelId:model.id,prediction:null,step:0});assert.equal(empty.facts[0].value,"未選択");assert.equal(empty.facts[2].value,model.initial);assert(empty.caution.includes("年月")&&empty.caution.includes("物質量"));for(const prediction of [null,0,1])for(let step=1;step<=5;step++){const c=resolve({step,prediction,modelId:model.id,kind:"geology-model"});assert.deepEqual(c.ref,{kind:"geology-model",modelId:model.id,prediction,step});assert.equal(c.facts[0].value,prediction===null?"未選択":model.options[prediction]);assert.equal(c.facts[2].value,model.observation);assert.equal(c.completed,undefined);}}
 for(const invalid of [{kind:"geology",key:"fuji"},{kind:"geology",key:"constructor",stage:0},{kind:"geology",key:{toString:null},stage:0},{kind:"geology-stages",key:{toString:null},stages:[0,1]},{kind:"geology-stages",key:"w-308",stages:[3,1]},{kind:"geology-stages",key:"w-308",stages:[1,1]},{kind:"geology-stages",key:"w-308",stages:[0,1,2]},{kind:"geology-cross",pairId:"missing"},{kind:"geology-model",modelId:"river",step:0},{kind:"geology-model",modelId:"constructor",prediction:null,step:0}])assert.equal(resolve(invalid),null);
 for(const stage of [-1,4,1.5,"1",null,NaN])assert.equal(resolve({kind:"geology",key:"fuji",stage}),null);
 for(const step of [-1,6,.5,"2",null,NaN])assert.equal(resolve({kind:"geology-model",modelId:"river",prediction:null,step}),null);
 for(const prediction of [-1,2,.5,"0",undefined,NaN])assert.equal(resolve({kind:"geology-model",modelId:"river",prediction,step:0}),null);
 assert.equal(m.discoveryContext({kind:"geology-cross",pairId:"build-carve"},sites.filter(s=>s.key!=="fuji"),f.SCENES),null);
});
test("discovery worksheet links use the existing catalog and source references stay detached from records",()=>{
 const catalog=require("./pack/worksheet-catalog.json").worksheets,refs=[{kind:"atlas",keys:["w-86","w-274"]},{kind:"exhibit",keys:["himeji"],tab:"history"},{kind:"geology",key:"fuji",stage:1},{kind:"geology-stages",key:"w-308",stages:[1,3]},{kind:"geology-cross",pairId:"water-ice"},{kind:"geology-model",modelId:"river",prediction:0,step:2}];
 const before=JSON.stringify({scenes:f.SCENES,time:f.TIME,geology:m.GEOLOGY_KEYS.map(k=>m.geologyFor(k))});
 for(const ref of refs){const c=m.discoveryContext(ref,sites,f.SCENES,{},f.TIME),paper=catalog.find(w=>"./"+w.path===c.worksheet?.href);assert(paper);assert.equal(c.worksheet.label,paper.title);assert(fs.existsSync(path.join(__dirname,"..",paper.path)));assert(c.materials.every(x=>new URL(x.source).protocol==="https:"));assert.deepEqual(m.discoveryContext(c.ref,sites,f.SCENES,{},f.TIME),c);c.facts[0].value="changed by caller";c.materials[0].source="https://untrusted.invalid/";}
 assert.equal(JSON.stringify({scenes:f.SCENES,time:f.TIME,geology:m.GEOLOGY_KEYS.map(k=>m.geologyFor(k))}),before);
});
test("museum is integrated without changing seven flight routes",()=>{assert(page.includes('id="ef-museum-entry"'));assert(page.includes('flight/museum.js?v=1.26.0'));assert(page.includes('flight/museum.css?v=1.26.0'));assert.equal(f.ROUTES.length,7);assert.equal(f.VERSION,"1.26.0");});

test("film exhibition has four actual licensed clips and keeps legacy filters",()=>{const c=require("./cinema.js"),rows=m.filterSites(sites,f.SCENES,f.TIME,{},"","film",c.FILMS);assert.deepEqual(rows.map(s=>s.key).sort(),c.KEYS.slice().sort());assert.equal(m.filterSites(sites,f.SCENES,f.TIME,{},"グランドキャニオン","film",c.FILMS)[0].key,"w-75");assert.equal(m.filterSites(sites,f.SCENES,f.TIME,{},"","film").length,0);assert.equal(m.filterSites(sites,f.SCENES,f.TIME,{},"","photo",c.FILMS).length,12);});

test("four historical comparisons distinguish archival dates, construction eras and generated images",()=>{for(const k of Object.keys(f.TIME)){const rows=m.historyComparison(f.SCENES,f.TIME,f.RECONSTRUCTIONS,k);assert.deepEqual(rows.map(r=>r.id),["now","history","then"]);assert.equal(rows[1].date,f.TIME[k].archive.date);assert(rows[2].date.includes(f.TIME[k].era));assert(rows[2].unknown);assert(!rows[0].media.generated);assert(!rows[1].media.generated);if(k==="w-86")assert(rows[2].media.generated);else assert.equal(rows[2].media,null);assert(m.historyComparison(f.SCENES,f.TIME,f.RECONSTRUCTIONS,k,false).every(r=>r.media===null));assert(m.evidenceQuestion(f.TIME,k).choices.length===3);}assert.deepEqual(m.historyComparison(f.SCENES,f.TIME,f.RECONSTRUCTIONS,"fuji"),[]);assert.equal(m.evidenceQuestion(f.TIME,"fuji"),null);assert(m.validPreview({type:"image/webp",size:100}));assert(!m.validPreview({type:"image/svg+xml",size:100}));assert(!m.validPreview({type:"image/png",size:13*1024*1024}));});

test("atlas themes cover all twelve credited photo exhibits, allow two distinct choices and reject unknown keys",()=>{assert.equal(m.ATLAS_PAIRS.length,6);assert.deepEqual([...new Set(m.ATLAS_PAIRS.flatMap(t=>t.keys))].sort(),Object.keys(f.SCENES).sort());for(const t of m.ATLAS_PAIRS){assert.deepEqual(m.atlasKeys(t.keys,sites,f.SCENES),t.keys);assert.equal(m.atlasPrompt([...t.keys].reverse()),t.prompt);}assert.deepEqual(m.atlasKeys(["fuji","fuji","missing","himeji","w-75"],sites,f.SCENES),["fuji","himeji"]);assert.deepEqual(m.toggleAtlas(["fuji","himeji"],"w-75",sites,f.SCENES),["fuji","himeji"]);assert.deepEqual(m.toggleAtlas(["fuji","himeji"],"fuji",sites,f.SCENES),["himeji"]);assert.deepEqual(m.toggleAtlas(["fuji"],"missing",sites,f.SCENES),["fuji"]);assert.deepEqual(m.atlasKeys(null,sites,f.SCENES),[]);});

test("eight additional source-credited photos form four multi-angle galleries",()=>{assert.equal(m.GALLERY_PHOTOS.length,8);assert.equal(m.GALLERY_KEYS.length,4);assert.equal(m.filterSites(sites,f.SCENES,f.TIME,{},"","gallery").length,4);for(const k of m.GALLERY_KEYS){const a=m.galleryEntries(f.SCENES,f.TIME,f.RECONSTRUCTIONS,k);assert.equal(a.filter(x=>x.kind==="photo").length,3);assert.equal(a.filter(x=>x.kind==="archive").length,1);assert.equal(a.filter(x=>x.kind==="art").length,k==="w-86"?1:0);assert.equal(new Set(a.map(x=>x.id)).size,a.length);assert.equal(m.galleryChoice(a,"bad").id,"overview");}for(const x of m.GALLERY_PHOTOS){assert(x.source.startsWith("https://commons.wikimedia.org/wiki/File:"));assert(x.licenseUrl.startsWith("https://creativecommons.org/licenses/"));assert(x.author&&x.width>1280&&x.height>1280);assert(m.imageUrl(x));assert(m.imageUrl(x,true));assert(x.original.startsWith("https://upload.wikimedia.org/wikipedia/commons/"));}assert.equal(m.GALLERY_PHOTOS.find(x=>x.id==="pyramid-complex").width,15000);assert.deepEqual(m.galleryEntries(f.SCENES,f.TIME,f.RECONSTRUCTIONS,"fuji"),[]);});

test("structural illustration is separately registered, matches actual asset manifest and never impersonates historical evidence",()=>{const a=m.galleryEntries(f.SCENES,f.TIME,f.RECONSTRUCTIONS,"w-274");const art=a.find(x=>x.id==="structure"),manifest=require("./assets/reconstructions/w-274-v124.json");assert.equal(art.kind,"illustration");assert(art.generated);assert(art.category.includes("実写ではない"));assert(art.notes.includes("測量図"));assert.equal(art.sha256,manifest.sha256);assert.equal(art.src,manifest.src);assert.equal(art.bytes,manifest.bytes);assert.equal(m.imageUrl(art),art.src);assert.equal(a.filter(x=>x.kind==="archive").length,1);assert.equal(a.filter(x=>x.kind==="photo").length,3);});

test("Angkor layout illustration matches manifest, and all recommended pairs resolve to existing media",()=>{const a=m.galleryEntries(f.SCENES,f.TIME,f.RECONSTRUCTIONS,"w-668"),art=a.find(x=>x.id==="layout"),manifest=require("./assets/reconstructions/w-668-v125.json");assert(art.generated&&art.kind==="illustration");assert.equal(art.sha256,manifest.sha256);assert.equal(m.imageUrl(art),manifest.src);assert(art.notes.includes("専門監修前"));for(const k of m.GALLERY_KEYS){const e=m.galleryEntries(f.SCENES,f.TIME,f.RECONSTRUCTIONS,k),pairs=m.galleryPresets(k,e);assert(pairs.length>=2);for(const p of pairs){assert(p.a!==p.b);assert(e.some(x=>x.id===p.a));assert(e.some(x=>x.id===p.b));}}assert.equal(m.galleryEntries(f.SCENES,f.TIME,f.RECONSTRUCTIONS,"himeji").some(x=>x.generated),true);});

test("four galleries have a generated teaching illustration, an art pair and three observation crops",()=>{for(const k of m.GALLERY_KEYS){const entries=m.galleryEntries(f.SCENES,f.TIME,f.RECONSTRUCTIONS,k),art=entries.find(x=>x.generated);assert(art);assert(m.galleryPresets(k,entries).some(p=>p.id==="art"));const points=m.galleryFocusPoints(k,art);assert.equal(points.length,3);assert(points.every(p=>p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1&&p.note));assert.equal(m.galleryFocusPoints(k,entries.find(x=>x.kind==="photo")).length,0);}const a=m.galleryEntries(f.SCENES,f.TIME,f.RECONSTRUCTIONS,"himeji").find(x=>x.id==="castle"),manifest=require("./assets/reconstructions/himeji-v126.json");assert.equal(a.sha256,manifest.sha256);assert.equal(a.bytes,manifest.bytes);assert(a.category.includes("実写ではない"));const assets=m.registeredGalleryAssets(f.RECONSTRUCTIONS);assert.equal(assets.length,4);assert.equal(assets.find(x=>x.src.includes("w-86")).bytes,413592);});
test("registered asset import accepts only the exact filename, byte count and SHA-256",async()=>{const {webcrypto}=require("node:crypto"),bytes=Buffer.from("UklGRjgAAABXRUJQVlA4ICwAAADwAQCdASoEAAQAAUAmJaACdLoB+AAETAAA/vSIh/5Z8/hs49/996A3gYAAAA==","base64"),manifest={src:"flight/assets/reconstructions/test.webp",bytes:64,sha256:"152dce89a3fd97902fad77b97d923d3214a1086858875d16e8e5b7e854ec7d5f"};const file=(name="test.webp",type="image/webp",data=bytes)=>({name,type,size:data.length,arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)});const ok=await m.verifyGalleryAsset(file(),[manifest],webcrypto.subtle);assert.equal(ok.manifest.src,manifest.src);assert.equal(await m.verifyGalleryAsset(file("other.webp"),[manifest],webcrypto.subtle),null);assert.equal(await m.verifyGalleryAsset(file("test.webp","image/png"),[manifest],webcrypto.subtle),null);assert.equal(await m.verifyGalleryAsset(file("test.webp","image/webp",Buffer.alloc(64)),[manifest],webcrypto.subtle),null);});

test("five guided lenses are evidence-aware, use valid pairs and exclude unavailable media",()=>{
  const ids=["overview","near","detail","structure","history"];
  for(const k of m.GALLERY_KEYS){
    const entries=m.galleryEntries(f.SCENES,f.TIME,f.RECONSTRUCTIONS,k),steps=m.galleryLenses(k,entries);
    assert.deepEqual(steps.map(s=>s.id),ids);
    assert.equal(new Set(steps.map(s=>s.a+"|"+s.b)).size,5);
    for(const s of steps){
      const main=entries.find(e=>e.id===s.a),other=entries.find(e=>e.id===s.b);
      assert(main&&s.question.length>10);if(s.b)assert(other&&s.a!==s.b);
      if(s.id==="structure"){assert(main.generated);assert(other.kind==="photo");}
      else if(s.id==="history"){assert(main.kind==="archive");assert(other.kind==="photo");}
      else assert(main.kind==="photo");
    }
    assert(!m.galleryLenses(k,entries.filter(e=>!e.generated)).some(s=>s.id==="structure"));
    assert(!m.galleryLenses(k,entries.filter(e=>e.kind!=="archive")).some(s=>s.id==="history"));
    assert.deepEqual(m.galleryLenses(k,[]),[]);
  }
  assert.deepEqual(m.galleryLenses("fuji",[]),[]);
  assert.deepEqual(m.galleryLenses("constructor",[]),[]);
  assert.deepEqual(m.galleryLenses("himeji",null),[]);
});

test("geology gallery preserves existing filters and contains three sourced four-stage narratives",()=>{
  const rows=m.filterSites(sites,f.SCENES,f.TIME,{},"","geology");
  assert.deepEqual(rows.map(s=>s.key).sort(),["fuji","w-308","w-75"]);
  assert.equal(m.filterSites(sites,f.SCENES,f.TIME,{},"","gallery").length,4);
  assert.equal(m.filterSites(sites,f.SCENES,f.TIME,{},"","photo").length,12);
  for(const key of m.GEOLOGY_KEYS){
    const g=m.geologyFor(key);
    assert.equal(g.steps.length,4);
    assert(g.steps.every(s=>s.length===3&&s.every(x=>typeof x==="string"&&x.length>0)));
    assert(g.sources.length>=2&&g.sources.every(s=>s[1].startsWith("https://")));
    assert(m.mediaFor(f.SCENES,f.TIME,f.RECONSTRUCTIONS,key,"now"));
    for(let i=0;i<g.choices.length;i++)assert.deepEqual(m.geologyCheck(key,i),{correct:i===g.answer,explanation:g.explanation});
    for(const i of [null,undefined,-1,3,1.5,"1"])assert.equal(m.geologyCheck(key,i),null);
  }
  assert(m.geologyFor("fuji").intro.includes("文化遺産"));
  assert.equal(m.geologyFor("constructor"),null);
  assert.equal(m.geologyFor("himeji"),null);
  assert.equal(m.geologyCheck("himeji",1),null);
});

test("formation art is absent by default and rejects incorrect stage, location, dimensions and review state",()=>{
 const m0={site:"fuji",stage:0,src:"flight/assets/geology/fuji-1.webp",status:"reviewed",generated:true,width:1536,height:1024,bytes:1000,sha256:"a".repeat(64),alt:"火山の形成イメージ",credit:"まなびたね"};
 for(const k of m.GEOLOGY_KEYS)for(let i=0;i<4;i++)assert.equal(m.geologyArtFor(k,i,[]),null);
 assert.deepEqual(m.geologyArtFor("fuji",0,[m0]),m0);
 for(const bad of [{stage:1},{site:"w-75"},{src:"https://example.com/a.webp"},{src:"flight/assets/geology/fuji-2.webp"},{status:"draft"},{generated:false},{width:100},{height:100},{sha256:"bad"},{bytes:0},{alt:""},{credit:""}])assert.equal(m.geologyArtFor("fuji",0,[{...m0,...bad}]),null);
 assert.equal(m.geologyArtFor("fuji",0,[m0,m0]),null);
 assert.equal(m.geologyArtFor("fuji",4,[m0]),null);
 assert.equal(m.geologyArtFor("constructor",0,[m0]),null);
});

test("all future registered geology artworks match their actual WebP bytes and dimensions",()=>{
 const {createHash}=require("node:crypto"),{webpSize}=require("./check-reconstruction.cjs");
 for(const entry of m.GEOLOGY_ART){
   assert.equal(m.geologyArtFor(entry.site,entry.stage),entry);
   const b=fs.readFileSync(path.join(__dirname,"..",entry.src));
   assert.equal(b.length,entry.bytes);
   assert.equal(createHash("sha256").update(b).digest("hex"),entry.sha256);
   assert.deepEqual(webpSize(b),[entry.width,entry.height]);
 }
});

test("geology comparison offers all six chronological pairs at each site",()=>{
 assert.equal(m.GEOLOGY_PAIRS.length,6);
 assert.equal(new Set(m.GEOLOGY_PAIRS.map(p=>p.join("-"))).size,6);
 for(const key of m.GEOLOGY_KEYS){
  const g=m.geologyFor(key),questions=new Set();
  for(const [a,b] of m.GEOLOGY_PAIRS){
   const c=m.geologyComparison(key,a,b);
   assert(a<b);assert.equal(c.a,a);assert.equal(c.b,b);
   assert.deepEqual(c.before,g.steps[a]);assert.deepEqual(c.after,g.steps[b]);
   assert(c.question.length>15);questions.add(c.question);
  }
  assert.equal(questions.size,6);
  for(const p of [[1,0],[0,0],[-1,2],[0,4],["0",2],[0,NaN]])assert.equal(m.geologyComparison(key,...p),null);
 }
 assert.equal(m.geologyComparison("himeji",0,3),null);
});

test("draft geology catalog is strictly separated from formal art and scoped to a site",()=>{
 assert.equal(m.GEOLOGY_DRAFTS.length,12);
 assert.deepEqual(m.geologyDraftsFor("fuji").map(d=>d.stage).sort(),[0,1,2,3]);
 assert.deepEqual(m.geologyDraftsFor("w-75").map(d=>d.stage).sort(),[0,1,2,3]);
 assert.deepEqual(m.geologyDraftsFor("w-308").map(d=>d.stage).sort(),[0,1,2,3]);
 for(const entry of m.GEOLOGY_DRAFTS){
  assert.equal(m.geologyArtFor(entry.site,entry.stage,[entry]),null);
  assert.equal(m.geologyDraftsFor(entry.site,[entry,entry]).length,0);
  assert.equal(m.geologyDraftsFor(entry.site,[{...entry,status:"reviewed"}]).length,0);
  assert.equal(m.geologyDraftsFor(entry.site,[{...entry,src:"https://example.com/x.webp"}]).length,0);
 }
});
test("draft import accepts exact bytes only for the intended site and stage",async()=>{
 const {webcrypto,createHash}=require("node:crypto");
 const bytes=Buffer.from("draft-file-test");
 const sha256=createHash("sha256").update(bytes).digest("hex");
 const entry={...m.GEOLOGY_DRAFTS[0],bytes:bytes.length,sha256};
 const file=(name="fuji-1.webp",b=bytes,type="image/webp")=>({name,type,size:b.length,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)});
 const result=await m.verifyGeologyDraft(file(),"fuji",[entry],webcrypto.subtle);
 assert.equal(result.manifest.stage,0);assert.equal(result.manifest.site,"fuji");
 assert.equal(await m.verifyGeologyDraft(file(),"w-75",[entry],webcrypto.subtle),null);
 assert.equal(await m.verifyGeologyDraft(file("fuji-2.webp"),"fuji",[entry],webcrypto.subtle),null);
 assert.equal(await m.verifyGeologyDraft(file("fuji-1.webp",Buffer.alloc(bytes.length)),"fuji",[entry],webcrypto.subtle),null);
 assert.equal(await m.verifyGeologyDraft(file("fuji-1.webp",bytes,"image/png"),"fuji",[entry],webcrypto.subtle),null);
});

test("geology art stage labels distinguish unimported drafts, local previews and image-off",()=>{
 for(const key of m.GEOLOGY_KEYS){
  assert.equal(m.geologyStageArtStatus(key,0),"試作あり・未読込");
  assert.equal(m.geologyStageArtStatus(key,1),"試作あり・未読込");
  assert.equal(m.geologyStageArtStatus(key,2),"試作あり・未読込");
  assert.equal(m.geologyStageArtStatus(key,3),"試作あり・未読込");
  assert.equal(m.geologyStageArtStatus(key,0,{url:"blob:test"}),"端末内試作");
  assert.equal(m.geologyStageArtStatus(key,0,{matchedDraft:true}),"照合済み試作");
  assert.equal(m.geologyStageArtStatus(key,0,{matchedDraft:true},false),"画像OFF");
 }
 assert(m.geologyDraftsFor("w-308")[0].notes.includes("現在のマグマ"));
});

test("same-site draft packs match four distinct formation stages irrespective of input order",async()=>{
 const {webcrypto,createHash}=require("node:crypto");
 const make=(entry,tag)=>{const bytes=Buffer.from(tag),manifest={...entry,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};return {manifest,file:{name:entry.src.split("/").pop(),type:"image/webp",size:bytes.length,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}};};
 const fixtures=m.geologyDraftsFor("w-75").map((entry,i)=>make(entry,"sample-stage-"+i)),catalog=fixtures.map(f=>f.manifest);
 const results=await Promise.all([...fixtures].reverse().map(f=>m.verifyGeologyDraft(f.file,"w-75",catalog,webcrypto.subtle)));
 assert.deepEqual(results.map(r=>r.manifest.stage),[3,2,1,0]);
 assert.equal(await m.verifyGeologyDraft({...fixtures[0].file,name:fixtures[1].file.name},"w-75",catalog,webcrypto.subtle),null);
 for(const f of fixtures)assert.equal(await m.verifyGeologyDraft(f.file,"fuji",catalog,webcrypto.subtle),null);
 assert(m.geologyDraftsFor("w-75").find(d=>d.stage===1).notes.includes("同一の地形や縮尺"));
});

test("Canyon draft catalog covers every selectable chronological comparison without becoming formal art",()=>{
 const entries=m.geologyDraftsFor("w-75");
 for(const [a,b] of m.GEOLOGY_PAIRS){
  assert(entries.find(d=>d.stage===a));
  assert(entries.find(d=>d.stage===b));
  assert(m.geologyComparison("w-75",a,b).question);
 }
 assert.equal(m.geologyArtFor("w-75",3),null);
 assert(entries.find(d=>d.stage===3).notes.includes("同一地点・同一視点"));
});

test("Yosemite draft catalog distinguishes granite formation and river incision, with verified stage-specific import",async()=>{
 const {webcrypto,createHash}=require("node:crypto");
 const entries=m.geologyDraftsFor("w-308");
 assert.deepEqual(entries.map(d=>d.stage),[0,1,2,3]);
 const fixtures=entries.map(entry=>{const bytes=Buffer.from("yosemite-draft-"+entry.stage),manifest={...entry,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};return {manifest,file:{name:entry.src.split("/").pop(),type:"image/webp",size:bytes.length,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}};});
 const catalog=fixtures.map(f=>f.manifest);
 const results=await Promise.all([...fixtures].reverse().map(f=>m.verifyGeologyDraft(f.file,"w-308",catalog,webcrypto.subtle)));
 assert.deepEqual(results.map(r=>r.manifest.stage),[3,2,1,0]);
 assert.equal(await m.verifyGeologyDraft({...fixtures[0].file,name:fixtures[1].file.name},"w-308",catalog,webcrypto.subtle),null);
 assert.equal(await m.verifyGeologyDraft(fixtures[1].file,"w-75",catalog,webcrypto.subtle),null);
 assert(m.geologyComparison("w-308",0,1).question);
 assert(entries[1].notes.includes("氷河作用前"));
 assert.equal(m.geologyArtFor("w-308",1),null);
 assert.equal(m.geologyArtFor("w-308",2),null);
 assert(m.geologyComparison("w-308",1,2).question.includes("氷河"));
 assert(entries[2].notes.includes("氷の流速"));
 assert.equal(m.geologyArtFor("w-308",3),null);
 assert(entries[3].notes.includes("実際のヨセミテの写真"));
 for(const [a,b] of m.GEOLOGY_PAIRS){assert(entries.find(d=>d.stage===a));assert(entries.find(d=>d.stage===b));assert(m.geologyComparison("w-308",a,b).question); }
});

test("offline geology review accepts matching original and WebP metadata and rejects changed bytes",()=>{
 const os=require("node:os"),crypto=require("node:crypto"),{verifyDraft}=require("./review-geology-drafts.cjs");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"geology-review-"));
 try{
  const bytes=Buffer.from("UklGRjgAAABXRUJQVlA4ICwAAADwAQCdASoEAAQAAUAmJaACdLoB+AAETAAA/vSIh/5Z8/hs49/996A3gYAAAA==","base64");
  const png=Buffer.alloc(24);Buffer.from("89504e470d0a1a0a","hex").copy(png);png.write("IHDR",12,"ascii");png.writeUInt32BE(4,16);png.writeUInt32BE(4,20);
  const entry={...m.GEOLOGY_DRAFTS[0],width:4,height:4,bytes:bytes.length,sha256:crypto.createHash("sha256").update(bytes).digest("hex")};
  fs.writeFileSync(path.join(dir,"fuji-1.webp"),bytes);fs.writeFileSync(path.join(dir,"fuji-1-original.png"),png);fs.writeFileSync(path.join(dir,"fuji-1-draft.json"),JSON.stringify(entry));
  assert.equal(verifyDraft(dir,entry).bytes.length,bytes.length);
  fs.writeFileSync(path.join(dir,"fuji-1-draft.json"),JSON.stringify({...entry,stage:1}));
  assert.throws(()=>verifyDraft(dir,entry),/Manifest mismatch/);
  fs.writeFileSync(path.join(dir,"fuji-1-draft.json"),JSON.stringify(entry));
  fs.writeFileSync(path.join(dir,"fuji-1.webp"),Buffer.alloc(bytes.length));
  assert.throws(()=>verifyDraft(dir,entry));
  fs.writeFileSync(path.join(dir,"fuji-1.webp"),bytes);
  png.writeUInt32BE(5,16);fs.writeFileSync(path.join(dir,"fuji-1-original.png"),png);
  assert.throws(()=>verifyDraft(dir,entry),/Original PNG dimensions mismatch/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test("session-wide geology pack verifies mixed sites, rejects duplicates and incorrect bytes",async()=>{
 const {webcrypto,createHash}=require("node:crypto");
 const fixtures=m.GEOLOGY_KEYS.map(key=>m.geologyDraftsFor(key)[0]).map(entry=>{const bytes=Buffer.from("sample:"+entry.src),manifest={...entry,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};return {manifest,file:{name:entry.src.split("/").pop(),type:"image/webp",size:bytes.length,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}};});
 const catalog=fixtures.map(f=>f.manifest),files=fixtures.map(f=>f.file).reverse();
 const bad={...files[0],name:"unknown.webp"},changed={...files[0],arrayBuffer:async()=>new ArrayBuffer(files[0].size)};
 const result=await m.verifyGeologyPack([...files,files[0],bad,changed],catalog,webcrypto.subtle);
 assert.equal(result.accepted.length,fixtures.length);assert.equal(result.rejected,3);
 assert.deepEqual(result.accepted.map(r=>r.manifest.src),fixtures.map(f=>f.manifest.src).reverse());
 assert.equal(new Set(result.accepted.map(r=>r.manifest.site)).size,3);
 assert.equal(await m.verifyGeologyPack(Array(13).fill(files[0]),catalog,webcrypto.subtle),null);
 assert.equal(await m.verifyGeologyPack([],catalog,webcrypto.subtle),null);
 assert.equal(await m.verifyGeologyPack(files,catalog,null),null);
 const badFirst=await m.verifyGeologyPack([changed,files[0]],catalog,webcrypto.subtle);
 assert.equal(badFirst.rejected,1);assert.equal(badFirst.accepted.length,1);
});

test("Fuji growth draft is distinct from old volcanic landscape and the Hoei eruption",()=>{
 const entries=m.geologyDraftsFor("fuji");
 assert.deepEqual(entries.map(d=>d.stage),[0,1,2,3]);
 assert(entries[1].notes.includes("宝永噴火を描いたものではない"));
 assert(entries[2].notes.includes("南東山腹"));
 assert(entries[2].notes.includes("山頂からの噴火や溶岩流として描かない"));
 assert.equal(m.geologyArtFor("fuji",2),null);
 assert(m.geologyComparison("fuji",1,2).question.includes("山腹"));
 assert.equal(m.geologyArtFor("fuji",1),null);
 assert(m.geologyComparison("fuji",0,1).question.includes("積み重なった"));
 assert.equal(m.geologyStageArtStatus("fuji",2),"試作あり・未読込");
 assert.equal(m.geologyStageArtStatus("fuji",3),"試作あり・未読込");
 assert.equal(m.geologyArtFor("fuji",3),null);
 assert(entries[3].notes.includes("活火山"));
});

test("complete twelve-image geology draft pack verifies all slots in arbitrary order without promotion",async()=>{
 const {webcrypto,createHash}=require("node:crypto");
 const fixtures=m.GEOLOGY_DRAFTS.map(entry=>{const bytes=Buffer.from("fixture:"+entry.src),manifest={...entry,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};return {manifest,file:{name:entry.src.split("/").pop(),type:"image/webp",size:bytes.length,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}};});
 const result=await m.verifyGeologyPack(fixtures.map(f=>f.file).reverse(),fixtures.map(f=>f.manifest),webcrypto.subtle);
 assert.equal(result.accepted.length,12);assert.equal(result.rejected,0);
 for(const key of m.GEOLOGY_KEYS){assert.deepEqual(m.geologyDraftsFor(key).map(e=>e.stage),[0,1,2,3]);for(const [a,b] of m.GEOLOGY_PAIRS){assert(m.geologyComparison(key,a,b).question);assert.equal(m.geologyArtFor(key,a),null);assert.equal(m.geologyArtFor(key,b),null);}}
});

test("local-only geology installer verifies all twelve before writing, is idempotent and refuses overwrite",()=>{
 const os=require("node:os"),{createHash}=require("node:crypto"),{install}=require("./install-geology-preview.cjs");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"geology-install-"));
 try{
  const root=path.join(dir,"repo"),source=path.join(dir,"source");fs.mkdirSync(root);fs.mkdirSync(source);
  const destination=path.join(root,".geology-preview");
  // Synthetic WebP headers exercise size and hash checks; browser tests use actual decoded WebP.
  const fixtures=m.GEOLOGY_DRAFTS.map((entry,i)=>{const bytes=Buffer.alloc(34);bytes.write("RIFF",0,"ascii");bytes.writeUInt32LE(26,4);bytes.write("WEBPVP8X",8,"ascii");bytes.writeUInt32LE(10,16);bytes.writeUIntLE(entry.width-1,24,3);bytes.writeUIntLE(entry.height-1,27,3);bytes.writeUInt32LE(i,30);return {entry:{...entry,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")},bytes,name:path.basename(entry.src)};});
  const catalog=fixtures.map(x=>x.entry);
  for(const f of fixtures)fs.writeFileSync(path.join(source,f.name),f.bytes);
  fs.writeFileSync(path.join(root,".gitignore"),"# unrelated\n");
  assert.throws(()=>install(source,root,catalog),/ignore rule/);assert(!fs.existsSync(destination));
  fs.writeFileSync(path.join(root,".gitignore"),"/.geology-preview/\n/.geology-preview-install-*/\n");
  const last=fixtures.at(-1);fs.unlinkSync(path.join(source,last.name));
  assert.throws(()=>install(source,root,catalog));assert(!fs.existsSync(destination));
  fs.writeFileSync(path.join(source,last.name),Buffer.alloc(last.bytes.length));
  assert.throws(()=>install(source,root,catalog));assert(!fs.existsSync(destination));
  fs.writeFileSync(path.join(source,last.name),last.bytes);
  const result=install(source,root,catalog);assert.equal(result.count,12);assert.equal(result.state,"installed");
  assert.deepEqual(fs.readdirSync(destination).sort(),fixtures.map(x=>x.name).sort());
  assert.equal(install(source,root,catalog).state,"already-installed");
  const bad=Buffer.alloc(last.bytes.length);fs.writeFileSync(path.join(destination,last.name),bad);
  assert.throws(()=>install(source,root,catalog));assert.deepEqual(fs.readFileSync(path.join(destination,last.name)),bad);
  assert(!fs.readdirSync(root).some(n=>n.startsWith(".geology-preview-install-")));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test("installed geology loader never requests public hosts and rejects short, oversized or changed responses",async()=>{
 const {webcrypto,createHash}=require("node:crypto");
 const fixtures=m.GEOLOGY_DRAFTS.slice(0,4).map(entry=>{const bytes=Buffer.from("fixture:"+entry.src);return {bytes,entry:{...entry,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")}};});
 const catalog=fixtures.map(x=>x.entry),calls=[];
 const fetcher=async(url,opts)=>{calls.push(url);assert.equal(opts.cache,"no-store");assert.equal(opts.redirect,"error");const i=fixtures.findIndex(f=>url.endsWith("/"+path.basename(f.entry.src)));const b=fixtures[i].bytes;if(i===0)return new Response(b);if(i===1)return new Response(b.subarray(1));if(i===2)return new Response(Buffer.concat([b,b]));return new Response(Buffer.alloc(b.length));};
 assert.equal(await m.readInstalledGeologyPack({hostname:"manabitane.jp",protocol:"https:"},fetcher,catalog,webcrypto.subtle),null);assert.equal(calls.length,0);
 for(const hostname of ["localhost.evil.example","192.168.1.1","0.0.0.0","127.0.0.1.example"])assert.equal(m.localGeologyPreviewAllowed({hostname,protocol:"http:"}),false);
 assert.equal(m.localGeologyPreviewAllowed({hostname:"localhost",protocol:"file:"}),false);
 const loc={hostname:"127.0.0.1",protocol:"http:"},result=await m.readInstalledGeologyPack(loc,fetcher,catalog,webcrypto.subtle);
 assert.equal(calls.length,4);assert.equal(result.accepted.length,1);assert.equal(result.rejected,3);
 assert.equal(result.accepted[0].manifest.src,catalog[0].src);
 const controller=new AbortController();controller.abort();assert.equal(await m.readInstalledGeologyPack(loc,fetcher,catalog,webcrypto.subtle,controller.signal),null);assert.equal(calls.length,4);
});


test("geology inquiry provides three evidence stages and valid comparison pairs at each site",()=>{
 for(const key of m.GEOLOGY_KEYS){const mission=m.geologyMission(key);assert(m.geologyComparison(key,...mission.pair));assert.deepEqual(mission.tasks.map(t=>t[0]),["観察","しくみ","資料の限界"]);mission.tasks.forEach((task,i)=>{assert.equal(task[2].length,3);assert.equal(new Set(task[2]).size,3);for(let j=0;j<3;j++){const result=m.geologyMissionCheck(key,i,j);assert.equal(result.correct,j===task[3]);assert(result.explanation.length>0);}for(const invalid of [-1,3,NaN,null,"0",1.5])assert.equal(m.geologyMissionCheck(key,i,invalid),null);});assert.equal(m.geologyMissionCheck(key,3,0),null);}
 assert.equal(m.geologyMission("constructor"),null);assert.equal(m.geologyMission("himeji"),null);assert.equal(m.geologyMissionCheck("himeji",0,0),null);
});


test("geology theater chapters are ordered explanatory scenes without numeric time estimates",()=>{
 for(const key of m.GEOLOGY_KEYS){const g=m.geologyFor(key),titles=new Set();for(let i=0;i<4;i++){const c=m.geologyChapter(key,i);assert.equal(c.number,i+1);assert.equal(c.total,4);assert.equal(c.last,i===3);assert.equal(c.observation,g.steps[i][2]);assert(c.title.length>0);titles.add(c.title);}assert.equal(titles.size,4);for(const bad of [-1,4,NaN,null,"0",1.5])assert.equal(m.geologyChapter(key,bad),null);}
 assert.equal(m.geologyChapter("constructor",0),null);assert.equal(m.geologyChapter("himeji",0),null);
});


test("geology cross exhibition covers all three different-site combinations and valid formation stages",()=>{
 const pairs=new Set();assert.equal(m.GEOLOGY_CROSS.length,3);
 for(const c of m.GEOLOGY_CROSS){assert.equal(m.geologyCross(c.id),c);assert.equal(c.slots.length,2);assert.notEqual(c.slots[0][0],c.slots[1][0]);pairs.add(c.slots.map(s=>s[0]).sort().join(":"));for(const [key,stage,label,clue] of c.slots){assert(m.geologyFor(key));assert(m.geologyChapter(key,stage));assert(label&&clue);assert(m.geologyDraftsFor(key).some(e=>e.stage===stage));}assert(c.question&&c.answer);assert(Object.isFrozen(c.slots));}
 assert.equal(pairs.size,3);for(const invalid of ["constructor","__proto__","",null,0,{}])assert.equal(m.geologyCross(invalid),null);
});


test("qualitative geology profiles are bounded and change monotonically in the intended direction",()=>{
 assert.equal(m.GEOLOGY_MODEL_STEPS,5);assert.equal(m.GEOLOGY_MODELS.length,3);
 for(const model of m.GEOLOGY_MODELS){assert.equal(m.geologyModel(model.id),model);assert(m.geologyChapter(model.site,model.stage));assert(model.options[model.correct]);const first=m.geologyModelProfile(model.id,0);assert.equal(first.length,81);for(let step=1;step<=5;step++){const a=m.geologyModelProfile(model.id,step-1),b=m.geologyModelProfile(model.id,step);assert.equal(b.length,81);assert(b.every(h=>Number.isFinite(h)&&h>=0&&h<=1));assert(b.every((h,i)=>Math.abs(h-b[80-i])<1e-9));assert(b.every((h,i)=>model.id==="volcano"?h>=a[i]-1e-9:h<=a[i]+1e-9));assert(model.id==="volcano"?b[40]>a[40]:b[40]<a[40]);assert.equal(b[0],first[0]);assert.equal(b[80],first[80]);}for(const bad of [-1,6,.5,NaN,"2",null])assert.equal(m.geologyModelProfile(model.id,bad),null);}
 const v=m.geologyModelProfile("volcano",5),river=m.geologyModelProfile("river",5),glacier=m.geologyModelProfile("glacier",5);assert(v[40]>v[20]);assert(river[40]<river[50]);assert(Math.abs(glacier[40]-glacier[50])<1e-9);assert(glacier[60]<glacier[70]);for(const id of ["constructor","__proto__","",null,{}]){assert.equal(m.geologyModel(id),null);assert.equal(m.geologyModelProfile(id,0),null);}
});


test("geology park fictional artwork is independently verified and loopback only",async()=>{
 const {createHash,webcrypto}=require("node:crypto"),draft=m.GEOLOGY_PARK_DRAFT,bytes=Buffer.from("fictional artwork test fixture"),manifest={...draft,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};
 const file={name:draft.src,size:bytes.length,type:"image/webp",arrayBuffer:async()=>Uint8Array.from(bytes).buffer};
 assert.equal(draft.width,1536);assert.equal(draft.height,1024);assert(/^[a-f0-9]{64}$/.test(draft.sha256));assert(!m.GEOLOGY_DRAFTS.some(d=>d.src.endsWith(draft.src)));assert(!m.GEOLOGY_ART.some(d=>d.src.endsWith(draft.src)));
 const local={protocol:"http:",hostname:"127.0.0.1"};assert(await m.verifyGeologyParkDraft(file,local,manifest,webcrypto.subtle));
 for(const location of [null,{protocol:"https:",hostname:"manabitane.jp"},{protocol:"file:",hostname:"localhost"}])assert.equal(await m.verifyGeologyParkDraft(file,location,manifest,webcrypto.subtle),null);
 assert.equal(await m.verifyGeologyParkDraft({...file,name:"other.webp"},local,manifest,webcrypto.subtle),null);assert.equal(await m.verifyGeologyParkDraft({...file,arrayBuffer:async()=>new Uint8Array(bytes.length).buffer},local,manifest,webcrypto.subtle),null);assert.equal(await m.verifyGeologyParkDraft(file,local,{...manifest,status:"reviewed"},webcrypto.subtle),null);
});


test("theater concept artwork uses its own manifest and rejects the entrance slot",async()=>{
 const {createHash,webcrypto}=require("node:crypto"),draft=m.GEOLOGY_THEATER_DRAFT,bytes=Buffer.from("theater fixture"),manifest={...draft,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};
 const file={name:draft.src,size:bytes.length,type:"image/webp",arrayBuffer:async()=>Uint8Array.from(bytes).buffer};const local={protocol:"http:",hostname:"127.0.0.1"};
 assert.equal(draft.width,1536);assert.equal(draft.height,1024);assert.notEqual(draft.src,m.GEOLOGY_PARK_DRAFT.src);assert.notEqual(draft.sha256,m.GEOLOGY_PARK_DRAFT.sha256);assert(!m.GEOLOGY_DRAFTS.some(d=>d.src.endsWith(draft.src)));assert(await m.verifyGeologyTheaterDraft(file,local,manifest,webcrypto.subtle));
 assert.equal(await m.verifyGeologyParkDraft(file,local,manifest,webcrypto.subtle),null);assert.equal(await m.verifyGeologyTheaterDraft(file,{protocol:"https:",hostname:"manabitane.jp"},manifest,webcrypto.subtle),null);assert.equal(await m.verifyGeologyTheaterDraft({...file,name:m.GEOLOGY_PARK_DRAFT.src},local,manifest,webcrypto.subtle),null);
});


test("cross exhibition artwork has its own independent draft slot",async()=>{
 const {createHash,webcrypto}=require("node:crypto"),draft=m.GEOLOGY_CROSS_DRAFT,bytes=Buffer.from("cross fixture"),manifest={...draft,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};
 const file={name:draft.src,size:bytes.length,type:"image/webp",arrayBuffer:async()=>Uint8Array.from(bytes).buffer},local={protocol:"http:",hostname:"127.0.0.1"};
 assert.equal(draft.width,1536);assert.equal(draft.height,1024);assert.equal(new Set([m.GEOLOGY_PARK_DRAFT,m.GEOLOGY_THEATER_DRAFT,draft].map(d=>d.src)).size,3);assert(!m.GEOLOGY_DRAFTS.some(d=>d.src.endsWith(draft.src)));assert(await m.verifyGeologyCrossDraft(file,local,manifest,webcrypto.subtle));
 assert.equal(await m.verifyGeologyParkDraft(file,local,manifest,webcrypto.subtle),null);assert.equal(await m.verifyGeologyTheaterDraft(file,local,manifest,webcrypto.subtle),null);assert.equal(await m.verifyGeologyCrossDraft(file,{protocol:"https:",hostname:"manabitane.jp"},manifest,webcrypto.subtle),null);assert.equal(await m.verifyGeologyCrossDraft({...file,name:m.GEOLOGY_THEATER_DRAFT.src},local,manifest,webcrypto.subtle),null);
});


test("experiment lab concept artwork is distinct from all other concept and formation art slots",async()=>{
 const {createHash,webcrypto}=require("node:crypto"),draft=m.GEOLOGY_LAB_DRAFT,bytes=Buffer.from("lab fixture"),manifest={...draft,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};
 const file={name:draft.src,size:bytes.length,type:"image/webp",arrayBuffer:async()=>Uint8Array.from(bytes).buffer},local={protocol:"http:",hostname:"127.0.0.1"};
 const drafts=[m.GEOLOGY_PARK_DRAFT,m.GEOLOGY_THEATER_DRAFT,m.GEOLOGY_CROSS_DRAFT,draft];assert.equal(new Set(drafts.map(d=>d.src)).size,4);assert.equal(new Set(drafts.map(d=>d.sha256)).size,4);assert(drafts.every(d=>d.width===1536&&d.height===1024&&d.status==="draft"));assert(!m.GEOLOGY_DRAFTS.some(d=>d.src.endsWith(draft.src)));assert(await m.verifyGeologyLabDraft(file,local,manifest,webcrypto.subtle));
 for(const verify of [m.verifyGeologyParkDraft,m.verifyGeologyTheaterDraft,m.verifyGeologyCrossDraft])assert.equal(await verify(file,local,manifest,webcrypto.subtle),null);
 assert.equal(await m.verifyGeologyLabDraft(file,{protocol:"https:",hostname:"manabitane.jp"},manifest,webcrypto.subtle),null);assert.equal(await m.verifyGeologyLabDraft({...file,name:m.GEOLOGY_CROSS_DRAFT.src},local,manifest,webcrypto.subtle),null);assert.equal(await m.verifyGeologyLabDraft({...file,arrayBuffer:async()=>new Uint8Array(bytes.length).buffer},local,manifest,webcrypto.subtle),null);
});


test("geology concept batch plans exact filenames independently of selection order and rejects duplicates",()=>{
 const files=Object.values(m.GEOLOGY_CONCEPT_DRAFTS).map(d=>({name:d.src,type:"image/webp"}));
 const plan=m.planGeologyConceptFiles([...files].reverse());assert.deepEqual(plan.accepted.map(x=>x.slot),["lab","cross","theater","entry"]);assert.equal(plan.rejected.length,0);
 const wrong={name:"fuji-1.webp",type:"image/webp"},duplicate=m.planGeologyConceptFiles([files[0],files[0],files[1],wrong]);assert.deepEqual(duplicate.accepted.map(x=>x.slot),["theater"]);assert.equal(duplicate.rejected.length,3);
 assert.equal(m.planGeologyConceptFiles([{...files[2],type:"image/png"}]).rejected.length,1);assert.equal(m.planGeologyConceptFiles([null]).rejected.length,1);assert.equal(m.planGeologyConceptFiles([...files,wrong]),null);assert.equal(m.planGeologyConceptFiles(null),null);assert.deepEqual(m.planGeologyConceptFiles([]),{accepted:[],rejected:[]});
});


test("installed concept pack uses only four local filenames, bounded streams and exact hashes",async()=>{
 const {webcrypto,createHash}=require("node:crypto"),fixtures=Object.entries(m.GEOLOGY_CONCEPT_DRAFTS).map(([slot,entry])=>{const bytes=Buffer.from("fixture:"+entry.src);return {slot,entry:{...entry,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")},bytes};}),catalog=Object.fromEntries(fixtures.map(f=>[f.slot,f.entry])),calls=[];
 const fetcher=async(url,opts)=>{calls.push(url);assert.equal(opts.cache,"no-store");assert.equal(opts.credentials,"same-origin");assert.equal(opts.redirect,"error");const i=fixtures.findIndex(f=>url==="./.geology-concept-preview/"+f.entry.src);assert(i>=0);const b=fixtures[i].bytes;return new Response(i===0?b:i===1?b.subarray(1):i===2?Buffer.concat([b,b]):Buffer.alloc(b.length));};
 assert.equal(await m.readInstalledGeologyConceptPack({hostname:"manabitane.jp",protocol:"https:"},fetcher,catalog,webcrypto.subtle),null);assert.equal(calls.length,0);
 const location={hostname:"127.0.0.1",protocol:"http:"},result=await m.readInstalledGeologyConceptPack(location,fetcher,catalog,webcrypto.subtle);assert.equal(calls.length,4);assert.deepEqual(result.accepted.map(f=>f.slot),["entry"]);assert.equal(result.rejected,3);assert.equal(result.accepted[0].file.name,fixtures[0].entry.src);
 const c=new AbortController();c.abort();assert.equal(await m.readInstalledGeologyConceptPack(location,fetcher,catalog,webcrypto.subtle,c.signal),null);assert.equal(calls.length,4);
 const all=await m.readInstalledGeologyConceptPack(location,async url=>new Response(fixtures.find(f=>url.endsWith("/"+f.entry.src)).bytes),catalog,webcrypto.subtle);assert.equal(all.accepted.length,4);assert.equal(all.rejected,0);
});

test("concept installer checks all four before writing, refuses overwrite and remains separate from formation artwork",()=>{
 const os=require("node:os"),{createHash}=require("node:crypto"),{install}=require("./install-geology-concept-preview.cjs");
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"geology-concept-install-"));
 try{
 const root=path.join(dir,"repo"),source=path.join(dir,"source");fs.mkdirSync(root);fs.mkdirSync(source);const dest=path.join(root,".geology-concept-preview"),formation=path.join(root,".geology-preview");fs.mkdirSync(formation);fs.writeFileSync(path.join(formation,"keep.txt"),"keep");
 const fixtures=Object.entries(m.GEOLOGY_CONCEPT_DRAFTS).map(([slot,e],i)=>{const bytes=Buffer.alloc(34);bytes.write("RIFF",0,"ascii");bytes.writeUInt32LE(26,4);bytes.write("WEBPVP8X",8,"ascii");bytes.writeUInt32LE(10,16);bytes.writeUIntLE(e.width-1,24,3);bytes.writeUIntLE(e.height-1,27,3);bytes.writeUInt32LE(i,30);return {slot,entry:{...e,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")},bytes};});
 const catalog=Object.fromEntries(fixtures.map(f=>[f.slot,f.entry]));for(const f of fixtures)fs.writeFileSync(path.join(source,f.entry.src),f.bytes);
 fs.writeFileSync(path.join(root,".gitignore"),"/.geology-preview/\n");assert.throws(()=>install(source,root,catalog),/ignore rule/);assert(!fs.existsSync(dest));
 fs.appendFileSync(path.join(root,".gitignore"),"/.geology-concept-preview/\n/.geology-concept-preview-install-*/\n");
 const last=fixtures.at(-1);fs.unlinkSync(path.join(source,last.entry.src));assert.throws(()=>install(source,root,catalog));assert(!fs.existsSync(dest));
 fs.writeFileSync(path.join(source,last.entry.src),Buffer.alloc(last.bytes.length));assert.throws(()=>install(source,root,catalog));assert(!fs.existsSync(dest));
 fs.writeFileSync(path.join(source,last.entry.src),last.bytes);assert.equal(install(source,root,catalog).state,"installed");assert.equal(install(source,root,catalog).state,"already-installed");assert.deepEqual(fs.readdirSync(dest).sort(),fixtures.map(f=>f.entry.src).sort());assert.equal(fs.readFileSync(path.join(formation,"keep.txt"),"utf8"),"keep");
 const bad=Buffer.alloc(last.bytes.length);fs.writeFileSync(path.join(dest,last.entry.src),bad);assert.throws(()=>install(source,root,catalog));assert.deepEqual(fs.readFileSync(path.join(dest,last.entry.src)),bad);assert(!fs.readdirSync(root).some(n=>n.startsWith(".geology-concept-preview-install-")));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test("gallery discovery keeps the exact ordered source-credited materials and refuses unverified or generated media",()=>{
 const resolver=ref=>m.discoveryContext(ref,sites,f.SCENES,{},f.TIME),seen=new Set();
 for(const key of m.GALLERY_KEYS){
  const entries=m.galleryEntries(f.SCENES,f.TIME,f.RECONSTRUCTIONS,key),safe=entries.filter(e=>!e.generated&&["photo","archive"].includes(e.kind));
  assert.equal(safe.length,4);
  for(const a of safe)for(const b of [null,...safe.filter(e=>e!==a)]){
   const chosen=[a,...(b?[b]:[])],ref={kind:"gallery",key,media:chosen.map(e=>e.id)};
   const c=resolver({...ref,source:"https://untrusted.invalid/",title:"injected",completed:true});
   assert.deepEqual(c.ref,ref);assert.equal(c.sites.length,1);assert.equal(c.sites[0].key,key);
   assert.deepEqual(c.materials.map(e=>[e.kind,e.source,e.author,e.license]),chosen.map(e=>[e.kind,e.source,e.author,e.license]));
   assert.equal(c.facts.length,chosen.length);assert(c.facts[0].label.startsWith("資料A｜"));if(b)assert(c.facts[1].label.startsWith("資料B｜"));
   assert(c.caution.includes("観察完了")&&c.caution.includes("縮尺"));assert(!JSON.stringify(c).includes("untrusted.invalid"));assert(c.prompt);assert.equal(c.completed,undefined);
   if(chosen.some(e=>e.kind==="archive"))assert(c.caution.includes("建造当時"));
   seen.add(JSON.stringify(c.ref));assert.deepEqual(resolver(c.ref),c);assert.notEqual(c.ref.media,ref.media);
  }
  for(const e of entries.filter(e=>e.generated))assert.equal(resolver({kind:"gallery",key,media:[safe[0].id,e.id]}),null);
  for(const media of [[],null,["overview","overview"],["overview","local"],["local"],["constructor"],["overview","archive","other"],[{}],["overview","not-present"]])assert.equal(resolver({kind:"gallery",key,media}),null);
 }
 assert.equal(seen.size,64);assert.equal(resolver({kind:"gallery",key:"fuji",media:["overview"]}),null);
 const discovery=require("./discovery.js"),legacy={ref:{kind:"atlas",keys:["fuji","w-75"]},observation:"前の記録",reasoning:"",question:"",createdAt:"2026-12-12T00:00:00.000Z",updatedAt:"2026-12-12T00:00:00.000Z"};
 let raw=JSON.stringify({version:1,records:[legacy]});const storage={getItem:()=>raw,setItem:(k,v)=>raw=v};
 const ref={kind:"gallery",key:"himeji",media:["archive","overview"]};
 const result=discovery.saveSheet(storage,resolver,ref,{observation:"資料の年代を見た",reasoning:"",question:""},legacy.createdAt);
 assert(result.ok);assert.deepEqual(result.records[0],legacy);assert.deepEqual(result.records[1].ref,ref);
 assert.deepEqual(discovery.parseBackup(discovery.backupText(result.records,resolver),resolver).records,result.records);
 const text=discovery.textReport(result.records[1],resolver(ref));assert(text.includes(f.TIME.himeji.archive.source)&&text.includes(f.SCENES.himeji.source)&&text.includes("資料A")&&text.includes("資料B"));
});
