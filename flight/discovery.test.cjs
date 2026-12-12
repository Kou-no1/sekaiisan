"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),d=require("./discovery.js");
const NOW="2026-12-12T03:00:00.000Z",LATER="2026-12-12T04:00:00.000Z";
const known=new Set(["fuji","w-303","w-75",...Array.from({length:30},(_,i)=>"site-"+i)]);
function resolver(ref){
  if(!ref||typeof ref!=="object")return null;
  let canonical;
  if(ref.kind==="atlas"&&Array.isArray(ref.keys)&&ref.keys.length===2&&ref.keys.every(k=>known.has(k))&&ref.keys[0]!==ref.keys[1])canonical={kind:"atlas",keys:ref.keys.slice()};
  else if(ref.kind==="flight"&&Array.isArray(ref.keys)&&ref.keys.length===1&&known.has(ref.keys[0])&&["photo","film","map"].includes(ref.media)&&ref.phase==="view")canonical={kind:"flight",keys:ref.keys.slice(),media:ref.media,phase:"view"};
  else if(ref.kind==="geology-model"&&ref.modelId==="river"&&Number.isInteger(ref.step)&&ref.step>=0&&ref.step<=5&&[null,0,1].includes(ref.prediction))canonical={kind:"geology-model",modelId:"river",step:ref.step,prediction:ref.prediction};
  else return null;
  return {ref:canonical,title:"資料を比べる",prompt:"形と位置を比べよう。",sites:(canonical.keys||[]).map(key=>({key,name:key,country:"資料の地域"})),facts:[{label:"資料の性質",value:"形と縮尺は異なります"}],materials:[{label:"登録済みの資料",kind:"photo",source:"https://example.org/verified-source",author:"著作者",license:"CC BY 4.0",licenseUrl:"https://creativecommons.org/licenses/by/4.0/"}],caution:"写真は撮影時の記録です。"};
}
const ref=(key="fuji")=>({kind:"flight",keys:[key],media:"photo",phase:"view"});
const fields=(observation="山の輪郭に気づいた")=>({observation,reasoning:"資料の形から考えた",question:"別の資料でも確かめたい"});
const record=(key="fuji",extra={})=>({ref:ref(key),...fields(),createdAt:NOW,updatedAt:NOW,...extra});
function memory(values={}){
  const map=new Map(Object.entries(values)),writes=[];
  return {map,writes,getItem:k=>map.has(k)?map.get(k):null,setItem(k,v){writes.push({key:k,value:v});map.set(k,v);}};
}
const snapshot=records=>JSON.stringify({version:1,records});

test("object references are resolved canonically and detached from caller data",()=>{
  const input={phase:"view",media:"photo",keys:["fuji"],kind:"flight",ignored:"unused"};
  const context=d.resolve(input,resolver);assert.deepEqual(context.ref,ref());assert.deepEqual(Object.keys(context.ref),["kind","keys","media","phase"]);
  input.keys[0]="w-75";assert.equal(context.ref.keys[0],"fuji");
  assert.equal(d.resolve({kind:"flight",keys:["unknown"],media:"photo",phase:"view"},resolver),null);
  assert.equal(d.resolve("flight:fuji",resolver),null);assert.equal(d.resolve(ref(),()=>{throw Error("unavailable");}),null);
});

test("reference validation rejects URLs, prototype keys, cycles and unbounded settings",()=>{
  assert.equal(d.safeRef({kind:"atlas",keys:["https://example.org/anything","fuji"]}),null);
  assert.equal(d.safeRef(JSON.parse('{"kind":"atlas","__proto__":{"polluted":true}}')),null);
  assert.equal(d.safeRef({kind:"atlas",constructor:"anything"}),null);
  assert.equal(d.safeRef({kind:"atlas",keys:Array(21).fill("fuji")}),null);
  const cycle={kind:"atlas"};cycle.child=cycle;assert.equal(d.safeRef(cycle),null);
  assert.equal(d.safeRef({kind:"geology-model",step:Infinity}),null);
  assert(d.safeRef({kind:"geology-model",modelId:"river",step:3,prediction:null}));
});

