/* Architecture exploration — source-based observations and independent simplified learning models. */
(function(root){
"use strict";
const VERSION="1.0.0";
const SITES=[
 {id:"giza",key:"w-86",name:"ギザのピラミッド",country:"エジプト",theme:"石の形を積み重ねる",source:"https://whc.unesco.org/en/list/86/",intro:"古代エジプトの王の墓などが残る遺跡群。ピラミッドの輪郭や石造建築に注目しよう。",
 parts:[
 ["shape","全体の輪郭","横から見ると、すそが広く、上に向かって細くなる形。実物は四角い底面をもつ立体として考えよう。"],
 ["stone","石の材料","ギザのピラミッドは大規模な石造建築。石の形やつなぎ目は写真や調査資料で観察できる。"],
 ["history","造り方の謎","クフ王の大ピラミッドの建設方法には、現在も研究が続いている。模型だけで実際の工法を決めることはできない。"]
 ],question:"同じ高さの段を積む模型で、上にいくほど幅を小さくしたら、何が変わる？",choices:["横から見た輪郭が、上に向かって細くなる。","実物の建設方法が証明される。","石の重さがすべて同じになる。"],correct:0,explain:"幅を小さくすると輪郭が変わる。模型は形の比較で、実際の重さ・強さや工法の証明ではない。"},
 {id:"himeji",key:"himeji",name:"姫路城",country:"日本",theme:"材料の役割を探る",source:"https://whc.unesco.org/en/list/661/",intro:"17世紀初めの日本の城郭建築。木で組まれた建物、白い壁、重なる屋根など、形と材料の役割を分けて見よう。",
 parts:[
 ["wood","木の構造","主な建物は木造。柱や梁といった木の部材は、建物を支える構造に関わる。模型は実際の部材配置ではない。"],
 ["plaster","白い漆喰の壁","白い漆喰で仕上げた壁は、城の特徴的な外観をつくる。壁の内部や厚みは写真だけでは分からない。"],
 ["roof","重なる屋根","複数の屋根が重なって見えることは、姫路城の建築美の特徴。屋根の形と建物全体との関係に注目しよう。"]
 ],question:"資料から説明できる姫路城の特徴はどれ？",choices:["白い外観だから、建物全体が白い石でできている。","木造の建物と白い漆喰の壁、重なる屋根が特徴。","模型の部材の位置が実際の天守と完全に一致する。"],correct:1,explain:"見えている色と建物の材料・構造は別々に考える。模型は部材の役割を考えるためのもの。"},
 {id:"machu",key:"w-274",name:"マチュ・ピチュ",country:"ペルー",theme:"山の斜面と水",source:"https://whc.unesco.org/en/list/274/",intro:"急な山の尾根に石の建物や段々の土地があるインカ文明の遺跡。斜面を使う工夫や、水と土地の関係を考えよう。",
 parts:[
 ["ridge","山の尾根","建物群は急な山の尾根にある。平地の都市とは異なる地形との関係が見られる。"],
 ["terrace","段々の土地","石の段々が斜面に広がり、農業に関わる場所と居住に関わる場所が区分されている。"],
 ["water","水の通り道","遺産には水路や農業用の段々の土地が残る。雨水の流れは一般化した別の模型で考えよう。"]
 ],question:"同じ数の雨を加えた模型で、出口から水が出ていく場合、どうなる？",choices:["雨が降った数そのものが減る。","遺跡の実際の水量が分かる。","出口がない場合より、模型に残る水が少なくなる。"],correct:2,explain:"同じ入力でも、出口から出た分だけ残る量が減る。実際のマチュ・ピチュの水量を計算したわけではない。"}
];
function deepFreeze(o){if(o&&typeof o==="object"){Object.values(o).forEach(deepFreeze);Object.freeze(o);}return o;}
deepFreeze(SITES);
const siteFor=id=>SITES.find(s=>s.id===id)||null;
const clamp=(n,min,max)=>Number.isInteger(n)?Math.max(min,Math.min(max,n)):min;
function stackModel(levels,mode){
 levels=clamp(levels,1,5);
 return Array.from({length:levels},(_,i)=>({level:i+1,width:mode==="taper"?100-i*18:100}));
}
function waterModel(steps,outlet){
 steps=clamp(steps,0,3);const input=steps*3,output=outlet?steps*2:0;
 return {steps,input,output,remaining:input-output};
}
function discoveryCount(states){
 return SITES.reduce((sum,s)=>sum+s.parts.filter(([id])=>states.get(s.id)?.found.has(id)).length,0);
}
function mount(doc){
 const nav=doc.querySelector("[data-ar-nav]"),content=doc.querySelector("[data-ar-content]"),total=doc.querySelector("[data-ar-total]");
 if(!nav||!content||!total)return;
 const states=new Map(SITES.map(s=>[s.id,{found:new Set(),part:null,levels:1,mode:"taper",layers:new Set(),rain:0,outlet:true,answer:null,notes:{observation:"",reasoning:"",question:""}}]));
 let site=siteFor(root.EarthDiscovery?.lessonIds("architecture",new URLSearchParams(root.location.search).get("lesson"))?.[0])||SITES[0];const state=()=>states.get(site.id);
 const el=(tag,cls,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
 const btn=(txt,handler)=>{const b=el("button","",txt);b.type="button";b.addEventListener("click",handler);return b;};
 const link=(txt,href)=>{const a=el("a","ar-link",txt);a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a;};
 function progress(){total.textContent=discoveryCount(states)+" / 9 の観察ポイントを開いたよ（このページ内だけの記録）";}
 function render(){
  const s=state();content.replaceChildren();
  nav.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.arSite===site.id)));
  const head=el("section","ar-card ar-head");head.append(el("p","ar-kicker",site.country+" · "+site.theme),el("h2","",site.name),el("p","",site.intro),link("登録遺産を地球儀で見る ↗","../index.html#"+site.key),link("UNESCOの原本資料を読む ↗",site.source));content.append(head);
  const observe=el("section","ar-card");observe.append(el("h3","","1｜建物の3つの発見"),el("p","ar-note","気になる部分を選ぼう。"));
  const buttons=el("div","ar-part-buttons"),detail=el("div","ar-detail");detail.setAttribute("role","status");detail.dataset.arDetail="";
  function showPart(){
   buttons.querySelectorAll("button").forEach(b=>{const part=site.parts.find(p=>p[0]===b.dataset.arPart);b.textContent=(s.found.has(part[0])?"✓ ":"")+part[1];b.setAttribute("aria-pressed",String(s.part===part[0]));});
   const p=site.parts.find(p=>p[0]===s.part);detail.replaceChildren();detail.append(el("strong","",p?p[1]:"どこに注目する？"),el("p","",p?p[2]:"上の3つから選んで、資料を読んでみよう。"));progress();
  }
  site.parts.forEach(([id,label])=>{const b=btn(label,()=>{s.part=id;s.found.add(id);showPart();});b.dataset.arPart=id;buttons.append(b);});
  observe.append(buttons,detail);content.append(observe);showPart();
  const lab=el("section","ar-card ar-lab");lab.append(el("h3","","2｜模型でためす"));
  const controls=el("div","ar-controls"),model=el("div","ar-model"),message=el("p","ar-model-message");message.setAttribute("role","status");message.dataset.arModelStatus="";
  if(site.id==="giza"){
   lab.append(el("p","","同じ高さの段を、下から一段ずつ積んで輪郭を比べよう。"),el("p","ar-note","形だけを表す説明用模型。実物の石の個数、工法、内部、強度、縮尺を再現していない。"));
   const minus=btn("1段へらす",()=>{s.levels--;update();}),plus=btn("1段ふやす",()=>{s.levels++;update();});minus.dataset.arLevel="minus";plus.dataset.arLevel="plus";
   const taper=btn("上ほど細くする",()=>{s.mode="taper";update();}),straight=btn("同じ幅にする",()=>{s.mode="straight";update();});taper.dataset.arShape="taper";straight.dataset.arShape="straight";
   controls.append(minus,plus,taper,straight);
   function update(){minus.disabled=s.levels<=1;plus.disabled=s.levels>=5;taper.setAttribute("aria-pressed",String(s.mode==="taper"));straight.setAttribute("aria-pressed",String(s.mode==="straight"));
    model.replaceChildren();model.className="ar-model ar-stack";stackModel(s.levels,s.mode).slice().reverse().forEach(l=>{const layer=el("div","ar-block",l.level+"段目");layer.style.width=l.width+"%";layer.dataset.arWidth=String(l.width);model.append(layer);});
    message.textContent=s.levels+"段｜"+(s.mode==="taper"?"上に向かって幅が小さくなる。":"全部の段が同じ幅になる。");
   }update();
  }else if(site.id==="himeji"){
   lab.append(el("p","","3つの材料・部分を表示して、それぞれの役割を比べよう。"),el("p","ar-note","柱・壁・屋根の役割を分けた概念模型。実際の位置関係・構法・寸法を表す断面図ではない。"));
   const items=[["wood","木の構造","建物を支える部材"],["plaster","漆喰の壁","表面を仕上げる材料"],["roof","屋根","建物の上を覆う部分"]];
   items.forEach(([id,name])=>{const b=btn(name,()=>{if(s.layers.has(id))s.layers.delete(id);else s.layers.add(id);update();});b.dataset.arLayer=id;controls.append(b);});
   function update(){
    model.replaceChildren();model.className="ar-model ar-components";
    controls.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(s.layers.has(b.dataset.arLayer))));
    items.forEach(([id,name,desc])=>{const box=el("div","ar-component "+(s.layers.has(id)?"ar-on":""));box.dataset.arComponent=id;box.append(el("strong","",name),el("span","",s.layers.has(id)?desc:"まだ表示していない"));model.append(box);});
    message.textContent=s.layers.size+" / 3 の役割を表示中。色や形と、材料の役割を分けて考えよう。";
   }update();
  }else{
   lab.append(el("p","","雨を3回まで加え、出口あり・なしで模型に残る水の数を比べよう。"),el("p","ar-note","1回につき雨3個、出口ありでは毎回2個が出るという学習用の数の模型。実物の水路・雨量・排水能力を再現・予測しない。"));
   const rain=btn("雨を1回ふらせる",()=>{s.rain++;update();}),reset=btn("雨を0回にもどす",()=>{s.rain=0;update();});
   rain.dataset.arRain="";reset.dataset.arReset="";
   const open=btn("出口あり",()=>{s.outlet=true;update();}),closed=btn("出口なし",()=>{s.outlet=false;update();});open.dataset.arOutlet="yes";closed.dataset.arOutlet="no";controls.append(rain,reset,open,closed);
   function update(){
    const v=waterModel(s.rain,s.outlet);rain.disabled=s.rain>=3;reset.disabled=s.rain===0;open.setAttribute("aria-pressed",String(s.outlet));closed.setAttribute("aria-pressed",String(!s.outlet));
    model.replaceChildren();model.className="ar-model ar-water";
    for(const [key,label] of [["input","入った水"],["output","出た水"],["remaining","残った水"]]){
     const row=el("div","ar-water-row"),dots=el("div","ar-dots");row.dataset.arWater=key;row.append(el("strong","",label+"："+v[key]+" 個"));
     for(let i=0;i<9;i++){const dot=el("span","ar-dot"+(i<v[key]?" ar-filled":""));dot.setAttribute("aria-hidden","true");dots.append(dot);}row.append(dots);model.append(row);
    }message.textContent="雨 "+v.steps+" 回｜"+v.input+" − "+v.output+" = "+v.remaining+" 個。条件を切り替えて同じ雨の回数で比べよう。";
   }update();
  }
  lab.append(controls,model,message);content.append(lab);
  const quiz=el("section","ar-card");quiz.append(el("h3","","3｜発見チャレンジ"),el("p","",site.question));
  const answers=el("div","ar-choices"),feedback=el("p","ar-feedback");feedback.dataset.arFeedback="";feedback.setAttribute("role","status");
  function showAnswer(){answers.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",String(s.answer===i)));feedback.textContent=s.answer===null?"":(s.answer===site.correct?"正解！ ":"もう一度考えよう。 ")+site.explain;}
  site.choices.forEach((v,i)=>{const b=btn(v,()=>{s.answer=i;showAnswer();});b.dataset.arAnswer=String(i);answers.append(b);});quiz.append(answers,feedback);content.append(quiz);showAnswer();
  const writing=el("section","ar-card");writing.append(el("h3","","4｜わたしの発見"),el("p","ar-note","名前や住所は不要。入力はこのページ内だけ。模型の操作状態やクイズの回答は保存しません。"));
  const labels=[["observation","見えたこと・気づいたこと",600],["reasoning","根拠から考えたこと",600],["question","次に確かめたいこと",300]];
  for(const [key,label,max] of labels){
    const l=el("label","ar-note-label",label),t=el("textarea","ar-note-input");l.htmlFor="ar-note-"+key;t.id=l.htmlFor;t.dataset.arNote=key;t.rows=3;t.maxLength=max;t.value=s.notes[key];t.style.cssText="display:block;width:100%;max-width:100%;font:inherit;padding:10px;border:2px solid #78949a;border-radius:8px;margin:6px 0 14px";t.addEventListener("input",()=>{s.notes[key]=t.value;});writing.append(l,t);
  }
  const status=el("p","ar-note");status.dataset.learningStatus="";status.setAttribute("role","status");
  const transfer=btn("発見シートJSONで持ち帰る",()=>{const result=root.EarthDiscovery?.downloadLearning({kind:"learning",activity:"architecture",ids:[site.id]},s.notes);status.textContent=result?.message||"発見シートの準備ができていません。";});transfer.dataset.learningExport="";
  writing.append(transfer,el("p","ar-note","入口の発見シートで「バックアップを復元」を選び、JSONを追加してください。同じ資料の記録は上書きしません。"),status);content.append(writing);
 }
 SITES.forEach(s=>{const b=btn(s.name+"｜"+s.theme,()=>{site=s;render();});b.dataset.arSite=s.id;nav.append(b);});
 render();progress();
}
const lib={VERSION,SITES,siteFor,stackModel,waterModel,discoveryCount,mount};
if(typeof module==="object"&&module.exports)module.exports=lib;else{root.EarthArchitecture=lib;if(root.document)mount(root.document);}
})(typeof window!=="undefined"?window:globalThis);
