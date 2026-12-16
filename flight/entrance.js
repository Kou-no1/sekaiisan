/* Earth Entrance 1.26.0 */
(function(root){const m=(function entranceModule(){
 "use strict";
 const VERSION="1.26.0",PREF="sekaiisan-entrance-pref-v1",SEEN="sekaiisan-entrance-seen-v1";
 const HERO_KEYS=["fuji","w-274","w-303","w-86"];
 const HERO_PREVIEW_MS=8000;
 const HERO_STORIES=Object.freeze({
  fuji:Object.freeze({name:"富士山",region:"日本",chapter:"地球のかたち",line:"雲の向こうにそびえる山。大地の形に注目しよう。"}),
  "w-274":Object.freeze({name:"マチュ・ピチュ",region:"ペルー",chapter:"人と大地",line:"山の稜線に広がる石の建物。人と地形の関係を探ろう。"}),
  "w-303":Object.freeze({name:"イグアスの滝",region:"アルゼンチン・ブラジル",chapter:"水がつくる絶景",line:"流れ落ちる水の広がり。水と大地のふしぎを見つけよう。"}),
  "w-86":Object.freeze({name:"ギザのピラミッド",region:"エジプト",chapter:"時をこえる建築",line:"遠い時代から残る石の建物。形と目的のひみつを考えよう。"})
 });
 function heroSequence(scenes={}){return HERO_KEYS.flatMap(key=>safeScene(scenes[key])?[{key,scene:scenes[key],story:HERO_STORIES[key]}]:[]);}
 function previewNext(index,count){return Number.isInteger(index)&&Number.isInteger(count)&&index>=0&&index+1<count?index+1:null;}
 function previewAllowed({home=false,photos=false,hidden=false,reduced=false,count=0}={}){return !!home&&!!photos&&!hidden&&!reduced&&Number.isInteger(count)&&count>=2;}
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
 const ROUTE_ENTRIES=Object.freeze(["japan","world","nature","history"].map(key=>({id:"route-"+key,needsMap:true})));
 const STORY_ENTRIES=Object.freeze(["nature-water","ancient-builders","japan-land"].map(key=>({id:"story-"+key,needsMap:true})));
 const FILM_GALLERY_ENTRY=Object.freeze({id:"film-gallery",needsMap:false,title:"実写映像館"});
 const HISTORY_GALLERY_ENTRY=Object.freeze({id:"history-gallery",needsMap:false,title:"歴史比較シアター"});
 const ATLAS_ENTRY=Object.freeze({id:"atlas",needsMap:false,title:"高精細探検図鑑"});
 const GALLERY_ENTRY=Object.freeze({id:"gallery",needsMap:false,title:"多角度・超精細ギャラリー"});
 const GEOLOGY_ENTRY=Object.freeze({id:"geology",needsMap:false,title:"地形探究パーク"});
 const DISCOVERY_ENTRY=Object.freeze({id:"discovery",needsMap:false,title:"発見シート"});
 const COMPARE_KEYS=Object.freeze(["fuji","w-303"]);
 const byId=id=>id==="discovery"?DISCOVERY_ENTRY:id==="geology"?GEOLOGY_ENTRY:id==="gallery"?GALLERY_ENTRY:id==="atlas"?ATLAS_ENTRY:id==="history-gallery"?HISTORY_GALLERY_ENTRY:id==="film-gallery"?FILM_GALLERY_ENTRY:id==="cinema"?CINEMA_ENTRY:id==="tour"?TOUR_ENTRY:ATTRACTIONS.find(a=>a.id===id)||ROUTE_ENTRIES.find(a=>a.id===id)||STORY_ENTRIES.find(a=>a.id===id);
 const PARK_ZONES=Object.freeze([
  {id:"fly",label:"空を飛ぶ",description:"地球儀を飛んで世界をめぐろう。"},
  {id:"observe",label:"見てくらべる",description:"写真・映像・歴史資料でじっくり観察。"},
  {id:"explore",label:"探検・記録",description:"ミッションや旅の記録、全遺産を調べる。"}
 ].map(Object.freeze));
 const PARK_EXTRAS=Object.freeze([
  {id:"tour",no:"09",en:"MY JOURNEY",title:"自分だけの旅",text:"好きな遺産を選び、自分のコースを作る。",meta:"2〜8地点・旅程保存",cta:"旅をつくる",photo:"w-274",needsMap:true},
  {id:"film-gallery",no:"10",en:"EARTH CINEMA",title:"実写映像館",text:"4つの絶景を自分のペースで観賞。",meta:"実写・画質選択・停止",cta:"映像を観察する",photo:"w-303",needsMap:false},
  {id:"history-gallery",no:"11",en:"TIME TRAVEL THEATER",title:"歴史比較シアター",text:"時代の違う資料を並べて、史実を探る。",meta:"4地点・3つの時代",cta:"時代をくらべる",photo:"w-86",needsMap:false},
  {id:"atlas",no:"12",en:"EARTH ATLAS",title:"高精細探検図鑑",text:"2つの遺産を並べ、拡大して比べる。",meta:"実写12地点・6比較テーマ",cta:"写真をくらべる",photo:"himeji",needsMap:false},
  {id:"gallery",no:"13",en:"HERITAGE DEEP GALLERY",title:"多角度・超精細ギャラリー",text:"ひとつの遺産の全景・別角度・細部・歴史資料を観察。",meta:"4地点・実写12枚・歴史資料",cta:"遺産を深く見る",photo:"w-86",needsMap:false},
  {id:"geology",no:"14",en:"EARTH GEOLOGY LAB",title:"地形探究パーク",text:"火山・川・氷河が大地を変える！",meta:"3つの形成シアター・比較・実験",cta:"地形を探検する",photo:"w-75",needsMap:false}
 ].map(Object.freeze));
 const PARK_ORDER=Object.freeze({fly:Object.freeze(["flight","tour","pilot","time"]),observe:Object.freeze(["gallery","geology","museum","film-gallery","atlas","history-gallery","scale"]),explore:Object.freeze(["expedition","passport","globe"])});
 function parkCards(zone){return (PARK_ORDER[zone]||[]).map(id=>ATTRACTIONS.find(a=>a.id===id)||PARK_EXTRAS.find(a=>a.id===id)).filter(Boolean);}
 const STUDY_KEY="sekaiisan-study-nav-v1";
 const GRADES=Object.freeze([
  ["pre","まなびはじめ","まずは写真を見て発見しよう。",["wonder","shapes","cinema"]],
  ["g1","小1","おおきな山や、ふしぎなたてものを見つけよう。",["wonder","shapes","cinema"]],
  ["g2","小2","見たこと・気づいたことをくらべよう。",["shapes","wonder","sizes","atlas-observe"]],
  ["g3","小3","地図の使い方から、場所と景色のつながりへ。",["map","japan","wonder"]],
  ["g4","小4","都道府県の位置や、地域の文化に注目しよう。",["japan","map","castle","story-japan","history-compare","gallery-observe"]],
  ["g5","小5","日本の国土と、世界の自然を見くらべよう。",["land","japan","sizes","world","story-water","atlas-observe","geology-observe"]],
  ["g6","小6","歴史や文化、世界とのつながりを探ろう。",["history","castle","world","time","story-civilization","history-compare","atlas-observe","gallery-observe","geology-observe"]],
  ["older","中学生以上","地理・歴史・自然のつながりを深めよう。",["history","land","tour","sizes","story-water","story-civilization","history-compare","atlas-observe","gallery-observe","geology-observe"]]
 ].map(([id,title,description,units])=>Object.freeze({id,title,description,units:Object.freeze(units)})));
 const STUDY_UNITS=Object.freeze([
  ["wonder","museum","しぜんのふしぎを見つける","山や滝の写真を見て、気づいたことを話そう。","観察・探究","fuji"],
  ["shapes","museum","たてものの形をさがす","屋根や壁を見て、同じ形やちがう形を見つけよう。","観察・形への関心","himeji"],
  ["cinema","cinema","空から絶景を見に行く","山・滝・岩壁の景色を見くらべよう。","自然への関心","w-303"],
  ["sizes","scale","大きさをくらべる","遺産の高さや標高を同じ単位で比べよう。","算数・探究の発展","w-303"],
  ["map","globe","地図で場所をさがす","日本や世界の遺産の場所を見つけよう。","地図を使う学習の発展","fuji"],
  ["japan","route-japan","日本の遺産を空からめぐる","北から南へ、都道府県や景色の違いに注目しよう。","地域・国土の学習に関連","himeji"],
  ["castle","museum","お城や昔の建物を観察する","写真と資料を使って、建物を守る工夫や文化に気づこう。","伝統・文化・歴史の学習に関連","himeji"],
  ["land","route-nature","山・海・滝を見くらべる","自然の形や広がりを、場所と結びつけよう。","国土・自然環境の発展","w-303"],
  ["world","route-world","地球一周の旅に出る","国や大陸を移動し、文化や自然の違いを見つけよう。","地理・国際理解の発展","w-274"],
  ["history","route-history","文明と歴史をめぐる","昔の人々が残した建物を見くらべよう。","歴史・国際理解の発展","w-86"],
  ["time","time","昔と今を見くらべる","歴史資料から、時代が変わると何が変わるか考えよう。","歴史の探究・発展","w-86"],
  ["tour","tour","自分の探究ツアーをつくる","調べたい遺産を選び、位置や距離から旅程を考えよう。","地理・探究の発展","w-274"],
  ["story-japan","story-japan-land","日本の自然と文化を探る","富士山・姫路城・白川郷を旅し、景色と暮らしの工夫を考えよう。","地域・文化の発展","himeji"],
  ["story-water","story-nature-water","水がつくる地球のかたち","滝・谷・岩壁を3章の旅で観察し、地形の違いを記録しよう。","国土・自然環境の発展","w-303"],
  ["story-civilization","story-ancient-builders","石の建物と文明を探る","ギザ・アンコール・マチュ・ピチュで建物と地形の関係を考えよう。","歴史・国際理解の発展","w-86"],
  ["history-compare","history-gallery","歴史の資料をくらべる","4つの遺産の今と昔を比べ、資料から分かることを考えよう。","歴史・資料活用の発展","w-86"],
  ["atlas-observe","atlas","写真を拡大してちがいを探す","2つの世界遺産を選び、形や色、材料、周りの景色をくらべよう。","観察・比較の発展","w-303"],
  ["gallery-observe","gallery","角度を変えて建物を観察する","全体・別の角度・細部の写真から、建物の工夫を探そう。","建物・資料を使う探究のおすすめ","himeji"],
  ["geology-observe","geology","大地ができるしくみを調べる","火山・川・氷河のはたらきを見くらべ、地形の違いを見つけよう。","自然・地形を探るおすすめ","w-75"]
 ].map(([id,target,title,goal,relation,photo])=>Object.freeze({id,target,title,goal,relation,photo,alignmentStatus:"recommended"})));
 const gradeFor=id=>GRADES.find(g=>g.id===id);
 const studyFor=id=>STUDY_UNITS.find(u=>u.id===id);
 function normalizeStudy(value){
   const g=gradeFor(value?.grade);
   return {version:1,grade:g?.id||null,last:g&&g.units.includes(value?.last)&&studyFor(value.last)?value.last:null};
 }
 function readStudy(storage){try{const raw=JSON.parse(storage?.getItem(STUDY_KEY)||"null");return normalizeStudy(raw?.version===1?raw:null);}catch(e){return normalizeStudy(null);}}
 function studyUnits(grade){return (gradeFor(grade)?.units||[]).map(studyFor).filter(Boolean);}
 function studyAvailable(unit,state){const u=studyFor(unit);return !!u&&availability(u.target,state);}
 function recommendStudy(grade,state={}){
   const g=gradeFor(grade);if(!g)return null;
   const available=studyUnits(g.id).filter(u=>studyAvailable(u.id,state));
   const exhibits=["museum","atlas","history-gallery","gallery","geology"];
   const unit=(!state.ready&&available.find(u=>exhibits.includes(u.target)))||available[0];
   if(!unit)return null;
   const reason=!state.ready&&exhibits.includes(unit.target)?"地球儀を待たずに始められる、"+g.title+"向けの探検です。":g.title+"向けのおすすめです。";
   return {unit,reason};
 }
 function studyLaunch(id){
   const unit=studyFor(id);if(!unit)return null;
   const options={studyUnit:unit.id};
   if(unit.target==="museum")options.siteKey=unit.photo;
   if(unit.target==="atlas")options.keys=[...COMPARE_KEYS];
   return {id:unit.target,options};
 }

 function shouldOpen({hash="",preference=null,seen=null,modalSupported=true}={}){return modalSupported&&!hash&&preference!=="globe"&&seen!=="1";}
 function availability(id,state={}){const a=byId(id);return !!a&&(!a.needsMap||!!state.ready)&&(id!=="cinema"||!!state.cinema)&&(id!=="film-gallery"||!!state.museum&&!!state.cinema)&&((id!=="museum"&&id!=="history-gallery"&&id!=="atlas"&&id!=="gallery"&&id!=="geology")||!!state.museum)&&(id!=="scale"||!!state.scale)&&(id!=="expedition"||!!state.expedition)&&(id!=="discovery"||!!state.discovery);}
 function safeScene(s){
  return !!s&&typeof s.title==="string"&&typeof s.author==="string"&&typeof s.license==="string"&&typeof s.licenseUrl==="string"&&s.licenseUrl.startsWith("https://")&&typeof s.source==="string"&&s.source.startsWith("https://commons.wikimedia.org/wiki/File:")&&typeof s.src==="string"&&/^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/[a-f0-9]\/[a-f0-9]{2}\/[^/]+\/1280px-[^/]+$/.test(s.src);
 }

 // The five entrance gates are previews, not new visit/stamp activities.
 const THEME_GATES=Object.freeze([
  {id:"nature",no:"01",name:"自然のふしぎ",en:"NATURE GATE",photo:"w-303",tagline:"山から水へ。大地が変わる時間を感じよう。",question:"どうして、こんなに大きな滝や谷ができたのだろう？",steps:[["cinema","絶景シネマの旅"],["geology","地形探究パーク"],["scale","地球のものさし"]]},
  {id:"history",no:"02",name:"歴史と建築",en:"CIVILIZATION GATE",photo:"w-86",tagline:"石に刻まれた、昔の人々の知恵を探す。",question:"遠く離れた場所で、人々は何のために建物を造ったのだろう？",steps:[["history-gallery","歴史比較シアター"],["civilization","同じ時代の世界文明比較","civilization.html"],["architecture","建築のひみつ探検","architecture.html"]]},
  {id:"culture",no:"03",name:"文化とくらし",en:"CULTURE GATE",photo:"himeji",tagline:"建物の向こうにある、人の暮らしと技術へ。",question:"どんな工夫や思いが、今の時代まで受け継がれているのだろう？",steps:[["gallery","多角度・超精細ギャラリー"],["culture","世界の文化と暮らし探検","culture.html"],["atlas","高精細探検図鑑"]]},
  {id:"future",no:"04",name:"地球を守る未来",en:"GUARDIANS GATE",photo:"w-154",tagline:"かけがえのない地球を、未来へつなぐ旅。",question:"遺産や地域の暮らしを守るために、何ができるだろう？",steps:[["conservation","世界遺産保護ミッション","conservation.html"],["expedition","地球探検ミッション"],["discovery","発見シート"]]},
  {id:"travel",no:"05",name:"自分だけの世界旅行",en:"WORLD JOURNEY GATE",photo:"w-274",tagline:"地球をまるごと教室に。次の行き先はきみが決める。",question:"好きな場所はどこ？どんな順番なら、発見が広がるかな？",steps:[["globe","地球儀で調べる"],["flight","地球の翼"],["tour","自分だけの旅"]]}
 ].map(g=>Object.freeze({...g,steps:Object.freeze(g.steps.map(Object.freeze))})));
 function themeGate(id){return THEME_GATES.find(g=>g.id===id)||null;}
 // Logical park order, not physical geography, a travel route or achievement.
 function themeNeighbors(id){
  const i=THEME_GATES.findIndex(g=>g.id===id);if(i<0)return null;
  return {current:THEME_GATES[i],position:i+1,total:THEME_GATES.length,previous:THEME_GATES[i-1]||null,next:THEME_GATES[i+1]||null};
 }
 function gateRecommendation(id,state={}){
  const gate=themeGate(id);if(!gate)return null;
  const chosen=gate.steps.find(([target,,page])=>page||availability(target,state));
  if(!chosen)return null;
  const [target,title,page]=chosen;
  return {target,title,page:page||null,alternative:chosen!==gate.steps[0]};
 }
 const ATTRACTION_FILTERS=Object.freeze([["all","すべて"],["mountain","山・氷河"],["water","海・滝"],["canyon","大峡谷"],["stone","建築・文明"]].map(Object.freeze));
 function attractionCatalog(sites=[],profiles={},scenes={},films={}){
  const byKey=new Map(sites.map(s=>[s.key,s]));
  return Object.entries(profiles).flatMap(([key,a])=>{
   const site=byKey.get(key),scene=scenes[key];
   if(!site||!a||a.key!==key||!safeScene(scene)||!ATTRACTION_FILTERS.slice(1).some(([k])=>k===a.theme))return [];
   const clip=Object.hasOwn(films,key)?films[key]:null;
   return [{key,name:site.name,country:site.country||"",title:a.title,focus:a.focus,theme:a.theme,scene,hasFilm:!!clip,seconds:clip&&Number.isFinite(clip.duration)?Math.round(clip.duration):null}];
  });
 }
 function attractionAvailable(rows,key,action,state){
  return rows.some(a=>a.key===key)&&(action==="ride"?!!state.ready:action==="exhibit"?!!state.museum:false);
 }
 // Read-only projection of existing passport visits and museum observation records.

 // Read-only passport view. Different record types are never added together as a score.
 const PASSPORT_FIELDS=Object.freeze([
  ["visits","飛行で観賞した遺産","か所","全遺産の飛行記録"],["observed","展示で観察した遺産","か所","観察スタンプをつけた地点"],
  ["pilot","自分で操縦して到着","か所","パイロットの到着スタンプ"],["time","時代のスタンプ","種類","時の扉の記録"],
  ["missions","探検ミッション","件","既存の探検ミッション達成"],["discovery","発見シート","件","自分で保存した探究シート"],
  ["scenic","特選絶景コレクション","地点","飛行・展示のどちらかで発見した地点"]
 ].map(Object.freeze));
 function passportOverview(rows=[],st={}){
  const p=st.progress||{},c=st.recordCounts||{};
  const count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
  const keys=v=>Array.isArray(v)?new Set(v.filter(k=>typeof k==="string"&&k.length>0)).size:null;
  const bounded=(n,t)=>n!==null&&t!==null&&n>t?null:n;
  const catalog=count(st.catalog),visits=keys(p.visitKeys),observed=st.museum?keys(p.observedKeys):null;
  const scenic=st.museum&&visits!==null&&observed!==null&&Array.isArray(rows)&&rows.length?scenicProgress(rows,p):null;
  const limit=count(c.discoveryLimit);
  const values={
    visits:[bounded(visits,catalog),catalog],observed:[observed,null],pilot:[count(c.pilot),null],time:[bounded(count(c.time),count(c.timeTotal)),count(c.timeTotal)],
    missions:st.expedition?[bounded(count(p.completed),count(p.total)),count(p.total)]:[null,null],
    discovery:st.discovery&&!c.discoveryReadOnly?[bounded(count(st.discoveryCount),limit),limit]:[null,limit],
    scenic:scenic?[scenic.discovered,scenic.total]:[null,null]
  };
  return PASSPORT_FIELDS.map(([id,label,unit,description])=>({id,label,unit,description,value:values[id][0],total:values[id][1]}));
 }
 function passportValue(row){return row.value===null?"確認できません":row.value.toLocaleString("ja-JP")+(row.total!==null?" / "+row.total.toLocaleString("ja-JP"):"")+" "+row.unit;}
 function passportText(rows){
  return ["まなびたね｜世界遺産ちきゅうぎ 探検パスポート","アプリ内の記録の件数です。実際の旅行履歴・学力評価ではありません。異なる種類の記録は合算しません。",...rows.map(r=>r.label+"："+passportValue(r)),"","観察メモ・発見シートの文章・名前・日付・個別の訪問地点は含みません。元の記録のバックアップではありません。"].join("\n")+"\n";
 }
 function scenicProgress(rows,progress={}){
  const visits=new Set(Array.isArray(progress.visitKeys)?progress.visitKeys:[]),observed=new Set(Array.isArray(progress.observedKeys)?progress.observedKeys:[]);
  const entries=rows.map(row=>({key:row.key,theme:row.theme,visited:visits.has(row.key),observed:observed.has(row.key)}));
  const count=xs=>({total:xs.length,visited:xs.filter(x=>x.visited).length,observed:xs.filter(x=>x.observed).length,discovered:xs.filter(x=>x.visited||x.observed).length});
  return {...count(entries),entries,areas:ATTRACTION_FILTERS.slice(1).map(([id,label])=>({id,label,...count(entries.filter(x=>x.theme===id))}))};
 }
 const PARK_STORY_CHAPTERS=Object.freeze([
   Object.freeze({theme:"mountain",title:"空にそびえる大地",intro:"冒険のはじまり。山の輪郭をたどり、谷や岩壁を見つけよう。",question:"山頂・斜面・谷のうち、写真や地図でどんな形を発見した？"}),
   Object.freeze({theme:"water",title:"水が描く世界",intro:"つぎは水の世界。海の色や、滝が落ちる場所を見くらべよう。",question:"水がある場所の形や色には、どんな違いが見える？"}),
   Object.freeze({theme:"canyon",title:"大地に刻まれた時間",intro:"谷を見下ろして、岩壁の模様と谷底の位置に注目しよう。",question:"岩の層や谷の形を見て、どんなことが気になった？"}),
   Object.freeze({theme:"stone",title:"人が残した世界のかたち",intro:"最後は建築の世界。材料・形・周りの景観を実写資料で確かめよう。",question:"建物の形や周りの地形には、どんな共通点や違いがある？"})
 ]);
 const COLLECTION_FILTERS=Object.freeze([["all","すべて"],["discovered","発見済み"],["undiscovered","未発見"]].map(Object.freeze));
 function scenicCollection(rows,progress={},filter="all"){
   const records=new Map(scenicProgress(rows,progress).entries.map(e=>[e.key,e]));
   const all=rows.map(row=>{const record=records.get(row.key);return {...row,visited:record.visited,observed:record.observed,discovered:record.visited||record.observed};});
   const discovered=all.filter(r=>r.discovered).length;
   return {total:all.length,discovered,rows:all.filter(r=>filter==="discovered"?r.discovered:filter==="undiscovered"?!r.discovered:true)};
 }
 // Dates reflect recorded first visits and last observation stamps, not real travel dates.
 function travelAlbum(rows,progress={},records={}){
   const safeDate=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))?v:null;
   const collected=scenicCollection(rows,progress).rows;
   const entries=collected.filter(r=>r.discovered).map((r,index)=>{
     const m=Object.hasOwn(records||{},r.key)?records[r.key]||{}:{};
     const visitedAt=r.visited?safeDate(m.visited):null,observedAt=r.observed?safeDate(m.observed):null;
     const dates=[visitedAt,observedAt].filter(Boolean).map(Date.parse);
     return {...r,visitedAt,observedAt,note:typeof m.note==="string"?m.note.slice(0,600):"",favorite:m.favorite===true,sortTime:dates.length?Math.max(...dates):0,order:index};
   }).sort((a,b)=>b.sortTime-a.sortTime||a.order-b.order);
   return {entries,discovered:entries.length,total:collected.length};
 }
 function albumDate(value){
   if(!value)return "日付なし";
   try{return new Intl.DateTimeFormat("ja-JP",{year:"numeric",month:"2-digit",day:"2-digit",timeZone:"UTC"}).format(new Date(value));}catch(e){return "日付なし";}
 }
 function albumSummary(album){
   const lines=["世界遺産ちきゅうぎ｜わたしの世界旅行アルバム",album.discovered+" / "+album.total+" 地点を発見","アプリ内の探検記録です。実際の訪問履歴ではありません。日付はUTC表示。写真・観察メモは含みません。",""];
   for(const e of album.entries){
     lines.push(e.name+"（"+e.country+"）",e.visited?"飛行観賞： "+albumDate(e.visitedAt):"飛行観賞： 未完了",e.observed?"展示観察： "+albumDate(e.observedAt):"展示観察： 未完了","見どころ： "+e.focus,"写真の出典： "+e.scene.source,"ライセンス： "+e.scene.license+" "+e.scene.licenseUrl,"");
   }
   return lines.join("\n");
 }
 function parkStoryProgress(rows,progress={}){
   const areaById=new Map(scenicProgress(rows,progress).areas.map(a=>[a.id,a]));
   const chapters=PARK_STORY_CHAPTERS.map((c,index)=>{
     const a=areaById.get(c.theme),available=!!a?.total;
     return {...c,number:index+1,available,discovered:a?.discovered||0,total:a?.total||0,complete:available&&a.discovered>0};
   });
   const completed=chapters.filter(c=>c.complete).length;
   return {chapters,completed,total:chapters.length,next:chapters.find(c=>c.available&&!c.complete)?.theme||null,complete:completed===chapters.length};
 }
 const COLLECTION_AWARD_THEMES=Object.freeze([
   Object.freeze({theme:"mountain",code:"SUMMIT",title:"山と氷河の探検家",mark:"峰"}),
   Object.freeze({theme:"water",code:"WATER",title:"海と滝の探検家",mark:"波"}),
   Object.freeze({theme:"canyon",code:"CANYON",title:"大峡谷の探検家",mark:"層"}),
   Object.freeze({theme:"stone",code:"CULTURE",title:"建築と文明の探検家",mark:"歴"})
 ]);
 const COLLECTION_CERTIFICATES=Object.freeze([
   Object.freeze({id:"four-areas",code:"FOUR AREAS",title:"4エリア探検記念証",description:"4つの景観エリアで、それぞれ1地点以上を発見。",filename:"earth-heritage-four-areas.png"}),
   Object.freeze({id:"twelve-sites",code:"TWELVE HERITAGES",title:"12絶景コレクション記念証",description:"12の特選世界遺産をすべて発見。",filename:"earth-heritage-twelve-sites.png"})
 ]);
 function collectionAwards(rows,progress={}){
   const p=scenicProgress(rows,progress),story=parkStoryProgress(rows,progress),byTheme=new Map(story.chapters.map(c=>[c.theme,c]));
   const stamps=COLLECTION_AWARD_THEMES.map(t=>{const c=byTheme.get(t.theme);return {...t,earned:!!c?.complete,discovered:c?.discovered||0,total:c?.total||0};});
   const full=p.total===12&&new Set(rows.map(r=>r.key)).size===12&&p.discovered===12&&story.complete;
   const certificates=COLLECTION_CERTIFICATES.map(c=>({...c,earned:c.id==="four-areas"?story.complete:full}));
   return {stamps,certificates,discovered:p.discovered,total:p.total,areas:story.completed};
 }
 // Original typographic certificate: no remote pictures, personal names, or invented qualifications.
 function drawCollectionCertificate(canvas,award,id){
   const cert=award?.certificates?.find(c=>c.id===id&&c.earned);
   if(!cert||!canvas)return false;
   canvas.width=1600;canvas.height=1100;const g=canvas.getContext("2d");if(!g)return false;
   const ink="#17384b",gold="#a78341",paper="#fbf6e8";
   g.fillStyle=paper;g.fillRect(0,0,1600,1100);
   g.strokeStyle=ink;g.lineWidth=16;g.strokeRect(34,34,1532,1032);
   g.strokeStyle=gold;g.lineWidth=3;g.strokeRect(59,59,1482,982);
   g.strokeStyle=ink;g.lineWidth=1;g.strokeRect(72,72,1456,956);
   g.textAlign="center";g.textBaseline="middle";
   const text=(value,x,y,size,color=ink,weight=400)=>{g.fillStyle=color;g.font=weight+" "+size+"px 'Noto Sans JP','Yu Gothic','Hiragino Sans',Meiryo,sans-serif";g.fillText(value,x,y,1400);};
   const rule=y=>{g.strokeStyle=gold;g.lineWidth=3;g.beginPath();g.moveTo(210,y);g.lineTo(1390,y);g.stroke();};
   text("MANABITANE  ·  EARTH HERITAGE PARK",800,126,27,ink,700);
   text(cert.code,800,205,38,gold,700);rule(251);
   text(cert.title,800,320,66,ink,700);
   text(cert.description,800,398,32,ink,500);
   text("発見した絶景　"+award.discovered+" / "+award.total+"　　景観エリア　"+award.areas+" / 4",800,482,34,ink,700);
   for(const [i,stamp] of award.stamps.entries()){
     const x=350+i*300,y=652;
     const colors={mountain:"#456a83",water:"#286d70",canyon:"#a05235",stone:"#836333"},color=colors[stamp.theme];
     g.fillStyle="#f2ead6";g.beginPath();g.arc(x,y,89,0,Math.PI*2);g.fill();
     g.strokeStyle=color;g.lineWidth=5;g.stroke();g.beginPath();g.arc(x,y,75,0,Math.PI*2);g.lineWidth=2;g.stroke();
     text(stamp.mark,x,y-10,64,color,700);text(stamp.code,x,y+44,19,color,700);
     text(stamp.discovered+" / "+stamp.total+" 地点",x,768,25,ink,700);
   }
   rule(822);
   text("世界遺産ちきゅうぎ　｜　探検の記念",800,878,35,ink,700);
   text("飛行観賞・展示観察の記録に基づくアプリ内の記念証です。",800,940,25,ink,400);
   text("学力・資格・公式な認定を証明するものではありません。",800,978,23,ink,400);
   return true;
 }
 function nextScenic(rows,state={}){
  const entries=scenicProgress(rows,state.progress).entries;
  if(state.ready){const target=entries.find(x=>!x.visited&&!x.observed)||entries.find(x=>!x.visited);if(target)return {key:target.key,action:"ride"};}
  if(state.museum){const target=entries.find(x=>!x.observed&&!x.visited)||entries.find(x=>!x.observed);if(target)return {key:target.key,action:"exhibit"};}
  return null;
 }
 // The fictional park panorama is a separate draft, never an evidentiary or geographic illustration.
 const PARK_ART_DRAFT=Object.freeze({name:"park-panorama-draft.webp",width:1536,height:1024,bytes:518516,sha256:"1dc0fb347f14fb0213359bbb0220ccce33fad005360f8219988b1b251575ec96",status:"draft"});
 const PARK_MOUNTAIN_DRAFT=Object.freeze({name:"park-mountain-draft.webp",width:1536,height:1024,bytes:563138,sha256:"46ca9440f8422690b307ce260a32a09c500859b692f8fb9128c912f41ef361d2",status:"draft"});
 const PARK_WATER_DRAFT=Object.freeze({name:"park-water-draft.webp",width:1536,height:1024,bytes:527582,sha256:"dd846187bddb7f3c1ad32156ea3f20a1d0210121114b608b978d74b22396fb9e",status:"draft"});
 const PARK_CANYON_DRAFT=Object.freeze({name:"park-canyon-draft.webp",width:1536,height:1024,bytes:579768,sha256:"f01a47144c328f98001ead241ce4c3a3a76968d9560a88dd695d57cc1ee804f5",status:"draft"});
 const PARK_STONE_DRAFT=Object.freeze({name:"park-stone-draft.webp",width:1536,height:1024,bytes:633362,sha256:"82773b81811976693bd3f101d7a291170c9f2a67744c7081711c548d47f0d830",status:"draft"});
 const PARK_DISTRICT_DRAFTS=Object.freeze({mountain:PARK_MOUNTAIN_DRAFT,water:PARK_WATER_DRAFT,canyon:PARK_CANYON_DRAFT,stone:PARK_STONE_DRAFT});
 const DISTRICT_ART_TEXT=Object.freeze({
   mountain:Object.freeze({label:"山岳",alt:"雪山と氷河、岩壁を組み合わせた架空の山岳エリア景観",caption:"AI生成・架空の山岳エリア景観（開発試作）。実在する山・谷・氷河の位置関係や現況を示す資料ではありません。"}),
   water:Object.freeze({label:"海・滝",alt:"巨大な滝と浅いサンゴ礁の海を組み合わせた架空のエリア景観",caption:"AI生成・架空の海・滝エリア景観（開発試作）。河川の滝とサンゴ礁が実際に隣接することや、生態系・魚種・水質・現況を示す資料ではありません。"}),
   canyon:Object.freeze({label:"大峡谷",alt:"赤褐色の地層と谷底を流れる川を描いた架空の峡谷エリア景観",caption:"AI生成・架空の大峡谷エリア景観（開発試作）。実際の地形、地層の厚み、河川の水色・植生・現況・縮尺を示す資料ではありません。"}),
   stone:Object.freeze({label:"建築・文明",alt:"世界各地の建築をモチーフにした架空の文明エリア景観",caption:"AI生成・架空の建築・文明エリア景観（開発試作）。実在する建築の形・細部・年代・位置関係・縮尺・歴史的景観を示す資料ではありません。"})
 });
 const PARK_ART_SLOTS=Object.freeze({park:PARK_ART_DRAFT,...PARK_DISTRICT_DRAFTS});
 const PARK_COMPACT_SLOTS=Object.freeze(Object.fromEntries([
   ["park",178770,"3853ce7c027619a2e466d5af67b94dac869ce78f45dbfa65ab436eb0cdde11ba"],
   ["mountain",201768,"daf62c5dc8b6351046ffa39e650a5dcd00a6fd98c6755caa1bdc17cdc3c06f5f"],
   ["water",208164,"f1809b1b2fea23b67386b54ad00aadf88d5bb13c901f69544b31df9fbcd9554a"],
   ["canyon",211738,"940f78c0bc8c6cbd88f92e77fe4cfd54bb660db6f38a52aeb96e1f48b6a9b5d8"],
   ["stone",228814,"5b1284afc34f002b9884b6587d92154dc7969b082a71aeb6a48a81aa4ee33020"]
 ].map(([key,bytes,sha256])=>[key,Object.freeze({name:PARK_ART_SLOTS[key].name,width:768,height:512,bytes,sha256,status:"draft-candidate"})])));
 function planParkArtBatch(files,slots=PARK_ART_SLOTS){
   const list=Array.from(files||[]),entries=[],seen=new Set();let rejected=0;
   if(!list.length||list.length>10)return {entries,rejected:list.length};
   for(const file of list){
     const key=Object.keys(slots).find(k=>slots[k].name===file?.name);
     if(!key||seen.has(key)){rejected++;continue;}
     seen.add(key);entries.push({key,file});
   }
   return {entries,rejected};
 }
 function parkPreviewAllowed(location){return !!location&&["http:","https:"].includes(location.protocol)&&["127.0.0.1","localhost","[::1]"].includes(location.hostname);}
 async function parkArtMatches(file,manifest=PARK_ART_DRAFT,subtle=globalThis.crypto?.subtle){
   if(!file||!subtle||file.name!==manifest.name||file.size!==manifest.bytes||file.size>2*1024*1024||(file.type&&file.type!=="image/webp"))return false;
   try{const bytes=await file.arrayBuffer();if(bytes.byteLength!==manifest.bytes)return false;const hash=Array.from(new Uint8Array(await subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");return hash===manifest.sha256;}catch(e){return false;}
 }
 // Read only explicitly installed, bounded local files. The ordinary public entrance never requests them.
 async function readInstalledParkArt(location,fetcher,slots=PARK_ART_SLOTS,signal,variant="full"){
   if(!["full","compact"].includes(variant)||!parkPreviewAllowed(location)||typeof fetcher!=="function"||!globalThis.crypto?.subtle||typeof File!=="function")return null;
   const files=[];let rejected=0;
   for(const m of Object.values(slots)){
     if(signal?.aborted)return null;
     try{
       if(!/^park-[a-z]+-draft\.webp$/.test(m.name)||!Number.isInteger(m.bytes)||m.bytes<=0||m.bytes>2*1024*1024)throw Error("invalid manifest");
       const response=await fetcher((variant==="compact"?"./.park-art-compact-preview/":"./.park-art-preview/")+m.name,{cache:"no-store",credentials:"same-origin",redirect:"error",signal});
       if(!response.ok)throw Error("missing asset");
       const length=response.headers?.get("content-length");
       if(length!=null&&Number(length)!==m.bytes)throw Error("size mismatch");
       if(!response.body?.getReader)throw Error("stream unavailable");
       const reader=response.body.getReader(),bytes=new Uint8Array(m.bytes);let used=0;
       try{
         while(true){const {done,value}=await reader.read();if(done)break;if(signal?.aborted||used+value.length>bytes.length){await reader.cancel();throw Error("size mismatch");}bytes.set(value,used);used+=value.length;}
       }finally{reader.releaseLock();}
       if(signal?.aborted)return null;if(used!==m.bytes)throw Error("size mismatch");
       const file=new File([bytes],m.name,{type:"image/webp"});
       if(!await parkArtMatches(file,m))throw Error("hash mismatch");
       files.push(file);
     }catch(e){if(signal?.aborted)return null;rejected++;}
   }
   return signal?.aborted?null:{files,rejected};
 }
 // Original, short synthesized soundscapes. No recordings, samples or external music requests.
 const DISTRICT_ATMOSPHERES=Object.freeze({
   mountain:Object.freeze({title:"峰をわたる風",description:"やわらかな風をイメージした音と澄んだ高音",notes:Object.freeze([60,67,74,76]),noise:.10,filter:.025,tone:.065}),
   water:Object.freeze({title:"水のきらめき",description:"水の流れをイメージした音と透明な音色",notes:Object.freeze([62,69,74,81]),noise:.14,filter:.12,tone:.055}),
   canyon:Object.freeze({title:"大地のこだま",description:"広い谷をイメージした低く穏やかな響き",notes:Object.freeze([48,55,60,64]),noise:.08,filter:.012,tone:.075}),
   stone:Object.freeze({title:"時をめぐる響き",description:"石の建築をイメージしたやさしい鐘のような音色",notes:Object.freeze([55,62,67,71]),noise:.035,filter:.045,tone:.075})
 });
 const DISTRICT_SOUND_SECONDS=8;
 function districtSoundSamples(theme,rate=22050){
   if(!Object.hasOwn(DISTRICT_ATMOSPHERES,theme)||!Number.isInteger(rate)||rate<8000||rate>48000)return null;
   const p=DISTRICT_ATMOSPHERES[theme],out=new Float32Array(rate*DISTRICT_SOUND_SECONDS),tau=2*Math.PI;
   let seed=0x14adf123,noise=0;
   for(let i=0;i<out.length;i++){
     const t=i/rate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     noise+=(seed/4294967296*2-1-noise)*p.filter;
     const fade=Math.min(1,t/.65,(DISTRICT_SOUND_SECONDS-t)/1.1),swell=.65+.35*Math.sin(tau*(theme==="water"?.28:.12)*t);
     let melody=0;
     for(let n=0;n<p.notes.length;n++){
       const elapsed=t-n*1.55;if(elapsed<0)continue;
       const hz=440*2**((p.notes[n]-69)/12),env=Math.min(1,elapsed/.18)*Math.exp(-elapsed/(theme==="stone"?.75:1.35));
       melody+=(Math.sin(tau*hz*elapsed)+.18*Math.sin(tau*hz*2*elapsed))*env;
     }
     out[i]=Math.max(-.22,Math.min(.22,fade*(noise*p.noise*swell+melody*p.tone)));
   }
   // Canonical silence at both endpoints, including IEEE-754 signed zero.
   out[0]=0;out[out.length-1]=0;
   return out;
 }
 function makeDistrictSound(env=typeof window!=="undefined"?window:null){
   let current=null;
   function stop(){
     const s=current;current=null;if(!s)return;
     if(s.source){s.source.onended=null;try{s.source.stop();}catch(e){}try{s.source.disconnect();}catch(e){}}
     try{const closing=s.ctx.close();closing?.catch(()=>{});}catch(e){}
   }
   async function play(theme,onEnd){
     stop();const A=env?.AudioContext||env?.webkitAudioContext;
     if(!A||!Object.hasOwn(DISTRICT_ATMOSPHERES,theme))return false;
     let s=null;
     try{
       const ctx=new A();s={ctx,source:null};current=s;
       if(ctx.state==="suspended")await ctx.resume();
       if(current!==s)return false;
       if(ctx.state!=="running"){stop();return false;}
       const rate=22050,samples=districtSoundSamples(theme,rate),buffer=ctx.createBuffer(1,samples.length,rate);
       buffer.getChannelData(0).set(samples);
       const source=ctx.createBufferSource();s.source=source;source.buffer=buffer;source.connect(ctx.destination);
       source.onended=()=>{if(current!==s)return;stop();onEnd?.();};source.start();
       return true;
     }catch(e){if(current===s)stop();return false;}
   }
   return {play,stop};
 }
 function nextHero(index,delta,count){return count>0?((index+Math.sign(delta))%count+count)%count:0;}
 function mount(api){
  const dlg=document.createElement("dialog");dlg.id="ef-entrance-dialog";dlg.setAttribute("aria-labelledby","ee-title");
  dlg.innerHTML=`<div class="ee-shell">
    <header class="ee-header"><div class="ee-brand"><small>MANABITANE · EARTH FLIGHT</small><strong>世界遺産ちきゅうぎ</strong></div><div class="ee-head-actions"><button type="button" data-ee="images" aria-pressed="true">画像：ON</button><button type="button" data-ee="launch" data-key="globe" class="ee-exit">地球儀へ →</button></div></header>
    <main class="ee-scroll">
      <section class="ee-hero" aria-label="世界の風景">
        <div class="ee-hero-photo" data-ee-photo></div>
        <div class="ee-hero-content">
          <p class="ee-kicker">THE WORLD IS YOUR CLASSROOM</p><h1 id="ee-title" tabindex="-1">地球を、飛ぼう。</h1><p class="ee-lead">空から世界遺産へ。きみだけの発見を集めよう。</p>
          <div class="ee-feature"><p class="ee-feature-label">3つの絶景をめぐる</p><button type="button" data-ee="immersive-launch" aria-describedby="ee-feature-note ee-ready" class="ee-primary ee-feature-button ee-immersive-feature"><strong>没入フライトで出発</strong><span>景色だけの画面で、3つの絶景へ</span></button><button type="button" data-ee="launch" data-key="cinema" aria-describedby="ee-feature-note ee-ready" class="ee-secondary ee-feature-button"><strong>ふつうの画面で</strong><span>富士山・イグアスの滝・ヨセミテ</span></button><p id="ee-feature-note" class="ee-film-note">離陸から到着までの空の旅。通信・設定にあわせて、実写映像・写真・地図で楽しめます。</p></div>
          <p id="ee-ready" class="ee-ready" data-ee-ready role="status"></p>
          <div class="ee-start-options" aria-label="ほかの始め方">
            <div class="ee-study-entry"><button type="button" data-ee="study-open" class="ee-study-main"><strong>学年からえらぶ →</strong><span data-ee-study-entry-note>なんねんせい？</span></button></div>
            <button type="button" data-ee="attractions-open" class="ee-start-option"><strong>自由に探検する →</strong><span>好きな景色をえらぼう</span></button>
            <button type="button" data-ee="theme-jump" class="ee-start-option" aria-controls="ee-theme-hub"><strong>テーマから探検する →</strong><span>自然・歴史・文化・未来・世界旅行</span></button>
            <button type="button" data-ee="compare-start" class="ee-start-option ee-compare-entry"><strong>写真を比べて<span class="ee-action-ending">発見をまとめる →</span></strong><span>富士山と滝を見くらべる・地図なしで使える</span></button>
          </div>
          <button type="button" class="ee-passport-shortcut" data-ee="passport-jump">きみの探検パスポートを見る ↓</button>
        </div>
        <div class="ee-hero-bottom"><div class="ee-hero-story" data-ee-hero-story hidden><p class="ee-kicker" data-ee-hero-chapter></p><strong class="ee-hero-location" data-ee-hero-location></strong><p class="ee-hero-invitation" data-ee-hero-invitation></p><div class="ee-hero-credit" data-ee-credit></div></div><div class="ee-hero-preview-controls" data-ee-preview-controls hidden><p class="ee-preview-label">絶景の写真予告編</p><div class="ee-hero-nav" data-ee-hero-nav><button type="button" data-ee="prev" aria-label="前の風景">‹</button><span data-ee-hero-index aria-live="polite"></span><button type="button" data-ee="next" aria-label="次の風景">›</button><button type="button" class="ee-hero-preview-toggle" data-ee="preview-toggle" aria-pressed="false">写真予告編を再生</button></div><div class="ee-hero-scenes" data-ee-hero-scenes role="group" aria-label="景色を選ぶ"></div><p class="ee-preview-note" data-ee-preview-note role="status">写真を1枚ずつ表示します。自動再生は選んだときだけ。</p></div><p class="ee-preview-off ee-note" data-ee-preview-off hidden>画像なしでも探検を始められます。</p></div>
      </section>
      <section class="ee-theme-hub" id="ee-theme-hub" aria-labelledby="ee-theme-title"><p class="ee-kicker">FIND YOUR ADVENTURE</p><h2 id="ee-theme-title" tabindex="-1">テーマから探検しよう</h2><p class="ee-zone-note">気になる問いを選ぼう。5つのおすすめコース、各3つの体験。順番は自由で、すべて最初から選べるよ。</p><div class="ee-theme-filters" role="group" aria-label="探検テーマを選ぶ"><button type="button" data-ee="theme-filter" data-theme-id="all" aria-pressed="true">すべて</button><button type="button" data-ee="theme-filter" data-theme-id="nature" aria-pressed="false">自然のふしぎ</button><button type="button" data-ee="theme-filter" data-theme-id="history" aria-pressed="false">歴史と建築</button><button type="button" data-ee="theme-filter" data-theme-id="culture" aria-pressed="false">文化とくらし</button><button type="button" data-ee="theme-filter" data-theme-id="future" aria-pressed="false">地球を守る未来</button><button type="button" data-ee="theme-filter" data-theme-id="travel" aria-pressed="false">自分だけの世界旅行</button></div><p class="ee-note" role="status" data-ee-theme-count>5 / 5 コース</p><nav class="ee-area-wayfinder" aria-label="テーマパークの移動案内" data-ee-area-wayfinder><div class="ee-area-location"><p class="ee-kicker">PARK WAYFINDER</p><p class="ee-area-breadcrumb">エントランス <span aria-hidden="true">›</span> <span data-ee-area-current aria-current="location">全エリア</span></p><p class="ee-note" data-ee-area-position>5つのエリアから選ぼう。</p></div><div class="ee-area-moves"><button type="button" data-ee="area-move" data-area-direction="previous" hidden><small>前のエリア</small><strong data-ee-area-prev></strong></button><button type="button" data-ee="area-move" data-area-direction="next" hidden><small>次のエリア</small><strong data-ee-area-next></strong></button></div><div class="ee-area-exits"><button type="button" data-ee="area-all" hidden>全エリアを見る</button><button type="button" data-ee="area-home">エントランスへ ↑</button></div><p class="ee-note">テーマパーク内の案内順です。実際の世界地図の位置・距離・探検達成数ではありません。</p></nav><section class="ee-theme-gate" data-ee-theme-gate hidden aria-labelledby="ee-theme-gate-title"><div class="ee-gate-visual"><div class="ee-gate-photo" data-ee-gate-photo></div><div class="ee-gate-sign" aria-hidden="true"><span data-ee-gate-no></span><strong data-ee-gate-en></strong></div></div><div class="ee-gate-copy"><p class="ee-kicker">WELCOME TO THE AREA</p><h3 id="ee-theme-gate-title" tabindex="-1"></h3><p class="ee-gate-tagline" data-ee-gate-tagline></p><p class="ee-gate-question" data-ee-gate-question></p><p class="ee-note" data-ee-gate-ready></p><div class="ee-gate-actions" data-ee-gate-action></div><p class="ee-note">入場の待ち時間や順番の制限はありません。下からほかの体験も選べます。</p></div><p class="ee-gate-credit" data-ee-gate-credit></p></section><div class="ee-theme-grid"><article class="ee-theme-course" data-ee-theme-course="nature"><p class="ee-kicker">01 · NATURE</p><h3>自然のふしぎ</h3><p class="ee-theme-question">山・滝・谷の形は、どうやってできたのだろう？</p><ol class="ee-theme-steps"><li><span class="ee-theme-number" aria-hidden="true">1</span><button type="button" class="ee-theme-step" data-ee="theme-launch" data-theme-target="cinema"><strong>絶景シネマの旅 →</strong><span>空から山・滝・谷を見る</span><small data-ee-theme-status>体験を準備中</small></button></li><li><span class="ee-theme-number" aria-hidden="true">2</span><button type="button" class="ee-theme-step" data-ee="theme-launch" data-theme-target="geology"><strong>地形探究パーク →</strong><span>火山・川・氷河の働きを試す</span><small data-ee-theme-status>体験を準備中</small></button></li><li><span class="ee-theme-number" aria-hidden="true">3</span><button type="button" class="ee-theme-step" data-ee="theme-launch" data-theme-target="scale"><strong>地球のものさし →</strong><span>大きさを数でくらべる</span><small data-ee-theme-status>体験を準備中</small></button></li></ol></article><article class="ee-theme-course" data-ee-theme-course="history"><p class="ee-kicker">02 · CIVILIZATIONS</p><h3>歴史と建築</h3><p class="ee-theme-question">昔の人々は、どんな目的で建物を造ったのだろう？</p><ol class="ee-theme-steps"><li><span class="ee-theme-number" aria-hidden="true">1</span><button type="button" class="ee-theme-step" data-ee="theme-launch" data-theme-target="history-gallery"><strong>歴史比較シアター →</strong><span>写真・歴史資料を読みくらべる</span><small data-ee-theme-status>体験を準備中</small></button></li><li><span class="ee-theme-number" aria-hidden="true">2</span><a class="ee-theme-step" href="flight/civilization.html" target="_blank" rel="noopener noreferrer" data-ee-civilization><strong>同じ時代の世界文明比較 ↗</strong><span>12・15・17世紀の建築を年表で比べる</span><small>別タブで開く</small></a></li><li><span class="ee-theme-number" aria-hidden="true">3</span><a class="ee-theme-step" href="flight/architecture.html" target="_blank" rel="noopener noreferrer" data-ee-architecture><strong>建築のひみつ探検 ↗</strong><span>石・木・水の模型を操作する</span><small>別タブで開く</small></a></li></ol></article><article class="ee-theme-course" data-ee-theme-course="culture"><p class="ee-kicker">03 · LIVING CULTURE</p><h3>文化とくらし</h3><p class="ee-theme-question">形や材料、文化を受け継ぐ人々に注目しよう。</p><ol class="ee-theme-steps"><li><span class="ee-theme-number" aria-hidden="true">1</span><button type="button" class="ee-theme-step" data-ee="theme-launch" data-theme-target="gallery"><strong>多角度・超精細ギャラリー →</strong><span>実写や歴史資料の細部に注目する</span><small data-ee-theme-status>体験を準備中</small></button></li><li><span class="ee-theme-number" aria-hidden="true">2</span><a class="ee-theme-step" href="flight/culture.html" target="_blank" rel="noopener noreferrer" data-ee-culture><strong>世界の文化と暮らし探検 ↗</strong><span>食・織物・芸能・保存技術を比べる</span><small>別タブで開く</small></a></li><li><span class="ee-theme-number" aria-hidden="true">3</span><button type="button" class="ee-theme-step" data-ee="theme-launch" data-theme-target="atlas"><strong>高精細探検図鑑 →</strong><span>好きな2地点を比べて考える</span><small data-ee-theme-status>体験を準備中</small></button></li></ol></article><article class="ee-theme-course" data-ee-theme-course="future"><p class="ee-kicker">04 · HERITAGE GUARDIANS</p><h3>地球を守る未来</h3><p class="ee-theme-question">大切な遺産を未来へ残すために何ができる？</p><ol class="ee-theme-steps"><li><span class="ee-theme-number" aria-hidden="true">1</span><a class="ee-theme-step" href="flight/conservation.html" target="_blank" rel="noopener noreferrer" data-ee-conservation><strong>世界遺産保護ミッション ↗</strong><span>10ポイントで保護計画を考える</span><small>別タブで開く</small></a></li><li><span class="ee-theme-number" aria-hidden="true">2</span><button type="button" class="ee-theme-step" data-ee="theme-launch" data-theme-target="expedition"><strong>地球探検ミッション →</strong><span>既存の旅・観察記録から探検を広げる</span><small data-ee-theme-status>体験を準備中</small></button></li><li><span class="ee-theme-number" aria-hidden="true">3</span><button type="button" class="ee-theme-step" data-ee="theme-launch" data-theme-target="discovery"><strong>発見シート →</strong><span>これまでの対応する学習資料と記録を見直す</span><small data-ee-theme-status>体験を準備中</small></button></li></ol></article><article class="ee-theme-course" data-ee-theme-course="travel"><p class="ee-kicker">05 · WORLD JOURNEY</p><h3>自分だけの世界旅行</h3><p class="ee-theme-question">好きな場所を地球儀で探し、旅の順番を考えよう。</p><ol class="ee-theme-steps"><li><span class="ee-theme-number" aria-hidden="true">1</span><button type="button" class="ee-theme-step" data-ee="theme-launch" data-theme-target="globe"><strong>地球儀で調べる →</strong><span>場所・国・遺産の種類を調べる</span><small data-ee-theme-status>体験を準備中</small></button></li><li><span class="ee-theme-number" aria-hidden="true">2</span><button type="button" class="ee-theme-step" data-ee="theme-launch" data-theme-target="flight"><strong>地球の翼 →</strong><span>世界をめぐる7つのコースを選ぶ</span><small data-ee-theme-status>体験を準備中</small></button></li><li><span class="ee-theme-number" aria-hidden="true">3</span><button type="button" class="ee-theme-step" data-ee="theme-launch" data-theme-target="tour"><strong>自分だけの旅 →</strong><span>2〜8か所を選んで旅程をつくる</span><small data-ee-theme-status>体験を準備中</small></button></li></ol></article></div><p class="ee-note">別タブの4つの学習ページでは、入力した文章を発見シートJSONで持ち帰れます。入口の発見シートで「バックアップを復元」すると追加できます。同じ資料の既存記録は上書きしません。自動保存や訪問スタンプの追加はありません。地球儀が動かないときも、利用できる展示や別タブの体験から始められます。</p></section>
      <section class="ee-journey" aria-label="探検の記録">
        <div class="ee-rank"><small>これまでの探検</small><strong data-ee-rank>はじめての旅人</strong><span data-ee-rank-note></span></div><div class="ee-stat"><strong data-ee-visits>0</strong><small>訪れた遺産</small></div><div class="ee-stat"><strong data-ee-missions>0 / 16</strong><small>ミッション</small></div>
        <div class="ee-journey-actions"><button type="button" data-ee="study-resume" hidden></button><button type="button" data-ee="launch" data-key="discovery" class="ee-discovery-entry"><strong>発見シートを見る →</strong><span data-ee-discovery-note>まだ作っていません。写真をくらべて気づきを残そう。</span></button></div>
        <section class="ee-passport-overview" aria-labelledby="ee-passport-overview-title" data-ee-passport-overview><p class="ee-kicker">MY EXPLORER PASSPORT</p><h2 id="ee-passport-overview-title" tabindex="-1">きみの探検パスポート</h2><p class="ee-note">今までの探検を振り返ろう。それぞれの記録は別の種類で、合計点や学習の評価ではありません。まだ記録がなくても自由に体験できます。</p><div class="ee-passport-metrics"><article class="ee-passport-stat" data-ee-passport-metric="visits"><span>飛行で観賞した遺産</span><strong data-ee-passport-value>確認中</strong><small>全遺産の飛行記録</small></article><article class="ee-passport-stat" data-ee-passport-metric="observed"><span>展示で観察した遺産</span><strong data-ee-passport-value>確認中</strong><small>観察スタンプをつけた地点</small></article><article class="ee-passport-stat" data-ee-passport-metric="pilot"><span>自分で操縦して到着</span><strong data-ee-passport-value>確認中</strong><small>パイロットの到着スタンプ</small></article><article class="ee-passport-stat" data-ee-passport-metric="time"><span>時代のスタンプ</span><strong data-ee-passport-value>確認中</strong><small>時の扉の記録</small></article><article class="ee-passport-stat" data-ee-passport-metric="missions"><span>探検ミッション</span><strong data-ee-passport-value>確認中</strong><small>既存の探検ミッション達成</small></article><article class="ee-passport-stat" data-ee-passport-metric="discovery"><span>発見シート</span><strong data-ee-passport-value>確認中</strong><small>自分で保存した探究シート</small></article><article class="ee-passport-stat" data-ee-passport-metric="scenic"><span>特選絶景コレクション</span><strong data-ee-passport-value>確認中</strong><small>飛行・展示のどちらかで発見した地点</small></article></div><p class="ee-note" data-ee-passport-note></p><h3>記録をくわしく見る</h3><div class="ee-passport-details"><button type="button" data-ee="passport-detail" data-record-target="collection">絶景コレクション →</button><button type="button" data-ee="passport-detail" data-record-target="passport">全遺産・操縦・時代の記録 →</button><button type="button" data-ee="passport-detail" data-record-target="museum">観察のミュージアム →</button><button type="button" data-ee="passport-detail" data-record-target="expedition">探検ミッション →</button><button type="button" data-ee="passport-detail" data-record-target="discovery">発見シート →</button></div><p class="ee-note" data-ee-passport-map-note></p><button type="button" data-ee="passport-export">件数のまとめをTXTで保存</button><p class="ee-note">書き出すのは件数だけ。個人の文章や訪問地点は含みません。記録のバックアップではありません。</p><p class="ee-note" data-ee-passport-export-status role="status"></p></section><div class="ee-record-links"><button type="button" data-ee="park-map-jump">パークマップで記録を見る ↓</button><a class="ee-guide-link" href="flight/guide.html" target="_blank" rel="noopener noreferrer">使い方・学び方ガイド（別タブ） ↗</a></div>
      </section>
      <section class="ee-park-map" aria-labelledby="ee-park-map-title"><p class="ee-kicker">YOUR ADVENTURE MAP</p><h2 id="ee-park-map-title" tabindex="-1">パークマップ</h2><p class="ee-zone-note">園内案内図（世界の位置や距離を表す地図ではありません）。エリアを選んで自由に探検しよう。</p><figure class="ee-park-panorama" data-ee-park-panorama hidden><div data-ee-park-art-image></div><figcaption>AI生成・架空のパーク景観（開発試作）。実際の世界遺産の位置・縮尺・建築の正確な再現ではありません。実写写真とは別の演出用原画です。</figcaption></figure><details class="ee-park-art-preview" data-ee-park-art-controls hidden><summary>開発用：背景原画を試し表示</summary><p class="ee-note">登録した試作WebPを端末内で照合します。公開用素材ではなく、送信・保存は行いません。</p><div class="ee-park-art-batch"><label>5枚のWebPをまとめて選ぶ<input type="file" multiple accept="image/webp,.webp" data-ee-park-art-batch></label><p class="ee-note">素材パックのZIPを展開してWebPを選択してください。照合した原画だけ表示します。</p><button type="button" data-ee="park-compact-load">軽量版5枚で試す</button><button type="button" data-ee="park-installed-load">高精細版5枚で試す</button><p class="ee-note">軽量版は一覧用。原画でエリアに入ったときだけ高精細版を照合します。未設置・不一致なら軽量版のまま表示します。</p><p class="ee-note">ローカル開発用フォルダに設置した原画を読み込みます。自動読み込みはしません。</p><p class="ee-note" role="status" data-ee-park-art-batch-status>一括読込：未実施</p></div><label>パーク背景原画（WebP）<input type="file" accept="image/webp,.webp" data-ee-park-art-file></label><button type="button" data-ee="park-art-clear" disabled>原画を外す</button><p class="ee-note" role="status" data-ee-park-art-status>原画未読込</p><label>山・氷河エリア原画（WebP）<input type="file" accept="image/webp,.webp" data-ee-mountain-art-file></label><button type="button" data-ee="mountain-art-clear" disabled>山岳原画を外す</button><p class="ee-note" role="status" data-ee-mountain-art-status>山岳原画未読込</p><label>海・滝エリア原画（WebP）<input type="file" accept="image/webp,.webp" data-ee-water-art-file></label><button type="button" data-ee="water-art-clear" disabled>海・滝原画を外す</button><p class="ee-note" role="status" data-ee-water-art-status>海・滝原画未読込</p><label>大峡谷エリア原画（WebP）<input type="file" accept="image/webp,.webp" data-ee-canyon-art-file></label><button type="button" data-ee="canyon-art-clear" disabled>大峡谷原画を外す</button><p class="ee-note" role="status" data-ee-canyon-art-status>大峡谷原画未読込</p><label>建築・文明エリア原画（WebP）<input type="file" accept="image/webp,.webp" data-ee-stone-art-file></label><button type="button" data-ee="stone-art-clear" disabled>建築・文明原画を外す</button><p class="ee-note" role="status" data-ee-stone-art-status>建築・文明原画未読込</p></details><nav class="ee-park-map-network" aria-label="パークの体験エリア"><div class="ee-park-map-hub"><span class="ee-kicker">YOU ARE HERE</span><strong>冒険のエントランス</strong><span>ここから3つのエリアへ</span></div><div class="ee-park-map-branches" data-ee-map-zones></div></nav><section class="ee-park-scenic" aria-labelledby="ee-park-scenic-title"><h3 id="ee-park-scenic-title">12の絶景をめぐろう</h3><p class="ee-note">飛行での観賞完了と展示での観察スタンプは別の記録です。発見した絶景はどちらか一方でも数えます。</p><div class="ee-park-map-progress" data-ee-map-progress></div><button type="button" class="ee-collection-entry" data-ee="collection-open"><span class="ee-kicker">MY HERITAGE COLLECTION</span><strong>絶景コレクションをひらく →</strong><span data-ee-collection-entry-count></span></button><section class="ee-park-story" aria-labelledby="ee-park-story-title"><p class="ee-kicker">THE FOUR CHAPTERS</p><h3 id="ee-park-story-title">地球の4つの発見を集めよう</h3><p class="ee-note">各章で1地点以上、飛行での観賞完了または展示の観察スタンプを集めよう。これまでの記録も使えるよ。好きな章から自由に進めます。</p><p class="ee-story-progress" data-ee-story-progress></p><div class="ee-story-chapters" data-ee-story-chapters></div><div class="ee-story-finale" data-ee-story-finale hidden><strong>4つの発見がつながった！</strong><p>山・水・谷・建築をくらべて、同じところや違うところを一つずつ話してみよう。</p><p class="ee-note">章の発見は記録を集めた目安です。問いに正解したことや学習内容を理解したことを判定するものではありません。</p></div></section><div class="ee-park-map-areas" data-ee-map-areas></div><div class="ee-park-map-next" data-ee-map-next></div><p class="ee-note">すべての体験を最初から利用できます。順番・クリアは必須ではありません。</p></section></section>
      <section class="ee-attractions"><p class="ee-kicker">CHOOSE YOUR ADVENTURE</p><h2 id="ee-zones-title">パークのエリアをえらぼう</h2><p class="ee-zone-note">これまでの空の旅・観察・記録の14体験。上のテーマ別コースとあわせて、自由にえらぼう。</p><div class="ee-zone-nav" role="group" aria-label="テーマパークのエリアをえらぶ" data-ee-zone-nav></div><div class="ee-zone-list" data-ee-grid></div></section>
      <section class="ee-scenic" data-ee-scenic hidden aria-labelledby="ee-scenic-title"><button type="button" data-ee="attractions-back">← パーク入口へ</button><p class="ee-kicker">EARTH FLIGHT · SCENIC ATTRACTIONS</p><h1 id="ee-scenic-title" tabindex="-1">行きたい絶景を選ぼう</h1><p class="ee-scenic-lead">ひとつの世界遺産へ出発。地球儀のフライトと、地図なしで見られる展示から選べるよ。</p><figure class="ee-scenic-gateway" data-ee-scenic-gateway hidden><div class="ee-scenic-gateway-view" data-ee-gateway-view></div><figcaption data-ee-gateway-caption></figcaption><p class="ee-note ee-gateway-quality" data-ee-gateway-quality role="status"></p></figure><div class="ee-scenic-filters" role="group" aria-label="景色の種類" data-ee-scenic-filters></div><section class="ee-district-atmosphere" data-ee-district-atmosphere hidden aria-label="エリアの音と光"><div class="ee-district-atmosphere-copy"><p class="ee-kicker">AREA SOUNDSCAPE</p><h2 data-ee-atmosphere-title></h2><p data-ee-atmosphere-description></p><p class="ee-note">オリジナル合成音・約8秒。現地録音ではありません。</p></div><div class="ee-atmosphere-controls"><button type="button" data-ee="district-sound" aria-pressed="false">エリアの音を聞く</button><p class="ee-note" role="status" data-ee-atmosphere-status>音：OFF</p></div></section><section class="ee-story-prompt" data-ee-story-prompt hidden aria-label="冒険ストーリー"><div data-ee-story-prompt-copy></div><button type="button" data-ee="story-next" hidden>次の章へ →</button></section><p class="ee-note" role="status" data-ee-scenic-count></p><p class="ee-note" data-ee-scenic-ready role="status"></p><div class="ee-scenic-grid" data-ee-scenic-grid></div><p class="ee-note">実写は撮影時の記録です。飛行は地球儀・写真の演出で、実際の航空経路ではありません。映像は設定や通信によって写真・地図になります。</p></section>
      <section class="ee-collection" data-ee-collection hidden aria-labelledby="ee-collection-title"><button type="button" data-ee="collection-back">← パークマップへ</button><p class="ee-kicker">MY HERITAGE COLLECTION</p><h1 id="ee-collection-title" tabindex="-1">きみの絶景コレクション</h1><p class="ee-note">12の特選遺産を集めよう。飛行観賞と展示観察のどちらかで発見済みになります。まだ発見していない遺産も自由に見られます。</p><div class="ee-collection-summary"><strong data-ee-collection-total></strong><progress data-ee-collection-meter aria-label="発見した特選遺産"></progress><p class="ee-note" data-ee-collection-status role="status"></p></div><button type="button" class="ee-album-switch" data-ee="album-toggle" aria-pressed="false">旅のアルバムを見る →</button><section class="ee-travel-album" data-ee-album hidden aria-labelledby="ee-album-title"><p class="ee-kicker">MY TRAVEL MEMORIES</p><h2 id="ee-album-title" tabindex="-1">わたしの世界旅行アルバム</h2><p class="ee-note">発見した特選遺産の記録を新しい日付順に表示します。初回飛行観賞・展示観察の日付（UTC）で、実際の旅行日ではありません。</p><button type="button" data-ee="album-notes" aria-pressed="false">観察メモを表示する</button><p class="ee-note">観察メモはこの端末内の記録です。共有画面では個人情報に注意してください。書き出しにはメモを含めません。</p><div class="ee-album-grid" data-ee-album-grid></div><button type="button" data-ee="album-export">旅の記録を書き出す（TXT）</button><p class="ee-note" role="status" data-ee-album-status></p><p class="ee-note">保存するのは遺産名・日付・見どころ・写真の出典のみです。</p></section><section class="ee-collection-awards" aria-labelledby="ee-collection-awards-title"><p class="ee-kicker">EXPLORER SOUVENIRS</p><h2 id="ee-collection-awards-title">旅の記念スタンプ</h2><p class="ee-note">各エリアで1地点以上を発見すると、そのエリアの記念スタンプがそろいます。</p><div class="ee-award-stamps" data-ee-award-stamps></div><h2>探検の記念証</h2><p class="ee-note">発見の記録をもとにしたアプリ内の記念証です。学力や資格を認定するものではありません。名前の入力・保存はありません。</p><div class="ee-certificates" data-ee-certificates></div><p class="ee-note" data-ee-certificate-status role="status"></p></section><div class="ee-collection-filters" role="group" aria-label="発見状況を選ぶ" data-ee-collection-filters></div><div class="ee-collection-grid" data-ee-collection-grid></div><button type="button" data-ee="collection-legacy">全遺産・操縦・時代のパスポートへ →</button><p class="ee-note" data-ee-collection-legacy-note></p><p class="ee-note">実写は撮影時の記録です。発見は既存の学習記録を集計したものです。</p></section>
       <section class="ee-study" data-ee-study hidden aria-labelledby="ee-study-title"><button type="button" data-ee="study-back">← 自由に探検する</button><p class="ee-kicker">CHOOSE YOUR LEARNING ADVENTURE</p><h1 id="ee-study-title" tabindex="-1">なんねんせい？</h1><p class="ee-study-lead">学年にあわせて、おすすめの探検をえらぼう。どの学年でも、すべての体験を自由に楽しめるよ。</p><div class="ee-grade-grid" role="group" aria-label="学年・学習段階" data-ee-grades></div><div class="ee-study-recommend" data-ee-recommend hidden><h2 tabindex="-1" data-ee-study-heading></h2><p data-ee-study-description></p><div class="ee-study-grid" data-ee-study-cards></div><p class="ee-note">これらは学年別のおすすめ体験・発展学習です。学校の正式な単元や学習時期を指定するものではありません。</p><p class="ee-note" data-ee-study-source></p></div><p class="ee-note" data-ee-learn-ready role="status"></p><p class="ee-note" data-ee-study-save></p><button type="button" data-ee="study-clear">学年の選択を消す</button></section>
      <footer class="ee-footer"><div><label class="ee-pref"><input type="checkbox" data-ee-pref> 次回から地球儀を先に開く</label><p class="ee-note" data-ee-pref-note>入口は地球儀の「冒険のエントランス」からいつでも開けます。</p><p class="ee-note">世界遺産データ：<span data-ee-catalog></span>件</p></div><button type="button" data-ee="launch" data-key="globe">地球儀に戻る</button></footer>
    </main></div>`;
  document.body.append(dlg);
  const $=s=>dlg.querySelector(s),$$=s=>[...dlg.querySelectorAll(s)];
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const link=(text,url)=>{const a=el("a","",text);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
  let active=false,hero=0,poll=0,prior=null,heroToken=0,readyKey="",studying=false,scenicOpen=false,collectionOpen=false,collectionFilter="all",albumOpen=false,albumNotes=false,scenicFilter="all",scenicReturn=null,study=readStudy(api.storage),studySaved=true;
  let themeFilter="all",gatePhotoKey="",gateActionKey="",gateToken=0,returnThemeId=null;
   const scenicRows=attractionCatalog(api.sites,api.attractions,api.scenes,api.films);
   let parkArtUrl=null,parkArtToken=0,batchToken=0,gateway=null,installedArtAbort=null;const districtArtSessions=new Map();
   const districtSound=makeDistrictSound(window);let soundRequest=0,soundActive=false;
  const heroes=heroSequence(api.scenes),motionQuery=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let previewRunning=false,previewTimer=null;
  for(const [i,item] of heroes.entries()){
    const b=el("button","ee-hero-scene",item.story.name);b.type="button";b.dataset.ee="hero-scene";b.dataset.sceneIndex=String(i);
    b.setAttribute("aria-pressed",String(i===hero));$("[data-ee-hero-scenes]").append(b);
  }
  function state(){return api.state();}
  function homeVisible(){return active&&!studying&&!scenicOpen&&!collectionOpen;}
  function clearHomeMedia(){
    heroToken++;stopHeroPreview();clearThemeGate();
    const photo=$("[data-ee-photo]");photo.classList.remove("is-ready");releaseHeroPhoto(photo);
    $("[data-ee-credit]").replaceChildren();$("[data-ee-grid]").replaceChildren();$("[data-ee-zone-nav]").replaceChildren();
  }

  function clearThemeGate(){
    gateToken++;gatePhotoKey="";gateActionKey="";
    const gate=$("[data-ee-theme-gate]"),photo=$("[data-ee-gate-photo]");
    photo.classList.remove("is-ready");for(const img of photo.querySelectorAll("img")){img.onload=null;img.onerror=null;img.removeAttribute("src");}photo.replaceChildren();
    $("[data-ee-gate-credit]").replaceChildren();$("[data-ee-gate-action]").replaceChildren();gate.hidden=true;gate.removeAttribute("data-gate-id");
  }
  function renderThemeGate(st=state()){
    const theme=themeGate(themeFilter);
    if(!homeVisible()||!theme){clearThemeGate();return;}
    const gate=$("[data-ee-theme-gate]");
    gate.hidden=false;gate.dataset.gateId=theme.id;
    $("#ee-theme-gate-title").textContent=theme.name;
    $("[data-ee-gate-no]").textContent=theme.no;
    $("[data-ee-gate-en]").textContent=theme.en;
    $("[data-ee-gate-tagline]").textContent=theme.tagline;
    $("[data-ee-gate-question]").textContent=theme.question;
    const scene=api.scenes[theme.photo],enabled=api.photos()&&safeScene(scene),mediaKey=theme.id+":"+(enabled?"photo":"plain");
    if(gatePhotoKey!==mediaKey){
      gatePhotoKey=mediaKey;const token=++gateToken,photo=$("[data-ee-gate-photo]"),credit=$("[data-ee-gate-credit]");
      photo.classList.remove("is-ready");for(const img of photo.querySelectorAll("img")){img.onload=null;img.onerror=null;img.removeAttribute("src");}photo.replaceChildren();credit.replaceChildren();
      if(enabled){
        const img=el("img","");img.alt=scene.title+"の"+scene.kind;img.decoding="async";img.referrerPolicy="no-referrer";img.style.objectPosition=scene.position||"50% 50%";
        img.onload=()=>{if(token===gateToken)photo.classList.add("is-ready");};
        img.onerror=()=>{if(token!==gateToken)return;photo.replaceChildren();credit.textContent="写真を読み込めませんでした。体験はそのまま始められます。";};
        photo.append(img);img.src=scene.src;
        credit.append(el("strong","",scene.title+" ｜ "+scene.kind+"（撮影時の記録）"),link(scene.author,scene.source),document.createTextNode(" · "),link(scene.license,scene.licenseUrl),document.createTextNode(" · 一部表示"));
      }else credit.textContent="景観写真なしでも、すべての利用可能な体験を選べます。";
    }
    const next=gateRecommendation(theme.id,st),key=theme.id+":"+(next?.target||"none"),actions=$("[data-ee-gate-action]");
    if(gateActionKey!==key){
      gateActionKey=key;const hadFocus=actions.contains(document.activeElement);actions.replaceChildren();
      if(next){
        const action=next.page?link(next.title+" へ進む ↗","flight/"+next.page):el("button","",next.title+" へ進む →");
        action.className="ee-gate-primary";action.dataset.eeGateTarget=next.target;
        if(!next.page){action.type="button";action.dataset.ee="gate-launch";action.dataset.key=next.target;}
        actions.append(action);
        if(hadFocus)action.focus({preventScroll:true});
      }else if(hadFocus)$("#ee-theme-gate-title").focus({preventScroll:true});
    }
    $("[data-ee-gate-ready]").textContent=next?(next.alternative?"最初の体験はまだ利用できません。今すぐできる体験から：":"このエリアのおすすめ：")+(next.page?"（別タブ）":""):"利用できる体験を準備しています。別のエリアも自由に選べます。";
  }

  function renderAreaWayfinder(){
    const route=themeNeighbors(themeFilter),current=$("[data-ee-area-current]");
    current.textContent=route?route.current.name:"全エリア";
    $("[data-ee-area-position]").textContent=route?"エリア "+route.position+" / "+route.total+"（案内順）":"5つのエリアから選ぼう。";
    for(const [direction,neighbor,selector] of [["previous",route?.previous,"[data-ee-area-prev]"],["next",route?.next,"[data-ee-area-next]"]]){
      const button=$('[data-ee="area-move"][data-area-direction="'+direction+'"]');
      button.hidden=!neighbor;$(selector).textContent=neighbor?.name||"";
    }
    $('[data-ee="area-all"]').hidden=!route;
  }
  function moveToArea(id){
    if(!homeVisible()||!themeGate(id))return false;
    stopHeroPreview();applyThemeFilter(id);
    const heading=$("#ee-theme-gate-title");heading.scrollIntoView({block:"start",behavior:"instant"});heading.focus({preventScroll:true});return true;
  }
  function launchFromArea(id,areaId){
    if(!homeVisible()||!availability(id,state()))return;
    const area=themeGate(areaId);
    if(!area||!area.steps.some(([target,,page])=>target===id&&!page))return;
    returnThemeId=area.id;launchExperience(id);
  }
  function applyThemeFilter(id){
    const filters=$$(".ee-theme-filters button"),courses=$$("[data-ee-theme-course]");
    if(!filters.some(b=>b.dataset.themeId===id))return;
    themeFilter=id;filters.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.themeId===id)));
    let shown=0;courses.forEach(c=>{c.hidden=id!=="all"&&c.dataset.eeThemeCourse!==id;if(!c.hidden)shown++;});
    $("[data-ee-theme-count]").textContent=shown+" / "+courses.length+" コースを表示";renderAreaWayfinder();renderThemeGate();
  }
  function renderHome(){if(homeVisible()){renderHero();renderCards();applyThemeFilter(themeFilter);}}
  function releaseHeroPhoto(photo){
    for(const img of photo.querySelectorAll("img")){img.onload=null;img.onerror=null;img.removeAttribute("src");}photo.replaceChildren();
  }
  function canPreview(){return previewAllowed({home:homeVisible(),photos:api.photos(),hidden:document.hidden,reduced:!!motionQuery?.matches,count:heroes.length});}
  function updatePreviewControls(){
    const toggle=$('[data-ee="preview-toggle"]');toggle.disabled=!canPreview();toggle.setAttribute("aria-pressed",String(previewRunning));
    toggle.textContent=previewRunning?"写真予告編を停止":"写真予告編を再生";
    $("[data-ee-hero-index]").setAttribute("aria-live",previewRunning?"off":"polite");
    for(const b of $$('[data-ee="hero-scene"]'))b.setAttribute("aria-pressed",String(Number(b.dataset.sceneIndex)===hero));
    if(motionQuery?.matches)$("[data-ee-preview-note]").textContent="動き軽減設定中です。好きな写真を手動で選べます。";
  }
  function stopHeroPreview(message){
    if(previewTimer!==null){window.clearTimeout(previewTimer);previewTimer=null;}
    const wasRunning=previewRunning;previewRunning=false;updatePreviewControls();
    if(message)$("[data-ee-preview-note]").textContent=message;
    else if(wasRunning||!motionQuery?.matches)$("[data-ee-preview-note]").textContent="写真を1枚ずつ表示します。自動再生は選んだときだけ。";
    if(motionQuery?.matches)$("[data-ee-preview-note]").textContent="動き軽減設定中です。好きな写真を手動で選べます。";
  }
  function schedulePreview(){
    if(!previewRunning||!canPreview()){stopHeroPreview();return;}
    previewTimer=window.setTimeout(()=>{
      previewTimer=null;if(!previewRunning||!canPreview()){stopHeroPreview();return;}
      const next=previewNext(hero,heroes.length);
      if(next===null){stopHeroPreview("写真予告編はここまで。気になる場所から探検しよう。");return;}
      hero=next;renderHero();schedulePreview();
    },HERO_PREVIEW_MS);
  }
  function startHeroPreview(){
    if(!canPreview())return;
    stopHeroPreview();hero=0;previewRunning=true;
    $("[data-ee-preview-note]").textContent="写真予告編を再生中。各8秒・一周のみ。いつでも停止できます。";
    renderHero();schedulePreview();
  }
  function selectHero(index){
    if(!homeVisible()||!api.photos()||!Number.isInteger(index)||index<0||index>=heroes.length)return;
    stopHeroPreview("手動で景色を選びました。");hero=index;renderHero();
  }
  function renderHero(){
    if(!homeVisible())return;
    if(previewRunning&&!canPreview())stopHeroPreview();
    const token=++heroToken,photo=$("[data-ee-photo]"),credit=$("[data-ee-credit]"),item=heroes[hero],s=item?.scene;
    releaseHeroPhoto(photo);credit.replaceChildren();photo.classList.remove("is-ready");
    const enabled=api.photos()&&!!s,controls=$("[data-ee-preview-controls]");
    controls.hidden=!enabled||heroes.length<2;$("[data-ee-hero-nav]").hidden=controls.hidden;
    $("[data-ee-hero-story]").hidden=!enabled;$("[data-ee-preview-off]").hidden=enabled;
    $("[data-ee-hero-index]").textContent=heroes.length?(hero+1)+" / "+heroes.length:"";
    updatePreviewControls();
    if(!enabled){credit.textContent="世界の遺産を探検しよう";return;}
    $("[data-ee-hero-chapter]").textContent="SCENE "+String(hero+1).padStart(2,"0")+" · "+item.story.chapter;
    $("[data-ee-hero-location]").textContent=item.story.name+" ｜ "+item.story.region;
    $("[data-ee-hero-invitation]").textContent=item.story.line;
    const img=el("img","");img.alt=s.title+"の"+s.kind;img.decoding="async";img.fetchPriority="high";img.referrerPolicy="no-referrer";img.style.objectPosition=s.position||"50% 50%";
    img.onload=()=>{if(token!==heroToken)return;photo.classList.add("is-ready");};
    img.onerror=()=>{if(token!==heroToken)return;releaseHeroPhoto(photo);credit.replaceChildren(el("span","","風景写真を読み込めませんでした。写真なしでも探検できます。"));};
    photo.append(img);img.src=s.src;
    credit.append(el("strong","",s.title+" ｜ "+s.kind+"（撮影時の記録）"),link(s.author,s.source),document.createTextNode(" · "),link(s.license,s.licenseUrl),document.createTextNode(" · トリミング表示"));
  }
  function renderCards(){
    if(!homeVisible())return;
    const zones=$("[data-ee-grid]"),nav=$("[data-ee-zone-nav]");zones.replaceChildren();nav.replaceChildren();
    for(const z of PARK_ZONES){
      const quick=el("button","ee-zone-jump",z.label+" ↓");quick.type="button";quick.dataset.ee="zone";quick.dataset.zone=z.id;nav.append(quick);
      const section=el("section","ee-zone");section.dataset.eeZone=z.id;
      const heading=el("h3","ee-zone-title",z.label);heading.id="ee-zone-"+z.id;heading.tabIndex=-1;
      section.setAttribute("aria-labelledby",heading.id);section.append(heading,el("p","ee-zone-note",z.description));
      const grid=el("div","ee-grid");section.append(grid);zones.append(section);
      for(const a of parkCards(z.id)){
      const card=el("article","ee-card ee-card-"+a.id),b=el("button","ee-card-action");b.type="button";b.dataset.ee="launch";b.dataset.key=a.id;
      const pic=el("div","ee-card-photo"),s=api.scenes[a.photo];let hasImage=api.photos()&&safeScene(s);
      if(hasImage){const img=el("img","");img.alt="";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.style.objectPosition=s.position||"50% 50%";img.onerror=()=>{pic.replaceChildren(el("span","ee-card-number",a.title));};pic.append(img);img.src=window.EarthQuality?.galleryUrl(s.src,330)||s.src;img.srcset=window.EarthQuality?.cardSources(s.src)||"";img.sizes="(max-width:380px) 100vw, (max-width:760px) 50vw, 360px";}
      else pic.append(el("span","ee-card-number",a.title));
      const body=el("div","ee-card-body");
      body.append(el("span","ee-kicker",a.no+" / "+a.en),el("strong","",a.title),el("span","ee-card-description",a.text),el("span","ee-card-meta",a.meta),el("span","ee-card-cta",a.cta+" →"));b.append(pic,body);card.append(b);
      if(hasImage){const c=el("div","ee-card-credit");c.append(link(s.author,s.source),document.createTextNode(" · "),link(s.license,s.licenseUrl),document.createTextNode(" · 一部表示"));card.append(c);}
      grid.append(card);
      }
    }
    readyKey="";syncAvailability();
  }
  function releaseParkArt(message="原画未読込"){
     parkArtToken++;if(parkArtUrl){URL.revokeObjectURL(parkArtUrl);parkArtUrl=null;}
     $("[data-ee-park-art-image]").replaceChildren();$("[data-ee-park-panorama]").hidden=true;
     $("[data-ee-park-art-file]").value="";$('[data-ee="park-art-clear"]').disabled=true;$("[data-ee-park-art-status]").textContent=message;
   }
   function releaseDistrictArt(theme,message){
     const labels=DISTRICT_ART_TEXT[theme];if(!Object.hasOwn(PARK_DISTRICT_DRAFTS,theme)||!labels)return;
     const session=districtArtSessions.get(theme);districtArtSessions.delete(theme);
     if(session?.url)URL.revokeObjectURL(session.url);
     $(".ee-park-district[data-theme='"+theme+"'] [data-ee-district-art]")?.remove();
     $("[data-ee-"+theme+"-art-file]").value="";
     $('[data-ee="'+theme+'-art-clear"]').disabled=true;
     $("[data-ee-"+theme+"-art-status]").textContent=message??labels.label+"原画未読込";
   }
   function releaseAllDistrictArt(){for(const theme of Object.keys(PARK_DISTRICT_DRAFTS))releaseDistrictArt(theme);}
   function attachDistrictArt(district,theme){
     const session=districtArtSessions.get(theme),labels=DISTRICT_ART_TEXT[theme];
     if(!district||!session?.img||!labels||!homeVisible()||!api.photos())return;
     district.querySelector("[data-ee-district-art]")?.remove();
     const figure=el("figure","ee-park-panorama ee-park-area-art");
     figure.dataset.eeDistrictArt=theme;figure.dataset.artQuality=session.variant;figure.setAttribute("data-ee-"+theme+"-art","");
     const enter=el("button","ee-art-enter","原画でエリアに入る →");enter.type="button";enter.dataset.ee="art-enter";enter.dataset.key=theme;
     figure.append(session.img,el("figcaption","",labels.caption+" "+(session.variant==="compact"?"一覧用軽量版（768px）。":"高精細版（1536px）。")),enter);
     district.querySelector(".ee-park-area")?.after(figure);
   }
   async function loadDistrictArt(theme,file,variant="full"){
     if(!Object.hasOwn(PARK_DISTRICT_DRAFTS,theme)||!active||!parkPreviewAllowed(window.location)||!api.photos()||scenicOpen||studying||collectionOpen||!file)return false;
     const manifest=(variant==="compact"?PARK_COMPACT_SLOTS:PARK_ART_SLOTS)[theme],labels=DISTRICT_ART_TEXT[theme];
     releaseDistrictArt(theme,labels.label+"原画を照合中…");
     const session={url:null,img:null,variant};districtArtSessions.set(theme,session);
     const valid=()=>active&&districtArtSessions.get(theme)===session&&api.photos()&&!scenicOpen&&!studying&&!collectionOpen;
     if(!await parkArtMatches(file,manifest)){if(valid())releaseDistrictArt(theme,"ファイル名・容量・SHA-256が"+labels.label+"原画と一致しません。");return false;}
     if(!valid())return false;
     try{
       session.url=URL.createObjectURL(file);const img=el("img","");img.alt=labels.alt;img.src=session.url;await img.decode();
       if(!valid())return false;
       if(img.naturalWidth!==manifest.width||img.naturalHeight!==manifest.height){releaseDistrictArt(theme,labels.label+"原画の寸法が一致しません。");return false;}
       session.img=img;attachDistrictArt($(".ee-park-district[data-theme='"+theme+"']"),theme);
       $('[data-ee="'+theme+'-art-clear"]').disabled=false;$("[data-ee-"+theme+"-art-status]").textContent="ファイル照合済み・未公開の"+labels.label+"試作（端末内表示）";return true;
     }catch(e){if(valid())releaseDistrictArt(theme,labels.label+"原画を表示できませんでした。");return false;}
   }
   function cancelArtBatch(){
     installedArtAbort?.abort();installedArtAbort=null;batchToken++;$("[data-ee-park-art-batch]").value="";$("[data-ee-park-art-batch-status]").textContent="一括読込：未実施";
   }
   async function loadParkArtBatch(files,extraRejected=0,variant="full"){
     if(!active||!parkPreviewAllowed(window.location)||!api.photos()||scenicOpen||studying||collectionOpen)return;
     cancelArtBatch();const token=batchToken,status=$("[data-ee-park-art-batch-status]");
     const slots=variant==="compact"?PARK_COMPACT_SLOTS:PARK_ART_SLOTS,plan=planParkArtBatch(files,slots),entries=plan.entries,rejected=plan.rejected+extraRejected;
     if(!entries.length){status.textContent="一括読込：対象なし／不一致 "+rejected+"枚（選択は10ファイルまで）";return;}
     status.textContent="一括照合中…";
     // At most five independently bounded files; parallel reads cannot overwrite another slot.
     const results=await Promise.all(entries.map(({key,file})=>key==="park"?loadParkArt(file,variant):loadDistrictArt(key,file,variant)));
     if(token!==batchToken||!active||scenicOpen||studying||collectionOpen||!api.photos())return;
     const count=results.filter(Boolean).length;
     status.textContent="一括読込：照合済み "+count+"枚／不一致・重複 "+(entries.length-count+rejected)+"枚";
   }
   async function loadInstalledParkArt(variant="full"){
     if(!homeVisible()||!parkPreviewAllowed(window.location)||!api.photos())return;
     cancelArtBatch();releaseParkArt();releaseAllDistrictArt();
     const token=batchToken,controller=new AbortController();installedArtAbort=controller;
     const status=$("[data-ee-park-art-batch-status]");status.textContent="設置済みの原画を照合中…";
     let result=null;try{result=await readInstalledParkArt(window.location,window.fetch.bind(window),variant==="compact"?PARK_COMPACT_SLOTS:PARK_ART_SLOTS,controller.signal,variant);}catch(e){}
     if(token!==batchToken||controller.signal.aborted||!homeVisible()||!api.photos())return;
     installedArtAbort=null;
     if(!result){status.textContent="設置済みの原画を読めませんでした。WebPを選択してください。";return;}
     if(!result.files.length){status.textContent="設置済みの原画は照合できませんでした（不一致 "+result.rejected+"枚）。";return;}
     await loadParkArtBatch(result.files,result.rejected,variant);
   }
   function setDistrictSoundUI(on,message){
     soundActive=on;const b=$('[data-ee="district-sound"]');
     b.setAttribute("aria-pressed",String(on));b.textContent=on?"音を止める":"エリアの音を聞く";$("[data-ee-atmosphere-status]").textContent=message;
   }
   function stopDistrictSound(){
     soundRequest++;districtSound.stop();setDistrictSoundUI(false,"音：OFF");
   }
   function renderDistrictAtmosphere(){
     const panel=$("[data-ee-district-atmosphere]"),theme=scenicFilter;
     const info=Object.hasOwn(DISTRICT_ATMOSPHERES,theme)?DISTRICT_ATMOSPHERES[theme]:null;
     panel.hidden=!scenicOpen||!info;
     if(panel.hidden){delete panel.dataset.theme;stopDistrictSound();return;}
     panel.dataset.theme=theme;$("[data-ee-atmosphere-title]").textContent=info.title;$("[data-ee-atmosphere-description]").textContent=info.description;
   }
   async function toggleDistrictSound(){
     if(!active||!scenicOpen||document.hidden||!Object.hasOwn(DISTRICT_ATMOSPHERES,scenicFilter))return;
     if(soundActive){stopDistrictSound();return;}
     const theme=scenicFilter,token=++soundRequest;
     setDistrictSoundUI(true,"音を準備中…");
     const ok=await districtSound.play(theme,()=>{if(token===soundRequest)setDistrictSoundUI(false,"再生が終わりました");});
     if(token!==soundRequest)return;
     if(ok)setDistrictSoundUI(true,"合成環境音を再生中");
     else setDistrictSoundUI(false,"音を再生できませんでした。画像・文字で探検できます。");
   }
   function releaseGateway(){
     if(gateway){const old=gateway;gateway=null;old.abort?.abort();if(old.pendingUrl)URL.revokeObjectURL(old.pendingUrl);URL.revokeObjectURL(old.url);}
     const figure=$("[data-ee-scenic-gateway]");figure.hidden=true;delete figure.dataset.theme;delete figure.dataset.artQuality;$("[data-ee-gateway-view]").replaceChildren();$("[data-ee-gateway-caption]").textContent="";$("[data-ee-gateway-quality]").textContent="";
   }
   function renderGateway(){
     const figure=$("[data-ee-scenic-gateway]");
     if(!gateway||!api.photos()||!scenicOpen||scenicFilter!==gateway.theme){releaseGateway();return;}
     const info=DISTRICT_ART_TEXT[gateway.theme],view=$("[data-ee-gateway-view]");
     if(!view.contains(gateway.img)){
       const content=el("div","ee-scenic-gateway-content");
       content.append(el("span","ee-kicker","WELCOME TO THE AREA"),el("strong","",ATTRACTION_FILTERS.find(([key])=>key===gateway.theme)[1]+"エリア"),el("span","","ここから実写の世界遺産へ"));
       view.replaceChildren(gateway.img,content);
     }
     figure.dataset.theme=gateway.theme;figure.dataset.artQuality=gateway.variant;figure.hidden=false;$("[data-ee-gateway-caption]").textContent=info.caption;$("[data-ee-gateway-quality]").textContent=gateway.message||(gateway.variant==="compact"?"一覧用軽量版（768px）":"高精細版（1536px）");
   }
   async function upgradeGateway(target){
     if(gateway!==target||target.variant!=="compact"||!scenicOpen||!api.photos()||!parkPreviewAllowed(window.location))return;
     const controller=new AbortController();target.abort=controller;target.message="高精細版を照合中…";renderGateway();
     const valid=()=>gateway===target&&!controller.signal.aborted&&active&&scenicOpen&&scenicFilter===target.theme&&api.photos();
     let result=null;
     try{result=await readInstalledParkArt(window.location,window.fetch.bind(window),{[target.theme]:PARK_ART_SLOTS[target.theme]},controller.signal);}catch(e){}
     if(!valid())return;
     try{
       if(!result?.files.length)throw Error("missing full artwork");
       const file=result.files[0],manifest=PARK_ART_SLOTS[target.theme];
       const url=URL.createObjectURL(file);target.pendingUrl=url;
       const img=el("img","");img.alt=DISTRICT_ART_TEXT[target.theme].alt;img.src=url;await img.decode();
       if(!valid())return;
       if(img.naturalWidth!==manifest.width||img.naturalHeight!==manifest.height)throw Error("wrong dimensions");
       const old=target.url;target.url=url;target.pendingUrl=null;target.img=img;target.variant="full";target.message="高精細版（1536px）・照合済み試作";target.abort=null;
       renderGateway();URL.revokeObjectURL(old);
     }catch(e){
       if(!valid())return;
       if(target.pendingUrl){URL.revokeObjectURL(target.pendingUrl);target.pendingUrl=null;}
       target.abort=null;target.message="高精細版を利用できないため、照合済み軽量版（768px）を表示しています。";renderGateway();
     }
   }
   function enterDistrictWithArt(theme){
     if(!homeVisible()||!parkPreviewAllowed(window.location)||!api.photos()||!Object.hasOwn(PARK_DISTRICT_DRAFTS,theme))return;
     const session=districtArtSessions.get(theme);if(!session?.img||!session.url)return;
     releaseGateway();districtArtSessions.delete(theme);
     gateway={theme,url:session.url,img:session.img,variant:session.variant};
     scenicReturn={action:"park-area",key:theme};scenicFilter=theme;showScenic(true,true);if(gateway?.variant==="compact")upgradeGateway(gateway);
   }
   function syncParkArt(){
     const allowed=parkPreviewAllowed(window.location)&&api.photos()&&!scenicOpen&&!studying&&!collectionOpen;
     $("[data-ee-park-art-controls]").hidden=!allowed;
     if(!allowed){cancelArtBatch();releaseParkArt();releaseAllDistrictArt();}if(!api.photos()||!scenicOpen)releaseGateway();
   }
   async function loadParkArt(file,variant="full"){
     if(!active||!parkPreviewAllowed(window.location)||!api.photos()||scenicOpen||studying||collectionOpen||!file)return false;
     releaseParkArt("ファイル照合中…");const token=parkArtToken,manifest=(variant==="compact"?PARK_COMPACT_SLOTS:PARK_ART_SLOTS).park;
     const valid=()=>active&&parkArtToken===token&&api.photos()&&!scenicOpen&&!studying&&!collectionOpen;
     if(!await parkArtMatches(file,manifest)){if(valid())releaseParkArt("ファイル名・容量・SHA-256が試作原画と一致しません。");return false;}
     if(!valid())return false;
     try{
       parkArtUrl=URL.createObjectURL(file);const img=el("img","");img.alt="世界の景観を一つに組み合わせた架空のパーク背景画";img.src=parkArtUrl;await img.decode();
       if(!valid())return false;
       if(img.naturalWidth!==manifest.width||img.naturalHeight!==manifest.height){releaseParkArt("原画の寸法が一致しません。");return false;}
       img.dataset.artQuality=variant;$("[data-ee-park-art-image]").append(img);$("[data-ee-park-panorama]").hidden=false;
       $('[data-ee="park-art-clear"]').disabled=false;$("[data-ee-park-art-status]").textContent="ファイル照合済み・未公開試作（端末内表示）";return true;
     }catch(e){if(valid())releaseParkArt("原画を表示できませんでした。");return false;}
   }
   // A conceptual park landscape: actual credited photos, never a geographically accurate map.
   function parkSceneTile(row,record,photos){
     const tile=el("article","ee-park-scene"),button=el("button","ee-park-scene-action");
     tile.dataset.parkSite=row.key;button.type="button";button.dataset.ee="park-site";button.dataset.key=row.key;
     const pic=el("span","ee-park-scene-photo"),fallback=()=>{pic.replaceChildren(el("span","ee-park-scene-fallback",row.scene.title));pic.classList.remove("has-image");};
     const scene=row.scene;
     if(photos){
       const img=el("img","");img.alt=scene.title+"の記録写真";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.style.objectPosition=scene.position||"50% 50%";
       img.onload=()=>pic.classList.add("has-image");img.onerror=fallback;pic.append(img);img.src=window.EarthQuality?.galleryUrl(scene.src,330)||scene.src;
     }else fallback();
     const meta=el("span","ee-park-scene-meta"),discovered=record.visited||record.observed;
     meta.append(el("strong","",scene.title),el("span","ee-park-scene-state",discovered?"✓ 発見済み":"未発見"));
     button.setAttribute("aria-label",scene.title+"・"+(discovered?"発見済み":"未発見")+"、体験を選ぶ");
     button.append(pic,meta);tile.append(button);
     const credit=el("p","ee-park-scene-credit");credit.append(link(scene.author,scene.source),document.createTextNode(" · "),link(scene.license,scene.licenseUrl),document.createTextNode(" · 一部表示"));tile.append(credit);
     return tile;
   }
   function renderParkStory(st){
     const story=parkStoryProgress(scenicRows,st.progress),list=$("[data-ee-story-chapters]");
     $("[data-ee-story-progress]").textContent=story.completed+" / "+story.total+" 章で発見";
     $("[data-ee-story-finale]").hidden=!story.complete;list.replaceChildren();
     for(const c of story.chapters){
       const b=el("button","ee-story-chapter");b.type="button";b.dataset.ee="park-chapter";b.dataset.key=c.theme;b.dataset.theme=c.theme;b.disabled=!c.available;
       b.append(el("span","ee-kicker","CHAPTER 0"+c.number),el("strong","",c.title),el("span","ee-story-state",c.complete?"✓ 発見済み":c.available?"未発見":"準備中"),el("span","",c.discovered+" / "+c.total+" 地点"),el("span","ee-story-link",story.next===c.theme?"おすすめの章へ →":"この章を見る →"));
       list.append(b);
     }
   }
   function renderStoryPrompt(st=state()){
     const panel=$("[data-ee-story-prompt]"),copy=$("[data-ee-story-prompt-copy]"),nextButton=$('[data-ee="story-next"]');
     const story=parkStoryProgress(scenicRows,st.progress),c=story.chapters.find(x=>x.theme===scenicFilter&&x.available);
     copy.replaceChildren();panel.hidden=!scenicOpen||!c;nextButton.hidden=true;delete nextButton.dataset.key;
     if(panel.hidden){delete panel.dataset.theme;return;}
     panel.dataset.theme=c.theme;
     copy.append(el("p","ee-kicker","CHAPTER 0"+c.number),el("h2","",c.title),el("p","",c.intro),el("p","ee-story-question","発見の問い： "+c.question),el("p","ee-note",c.complete?"✓ この章には発見の記録があるよ。":"1地点の観賞完了または観察スタンプで、この章に発見がつくよ。"));
     const next=story.chapters.find(x=>x.available&&!x.complete&&x.theme!==c.theme);
     if(c.complete&&next){nextButton.hidden=false;nextButton.dataset.key=next.theme;nextButton.textContent="次のおすすめの章へ →";}
     else if(story.complete)copy.append(el("p","ee-note","4章の発見がそろったね。パークマップで旅をふり返ろう。"));
   }
   function renderParkMap(st=state()){
     const progress=scenicProgress(scenicRows,st.progress),next=nextScenic(scenicRows,st);
     const zones=$("[data-ee-map-zones]"),summary=$("[data-ee-map-progress]"),areas=$("[data-ee-map-areas]"),suggestion=$("[data-ee-map-next]");
     const focused=document.activeElement,oldAction=focused?.dataset?.ee,oldKey=focused?.dataset?.key,oldZone=focused?.dataset?.zone,inside=$(".ee-park-map").contains(focused);
     zones.replaceChildren();summary.replaceChildren();areas.replaceChildren();suggestion.replaceChildren();
     for(const z of PARK_ZONES){
       const b=el("button","ee-park-node");b.type="button";b.dataset.ee="park-zone";b.dataset.zone=z.id;
       const cards=parkCards(z.id);b.append(el("span","ee-kicker",z.id==="fly"?"01 · FLIGHT":z.id==="observe"?"02 · MUSEUM":"03 · EXPEDITION"),el("strong","",z.label),el("span","",z.description),el("span","ee-park-node-count",cards.length+"の体験 →"));zones.append(b);
     }
     for(const [label,n] of [["発見した絶景",progress.discovered],["飛行で観賞",progress.visited],["展示で観察",progress.observed]]){
       const meter=el("div","ee-park-meter"),bar=el("progress","");bar.max=Math.max(1,progress.total);bar.value=n;bar.setAttribute("aria-label",label);
       meter.append(el("span","",label),el("strong","",n+" / "+progress.total),bar);summary.append(meter);
     }
     renderParkStory(st);$("[data-ee-collection-entry-count]").textContent=progress.discovered+" / "+progress.total+" 地点を発見";
     const records=new Map(progress.entries.map(e=>[e.key,e])),photos=api.photos()&&!scenicOpen&&!studying&&!collectionOpen;
     for(const a of progress.areas){
       if(!a.total)continue;
       const district=el("article","ee-park-district");district.dataset.theme=a.id;
       const b=el("button","ee-park-area");b.type="button";b.dataset.ee="park-area";b.dataset.key=a.id;b.dataset.theme=a.id;
       b.append(el("strong","",a.label),el("span","",a.discovered+" / "+a.total+" 地点を発見"),el("span","ee-note","飛行 "+a.visited+" ・ 展示 "+a.observed+" →"));
       const landmarks=el("div","ee-park-landmarks");
       for(const row of scenicRows.filter(row=>row.theme===a.id))landmarks.append(parkSceneTile(row,records.get(row.key),photos));
       district.append(b,landmarks);areas.append(district);attachDistrictArt(district,a.id);
     }
     if(next){
       const a=scenicRows.find(x=>x.key===next.key),b=el("button","ee-park-next-button");b.type="button";b.dataset.ee="park-next";
       b.append(el("strong","",a.title),el("span","",next.action==="ride"?"ここへ飛ぶ →":a.hasFilm?"映像館で観察する →":"写真展示で観察する →"));
       suggestion.append(el("span","ee-kicker","NEXT DISCOVERY"),el("h4","","次のおすすめ"),el("p","","見どころ： "+a.focus),b);
     }else suggestion.append(el("p","",progress.total&&progress.discovered===progress.total?"すべての絶景を発見しました（もう一度自由に楽しめます）。":"地球儀や展示の準備ができたら、次の絶景を探検しよう。"));
     if(inside&&oldAction){
       const restored=Array.from($(".ee-park-map").querySelectorAll("button")).find(b=>b.dataset.ee===oldAction&&b.dataset.key===oldKey&&b.dataset.zone===oldZone);
       restored?.focus({preventScroll:true});
     }
   }
   function renderScenic(){
     renderGateway();renderDistrictAtmosphere();renderStoryPrompt();const filters=$("[data-ee-scenic-filters]"),grid=$("[data-ee-scenic-grid]");filters.replaceChildren();grid.replaceChildren();
     for(const [id,label] of ATTRACTION_FILTERS){
       const b=el("button","ee-scenic-filter",label);b.type="button";b.dataset.ee="attractions-filter";b.dataset.key=id;b.setAttribute("aria-pressed",String(id===scenicFilter));filters.append(b);
     }
     const progress=new Map(scenicProgress(scenicRows,state().progress).entries.map(e=>[e.key,e]));
     const rows=scenicRows.filter(a=>scenicFilter==="all"||a.theme===scenicFilter);
     $("[data-ee-scenic-count]").textContent=rows.length+" / "+scenicRows.length+" 地点";
     for(const a of rows){
       const card=el("article","ee-scenic-card");card.dataset.scenicKey=a.key;card.dataset.theme=a.theme;
       const pic=el("div","ee-scenic-photo"),scene=a.scene;
       const fallback=()=>pic.replaceChildren(el("span","",a.name));
       if(api.photos()){
         const img=el("img","");img.alt=scene.title+"の記録写真";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.style.objectPosition=scene.position||"50% 50%";img.onerror=fallback;pic.append(img);img.src=window.EarthQuality?.galleryUrl(scene.src,330)||scene.src;
       }else fallback();
       const body=el("div","ee-scenic-body"),heading=el("h2","",a.title);heading.tabIndex=-1;
       body.append(el("span","ee-scenic-country",a.country+" ｜ "+a.name),heading,el("p","ee-scenic-focus","見どころ： "+a.focus),el("p","ee-scenic-media",a.hasFilm?"実写映像あり"+(a.seconds?"（原本約"+a.seconds+"秒）":"")+"・記録写真":"記録写真・地球儀"));
       const status=progress.get(a.key);
       const record=el("p","ee-scenic-record",(status.visited?"✓ 飛行観賞済み":"飛行未観賞")+" ｜ "+(status.observed?"✓ 展示観察済み":"展示未観察"));record.dataset.eeScenicRecord="";body.append(record);
       const actions=el("div","ee-scenic-actions");
       for(const [action,label] of [["ride","ここへ飛ぶ →"],["exhibit",a.hasFilm?"映像館で見る →":"写真展示で見る →"]]){
         const b=el("button","",label);b.type="button";b.dataset.ee="attractions-"+action;b.dataset.key=a.key;actions.append(b);
       }
       body.append(actions);
       const credit=el("div","ee-card-credit");credit.append(document.createTextNode("写真："),link(scene.author,scene.source),document.createTextNode(" · "),link(scene.license,scene.licenseUrl),document.createTextNode(" · 一部表示"));body.append(credit);
       card.append(pic,body);grid.append(card);
     }
     readyKey="";syncAvailability();
   }
   function renderCollectionAwards(st=state()){
     const award=collectionAwards(scenicRows,st.progress),stamps=$("[data-ee-award-stamps]"),certs=$("[data-ee-certificates]");
     stamps.replaceChildren();certs.replaceChildren();
     for(const stamp of award.stamps){
       const item=el("article","ee-award-stamp");item.dataset.theme=stamp.theme;item.dataset.awarded=String(stamp.earned);
       const seal=el("div","ee-award-seal");seal.setAttribute("aria-hidden","true");
       seal.append(el("span","ee-award-seal-code",stamp.code),el("strong","",stamp.mark),el("span","ee-award-seal-foot",stamp.earned?"DISCOVERED":"NOT YET"));
       item.append(seal,el("strong","ee-award-name",stamp.title),el("span","ee-note",stamp.discovered+" / "+stamp.total+" 地点"),el("span","ee-award-state",stamp.earned?"✓ 取得済み":"未取得"));stamps.append(item);
     }
     for(const cert of award.certificates){
       const item=el("article","ee-certificate-card");item.dataset.certificate=cert.id;item.dataset.earned=String(cert.earned);
       const preview=el("div","ee-certificate-preview");
       preview.append(el("span","ee-kicker","EARTH HERITAGE PARK"),el("span","ee-certificate-code",cert.code),el("strong","",cert.title),el("span","ee-certificate-eligibility",cert.earned?"✓ 記念証を取得":"条件達成で取得"));
       const b=el("button","",cert.earned?"記念証を保存（PNG）":"条件達成後に保存できます");b.type="button";b.dataset.ee="certificate-save";b.dataset.key=cert.id;b.disabled=!cert.earned;
       item.append(preview,el("p","ee-note",cert.description),b);certs.append(item);
     }
   }
   function saveCollectionCertificate(id){
     if(!active||!collectionOpen)return;
     const award=collectionAwards(scenicRows,state().progress),cert=award.certificates.find(c=>c.id===id&&c.earned);
     if(!cert)return;
     const status=$("[data-ee-certificate-status]");
     try{
       const canvas=document.createElement("canvas");
       if(!drawCollectionCertificate(canvas,award,id))throw Error("canvas unavailable");
       const url=canvas.toDataURL("image/png");
       if(!url.startsWith("data:image/png;base64,"))throw Error("PNG unavailable");
       const a=document.createElement("a");a.href=url;a.download=cert.filename;dlg.append(a);a.click();a.remove();canvas.width=0;canvas.height=0;
       status.textContent="記念証の保存を開始しました。";
     }catch(e){status.textContent="記念証を画像にできませんでした。画面で記念証を確認できます。";}
   }
   function currentAlbum(){
     let records={};try{records=api.albumRecords?.(scenicRows.map(r=>r.key))||{};}catch(e){}
     return travelAlbum(scenicRows,state().progress,records);
   }
   function clearAlbum(){
     albumOpen=false;albumNotes=false;$("[data-ee-album]").hidden=true;$("[data-ee-album-grid]").replaceChildren();$("[data-ee-album-status]").textContent="";
     const b=$('[data-ee="album-notes"]');b.setAttribute("aria-pressed","false");b.textContent="観察メモを表示する";
   }
   function renderAlbum(){
     const album=currentAlbum(),grid=$("[data-ee-album-grid]"),notes=$('[data-ee="album-notes"]');
     grid.replaceChildren();notes.setAttribute("aria-pressed",String(albumNotes));notes.textContent=albumNotes?"観察メモを隠す":"観察メモを表示する";
     $('[data-ee="album-export"]').disabled=!album.entries.length;
     if(!album.entries.length){grid.append(el("p","ee-note","まだ発見の記録はありません。コレクションから好きな遺産を探検しよう。"));return;}
     for(const row of album.entries){
       const card=el("article","ee-album-card");card.dataset.albumKey=row.key;card.dataset.theme=row.theme;
       const scene=row.scene,pic=el("div","ee-album-photo"),fallback=()=>pic.replaceChildren(el("span","",row.name));
       if(api.photos()){
         const img=el("img","");img.alt=scene.title+"の記録写真";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.style.objectPosition=scene.position||"50% 50%";img.onerror=fallback;pic.append(img);img.src=window.EarthQuality?.galleryUrl(scene.src,330)||scene.src;
       }else fallback();
       const body=el("div","ee-album-body"),dates=el("div","ee-album-dates");
       for(const [label,earned,date] of [["初回飛行観賞",row.visited,row.visitedAt],["展示観察",row.observed,row.observedAt]]){
         const item=el("span","",label+"： "+(earned?albumDate(date):"未完了"));dates.append(item);
       }
       body.append(el("span","ee-collection-country",row.country),el("h3","",row.name),dates,el("p","ee-note","見どころ： "+row.focus));
       if(row.favorite)body.append(el("p","ee-album-favorite","★ お気に入り"));
       if(albumNotes){const note=el("div","ee-album-note");note.append(el("strong","","観察メモ"),el("p","",row.note||"（メモなし）"));body.append(note);}
       else if(row.note)body.append(el("p","ee-note","観察メモあり（非表示）"));
       const b=el("button","","展示で思い出を振り返る →");b.type="button";b.dataset.ee="collection-exhibit";b.dataset.key=row.key;body.append(b);
       const credit=el("p","ee-card-credit");credit.append(document.createTextNode("写真："),link(scene.author,scene.source),document.createTextNode(" · "),link(scene.license,scene.licenseUrl),document.createTextNode(" · 一部表示"));body.append(credit);
       card.append(pic,body);grid.append(card);
     }
   }
   function saveAlbum(){
     if(!active||!collectionOpen||!albumOpen)return;
     const album=currentAlbum();if(!album.entries.length)return;
     const status=$("[data-ee-album-status]");
     try{
       const url=URL.createObjectURL(new Blob([albumSummary(album)],{type:"text/plain;charset=utf-8"})),a=el("a","");
       a.href=url;a.download="earth-heritage-travel-album.txt";dlg.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent="旅の記録の保存を開始しました（観察メモ・写真なし）。";
     }catch(e){status.textContent="記録を書き出せませんでした。この画面で振り返ることができます。";}
   }
   function renderCollection(){
     const st=state(),c=scenicCollection(scenicRows,st.progress,collectionFilter),grid=$("[data-ee-collection-grid]"),filters=$("[data-ee-collection-filters]");
     grid.replaceChildren();filters.replaceChildren();
     $("[data-ee-collection-total]").textContent=c.discovered+" / "+c.total+" 地点を発見";
     const meter=$("[data-ee-collection-meter]");meter.max=Math.max(1,c.total);meter.value=c.discovered;
     const toggle=$('[data-ee="album-toggle"]');toggle.setAttribute("aria-pressed",String(albumOpen));toggle.textContent=albumOpen?"← コレクションに戻る":"旅のアルバムを見る →";
     $("[data-ee-album]").hidden=!albumOpen;$(".ee-collection-awards").hidden=albumOpen;filters.hidden=albumOpen;grid.hidden=albumOpen;
     if(albumOpen){$("[data-ee-collection-status]").textContent=c.discovered+" 地点の旅の記録";renderAlbum();readyKey="";syncAvailability();return;}
     $("[data-ee-album-grid]").replaceChildren();renderCollectionAwards(st);
     $("[data-ee-collection-status]").textContent=c.rows.length+" 地点を表示中";
     for(const [key,label] of COLLECTION_FILTERS){
       const b=el("button","ee-collection-filter",label);b.type="button";b.dataset.ee="collection-filter";b.dataset.key=key;b.setAttribute("aria-pressed",String(key===collectionFilter));filters.append(b);
     }
     if(!c.rows.length)grid.append(el("p","ee-note",collectionFilter==="discovered"?"まだ発見した遺産はないよ。すべてから好きな遺産を探検しよう。":"この条件の遺産はありません。"));
     for(const row of c.rows){
       const card=el("article","ee-collection-card");card.dataset.collectionKey=row.key;card.dataset.theme=row.theme;card.dataset.discovered=String(row.discovered);
       const scene=row.scene,pic=el("div","ee-collection-photo"),fallback=()=>pic.replaceChildren(el("span","",row.name));
       if(api.photos()){
         const img=el("img","");img.alt=scene.title+"の記録写真";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.style.objectPosition=scene.position||"50% 50%";img.onerror=fallback;pic.append(img);img.src=window.EarthQuality?.galleryUrl(scene.src,330)||scene.src;
       }else fallback();
       const body=el("div","ee-collection-card-body");
       const stamps=el("div","ee-collection-stamps");
       for(const [label,earned] of [["飛行観賞",row.visited],["展示観察",row.observed]]){
         const stamp=el("span","ee-collection-stamp",(earned?"✓ ":"")+label+(earned?"済み":"未完了"));stamp.dataset.earned=String(earned);stamps.append(stamp);
       }
       body.append(el("p","ee-collection-country",row.country),el("h2","",row.name),el("p","ee-collection-discovered",row.discovered?"✓ 発見済み":"未発見"),stamps,el("p","ee-note","見どころ： "+row.focus));
       const actions=el("div","ee-collection-actions");
       for(const [action,label] of [["ride","ここへ飛ぶ →"],["exhibit",row.hasFilm?"映像館で見る →":"展示で見る →"]]){
         const b=el("button","",label);b.type="button";b.dataset.ee="collection-"+action;b.dataset.key=row.key;actions.append(b);
       }
       body.append(actions);
       const credit=el("p","ee-card-credit");credit.append(document.createTextNode("写真："),link(scene.author,scene.source),document.createTextNode(" · "),link(scene.license,scene.licenseUrl),document.createTextNode(" · 一部表示"));body.append(credit);
       card.append(pic,body);grid.append(card);
     }
     readyKey="";syncAvailability();
   }
   function showCollection(on){
     stopDistrictSound();releaseGateway();clearAlbum();collectionOpen=on;scenicOpen=false;studying=false;syncParkArt();
     for(const sel of [".ee-hero",".ee-theme-hub",".ee-journey",".ee-park-map",".ee-attractions",".ee-footer"])$(sel).hidden=on;
     $("[data-ee-study]").hidden=true;$("[data-ee-study-cards]").replaceChildren();$("[data-ee-scenic]").hidden=true;$("[data-ee-scenic-grid]").replaceChildren();
     $("[data-ee-collection]").hidden=!on;dlg.setAttribute("aria-labelledby",on?"ee-collection-title":"ee-title");
     $("[data-ee-certificate-status]").textContent="";if(on){clearHomeMedia();renderCollection();}else{$("[data-ee-collection-grid]").replaceChildren();studyEntry();renderHome();}
     $(".ee-scroll").scrollTop=0;const target=on?$("#ee-collection-title"):$('[data-ee="collection-open"]');
     target?.scrollIntoView({block:"start",behavior:"instant"});target?.focus({preventScroll:true});
   }
   function showScenic(on,keepGateway=false){
     stopDistrictSound();if(!keepGateway)releaseGateway();scenicOpen=on;studying=false;collectionOpen=false;clearAlbum();$("[data-ee-collection]").hidden=true;$("[data-ee-collection-grid]").replaceChildren();syncParkArt();
     for(const s of [".ee-hero",".ee-theme-hub",".ee-journey",".ee-park-map",".ee-attractions",".ee-footer"])$(s).hidden=on;
     $("[data-ee-study]").hidden=true;$("[data-ee-study-cards]").replaceChildren();$("[data-ee-scenic]").hidden=!on;
     dlg.setAttribute("aria-labelledby",on?"ee-scenic-title":"ee-title");
     if(on){clearHomeMedia();renderScenic();}else{$("[data-ee-scenic-grid]").replaceChildren();studyEntry();renderHome();}
     $(".ee-scroll").scrollTop=0;$(on?"#ee-scenic-title":"#ee-title").focus({preventScroll:true});
   }
   function backScenic(){
     const previous=scenicReturn;scenicReturn=null;showScenic(false);
     const target=previous?Array.from($(".ee-park-map").querySelectorAll("button")).find(b=>b.dataset.ee===previous.action&&b.dataset.key===previous.key):null;
     const focus=target||$('[data-ee="attractions-open"]');focus?.scrollIntoView({block:"nearest",behavior:"instant"});focus?.focus({preventScroll:true});
   }
   function launchScenic(key,action){
     if(!attractionAvailable(scenicRows,key,action,state())){readyKey="";syncAvailability();return;}
     const filter=scenicFilter,wasCollection=collectionOpen,priorFilter=collectionFilter,wasAlbum=albumOpen;close();
     try{if(api.launch(action+":"+key)!==false)return;}catch(e){api.failed?.();}
     if(open()){if(wasCollection){collectionFilter=priorFilter;showCollection(true);if(wasAlbum){albumOpen=true;renderCollection();}$("[data-ee-collection-status]").textContent="この体験を開始できませんでした。別の方法を選べます。";}else{scenicFilter=filter;showScenic(true);$("[data-ee-scenic-ready]").textContent="この体験を開始できませんでした。別の方法を選べます。";}}
   }
   function persistStudy(){studySaved=set(api.storage,STUDY_KEY,JSON.stringify(study));}
  function studyEntry(){
    const g=gradeFor(study.grade),last=studyFor(study.last),b=$('[data-ee="study-resume"]');
    $("[data-ee-study-entry-note]").textContent=g?g.title+"のおすすめ・学年変更":"なんねんせい？";
    b.hidden=!g||!last;b.textContent=last?"前の探検をもう一度： "+last.title+" →":"";
  }
  function renderStudyCards(st,force=false){
    const g=gradeFor(study.grade),cards=$("[data-ee-study-cards]"),pick=recommendStudy(study.grade,st);
    const signature=(g?.id||"")+"/"+(pick?.unit.id||"");
    if(force||cards.dataset.recommendation!==signature){
      const focused=document.activeElement,focusKey=cards.contains(focused)?focused?.dataset?.key:null;
      cards.replaceChildren();cards.dataset.recommendation=signature;
      if(g){
        const units=studyUnits(g.id),ordered=pick?[pick.unit,...units.filter(u=>u.id!==pick.unit.id)]:units;
        if(!pick)cards.append(el("p","ee-study-unavailable","いま始められる探検を準備しています。別の学年や自由探検も選べます。"));
        ordered.forEach((u,index)=>{
          const featured=pick?.unit.id===u.id;
          if(pick&&index===1)cards.append(el("h3","ee-study-other-title","ほかの探検もえらべるよ"));
          const card=el("article","ee-card ee-study-card"+(featured?" ee-study-featured":"")),b=el("button","ee-card-action");b.type="button";b.dataset.ee="study-start";b.dataset.key=u.id;
          if(featured)b.dataset.eeRecommended="true";
          const pic=el("div","ee-card-photo"),scene=api.scenes[u.photo],hasImage=api.photos()&&safeScene(scene);
          if(hasImage){const img=el("img","");img.alt="";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.style.objectPosition=scene.position||"50% 50%";img.onerror=()=>pic.replaceChildren(el("span","ee-card-number",u.title));pic.append(img);img.src=window.EarthQuality?.galleryUrl(scene.src,featured?640:330)||scene.src;}
          else pic.append(el("span","ee-card-number",u.title));
          const body=el("div","ee-card-body");
          if(featured){const reason=el("span","ee-study-recommend-reason",pick.reason);reason.dataset.eeStudyReason="";body.append(el("span","ee-study-priority","まずはここから"),reason);}
          body.append(el("span","ee-study-relation",u.relation),el("strong","",u.title),el("span","ee-card-description",u.goal),el("span","ee-study-cta","探検をはじめる →"));b.append(pic,body);card.append(b);
          if(hasImage){const c=el("div","ee-card-credit");c.append(link(scene.author,scene.source),document.createTextNode(" · "),link(scene.license,scene.licenseUrl),document.createTextNode(" · 一部表示"));card.append(c);}
          cards.append(card);
        });
      }
      if(focusKey)Array.from(cards.querySelectorAll('[data-ee="study-start"]')).find(b=>b.dataset.key===focusKey)?.focus({preventScroll:true});
    }
    const reason=cards.querySelector("[data-ee-study-reason]");if(reason&&pick)reason.textContent=pick.reason;
  }
  function renderStudy(){
    const grades=$("[data-ee-grades]");grades.replaceChildren();
    for(const g of GRADES){
      const b=el("button","ee-grade",g.title);b.type="button";b.dataset.ee="study-grade";b.dataset.key=g.id;b.setAttribute("aria-pressed",String(g.id===study.grade));grades.append(b);
    }
    const g=gradeFor(study.grade);$("[data-ee-recommend]").hidden=!g;
    if(g){
      $("[data-ee-study-heading]").textContent=g.title+"のおすすめ探検";
      $("[data-ee-study-description]").textContent=g.description;
    }
    renderStudyCards(state(),true);
    const source=$("[data-ee-study-source]");source.replaceChildren(document.createTextNode("小3〜6の関連内容の参考："),link("文部科学省 小学校学習指導要領解説（平成29年告示）社会編 p.29–30","https://www.mext.go.jp/content/20230308-mxt_kyoiku02-100002607_003.pdf#page=33"));
    $("[data-ee-study-save]").textContent=studySaved?"学年と前回選んだ探検だけ、この端末に保存します。":"この端末では設定を保存できません。";
    $('[data-ee="study-clear"]').disabled=!g;
    studyEntry();readyKey="";syncAvailability();
  }
  function showStudy(on){
    stopDistrictSound();studying=on;scenicOpen=false;collectionOpen=false;clearAlbum();$("[data-ee-collection]").hidden=true;$("[data-ee-collection-grid]").replaceChildren();syncParkArt();$("[data-ee-scenic]").hidden=true;$("[data-ee-scenic-grid]").replaceChildren();for(const s of [".ee-hero",".ee-theme-hub",".ee-journey",".ee-park-map",".ee-attractions",".ee-footer"])$(s).hidden=on;
    $("[data-ee-study]").hidden=!on;
    dlg.setAttribute("aria-labelledby",on?"ee-study-title":"ee-title");
    if(on){clearHomeMedia();renderStudy();}else{$("[data-ee-study-cards]").replaceChildren();studyEntry();renderHome();}
    $(".ee-scroll").scrollTop=0;
    $(on?"#ee-study-title":"#ee-title").focus({preventScroll:true});
  }
  function launchExperience(id,unit=null,options){
    if(!availability(id,state())){readyKey="";syncAvailability();return;}
    const wasStudy=studying,previous=study,intent=unit?studyLaunch(unit):null;
    close();
    try{
      if(api.launch(id,intent?.id===id?intent.options:options)===false){open();if(wasStudy)showStudy(true);$(wasStudy?"[data-ee-learn-ready]":"[data-ee-ready]").textContent="この体験を開始できませんでした。別の体験を選んでね。";return;}
      if(unit){study=normalizeStudy({grade:previous.grade,last:unit});persistStudy();}
    }catch(err){api.failed?.();open();if(wasStudy)showStudy(true);$(wasStudy?"[data-ee-learn-ready]":"[data-ee-ready]").textContent="この体験を開始できませんでした。別の体験も選べます。";}
  }
  function syncAvailability(){
    if(!active)return;const st=state(),fingerprint=[st.ready,st.museum,st.scale,st.expedition,st.cinema,st.mapStatus,st.discovery,st.discoveryCount].join("/");
    if(readyKey===fingerprint)return;
    readyKey=fingerprint;syncPassportOverview(st);
    if(studying)renderStudyCards(st);
    $('[data-ee="immersive-launch"]').disabled=!availability("cinema",st);
    for(const b of $$('[data-ee="launch"]')){
      const a=byId(b.dataset.key),info=ATTRACTIONS.find(x=>x.id===b.dataset.key)||PARK_EXTRAS.find(x=>x.id===b.dataset.key),ok=availability(a?.id,st);b.disabled=!ok;
      const c=b.querySelector(".ee-card-cta");if(c)c.textContent=ok?(info?.cta||"体験する")+" →":a?.needsMap?(st.mapStatus==="failed"?"地球儀を準備できません":"地球儀の準備待ち"):"現在利用できません";
    }
    for(const b of $$('[data-ee="theme-launch"]')){
      const id=b.dataset.themeTarget,a=byId(id),ok=availability(id,st);b.disabled=!ok;
      const label=b.querySelector("[data-ee-theme-status]");
      if(label)label.textContent=ok?"体験をはじめる":a?.needsMap?(st.mapStatus==="failed"?"地球儀を準備できません":"地球儀の準備待ち"):"現在利用できません";
    }
    if(homeVisible())renderThemeGate(st);
    for(const b of Array.from(dlg.querySelectorAll('[data-ee="study-start"]'))){const ok=studyAvailable(b.dataset.key,st);b.disabled=!ok;const c=b.querySelector(".ee-study-cta");if(c)c.textContent=ok?"探検をはじめる →":st.mapStatus==="failed"?"地球儀を準備できません":"準備中・別の体験も選べます";}
    const resume=$('[data-ee="study-resume"]');resume.disabled=!studyAvailable(study.last,st);
    $('[data-ee="compare-start"]').disabled=!availability("atlas",st);
    const discoveryCount=Number.isSafeInteger(st.discoveryCount)&&st.discoveryCount>0?st.discoveryCount:0;
    $("[data-ee-discovery-note]").textContent=!st.discovery?"発見シートを準備しています。":discoveryCount?"保存した発見： "+discoveryCount+"件。気づいたことをふり返ろう。":"まだ作っていません（0件）。写真をくらべて気づきを残そう。";
    $("[data-ee-ready]").textContent=st.ready?"空の旅へ出発できます。":st.mapStatus==="failed"?"地球儀を準備できませんでした。写真の観察や比較は楽しめます。":"地球儀を準備中です。写真の観察や比較から始められます。";
    $("[data-ee-learn-ready]").textContent=$("[data-ee-ready]").textContent;
     $("[data-ee-scenic-ready]").textContent=st.ready?"出発できます。":st.mapStatus==="failed"?"地球儀を準備できませんでした。写真や映像の展示は利用できます。":"地球儀を準備中です。展示は先に楽しめます。";
     for(const b of dlg.querySelectorAll('[data-ee="attractions-ride"],[data-ee="attractions-exhibit"]')){
       const action=b.dataset.ee==="attractions-ride"?"ride":"exhibit";b.disabled=!attractionAvailable(scenicRows,b.dataset.key,action,st);
       if(action==="ride")b.textContent=b.disabled?(st.mapStatus==="failed"?"飛行は利用不可":"地球儀の準備待ち"):"ここへ飛ぶ →";
     }
     for(const b of $$('[data-ee="collection-ride"],[data-ee="collection-exhibit"]')){
       const action=b.dataset.ee==="collection-ride"?"ride":"exhibit";b.disabled=!attractionAvailable(scenicRows,b.dataset.key,action,st);
       if(action==="ride")b.textContent=b.disabled?(st.mapStatus==="failed"?"飛行は利用不可":"地球儀の準備待ち"):"ここへ飛ぶ →";
     }
     const legacy=$('[data-ee="collection-legacy"]');legacy.disabled=!availability("passport",st);
     $("[data-ee-collection-legacy-note]").textContent=legacy.disabled?"全遺産のパスポートには地球儀の準備が必要です。この12地点のコレクションは先に楽しめます。":"従来のパスポートで全遺産の記録を確認できます。";
     $('[data-ee="attractions-open"]').hidden=!scenicRows.length;
    renderParkMap(st);
    if(st.ready&&poll){clearInterval(poll);poll=0;}
  }

  function syncPassportOverview(st=state()){
    const rows=passportOverview(scenicRows,st);
    for(const row of rows){
      const node=$('[data-ee-passport-metric="'+row.id+'"] [data-ee-passport-value]');node.textContent=passportValue(row);
    }
    for(const button of $$('[data-ee="passport-detail"]')){
      button.disabled=button.dataset.recordTarget==="collection"?false:!availability(button.dataset.recordTarget,st);
    }
    $("[data-ee-passport-map-note]").textContent=st.ready?"すべての利用可能な記録画面へ移動できます。":"全遺産・操縦・時代の詳細画面は地球儀の準備後に利用できます。件数はここで確認できます。";
    $("[data-ee-passport-note]").textContent=(st.recordCounts?.discoveryReadOnly?"発見シートの保存先を確認できません。元の記録は変更していません。 ":"")+"文明・建築・文化・保護の記録は、発見シートに取り込んだものだけ件数に含めます。";
  }
  function exportPassportOverview(){
    if(!homeVisible())return;
    const status=$("[data-ee-passport-export-status]");let url;
    try{
      url=URL.createObjectURL(new Blob([passportText(passportOverview(scenicRows,state()))],{type:"text/plain;charset=utf-8"}));
      const a=el("a","");a.href=url;a.download="heritage-passport-summary.txt";document.body.append(a);a.click();a.remove();
      const objectUrl=url;window.setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);status.textContent="件数のまとめの保存を開始しました。";
    }catch(e){if(url)URL.revokeObjectURL(url);status.textContent="書き出せませんでした。画面で確認してください。";}
  }
  function syncProgress(){
    const st=state(),p=st.progress||{};syncPassportOverview(st);const counts=Number.isFinite(p.visits)?p.visits:0,done=Number.isFinite(p.completed)?p.completed:0,total=Number.isFinite(p.total)?p.total:16;
    $("[data-ee-rank]").textContent=p.rank||"はじめての旅人";
    $("[data-ee-rank-note]").textContent=p.nextAt!=null?"次のランクまであと "+Math.max(0,p.nextAt-done)+" ミッション":done===total?"全ミッション達成！":"自分のペースで世界を旅しよう";
    $("[data-ee-visits]").textContent=counts.toLocaleString("ja-JP")+"か所";
    $("[data-ee-missions]").textContent=done+" / "+total;
    $("[data-ee-catalog]").textContent=Number(st.catalog||0).toLocaleString("ja-JP");
  }
  function syncImageControl(){const b=$('[data-ee="images"]');b.setAttribute("aria-pressed",String(api.photos()));b.textContent=api.photos()?"画像：ON":"画像：OFF";}
  function syncImages(){
    if(!api.photos())stopHeroPreview();syncImageControl();syncParkArt();
    if(studying)renderStudy();else if(scenicOpen)renderScenic();else if(collectionOpen)renderCollection();else renderHome();
  }
  function backStudy(){
    showStudy(false);const b=$('[data-ee="study-open"]');
    b?.scrollIntoView({block:"nearest",behavior:"instant"});b?.focus({preventScroll:true});
  }
  function close(){
    if(!active)return;active=false;clearAlbum();stopDistrictSound();cancelArtBatch();releaseGateway();releaseParkArt();releaseAllDistrictArt();clearInterval(poll);poll=0;clearHomeMedia();$("[data-ee-study-cards]").replaceChildren();$("[data-ee-scenic-grid]").replaceChildren();$("[data-ee-collection-grid]").replaceChildren();$("[data-ee-map-areas]").replaceChildren();
    if(dlg.open){try{dlg.close();}catch(e){dlg.removeAttribute("open");}}
    if(prior?.isConnected)prior.focus({preventScroll:true});api.onClose?.();
  }
  function open(){
    if(active)return true;
    if(typeof dlg.showModal!=="function")return false;
    prior=document.activeElement;hero=0;active=true;readyKey="";scenicFilter="all";scenicReturn=null;collectionFilter="all";
    try{dlg.showModal();}catch(e){active=false;return false;}
    set(api.session,SEEN,"1");$("[data-ee-pref]").checked=get(api.storage,PREF)==="globe";
    $("[data-ee-pref-note]").textContent="入口は地球儀の「冒険のエントランス」からいつでも開けます。";
    syncImageControl();showStudy(false);syncProgress();syncAvailability();
    $(".ee-scroll").scrollTop=0;$("#ee-title").focus({preventScroll:true});
    const resumeArea=returnThemeId;returnThemeId=null;if(resumeArea)moveToArea(resumeArea);
    if(!state().ready)poll=setInterval(syncAvailability,600);return true;
  }
  function maybeOpen(hash){return shouldOpen({hash,preference:get(api.storage,PREF),seen:get(api.session,SEEN),modalSupported:typeof dlg.showModal==="function"})&&open();}
  dlg.addEventListener("click",e=>{
    if(previewRunning&&!e.target.closest("[data-ee-preview-controls]"))stopHeroPreview("予告編を停止しました。");
    const b=e.target.closest("button[data-ee]");if(!b||b.disabled)return;
    switch(b.dataset.ee){
      case "launch":launchExperience(b.dataset.key,null,b.dataset.key==="cinema"?{immersive:false}:undefined);break;
      case "immersive-launch":launchExperience("cinema",null,{immersive:true});break;
      case "compare-start":launchExperience("atlas",null,{keys:[...COMPARE_KEYS]});break;
      case "theme-jump":{const h=$("#ee-theme-title");h.scrollIntoView({block:"start",behavior:"instant"});h.focus({preventScroll:true});break;}
      case "theme-filter":if(homeVisible())applyThemeFilter(b.dataset.themeId);break;
      case "theme-launch":launchFromArea(b.dataset.themeTarget,b.closest("[data-ee-theme-course]")?.dataset.eeThemeCourse);break;
      case "gate-launch":if(gateRecommendation(themeFilter,state())?.target===b.dataset.key)launchFromArea(b.dataset.key,themeFilter);break;
      case "area-move":if(homeVisible()){const route=themeNeighbors(themeFilter),next=b.dataset.areaDirection==="previous"?route?.previous:b.dataset.areaDirection==="next"?route?.next:null;if(next)moveToArea(next.id);}break;
      case "area-all":if(homeVisible()){applyThemeFilter("all");const h=$("#ee-theme-title");h.scrollIntoView({block:"start",behavior:"instant"});h.focus({preventScroll:true});}break;
      case "area-home":if(homeVisible()){applyThemeFilter("all");$(".ee-scroll").scrollTop=0;$("#ee-title").focus({preventScroll:true});}break;
      case "park-zone":case "zone":{const z=PARK_ZONES.find(z=>z.id===b.dataset.zone);if(z){const h=$("#ee-zone-"+z.id);h?.scrollIntoView({block:"start",behavior:"instant"});h?.focus({preventScroll:true});}break;}
      case "art-enter":enterDistrictWithArt(b.dataset.key);break;
      case "park-installed-load":loadInstalledParkArt();break;
      case "park-compact-load":loadInstalledParkArt("compact");break;
      case "park-art-clear":cancelArtBatch();releaseParkArt();break;
      case "mountain-art-clear":cancelArtBatch();releaseDistrictArt("mountain");break;
      case "water-art-clear":cancelArtBatch();releaseDistrictArt("water");break;
      case "canyon-art-clear":cancelArtBatch();releaseDistrictArt("canyon");break;
      case "stone-art-clear":cancelArtBatch();releaseDistrictArt("stone");break;
      case "passport-jump":if(homeVisible()){const h=$("#ee-passport-overview-title");syncPassportOverview();h.scrollIntoView({block:"start",behavior:"instant"});h.focus({preventScroll:true});}break;
      case "passport-detail":if(homeVisible()){const target=b.dataset.recordTarget;if(target==="collection"){collectionFilter="all";showCollection(true);}else if(["passport","museum","expedition","discovery"].includes(target))launchExperience(target);}break;
      case "passport-export":exportPassportOverview();break;
      case "park-map-jump":{const heading=$("#ee-park-map-title");heading.scrollIntoView({block:"start",behavior:"instant"});heading.focus({preventScroll:true});break;}
      case "collection-open":collectionFilter="all";showCollection(true);break;
      case "collection-back":showCollection(false);break;
      case "album-toggle":if(collectionOpen){albumOpen=!albumOpen;albumNotes=false;$("[data-ee-album-status]").textContent="";renderCollection();if(albumOpen){$("#ee-album-title").scrollIntoView({block:"start",behavior:"instant"});$("#ee-album-title").focus({preventScroll:true});}else $('[data-ee="album-toggle"]').focus({preventScroll:true});}break;
      case "album-notes":if(collectionOpen&&albumOpen){albumNotes=!albumNotes;renderAlbum();readyKey="";syncAvailability();}break;
      case "album-export":saveAlbum();break;
      case "collection-filter":if(collectionOpen&&COLLECTION_FILTERS.some(([k])=>k===b.dataset.key)){collectionFilter=b.dataset.key;renderCollection();$('[data-ee="collection-filter"][data-key="'+collectionFilter+'"]')?.focus({preventScroll:true});}break;
      case "collection-ride":if(collectionOpen)launchScenic(b.dataset.key,"ride");break;
      case "collection-exhibit":if(collectionOpen)launchScenic(b.dataset.key,"exhibit");break;
      case "collection-legacy":if(collectionOpen)launchExperience("passport");break;
      case "certificate-save":saveCollectionCertificate(b.dataset.key);break;
      case "park-chapter":case "park-area":if(ATTRACTION_FILTERS.slice(1).some(([k])=>k===b.dataset.key)){scenicReturn={action:b.dataset.ee,key:b.dataset.key};scenicFilter=b.dataset.key;showScenic(true);}break;
      case "park-site":{const row=scenicRows.find(a=>a.key===b.dataset.key);if(row){scenicReturn={action:"park-site",key:row.key};scenicFilter=row.theme;showScenic(true);const target=Array.from($("[data-ee-scenic-grid]").querySelectorAll("[data-scenic-key]")).find(n=>n.dataset.scenicKey===row.key);const heading=target?.querySelector("h2");heading?.scrollIntoView({block:"start",behavior:"instant"});heading?.focus({preventScroll:true});}break;}
      case "park-next":{const next=nextScenic(scenicRows,state());if(next)launchScenic(next.key,next.action);break;}
      case "attractions-open":scenicReturn=null;showScenic(true);break;
       case "attractions-back":backScenic();break;
       case "district-sound":toggleDistrictSound();break;
       case "story-next":if(scenicOpen&&PARK_STORY_CHAPTERS.some(c=>c.theme===b.dataset.key)){stopDistrictSound();scenicFilter=b.dataset.key;renderScenic();$("#ee-scenic-title").scrollIntoView({block:"start",behavior:"instant"});$("#ee-scenic-title").focus({preventScroll:true});}break;
       case "attractions-filter":if(scenicOpen&&ATTRACTION_FILTERS.some(([k])=>k===b.dataset.key)){if(scenicFilter!==b.dataset.key)stopDistrictSound();scenicFilter=b.dataset.key;renderScenic();$('[data-ee="attractions-filter"][data-key="'+scenicFilter+'"]')?.focus({preventScroll:true});}break;
       case "attractions-ride":if(scenicOpen)launchScenic(b.dataset.key,"ride");break;
       case "attractions-exhibit":if(scenicOpen)launchScenic(b.dataset.key,"exhibit");break;
       case "study-open":showStudy(true);break;
      case "study-back":backStudy();break;
      case "study-grade":if(gradeFor(b.dataset.key)){study=normalizeStudy({grade:b.dataset.key,last:study.grade===b.dataset.key?study.last:null});persistStudy();renderStudy();const heading=$("[data-ee-study-heading]");heading.scrollIntoView({block:"start",behavior:"instant"});heading.focus({preventScroll:true});}break;
      case "study-start":{const u=studyFor(b.dataset.key);if(u&&studyUnits(study.grade).some(x=>x.id===u.id))launchExperience(u.target,u.id);break;}
      case "study-resume":{const u=studyFor(study.last);if(u)launchExperience(u.target,u.id);break;}
      case "study-clear":study=normalizeStudy(null);persistStudy();renderStudy();$("#ee-study-title").focus();break;
      case "images":stopDistrictSound();api.setPhotos(!api.photos());syncImages();break;
      case "prev":selectHero(nextHero(hero,-1,heroes.length));break;
      case "next":selectHero(nextHero(hero,1,heroes.length));break;
      case "hero-scene":selectHero(Number(b.dataset.sceneIndex));break;
      case "preview-toggle":if(previewRunning)stopHeroPreview("写真予告編を停止しました。");else startHeroPreview();break;
    }
  });
  $("[data-ee-park-art-batch]").addEventListener("change",e=>{const files=Array.from(e.target.files||[]);if(files.length)loadParkArtBatch(files);});
  $("[data-ee-park-art-file]").addEventListener("change",e=>{const file=e.target.files?.[0];if(file){cancelArtBatch();loadParkArt(file);}});
  for(const theme of Object.keys(PARK_DISTRICT_DRAFTS))$("[data-ee-"+theme+"-art-file]").addEventListener("change",e=>{const file=e.target.files?.[0];if(file){cancelArtBatch();loadDistrictArt(theme,file);}});
  $("[data-ee-pref]").addEventListener("change",e=>{const ok=set(api.storage,PREF,e.target.checked?"globe":"entrance");$("[data-ee-pref-note]").textContent=ok?"設定をこの端末に保存しました。入口はいつでも開けます。":"この端末では次回の設定を保存できません。";});
  dlg.addEventListener("cancel",e=>{e.preventDefault();if(scenicOpen)backScenic();else if(collectionOpen)showCollection(false);else if(studying)backStudy();else close();});
  dlg.addEventListener("close",()=>{if(active&&!dlg.open)close();});
  function hidePrivateAlbumNotes(){
    if(!active||!collectionOpen||!albumOpen||!albumNotes)return;
    albumNotes=false;
    for(const note of dlg.querySelectorAll(".ee-album-note"))note.remove();
    const b=$('[data-ee="album-notes"]');b.setAttribute("aria-pressed","false");b.textContent="観察メモを表示する";
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden){stopHeroPreview();stopDistrictSound();hidePrivateAlbumNotes();}else if(homeVisible())updatePreviewControls();});
  window.addEventListener("pagehide",()=>{stopHeroPreview();stopDistrictSound();hidePrivateAlbumNotes();});
  motionQuery?.addEventListener?.("change",()=>{if(motionQuery.matches)stopHeroPreview();else if(homeVisible()){stopHeroPreview();updatePreviewControls();}});
  dlg.addEventListener("focusin",e=>{if(previewRunning&&!e.target.closest("[data-ee-preview-controls]"))stopHeroPreview("予告編を停止しました。");});
  dlg.addEventListener("keydown",e=>e.stopPropagation());
  return {open,close,maybeOpen,active:()=>active};
 }
 return {VERSION,HERO_KEYS,HERO_STORIES,HERO_PREVIEW_MS,heroSequence,previewNext,previewAllowed,ATTRACTIONS,CINEMA_ENTRY,FILM_GALLERY_ENTRY,HISTORY_GALLERY_ENTRY,ATLAS_ENTRY,GALLERY_ENTRY,GEOLOGY_ENTRY,DISCOVERY_ENTRY,COMPARE_KEYS,TOUR_ENTRY,PARK_ZONES,PARK_EXTRAS,parkCards,ROUTE_ENTRIES,STORY_ENTRIES,STUDY_KEY,GRADES,STUDY_UNITS,normalizeStudy,readStudy,studyUnits,studyAvailable,recommendStudy,studyLaunch,PREF,SEEN,shouldOpen,availability,safeScene,THEME_GATES,themeGate,themeNeighbors,gateRecommendation,ATTRACTION_FILTERS,attractionCatalog,attractionAvailable,PASSPORT_FIELDS,passportOverview,passportValue,passportText,scenicProgress,nextScenic,COLLECTION_FILTERS,scenicCollection,travelAlbum,albumDate,albumSummary,COLLECTION_AWARD_THEMES,COLLECTION_CERTIFICATES,collectionAwards,drawCollectionCertificate,PARK_STORY_CHAPTERS,parkStoryProgress,PARK_ART_DRAFT,PARK_MOUNTAIN_DRAFT,PARK_WATER_DRAFT,PARK_CANYON_DRAFT,PARK_STONE_DRAFT,PARK_DISTRICT_DRAFTS,PARK_ART_SLOTS,PARK_COMPACT_SLOTS,planParkArtBatch,parkPreviewAllowed,parkArtMatches,readInstalledParkArt,DISTRICT_ATMOSPHERES,DISTRICT_SOUND_SECONDS,districtSoundSamples,makeDistrictSound,nextHero,mount};
})();if(typeof module==='object'&&module.exports)module.exports=m;else root.EarthEntrance=m;})(typeof window!=='undefined'?window:globalThis);