test("record normalization keeps bounded learner text, canonical dates and only allowed fields",()=>{
  const raw=record("fuji",{observation:"<script>alert('text only')</script>\r\n雪の線",createdAt:"2026-12-12T03:00:00Z"});
  const result=d.normalizeRecord(raw,resolver);assert(result.ok);assert.equal(result.record.observation,"<script>alert('text only')</script>\n雪の線");assert.equal(result.record.createdAt,NOW);
  assert.equal(d.normalizeRecord({...raw,materials:[{source:"https://evil.test"}]},resolver).code,"record");
  assert.equal(d.normalizeRecord({...raw,observation:"x".repeat(601)},resolver).code,"length");
  assert.equal(d.normalizeRecord({...raw,reasoning:"x".repeat(601)},resolver).code,"length");
  assert.equal(d.normalizeRecord({...raw,question:"x".repeat(301)},resolver).code,"length");
  assert.equal(d.normalizeRecord({...raw,observation:"hidden\u202etext"},resolver).code,"characters");
  assert.equal(d.normalizeRecord({...raw,observation:42},resolver).code,"field");
});

test("invalid calendar dates, reversed dates and unsupported references are rejected",()=>{
  for(const date of ["not a date","2026-02-30T03:00:00.000Z","2026-12-12T25:00:00.000Z","2026-12-12"]){assert.equal(d.normalizeRecord(record("fuji",{createdAt:date}),resolver).code,"date",date);}
  assert.equal(d.normalizeRecord(record("fuji",{createdAt:LATER,updatedAt:NOW}),resolver).code,"date");
  assert.equal(d.normalizeRecord(record("missing"),resolver).code,"reference");
  assert.equal(d.normalizeRecord({...record(),ref:{kind:"flight",keys:["fuji"],media:"photo",phase:"depart"}},resolver).code,"reference");
});

test("snapshots reject malformed versions, excessive records and duplicate canonical references",()=>{
  assert.equal(d.normalizeSnapshot({version:2,records:[]},resolver).code,"future");
  assert.equal(d.normalizeSnapshot({version:0,records:[]},resolver).code,"format");
  assert.equal(d.normalizeSnapshot({version:1,records:[],materials:[]},resolver).code,"format");
  assert.equal(d.normalizeSnapshot({version:1,records:Array.from({length:21},(_,i)=>record("site-"+i))},resolver).code,"limit");
  const second=record("fuji",{ref:{media:"photo",phase:"view",kind:"flight",keys:["fuji"]}});
  assert.equal(d.normalizeSnapshot({version:1,records:[record(),second]},resolver).code,"duplicate");
});

test("backup parsing bounds byte length and never evaluates malformed JSON",()=>{
  assert.equal(d.parseBackup('{"version":1,"records":[',resolver).code,"json");
  assert.equal(d.parseBackup("x".repeat(d.MAX_BACKUP_BYTES+1),resolver).code,"size");
  assert.equal(d.parseBackup("山".repeat(Math.floor(d.MAX_BACKUP_BYTES/3)+1),resolver).code,"size");
  assert.equal(d.parseBackup(snapshot([record("unknown")]),resolver).code,"reference");
});

test("reading creates no data and writing touches only the discovery namespace",()=>{
  const storage=memory({"sekaiisan-museum-v1":"KEEP_MUSEUM","sekaiisan-passport-v1":"KEEP_PASSPORT","unrelated":"KEEP"});
  assert.deepEqual(d.readStore(storage,resolver),{ok:true,records:[],readOnly:false});assert.equal(storage.writes.length,0);
  const saved=d.saveSheet(storage,resolver,ref(),fields(),NOW);assert(saved.ok);assert.equal(saved.records.length,1);
  assert.deepEqual(storage.writes.map(x=>x.key),[d.STORAGE_KEY]);assert.equal(storage.map.get("sekaiisan-museum-v1"),"KEEP_MUSEUM");assert.equal(storage.map.get("sekaiisan-passport-v1"),"KEEP_PASSPORT");assert.equal(storage.map.get("unrelated"),"KEEP");
});

test("saving re-edits one canonical context and retains the original creation date",()=>{
  const storage=memory();assert(d.saveSheet(storage,resolver,ref(),fields(),NOW).ok);
  const next=d.saveSheet(storage,resolver,{media:"photo",keys:["fuji"],phase:"view",kind:"flight"},fields("見直して気づいた"),LATER);
  assert(next.ok);assert.equal(next.records.length,1);assert.equal(next.record.observation,"見直して気づいた");assert.equal(next.record.createdAt,NOW);assert.equal(next.record.updatedAt,LATER);
  assert.equal(d.saveSheet(storage,resolver,ref(),{observation:" ",reasoning:"\n",question:""},LATER).code,"empty");assert.equal(d.readStore(storage,resolver).records[0].observation,"見直して気づいた");
});

