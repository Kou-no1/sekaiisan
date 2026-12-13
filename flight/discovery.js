/* Earth Discovery — learner-owned evidence sheets. No visits, stamps or network requests. */
(function(root){
  "use strict";
  const VERSION="1.1.0",SCHEMA_VERSION=1,STORAGE_KEY="sekaiisan-discovery-v1";
  const MAX_RECORDS=20,MAX_BACKUP_BYTES=192*1024,MAX_REF_LENGTH=2048;
  const FIELD_LIMITS=Object.freeze({observation:600,reasoning:600,question:300});
  const FIELD_LABELS=Object.freeze({observation:"見えたこと・気づいたこと",reasoning:"根拠から考えたこと",question:"次に確かめたいこと"});
  const RECORD_FIELDS=["ref","observation","reasoning","question","createdAt","updatedAt"];
  const CONTROL=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/;
  const plain=v=>!!v&&typeof v==="object"&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
  const clone=v=>JSON.parse(JSON.stringify(v));
  const failure=(code,message,extra={})=>({ok:false,code,message,...extra});
  function byteLength(text){
    let n=0;for(const c of text){const p=c.codePointAt(0);n+=p<128?1:p<2048?2:p<65536?3:4;}return n;
  }
  // References contain identifiers and bounded settings, never prose, URLs or executable data.
  function safeRef(value){
    if(!plain(value)||typeof value.kind!=="string")return null;
    function valid(v,depth){
      if(depth>4)return false;
      if(v===null||typeof v==="boolean")return true;
      if(typeof v==="number")return Number.isInteger(v)&&Math.abs(v)<=1000000;
      if(typeof v==="string")return /^[A-Za-z0-9][A-Za-z0-9_.:,-]{0,159}$/.test(v);
      if(Array.isArray(v))return v.length<=20&&v.every(x=>valid(x,depth+1));
      if(!plain(v))return false;
      const keys=Object.keys(v);
      return keys.length>0&&keys.length<=16&&keys.every(k=>/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(k)&&!["constructor","prototype","__proto__"].includes(k)&&valid(v[k],depth+1));
    }
    try{if(!valid(value,0))return null;const text=JSON.stringify(value);return text.length<=MAX_REF_LENGTH?JSON.parse(text):null;}catch(e){return null;}
  }
  function resolve(ref,resolver){
    const input=safeRef(ref);if(!input||typeof resolver!=="function")return null;
    try{
      const context=resolver(input),canonical=safeRef(context?.ref);
      if(!context||!canonical||typeof context.title!=="string"||!context.title.trim())return null;
      return {...context,ref:canonical};
    }catch(e){return null;}
  }
  const refKey=ref=>JSON.stringify(ref);
  function validDate(value){
    if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value))return null;
    const n=Date.parse(value);if(!Number.isFinite(n))return null;
    const canonical=new Date(n).toISOString();return canonical===value.replace(/(?<=\d{2})Z$/,".000Z")||canonical===value?canonical:null;
  }
  function normalizeFields(value){
    const fields={};
    for(const [name,max] of Object.entries(FIELD_LIMITS)){
      if(typeof value?.[name]!=="string")return failure("field","記入欄の形式を確認してください。");
      const text=value[name].replace(/\r\n?/g,"\n");
      if(text.length>max)return failure("length",FIELD_LABELS[name]+"は"+max+"文字までです。入力は残っています。");
      if(CONTROL.test(text))return failure("characters","読み取れない制御文字が含まれています。入力を確認してください。");
      fields[name]=text;
    }
    return {ok:true,fields};
  }
  function normalizeRecord(value,resolver){
    if(!plain(value)||Object.keys(value).some(k=>!RECORD_FIELDS.includes(k))||RECORD_FIELDS.some(k=>!Object.hasOwn(value,k)))return failure("record","発見シートの項目が正しくありません。");
    const context=resolve(value.ref,resolver);if(!context)return failure("reference","対応していない資料・地点が含まれています。");
    const fields=normalizeFields(value);if(!fields.ok)return fields;
    const createdAt=validDate(value.createdAt),updatedAt=validDate(value.updatedAt);
    if(!createdAt||!updatedAt||Date.parse(createdAt)>Date.parse(updatedAt))return failure("date","記録の日付が正しくありません。");
    return {ok:true,record:{ref:context.ref,...fields.fields,createdAt,updatedAt}};
  }
  function normalizeSnapshot(value,resolver){
    if(!plain(value))return failure("format","発見シートのバックアップではありません。");
    if(Number.isInteger(value.version)&&value.version>SCHEMA_VERSION)return failure("future","新しい版の発見シートです。この版では上書きしません。");
    if(value.version!==SCHEMA_VERSION||Object.keys(value).some(k=>!["version","records"].includes(k))||!Array.isArray(value.records))return failure("format","バックアップの形式・版を確認してください。");
    if(value.records.length>MAX_RECORDS)return failure("limit","一度に扱える発見シートは"+MAX_RECORDS+"件までです。");
    const records=[],seen=new Set();
    for(let i=0;i<value.records.length;i++){
      const item=normalizeRecord(value.records[i],resolver);if(!item.ok)return {...item,index:i};
      const key=refKey(item.record.ref);if(seen.has(key))return failure("duplicate","同じ資料の記録がファイル内で重複しています。",{index:i});
      seen.add(key);records.push(item.record);
    }
    return {ok:true,snapshot:{version:SCHEMA_VERSION,records},records};
  }
  function parseBackup(text,resolver){
    if(typeof text!=="string"||byteLength(text)>MAX_BACKUP_BYTES)return failure("size","ファイルが大きすぎます。192KB以下のJSONを選んでください。");
    try{return normalizeSnapshot(JSON.parse(text),resolver);}catch(e){return failure("json","JSONを読み取れませんでした。発見シートのバックアップを選んでください。");}
  }
  function readStore(storage,resolver){
    let raw;try{raw=storage.getItem(STORAGE_KEY);}catch(e){return failure("unavailable","この端末の保存先を読み取れません。入力はTXTや印刷で残せます。",{records:[],readOnly:true});}
    if(raw===null)return {ok:true,records:[],readOnly:false};
    const result=parseBackup(raw,resolver);
    return result.ok?{ok:true,records:result.records,readOnly:false}:{...result,records:[],readOnly:true,message:result.message+" 保存済みデータは変更していません。"};
  }
  function commit(storage,resolver,change){
    const current=readStore(storage,resolver);if(!current.ok)return current;
    const next=change(clone(current.records));if(!next.ok)return {...next,records:current.records};
    const checked=normalizeSnapshot({version:SCHEMA_VERSION,records:next.records},resolver);if(!checked.ok)return {...checked,records:current.records};
    try{storage.setItem(STORAGE_KEY,JSON.stringify(checked.snapshot));}
    catch(e){return failure("write","端末に保存できませんでした。入力は残っています。TXTで保存するか、印刷してください。",{records:current.records});}
    return {...next,ok:true,records:checked.records};
  }
  function saveSheet(storage,resolver,ref,fields,now=new Date().toISOString()){
    const context=resolve(ref,resolver);if(!context)return failure("reference","この資料の発見シートは作成できません。");
    const normalized=normalizeFields(fields);if(!normalized.ok)return normalized;
    if(!Object.values(normalized.fields).some(v=>v.trim()))return failure("empty","気づいたことを一つ書いてから保存してください。");
    const date=validDate(now);if(!date)return failure("date","端末の日付を確認してください。");
    return commit(storage,resolver,records=>{
      const key=refKey(context.ref),index=records.findIndex(r=>refKey(r.ref)===key),old=records[index];
      if(index<0&&records.length>=MAX_RECORDS)return failure("limit","保存は20件までです。TXTやバックアップで残してから、不要なシートを削除できます。");
      const record={ref:context.ref,...normalized.fields,createdAt:old?.createdAt||date,updatedAt:new Date(Math.max(Date.parse(old?.createdAt||date),Date.parse(date))).toISOString()};
      if(index<0)records.push(record);else records[index]=record;
      return {ok:true,records,record};
    });
  }
  function removeSheet(storage,resolver,ref){
    const context=resolve(ref,resolver);if(!context)return failure("reference","この記録の資料を確認できません。");
    return commit(storage,resolver,records=>{
      const key=refKey(context.ref),remaining=records.filter(r=>refKey(r.ref)!==key);
      return remaining.length===records.length?failure("missing","この記録はすでに削除されています。"):{ok:true,records:remaining};
    });
  }
  function planImport(existing,incoming,resolver){
    const old=normalizeSnapshot({version:SCHEMA_VERSION,records:existing},resolver);if(!old.ok)return old;
    const source=normalizeSnapshot({version:SCHEMA_VERSION,records:incoming},resolver);if(!source.ok)return source;
    const keys=new Set(old.records.map(r=>refKey(r.ref))),additions=source.records.filter(r=>!keys.has(refKey(r.ref))),skipped=source.records.length-additions.length;
    const details={additions,skipped,available:MAX_RECORDS-old.records.length,records:[...old.records,...additions]};
    if(details.records.length>MAX_RECORDS)return failure("limit","追加分が保存上限を超えます。現在の記録をバックアップして整理してから復元してください。",details);
    return {ok:true,...details};
  }
  function restoreSheets(storage,resolver,incoming){return commit(storage,resolver,records=>planImport(records,incoming,resolver));}
  function backupText(records,resolver){
    const checked=normalizeSnapshot({version:SCHEMA_VERSION,records},resolver);
    return checked.ok?JSON.stringify(checked.snapshot,null,2):null;
  }
  const metadata=(value,max=2000)=>typeof value==="string"?value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g,"").slice(0,max):typeof value==="number"?String(value):"";
  function safeUrl(value,relative=false){
    if(typeof value!=="string"||value.length>2048||CONTROL.test(value))return null;
    try{const url=new URL(value,"https://manabitane.jp/sekaiisan/");if(!["https:","http:"].includes(url.protocol)||url.username||url.password)return null;if(!relative&&!/^https?:\/\//i.test(value))return null;return value;}catch(e){return null;}
  }
  function contextParts(context){
    return {
      title:metadata(context?.title),prompt:metadata(context?.prompt),caution:metadata(context?.caution,4000),
      sites:(Array.isArray(context?.sites)?context.sites:[]).slice(0,8).map(s=>({key:metadata(s.key,160),name:metadata(s.name,300),country:metadata(s.country,300)})),
      facts:(Array.isArray(context?.facts)?context.facts:[]).slice(0,20).map(f=>({label:metadata(f.label,300),value:metadata(f.value)})),
      materials:(Array.isArray(context?.materials)?context.materials:[]).slice(0,20).map(m=>({label:metadata(m.label,500),kind:metadata(m.kind,80),source:safeUrl(m.source),author:metadata(m.author,500),license:metadata(m.license,200),licenseUrl:safeUrl(m.licenseUrl)})),
      worksheet:context?.worksheet&&safeUrl(context.worksheet.href,true)?{label:metadata(context.worksheet.label,300),href:context.worksheet.href}:null
    };
  }
  const KIND_LABELS=Object.freeze({photo:"記録写真",archive:"歴史資料",film:"実写映像",video:"映像",explanation:"解説の参考資料",model:"説明用モデル",map:"地図",generated:"生成イメージ"});
  const kindLabel=kind=>KIND_LABELS[kind]||kind||"参考資料";
  function textReport(record,context){
    const c=contextParts(context),fields=normalizeFields(record);if(!fields.ok)return "";
    const lines=["まなびたね｜世界遺産ちきゅうぎ 発見シート",c.title,"名前の記入は不要です。アプリ内の観察・考察の記録です。",""];
    if(c.sites.length)lines.push("【くらべる地点・観察する場所】",...c.sites.map((s,i)=>(i+1)+". "+s.name+(s.country?"（"+s.country+"）":"")),"");
    if(c.prompt)lines.push("【観察の問い】",c.prompt,"");
    if(c.facts.length)lines.push("【資料の手がかり】",...c.facts.map(f=>f.label+"："+f.value),"");
    for(const [key,label] of Object.entries(FIELD_LABELS))lines.push("【"+label+"】",fields.fields[key]||"（未記入）","");
    if(c.caution)lines.push("【資料を使うときの約束】",c.caution,"");
    lines.push("【参照できる資料・出典】","掲載した資料をすべて観察したことを示す記録ではありません。");
    c.materials.forEach((m,i)=>{lines.push((i+1)+". "+m.label+"｜"+kindLabel(m.kind));if(m.author)lines.push("作成者："+m.author);if(m.source)lines.push(m.source);if(m.license)lines.push("利用条件："+m.license+(m.licenseUrl?" "+m.licenseUrl:""));});
    if(c.worksheet)lines.push("","【つづきの学び】",c.worksheet.label,c.worksheet.href);
    return lines.join("\n");
  }


  // Portable lesson evidence: allowlisted identities only, never learner prose or URLs in a reference.
  const LEARNING_CATALOG=Object.freeze({
    civilization:[
      ["c12","12世紀・祈りの建築",[["アンコール・ワット","カンボジア","https://whc.unesco.org/en/list/668"],["シャルトル大聖堂","フランス","https://whc.unesco.org/en/list/81"]],"遠く離れた地域で、祈りの建築にどんな共通点と違いがある？"],
      ["c15","15世紀・都市と政治・暮らし",[["マチュ・ピチュ","ペルー","https://whc.unesco.org/en/list/274"],["紫禁城（北京の皇宮）","中国","https://whc.unesco.org/en/list/439"]],"建物の目的、土地の使い方、資料の年代の幅を比べよう。"],
      ["c17","17世紀・城と記念建築",[["姫路城","日本","https://whc.unesco.org/en/list/661"],["タージ・マハル","インド","https://whc.unesco.org/en/list/252"]],"同じ世紀でも、建物の目的と工事の時期はどう違う？"]
    ],
    architecture:[
      ["giza","ギザのピラミッド",[["ギザのピラミッド","エジプト","https://whc.unesco.org/en/list/86/"]],"段の幅を変えると輪郭はどう変わる？"],
      ["himeji","姫路城",[["姫路城","日本","https://whc.unesco.org/en/list/661/"]],"木・壁・屋根の役割はどう違う？"],
      ["machu","マチュ・ピチュ",[["マチュ・ピチュ","ペルー","https://whc.unesco.org/en/list/274/"]],"同じ雨でも出口の有無で残る水はどう変わる？"]
    ],
    culture:[
      ["washoku","和食","日本","https://ich.unesco.org/en/RL/washoku-traditional-dietary-cultures-of-the-japanese-notably-for-the-new-year-00869"],
      ["wood","木造建築を守り伝える技術","日本","https://ich.unesco.org/en/RL/traditional-skills-techniques-and-knowledge-for-the-conservation-and-transmission-of-wooden-architecture-in-japan-02293"],
      ["krama","クロマー（伝統的な織物）","カンボジア","https://ich.unesco.org/en/RL/cultural-practices-and-expressions-linked-to-krama-a-traditional-woven-textile-in-cambodia-02115"],
      ["sbek","スバエク・トム（影絵芝居）","カンボジア","https://ich.unesco.org/en/RL/sbek-thom-khmer-shadow-theatre-00108"],
      ["ceviche","セビーチェの食文化","ペルー","https://ich.unesco.org/en/RL/ceviche-an-expression-of-traditional-peruvian-cuisine-01952"],
      ["taquile","タキーレ島の織物技術","ペルー","https://ich.unesco.org/en/RL/taquile-and-its-textile-art-00166"]
    ],
    conservation:[
      ["machu","マチュ・ピチュ",[["マチュ・ピチュ","ペルー","https://whc.unesco.org/en/list/274"],["世界遺産委員会の決議","ペルー","https://whc.unesco.org/en/decisions/9104"]],"観光・安全・地域の暮らしを考えて対策を選ぼう。"],
      ["angkor","アンコール",[["アンコール","カンボジア","https://whc.unesco.org/en/list/668"],["世界遺産委員会の決議","カンボジア","https://whc.unesco.org/en/decisions/8787"]],"建物の保存と住民の参加を考えよう。"],
      ["reef","グレート・バリア・リーフ",[["グレート・バリア・リーフ","オーストラリア","https://whc.unesco.org/en/list/154/"],["世界遺産委員会の決議","オーストラリア","https://whc.unesco.org/en/decisions/9108"]],"海の環境について短期・長期の取り組みを考えよう。"]
    ]
  });
  const LEARNING_TITLES=Object.freeze({civilization:"同時代の世界文明比較",architecture:"建築のひみつ探検",culture:"世界の文化と暮らし探検",conservation:"世界遺産保護ミッション"});
  const LEARNING_CAUTION=Object.freeze({
    civilization:"年代の幅は工事が続いた期間を意味しない。比較した建築・年代は元の教材で確認する。",
    architecture:"操作模型は簡略化された学習用の模型。実物の断面・寸法・強度・排水量を示さない。",
    culture:"無形文化遺産は世界遺産と別の制度。個別の実践例は国全体を代表しない。",
    conservation:"架空の予算・状況を使う学習。実際の費用・効果や政策の評価ではない。"
  });
  function learningContext(ref){
    if(!plain(ref)||ref.kind!=="learning"||!Object.hasOwn(LEARNING_CATALOG,ref.activity)||!Array.isArray(ref.ids)||ref.ids.length!==(ref.activity==="culture"?2:1)||new Set(ref.ids).size!==ref.ids.length||Object.keys(ref).some(k=>!["kind","activity","ids"].includes(k)))return null;
    const selected=ref.ids.map(id=>LEARNING_CATALOG[ref.activity].find(r=>r[0]===id));if(selected.some(r=>!r))return null;
    const culture=ref.activity==="culture",first=selected[0];
    const sources=culture?selected.map(r=>[r[1],r[2],r[3]]):first[2];
    const places=ref.activity==="conservation"?sources.slice(0,1):sources;
    const title=LEARNING_TITLES[ref.activity]+"｜"+selected.map(r=>r[1]).join(" × ");
    return {ref:{kind:"learning",activity:ref.activity,ids:ref.ids.slice()},title,prompt:culture?"材料・道具・受け継ぐ人を比べて、共通点と違いを説明しよう。":first[3],
      sites:places.map(([name,country])=>({name,country})),
      facts:[{label:"記録の範囲",value:"教材の選択テーマと、自分が記入した文章。操作状態や回答の復元、観察完了の判定は行いません。"}],
      materials:sources.map(([name,country,source])=>({label:name+"｜UNESCO公式資料",kind:"explanation",source})),
      caution:LEARNING_CAUTION[ref.activity]+" 記入文は学習者自身の考察であり、訪問・観察スタンプを増やしません。"};
  }
  function learningHref(ref){
    const c=learningContext(ref);return c?"flight/"+c.ref.activity+".html?lesson="+c.ref.ids.join(","):null;
  }
  function lessonIds(activity,value){
    if(typeof value!=="string"||value.length>100)return null;
    const c=learningContext({kind:"learning",activity,ids:value.split(",")});return c?c.ref.ids:null;
  }
  function learningBackup(ref,fields,now=new Date().toISOString()){
    const c=learningContext(ref);if(!c)return failure("reference","対応していない探検テーマです。");
    const checked=normalizeFields(fields);if(!checked.ok)return checked;
    if(!Object.values(checked.fields).some(v=>v.trim()))return failure("empty","自分の気づきや考えを一つ書いてから持ち帰りましょう。");
    const date=validDate(now);if(!date)return failure("date","端末の日付を確認してください。");
    const snapshot={version:SCHEMA_VERSION,records:[{ref:c.ref,...checked.fields,createdAt:date,updatedAt:date}]};
    const text=backupText(snapshot.records,learningContext);
    return text?{ok:true,text}:failure("format","発見シートの形式を確認してください。");
  }
  // Direct user action only; no storage reads or writes, no transfer via query text.
  function downloadLearning(ref,fields){
    const result=learningBackup(ref,fields);if(!result.ok)return result;
    let url=null,a=null;
    try{
      url=URL.createObjectURL(new Blob([result.text],{type:"application/json;charset=utf-8"}));
      a=document.createElement("a");a.href=url;a.download="heritage-learning-"+ref.activity+"-"+ref.ids.join("-")+".json";document.body.append(a);a.click();a.remove();const u=url;setTimeout(()=>URL.revokeObjectURL(u),1000);
      return {ok:true,message:"発見シートJSONの保存を開始しました。入口の発見シートで「バックアップを復元」を選んで追加してください。同じ資料の既存記録は上書きしません。"};
    }catch(e){a?.remove();if(url)URL.revokeObjectURL(url);return failure("download","書き出せませんでした。入力は残っています。");}
  }
  const ACTIVITY_LABELS=Object.freeze({all:"すべて",museum:"写真・歴史資料",geology:"地形・実験",flight:"空の旅",learning:"文明・建築・文化・保護"});
  function activityGroup(kind){
    if(["atlas","exhibit","gallery"].includes(kind))return "museum";
    if(["geology","geology-stages","geology-cross","geology-model"].includes(kind))return "geology";
    if(kind==="flight")return "flight";
    if(kind==="learning")return "learning";
    return "other";
  }
  function searchKey(text){
    return String(text??"").normalize("NFKC").toLowerCase().replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
  }
  // Derive a read-only view from canonical saved records. No storage mutation or request.
  function listSheets(records,resolver,options={}){
    const group=Object.hasOwn(ACTIVITY_LABELS,options.group)?options.group:"all";
    const terms=searchKey(String(options.query??"").slice(0,100)).trim().split(/\s+/).filter(Boolean);
    const rows=[];
    for(const record of records){
      const context=resolve(record.ref,resolver);if(!context)continue;
      const c=contextParts(context),category=activityGroup(context.ref.kind);
      const hasQuestion=!!record.question.trim();
      if(group!=="all"&&group!==category||options.questionsOnly&&!hasQuestion)continue;
      const haystack=searchKey([c.title,...c.sites.flatMap(s=>[s.name,s.country]),record.observation,record.reasoning,record.question].join(" "));
      if(!terms.every(term=>haystack.includes(term)))continue;
      rows.push({record,context:c,category,hasQuestion});
    }
    return rows.sort((a,b)=>b.record.updatedAt.localeCompare(a.record.updatedAt));
  }
  function mount(api){
    if(typeof document==="undefined"||typeof api?.resolveContext!=="function")throw new Error("EarthDiscovery requires a document and resolveContext.");
    if(document.getElementById("ef-discovery-dialog"))throw new Error("EarthDiscovery is already mounted.");
    const resolver=api.resolveContext;
    let state=readStore(api.storage,resolver),active=false,context=null,draft=null,baseline="",priorFocus=null,pendingImport=null,fileSequence=0,view="list",monochrome=false,printBlank=false;
    let listQuery="",listGroup="all",questionsOnly=false;
    const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
    const button=(label,action)=>{const b=el("button","",label);b.type="button";b.dataset.ed=action;return b;};
    const dlg=el("dialog","ed-dialog");dlg.id="ef-discovery-dialog";dlg.setAttribute("aria-labelledby","ed-title");
    const shell=el("div","ed-shell"),nav=el("header","ed-nav"),brand=el("div","ed-brand");
    brand.append(el("span","ed-eyebrow","MANABITANE · DISCOVERY"),el("strong","","発見シート"));
    const closeButton=button("とじる ×","close");closeButton.setAttribute("aria-label","発見シートを閉じる");nav.append(brand,closeButton);
    const main=el("main","ed-scroll"),status=el("p","ed-status");main.dataset.edContent="";status.dataset.edStatus="";status.setAttribute("role","status");status.setAttribute("aria-live","polite");
    const fileInput=el("input","");fileInput.type="file";fileInput.accept="application/json,.json";fileInput.hidden=true;fileInput.dataset.edFile="";
    shell.append(nav,main,status,fileInput);dlg.append(shell);document.body.append(dlg);
    const printRoot=el("article","ed-print-root");printRoot.dataset.edPrint="";document.body.append(printRoot);
    const fieldsOf=r=>Object.fromEntries(Object.keys(FIELD_LIMITS).map(k=>[k,r?.[k]||""]));
    const isDirty=()=>!!draft&&JSON.stringify(draft)!==baseline;
    function say(message,error=false){status.textContent=message;status.dataset.level=error?"error":"info";status.setAttribute("aria-live",error?"assertive":"polite");}
    function refresh(){state=readStore(api.storage,resolver);return state;}
    function changed(){try{api.onChange?.();}catch(e){/* Saved data must remain available even if a host refresh fails. */}}
    function heading(text){const h=el("h2","ed-title",text);h.id="ed-title";h.tabIndex=-1;return h;}
    function focusHeading(){main.scrollTop=0;main.querySelector("#ed-title")?.focus({preventScroll:true});}
    function confirmDiscard(){return !isDirty()||window.confirm("まだ保存していない変更があります。必要なら、この端末への保存かTXT保存をしてください。変更を捨てて移動しますか？");}
    function currentRecord(){return context?state.records.find(r=>refKey(r.ref)===refKey(context.ref)):null;}
    function currentFields(){return normalizeFields(draft);}
    function dateLabel(value){try{return new Date(value).toLocaleString("ja-JP");}catch(e){return value;}}
    function addLink(host,label,url){const a=el("a","",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";host.append(a);return a;}
    function showStorageMessage(){if(!state.ok)say(state.message,true);}
    function renderList(){
      view="list";context=null;draft=null;baseline="";pendingImport=null;main.replaceChildren();main.dataset.edView="list";
      main.append(heading("保存した発見シート"),el("p","ed-intro","見つけたことを、根拠といっしょに残そう。名前は不要です。記録はこの端末だけに保存します。"));
      const count=el("p","ed-count",state.records.length+" / "+MAX_RECORDS+" 件を保存");count.dataset.edCount="";main.append(count);
      const tools=el("div","ed-actions"),backup=button("JSONでバックアップ","backup"),restore=button("バックアップを復元","import");backup.disabled=!state.ok||!state.records.length;restore.disabled=!state.ok;tools.append(backup,restore);main.append(tools);
      main.append(el("p","ed-hint","復元では、同じ資料のシートはこの端末の内容を残し、新しいシートだけを追加します。"));
      if(state.ok&&state.records.length){
        const filters=el("section","ed-list-filters");
        const label=el("label","ed-search-label","遺産名・自分の言葉からさがす");label.htmlFor="ed-list-search";
        const searchRow=el("div","ed-search-row"),search=el("input","ed-search");
        search.id="ed-list-search";search.type="search";search.maxLength=100;search.placeholder="例：富士山、石、次の問い";search.value=listQuery;search.dataset.edSearch="";search.autocomplete="off";
        searchRow.append(search,button("条件をクリア","list-clear"));filters.append(label,searchRow);
        const groups=el("div","ed-list-groups");groups.setAttribute("role","group");groups.setAttribute("aria-label","活動でしぼりこむ");
        Object.entries(ACTIVITY_LABELS).forEach(([key,title])=>{
          const b=button(title,"list-group");b.dataset.edGroup=key;b.setAttribute("aria-pressed",String(listGroup===key));groups.append(b);
        });
        const questions=button("次の問いがあるシートだけ","list-questions");questions.dataset.edQuestions="";questions.setAttribute("aria-pressed",String(questionsOnly));
        filters.append(groups,questions,el("p","ed-hint","記入した問いを見直すための表示です。理解度や達成度の判定ではありません。"));
        main.append(filters);
      }
      const result=el("p","ed-list-result");result.dataset.edListResult="";result.setAttribute("role","status");main.append(result);
      const grid=el("div","ed-record-grid");grid.dataset.edRecords="";main.append(grid);
      renderRows();showStorageMessage();
    }
    function renderRows(){
      const grid=main.querySelector("[data-ed-records]"),result=main.querySelector("[data-ed-list-result]");if(!grid||!result)return;
      const rows=listSheets(state.records,resolver,{query:listQuery,group:listGroup,questionsOnly});
      result.textContent=state.ok?rows.length+" / "+state.records.length+" 件を表示（更新が新しい順）":"保存したシートを読み取れません。";
      grid.replaceChildren();
      rows.forEach(({record,context:c,category,hasQuestion},index)=>{
        const card=el("article","ed-record"),openButton=button("ひらいて編集する →","edit");openButton.dataset.edIndex=String(index);openButton._edRef=clone(record.ref);card.dataset.edRecord=String(index);
        card.append(el("span","ed-record-type",ACTIVITY_LABELS[category]||"その他の活動"),el("h3","",c.title),el("p","ed-hint","更新："+dateLabel(record.updatedAt)));
        const excerpt=record.observation.trim()?record.observation:record.reasoning.trim()?record.reasoning:"";
        if(excerpt)card.append(el("p","ed-record-excerpt",excerpt));
        if(hasQuestion){const q=el("div","ed-record-question");q.append(el("strong","","次の問い"),el("p","ed-record-excerpt",record.question));card.append(q);}
        card.append(openButton);grid.append(card);
      });
      if(!rows.length){
        const message=!state.ok?"保存先または保存データを確認してください。元の記録は変更していません。":state.records.length?"条件に合うシートはありません。「条件をクリア」で、すべての記録に戻れます。":"まだシートはありません。展示やフライトの「発見シート」から、好きな資料を選んで始められます。";
        grid.append(el("p","ed-empty",message));
      }
    }
    function syncListFilters(){
      main.querySelectorAll("[data-ed-group]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.edGroup===listGroup)));
      main.querySelector("[data-ed-questions]")?.setAttribute("aria-pressed",String(questionsOnly));
      renderRows();
    }
    function appendContext(host,c,printing=false){
      const sites=el("div",printing?"ed-print-sites":"ed-sites");
      c.sites.forEach((site,index)=>{const card=el("section","ed-site");card.append(el("span","ed-site-code",String.fromCharCode(65+index)),el("h3","",site.name),el("p","",site.country));sites.append(card);});
      if(c.sites.length)host.append(sites);
      if(c.prompt){const question=el("section","ed-prompt");question.append(el("strong","","観察の問い"),el("p","",c.prompt));host.append(question);}
      if(c.facts.length){const clues=el("section","ed-clues");clues.append(el("h3","","資料の手がかり"));const dl=el("dl","");c.facts.forEach(f=>{const row=el("div","");row.append(el("dt","",f.label),el("dd","",f.value));dl.append(row);});clues.append(dl);host.append(clues);}
    }
    function appendMaterials(host,c,printing=false){
      const section=el("section",printing?"ed-print-sources":"ed-sources");section.append(el("h3","","参照できる資料・出典"),el("p","ed-hint","資料の種類を確かめて、どこから考えたかを書こう。掲載資料をすべて観察したことを示す記録ではありません。"));
      const list=el("ol","");
      c.materials.forEach(m=>{const item=el("li","");item.append(el("strong","",m.label),el("span","ed-kind",kindLabel(m.kind)));if(m.author)item.append(el("p","","作成者："+m.author));if(m.source){addLink(item,printing?m.source:"原本・参考資料を開く ↗",m.source);}if(m.license){const rights=el("p","","利用条件："+m.license+(printing&&m.licenseUrl?" "+m.licenseUrl:""));if(!printing&&m.licenseUrl)addLink(rights,"ライセンス ↗",m.licenseUrl);item.append(rights);}list.append(item);});
      if(!c.materials.length)section.append(el("p","ed-hint","この活動の手がかりは、上の資料の説明で確認できます。"));else section.append(list);
      if(c.caution)section.append(el("p","ed-caution",c.caution));
      if(c.worksheet){const more=el("p","ed-more");addLink(more,c.worksheet.label+(printing?"\n"+c.worksheet.href:" ↗"),c.worksheet.href);section.append(more);}
      host.append(section);
    }
    function renderEditor(){
      view="editor";pendingImport=null;main.replaceChildren();main.dataset.edView="editor";
      const c=contextParts(context),back=button("← 保存したシート","back");main.append(back,heading(c.title));
      main.append(el("p","ed-intro","見えたこと → 根拠から考えたこと → 次の問い。書けるところからで大丈夫。名前は不要です。"));
      appendContext(main,c);
      const form=el("div","ed-writing"),labels={observation:"形・色・位置など、資料から気づいたこと",reasoning:"どの手がかりから、そう考えた？ まだ分からないことは分けよう",question:"次に見たい場所・資料、比べたいこと"};
      Object.entries(FIELD_LIMITS).forEach(([name,max],index)=>{
        const section=el("section","ed-write-step"),label=el("label","");label.htmlFor="ed-field-"+name;label.append(el("span","ed-step-number",String(index+1)),el("strong","",FIELD_LABELS[name]));
        const hint=el("p","ed-hint",labels[name]);hint.id="ed-hint-"+name;
        const area=el("textarea","");area.id="ed-field-"+name;area.rows=name==="question"?3:5;area.maxLength=max;area.value=draft[name];area.dataset.edField=name;area.setAttribute("aria-describedby",hint.id+" ed-count-"+name);
        const counter=el("span","ed-field-count",draft[name].length+" / "+max+" 文字");counter.id="ed-count-"+name;counter.dataset.edFieldCount=name;
        section.append(label,hint,area,counter);form.append(section);
      });
      main.append(form,el("p","ed-hint","自動保存はしません。「この端末に保存」で残します。読み書きだけで訪問・観察のスタンプは増えません。"));
      const actions=el("div","ed-actions ed-save-actions"),save=button("この端末に保存","save");save.className="ed-primary";save.disabled=!state.ok;actions.append(save,button("TXTで保存","export-text"),button("印刷する","print"));main.append(actions);
      const printOptions=el("div","ed-print-options"),mono=button(monochrome?"印刷：白黒":"印刷：カラー","monochrome");mono.setAttribute("aria-pressed",String(monochrome));
      const modes=el("div","ed-print-modes");modes.setAttribute("role","group");modes.setAttribute("aria-label","印刷する記述");
      for(const [action,label,pressed] of [["print-filled","記入済みを印刷",!printBlank],["print-blank","空欄ワークシート",printBlank]]){const b=button(label,action);b.setAttribute("aria-pressed",String(pressed));modes.append(b);}
      const hint=el("p","ed-hint",printBlank?"空欄版：入力した文章を紙面に載せません。資料・出典・スケッチ欄は残します。":"記入済み版：この画面の文章を印刷します。配布用には空欄ワークシートを選んでください。");hint.dataset.edPrintHint="";
      printOptions.append(modes,mono,hint);main.append(printOptions);
      appendMaterials(main,c);
      const navigation=el("div","ed-actions ed-secondary-actions");if(typeof api.onReturn==="function")navigation.append(button("資料を見直す →","return"));
      if(currentRecord()){const remove=button("このシートを削除","delete");remove.className="ed-danger";navigation.append(remove);}main.append(navigation);showStorageMessage();
    }
    function choose(ref){
      const next=resolve(ref,resolver);if(!next){say("この資料の発見シートを開けませんでした。",true);return false;}
      if(context&&refKey(context.ref)===refKey(next.ref)&&view==="editor"){focusHeading();return true;}
      if(!confirmDiscard())return false;
      context=next;printBlank=false;draft=fieldsOf(state.records.find(r=>refKey(r.ref)===refKey(next.ref)));baseline=JSON.stringify(draft);say("");renderEditor();focusHeading();return true;
    }
    function download(text,name,type){
      let url=null,a=null;try{url=URL.createObjectURL(new Blob([text],{type}));a=el("a","");a.href=url;a.download=name;dlg.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;}
      catch(e){a?.remove();if(url)URL.revokeObjectURL(url);say("ファイルを書き出せませんでした。入力は残っています。コピーや印刷で保存してください。",true);return false;}
    }
    function save(){
      if(!context||!draft)return;
      const result=saveSheet(api.storage,resolver,context.ref,draft);if(!result.ok){if(result.readOnly)state=result;say(result.message,true);return;}
      state={ok:true,records:result.records,readOnly:false};baseline=JSON.stringify(draft);renderEditor();say("この端末に保存しました。あとから編集できます。");main.querySelector('[data-ed="save"]')?.focus({preventScroll:true});changed();
    }
    function remove(){
      if(!context||!currentRecord())return;
      if(!window.confirm("この発見シートを削除しますか？ 保存した内容と、この画面の未保存の変更が消えます。訪問・観察の記録は残ります。"))return;
      const result=removeSheet(api.storage,resolver,context.ref);if(!result.ok){say(result.message,true);return;}
      state={ok:true,records:result.records,readOnly:false};renderList();say("発見シートを1件削除しました。");focusHeading();changed();
    }
    function renderImport(records){
      refresh();const plan=state.ok?planImport(state.records,records,resolver):state;
      view="import";context=null;draft=null;baseline="";pendingImport=records;main.replaceChildren();main.dataset.edView="import";
      main.append(button("← 保存したシート","back"),heading("復元するシートを確認"),el("p","ed-intro","まだ保存先は変更していません。内容を確かめてから追加します。"));
      const additions=plan.additions||[],skipped=plan.skipped||0;
      main.append(el("p","ed-import-summary","新しく追加："+additions.length+"件 ／ 端末の内容を残す重複："+skipped+"件"));
      const existing=new Set(state.records.map(r=>refKey(r.ref))),list=el("div","ed-import-list");
      records.forEach(record=>{const c=resolve(record.ref,resolver);if(!c)return;const details=el("details","ed-import-record");details.append(el("summary","",(existing.has(refKey(record.ref))?"追加しない： ":"追加： ")+metadata(c.title)));for(const [key,label] of Object.entries(FIELD_LABELS)){details.append(el("h3","",label),el("p","ed-user-text",record[key]||"（未記入）"));}list.append(details);});
      main.append(list);const confirm=button("確認したシートを追加する","confirm-import");confirm.className="ed-primary";confirm.disabled=!plan.ok||!additions.length;main.append(confirm);
      say(plan.ok?(additions.length?"同じ資料の既存シートは上書きしません。":"追加できる新しいシートはありません。既存シートはそのままです。"):plan.message,!plan.ok);focusHeading();
    }
    async function importFile(file){
      const seq=++fileSequence;if(!file)return;
      if(file.size>MAX_BACKUP_BYTES){say("ファイルが大きすぎます。192KB以下のJSONを選んでください。",true);return;}
      let text;try{text=await file.text();}catch(e){if(active&&seq===fileSequence)say("ファイルを読み取れませんでした。",true);return;}
      if(!active||seq!==fileSequence||view!=="list")return;
      const parsed=parseBackup(text,resolver);if(!parsed.ok){say(parsed.message,true);return;}renderImport(parsed.records);
    }
    function confirmImport(){
      if(view!=="import"||!pendingImport)return;
      const result=restoreSheets(api.storage,resolver,pendingImport);if(!result.ok){say(result.message,true);return;}
      state={ok:true,records:result.records,readOnly:false};const added=result.additions.length,skipped=result.skipped;renderList();say(added+"件を追加しました。重複"+skipped+"件は端末の内容を残しました。");focusHeading();changed();
    }
    function preparePrint(){
      if(!active||!context||!draft)return false;
      const checked=printBlank?{ok:true,fields:{}}:currentFields();if(!checked.ok){say(checked.message,true);return false;}
      const c=contextParts(context);printRoot.replaceChildren();printRoot.classList.toggle("ed-mono",monochrome);printRoot.classList.toggle("ed-blank",printBlank);
      const head=el("header","ed-print-head");head.append(el("span","","まなびたね｜世界遺産ちきゅうぎ"),el("h1","",printBlank?"発見ワークシート（空欄）":"発見シート"),el("h2","",c.title),el("p","","名前は不要です。資料を見て、自分の言葉でまとめよう。"));printRoot.append(head);
      const flow=el("ol","ed-print-flow");["1 見つける","2 根拠と考え","3 次の問い"].forEach(label=>flow.append(el("li","",label)));printRoot.append(flow);
      appendContext(printRoot,c,true);
      const sketch=el("section","ed-print-sketch");sketch.append(el("h2","","形・位置・共通点を描いてみよう"),el("p","","観察スケッチ。写真と同じ縮尺である必要はありません。見つけた場所へ言葉や矢印を書き足そう。"));
      const gallery=context.ref.kind==="gallery";
      const sketchGrid=el("div","ed-sketch-grid"),sketchSites=gallery?c.materials.slice(0,2).map(m=>({name:m.label})):c.sites.length?c.sites.slice(0,2):[{name:"見つけた形・しくみ"}];
      sketchSites.forEach((site,i)=>{const box=el("div","ed-sketch-box");box.append(el("strong","",(!gallery&&sketchSites.length>1?String.fromCharCode(65+i)+" · ":"")+site.name));sketchGrid.append(box);});sketch.append(sketchGrid);printRoot.append(sketch);
      Object.entries(FIELD_LABELS).forEach(([key,label],index)=>{const section=el("section","ed-print-answer");section.dataset.edPrintField=key;section.append(el("h2","",(index+1)+" · "+label),el("p","ed-user-text",printBlank?"":checked.fields[key]||"（ここに書き足せます）"));printRoot.append(section);});
      appendMaterials(printRoot,c,true);printRoot.append(el("footer","ed-print-footer","観察したことと、資料から考えたことを分けて振り返ろう。"));
      document.body.classList.add("ed-printing");return true;
    }
    function afterPrint(){document.body.classList.remove("ed-printing");}
    function open(ref=null){
      if(ref!==null&&!resolve(ref,resolver))return false;
      if(active){if(ref!==null)return choose(ref);if(!confirmDiscard())return false;refresh();say("");renderList();focusHeading();return true;}
      if(typeof dlg.showModal!=="function")return false;
      priorFocus=document.activeElement;const host=document.fullscreenElement||document.body;if(dlg.parentNode!==host)host.append(dlg);
      try{dlg.showModal();}catch(e){if(dlg.parentNode!==document.body)document.body.append(dlg);return false;}
      active=true;refresh();context=null;draft=null;baseline="";listQuery="";listGroup="all";questionsOnly=false;say("");
      if(ref===null){renderList();focusHeading();return true;}return choose(ref);
    }
    function close(){
      if(!active)return true;if(!confirmDiscard())return false;
      active=false;fileSequence++;pendingImport=null;context=null;draft=null;baseline="";afterPrint();printRoot.replaceChildren();
      try{dlg.close();}catch(e){dlg.removeAttribute("open");}
      if(dlg.parentNode!==document.body)document.body.append(dlg);
      if(priorFocus?.isConnected&&priorFocus.getClientRects().length&&!priorFocus.disabled)priorFocus.focus({preventScroll:true});return true;
    }
    function click(e){
      const b=e.target.closest("button[data-ed]");if(!b||b.disabled)return;
      switch(b.dataset.ed){
        case "close":close();break;
        case "edit":choose(b._edRef);break;
        case "list-group":if(view==="list"&&Object.hasOwn(ACTIVITY_LABELS,b.dataset.edGroup)){listGroup=b.dataset.edGroup;syncListFilters();}break;
        case "list-questions":if(view==="list"){questionsOnly=!questionsOnly;syncListFilters();}break;
        case "list-clear":if(view==="list"){listQuery="";listGroup="all";questionsOnly=false;const search=main.querySelector("[data-ed-search]");if(search){search.value="";search.focus();}syncListFilters();}break;
        case "back":if(confirmDiscard()){fileSequence++;refresh();say("");renderList();focusHeading();}break;
        case "save":save();break;
        case "delete":remove();break;
        case "return":{const ref=context?clone(context.ref):null;if(ref&&close())api.onReturn?.(ref);break;}
        case "export-text":if(context&&draft){const checked=currentFields();if(!checked.ok)say(checked.message,true);else if(download(textReport(checked.fields,context),"world-heritage-discovery.txt","text/plain;charset=utf-8"))say("TXTの保存を開始しました。端末内のシートへ保存する場合は「この端末に保存」を押してください。");}break;
        case "backup":{refresh();if(!state.ok){say(state.message,true);break;}const text=backupText(state.records,resolver);if(text&&download(text,"world-heritage-discovery-backup.json","application/json;charset=utf-8"))say("バックアップの保存を開始しました。観察の文章も含まれるので、大切に保管してください。");break;}
        case "import":fileInput.value="";fileInput.click();break;
        case "confirm-import":confirmImport();break;
        case "print-filled":
        case "print-blank":
          if(view==="editor"){
            printBlank=b.dataset.ed==="print-blank";
            main.querySelector('[data-ed="print-filled"]')?.setAttribute("aria-pressed",String(!printBlank));
            main.querySelector('[data-ed="print-blank"]')?.setAttribute("aria-pressed",String(printBlank));
            const hint=main.querySelector("[data-ed-print-hint]");if(hint)hint.textContent=printBlank?"空欄版：入力した文章を紙面に載せません。資料・出典・スケッチ欄は残します。":"記入済み版：この画面の文章を印刷します。配布用には空欄ワークシートを選んでください。";
            afterPrint();printRoot.replaceChildren();
          }
          break;
        case "monochrome":monochrome=!monochrome;b.setAttribute("aria-pressed",String(monochrome));b.textContent=monochrome?"印刷：白黒":"印刷：カラー";break;
        case "print":if(preparePrint()){try{window.print();}catch(err){afterPrint();say("印刷を開始できませんでした。TXT保存も利用できます。",true);}}break;
      }
    }
    function input(e){if(view==="list"&&e.target.matches("[data-ed-search]")){listQuery=e.target.value.slice(0,100);renderRows();return;}const name=e.target.dataset.edField;if(!draft||!Object.hasOwn(FIELD_LIMITS,name))return;draft[name]=e.target.value;const counter=main.querySelector('[data-ed-field-count="'+name+'"]');if(counter)counter.textContent=draft[name].length+" / "+FIELD_LIMITS[name]+" 文字";say(isDirty()?"まだ端末に保存していない変更があります。":"保存した内容を表示しています。");}
    function cancel(e){e.preventDefault();e.stopPropagation();close();}
    function keydown(e){
      e.stopPropagation();if(e.key!=="Tab")return;
      const targets=[...dlg.querySelectorAll('button:not(:disabled),a[href],textarea,input:not([type="file"]),summary')].filter(n=>n.tabIndex>=0&&n.getClientRects().length&&!n.closest("[hidden]"));
      if(!targets.length){e.preventDefault();return;}const first=targets[0],last=targets.at(-1);
      if(e.shiftKey&&(document.activeElement===first||!targets.includes(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
    const fileChange=()=>{const file=fileInput.files?.[0];fileInput.value="";importFile(file);};
    const beforePrint=()=>{if(active&&context)preparePrint();};
    dlg.addEventListener("click",click);dlg.addEventListener("input",input);dlg.addEventListener("cancel",cancel);dlg.addEventListener("keydown",keydown);fileInput.addEventListener("change",fileChange);
    window.addEventListener("beforeprint",beforePrint);window.addEventListener("afterprint",afterPrint);
    return {
      open,close,active:()=>active,
      stats:()=>({count:state.records.length,limit:MAX_RECORDS,readOnly:!!state.readOnly,dirty:isDirty(),refs:state.records.map(r=>clone(r.ref))}),
      destroy(){if(!close())return false;window.removeEventListener("beforeprint",beforePrint);window.removeEventListener("afterprint",afterPrint);dlg.remove();printRoot.remove();return true;}
    };
  }
  const lib={VERSION,SCHEMA_VERSION,STORAGE_KEY,MAX_RECORDS,MAX_BACKUP_BYTES,FIELD_LIMITS,safeRef,resolve,normalizeFields,normalizeRecord,normalizeSnapshot,parseBackup,readStore,saveSheet,removeSheet,planImport,restoreSheets,backupText,textReport,learningContext,learningHref,lessonIds,learningBackup,downloadLearning,activityGroup,searchKey,listSheets,mount};
  if(typeof module==="object"&&module.exports)module.exports=lib;else root.EarthDiscovery=lib;
})(typeof window!=="undefined"?window:globalThis);
