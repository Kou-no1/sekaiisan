/* Earth Entrance 1.13.0 */
(function(root){const m=(function entranceModule(){
 "use strict";
 const VERSION="1.13.0",PREF="sekaiisan-entrance-pref-v1",SEEN="sekaiisan-entrance-seen-v1";
 const HERO_KEYS=["fuji","w-274","w-303","w-86"];
 const ATTRACTIONS=[
  {id:"flight",cta:"空の旅を選ぶ",no:"01",en:"EARTH FLIGHT",title:"地球の翼",text:"雲をこえて、世界の絶景へ。",meta:"7つのコース・自分だけの旅",photo:"fuji",group:"flight",needsMap:true},
  {id:"pilot",cta:"自分で飛んでみる",no:"02",en:"MANUAL FLIGHT",title:"地球のパイロット",text:"自分で操縦して目的地へ。",meta:"方角・距離・到着スタンプ",photo:"w-75",group:"flight",needsMap:true},
  {id:"time",cta:"昔の世界へ行く",no:"03",en:"TIME GATE",title:"時の扉",text:"歴史資料から昔の世界を探る。",meta:"4地点のタイムトラベル",photo:"w-86",group:"flight",needsMap:true},
  {id:"museum",cta:"写真をじっくり見る",no:"04",en:"EARTH MUSEUM",title:"世界遺産ミュージアム",text:"細部まで見て、発見を記録しよう。",meta:"写真・歴史資料・観察メモ",photo:"himeji",group:"learn",needsMap:false},
  {id:"scale",cta:"大きさをくらべる",no:"05",en:"SCALE LAB",title:"地球のものさし",text:"世界遺産の大きさを比べよう。",meta:"高さ・標高・登録面積",photo:"w-303",group:"learn",needsMap:false},
  {id:"expedition",cta:"探検に挑戦する",no:"06",en:"EARTH EXPEDITION",title:"地球探検ミッション",text:"きみだけの探検家ランクを育てよう。",meta:"16ミッション・6段階のランク",photo:"w-438",group:"learn",needsMap:false},
  {id:"passport",cta:"旅の記録を見る",no:"07",en:"MY EARTH PASSPORT",title:"地球のパスポート",text:"訪れた場所と思い出を集めよう。",meta:"訪問・操縦・観察の記録",photo:null,group:"record",needsMap:true},
  {id:"globe",cta:"遺産をさがす",no:"08",en:"WORLD HERITAGE GLOBE",title:"地球儀で調べる",text:"国や地域から世界遺産を探す。",meta:"全遺産検索・授業の調べ学習",photo:null,group:"record",needsMap:false}
 ];
 const get=(storage,key)=>{try{return storage?.getItem(key)||null;}catch(e){return null;}};
 const set=(storage,key,value)=>{try{storage?.setItem(key,value);return !!storage;}catch(e){return false;}};
 const CINEMA_ENTRY=Object.freeze({id:"cinema",needsMap:true,title:"絶景シネマの旅"});
 const TOUR_ENTRY=Object.freeze({id:"tour",needsMap:true,title:"自分だけの旅"});
 const byId=id=>id==="cinema"?CINEMA_ENTRY:id==="tour"?TOUR_ENTRY:ATTRACTIONS.find(a=>a.id===id);
 function shouldOpen({hash="",preference=null,seen=null,modalSupported=true}={}){return modalSupported&&!hash&&preference!=="globe"&&seen!=="1";}
 function availability(id,state){const a=byId(id);return !!a&&(!a.needsMap||!!state.ready)&&(id!=="cinema"||!!state.cinema)&&(id!=="museum"||!!state.museum)&&(id!=="scale"||!!state.scale)&&(id!=="expedition"||!!state.expedition);}
 function safeScene(s){
  return !!s&&typeof s.title==="string"&&typeof s.author==="string"&&typeof s.license==="string"&&typeof s.licenseUrl==="string"&&s.licenseUrl.startsWith("https://")&&typeof s.source==="string"&&s.source.startsWith("https://commons.wikimedia.org/wiki/File:")&&typeof s.src==="string"&&/^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/[a-f0-9]\/[a-f0-9]{2}\/[^/]+\/1280px-[^/]+$/.test(s.src);
 }
 function nextHero(index,delta,count){return count>0?((index+Math.sign(delta))%count+count)%count:0;}
 function mount(api){
  const dlg=document.createElement("dialog");dlg.id="ef-entrance-dialog";dlg.setAttribute("aria-labelledby","ee-title");
  dlg.innerHTML=`<div class="ee-shell">
    <header class="ee-header"><div class="ee-brand"><small>MANABITANE · EARTH FLIGHT</small><strong>世界遺産ちきゅうぎ</strong></div><div class="ee-head-actions"><button type="button" data-ee="images" aria-pressed="true">画像：ON</button><button type="button" data-ee="launch" data-key="globe" class="ee-exit">地球儀へ →</button></div></header>
    <main class="ee-scroll">
      <section class="ee-hero" aria-label="世界の風景"><div class="ee-hero-photo" data-ee-photo></div><div class="ee-hero-content"><p class="ee-kicker">THE WORLD IS YOUR CLASSROOM</p><h1 id="ee-title" tabindex="-1">地球を、飛ぼう。</h1><p class="ee-lead">空から世界遺産へ。きみだけの発見を集めよう。</p><div class="ee-feature"><p class="ee-feature-label">おすすめのアトラクション</p><button type="button" data-ee="launch" data-key="cinema" aria-describedby="ee-feature-note" class="ee-primary ee-feature-button"><strong>3つの絶景をめぐる →</strong><span>富士山・イグアスの滝・ヨセミテ</span></button><p id="ee-feature-note" class="ee-film-note">実写映像・写真・地球儀で旅をする（通信・設定により映像は写真や地図になります）</p></div><div class="ee-hero-actions"><button type="button" data-ee="launch" data-key="flight" class="ee-secondary">ほかの空の旅を選ぶ →</button><button type="button" data-ee="launch" data-key="museum" class="ee-secondary">写真を見て発見する →</button><button type="button" data-ee="launch" data-key="tour" class="ee-secondary ee-tour-entry">自分だけの旅をつくる →</button></div><p class="ee-ready" data-ee-ready role="status"></p></div><div class="ee-hero-bottom"><div class="ee-hero-credit" data-ee-credit></div><div class="ee-hero-nav" data-ee-hero-nav><button type="button" data-ee="prev" aria-label="前の風景">‹</button><span data-ee-hero-index aria-live="polite"></span><button type="button" data-ee="next" aria-label="次の風景">›</button></div></div></section>
      <section class="ee-journey" aria-label="探検の記録"><div class="ee-rank"><small>EXPLORER RANK</small><strong data-ee-rank>はじめての旅人</strong><span data-ee-rank-note></span></div><div class="ee-stat"><strong data-ee-visits>0</strong><small>訪れた遺産</small></div><div class="ee-stat"><strong data-ee-missions>0 / 16</strong><small>ミッション</small></div><div class="ee-stat"><strong data-ee-catalog></strong><small>世界遺産データ</small></div></section>
      <section class="ee-attractions"><p class="ee-kicker">CHOOSE YOUR ADVENTURE</p><h2>きょうは、どこへ行く？</h2><div class="ee-grid" data-ee-grid></div></section>
      <footer class="ee-footer"><div><label class="ee-pref"><input type="checkbox" data-ee-pref> 次回から地球儀を先に開く</label><p class="ee-note" data-ee-pref-note>入口は地球儀の「冒険のエントランス」からいつでも開けます。</p></div><button type="button" data-ee="launch" data-key="globe">地球儀に戻る</button></footer>
    </main></div>`;
  document.body.append(dlg);
  const $=s=>dlg.querySelector(s),$$=s=>[...dlg.querySelectorAll(s)];
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const link=(text,url)=>{const a=el("a","",text);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
  let active=false,hero=0,poll=0,prior=null,heroToken=0,readyKey="";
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
    const grid=$("[data-ee-grid]");grid.replaceChildren();
    for(const a of ATTRACTIONS){
      const card=el("article","ee-card ee-card-"+a.id),b=el("button","ee-card-action");b.type="button";b.dataset.ee="launch";b.dataset.key=a.id;
      const pic=el("div","ee-card-photo"),s=api.scenes[a.photo];let hasImage=api.photos()&&safeScene(s);
      if(hasImage){const img=el("img","");img.alt="";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.style.objectPosition=s.position||"50% 50%";img.onerror=()=>{pic.replaceChildren(el("span","ee-card-number",a.title));};pic.append(img);img.src=window.EarthQuality?.galleryUrl(s.src,330)||s.src;img.srcset=window.EarthQuality?.cardSources(s.src)||"";img.sizes="(max-width:380px) 100vw, (max-width:760px) 50vw, 360px";}
      else pic.append(el("span","ee-card-number",a.title));
      const body=el("div","ee-card-body");
      body.append(el("span","ee-kicker",a.no+" / "+a.en),el("strong","",a.title),el("span","ee-card-description",a.text),el("span","ee-card-meta",a.meta),el("span","ee-card-cta",a.cta+" →"));b.append(pic,body);card.append(b);
      if(hasImage){const c=el("div","ee-card-credit");c.append(link(s.author,s.source),document.createTextNode(" · "),link(s.license,s.licenseUrl),document.createTextNode(" · 一部表示"));card.append(c);}
      grid.append(card);
    }
    readyKey="";syncAvailability();
  }
  function syncAvailability(){
    if(!active)return;const st=state(),fingerprint=[st.ready,st.museum,st.scale,st.expedition,st.cinema,st.mapStatus].join("/");
    if(readyKey===fingerprint)return;
    readyKey=fingerprint;
    for(const b of $$('[data-ee="launch"]')){
      const a=byId(b.dataset.key),ok=availability(a?.id,st);b.disabled=!ok;
      const c=b.querySelector(".ee-card-cta");if(c)c.textContent=ok?a.cta+" →":a?.needsMap?(st.mapStatus==="failed"?"地球儀を準備できません":"地球儀の準備待ち"):"現在利用できません";
    }
    $("[data-ee-ready]").textContent=st.ready?"地球儀の準備ができました。":st.mapStatus==="failed"?"地球儀を準備できませんでした。展示室・ミッション・一覧は利用できます。":"地球儀を準備中です。展示室・ミッションは先に楽しめます。";
    if(st.ready&&poll){clearInterval(poll);poll=0;}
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
    if(!active)return;active=false;clearInterval(poll);poll=0;heroToken++;$("[data-ee-photo]").replaceChildren();$("[data-ee-grid]").replaceChildren();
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
      case "launch":{const id=b.dataset.key;if(!availability(id,state())){readyKey="";syncAvailability();return;}close();try{if(api.launch(id)===false){open();$("[data-ee-ready]").textContent="この体験を開始できませんでした。もう一度試すか、別の体験を選んでね。";}}catch(err){api.failed?.();open();$("[data-ee-ready]").textContent="この体験を開始できませんでした。別の体験も選べます。";}break;}
      case "images":api.setPhotos(!api.photos());syncImages();break;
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
 return {VERSION,HERO_KEYS,ATTRACTIONS,CINEMA_ENTRY,TOUR_ENTRY,PREF,SEEN,shouldOpen,availability,safeScene,nextHero,mount};
})();if(typeof module==='object'&&module.exports)module.exports=m;else root.EarthEntrance=m;})(typeof window!=='undefined'?window:globalThis);
