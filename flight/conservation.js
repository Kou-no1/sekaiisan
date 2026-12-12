/* World Heritage conservation missions: hypothetical budgets and policy coverage, not forecasts. */
(function(root){
"use strict";
const VERSION="1.0.0",BUDGET=10;
const MISSIONS=[
 {id:"machu",key:"w-274",name:"マチュ・ピチュ",country:"ペルー",theme:"観光と遺跡を両立する",
 fact:"UNESCOの解説では、観光が経済に役立つ一方、遺跡や自然への影響を抑えるため、入場管理・交通・安全対策が課題とされている。",
 scenario:"もし来月、見学者が集中する日が増えたら？ 遺跡・見学者の安全・地域の暮らしを考えて対策を選ぼう。",
 sources:[["世界遺産の解説","https://whc.unesco.org/en/list/274"],["世界遺産委員会の決議（2026年）","https://whc.unesco.org/en/decisions/9104"]],
 goals:[["protect","遺跡・自然への負担"],["safety","見学者の安全"],["community","地域の暮らしと協力"]],
 actions:[
 ["route","見学時間と経路を調整する",4,["protect","safety"],"人が集中しにくくなるよう計画する。希望した時間に入れない人への案内も必要。"],
 ["survey","石の傷みと歩道を調べる",3,["protect","safety"],"変化を記録し、対策の優先順位を考える。調査だけで傷みが直るわけではない。"],
 ["dialogue","住民・ガイドと相談する",2,["community"],"観光で生活する人や地域の声を聞く。話し合いには時間がかかる。"],
 ["alternative","別の見学方法を用意する",4,["protect","community"],"負担の小さい見学先や学び方を検討する。新しい場所への影響も調べる必要がある。"],
 ["guide","見学ルールを分かりやすく伝える",2,["protect","safety"],"守る理由と行動を伝える。案内だけでは混雑を解消できない場合もある。"]
 ],event:{title:"追加の知らせ：大雨が続く予報",text:"これは架空の追加条件。足元や移動の安全を優先し、必要なら見学を見直そう。",goal:"safety",question:"安全の確認を誰に頼み、どんな情報で見学を続けるか判断する？"}},
 {id:"angkor",key:"w-668",name:"アンコール",country:"カンボジア",theme:"建築の保存と地域の暮らし",
 fact:"UNESCOの解説・決議には、観光管理、遺跡や自然資源のリスク把握、地域住民の参加や暮らしに関する協議が含まれている。",
 scenario:"もし寺院の一部に傷みが見つかり、その周辺を見学に使い続けるか相談することになったら？",
 sources:[["世界遺産の解説","https://whc.unesco.org/en/list/668"],["世界遺産委員会の決議（2025年）","https://whc.unesco.org/en/decisions/8787"]],
 goals:[["protect","建物の保存"],["access","安全に学ぶ機会"],["community","住民の参加と暮らし"]],
 actions:[
 ["expert","専門家と傷みを記録する",3,["protect"],"石材や構造の状態を専門家が調べる。調査結果に応じた修理計画が別に必要。"],
 ["repair","専門家による保存計画を立てる",5,["protect","access"],"安全と遺産の価値を保つため、材料や方法を慎重に選ぶ。時間や人材を要する。"],
 ["path","危険な区画を避ける見学経路を案内",3,["protect","access"],"傷みのある場所に負担をかけにくくする。見学範囲が変わることを説明する。"],
 ["dialogue","住民や現地の仕事をする人と相談する",2,["community"],"暮らしや仕事、文化への影響を共有する。意見が異なる場合もある。"],
 ["education","安全な場所で資料と解説を届ける",2,["access","community"],"見学できない部分についても学ぶ機会をつくる。資料の制作や更新が必要。"]
 ],event:{title:"追加の知らせ：地域から意見が届いた",text:"これは架空の追加条件。見学経路の変更で仕事や生活に影響が出るという相談があった。",goal:"community",question:"地域の人に何を聞き、どんな形で計画に参加してもらう？"}},
 {id:"reef",key:"w-154",name:"グレート・バリア・リーフ",country:"オーストラリア",theme:"海の環境を守る",
 fact:"UNESCOは気候変動、陸から流れ込む水の質、生態系への影響などを長期的な課題としている。複数の対策と協力が必要で、地域の対策だけで海水温上昇を解決できるわけではない。",
 scenario:"もしサンゴの状態を調べる地域チームが、次の活動計画を立てることになったら？",
 sources:[["世界遺産の解説","https://whc.unesco.org/en/list/154/"],["世界遺産委員会の決議（2026年）","https://whc.unesco.org/en/decisions/9108"]],
 goals:[["monitor","生態系の変化の把握"],["water","水質・地域の負担軽減"],["cooperate","長期的な協力と気候対策"]],
 actions:[
 ["monitor","サンゴの状態を継続して調べる",3,["monitor"],"変化を記録して対策を見直す。調査だけでサンゴが回復するとは限らない。"],
 ["catchment","陸からの土砂・汚れを減らす活動",5,["water"],"流域の人々と協力して水質への負担を減らす。効果は場所や時間によって異なる。"],
 ["tour","海での見学ルールと調査への協力",2,["monitor","water"],"生き物に負担をかけない見学と観察への協力を考える。気候変動そのものは解決しない。"],
 ["climate","気候変動対策の長期計画に協力する",4,["cooperate"],"温室効果ガス排出削減など広い範囲での取り組みに協力する。地域だけでは完結しない。"],
 ["partners","先住民の人々・研究者・地域と相談する",2,["cooperate","monitor"],"地域の知識と研究を持ち寄る。参加する人の意思と権利を尊重する。"]
 ],event:{title:"追加の知らせ：海水温が高い状態が続く",text:"これは架空の追加条件。サンゴの変化を調べ、短期対策と長期対策を区別して考えよう。",goal:"monitor",question:"どんな観察結果を集め、いつ誰と計画を見直す？"}}
];
function freeze(o){if(o&&typeof o==="object"){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}freeze(MISSIONS);
const missionFor=id=>MISSIONS.find(m=>m.id===id)||null;
function evaluate(m,ids){
 if(!m||!Array.isArray(ids)||new Set(ids).size!==ids.length||!ids.every(id=>m.actions.some(a=>a[0]===id)))return null;
 const selected=m.actions.filter(a=>ids.includes(a[0])),cost=selected.reduce((n,a)=>n+a[2],0);
 const goals=m.goals.map(([id,label])=>({id,label,actions:selected.filter(a=>a[3].includes(id)).map(a=>a[1])}));
 return {selected,cost,remaining:BUDGET-cost,valid:cost<=BUDGET,goals};
}
function toggle(m,ids,id){
 const prev=evaluate(m,ids);if(!prev?.valid||!m.actions.some(a=>a[0]===id))return null;
 const next=ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];return evaluate(m,next)?.valid?next:null;
}
const FIELDS=Object.freeze({reason:"選んだ理由",tradeoff:"残る課題・調べたいこと",review:"追加の知らせを受けて、どう見直す？"});
function report(m,ids,notes,showEvent){
 const v=evaluate(m,ids);if(!v?.valid)return "";
 const lines=["まなびたね｜世界遺産保護ミッション",m.name+"（"+m.country+"）",m.fact,"架空の学習計画："+m.scenario,"予算 "+v.cost+" / "+BUDGET+" ポイント（教材用の仮定）",""];
 v.selected.forEach(a=>lines.push(a[1]+"（"+a[2]+"ポイント）",a[4]));
 lines.push("","【対策が向いている課題】",...v.goals.map(g=>g.label+"："+(g.actions.join("、")||"まだ対策を選んでいない")),"課題に対策を選んだことを示す一覧であり、改善量・成功率・実際の費用を表さない。");
 if(showEvent)lines.push("",m.event.title,m.event.text,m.event.question);
 Object.entries(FIELDS).forEach(([k,label])=>{if(k!=="review"||showEvent)lines.push("","【"+label+"】",String(notes?.[k]??"").slice(0,400)||"（未記入）");});
 lines.push("","【出典】",...m.sources.map(([label,url])=>label+" "+url));return lines.join("\n");
}
function mount(doc){
 const nav=doc.querySelector("[data-co-nav]"),content=doc.querySelector("[data-co-content]");if(!nav||!content)return;
 let m=missionFor(root.EarthDiscovery?.lessonIds("conservation",new URLSearchParams(root.location.search).get("lesson"))?.[0])||MISSIONS[0];const states=new Map(MISSIONS.map(x=>[x.id,{ids:[],event:false,notes:{reason:"",tradeoff:"",review:""},baseline:null}]));
 const el=(tag,cls,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
 const btn=(txt,fn)=>{const n=el("button","",txt);n.type="button";n.addEventListener("click",fn);return n;};
 const link=(txt,url)=>{const n=el("a","co-link",txt);n.href=url;n.target="_blank";n.rel="noopener noreferrer";return n;};
 function render(){
  const s=states.get(m.id);content.replaceChildren();nav.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.coMission===m.id)));
  const intro=el("section","co-card co-head");intro.append(el("p","co-kicker",m.country+" · "+m.theme),el("h2","",m.name),el("h3","","資料から分かる課題"),el("p","",m.fact),link("登録遺産を地球儀で見る ↗","../index.html#"+m.key));m.sources.forEach(([label,url])=>intro.append(link("UNESCO｜"+label+" ↗",url)));
  const caseBox=el("div","co-case");caseBox.append(el("strong","","もしもミッション（架空）"),el("p","",m.scenario));intro.append(caseBox);content.append(intro);
  const plan=el("section","co-card"),budget=el("p","co-budget");budget.dataset.coBudget="";budget.setAttribute("role","status");
  const bar=el("div","co-budget-bar");bar.setAttribute("aria-hidden","true");
  const cards=el("div","co-actions"),feedback=el("p","co-note");feedback.dataset.coFeedback="";feedback.setAttribute("role","status");
  plan.append(el("h3","","1｜10ポイントで対策を選ぶ"),el("p","co-note","ポイントは架空の教材用の数字で、実際のお金や効果ではないよ。選んだボタンをもう一度押すと取り消せる。"),budget,bar,cards,feedback);
  m.actions.forEach(a=>{
   const row=el("article","co-action"),b=btn("",()=>{const next=toggle(m,s.ids,a[0]);if(next){s.ids=next;feedback.textContent="";update();}else feedback.textContent="予算を超えるため選べません。別の対策を外してみよう。";});
   b.dataset.coAction=a[0];const cost=el("span","co-cost",a[2]+" pt"),title=el("strong","",a[1]);b.append(title,cost);
   const details=el("p","",a[4]),targets=el("p","co-note","関わる課題："+m.goals.filter(g=>a[3].includes(g[0])).map(g=>g[1]).join("・"));row.append(b,details,targets);cards.append(row);
  });
  const reset=btn("対策の選択をすべて外す",()=>{s.ids=[];feedback.textContent="対策の選択を外しました。書いた理由は残っています。";update();});reset.dataset.coReset="";plan.append(reset);content.append(plan);
  const results=el("section","co-card"),coverage=el("div","co-goals"),base=el("div","co-previous");base.dataset.coBaseline="";
  results.append(el("h3","","2｜計画が向いている課題を確かめる"),el("p","co-note","選んだ対策を課題別に整理するよ。成功・失敗や保護効果の点数ではない。課題に対策があっても、実際には調査・協議・専門的な判断が必要。"),coverage,base);content.append(results);
  const news=el("section","co-card"),reveal=btn("追加の知らせを受け取る",()=>{if(!s.ids.length)return;s.baseline=s.ids.slice();s.event=true;update();});reveal.dataset.coReveal="";
  const event=el("div","co-case");event.dataset.coEvent="";event.append(el("h4","",m.event.title),el("p","",m.event.text),el("p","",m.event.question));
  news.append(el("h3","","3｜新しい条件で計画を見直す"),el("p","co-note","はじめの計画を作ってから追加条件に進もう。前の計画を残しながら選び直せる。"),reveal,event);content.append(news);
  const writing=el("section","co-card");writing.append(el("h3","","4｜わたしの保護計画"),el("p","co-note","名前・住所は不要。選択・記述はページを開いている間だけ残り、再読込で消えるよ。TXTで持ち帰るか印刷しよう。"));
  const fields={};
  Object.entries(FIELDS).forEach(([id,label])=>{const row=el("div","co-field"),l=el("label","",label),t=el("textarea",""),p=el("p","co-print-note",s.notes[id]||"（ここに書き足せます）");l.htmlFor="co-"+id;t.id=l.htmlFor;t.rows=3;t.maxLength=400;t.value=s.notes[id];t.dataset.coNote=id;t.addEventListener("input",()=>{s.notes[id]=t.value;p.textContent=t.value||"（ここに書き足せます）";});row.append(l,t,p);writing.append(row);fields[id]=row;});
  const tools=el("div","co-tools"),status=el("p","co-note");status.setAttribute("role","status");
  const txt=btn("TXTで持ち帰る",()=>{let url;try{url=URL.createObjectURL(new Blob([report(m,s.ids,s.notes,s.event)],{type:"text/plain;charset=utf-8"}));const a=el("a","");a.href=url;a.download="heritage-conservation-"+m.id+".txt";doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent="TXTの保存を開始しました。";}catch(e){if(url)URL.revokeObjectURL(url);status.textContent="書き出せませんでした。文章をコピーするか印刷してください。";}});txt.dataset.coExport="";
  const print=btn("A4で印刷する",()=>window.print());
  const transfer=btn("発見シートJSONで持ち帰る",()=>{
    if(![s.notes.reason,s.notes.tradeoff,s.event?s.notes.review:""].some(v=>v.trim())){status.textContent="自分の考えを一つ書いてから持ち帰りましょう。";return;}
    const selected=evaluate(m,s.ids).selected.map(a=>a[1]).join("、")||"まだ選んでいない";
    const observation="選んだ対策（架空の計画）："+selected+(s.event&&s.notes.review.trim()?"\n追加条件を受けた見直し："+s.notes.review:"");
    const result=root.EarthDiscovery?.downloadLearning({kind:"learning",activity:"conservation",ids:[m.id]},{observation,reasoning:s.notes.reason,question:s.notes.tradeoff});
    status.textContent=result?.message||"発見シートの準備ができていません。TXTを利用してください。";
  });transfer.dataset.learningExport="";tools.append(txt,print,transfer);writing.append(tools,el("p","co-note","発見シートJSONでは、残る課題は300文字までです。長い文章はTXTで持ち帰れます。入口の発見シートで「バックアップを復元」して追加してください。同じ資料の記録は上書きしません。"),status);content.append(writing);
  function update(){
   const v=evaluate(m,s.ids);budget.textContent="使用 "+v.cost+" / "+BUDGET+" pt｜残り "+v.remaining+" pt";bar.replaceChildren();for(let i=0;i<BUDGET;i++)bar.append(el("span",i<v.cost?"co-used":""));
   cards.querySelectorAll("button").forEach(b=>{const chosen=s.ids.includes(b.dataset.coAction),action=m.actions.find(a=>a[0]===b.dataset.coAction);b.setAttribute("aria-pressed",String(chosen));b.setAttribute("aria-label",(chosen?"選択中・取り消す：":"選ぶ：")+action[1]+" "+action[2]+"ポイント");});
   reset.disabled=!s.ids.length;reveal.disabled=!s.ids.length||s.event;event.hidden=!s.event;fields.review.hidden=!s.event;
   coverage.replaceChildren();v.goals.forEach(g=>{const card=el("article","co-goal");card.dataset.coGoal=g.id;card.append(el("strong","",g.label),el("p","",g.actions.length?"選んだ対策："+g.actions.join("、"):"まだ対策を選んでいない"));coverage.append(card);});
   base.replaceChildren();base.hidden=!s.event;if(s.event){const old=evaluate(m,s.baseline),changed=s.ids.filter(id=>!s.baseline.includes(id)),removed=s.baseline.filter(id=>!s.ids.includes(id));base.append(el("h4","","最初の計画と比べよう"),el("p","","最初："+old.selected.map(a=>a[1]).join("、")),el("p","","追加："+(changed.map(id=>m.actions.find(a=>a[0]===id)[1]).join("、")||"なし")),el("p","","取り消し："+(removed.map(id=>m.actions.find(a=>a[0]===id)[1]).join("、")||"なし")));const g=v.goals.find(g=>g.id===m.event.goal);base.append(el("p","co-note","追加条件で注目する課題："+g.label+"。"+(g.actions.length?"関わる対策が選ばれている。追加の情報も考えよう。":"この課題に関わる対策を検討しよう。")));}
  }update();
 }
 MISSIONS.forEach(item=>{const b=btn(item.name+"｜"+item.theme,()=>{m=item;render();});b.dataset.coMission=item.id;nav.append(b);});render();
}
const lib={VERSION,BUDGET,MISSIONS,missionFor,evaluate,toggle,report,mount};
if(typeof module==="object"&&module.exports)module.exports=lib;else{root.EarthConservation=lib;if(root.document)mount(root.document);}
})(typeof window!=="undefined"?window:globalThis);
