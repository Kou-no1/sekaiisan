/* Earth Expedition 1.22.0 */
(function(root){const m=(function expeditionModule(){
 "use strict";
 const VERSION="1.22.0";
 const REGIONS=[["AS","アジア","fuji"],["EU","ヨーロッパ","w-394"],["AF","アフリカ","w-86"],["NA","北アメリカ","w-75"],["SA","南アメリカ","w-274"],["OC","オセアニア","w-154"]];
 const RANKS=[
 {at:0,name:"はじめての旅人",en:"TRAVELER"},{at:2,name:"地球の旅人",en:"EARTH TRAVELER"},{at:5,name:"発見の探検家",en:"DISCOVERER"},{at:8,name:"世界の冒険家",en:"ADVENTURER"},{at:12,name:"地球マスター",en:"EARTH MASTER"},{at:16,name:"グランドエクスプローラー",en:"GRAND EXPLORER"}
 ];
 const CATEGORIES=[["all","すべて"],["travel","空の旅"],["pilot","操縦"],["history","時間旅行"],["museum","観察"],["scale","大きさ"],["cross","総合"]];
 const MISSIONS=[
 ["visit1","travel","はじめての空の旅","世界遺産を1か所訪問しよう。","visits",1],
 ["observe1","museum","観察の第一歩","ミュージアムで1か所の観察を完了しよう。","observed",1],
 ["pilot1","pilot","はじめての操縦","自分で操縦して1か所に到着しよう。","pilot",1],
 ["history1","history","時の扉を開こう","歴史ミッションのクイズに1つ正解しよう。","time",1],
 ["scale3","scale","地球のものさし博士","大きさクイズで3問正解しよう。","scale",3],
 ["visit5","travel","世界へ飛び立とう","異なる5か所の世界遺産を訪問しよう。","visits",5],
 ["types2","travel","自然も文化も","文化遺産・自然遺産をそれぞれ1か所以上訪問しよう。","types",2],
 ["region3","travel","3地域の旅人","6地域のうち、3地域の世界遺産を訪問しよう。","regions",3],
 ["route1","travel","コースを制覇","自動コースを1種類、全地点観賞して完走しよう。","routes",1],
 ["observe3","museum","小さな研究者","異なる3か所の観察を完了しよう。","observed",3],
 ["pilot3","pilot","地球のパイロット","異なる3か所に自力で到着しよう。","pilot",3],
 ["history4","history","時代をこえる探検家","4地点すべての歴史ミッションに正解しよう。","time",4],
 ["scale6","scale","大きさマスター","大きさクイズ6問すべてに正解しよう。","scale",6],
 ["deep1","cross","ひとつの遺産を深く知る","同じ世界遺産で、訪問と観察を両方完了しよう。","deep",1],
 ["route3","travel","空の旅の達人","異なる3種類の自動コースを完走しよう。","routes",3],
 ["region6","travel","地球一周の冒険家","6地域すべての世界遺産を訪問しよう。","regions",6]
 ].map(([id,category,title,description,metric,target])=>Object.freeze({id,category,title,description,metric,target}));
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
 const setOf=(values,known)=>new Set((Array.isArray(values)?values:[]).filter(k=>typeof k==="string"&&(!known||known.has(k))));
 function derive(sites,raw={},routes=[],timeKeys=[],scaleTotal=6){
   const catalog=new Map(sites.map(s=>[s.key,s])),known=new Set(catalog.keys()),validRoutes=new Set(routes.filter(r=>r.id!=="free"&&r.keys.length).map(r=>r.id));
   const visits=setOf(raw.visits,known),pilot=setOf(raw.pilot,known),time=setOf(raw.time,new Set(timeKeys.filter(k=>known.has(k)))),observed=setOf(raw.observed,known),completedRoutes=setOf(raw.routes,validRoutes);
   const regionSet=new Set(),types=new Set();
   for(const k of visits){const s=catalog.get(k);for(const r of Array.isArray(s.regions)?s.regions:[])if(REGIONS.some(x=>x[0]===r))regionSet.add(r);if(s.type==="c"||s.type==="n")types.add(s.type);}
   const deep=new Set([...visits].filter(k=>observed.has(k)));
   const quiz=Math.max(0,Math.min(Math.max(0,Math.floor(scaleTotal)||0),Number.isFinite(raw.scale)?Math.floor(raw.scale):0));
   const metrics={visits:visits.size,pilot:pilot.size,time:time.size,observed:observed.size,routes:completedRoutes.size,regions:regionSet.size,types:types.size,deep:deep.size,scale:quiz};
   const missions=MISSIONS.map(m=>({...m,current:Math.min(metrics[m.metric],m.target),done:metrics[m.metric]>=m.target}));
   const completed=missions.filter(m=>m.done).length,rank=RANKS.reduce((r,x)=>completed>=x.at?x:r,RANKS[0]),next=RANKS.find(r=>r.at>completed)||null;
   return {metrics,missions,completed,total:MISSIONS.length,rank,next,visits,pilot,time,observed,completedRoutes,regionSet,types,deep};
 }
 function chooseSite(sites,preferred=[],predicate=()=>true){
   const map=new Map(sites.map(s=>[s.key,s]));
   for(const k of preferred){const s=map.get(k);if(s&&predicate(s))return s;}
   return sites.find(predicate)||null;
 }
 function nextAction(m,state,sites,routes,timeKeys,photoKeys){
   if(!m||m.done)return null;
   const picks=REGIONS.map(r=>r[2]).concat(photoKeys),newVisit=s=>!state.visits.has(s.key);
   const action=(kind,s,label)=>s?{kind,key:s.key,label:label+"｜"+s.name}:null;
   if(m.metric==="visits")return action("visit",chooseSite(sites,picks,newVisit),"飛行する");
   if(m.metric==="types"){
     const type=state.types.has("c")?"n":"c";
     return action("visit",chooseSite(sites,picks,s=>s.type===type&&newVisit(s)),"飛行する");
   }
   if(m.metric==="regions"){
     const missing=REGIONS.find(r=>!state.regionSet.has(r[0]));if(!missing)return null;
     return action("visit",chooseSite(sites,[missing[2],...picks],s=>Array.isArray(s.regions)&&s.regions.includes(missing[0])&&newVisit(s)),"新しい地域へ");
   }
   if(m.metric==="routes"){
     const r=routes.find(r=>r.id!=="free"&&r.keys.length&&!state.completedRoutes.has(r.id));
     return r?{kind:"route",key:r.id,label:r.title+"へ出発"}:null;
   }
   if(m.metric==="pilot")return action("pilot",chooseSite(sites,picks,s=>!state.pilot.has(s.key)),"操縦する");
   if(m.metric==="time"){
     const key=timeKeys.find(k=>!state.time.has(k)&&sites.some(s=>s.key===k));
     return action("time",sites.find(s=>s.key===key),"時の扉へ");
   }
   if(m.metric==="observed"){
     const unobserved=s=>!state.observed.has(s.key);
     const s=chooseSite(sites,photoKeys,s=>photoKeys.includes(s.key)&&unobserved(s))||chooseSite(sites,[],unobserved);
     return action("observe",s,"展示を観察");
   }
   if(m.metric==="scale")return {kind:"scale",key:null,label:"地球のものさしへ"};
   if(m.metric==="deep"){
     const v=chooseSite(sites,photoKeys,s=>state.visits.has(s.key)&&!state.observed.has(s.key));
     if(v)return action("observe",v,"訪れた遺産を観察");
     const o=chooseSite(sites,photoKeys,s=>state.observed.has(s.key)&&!state.visits.has(s.key));
     if(o)return action("visit",o,"観察した遺産へ飛行");
     return action("observe",chooseSite(sites,photoKeys,s=>!state.observed.has(s.key)),"まず展示を観察");
   }
   return null;
 }
 function mount(api){
   let active=false,filter="all",prior=null,launchActions=new Map();
   const dlg=document.createElement("dialog");dlg.id="ef-expedition-dialog";dlg.setAttribute("aria-labelledby","expedition-title");
   dlg.innerHTML=`<div class="ex-shell"><header class="ex-nav"><div><span>MANABITANE · EARTH EXPEDITION</span><strong>地球探検ミッション</strong></div><div class="ex-nav-actions"><button type="button" data-ex="park" aria-label="テーマパークの入口へ戻る">入口へ</button><button type="button" data-ex="close">とじる ×</button></div></header><main class="ex-scroll" data-ex-scroll></main></div>`;
   document.body.append(dlg);
   const $=s=>dlg.querySelector(s),el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
   const btn=(txt,action,key)=>{const b=el("button","",txt);b.type="button";b.dataset.ex=action;if(key!==undefined)b.dataset.key=key;return b;};
   const snapshot=()=>derive(api.sites,api.progress(),api.routes,api.timeKeys,api.scaleTotal());
   function makeProgress(value,max,label){const p=el("progress");p.max=Math.max(1,max);p.value=value;p.setAttribute("aria-label",label);return p;}
   function makeCard(m,state){
     const card=el("article","ex-card"+(m.done?" is-complete":"")),top=el("div","ex-card-top"),badge=el("span","ex-category",CATEGORIES.find(c=>c[0]===m.category)[1]);
     top.append(badge,el("span","ex-status",m.done?"✓ 達成":"挑戦中"));card.append(top,el("h3","",m.title),el("p","ex-desc",m.description));
     const line=el("div","ex-progress-line");line.append(makeProgress(m.current,m.target,m.title),el("strong","",m.current+" / "+m.target));card.append(line);
     if(!m.done){
       const a=nextAction(m,state,api.sites,api.routes,api.timeKeys,api.photoKeys);
       if(a){launchActions.set(m.id,a);const b=btn(a.label,"launch",m.id);b.className="ex-launch";b.disabled=!api.canLaunch(a.kind);card.append(b);if(b.disabled)card.append(el("p","ex-note",["observe","scale"].includes(a.kind)?"展示機能を利用できません。":"地球儀の準備後、進行中の旅を終えると挑戦できます。"));}
     }
     return card;
   }
   function render(){
     const state=snapshot(),out=$("[data-ex-scroll]"),scroll=out.scrollTop;launchActions=new Map();out.replaceChildren();
     const hero=el("section","ex-hero"),eyebrow=el("span","ex-kicker","YOUR EXPLORER RANK"),h=el("h2","","地球探検ミッション");h.id="expedition-title";h.tabIndex=-1;
     hero.append(eyebrow,h,el("p","ex-note","飛ぶ・操縦する・歴史を知る・観察する・大きさを比べる。きみだけの地球探検を楽しもう。"));
     const rank=el("div","ex-rank"),medal=el("div","ex-medal",String(RANKS.indexOf(state.rank)+1).padStart(2,"0"));medal.setAttribute("aria-hidden","true");
     const info=el("div","ex-rank-info");info.append(el("span","ex-kicker",state.rank.en),el("strong","",state.rank.name),el("span","ex-note",state.next?"次のランクまであと "+(state.next.at-state.completed)+" ミッション":"すべての探検ミッションを達成！"));rank.append(medal,info);hero.append(rank,makeProgress(state.completed,state.total,"総合ミッション達成数"),el("p","ex-total",state.completed+" / "+state.total+" ミッション達成"));
     const ladder=el("div","ex-ranks");RANKS.forEach((r,i)=>{const cell=el("div","ex-rank-step"+(state.completed>=r.at?" is-unlocked":""));if(state.rank===r)cell.setAttribute("aria-current","step");cell.append(el("span","",String(i+1).padStart(2,"0")),el("strong","",r.name),el("small","",r.at+"問達成"));ladder.append(cell);});hero.append(ladder);out.append(hero);
     const stats=el("div","ex-stats");
     for(const [label,n] of [["訪問",state.metrics.visits],["地域",state.metrics.regions+"/6"],["操縦",state.metrics.pilot],["歴史",state.metrics.time+"/4"],["観察",state.metrics.observed],["大きさ",state.metrics.scale+"/6"]]){const c=el("div","");c.append(el("strong","",String(n)),el("span","",label));stats.append(c);}out.append(stats);
     const region=el("section","ex-regions");region.append(el("h3","","6地域を巡ろう"));
     const grid=el("div","ex-region-grid");for(const [id,label,key] of REGIONS){
       const done=state.regionSet.has(id),target=chooseSite(api.sites,[key],s=>s.regions?.includes(id)),cell=el("div","ex-region"+(done?" is-complete":""));
       cell.append(el("strong","",label),el("span","ex-note",done?"✓ 訪問済み":"未訪問"));
       if(!done&&target){const a={kind:"visit",key:target.key,label:"飛行する｜"+target.name};launchActions.set("region-"+id,a);const b=btn(target.name+"へ","launch","region-"+id);b.disabled=!api.canLaunch("visit");cell.append(b);}grid.append(cell);
     }region.append(grid,el("p","ex-note","地域区分はアプリ内の6地域。日本の展示地点はアジアとして数えます。複数地域にまたがる登録は該当地域に数えます。"));out.append(region);
     const suggestion=state.missions.find(m=>!m.done&&(()=>{const a=nextAction(m,state,api.sites,api.routes,api.timeKeys,api.photoKeys);return a&&api.canLaunch(a.kind);})());
     if(suggestion){const section=el("section","ex-next");section.append(el("span","ex-kicker","NEXT ADVENTURE"),el("h3","","次のおすすめ"),makeCard(suggestion,state));out.append(section);}
     const section=el("section","ex-missions");section.append(el("h3","","ミッション一覧"));
     const filters=el("div","ex-filters");filters.setAttribute("role","group");filters.setAttribute("aria-label","ミッションの種類");
     for(const [id,label] of CATEGORIES){const b=btn(label,"filter",id);b.setAttribute("aria-pressed",String(filter===id));filters.append(b);}section.append(filters);
     const cards=el("div","ex-card-grid");for(const m of state.missions.filter(m=>filter==="all"||m.category===filter))cards.append(makeCard(m,state));section.append(cards);out.append(section);
     out.append(el("p","ex-note","達成状況はこれまでのパスポートから自動集計。同じ訪問・コースを繰り返しても達成数は増えません。ランクに関係なく、すべての学習機能を使えます。記録は端末内のみです。"));out.scrollTop=scroll;
   }
   function close(reason="user"){
     if(!active)return;active=false;launchActions.clear();if(dlg.open){try{dlg.close();}catch(e){dlg.removeAttribute("open");}}
     if(dlg.parentNode!==document.body)document.body.append(dlg);if(prior?.isConnected)prior.focus({preventScroll:true});api.onClose?.(reason);
   }
   function open(){
     if(active){render();return true;}
     prior=document.activeElement;active=true;filter="all";const host=document.fullscreenElement||document.body;if(dlg.parentNode!==host)host.append(dlg);
     try{dlg.showModal();}catch(e){active=false;if(dlg.parentNode!==document.body)document.body.append(dlg);return false;}
     render();$("[data-ex-scroll]").scrollTop=0;$("#expedition-title")?.focus({preventScroll:true});return true;
   }
   dlg.addEventListener("click",e=>{
     const b=e.target.closest("button[data-ex]");if(!b||b.disabled)return;
     const k=b.dataset.key;
     switch(b.dataset.ex){
       case "close":close();break;
       case "park":api.park?.();break;
       case "filter":if(CATEGORIES.some(c=>c[0]===k)){filter=k;render();dlg.querySelector('[data-ex="filter"][data-key="'+k+'"]')?.focus({preventScroll:true});}break;
       case "launch":{const a=launchActions.get(k);if(a&&api.canLaunch(a.kind)){close("launch");api.launch(a);}break;}
     }
   });
   dlg.addEventListener("cancel",e=>{e.preventDefault();close();});
   dlg.addEventListener("close",()=>{if(active&&!dlg.open)close();});
   dlg.addEventListener("keydown",e=>e.stopPropagation());
   $('[data-ex="park"]').hidden=typeof api.park!=="function";
   return {open,close,active:()=>active,stats:snapshot};
 }
 return {VERSION,REGIONS,RANKS,CATEGORIES,MISSIONS,derive,nextAction,mount};
})();if(typeof module==='object'&&module.exports)module.exports=m;else root.EarthExpedition=m;})(typeof window!=='undefined'?window:globalThis);
