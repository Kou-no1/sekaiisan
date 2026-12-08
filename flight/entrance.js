/* Earth Entrance 1.11.0 */
(function(root){const m=(function entranceModule(){
 "use strict";
 const VERSION="1.11.0",PREF="sekaiisan-entrance-pref-v1",SEEN="sekaiisan-entrance-seen-v1";
 const HERO_KEYS=["fuji","w-274","w-303","w-86"];
 const ATTRACTIONS=[
  {id:"flight",no:"01",en:"EARTH FLIGHT",title:"世界を空から見る",text:"行き先をえらび、地球儀から絶景へ。",meta:"7つのコース",cta:"コースをえらぶ",photo:"fuji",group:"primary",needsMap:true},
  {id:"museum",no:"02",en:"EARTH MUSEUM",title:"写真を近くで見る",text:"世界遺産の細部を拡大して、発見を記録。",meta:"写真・歴史資料",cta:"展示をえらぶ",photo:"himeji",group:"primary",needsMap:false},
  {id:"cinema",no:"03",en:"EARTH CINEMA",title:"本物の動画で旅する",text:"富士山・滝・山の夕景を、動く風景で楽しむ。",meta:"3地点の実写映像",cta:"映像の旅に出発",photo:"w-303",group:"primary",needsMap:true},
  {id:"pilot",no:"04",en:"MANUAL FLIGHT",title:"自分で操縦して飛ぶ",text:"方角と距離を見て、目的地へ飛ぼう。",meta:"到着スタンプ",cta:"目的地をえらぶ",photo:"w-75",group:"primary",needsMap:true},
  {id:"time",no:"05",en:"TIME GATE",title:"昔の世界を知る",text:"今と昔の資料から、建築と歴史を比べる。",meta:"4地点の時間旅行",cta:"時の旅に出発",photo:"w-86",group:"primary",needsMap:true},
  {id:"scale",no:"06",en:"SCALE LAB",title:"大きさをくらべる",text:"建物の高さや自然の広さを比べよう。",meta:"3部門・12地点",cta:"比較するものをえらぶ",photo:null,group:"primary",needsMap:false},
  {id:"expedition",no:"07",en:"EARTH EXPEDITION",title:"次のミッションに挑戦",text:"学びをふり返り、次の探検へ。",meta:"16ミッション・6段階",cta:"ミッションを見る",photo:"w-438",group:"record",needsMap:false},
  {id:"passport",no:"08",en:"MY EARTH PASSPORT",title:"旅の記録を見る",text:"訪問・操縦・観察のスタンプを確認。",meta:"この端末の記録",cta:"パスポートを開く",photo:null,group:"record",needsMap:true},
  {id:"globe",no:"09",en:"WORLD HERITAGE GLOBE",title:"地球儀で調べる",text:"国や地域から世界遺産を探す。",meta:"全遺産検索",cta:"地球儀へ",photo:null,group:"navigation",needsMap:false}
 ];
 const PRIMARY=ATTRACTIONS.filter(a=>a.group==="primary").map(a=>a.id);
 const RECORDS=ATTRACTIONS.filter(a=>a.group==="record").map(a=>a.id);
 function unavailableReason(id,state){
  const a=byId(id);
  if(!a)return "現在利用できません";
  if(id==="cinema"&&!state.cinema)return "映像機能を準備できません";
  if(id==="cinema"&&state.gentle)return "動き設定を「通常」にすると再生できます";
  if(id==="cinema"&&state.photos===false)return "画像をONにすると再生できます";
  if(a.needsMap&&!state.ready)return state.mapStatus==="failed"?"地球儀を準備できません。展示室を使ってね":"地球儀の準備中";
  if(id==="museum"&&!state.museum||id==="scale"&&!state.scale||id==="expedition"&&!state.expedition)return "現在利用できません";
  return "";
 }
 const get=(storage,key)=>{try{return storage?.getItem(key)||null;}catch(e){return null;}};
 const set=(storage,key,value)=>{try{storage?.setItem(key,value);return !!storage;}catch(e){return false;}};
 const byId=id=>ATTRACTIONS.find(a=>a.id===id);
 function shouldOpen({hash="",preference=null,seen=null,modalSupported=true}={}){return modalSupported&&!hash&&preference!=="globe"&&seen!=="1";}
 function availability(id,state){return !!byId(id)&&!unavailableReason(id,state);}
 function safeScene(s){
  return !!s&&typeof s.title==="string"&&typeof s.author==="string"&&typeof s.license==="string"&&typeof s.licenseUrl==="string"&&s.licenseUrl.startsWith("https://")&&typeof s.source==="string"&&s.source.startsWith("https://commons.wikimedia.org/wiki/File:")&&typeof s.src==="string"&&/^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/[a-f0-9]\/[a-f0-9]{2}\/[^/]+\/1280px-[^/]+$/.test(s.src);
 }
 function nextHero(index,delta,count){return count>0?((index+Math.sign(delta))%count+count)%count:0;}
 function mount(api){
  const dlg=document.createElement("dialog");dlg.id="ef-entrance-dialog";dlg.setAttribute("aria-labelledby","ee-title");
  dlg.innerHTML=`<div class="ee-shell">
    <header class="ee-header"><div class="ee-brand"><small>MANABITANE · EARTH FLIGHT</small><strong>世界遺産ちきゅうぎ</strong></div><div class="ee-head-actions"><button type="button" data-ee="images" aria-pressed="true">画像：ON</button><button type="button" data-ee="launch" data-key="globe" class="ee-exit">地球儀へ →</button></div></header>
    <main class="ee-scroll">
      <section class="ee-hero" aria-label="世界の風景"><div class="ee-hero-photo" data-ee-photo></div><div class="ee-hero-content"><p class="ee-kicker">THE WORLD IS YOUR CLASSROOM</p><h1 id="ee-title" tabindex="-1">地球を、飛ぼう。</h1><p class="ee-lead">見て、飛んで、比べて。世界遺産を探検しよう。</p></div><div class="ee-hero-bottom"><div class="ee-hero-credit" data-ee-credit></div><div class="ee-hero-nav" data-ee-hero-nav><button type="button" data-ee="prev" aria-label="前の風景">‹</button><span data-ee-hero-index aria-live="polite"></span><button type="button" data-ee="next" aria-label="次の風景">›</button></div></div></section>
      <section class="ee-attractions" aria-label="学習目的から選ぶ"><p class="ee-kicker">CHOOSE YOUR ADVENTURE</p><div class="ee-action-heading"><h2>何をしてみたい？</h2><button type="button" data-ee="motion" aria-pressed="false" title="動く映像が苦手なときはひかえめにできます">動き：通常</button></div><p class="ee-ready" data-ee-ready role="status"></p><div class="ee-grid" data-ee-grid></div></section>
      <section class="ee-records" aria-label="探検の記録"><h2>きみの探検記録</h2><div class="ee-journey"><div class="ee-rank"><small>EXPLORER RANK</small><strong data-ee-rank>はじめての旅人</strong><span data-ee-rank-note></span></div><div class="ee-stat"><strong data-ee-visits>0</strong><small>訪れた遺産</small></div><div class="ee-stat"><strong data-ee-missions>0 / 16</strong><small>ミッション</small></div><div class="ee-stat"><strong data-ee-catalog></strong><small>世界遺産データ</small></div></div><div class="ee-record-grid" data-ee-records></div></section>
      <footer class="ee-footer"><div><label class="ee-pref"><input type="checkbox" data-ee-pref> 次回から地球儀を先に開く</label><p class="ee-note" data-ee-pref-note>入口は地球儀の「冒険のエントランス」からいつでも開けます。</p></div><p class="ee-note">学習機能は無料で利用できます。</p></footer>
    </main></div>`;
  document.body.append(dlg);
  const $=s=>dlg.querySelector(s),$$=s=>[...dlg.querySelectorAll(s)];
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const link=(text,url)=>{const a=el("a","",text);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
  let active=false,hero=0,poll=0,prior=null,heroToken=0,readyKey="",launching=false;
  const heroes=HERO_KEYS.map(k=>api.scenes[k]).filter(safeScene);
  function state(){return api.state();}
  function renderHero(){
    const token=++heroToken,photo=$("[data-ee-photo]"),credit=$("[data-ee-credit]"),s=heroes[hero];
    photo.replaceChildren();credit.replaceChildren();
    photo.classList.remove("is-ready");const enabled=api.photos()&&!!s;
    $("[data-ee-hero-nav]").hidden=!enabled||heroes.length<2;
    $("[data-ee-hero-index]").textContent=heroes.length?(hero+1)+" / "+heroes.length:"";
    if(!enabled){credit.textContent="世界の遺産を探検しよう";return;}
    const img=el("img","");img.alt=s.title+"の"+s.kind;img.decoding="async";img.fetchPriority="high";img.referrerPolicy="no-referrer";img.style.objectPosition=s.position||"50% 50%";
    img.onload=()=>{if(token!==heroToken)return;photo.classList.add("is-ready");};
    img.onerror=()=>{if(token!==heroToken)return;photo.replaceChildren();credit.replaceChildren(el("span","","風景写真を読み込めませんでした"));};
    photo.classList.remove("is-ready");photo.append(img);img.src=s.src;
    credit.append(el("strong","",s.title+" ｜ "+s.kind),link(s.author,s.source),document.createTextNode(" · "),link(s.license,s.licenseUrl),document.createTextNode(" · トリミング表示"));
  }
  function renderCards(){
    const grid=$("[data-ee-grid]"),records=$("[data-ee-records]");grid.replaceChildren();records.replaceChildren();
    for(const a of ATTRACTIONS.filter(a=>a.group!=="navigation")){
      const card=el("article","ee-card ee-card-"+a.id),b=el("button","ee-card-action");b.type="button";b.dataset.ee="launch";b.dataset.key=a.id;if(a.id==="flight")b.classList.add("ee-primary-card");
      const pic=el("div","ee-card-photo"),s=api.scenes[a.photo];let hasImage=api.photos()&&safeScene(s);
      if(hasImage){const img=el("img","");img.alt="";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.style.objectPosition=s.position||"50% 50%";img.onerror=()=>{pic.replaceChildren(el("span","ee-card-number",a.no));};pic.append(img);img.src=window.EarthQuality?.galleryUrl(s.src,330)||s.src;img.srcset=window.EarthQuality?.cardSources(s.src)||"";img.sizes="(max-width:380px) 100vw, (max-width:760px) 50vw, 360px";}
      else if(a.id==="scale"){
        const preview=el("div","ee-scale-preview");preview.setAttribute("aria-hidden","true");
        const bars=el("div","ee-scale-bars"),data=window.EarthScale?.byKey;
        const records=typeof data==="function"?[["w-307","女神像（台座込み）"],["w-86","大ピラミッド（建造時）"]].map(([k,label])=>({label,value:data(k)?.value})).filter(r=>Number.isFinite(r.value)&&r.value>0):[];
        if(records.length===2){const max=Math.max(...records.map(r=>r.value));for(const r of records){const col=el("div",""),bar=el("span","ee-scale-bar");bar.style.height=(r.value/max*52)+"px";col.append(el("small","",r.value+"m"),bar,el("span","",r.label));bars.append(col);}preview.append(el("span","","高さをくらべる"),bars);}else preview.append(el("span","","高さ・標高・広さの比較"));
        pic.append(preview);
      }else if(a.id==="passport"){const p=el("div","ee-passport-preview");p.setAttribute("aria-hidden","true");p.append(el("strong","","EARTH PASSPORT"),el("span","","訪問・観察・操縦"));pic.append(p);}
      else pic.append(el("span","ee-card-number",a.no));
      if(a.id==="cinema")pic.append(el("span","ee-preview-badge","▶ 実写映像"));
      if(a.id==="pilot")pic.append(el("span","ee-preview-badge","↑ 方角・距離"));
      if(a.id==="time")pic.append(el("span","ee-preview-badge","今と昔を比較"));
      if(a.id==="museum")pic.append(el("span","ee-preview-badge","＋ 拡大して観察"));
      const body=el("div","ee-card-body");
      body.append(el("span","ee-kicker",a.no+" / "+a.en),el("strong","",a.title),el("span","ee-card-description",a.text),el("span","ee-card-meta",a.meta),el("span","ee-card-cta",a.cta+" →"));b.append(pic,body);card.append(b);
      if(hasImage){const c=el("div","ee-card-credit");c.append(link(s.author,s.source),document.createTextNode(" · "),link(s.license,s.licenseUrl),document.createTextNode(" · 一部表示"));card.append(c);}
      (a.group==="record"?records:grid).append(card);
    }
    readyKey="";syncAvailability();
  }
  function syncAvailability(){
    if(!active)return;const st=state(),fingerprint=[st.ready,st.museum,st.scale,st.expedition,st.mapStatus,st.cinema,st.gentle,st.photos].join("/");
    if(readyKey===fingerprint)return;
    readyKey=fingerprint;
    for(const b of $$('[data-ee="launch"]')){
      const a=byId(b.dataset.key),ok=availability(a?.id,st);b.disabled=!ok;
      const c=b.querySelector(".ee-card-cta");if(c)c.textContent=ok?a.cta+" →":unavailableReason(a?.id,st);
    }
    $("[data-ee-ready]").textContent=st.ready?"地球儀の準備ができました。":st.mapStatus==="failed"?"地球儀を準備できませんでした。展示室・ミッション・一覧は利用できます。":"地球儀を準備中です。展示室・ミッションは先に楽しめます。";
    const motion=$("[data-ee=motion]");motion.setAttribute("aria-pressed",String(!!st.gentle));motion.textContent=st.gentle?"動き：ひかえめ":"動き：通常";if(st.ready&&poll){clearInterval(poll);poll=0;}
  }
  function syncProgress(){
    const st=state(),p=st.progress||{};const counts=Number.isFinite(p.visits)?p.visits:0,done=Number.isFinite(p.completed)?p.completed:0,total=Number.isFinite(p.total)?p.total:16;
    $("[data-ee-rank]").textContent=p.rank||"はじめての旅人";
    $("[data-ee-rank-note]").textContent=p.nextAt!=null?"次のランクまであと "+Math.max(0,p.nextAt-done)+" ミッション":done===total?"全ミッション達成！":"自分のペースで世界を旅しよう";
    $("[data-ee-visits]").textContent=counts.toLocaleString("ja-JP")+"か所";
    $("[data-ee-missions]").textContent=done+" / "+total;
    $("[data-ee-catalog]").textContent=Number(st.catalog||0).toLocaleString("ja-JP");
  }
  function syncImages(){const b=$('[data-ee="images"]');b.setAttribute("aria-pressed",String(api.photos()));b.textContent=api.photos()?"画像：ON":"画像：OFF";renderHero();renderCards();}
  function close(){
    if(!active)return;active=false;clearInterval(poll);poll=0;heroToken++;$("[data-ee-photo]").replaceChildren();$("[data-ee-grid]").replaceChildren();$("[data-ee-records]").replaceChildren();
    if(dlg.open){try{dlg.close();}catch(e){dlg.removeAttribute("open");}}
    if(prior?.isConnected)prior.focus({preventScroll:true});api.onClose?.();
  }
  function open(){
    if(active)return true;
    if(typeof dlg.showModal!=="function")return false;
    prior=document.activeElement;hero=0;active=true;readyKey="";
    try{dlg.showModal();}catch(e){active=false;return false;}
    set(api.session,SEEN,"1");$("[data-ee-pref]").checked=get(api.storage,PREF)==="globe";
    $("[data-ee-pref-note]").textContent="入口は地球儀の「冒険のエントランス」からいつでも開けます。";
    syncProgress();syncImages();syncAvailability();
    $(".ee-scroll").scrollTop=0;$("#ee-title").focus({preventScroll:true});if(!state().ready)poll=setInterval(syncAvailability,600);return true;
  }
  function maybeOpen(hash){return shouldOpen({hash,preference:get(api.storage,PREF),seen:get(api.session,SEEN),modalSupported:typeof dlg.showModal==="function"})&&open();}
  dlg.addEventListener("click",e=>{
    const b=e.target.closest("button[data-ee]");if(!b||b.disabled)return;
    switch(b.dataset.ee){
      case "launch":{if(launching)return;const id=b.dataset.key;if(!availability(id,state())){readyKey="";syncAvailability();return;}launching=true;close();try{if(api.launch(id)===false){open();$("[data-ee-ready]").textContent="この体験を開始できませんでした。もう一度試すか、別の体験を選んでね。";}}catch(err){api.failed?.();open();$("[data-ee-ready]").textContent="この体験を開始できませんでした。別の体験も選べます。";}finally{launching=false;}break;}
      case "images":api.setPhotos(!api.photos());syncImages();break;
      case "motion":api.setMotion?.(!state().gentle);readyKey="";syncAvailability();break;
      case "prev":hero=nextHero(hero,-1,heroes.length);renderHero();break;
      case "next":hero=nextHero(hero,1,heroes.length);renderHero();break;
    }
  });
  $("[data-ee-pref]").addEventListener("change",e=>{const ok=set(api.storage,PREF,e.target.checked?"globe":"entrance");$("[data-ee-pref-note]").textContent=ok?"設定をこの端末に保存しました。入口はいつでも開けます。":"この端末では次回の設定を保存できません。";});
  dlg.addEventListener("cancel",e=>{e.preventDefault();close();});
  dlg.addEventListener("close",()=>{if(active&&!dlg.open)close();});
  dlg.addEventListener("keydown",e=>e.stopPropagation());
  return {open,close,maybeOpen,active:()=>active};
 }
 return {VERSION,HERO_KEYS,ATTRACTIONS,PRIMARY,RECORDS,PREF,SEEN,shouldOpen,availability,unavailableReason,safeScene,nextHero,mount};
})();if(typeof module==='object'&&module.exports)module.exports=m;else root.EarthEntrance=m;})(typeof window!=='undefined'?window:globalThis);
