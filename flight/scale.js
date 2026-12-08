/* Earth Scale Lab 1.10.0 */
(function(root){const m=(function scaleModule(){
 "use strict";
 const VERSION="1.10.0",STORAGE="sekaiisan-scale-v1";
 const GROUPS=[
  {id:"height",name:"巨大建造物",label:"高さ",unit:"m",note:"建造物自体の高さを比べるよ。どこからどこまで測ったかは各展示に書いてある。",ref:25,refLabel:"25mプールの長さ",refHint:"25mの長さを縦に並べたと仮定して比べるよ。"},
  {id:"elevation",name:"世界の高い山",label:"標高",unit:"m",note:"標高は海面を基準にした高さ。山のふもとからの高さではないよ。",ref:3776,refLabel:"富士山の標高",refHint:"同じ海面の高さを基準に比べよう。"},
  {id:"area",name:"大自然の広がり",label:"登録面積",unit:"km²",note:"UNESCOが登録した世界遺産の範囲を比べるよ。島や国立公園の全域とは限らず、海を含むこともある。緩衝地帯は含めない。",ref:100,refLabel:"10km × 10kmの正方形",refHint:"面積を同じ広さの正方形に置き換える。実際の地形の形ではないよ。"}
 ];
 const DATA=[
  ["himeji","height","姫路城 大天守",31.5,"石垣・姫山を除いた建物の高さ","姫路市公式サイト","https://www.city.himeji.lg.jp/castle/0000007746.html"],
  ["w-307","height","自由の女神像",92.99,"地面からたいまつの先まで。台座を含む","米国国立公園局","https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm"],
  ["w-86","height","クフ王の大ピラミッド",146.5,"建造当時の高さ。現在の高さではない","エジプト観光・考古省","https://egymonuments.gov.eg/historical-periods/old-kingdom/"],
  ["fuji","elevation","富士山",3776,"最高地点の標高","国土地理院","https://web1.gsi.go.jp/WNEW/PRESS-RELEASE/keikaku61003.html"],
  ["w-403","elevation","キリマンジャロ",5895,"最高峰の標高","UNESCO","https://whc.unesco.org/en/list/403/"],
  ["w-120","elevation","エベレスト",8848.86,"2020年に中国・ネパールが共同発表した雪面標高","中国外交部（両国共同発表）","https://www.mfa.gov.cn/zyxw/202012/t20201208_348872.shtml"],
  ["yakushima","area","屋久島",10747/100,"登録区域10,747ha。島全体ではない","UNESCO","https://whc.unesco.org/en/list/662/"],
  ["w-303","area","イグアス国立公園（アルゼンチン）",55000/100,"登録区域55,000ha。ブラジル側の別登録区域は含めない","UNESCO","https://whc.unesco.org/en/list/303/maps/"],
  ["w-308","area","ヨセミテ国立公園",307934/100,"登録区域307,934ha","UNESCO","https://whc.unesco.org/en/list/308/"],
  ["w-75","area","グランドキャニオン国立公園",493270/100,"登録区域493,270ha","UNESCO","https://whc.unesco.org/en/list/75/maps/"],
  ["w-1","area","ガラパゴス諸島",14066514/100,"登録区域14,066,514ha。海洋保護区域を含む","UNESCO","https://whc.unesco.org/en/list/1/"],
  ["w-154","area","グレートバリアリーフ",34870000/100,"登録区域34,870,000ha。海域を含む","UNESCO","https://whc.unesco.org/en/list/154/"]
 ].map(([key,group,name,value,definition,source,url])=>Object.freeze({key,group,name,value,definition,source,url}));
 const QUESTIONS=[
  {id:"h1",group:"height",q:"この中で最も高いのは？",keys:["himeji","w-307","w-86"],correct:2,why:"建造当時の大ピラミッドは146.5m。測った範囲にも注目してね。"},
  {id:"h2",group:"height",q:"建造当時の大ピラミッドは、25mプールの長さの何倍に近い？",answers:["約2倍","約6倍","約20倍"],correct:1,why:"146.5 ÷ 25 = 5.86。約6倍だね。"},
  {id:"e1",group:"elevation",q:"標高が最も高い山は？",keys:["w-403","w-120","fuji"],correct:1,why:"エベレストの標高は8,848.86m（2020年発表）だよ。"},
  {id:"e2",group:"elevation",q:"標高とは、どこを基準にした高さ？",answers:["近くの道路","山のふもと","海面を基準にした高さ"],correct:2,why:"標高と山のふもとからの高さは違うんだ。"},
  {id:"a1",group:"area",q:"屋久島とヨセミテ、登録面積が広いのは？",keys:["yakushima","w-308"],correct:1,why:"屋久島は107.47km²、ヨセミテは3,079.34km²だよ。"},
  {id:"a2",group:"area",q:"面積が4倍の正方形は、一辺の長さが何倍？",answers:["2倍","4倍","16倍"],correct:0,why:"2 × 2 = 4。面積は一辺の長さの2乗で変わるよ。"}
 ];
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
 const byKey=k=>DATA.find(d=>d.key===k);
 const groupOf=id=>GROUPS.find(g=>g.id===id)||GROUPS[0];
 const format=n=>Number(n.toFixed(2)).toLocaleString("ja-JP",{maximumFractionDigits:2});
 function ratio(a,b){return a&&b&&a.group===b.group&&b.value>0?a.value/b.value:null;}
 function diagramFraction(value,max,area=false){if(!(value>=0&&max>0&&Number.isFinite(value)&&Number.isFinite(max)))return 0;const x=Math.min(1,value/max);return area?Math.sqrt(x):x;}
 function quizAnswer(id,answer){const q=QUESTIONS.find(q=>q.id===id);return !!q&&Number.isInteger(answer)&&answer===q.correct;}
 function readProgress(storage){
  try{const v=JSON.parse(storage.getItem(STORAGE)||"{}");return Object.fromEntries(Object.entries(v||{}).filter(([id,date])=>QUESTIONS.some(q=>q.id===id)&&typeof date==="string"&&Number.isFinite(Date.parse(date))));}catch(e){return {};}
 }
 function mount(host,api){
  const $=s=>host.querySelector(s);
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const btn=(text,action,key)=>{const b=el("button","",text);b.type="button";b.dataset.scaleAction=action;if(key!==undefined)b.dataset.scaleKey=key;return b;};
  const link=(text,url)=>{const a=el("a","",text);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
  let group="height",a="w-86",b="himeji",slot="a",progress=readProgress(api.storage),saved=true,feedback=null;
  function setGroup(id,first){
   group=groupOf(id).id;const list=DATA.filter(d=>d.group===group);a=list.some(d=>d.key===first)?first:list[list.length-1].key;b=list.find(d=>d.key!==a).key;slot="a";feedback=null;
  }
  function persist(){try{api.storage.setItem(STORAGE,JSON.stringify(progress));saved=true;}catch(e){saved=false;}}
  function render(focus=false){
   const g=groupOf(group),rows=DATA.filter(d=>d.group===g.id),A=byKey(a),B=byKey(b);
   host.replaceChildren();
   const header=el("div","es-header"),top=el("div","es-top");top.append(btn("← ミュージアム","back"),el("span","em-eyebrow","EARTH SCALE LAB"));header.append(top,el("h2","","地球のものさし"),el("p","em-note","高さや広さを比べて、世界遺産の大きさを体感しよう。"));host.append(header);
   const nav=el("div","es-groups");nav.setAttribute("role","group");nav.setAttribute("aria-label","比べる量");
   for(const x of GROUPS){const n=btn("","group",x.id);n.append(el("strong","",x.name),el("span","",x.label+"を比べる"));n.setAttribute("aria-pressed",String(g.id===x.id));nav.append(n);}host.append(nav,el("p","es-note",g.note));
   const panel=el("section","es-panel"),slots=el("div","es-slots");
   for(const [id,item,label] of [["a",A,"A"],["b",B,"B"]]){const x=btn("","slot",id);x.setAttribute("aria-pressed",String(slot===id));x.append(el("span","es-slot-label",label+" を選ぶ"),el("strong","",item.name),el("span","es-slot-value",format(item.value)+" "+g.unit));slots.append(x);}panel.append(slots,el("p","em-note","AまたはBを選んでから、下の遺産カードを押すと入れ替えられるよ。"));
   const choices=el("div","es-choices");
   for(const d of rows){const x=btn("","choose",d.key);x.append(el("strong","",d.name),el("span","",format(d.value)+" "+g.unit));x.setAttribute("aria-pressed",String(d.key===(slot==="a"?a:b)));x.disabled=d.key===(slot==="a"?b:a);choices.append(x);}panel.append(choices);host.append(panel);
   const viz=el("section","es-panel es-viz"),r=ratio(A,B),max=Math.max(A.value,B.value),area=g.id==="area";
   viz.append(el("div","em-eyebrow","SAME SCALE"),el("h3","","同じものさしで比べよう"));
   const chart=el("div",area?"es-squares":"es-bars");chart.setAttribute("role","img");chart.setAttribute("aria-label",A.name+" "+format(A.value)+" "+g.unit+"、"+B.name+" "+format(B.value)+" "+g.unit+"。同じ縮尺の比較。");
   for(const [id,d] of [["A",A],["B",B]]){
    const cell=el("div","es-cell"),track=el("div","es-track"),shape=el("div","es-shape es-shape-"+id.toLowerCase());
    const fraction=diagramFraction(d.value,max,area);
    shape.style.setProperty("--es-fraction",String(fraction));track.append(shape);
    cell.append(el("strong","es-chart-name",id+"｜"+d.name),track,el("span","es-value",format(d.value)+" "+g.unit));chart.append(cell);
   }
   viz.append(chart,el("p","es-equation",A.name+" は "+B.name+" の "+(r>=1?"約 "+format(r)+" 倍":"約 "+format(r*100)+"%")+"。"));
   if(area)viz.append(el("p","em-note","正方形の面積が登録面積の比を表します。一辺の比は面積比の平方根です。実際の輪郭ではありません。"));
   else viz.append(el("p","em-note","棒の長さが数値の比を表します。建造物・山の形は表していません。"));
   host.append(viz);
   const reference=el("section","es-panel");reference.append(el("div","em-eyebrow","FAMILIAR SCALE"),el("h3","","身近なものに置き換えよう"),el("p","em-note",g.refHint));
   const table=el("div","es-ref-grid");
   for(const d of [A,B]){const cell=el("div","es-reference");cell.append(el("strong","",d.name),el("span","es-ref-number","約 "+format(d.value/g.ref)+" 倍"),el("span","em-note",g.refLabel));table.append(cell);}
   reference.append(table);host.append(reference);
   const src=el("section","es-panel");src.append(el("h3","","数値の意味・出典"));
   for(const d of [A,B]){const item=el("div","es-source");item.append(el("strong","",d.name+" ｜ "+format(d.value)+" "+g.unit),el("p","",d.definition),link(d.source,d.url),btn("この世界遺産の展示へ","exhibit",d.key));src.append(item);}host.append(src);
   const quiz=el("section","es-panel");quiz.append(el("div","em-eyebrow","SCALE QUEST"),el("h3","","大きさクイズ"),el("p","em-note",Object.keys(progress).length+" / "+QUESTIONS.length+" 問クリア"+(saved?"":"（保存できません）")));
   for(const q of QUESTIONS.filter(q=>q.group===g.id)){
    const item=el("div","es-quiz");item.append(el("strong","",q.q));
    const opts=el("div","es-options"),labels=q.keys?q.keys.map(k=>byKey(k).name):q.answers,done=has(progress,q.id);
    labels.forEach((t,i)=>{const n=btn(t,"answer",q.id+":"+i);n.disabled=done;if(done&&i===q.correct)n.classList.add("es-correct");opts.append(n);});
    item.append(opts);
    const msg=el("p","es-quiz-feedback",done?"✓ 正解！ "+q.why:feedback?.id===q.id?"もう一度、数値や説明を見て考えよう。":"");
    msg.setAttribute("role","status");item.append(msg);quiz.append(item);
   }
   host.append(quiz,el("p","em-note","比較値の出典確認日：2026年12月8日。表示は適宜丸めています。スタンプはこの端末内だけに保存します。"));
   if(focus){const h=host.querySelector("h2");h.tabIndex=-1;h.focus({preventScroll:true});}
  }
  host.addEventListener("click",e=>{
   const n=e.target.closest("button[data-scale-action]");if(!n||n.disabled)return;const action=n.dataset.scaleAction,k=n.dataset.scaleKey;
   if(action==="back"){api.back();return;}
   if(action==="exhibit"){api.exhibit(k);return;}
   if(action==="group"){if(GROUPS.some(g=>g.id===k)){setGroup(k);render();host.querySelector('[data-scale-action="group"][data-scale-key="'+k+'"]')?.focus({preventScroll:true});}return;}
   if(action==="slot"){slot=k==="b"?"b":"a";render();host.querySelector('[data-scale-action="slot"][data-scale-key="'+slot+'"]')?.focus({preventScroll:true});return;}
   if(action==="choose"){const d=byKey(k);if(d?.group===group&&k!==(slot==="a"?b:a)){if(slot==="a")a=k;else b=k;render();host.querySelector('[data-scale-action="choose"][data-scale-key="'+k+'"]')?.focus({preventScroll:true});}return;}
   if(action==="answer"){
    const [id,value]=k.split(":"),q=QUESTIONS.find(q=>q.id===id);
    if(!q||q.group!==group||has(progress,id))return;
    const ok=quizAnswer(id,Number(value));feedback={id};if(ok){progress[id]=new Date().toISOString();persist();}render();
    const target=host.querySelector('[data-scale-action="answer"][data-scale-key="'+k+'"]');if(target&&!target.disabled)target.focus({preventScroll:true});else host.querySelector('[data-scale-action="group"][data-scale-key="'+group+'"]')?.focus({preventScroll:true});
   }
  });
  return {open(key){const d=byKey(key);setGroup(d?.group||"height",key);render(true);},stats:()=>({completed:Object.keys(progress).length,total:QUESTIONS.length}),has: k=>!!byKey(k)};
 }
 return {VERSION,GROUPS,DATA,QUESTIONS,byKey,ratio,diagramFraction,quizAnswer,readProgress,mount};
})();if(typeof module==='object'&&module.exports)module.exports=m;else root.EarthScale=m;})(typeof window!=='undefined'?window:globalThis);