test("a full store allows editing but refuses a new record atomically",()=>{
  const records=Array.from({length:20},(_,i)=>record("site-"+i)),storage=memory({[d.STORAGE_KEY]:snapshot(records)}),before=storage.map.get(d.STORAGE_KEY);
  assert.equal(d.saveSheet(storage,resolver,ref("fuji"),fields(),LATER).code,"limit");assert.equal(storage.map.get(d.STORAGE_KEY),before);assert.equal(storage.writes.length,0);
  assert(d.saveSheet(storage,resolver,ref("site-0"),fields("編集"),LATER).ok);assert.equal(d.readStore(storage,resolver).records.length,20);
});

test("quota failures preserve the stored snapshot and caller's unsaved text",()=>{
  const storage=memory({[d.STORAGE_KEY]:snapshot([record()])}),before=storage.map.get(d.STORAGE_KEY),input=fields("消してはいけない入力");
  storage.setItem=()=>{throw Error("QuotaExceededError");};
  const result=d.saveSheet(storage,resolver,ref(),input,LATER);assert.equal(result.code,"write");assert.equal(storage.map.get(d.STORAGE_KEY),before);assert.equal(input.observation,"消してはいけない入力");assert.equal(result.records[0].observation,record().observation);
  assert.equal(d.restoreSheets(storage,resolver,[record("w-303")]).code,"write");assert.equal(d.removeSheet(storage,resolver,ref()).code,"write");assert.equal(storage.map.get(d.STORAGE_KEY),before);
});

test("future and invalid stored versions are never replaced by save, delete or restore",()=>{
  for(const raw of [JSON.stringify({version:2,records:[],unknown:"FUTURE_CONTENT"}),"{broken",JSON.stringify({version:1,records:[record("unknown")]})]){
    const storage=memory({[d.STORAGE_KEY]:raw});assert(d.readStore(storage,resolver).readOnly);
    assert.equal(d.saveSheet(storage,resolver,ref(),fields(),NOW).ok,false);assert.equal(d.removeSheet(storage,resolver,ref()).ok,false);assert.equal(d.restoreSheets(storage,resolver,[record("w-303")]).ok,false);
    assert.equal(storage.map.get(d.STORAGE_KEY),raw);assert.equal(storage.writes.length,0);
  }
});

test("the version is checked again at write time and unavailable storage is not blindly overwritten",()=>{
  const storage=memory();assert(d.readStore(storage,resolver).ok);
  const future=JSON.stringify({version:9,records:[]});storage.map.set(d.STORAGE_KEY,future);
  assert.equal(d.saveSheet(storage,resolver,ref(),fields(),NOW).code,"future");assert.equal(storage.map.get(d.STORAGE_KEY),future);
  let writes=0;const denied={getItem(){throw Error("SecurityError");},setItem(){writes++;}};
  assert.equal(d.readStore(denied,resolver).code,"unavailable");assert.equal(d.saveSheet(denied,resolver,ref(),fields(),NOW).code,"unavailable");assert.equal(writes,0);
});

test("backup round trips only references, text and dates, without arbitrary material metadata",()=>{
  const records=[record(),record("w-303")],text=d.backupText(records,resolver);assert(text);assert.deepEqual(d.parseBackup(text,resolver).records,records);
  assert(!text.includes("verified-source"));assert(!text.includes("materials"));assert(!text.includes("資料を比べる"));
  assert.equal(d.backupText([record("unknown")],resolver),null);
  const injected=JSON.parse(text);injected.records[0].materials=[{source:"https://evil.test"}];assert.equal(d.parseBackup(JSON.stringify(injected),resolver).ok,false);
});

test("import previews new records and keeps the existing version of duplicate contexts",()=>{
  const existing=[record()],incoming=[record("fuji",{observation:"上書きしない",updatedAt:LATER}),record("w-303")],before=JSON.stringify({existing,incoming});
  const plan=d.planImport(existing,incoming,resolver);assert(plan.ok);assert.equal(plan.skipped,1);assert.equal(plan.additions.length,1);assert.equal(plan.records[0].observation,record().observation);assert.equal(plan.records[1].ref.keys[0],"w-303");assert.equal(JSON.stringify({existing,incoming}),before);
  const storage=memory({[d.STORAGE_KEY]:snapshot(existing)}),result=d.restoreSheets(storage,resolver,incoming);assert(result.ok);assert.equal(result.skipped,1);assert.equal(d.readStore(storage,resolver).records.length,2);
});

