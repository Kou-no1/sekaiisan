/* 同時代の世界文明比較 — curated source-based chronology, local-only. */
(function(root){
"use strict";
const VERSION="1.0.0";
const ERAS=[
 {id:"c12",century:12,start:1101,end:1200,theme:"祈りの建築",prompt:"遠く離れた地域で、人々は祈りのための建物をどのようにつくったのだろう？",sites:[
  {key:"w-668",name:"アンコール・ワット",country:"カンボジア（東南アジア）",period:"12世紀前半（おおよその時期）",events:[{start:1101,end:1150,kind:"approx",label:"12世紀前半"}],use:"王の寺院として造られ、当初はヒンドゥー教のヴィシュヌ神にささげられた。",design:"堀・参道・塔や回廊の配置に注目しよう。",sources:[["UNESCO｜アンコール","https://whc.unesco.org/en/list/668"],["APSARA National Authority｜アンコール・ワット","https://apsaraauthority.gov.kh/2021/06/14/angkor-wat/"]]},
  {key:"w-81",name:"シャルトル大聖堂",country:"フランス（ヨーロッパ）",period:"1145年から部分的建築、1194年の火災後に再建",events:[{start:1145,end:1145,kind:"point",label:"部分的な建築開始"},{start:1194,end:1194,kind:"point",label:"火災後の再建開始"}],use:"キリスト教の大聖堂で、聖母マリアへの巡礼の目的地でもあった。",design:"高い身廊、彫刻、ステンドグラスの役割を考えよう。",sources:[["UNESCO｜シャルトル大聖堂","https://whc.unesco.org/en/list/81"]]}
 ],quiz:{question:"年表から確かめられることはどれ？",choices:["二つは12世紀に関わる宗教建築である。","二つはまったく同じ年に完成した。","二つは同じ宗教の建物だった。"],correct:0,explain:"どちらも12世紀に関わる祈りの建築だが、宗教・造られた時期・建築の特徴は異なる。"}},
 {id:"c15",century:15,start:1401,end:1500,theme:"都市と政治・暮らし",prompt:"山地の都市と都の宮殿では、土地の使い方や建物の役割にどんな違いがある？",sites:[
  {key:"w-274",name:"マチュ・ピチュ",country:"ペルー（南アメリカ）",period:"15世紀に建造（年の特定はしない）",events:[{start:1401,end:1500,kind:"approx",label:"15世紀という年代の幅"}],use:"インカ文明の遺跡。宗教・生活・農業などに関わるさまざまな構造が残る。",design:"山の尾根に沿う石の建物と段々畑に注目しよう。",sources:[["UNESCO｜マチュ・ピチュ","https://whc.unesco.org/en/list/274"]]},
  {key:"w-439",name:"紫禁城（北京の皇宮）",country:"中国（東アジア）",period:"1406〜1420年に建設",events:[{start:1406,end:1420,kind:"range",label:"皇宮の建設"}],use:"明・清の皇帝が住み、政治や宮廷の儀礼の中心となった。",design:"中心の軸に沿う建物の並びと左右対称の計画を見てみよう。",pinNote:"登録遺産は北京と瀋陽の皇宮。既存地球儀のピンは瀋陽側にあるため、北京の建物の正確な位置を示さない。北京については下のUNESCO資料で確認しよう。",sources:[["UNESCO｜北京と瀋陽の明・清王朝皇宮","https://whc.unesco.org/en/list/439"]]}
 ],quiz:{question:"マチュ・ピチュが紫禁城より早く完成したといえる？",choices:["15世紀なので必ず早い。","この資料だけでは建造・完成の順序は特定できない。","同じ15世紀なので必ず同じ日に完成した。"],correct:1,explain:"マチュ・ピチュの資料は世紀単位、紫禁城は建設年の範囲を示す。情報の細かさが違うため、正確な順序は決められない。"}},
 {id:"c17",century:17,start:1601,end:1700,theme:"城と記念建築",prompt:"同じ17世紀でも、城と墓では目的や材料、形がどのように違うのだろう？",sites:[
  {key:"himeji",name:"姫路城",country:"日本（東アジア）",period:"1601〜1609年の大改築・天守完成",events:[{start:1601,end:1609,kind:"range",label:"大改築から天守完成まで"}],use:"城主の拠点となり、守りの仕組みを備えた城。",design:"木造の建物、白い漆喰の壁、石垣や門の役割を考えよう。",sources:[["UNESCO｜姫路城","https://whc.unesco.org/en/list/661"],["姫路市｜姫路城の歴史","https://www.city.himeji.lg.jp/castle/0000007750.html"]]},
  {key:"w-252",name:"タージ・マハル",country:"インド（南アジア）",period:"1632〜1648年（UNESCO詳細説明の主な建設期間）",events:[{start:1632,end:1648,kind:"range",label:"主な建設期間"}],use:"ムガル皇帝シャー・ジャハーンが妻をしのんで建てた墓廟。",design:"白い大理石、ドーム、庭園と建物の配置に注目しよう。",pinNote:"UNESCOの概要では1631年から、詳細説明では1632年からと記載。周囲の施設は1653年に完成とされる。ここでは詳細説明の主建設期間を比較する。",sources:[["UNESCO｜タージ・マハル","https://whc.unesco.org/en/list/252"]]}
 ],quiz:{question:"示された工事期間をくらべて、正しいものは？",choices:["タージ・マハルの主な建設は、姫路城の天守完成より前。","二つとも同じ17世紀なので同時に工事をした。","姫路城の天守完成のあとに、タージ・マハルの主な建設が始まった。"],correct:2,explain:"1609年の天守完成は1632年の主建設開始より前。同じ世紀でも、示した工事期間は重ならない。"}}
];
function deepFreeze(o){if(o&&typeof o==="object"){Object.values(o).forEach(deepFreeze);Object.freeze(o);}return o;}
deepFreeze(ERAS);
const eraFor=id=>ERAS.find(e=>e.id===id)||null;
function segments(era,site){
 if(!era||!site||!Array.isArray(site.events))return [];
 const span=era.end-era.start+1;
 return site.events.filter(v=>["range","approx","point"].includes(v.kind)&&Number.isInteger(v.start)&&Number.isInteger(v.end)&&v.start>=era.start&&v.end<=era.end&&v.start<=v.end&&(v.kind!=="point"||v.start===v.end)).map(v=>({...v,left:(v.start-era.start)/span*100,width:v.kind==="point"?0:(v.end-v.start+1)/span*100}));
}
const LABELS=Object.freeze({similar:"同じところ",different:"ちがうところ・その根拠",question:"次に調べたい問い"});
function report(era,notes){
 if(!era)return "";
 const lines=["まなびたね｜同時代の世界文明比較",era.century+"世紀・"+era.theme,era.prompt,""];
 for(const [i,s] of era.sites.entries()){
  lines.push((i?"B":"A")+" "+s.name+"（"+s.country+"）",s.period,"用途："+s.use,"観察のヒント："+s.design);
  if(s.pinNote)lines.push("注意："+s.pinNote);
  s.sources.forEach(([label,url])=>lines.push(label+" "+url));lines.push("");
 }
 lines.push("年代の幅は工事が連続したことを示さない。登録年・撮影年とは異なる。","");
 for(const [k,label] of Object.entries(LABELS))lines.push("【"+label+"】",String(notes?.[k]??"").slice(0,300)||"（未記入）","");
 return lines.join("\n");
}
function mount(doc){
 const nav=doc.querySelector("[data-cv-eras]"),content=doc.querySelector("[data-cv-content]"),status=doc.querySelector("[data-cv-status]");
 if(!nav||!content||!status)return;
 const state=new Map(ERAS.map(e=>[e.id,{notes:{similar:"",different:"",question:""},answer:null}]));
 let active=eraFor(root.EarthDiscovery?.lessonIds("civilization",new URLSearchParams(root.location.search).get("lesson"))?.[0])||ERAS[0];
 const el=(tag,cls,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
 const btn=(text)=>{const n=el("button","",text);n.type="button";return n;};
 function link(text,href,blank=true){const a=el("a","cv-link",text);a.href=href;if(blank){a.target="_blank";a.rel="noopener noreferrer";}return a;}
 function render(){
  content.replaceChildren();status.textContent="";
  nav.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.cvEra===active.id)));
  const saved=state.get(active.id),head=el("section","cv-head");
  head.append(el("p","cv-kicker","TIME COMPARISON · "+active.century),el("h2","",active.century+"世紀｜"+active.theme),el("p","",active.prompt));content.append(head);
  const time=el("section","cv-timeline");time.append(el("h3","","同じ時間のものさし"),el("p","cv-small","帯は資料が示す建設期間、斜線の帯はおおよその年代の幅、点は出来事の年。斜線の帯は工事がずっと続いたという意味ではない。"));
  const ticks=el("div","cv-ticks");[active.start,active.start+24,active.start+49,active.start+74,active.end].forEach(y=>ticks.append(el("span","",String(y))));time.append(ticks);
  active.sites.forEach((s,i)=>{
   const row=el("div","cv-time-row"),label=el("p","cv-time-label",(i?"B":"A")+" · "+s.name+"｜"+s.period),track=el("div","cv-track");track.setAttribute("aria-hidden","true");
   segments(active,s).forEach(v=>{const bar=el("span","cv-segment cv-"+v.kind);bar.style.left=v.left+"%";if(v.kind!=="point")bar.style.width=v.width+"%";bar.title=v.label;track.append(bar);});
   row.append(label,track);time.append(row);
  });
  time.append(el("p","cv-small","表示する年代はそれぞれの建築・出来事の一部。遺産全体の歴史や世界遺産登録年を表すものではありません。"));content.append(time);
  const grid=el("div","cv-pair");active.sites.forEach((s,i)=>{
   const card=el("article","cv-card");card.dataset.cvSite=s.key;card.append(el("p","cv-kicker",(i?"B":"A")+" · "+s.country),el("h3","",s.name),el("p","cv-period",s.period),el("h4","","何のため？"),el("p","",s.use),el("h4","","どこに注目？"),el("p","",s.design));
   const map=link("登録遺産を地球儀で見る ↗","../index.html#"+s.key);map.dataset.cvGlobe=s.key;card.append(map);
   if(s.pinNote)card.append(el("p","cv-caution",s.pinNote));
   const sources=el("div","cv-sources");sources.append(el("strong","","出典（年代・特徴）"));s.sources.forEach(([label,url])=>sources.append(link(label+" ↗",url)));card.append(sources);grid.append(card);
  });content.append(grid);
  const quiz=el("section","cv-panel");quiz.append(el("h3","","年表チャレンジ"),el("p","",active.quiz.question));
  const choices=el("div","cv-choices"),feedback=el("p","cv-feedback");feedback.dataset.cvFeedback="";feedback.setAttribute("role","status");
  function showAnswer(){
   choices.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",String(saved.answer===i)));
   feedback.textContent=saved.answer===null?"":(saved.answer===active.quiz.correct?"正解！ ":"年表と資料を見直そう。 ")+active.quiz.explain;
  }
  active.quiz.choices.forEach((choice,i)=>{const b=btn(choice);b.dataset.cvChoice=String(i);b.addEventListener("click",()=>{saved.answer=i;showAnswer();});choices.append(b);});
  quiz.append(choices,feedback);content.append(quiz);showAnswer();
  const work=el("section","cv-panel");work.append(el("h3","","わたしの発見"),el("p","cv-small","名前は不要。入力はこのページを開いている間だけ残るよ。残したいときはTXTか印刷を選ぼう。"));
  Object.entries(LABELS).forEach(([key,label])=>{
   const box=el("div","cv-writing"),l=el("label","",label),t=el("textarea",""),print=el("p","cv-print-note",saved.notes[key]||"（ここに書き足せます）");l.htmlFor="cv-"+key;t.id=l.htmlFor;t.dataset.cvNote=key;t.maxLength=300;t.rows=3;t.value=saved.notes[key];t.addEventListener("input",()=>{saved.notes[key]=t.value;print.textContent=t.value||"（ここに書き足せます）";});box.append(l,t,print);work.append(box);
  });
  const actions=el("div","cv-actions"),txt=btn("TXTで持ち帰る"),print=btn("A4で印刷する");txt.dataset.cvExport="";print.dataset.cvPrint="";
  txt.addEventListener("click",()=>{let url;try{url=URL.createObjectURL(new Blob([report(active,saved.notes)],{type:"text/plain;charset=utf-8"}));const a=el("a","");a.href=url;a.download="heritage-"+active.id+".txt";doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent="TXTの保存を開始しました。";}catch(e){if(url)URL.revokeObjectURL(url);status.textContent="書き出せませんでした。入力をコピーするか印刷してください。";}});
  print.addEventListener("click",()=>window.print());
  const transfer=btn("発見シートJSONで持ち帰る");transfer.dataset.learningExport="";
  transfer.addEventListener("click",()=>{const result=root.EarthDiscovery?.downloadLearning({kind:"learning",activity:"civilization",ids:[active.id]},{observation:saved.notes.similar,reasoning:saved.notes.different,question:saved.notes.question});status.textContent=result?.message||"発見シートの準備ができていません。TXTを利用してください。";});
  actions.append(txt,print,transfer);work.append(actions,el("p","cv-small","発見シートJSONは入口の発見シートで「バックアップを復元」して追加できます。同じ資料の記録は上書きしません。"));content.append(work);
 }
 ERAS.forEach(e=>{const b=btn(e.century+"世紀｜"+e.theme);b.dataset.cvEra=e.id;b.addEventListener("click",()=>{active=e;render();});nav.append(b);});
 render();
}
const lib={VERSION,ERAS,eraFor,segments,report,mount};
if(typeof module==="object"&&module.exports)module.exports=lib;else{root.EarthCivilization=lib;if(root.document)mount(root.document);}
})(typeof window!=="undefined"?window:globalThis);
