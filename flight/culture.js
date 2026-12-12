/* Culture and everyday life — source-based examples, no user storage or external media. */
(function(root){
"use strict";
const VERSION="1.0.0";
const COUNTRIES=[
 {id:"jp",name:"日本",region:"東アジア",key:"himeji",heritage:"姫路城",context:"木で造られた城。白い壁や重なる屋根が特徴。",url:"https://whc.unesco.org/en/list/661"},
 {id:"kh",name:"カンボジア",region:"東南アジア",key:"w-668",heritage:"アンコール",context:"クメール王国の都の跡。寺院や水を利用するための施設が残る。",url:"https://whc.unesco.org/en/list/668"},
 {id:"pe",name:"ペルー",region:"南アメリカ",key:"w-274",heritage:"マチュ・ピチュ",context:"アンデス山地の尾根に残るインカ文明の遺跡。自然と建築をあわせて登録されている。",url:"https://whc.unesco.org/en/list/274/"}
];
const PRACTICES=[
 {id:"washoku",country:"jp",theme:"food",name:"和食",scope:"日本の食文化の一例。特に正月の食の習わし。",what:"自然の恵みを大切にし、食材の選び方や調理、食事の習わしを受け継ぐ文化。",materials:"米、魚、野菜など、その土地で得られる食材。",people:"家庭での食事や、地域・学校などでの活動を通して伝えられる。",question:"正月の食事で、食べ物に願いをこめるのはなぜだろう？",source:"https://ich.unesco.org/en/RL/washoku-traditional-dietary-cultures-of-the-japanese-notably-for-the-new-year-00869"},
 {id:"wood",country:"jp",theme:"craft",name:"木造建築を守り伝える技術",scope:"木造建築の保存に携わる職人や保存団体の技術。",what:"木造建築を建てたり修理したりするための知識と技術を次の世代へ伝える。",materials:"木材、漆喰、漆など。担当する仕事によって材料が違う。",people:"さまざまな職人が協力し、保存団体などが後継者の育成に取り組む。",question:"建物を長く残すため、材料の知識と技術の両方が必要なのはなぜ？",source:"https://ich.unesco.org/en/RL/traditional-skills-techniques-and-knowledge-for-the-conservation-and-transmission-of-wooden-architecture-in-japan-02293"},
 {id:"krama",country:"kh",theme:"craft",name:"クロマー（伝統的な織物）",scope:"カンボジアの生活や行事に関わる織物文化。",what:"格子模様などの長方形の布。首に巻く、物を包むなど、さまざまな場面で使う。",materials:"綿や絹、染料、織り機。",people:"作り手や生産団体が技術を伝え、講習などで学ぶ機会もある。",question:"一枚の布にいろいろな使い方があることは、暮らしにどう役立つ？",source:"https://ich.unesco.org/en/RL/cultural-practices-and-expressions-linked-to-krama-a-traditional-woven-textile-in-cambodia-02115"},
 {id:"sbek",country:"kh",theme:"arts",name:"スバエク・トム（影絵芝居）",scope:"クメールの伝統芸能。アンコール時代以前にさかのぼるとされる。",what:"大きな革製の人形の影を映し、動き、語り、音楽で物語を表現する。",materials:"革の人形、竹の棒、幕、光、楽器。",people:"人形を作る人、演じる人、語り手、演奏する人が協力し、芸能を伝える。",question:"同じ物語でも、語り・影・音を組み合わせると何が伝わりやすくなる？",source:"https://ich.unesco.org/en/RL/sbek-thom-khmer-shadow-theatre-00108"},
 {id:"ceviche",country:"pe",theme:"food",name:"セビーチェの食文化",scope:"ペルーの伝統料理の一例。地域で材料や作り方が異なる。",what:"魚などを使う料理を囲み、食事や祝いの場を共有する習わし。",materials:"魚、柑橘類、唐辛子、地域の農産物など。",people:"漁業、農業、調理に関わる人々の知識が結びつき、家庭などで受け継がれる。",question:"同じ名前の料理でも、地域によって材料や作り方が違うのはなぜ？",source:"https://ich.unesco.org/en/RL/ceviche-an-expression-of-traditional-peruvian-cuisine-01952"},
 {id:"taquile",country:"pe",theme:"craft",name:"タキーレ島の織物技術",scope:"チチカカ湖のタキーレ島の地域文化。マチュ・ピチュとは別の場所。",what:"島の人々が日々の暮らしの中で織物を作り、身につける伝統。",materials:"織り機などを使って作る布や衣服。",people:"地域の人が世代をこえて技術を伝え、共同体の文化を保つ。",question:"布の作り方や模様を次の世代に伝えることに、どんな意味がある？",source:"https://ich.unesco.org/en/RL/taquile-and-its-textile-art-00166"}
];
const THEMES=Object.freeze({all:"すべて",food:"食",craft:"ものづくり",arts:"芸能"});
const PRESETS=[
 {id:"food",label:"食と暮らし",keys:["washoku","ceviche"],prompt:"食材の選び方や、人々が食事を囲む意味を比べよう。"},
 {id:"cloth",label:"布と暮らし",keys:["krama","taquile"],prompt:"作る技術、使い方、地域での受け継がれ方を比べよう。"},
 {id:"people",label:"技術と協力",keys:["wood","sbek"],prompt:"異なる役割をもつ人々が、どう協力して文化を伝えるか比べよう。"}
];
const QUESTIONS=[
 {id:"kinds",question:"姫路城と和食の登録の違いを説明できるのは？",choices:["どちらも建物や土地として登録されている。","姫路城は世界遺産、和食は無形文化遺産の一例。","和食は姫路城の敷地だけの文化である。"],correct:1,explain:"世界遺産条約の遺産と、無形文化遺産条約の実践・知識・技術は別の制度。"},
 {id:"scope",question:"タキーレ島の織物の資料から、いえることは？",choices:["ペルーの全員が同じ布を織っている。","マチュ・ピチュで作られる布である。","チチカカ湖の島の地域文化の例であり、国全体を代表すると決めつけられない。"],correct:2,explain:"資料が示す共同体と場所を確認しよう。同じ国でも、地域や人によって文化は異なる。"},
 {id:"transmission",question:"木造建築の保存と影絵芝居の資料に共通する点は？",choices:["異なる役割をもつ人が協力し、技術や知識を伝えている。","同じ材料で同じものを作る。","昔の姿のまま変化してはいけない。"],correct:0,explain:"何を作るかは違っても、技術を伝える人や協力する人がいる。文化には継承と変化の両方がある。"}
];
function freeze(o){if(o&&typeof o==="object"){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
[COUNTRIES,PRACTICES,PRESETS,QUESTIONS].forEach(freeze);
const countryFor=id=>COUNTRIES.find(c=>c.id===id)||null;
const practiceFor=id=>PRACTICES.find(p=>p.id===id)||null;
function filterPractices(country="all",theme="all"){return PRACTICES.filter(p=>(country==="all"||p.country===country)&&(theme==="all"||p.theme===theme));}
function validPair(keys){return Array.isArray(keys)&&keys.length===2&&keys[0]!==keys[1]&&keys.every(k=>!!practiceFor(k));}
function selectPair(keys,slot,id){
 if(!validPair(keys)||![0,1].includes(slot)||!practiceFor(id))return null;
 const next=keys.slice();if(next[1-slot]===id)next[1-slot]=next[slot];next[slot]=id;return next;
}
const FIELDS=Object.freeze({similar:"共通すること",different:"違うことと資料の根拠",question:"次に調べたいこと"});
function makeReport(keys,notes){
 if(!validPair(keys))return "";
 const lines=["まなびたね｜世界の文化と暮らし探検","選んだ二つの文化の例を比べる。国全体の特徴や遺跡で行われていた文化とは限らない。",""];
 keys.forEach((id,i)=>{const p=practiceFor(id),c=countryFor(p.country);lines.push((i?"B":"A")+"｜"+c.name+"・"+p.name,p.scope,"どんな文化："+p.what,"材料・道具："+p.materials,"伝える人："+p.people,"無形文化遺産の出典："+p.source,"国への入口となる世界遺産："+c.heritage+"（別の登録制度）",c.url,"");});
 Object.entries(FIELDS).forEach(([k,label])=>lines.push("【"+label+"】",String(notes?.[k]??"").slice(0,300)||"（未記入）",""));
 return lines.join("\n");
}
function mount(doc){
 const root=doc.querySelector("[data-cu-app]");if(!root)return;
 const el=(tag,cls,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
 const button=(txt,handler)=>{const b=el("button","",txt);b.type="button";b.addEventListener("click",handler);return b;};
 const link=(txt,href)=>{const a=el("a","cu-link",txt);a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a;};
 let pair=window.EarthDiscovery?.lessonIds("culture",new URLSearchParams(window.location.search).get("lesson"))||PRESETS[0].keys.slice(),country="all",theme="all",slot=0;
 const notesByPair=new Map(),answers=new Map(),opened=new Set();
 const sections=Object.fromEntries(["countries","presets","filters","slots","choices","compare","quiz","writing","status","count"].map(k=>[k,root.querySelector("[data-cu-"+k+"]")]));
 function syncButtons(host,attribute,selected){host.querySelectorAll("button["+attribute+"]").forEach(b=>b.setAttribute("aria-pressed",String(b.getAttribute(attribute)===selected)));}
 function notes(){const key=pair.join(":");if(!notesByPair.has(key))notesByPair.set(key,{similar:"",different:"",question:""});return notesByPair.get(key);}
 function setPair(next){if(!validPair(next))return;pair=next.slice();renderSlots();renderChoices();renderCompare();renderWriting();sections.status.textContent="選んだ二つの文化を表示しました。組合せを戻すと、前に書いた文も戻ります。";}
 COUNTRIES.forEach(c=>{const card=el("article","cu-card");card.dataset.cuCountry=c.id;card.append(el("p","cu-kicker",c.region),el("h3","",c.name+"｜"+c.heritage),el("p","",c.context),link("世界遺産を地球儀で見る ↗","../index.html#"+c.key),link("UNESCO 世界遺産資料 ↗",c.url));sections.countries.append(card);});
 PRESETS.forEach(p=>{const b=button(p.label,()=>setPair(p.keys));b.dataset.cuPreset=p.id;sections.presets.append(b);});
 const countryBar=el("div","cu-button-row"),themeBar=el("div","cu-button-row");
 countryBar.setAttribute("role","group");countryBar.setAttribute("aria-label","国で絞る");themeBar.setAttribute("role","group");themeBar.setAttribute("aria-label","テーマで絞る");
 [["all","すべての国"],...COUNTRIES.map(c=>[c.id,c.name])].forEach(([id,label])=>{const b=button(label,()=>{country=id;syncButtons(countryBar,"data-cu-filter-country",country);renderChoices();});b.dataset.cuFilterCountry=id;countryBar.append(b);});
 Object.entries(THEMES).forEach(([id,label])=>{const b=button(label,()=>{theme=id;syncButtons(themeBar,"data-cu-filter-theme",theme);renderChoices();});b.dataset.cuFilterTheme=id;themeBar.append(b);});
 sections.filters.append(countryBar,themeBar);syncButtons(countryBar,"data-cu-filter-country",country);syncButtons(themeBar,"data-cu-filter-theme",theme);
 const slotButtons=[0,1].map(i=>{const b=button("",()=>{slot=i;renderSlots();renderChoices();});b.dataset.cuSlot=String(i);sections.slots.append(b);return b;});
 function renderSlots(){slotButtons.forEach((b,i)=>{b.textContent=(i?"B":"A")+"｜"+practiceFor(pair[i]).name+" を変更";b.setAttribute("aria-pressed",String(slot===i));});syncButtons(sections.presets,"data-cu-preset",PRESETS.find(p=>p.keys.join(":")===pair.join(":"))?.id||"");}
 function renderChoices(){
  sections.choices.replaceChildren();const rows=filterPractices(country,theme);
  sections.count.textContent=rows.length+" / "+PRACTICES.length+" 件（候補）";
  if(!rows.length)sections.choices.append(el("p","cu-note","条件に合う例はありません。国やテーマの条件を変えてみよう。"));
  rows.forEach(p=>{const b=button(countryFor(p.country).name+"｜"+p.name,()=>{const next=selectPair(pair,slot,p.id);if(next){setPair(next);sections.choices.querySelector('[data-cu-choice="'+p.id+'"]')?.focus({preventScroll:true});}});b.dataset.cuChoice=p.id;b.setAttribute("aria-pressed",String(pair[slot]===p.id));sections.choices.append(b);});
 }
 function renderCompare(){
  sections.compare.replaceChildren();const preset=PRESETS.find(p=>p.keys.join(":")===pair.join(":"));
  const prompt=el("p","cu-prompt",preset?.prompt||"何をする文化か、使うもの、受け継ぐ人の共通点と違いを比べよう。");
  const grid=el("div","cu-pair");
  pair.forEach((id,i)=>{const p=practiceFor(id),c=countryFor(p.country);opened.add(id);
   const card=el("article","cu-card");card.dataset.cuPractice=id;card.append(el("p","cu-kicker",(i?"B":"A")+" · "+c.name+" · "+THEMES[p.theme]),el("h3","",p.name),el("p","cu-scope",p.scope));
   [["どんな文化？",p.what],["材料・道具",p.materials],["伝える人",p.people],["考えてみよう",p.question]].forEach(([label,value])=>{card.append(el("h4","",label),el("p","",value));});
   card.append(link("UNESCO 無形文化遺産の資料 ↗",p.source));grid.append(card);
  });
  sections.compare.append(prompt,grid,el("p","cu-note",opened.size+" / "+PRACTICES.length+" 例を比較欄に表示したよ（学習達成の判定ではありません）。"));
 }
 function renderWriting(){
  sections.writing.replaceChildren();const current=notes();
  Object.entries(FIELDS).forEach(([key,label])=>{const box=el("div","cu-field"),l=el("label","",label),t=el("textarea","");l.htmlFor="cu-"+key;t.id=l.htmlFor;t.dataset.cuNote=key;t.maxLength=300;t.rows=3;t.value=current[key];const print=el("p","cu-print-note",t.value||"（ここに書き足せます）");t.addEventListener("input",()=>{current[key]=t.value;print.textContent=t.value||"（ここに書き足せます）";});box.append(l,t,print);sections.writing.append(box);});
  const actions=el("div","cu-button-row"),txt=button("TXTで持ち帰る",()=>{let url;try{url=URL.createObjectURL(new Blob([makeReport(pair,current)],{type:"text/plain;charset=utf-8"}));const a=el("a","");a.href=url;a.download="heritage-culture-"+pair.join("-")+".txt";doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);sections.status.textContent="TXTの保存を開始しました。";}catch(e){if(url)URL.revokeObjectURL(url);sections.status.textContent="書き出せませんでした。文章をコピーするか印刷してください。";}}),print=button("A4で印刷する",()=>window.print());
  txt.dataset.cuExport="";print.dataset.cuPrint="";
  const transfer=button("発見シートJSONで持ち帰る",()=>{const result=window.EarthDiscovery?.downloadLearning({kind:"learning",activity:"culture",ids:pair.slice()},{observation:current.similar,reasoning:current.different,question:current.question});sections.status.textContent=result?.message||"発見シートの準備ができていません。TXTを利用してください。";});transfer.dataset.learningExport="";
  actions.append(txt,print,transfer);sections.writing.append(actions,el("p","cu-note","発見シートJSONは入口の発見シートで「バックアップを復元」して追加できます。同じ資料の記録は上書きしません。"));
 }
 QUESTIONS.forEach(q=>{const card=el("article","cu-quiz-card");card.dataset.cuQuiz=q.id;card.append(el("h3","",q.question));const buttons=el("div","cu-quiz-buttons"),feedback=el("p","cu-feedback");feedback.dataset.cuFeedback=q.id;feedback.setAttribute("role","status");
  q.choices.forEach((choice,i)=>{const b=button(choice,()=>{answers.set(q.id,i);syncButtons(buttons,"data-cu-answer",String(i));feedback.textContent=(i===q.correct?"正解！ ":"資料を見直そう。 ")+q.explain;});b.dataset.cuAnswer=String(i);b.setAttribute("aria-pressed","false");buttons.append(b);});card.append(buttons,feedback);sections.quiz.append(card);
 });
 renderSlots();renderChoices();renderCompare();renderWriting();
}
const lib={VERSION,COUNTRIES,PRACTICES,PRESETS,QUESTIONS,filterPractices,validPair,selectPair,makeReport,mount};
if(typeof module==="object"&&module.exports)module.exports=lib;else{root.EarthCulture=lib;if(root.document)mount(root.document);}
})(typeof window!=="undefined"?window:globalThis);