test("import capacity errors make no partial changes",()=>{
  const existing=Array.from({length:19},(_,i)=>record("site-"+i)),storage=memory({[d.STORAGE_KEY]:snapshot(existing)}),before=storage.map.get(d.STORAGE_KEY),incoming=[record(),record("w-303")];
  const plan=d.planImport(existing,incoming,resolver);assert.equal(plan.code,"limit");assert.equal(plan.available,1);assert.equal(plan.additions.length,2);
  assert.equal(d.restoreSheets(storage,resolver,incoming).code,"limit");assert.equal(storage.map.get(d.STORAGE_KEY),before);assert.equal(storage.writes.length,0);
});

test("confirmed imports re-read current data and do not overwrite records added after preview",()=>{
  const storage=memory({[d.STORAGE_KEY]:snapshot([record()])}),incoming=[record("w-303",{observation:"ファイルの文章"})];
  assert.equal(d.planImport(d.readStore(storage,resolver).records,incoming,resolver).additions.length,1);
  assert(d.saveSheet(storage,resolver,ref("w-303"),fields("別の画面で保存した文章"),LATER).ok);
  const result=d.restoreSheets(storage,resolver,incoming);assert(result.ok);assert.equal(result.additions.length,0);assert.equal(result.skipped,1);assert.equal(result.records.find(r=>r.ref.keys[0]==="w-303").observation,"別の画面で保存した文章");
});

test("removal affects only the selected canonical sheet",()=>{
  const storage=memory({[d.STORAGE_KEY]:snapshot([record(),record("w-303")]),"unrelated":"KEEP"});
  const result=d.removeSheet(storage,resolver,ref());assert(result.ok);assert.deepEqual(result.records.map(r=>r.ref.keys[0]),["w-303"]);assert.equal(storage.map.get("unrelated"),"KEEP");
  assert.equal(d.removeSheet(storage,resolver,ref()).code,"missing");
});

test("text reports retain all allowed learner text and use only canonical context sources",()=>{
  const long="見".repeat(600),r=record("fuji",{...fields(long),reasoning:"考".repeat(600),question:"問".repeat(300)}),context=resolver(ref()),text=d.textReport({...r,materials:[{source:"https://evil.test"}]},context);
  assert(text.includes(long));assert(text.includes("考".repeat(600)));assert(text.includes("問".repeat(300)));assert(text.includes(context.prompt));assert(text.includes("https://example.org/verified-source"));assert(text.includes("著作者"));assert(text.includes("CC BY 4.0"));assert(!text.includes("evil.test"));assert(text.includes("すべて観察したことを示す記録ではありません"));
  const bad={...context,materials:[{label:"無効なURL",kind:"photo",source:"javascript:alert(1)",licenseUrl:"data:text/html,anything"}]};assert(!d.textReport(r,bad).includes("javascript:"));assert(!d.textReport(r,bad).includes("data:text"));
});

test("explanation-only models can be saved and exported with no images or completion flags",()=>{
  const storage=memory(),model={kind:"geology-model",modelId:"river",step:3,prediction:0},result=d.saveSheet(storage,resolver,model,fields("模型の変化"),NOW);assert(result.ok);
  const text=d.textReport(result.record,resolver(model));assert(text.includes("模型の変化"));assert(!storage.map.get(d.STORAGE_KEY).includes("observed"));assert(!storage.map.get(d.STORAGE_KEY).includes("visited"));assert.equal(storage.writes.length,1);
});

