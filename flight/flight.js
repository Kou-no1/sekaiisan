/* Earth Flight 1.1.0 — original Manabitane experience. */
(function(root){
  const lib=(function flightModule(){
  "use strict";
  const VERSION="1.1.0";
  const ROUTES=[
    {id:"world",no:"01",title:"地球一周の旅",sub:"雲をこえて、世界の絶景へ。",theme:"world",keys:["fuji","w-438","w-668","w-86","w-75","w-274","w-303","w-154"]},
    {id:"japan",no:"02",title:"日本の空の旅",sub:"北の海から南の森まで。",theme:"japan",keys:["shiretoko","shirakami","fuji","shirakawa","himeji","itsukushima","yakushima"]},
    {id:"nature",no:"03",title:"大自然の旅",sub:"山、渓谷、滝、サンゴ礁。",theme:"nature",keys:["w-120","w-75","w-308","w-303","w-1","w-154"]},
    {id:"history",no:"04",title:"文明と歴史の旅",sub:"人が残した歴史を空から。",theme:"history",keys:["w-86","w-326","w-252","w-438","w-668","w-274"]},
    {id:"night",no:"05",title:"昼と夜の地球",sub:"今、太陽が照らしているのは？",theme:"night",night:true,keys:["fuji","w-166","w-252","w-86","w-394","w-75","w-274"]},
    {id:"free",no:"06",title:"自由飛行",sub:"行きたい場所を、自分で選ぶ。",theme:"free",keys:[]}
  ];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const clean=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[\s・･\-－]/g,"");
  const validSite=s=>s&&typeof s.key==="string"&&Number.isFinite(s.lng)&&Number.isFinite(s.lat)&&Math.abs(s.lat)<=90&&Math.abs(s.lng)<=180;
  function routeSites(route,sites){const m=new Map(sites.filter(validSite).map(s=>[s.key,s]));return route.keys.map(k=>m.get(k)).filter(Boolean);}
  function searchSites(sites,q){const v=clean(q);return sites.filter(validSite).filter(s=>!v||clean([s.name,s.country,s.en,s.reading].join(" ")).includes(v));}
  function duration(route, count, gentle=false){return Math.round((count*(gentle?10:23)+3)/60*10)/10;}
  function cameraPlan(site,photo,night,gentle,globeZoom){
    const c=[site.lng,clamp(site.lat,-85,85)];
    const z=night?Math.max(globeZoom+.5,1.3):photo?clamp((site.zoom|| (site.type==="c"?13:10))-.6,5.5,15):6.2;
    const pitch=gentle||night?0:photo?48:18;
    const drift=gentle||night?0:Math.min(.8,360/Math.pow(2,z)*.35);
    const end=drift?[((c[0]+drift+540)%360)-180,c[1]]:c;
    return [
      {id:"cross",ms:gentle?180:9000,camera:{center:c,zoom:night?z:Math.min(z,5.1),pitch:0,bearing:0},method:"flyTo"},
      {id:"approach",ms:gentle?180:6500,camera:{center:c,zoom:z,pitch,bearing:gentle||night?0:-12},method:"easeTo"},
      {id:"view",ms:gentle?9400:7500,camera:{center:end,zoom:z,pitch,bearing:gentle||night?0:15},method:"easeTo"}
    ];
  }
  function readPassport(storage,sites){
    const known=new Set(sites.map(s=>s.key));
    try{
      const p=JSON.parse(storage.getItem("sekaiisan-earth-flight-v1")||"{}");
      return {visits:Object.fromEntries(Object.entries(p.visits||{}).filter(([k,v])=>known.has(k)&&v&&typeof v.date==="string").map(([k,v])=>[k,{date:v.date}])),completed:Object.fromEntries(Object.entries(p.completed||{}).filter(([k,v])=>ROUTES.some(r=>r.id===k&&k!=="free")&&Number.isInteger(v)&&v>0))};
    }catch(e){return {visits:{},completed:{}};}
  }
  function makeSound(){
    let ctx=null,gain=null,osc=[],noise=null;
    function start(){
      try{
        if(!ctx){
          const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;
          ctx=new A();gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination);
          [130.81,196,261.63,329.63].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type="sine";o.frequency.value=f;g.gain.value=[.17,.12,.07,.04][i];o.connect(g).connect(gain);o.start();osc.push(o);});
          const b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),a=b.getChannelData(0);let prev=0;
          for(let i=0;i<a.length;i++){prev=(prev+Math.random()*.06-.03)*.98;a[i]=prev;}
          noise=ctx.createBufferSource();noise.buffer=b;noise.loop=true;const filter=ctx.createBiquadFilter();filter.type="lowpass";filter.frequency.value=430;noise.connect(filter).connect(gain);noise.start();
        }
        ctx.resume().catch(()=>{});gain.gain.setTargetAtTime(.22,ctx.currentTime,.6);return true;
      }catch(e){return false;}
    }
    function quiet(){if(ctx&&gain)gain.gain.setTargetAtTime(0,ctx.currentTime,.13);}
    function close(){if(ctx){const old=ctx;ctx=null;gain=null;osc=[];noise=null;old.close().catch(()=>{});}}
    return {start,quiet,close};
  }
  function mount(api){
    const wrap=document.querySelector(".mapwrap"),mapEl=document.getElementById("map"),panel=document.getElementById("panel"),entry=document.getElementById("ef-entry");
    if(!wrap||!mapEl||!panel||!entry)return;
    const sites=api.sites().filter(validSite),byKey=new Map(sites.map(s=>[s.key,s]));
    let passport=readPassport(localStorageSafe(),sites),saved=true;
    let map=null,snapshot=null,mode="closed",route=null,stops=[],index=0,phases=[],phaseIndex=0,remaining=0,startedAt=0,timer=0,token=0,paused=false,manualSkip=false,visitedThisTrip=new Set(),lastFocus=null,freeCount=12,fullOwned=false;
    let gentle=matchMedia("(prefers-reduced-motion: reduce)").matches,soundOn=false,terrainOn=false,terrainActive=false,terrainFailed=false;
    const sound=makeSound();
    function localStorageSafe(){try{return window.localStorage;}catch(e){return {getItem(){return null;},setItem(){throw e;}};}}
    function persist(){try{localStorageSafe().setItem("sekaiisan-earth-flight-v1",JSON.stringify(passport));saved=true;}catch(e){saved=false;} }
    const root=document.createElement("div");root.id="ef-root";root.hidden=true;
    root.innerHTML=`<div class="ef-cloud" aria-hidden="true"></div><div class="ef-vignette" aria-hidden="true"></div>
    <header class="ef-head"><div class="ef-brand"><span class="ef-kicker">MANABITANE · EARTH FLIGHT</span><span class="ef-brand-name">地球の翼</span></div><div class="ef-top-actions"><button type="button" data-ef="full">全画面</button><button type="button" data-ef="exit" aria-label="フライトを閉じて地球儀へ戻る">とじる ×</button></div></header>
    <section class="ef-sheet" data-ef-view="lobby"><div class="ef-hero"><div class="ef-kicker">THE WORLD IS YOUR CLASSROOM</div><h2 id="ef-title">地球を、飛ぼう。</h2><p>空から見る世界遺産。きみだけの旅に出発しよう。</p></div><div class="ef-options"><button type="button" data-ef="gentle" aria-pressed="false">動きをおさえる</button><button type="button" data-ef="sound" aria-pressed="false">音：OFF</button><button type="button" data-ef="terrain" aria-pressed="false">3D地形：OFF（試験）</button><button type="button" data-ef="passport">地球のパスポート <span data-ef-count></span></button></div><div class="ef-routes" data-ef-routes></div><p class="ef-note">地球儀・衛星写真を使った自動飛行です。写真は読み込み状況によって地図に切り替わります。</p></section>
    <section class="ef-sheet" data-ef-view="free" hidden><button type="button" data-ef="lobby">← コースへ</button><h2>どこへ飛ぶ？</h2><label class="ef-search">世界遺産・国の名前<input type="search" data-ef-search placeholder="例：富士山、ペルー" autocomplete="off"></label><p class="ef-note" data-ef-resultcount></p><div class="ef-free-list" data-ef-results></div><button type="button" data-ef="more">もっと見る</button></section>
    <section class="ef-sheet" data-ef-view="passport" hidden><button type="button" data-ef="lobby">← コースへ</button><div class="ef-kicker">MY EARTH PASSPORT</div><h2>地球のパスポート</h2><div data-ef-passport></div></section>
    <section class="ef-flight" data-ef-view="flying" hidden><div class="ef-hud"><div class="ef-kicker" data-ef-course></div><div class="ef-progress-row"><progress data-ef-progress max="1" value="0" aria-label="フライトの進み具合"></progress><span data-ef-step></span></div></div><div class="ef-caption" aria-live="polite"><div class="ef-location" data-ef-country></div><h2 data-ef-name></h2><p data-ef-status></p><div data-ef-medium class="ef-medium"></div><a data-ef-terrain-credit hidden class="ef-terrain-credit" href="https://mapterhorn.com/attribution/" target="_blank" rel="noopener noreferrer">立体地形：© Mapterhorn・各標高データ提供元</a></div><div class="ef-controls"><button type="button" data-ef="lobby">コース</button><button type="button" data-ef="pause">一時停止</button><button type="button" data-ef="next">次へ</button><button type="button" data-ef="sound" aria-pressed="false">音：OFF</button><button type="button" data-ef="gentle" aria-pressed="false">動きをおさえる</button><button type="button" data-ef="terrain" aria-pressed="false">3D地形：OFF</button></div></section>
    <section class="ef-sheet ef-arrival" data-ef-view="done" hidden><div class="ef-kicker">WELCOME BACK</div><h2>おかえりなさい。</h2><p data-ef-summary></p><div class="ef-arrivals" data-ef-arrivals></div><div class="ef-options"><button type="button" data-ef="lobby">次の旅を選ぶ</button><button type="button" data-ef="passport">パスポートを見る</button><button type="button" data-ef="exit">地球儀へ戻る</button></div></section>`;
    wrap.appendChild(root);
    const $=s=>root.querySelector(s),$$=s=>Array.from(root.querySelectorAll(s));
    const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
    const button=(label,action,key)=>{const b=el("button","",label);b.type="button";b.dataset.ef=action;if(key)b.dataset.efKey=key;return b;};
    function syncOptions(){
      $$('[data-ef="gentle"]').forEach(b=>{b.setAttribute("aria-pressed",String(gentle));b.textContent=gentle?"動き：ひかえめ":"動きをおさえる";});
      $$('[data-ef="sound"]').forEach(b=>{b.setAttribute("aria-pressed",String(soundOn));b.textContent=soundOn?"音：ON":"音：OFF";});
      $$("[data-ef=terrain]").forEach(b=>{b.setAttribute("aria-pressed",String(terrainOn));b.textContent=terrainFailed?"3D地形：利用不可":terrainOn?"3D地形：ON（試験）":"3D地形：OFF（試験）";b.disabled=terrainFailed||gentle;});
      wrap.classList.toggle("ef-gentle",gentle);
      $("[data-ef-count]").textContent=Object.keys(passport.visits).length+"か所";
    }
    function renderRoutes(){
      const list=$("[data-ef-routes]");list.replaceChildren();
      const selected=api.selected();
      if(selected&&byKey.has(selected)){const s=byKey.get(selected),b=button("いま見ている場所へ飛ぶ","site",s.key);b.className="ef-current";b.append(el("strong","",s.name));list.append(b);}
      ROUTES.forEach(r=>{
        const targets=routeSites(r,sites),b=button("","route",r.id);b.className="ef-route ef-theme-"+r.theme;
        b.append(el("span","ef-route-no",r.no+" / FLIGHT"),el("strong","",r.title),el("span","ef-route-desc",r.sub),el("span","ef-route-meta",r.id==="free"?"全 "+sites.length.toLocaleString("ja-JP")+" 件から選ぶ":targets.length+"か所 · 約"+Math.max(1,Math.ceil(duration(r,targets.length,gentle)))+"分"));
        b.disabled=r.id!=="free"&&!targets.length;list.append(b);
      });
      syncOptions();
    }
    function renderFree(){
      const q=$("[data-ef-search]").value,list=searchSites(sites,q),out=$("[data-ef-results]");out.replaceChildren();
      $("[data-ef-resultcount]").textContent=list.length.toLocaleString("ja-JP")+" 件";
      list.slice(0,freeCount).forEach(s=>{const b=button("","site",s.key);b.append(el("strong","",s.name),el("span","",s.country||"世界遺産"));out.append(b);});
      if(!list.length)out.append(el("p","ef-note","見つからなかったよ。別の名前でさがしてね。"));
      $('[data-ef="more"]').hidden=freeCount>=list.length;
    }
    function renderPassport(){
      const out=$("[data-ef-passport]");out.replaceChildren();
      const keys=Object.keys(passport.visits).sort((a,b)=>passport.visits[b].date.localeCompare(passport.visits[a].date));
      out.append(el("p","ef-big-count",keys.length+" / "+sites.length+" か所"),el("p","ef-note",saved?"旅の記録はこの端末だけに保存します。":"この端末では保存できないため、記録は画面を開いている間だけです。"));
      const p=el("progress");p.max=Math.max(1,sites.length);p.value=keys.length;p.setAttribute("aria-label","訪問した世界遺産");out.append(p);
      const c=el("div","ef-completions");ROUTES.filter(r=>r.id!=="free").forEach(r=>c.append(el("span","",r.title+"： "+(passport.completed[r.id]||0)+"回")));out.append(c);
      const list=el("div","ef-stamps");keys.forEach(k=>{const s=byKey.get(k);if(!s)return;const b=button("","detail",k);b.className="ef-stamp";b.append(el("span","ef-stamp-mark","VISITED"),el("strong","",s.name),el("span","",s.country));list.append(b);});if(!keys.length)list.append(el("p","ef-note","フライトで訪れた場所の記録がここに集まるよ。"));out.append(list);
    }
    function show(view,focus=true){
      mode=view;root.dataset.mode=view;$$("[data-ef-view]").forEach(n=>n.hidden=n.dataset.efView!==view);
      if(view==="lobby")renderRoutes();if(view==="free")renderFree();if(view==="passport")renderPassport();
      if(focus){const s=$('[data-ef-view="'+view+'"]'),target=s.querySelector('h2')||s.querySelector('button');if(target){target.setAttribute("tabindex","-1");target.focus({preventScroll:true});}s.scrollTop=0;}
    }
    function capture(){
      const handlers=["dragPan","scrollZoom","boxZoom","dragRotate","keyboard","doubleClickZoom","touchZoomRotate","touchPitch"].map(k=>[map[k],map[k]&&map[k].isEnabled&&map[k].isEnabled()]);
      const layers=["wsites","route","base","lines"].filter(k=>map.getLayer(k)).map(k=>[k,map.getLayoutProperty(k,"visibility")||"visible"]);
      return {center:map.getCenter().toArray(),zoom:map.getZoom(),pitch:map.getPitch(),bearing:map.getBearing(),padding:map.getPadding(),photo:api.photo(),night:api.night(),handlers,layers,panelInert:panel.inert,mapInert:mapEl.inert};
    }
    function open(){
      map=api.getMap();
      if(!map){api.message("地球儀の準備ができてから、もう一度押してね。");return;}
      if(mode!=="closed")return;
      terrainFailed=false;terrainActive=false;
      lastFocus=document.activeElement;map.stop();snapshot=capture();mode="lobby";root.hidden=false;
      wrap.classList.add("ef-active");wrap.setAttribute("role","dialog");wrap.setAttribute("aria-modal","true");wrap.setAttribute("aria-label","地球の翼 フライト体験");panel.inert=true;mapEl.inert=true;
      snapshot.handlers.forEach(([h])=>{if(h&&h.disable)h.disable();});snapshot.layers.forEach(([k])=>map.setLayoutProperty(k,"visibility","none"));
      map.on("error", terrainError);
      map.resize();map.jumpTo({center:[135,22],zoom:api.globeZoom(),pitch:0,bearing:0,padding:{top:0,right:0,bottom:0,left:0}});
      api.setNight(false);if(api.photoAvailable())api.setPhoto(true);
      show("lobby");requestAnimationFrame(()=>{if(mode!=="closed")map.resize();});
    }
    function setRelief(on){
      if(!map)return;
      if(!on){
        if(terrainActive){terrainActive=false;try{map.setTerrain(null);}catch(e){}}
        $("[data-ef-terrain-credit]").hidden=true;return;
      }
      if(terrainActive||terrainFailed)return;
      try{
        if(!map.setTerrain||!map.getTerrain||map.getTerrain()){disableRelief();return;}
        if(!map.getSource("ef-dem"))map.addSource("ef-dem",{type:"raster-dem",url:"https://tiles.mapterhorn.com/tilejson.json",encoding:"terrarium",tileSize:512,attribution:'© Mapterhorn and source data providers'});
        terrainActive=true;map.setTerrain({source:"ef-dem",exaggeration:1});
        if(terrainActive)$("[data-ef-terrain-credit]").hidden=false;
      }catch(e){disableRelief();}
    }
    function disableRelief(){
      terrainFailed=true;terrainOn=false;setRelief(false);syncOptions();
      if(mode==="flying")$("[data-ef-medium]").textContent="3D地形を読み込めないため、通常の地図で飛行しています。";
    }
    function terrainError(e){if(terrainActive&&e&&(e.sourceId==="ef-dem"||(e.source&&e.source.id==="ef-dem")))disableRelief();}
    function applyRelief(){const ph=phases[phaseIndex];setRelief(!!(terrainOn&&!gentle&&!terrainFailed&&route&&!route.night&&ph&&ph.id!=="cross"));}
    function stopPhase(){
      token++;clearTimeout(timer);timer=0;if(map)map.stop();root.classList.remove("ef-crossing");sound.quiet();
    }
    function cancelTrip(){stopPhase();setRelief(false);paused=false;phases=[];phaseIndex=0;remaining=0;manualSkip=false;visitedThisTrip.clear();$('[data-ef="pause"]').textContent="一時停止";}
    function close(){
      if(mode==="closed")return;
      cancelTrip();sound.close();map.off("error",terrainError);try{if(map.getSource("ef-dem"))map.removeSource("ef-dem");}catch(e){}mode="closed";root.hidden=true;wrap.classList.remove("ef-active","ef-gentle");wrap.removeAttribute("role");wrap.removeAttribute("aria-modal");wrap.setAttribute("aria-label","地球儀");
      panel.inert=snapshot.panelInert;mapEl.inert=snapshot.mapInert;
      snapshot.layers.forEach(([k,v])=>{if(map.getLayer(k))map.setLayoutProperty(k,"visibility",v);});
      api.setPhoto(snapshot.photo);api.setNight(snapshot.night);
      snapshot.handlers.forEach(([h,on])=>{if(on&&h&&h.enable)h.enable();});
      if(map.touchZoomRotate&&map.touchZoomRotate.disableRotation)map.touchZoomRotate.disableRotation();
      map.resize();map.jumpTo({center:snapshot.center,zoom:snapshot.zoom,pitch:snapshot.pitch,bearing:snapshot.bearing,padding:snapshot.padding});
      const oldMap=map;requestAnimationFrame(()=>oldMap.resize());if(fullOwned&&document.fullscreenElement===wrap&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});fullOwned=false;
      if(lastFocus&&lastFocus.isConnected)lastFocus.focus({preventScroll:true});
      snapshot=null;map=null;
    }
    function lobby(){cancelTrip();api.setNight(false);map.jumpTo({center:[135,22],zoom:api.globeZoom(),pitch:0,bearing:0});show("lobby");}
    function start(r,ss){
      if(!ss.length)return;
      cancelTrip();route=r;stops=ss;index=0;visitedThisTrip=new Set();api.setNight(!!r.night);show("flying");syncOptions();beginStop();
    }
    function beginStop(){
      const s=stops[index];if(!s){finish();return;}
      phases=cameraPlan(s,api.hasPhoto(s),!!route.night,gentle,api.globeZoom());phaseIndex=0;remaining=phases[0].ms;manualSkip=false;
      $("[data-ef-course]").textContent=route.title;
      $("[data-ef-country]").textContent=s.country||"世界遺産";
      $("[data-ef-name]").textContent=s.name;
      $("[data-ef-step]").textContent=(index+1)+" / "+stops.length;
      $("[data-ef-progress]").max=stops.length;$("[data-ef-progress]").value=index;
      $("[data-ef-medium]").textContent=route.night?"現在の昼・夜を地球儀で表示（夜景映像ではありません）":api.hasPhoto(s)?"衛星・航空写真／地図（読み込み状況による）":"地図による飛行";
      runPhase();
    }
    function record(){
      const s=stops[index];if(!s||manualSkip)return;
      visitedThisTrip.add(s.key);if(!passport.visits[s.key]){passport.visits[s.key]={date:new Date().toISOString()};persist();syncOptions();}
      $("[data-ef-progress]").value=index+1;
    }
    function runPhase(){
      if(mode!=="flying"||paused)return;
      const ph=phases[phaseIndex];if(!ph)return;
      const msg={cross:route.night?"地球の昼と夜を移動中":"雲の向こうへ、移動中",approach:"目的地に近づいています",view:"空からの景色を楽しもう"}; $("[data-ef-status]").textContent=msg[ph.id];
      applyRelief();
      root.classList.toggle("ef-crossing",ph.id==="cross"&&!gentle&&!route.night);
      if(soundOn&&!sound.start()){soundOn=false;syncOptions();}
      const id=++token;startedAt=performance.now();const ms=Math.max(0,remaining);
      try{if(gentle){map.jumpTo(ph.camera);}else{map[ph.method]({...ph.camera,duration:ms,essential:false});}}catch(e){try{map.jumpTo({...ph.camera,pitch:0,bearing:0});}catch(e2){api.message("地球儀の表示を続けられませんでした");close();return;}}
      timer=setTimeout(()=>{if(id!==token||paused||mode!=="flying")return;map.stop();root.classList.remove("ef-crossing");
        if(ph.id==="view"){record();index++;beginStop();}
        else{phaseIndex++;remaining=phases[phaseIndex].ms;runPhase();}
      },ms+60);
    }
    function pause(){
      if(mode!=="flying")return;
      if(paused){paused=false;$('[data-ef="pause"]').textContent="一時停止";runPhase();}
      else{remaining=Math.max(0,remaining-(performance.now()-startedAt));paused=true;stopPhase();$("[data-ef-status]").textContent="一時停止中";$('[data-ef="pause"]').textContent="再開";}
    }
    function skip(){if(mode!=="flying")return;stopPhase();manualSkip=true;paused=false;$('[data-ef="pause"]').textContent="一時停止";index++;beginStop();}
    function finish(){
      stopPhase();setRelief(false);sound.close();paused=false;$('[data-ef="pause"]').textContent="一時停止";
      if(route.id!=="free"&&stops.every(s=>visitedThisTrip.has(s.key))){passport.completed[route.id]=(passport.completed[route.id]||0)+1;persist();}
      $("[data-ef-summary]").textContent=route.title+"で "+visitedThisTrip.size+" か所を訪れました。気になる世界遺産をもっと調べよう。";
      const out=$("[data-ef-arrivals]");out.replaceChildren();
      stops.filter(s=>visitedThisTrip.has(s.key)).forEach(s=>{const b=button("","detail",s.key);b.append(el("strong","",s.name),el("span","",s.country+" · もっと知る"));out.append(b);});
      show("done");syncOptions();
    }
    async function full(){try{if(document.fullscreenElement===wrap){await document.exitFullscreen();fullOwned=false;}else if(wrap.requestFullscreen&&!document.fullscreenElement){await wrap.requestFullscreen();if(mode==="closed"){if(document.fullscreenElement===wrap&&document.exitFullscreen)await document.exitFullscreen();return;}fullOwned=true;}else{$('[data-ef="full"]').textContent="画面いっぱい";} }catch(e){$('[data-ef="full"]').textContent="画面いっぱい";}if(map)map.resize();}
    entry.addEventListener("click",()=>{try{open();}catch(e){console.warn("Earth Flight open failed",e);if(snapshot&&mode!=="closed"){try{close();}catch(e2){}}api.message("この端末ではフライトを開始できませんでした。");}});
    root.addEventListener("click",e=>{
      const b=e.target.closest("button[data-ef]");if(!b)return;const k=b.dataset.efKey;
      switch(b.dataset.ef){
      case "exit":close();break;
      case "full":full();break;
      case "lobby":lobby();break;
      case "passport":cancelTrip();show("passport");break;
      case "route":{const r=ROUTES.find(r=>r.id===k);if(!r)break;if(r.id==="free"){freeCount=12;$("[data-ef-search]").value="";show("free");}else start(r,routeSites(r,sites));break;}
      case "site":{const s=byKey.get(k);if(s)start(ROUTES[5],[s]);break;}
      case "more":freeCount+=24;renderFree();break;
      case "detail":close();api.select(k);break;
      case "pause":pause();break;
      case "next":skip();break;
      case "terrain":if(!terrainFailed&&!gentle){terrainOn=!terrainOn;syncOptions();if(mode==="flying")applyRelief();}break;
      case "sound":soundOn=!soundOn;if(!soundOn)sound.quiet();else if(mode==="flying"&&!paused&&!sound.start())soundOn=false;syncOptions();break;
      case "gentle":gentle=!gentle;if(gentle)setRelief(false);syncOptions();if(mode==="flying"){const wasPaused=paused;stopPhase();const s=stops[index];phases=cameraPlan(s,api.hasPhoto(s),!!route.night,gentle,api.globeZoom());remaining=phases[phaseIndex].ms;if(!wasPaused)runPhase();}else if(mode==="lobby")renderRoutes();break;
      }
    });
    $("[data-ef-search]").addEventListener("input",()=>{freeCount=12;renderFree();});
    document.addEventListener("keydown",e=>{
      if(mode==="closed")return;
      if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();close();}
      else if(e.key==="Tab"){
        const focusables=[...wrap.querySelectorAll('button:not(:disabled),input,a[href]')].filter(n=>n.getClientRects().length&&!n.closest("[inert]"));
        if(focusables.length){const first=focusables[0],last=focusables[focusables.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
      }else if(e.key==="ArrowRight"||e.key==="ArrowLeft")e.stopPropagation();
    },true);
    document.addEventListener("visibilitychange",()=>{if(document.hidden&&mode==="flying"&&!paused)pause();});
    document.addEventListener("fullscreenchange",()=>{if(map&&mode!=="closed"){map.resize();$('[data-ef="full"]').textContent=document.fullscreenElement===wrap?"全画面を解除":"全画面";}});
    syncOptions();
    return {active:()=>mode!=="closed",close};
  }
  return {VERSION,ROUTES,routeSites,searchSites,duration,cameraPlan,readPassport,mount,validSite};
})();
  if(typeof module==='object'&&module.exports)module.exports=lib;
  else root.EarthFlight=lib;
})(typeof window!=='undefined'?window:globalThis);