test("saved-sheet review searches learner words and canonical place metadata without changing record order or content",()=>{
  const first=record("fuji",{observation:"山のヒント",reasoning:"形をくらべた",question:"",updatedAt:NOW});
  const second=record("w-303",{ref:{kind:"geology-model",modelId:"river",step:2,prediction:null},observation:"流れる水",reasoning:"ＡＢＣ",question:"次の谷は？",updatedAt:LATER});
  const third=record("w-75",{ref:{kind:"atlas",keys:["w-75","fuji"]},observation:"比較の資料",reasoning:"",question:"写真を調べる",updatedAt:NOW});
  const records=[first,second,third],before=JSON.stringify(records);
  assert.deepEqual(d.listSheets(records,resolver).map(r=>r.record),[second,first,third]);
  assert.deepEqual(d.listSheets(records,resolver,{query:"ヒント 形"}).map(r=>r.record),[first]);
  assert.deepEqual(d.listSheets(records,resolver,{query:"ひんと"}).map(r=>r.record),[first]);
  assert.deepEqual(d.listSheets(records,resolver,{query:"abc"}).map(r=>r.record),[second]);
  assert.deepEqual(d.listSheets(records,resolver,{query:"fuji 資料の地域"}).map(r=>r.record),[first,third]);
  assert.deepEqual(d.listSheets(records,resolver,{group:"museum",questionsOnly:true}).map(r=>r.record),[third]);
  assert.deepEqual(d.listSheets(records,resolver,{group:"geology",questionsOnly:true}).map(r=>r.record),[second]);
  assert.equal(d.listSheets(records,resolver,{group:"flight",questionsOnly:true}).length,0);
  assert.equal(d.listSheets(records,resolver,{query:"不存在"}).length,0);
  assert.equal(JSON.stringify(records),before);
  assert.equal(d.activityGroup("gallery"),"museum");assert.equal(d.activityGroup("geology-cross"),"geology");assert.equal(d.activityGroup("unknown"),"other");
});

test("standalone lessons have allowlisted canonical references, official sources and portable sheets",()=>{
 const civ=require("./civilization.js"),arch=require("./architecture.js"),cul=require("./culture.js"),co=require("./conservation.js");
 const refs=[...civ.ERAS.map(e=>({kind:"learning",activity:"civilization",ids:[e.id]})),...arch.SITES.map(e=>({kind:"learning",activity:"architecture",ids:[e.id]})),...co.MISSIONS.map(e=>({kind:"learning",activity:"conservation",ids:[e.id]})),...cul.PRACTICES.flatMap(a=>cul.PRACTICES.filter(b=>a!==b).map(b=>({kind:"learning",activity:"culture",ids:[a.id,b.id]})))];
 assert.equal(refs.length,39);
 const now="2026-12-12T00:00:00.000Z",fields={observation:"共通点",reasoning:"根拠",question:"問い"};
 for(const ref of refs){
  const c=d.learningContext(ref);assert(c);assert.deepEqual(c.ref,ref);assert(c.materials.every(m=>m.source.startsWith("https://")));assert(d.learningHref(ref).startsWith("flight/"+ref.activity+".html?lesson="));assert.deepEqual(d.lessonIds(ref.activity,ref.ids.join(",")),ref.ids);
  const result=d.learningBackup(ref,fields,now);assert(result.ok);const parsed=d.parseBackup(result.text,d.learningContext);assert(parsed.ok);assert.deepEqual(parsed.records[0].ref,ref);assert.equal(parsed.records[0].observation,"共通点");
  assert(!d.learningHref(ref).includes("共通点"));
 }
 for(const ref of [{kind:"learning",activity:"culture",ids:["washoku","washoku"]},{kind:"learning",activity:"architecture",ids:["../x"]},{kind:"learning",activity:"constructor",ids:["x"]},{kind:"learning",activity:"civilization",ids:["c12"],url:"https://bad.example"}]){assert.equal(d.learningContext(ref),null);assert.equal(d.learningHref(ref),null);}
 assert.equal(d.activityGroup("learning"),"learning");assert(!d.learningBackup(refs[0],{observation:"",reasoning:"",question:""}).ok);assert(!d.learningBackup(refs[0],{...fields,question:"あ".repeat(301)}).ok);
});
test("a portable lesson import preserves a legacy sheet and skips duplicate learning references",()=>{
 const ref={kind:"learning",activity:"civilization",ids:["c12"]},fields={observation:"初回",reasoning:"",question:""},now="2026-12-12T00:00:00.000Z";
 const resolver=x=>d.learningContext(x)||({ref:x,title:"既存の資料"});
 const legacy={ref:{kind:"flight",keys:["fuji"],media:"map",phase:"view"},...fields,createdAt:now,updatedAt:now};
 const incoming=d.parseBackup(d.learningBackup(ref,fields,now).text,d.learningContext).records;
 const result=d.planImport([legacy],incoming,resolver);assert(result.ok);assert.deepEqual(result.records[0],legacy);assert.equal(result.additions.length,1);
 const duplicate=d.planImport(result.records,[{...incoming[0],observation:"上書きしない"}],resolver);assert(duplicate.ok);assert.equal(duplicate.skipped,1);assert.equal(duplicate.records[1].observation,"初回");
});
