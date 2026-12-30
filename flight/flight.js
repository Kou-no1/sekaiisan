/* Earth Flight 1.26.0 — original Manabitane experience. */
(function(root){
  const lib=(function flightModule(){
  "use strict";
  const VERSION="1.26.0";
  // Six seconds at the summit before photos or film cover the map.
  function fujiTilt(t){
    const u=Math.min(1,Math.max(0,t));
    return 1-Math.pow(1-u,Math.log(10/33)/Math.log(.5));
  }
  // Pilot distances describe the representative heritage point, not the whole protected area.
  const PILOT_EARTH_KM=6371;
  const radians=n=>n*Math.PI/180,degrees=n=>n*180/Math.PI;
  const wrapLng=n=>((n+180)%360+360)%360-180;
  const normHeading=n=>((n%360)+360)%360;
  function pilotDestination(lat,lng,bearing,km){
    const a=radians(lat),b=radians(lng),t=radians(bearing),d=km/PILOT_EARTH_KM;
    const y=Math.asin(Math.max(-1,Math.min(1,Math.sin(a)*Math.cos(d)+Math.cos(a)*Math.sin(d)*Math.cos(t))));
    const x=b+Math.atan2(Math.sin(t)*Math.sin(d)*Math.cos(a),Math.cos(d)-Math.sin(a)*Math.sin(y));
    return {lat:Math.max(-84,Math.min(84,degrees(y))),lng:wrapLng(degrees(x))};
  }
  function pilotDistance(a,b){
    const dlat=radians(b.lat-a.lat),dlng=radians(wrapLng(b.lng-a.lng));
    const h=Math.sin(dlat/2)**2+Math.cos(radians(a.lat))*Math.cos(radians(b.lat))*Math.sin(dlng/2)**2;
    return 2*PILOT_EARTH_KM*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
  }
  function pilotBearing(a,b){
    const x=radians(a.lat),y=radians(b.lat),d=radians(wrapLng(b.lng-a.lng));
    return normHeading(degrees(Math.atan2(Math.sin(d)*Math.cos(y),Math.cos(x)*Math.sin(y)-Math.sin(x)*Math.cos(y)*Math.cos(d))));
  }
  function pilotRadius(site){return site.type==="c"?0.8:3;}
  function pilotLimit(photo){return photo?15:8;}
  function pilotInitial(site,photo){
    const radius=pilotRadius(site),origin=pilotDestination(site.lat,site.lng,225,radius*6);
    return {...origin,heading:pilotBearing(origin,site),zoom:Math.min(pilotLimit(photo),site.type==="c"?12:10),speed:1,look:true};
  }
  function pilotStep(state,action,site,photo){
    const n={...state},r=pilotRadius(site),factor=[.23,.45,.75][Math.max(0,Math.min(2,state.speed))]||.45;
    if(action==="left"||action==="right")n.heading=normHeading(state.heading+(action==="left"?-1:1)*15);
    if(action==="in"||action==="out")n.zoom=Math.max(5,Math.min(pilotLimit(photo),state.zoom+(action==="in"?.35:-.35)));
    if(action==="forward"||action==="back"){
      const scale=Math.max(.25,Math.min(2,Math.pow(2,(site.type==="c"?12:10)-state.zoom)/2+.5));
      Object.assign(n,pilotDestination(state.lat,state.lng,state.heading+(action==="back"?180:0),r*factor*scale));
    }
    return n;
  }
  function pilotArrived(state,site){return !!state&&pilotDistance(state,site)<=pilotRadius(site);}
  function readPilotStamps(storage,sites){
    const known=new Set(sites.map(s=>s.key));
    try{const v=JSON.parse(storage.getItem("sekaiisan-pilot-stamps-v1")||"{}");return Object.fromEntries(Object.entries(v||{}).filter(([k,d])=>known.has(k)&&typeof d==="string"&&Number.isFinite(Date.parse(d))));}catch(e){return {};}
  }
  function pilotDirection(heading,target){return ((target-heading+540)%360)-180;}
  function compassName(h){return ["北","北東","東","南東","南","南西","西","北西"][Math.round(normHeading(h)/45)%8];}
  // Art is only presented as available when its image has actually loaded.
  const RECONSTRUCTIONS=Object.freeze({
  "w-86": {
    "src": "flight/assets/reconstructions/w-86-v116.webp",
    "title": "クフ王の大ピラミッド",
    "alt": "白い石灰岩でおおわれた大ピラミッドを想像した教材用イラスト",
    "width": 1536,
    "height": 1024,
    "credit": "まなびたね / GPT Images",
    "sha256": "d1045ca50689a6f6331e88aff4dbc4896b9d2aa3f6076a0a75e8146ab32d10af",
    "notes": "白い石灰岩の外装は史料に基づきます。入口の位置、周囲の川と景観、石の細部、光は推定・演出で、史実の証拠ではありません。建築細部の監修前の教材用試作です。",
    "reference": "https://egymonuments.gov.eg/monuments/the-great-pyramid/"
  }
});
  function reconstructionFor(key,enabled=true){return enabled&&Object.hasOwn(RECONSTRUCTIONS,key)?RECONSTRUCTIONS[key]:null;}
  function validLocalArt(file){return !!file&&["image/jpeg","image/png","image/webp"].includes(file.type)&&Number.isFinite(file.size)&&file.size>0&&file.size<=12*1024*1024;}
  // Original Earth Flight theme; no third-party music or downloaded audio.
  const SCORE=Object.freeze({
    cross:{bpm:84,chords:[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,62]],motif:[[67,69,72,76],[76,74,72,69],[65,69,72,74],[67,71,74,72]],wind:.11,energy:1},
    approach:{bpm:92,chords:[[48,55,60,64],[43,50,55,59],[45,52,57,60],[41,48,53,60]],motif:[[72,76,79,76],[74,79,83,79],[76,81,84,81],[77,81,84,79]],wind:.07,energy:1.12},
    view:{bpm:72,chords:[[48,55,60,64],[47,55,59,62],[45,52,57,60],[41,48,53,60]],motif:[[76,null,74,72],[71,null,74,79],[76,null,72,69],[72,null,69,65]],wind:.035,energy:.72},
    night:{bpm:68,chords:[[45,52,57,60],[41,48,53,57],[48,55,60,64],[43,50,55,62]],motif:[[76,null,72,null],[72,null,69,null],[79,null,76,null],[74,null,67,null]],wind:.02,energy:.58}
  });
  // Original synthetic sound textures; no field recordings or imitation of local music.
  const SOUND_SCENES=Object.freeze({
    mountain:Object.freeze({label:"山岳の風",cutoff:580,wind:.052,bell:1.05}),
    water:Object.freeze({label:"水の広がり",cutoff:1550,wind:.075,bell:.85}),
    canyon:Object.freeze({label:"峡谷の風",cutoff:320,wind:.065,bell:.7}),
    stone:Object.freeze({label:"静かな空間",cutoff:760,wind:.018,bell:.9}),
    default:Object.freeze({label:"空の旅",cutoff:450,wind:.035,bell:1})
  });
  function soundScene(site,night=false){
    const theme=attractionFor(site,night)?.theme;
    return theme&&Object.hasOwn(SOUND_SCENES,theme)?theme:"default";
  }
  function soundTexture(phase,scene="default"){
    const texture=SOUND_SCENES[Object.hasOwn(SOUND_SCENES,scene)?scene:"default"];
    const score=SCORE[Object.hasOwn(SCORE,phase)?phase:"cross"];
    if(phase==="view")return {label:texture.label,cutoff:texture.cutoff,wind:texture.wind,bell:texture.bell};
    if(phase==="approach")return {label:texture.label,cutoff:(texture.cutoff+450)/2,wind:(texture.wind+score.wind)/2,bell:(texture.bell+1)/2};
    return {label:phase==="night"?"夜の旅":"空の旅",cutoff:450,wind:score.wind,bell:1};
  }
  function scorePlan(stage,bar,scene="default"){
    const theme=Object.hasOwn(SCORE,stage)?SCORE[stage]:SCORE.cross,i=((Math.trunc(bar||0)%4)+4)%4,beat=60/theme.bpm,notes=[],texture=soundTexture(stage,scene);
    const add=(midi,offset,beats,velocity,kind)=>notes.push({midi,offset:offset*beat,duration:beats*beat,velocity:velocity*theme.energy*(kind==="bell"?texture.bell:1),kind});
    theme.chords[i].forEach((midi,j)=>add(midi,0,4.1,j===0?.19:.11,"pad"));
    theme.motif[i].forEach((midi,j)=>{if(midi!==null)add(midi,j,stage==="approach"?1.3:1.8,.15,"bell");});
    if(stage==="cross"||stage==="approach"){
      for(let j=0;j<8;j++)add(theme.chords[i][j%4]+12,j*.5,.62,j%2===0?.075:.045,"pluck");
    }
    return {seconds:4*beat,wind:texture.wind,notes};
  }
  const TIME=Object.freeze({
  "w-86": {
    "title": "ギザのピラミッド",
    "era": "紀元前26世紀ごろ",
    "period": "古代エジプト・古王国時代",
    "then": "クフ王の大ピラミッドがつくられた時代へ。完成した大ピラミッドは、表面がなめらかな白い石灰岩でおおわれていました。",
    "facts": [
      "クフ王の墓としてつくられた大ピラミッド。もとの高さは146.5 m。",
      "外側にはきめの細かい石灰岩が使われ、表面を平らに整えていた。"
    ],
    "unknown": "巨大な石をどのように運び、どんな方法で積み上げたのか。建設の細かな手順にはまだ研究が続いているよ。",
    "compare": "現在の段々に見える石の面と、昔はなめらかな外装があったことを比べよう。古い写真でも、建造時の外装がすべて残っているわけではないよ。",
    "archive": {
      "title": "南西から見たピラミッド",
      "date": "1857年",
      "author": "Francis Frith / Rijksmuseum",
      "license": "CC0 1.0",
      "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
      "alt": "1857年に南西から撮影されたギザのピラミッド",
      "source": "https://commons.wikimedia.org/wiki/File:The_pyramids_of_El_Geezeh._From_the_South-west%2C_RP-F-F25403-L.jpg",
      "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6e/The_pyramids_of_El_Geezeh._From_the_South-west%2C_RP-F-F25403-L.jpg/1280px-The_pyramids_of_El_Geezeh._From_the_South-west%2C_RP-F-F25403-L.jpg"
    },
    "sources": [
      [
        "エジプト観光・考古省：大ピラミッド",
        "https://egymonuments.gov.eg/monuments/the-great-pyramid/"
      ],
      [
        "スコットランド国立博物館：外装石",
        "https://www.nms.ac.uk/discover-catalogue/casing-stone-from-the-great-pyramid-of-giza"
      ],
      [
        "UNESCO：世界遺産の説明",
        "https://whc.unesco.org/en/list/86/"
      ]
    ],
    "question": "つくられたころの大ピラミッドの表面は、どんな姿だった？",
    "choices": [
      "木の板でおおわれていた",
      "なめらかな白い石灰岩でおおわれていた",
      "ガラスの板がはられていた"
    ],
    "correct": 1,
    "explain": "白い石灰岩の外装石が表面をおおっていたことがわかっているよ。"
  },
  "w-668": {
    "title": "アンコール・ワット",
    "era": "12世紀前半",
    "period": "クメール王国",
    "then": "スーリヤヴァルマン2世の時代へ。大きな寺院が建てられ、広い水路と石造りの建物が整えられました。",
    "facts": [
      "12世紀、スーリヤヴァルマン2世の治世に建てられた。",
      "もとはヴィシュヌ神と結びつくヒンドゥー教の寺院で、その後、仏教の信仰の場にもなった。"
    ],
    "unknown": "建造当時の人々の服装、にぎわい、周辺の建物の細部などを一枚の絵として完全に復元することはできない。",
    "compare": "大きな塔や水路を見比べよう。1866年の記録写真も建造された時代から何百年も後のものだよ。",
    "archive": {
      "title": "アンコール・ワットの記録写真",
      "date": "1866年",
      "author": "Émile Gsell",
      "license": "Public domain",
      "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
      "alt": "1866年に撮影されたアンコール・ワット",
      "source": "https://commons.wikimedia.org/wiki/File:Angkor1866.jpg",
      "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Angkor1866.jpg/1280px-Angkor1866.jpg"
    },
    "sources": [
      [
        "APSARA国家機構：アンコール・ワット",
        "https://apsaraauthority.gov.kh/2021/06/14/angkor-wat/"
      ],
      [
        "UNESCO：アンコール",
        "https://whc.unesco.org/en/list/668/"
      ]
    ],
    "question": "アンコール・ワットが建てられたのはいつ？",
    "choices": [
      "20世紀",
      "紀元前3000年ごろ",
      "12世紀"
    ],
    "correct": 2,
    "explain": "クメール王国のスーリヤヴァルマン2世の時代、12世紀に建てられたよ。"
  },
  "w-274": {
    "title": "マチュ・ピチュ",
    "era": "15世紀",
    "period": "インカ帝国",
    "then": "アンデスの山々にインカの人々が築いた場所へ。急な山の斜面を利用して、石の建物や段々畑がつくられました。",
    "facts": [
      "15世紀に建設された、アンデスの高い山の中にある遺跡。",
      "石造りの建物や農耕用の段々畑、水を導くしくみが残る。"
    ],
    "unknown": "遺跡全体がどのような目的で使われていたかなど、今もはっきりしていないことがある。",
    "compare": "1912年の写真は調査時に草木を取り除いた後の記録。現在の写真と、石の壁や段々畑を見比べよう。",
    "archive": {
      "title": "調査時のマチュ・ピチュ",
      "date": "1912年",
      "author": "Hiram Bingham III / National Geographic (1913)",
      "license": "Public domain (US)",
      "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
      "alt": "1912年の調査時に撮影されたマチュ・ピチュ",
      "source": "https://commons.wikimedia.org/wiki/File:Machupicchu_hb10.jpg",
      "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/Machupicchu_hb10.jpg/1280px-Machupicchu_hb10.jpg"
    },
    "sources": [
      [
        "UNESCO：マチュ・ピチュ",
        "https://whc.unesco.org/en/list/274/"
      ]
    ],
    "question": "マチュ・ピチュで、山の斜面を利用して作られたものは？",
    "choices": [
      "石の壁で支えた段々畑",
      "地下鉄",
      "氷で作った道路"
    ],
    "correct": 0,
    "explain": "急な斜面を段々に整え、土地を利用する工夫があったんだね。"
  },
  "himeji": {
    "title": "姫路城",
    "era": "17世紀初め",
    "period": "江戸時代の始まり",
    "then": "大きく改修されたばかりの姫路城へ。白い壁と何層にも重なる屋根があり、城を守るための道や門にも工夫がありました。",
    "facts": [
      "現在に残る城の主な建物は17世紀初めの日本の城づくりを伝える。",
      "白いしっくいの壁、石垣、門や曲がりくねった通路が特徴。"
    ],
    "unknown": "城下町に暮らす人の一日や、各建物の当時の細かな使われ方は資料によってわかる範囲が異なる。",
    "compare": "明治初期ごろの見取り図は、江戸時代初めの写真ではないよ。城の建物、堀、入り組んだ道を現在の写真や地図と比べてみよう。",
    "archive": {
      "title": "姫路城内の見取り図",
      "date": "1870年ごろ",
      "author": "作者不詳 / Wikimedia Commons",
      "license": "Public Domain Mark 1.0",
      "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
      "alt": "明治初期ごろに描かれた姫路城内の見取り図",
      "source": "https://commons.wikimedia.org/wiki/File:Himeji-Castle-Painting-Early-Meiji-Period.png",
      "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/Himeji-Castle-Painting-Early-Meiji-Period.png/1280px-Himeji-Castle-Painting-Early-Meiji-Period.png"
    },
    "sources": [
      [
        "UNESCO：姫路城",
        "https://whc.unesco.org/ja/list/661/"
      ]
    ],
    "question": "姫路城で城を守るために工夫されたものは？",
    "choices": [
      "海底トンネル",
      "門や曲がりくねった通路",
      "飛行機の滑走路"
    ],
    "correct": 1,
    "explain": "門・石垣・曲がりくねった通路など、城を守るための工夫が重なっているよ。"
  }
});
  function readTimeStamps(storage){try{const v=JSON.parse(storage.getItem("sekaiisan-time-stamps-v1")||"{}");return Object.fromEntries(Object.entries(v).filter(([k,d])=>Object.hasOwn(TIME,k)&&typeof d==="string"&&Number.isFinite(Date.parse(d))));}catch(e){return {};}}
  function timeCheck(key,answer){const t=TIME[key];return !!(t&&Number.isInteger(answer)&&answer===t.correct);}
  function timeImage(key,tab,enabled){if(!enabled||!Object.hasOwn(TIME,key))return null;if(tab==="archive")return TIME[key].archive;if(tab==="now")return SCENES[key]||null;return null;}
  const SCENES=Object.freeze({
"w-120":{
  "title": "エベレストとクンブ氷河",
  "file": "Mount_Everest_from_Kala_Patthar.jpg",
  "author": "Matheus Hobold Sovernigo",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
  "kind": "現地写真",
  "caption": "山の斜面と氷河を見てみよう。雪や氷が集まって流れる様子を想像してみよう。",
  "spoken": "山の斜面と氷河を見てみよう。雪や氷が集まって流れる様子を想像してみよう。",
  "position": "50% 46%",
  "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Mount_Everest_from_Kala_Patthar.jpg/1280px-Mount_Everest_from_Kala_Patthar.jpg",
  "source": "https://commons.wikimedia.org/wiki/File:Mount_Everest_from_Kala_Patthar.jpg"
},
"w-308":{
  "title": "ヨセミテ渓谷",
  "file": "Yosemite_Valley_from_Tunnel.jpg",
  "author": "Williamgayde",
  "license": "CC BY-SA 4.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
  "kind": "現地写真",
  "caption": "谷を囲む大きな岩壁と滝を探そう。氷河などのはたらきで形づくられた谷の広がりに注目しよう。",
  "spoken": "谷を囲む大きな岩壁と滝を探そう。氷河などのはたらきで形づくられた谷の広がりに注目しよう。",
  "position": "50% 50%",
  "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Yosemite_Valley_from_Tunnel.jpg/1280px-Yosemite_Valley_from_Tunnel.jpg",
  "source": "https://commons.wikimedia.org/wiki/File:Yosemite_Valley_from_Tunnel.jpg"
},
"w-252":{
  "title": "タージ・マハル",
  "file": "Taj_Mahal,_19_May_2012.jpg",
  "author": "Nitish kumar",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
  "kind": "現地写真",
  "caption": "白い建物と庭園を見てみよう。中心線の左右にある塔や建物の配置を比べよう。",
  "spoken": "白い建物と庭園を見てみよう。中心線の左右にある塔や建物の配置を比べよう。",
  "position": "50% 45%",
  "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Taj_Mahal%2C_19_May_2012.jpg/1280px-Taj_Mahal%2C_19_May_2012.jpg",
  "source": "https://commons.wikimedia.org/wiki/File:Taj_Mahal%2C_19_May_2012.jpg"
},
  "fuji": {
    "title": "富士山",
    "file": "Mount_Fuji_from_a_JAL_flight.jpg",
    "author": "Manish Prabhune",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
    "kind": "空撮写真",
    "caption": "雪におおわれた山頂から、裾野へと広がる美しい形を見てみよう。",
    "spoken": "ふじさん。ゆきにおおわれた山頂から、すそのへと広がる美しい形を見てみよう。",
    "position": "50% 48%",
    "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Mount_Fuji_from_a_JAL_flight.jpg/1280px-Mount_Fuji_from_a_JAL_flight.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Mount_Fuji_from_a_JAL_flight.jpg"
  },
  "w-438": {
    "title": "万里の長城",
    "file": "Great_wall_in_China.jpg",
    "author": "黃景淵",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "kind": "現地写真",
    "caption": "山の尾根にそって、長い城壁が続いています。どんな地形を利用しているかな？",
    "spoken": "ばんりのちょうじょう。山の尾根にそって、長い城壁が続いています。どんな地形を利用しているかな？",
    "position": "50% 50%",
    "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/Great_wall_in_China.jpg/1280px-Great_wall_in_China.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Great_wall_in_China.jpg"
  },
  "w-668": {
    "title": "アンコール・ワット",
    "file": "Angkor_Wat_aerial_view.jpg",
    "author": "Steve Jurvetson",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
    "kind": "空撮写真",
    "caption": "森の中に現れた大きな寺院。建物を囲む水路と、左右の形に注目しよう。",
    "spoken": "アンコールワット。森の中に現れた大きな寺院。建物を囲む水路と、左右の形に注目しよう。",
    "position": "50% 43%",
    "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Angkor_Wat_aerial_view.jpg/1280px-Angkor_Wat_aerial_view.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Angkor_Wat_aerial_view.jpg"
  },
  "w-86": {
    "title": "ギザのピラミッド",
    "file": "Giza-pyramids.JPG",
    "author": "Robster1983",
    "license": "CC0 1.0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
    "kind": "空撮写真",
    "caption": "砂漠と町の境に巨大なピラミッドが並びます。三角形の面と影を見てみよう。",
    "spoken": "ギザのピラミッド。砂漠と町の境に巨大なピラミッドが並びます。三角形の面と影を見てみよう。",
    "position": "50% 58%",
    "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/Giza-pyramids.JPG/1280px-Giza-pyramids.JPG",
    "source": "https://commons.wikimedia.org/wiki/File:Giza-pyramids.JPG"
  },
  "w-75": {
    "title": "グランドキャニオン",
    "file": "Over_the_Grand_Canyon.jpg",
    "author": "brewbooks",
    "license": "CC BY-SA 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0/",
    "kind": "空撮写真",
    "caption": "大地を深く刻む谷。長い年月をかけて川などがけずった岩の層を見てみよう。",
    "spoken": "グランドキャニオン。大地を深く刻む谷。長い年月をかけて川などがけずった岩の層を見てみよう。",
    "position": "55% 40%",
    "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7f/Over_the_Grand_Canyon.jpg/1280px-Over_the_Grand_Canyon.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Over_the_Grand_Canyon.jpg"
  },
  "w-274": {
    "title": "マチュ・ピチュ",
    "file": "Panoramic_view_of_Machu_Picchu.jpg",
    "author": "Alec Gamoff",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0/",
    "kind": "現地写真",
    "caption": "高い山に囲まれたインカの遺跡。石の建物と、段々になった土地に注目しよう。",
    "spoken": "マチュピチュ。高い山に囲まれたインカの遺跡。石の建物と、だんだんになった土地に注目しよう。",
    "position": "50% 50%",
    "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0f/Panoramic_view_of_Machu_Picchu.jpg/1280px-Panoramic_view_of_Machu_Picchu.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Panoramic_view_of_Machu_Picchu.jpg"
  },
  "w-303": {
    "title": "イグアスの滝",
    "file": "1_iguaz_falls_aerial_panorama_rainbow_2014.jpg",
    "author": "Chensiyuan",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
    "kind": "空撮写真",
    "caption": "たくさんの滝から立ちのぼる水しぶき。光が当たると、虹が見えることもあるよ。",
    "spoken": "イグアスの滝。たくさんの滝から立ちのぼる水しぶき。光が当たると、にじが見えることもあるよ。",
    "position": "50% 50%",
    "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/1_iguaz_falls_aerial_panorama_rainbow_2014.jpg/1280px-1_iguaz_falls_aerial_panorama_rainbow_2014.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:1_iguaz_falls_aerial_panorama_rainbow_2014.jpg"
  },
  "w-154": {
    "title": "グレートバリアリーフ",
    "file": "Great_Barrier_Reef_(aerial_view).JPG",
    "author": "Nerdge",
    "license": "Public domain",
    "licenseUrl": "https://commons.wikimedia.org/wiki/File:Great_Barrier_Reef_(aerial_view).JPG",
    "kind": "空撮写真",
    "caption": "青い海の中に色のちがう場所が見えます。浅い海に広がるサンゴ礁の形をさがそう。",
    "spoken": "グレートバリアリーフ。青い海の中に色のちがう場所が見えます。浅い海に広がるさんごしょうの形をさがそう。",
    "position": "36% 55%",
    "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c8/Great_Barrier_Reef_(aerial_view).JPG/1280px-Great_Barrier_Reef_(aerial_view).JPG",
    "source": "https://commons.wikimedia.org/wiki/File:Great_Barrier_Reef_(aerial_view).JPG"
  },
  "himeji": {
    "title": "姫路城",
    "file": "Himeji_Castle_20260403120700.jpg",
    "author": "Loggieloggie",
    "license": "CC0 1.0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
    "kind": "現地写真",
    "caption": "白い壁と何重にも重なる屋根。城を守る工夫がどこにあるか、考えてみよう。",
    "spoken": "ひめじじょう。白い壁と何重にも重なる屋根。城を守る工夫がどこにあるか、考えてみよう。",
    "position": "54% 45%",
    "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/51/Himeji_Castle_20260403120700.jpg/1280px-Himeji_Castle_20260403120700.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Himeji_Castle_20260403120700.jpg"
  }
});
  const GUIDE=Object.freeze({
  "shiretoko": "海と山が近くにある半島だよ。森と海のつながりを考えてみよう。",
  "shirakami": "広いブナの森が残っています。山の起伏と森の広がりを見てみよう。",
  "shirakawa": "山に囲まれた集落です。雪の多い土地で、屋根の形にはどんな工夫があるかな？",
  "itsukushima": "海に面した神社です。潮の満ち引きで、景色が変わることに注目しよう。",
  "yakushima": "山が高く、雨の多い島です。海岸から山へ、自然がどう変わるか考えよう。",
  "w-120": "ヒマラヤの高い山々が連なる地域です。氷や雪におおわれた地形に注目しよう。",
  "w-308": "氷河などが形づくった谷と、巨大な岩の壁。地形の大きさを感じてみよう。",
  "w-1": "海に浮かぶ火山島の集まりです。島ごとの生き物のちがいを想像してみよう。",
  "w-326": "岩をけずってつくられた建造物が残る遺跡です。周囲の岩山と比べてみよう。",
  "w-252": "白い建物と庭園が美しく配置されています。中心から左右に広がる形に注目しよう。",
  "w-166": "海に面して建つオペラハウスです。帆のような屋根の形を想像してみよう。",
  "w-394": "海辺の潟に発達した町です。水路と建物のつながりを考えてみよう。"
});
  const COVERS=Object.freeze({world:"fuji",japan:"himeji",nature:"w-303",history:"w-86",time:"w-86"});
  function guideFor(site,night=false){if(night)return {caption:"今、この場所は昼かな、夜かな？ 地球の明るい部分と暗い部分を見比べよう。",spoken:"今、この場所は昼かな、夜かな？ 地球の明るい部分と暗い部分を見比べよう。"};const s=SCENES[site.key];const caption=s?.caption||GUIDE[site.key]||"まわりの地形と、世界遺産の場所を見てみよう。旅のあとで図鑑も開いてね。";return {caption,spoken:s?.spoken||caption};}
  function sceneFor(site,night,enabled){return enabled&&!night?SCENES[site.key]||null:null;}
  const ROUTES=[
    {id:"world",no:"01",title:"地球一周の旅",sub:"雲をこえて、世界の絶景へ。",theme:"world",keys:["fuji","w-438","w-668","w-86","w-75","w-274","w-303","w-154"]},
    {id:"japan",no:"02",title:"日本の空の旅",sub:"北の海から南の森まで。",theme:"japan",keys:["shiretoko","shirakami","fuji","shirakawa","himeji","itsukushima","yakushima"]},
    {id:"nature",no:"03",title:"大自然の旅",sub:"山、渓谷、滝、サンゴ礁。",theme:"nature",keys:["w-120","w-75","w-308","w-303","w-1","w-154"]},
    {id:"history",no:"04",title:"文明と歴史の旅",sub:"人が残した歴史を空から。",theme:"history",keys:["w-86","w-326","w-252","w-438","w-668","w-274"]},
    {id:"night",no:"05",title:"昼と夜の地球",sub:"今、太陽が照らしているのは？",theme:"night",night:true,keys:["fuji","w-166","w-252","w-86","w-394","w-75","w-274"]},
    {id:"time",no:"06",title:"時の扉｜タイムトラベル",sub:"写真と歴史資料で、時代をこえる。",theme:"time",timeTravel:true,keys:["w-86","w-668","w-274","himeji"]},
    {id:"free",no:"07",title:"自由飛行",sub:"行きたい場所を、自分で選ぶ。",theme:"free",keys:[]}
  ];
  const STORY_ROUTES=Object.freeze([{"id":"nature-water","title":"水がつくる地球のかたち","sub":"滝・谷・岩壁を見比べ、水と地形のつながりを考える旅。","cover":"w-303","keys":["w-303","w-75","w-308"],"chapters":["第1章｜滝の上と下で、景色はどう違う？","第2章｜谷の深さや岩の層に注目。水が長い時間をかけて地形を変えると、どんな跡が残るかな？","第3章｜岩の壁と谷を見くらべよう。氷河などの働きでできる谷はどんな形かな？"],"reflection":"3つの場所で、水や氷と地形がどのようにつながるか、見つけた証拠を説明しよう。"},{"id":"ancient-builders","title":"石の建物に残る文明のひみつ","sub":"世界の古い建物の形と場所を比べ、昔の人々の工夫を探す。","cover":"w-86","keys":["w-86","w-668","w-274"],"chapters":["第1章｜大きな石の建物。形と表面に注目しよう。","第2章｜寺院の塔や水路の配置を観察しよう。","第3章｜山の斜面と段々になった場所を見くらべ、地形を生かす工夫を探そう。"],"reflection":"石を使った建物に共通する工夫と、土地ごとの違いを一つずつ見つけよう。"},{"id":"japan-land","title":"日本の自然と文化を空から発見","sub":"富士山・姫路城・白川郷で自然と暮らしのつながりを観察。","cover":"himeji","keys":["fuji","himeji","shirakawa"],"chapters":["第1章｜山の輪郭と周りの土地を観察しよう。","第2章｜白い壁と屋根、城がある場所を見よう。","第3章｜地球儀で山あいの集落の位置を調べ、雪や土地に合う暮らしの工夫を想像しよう。"],"reflection":"自然の景色と人がつくった景色の違いを説明し、もっと調べたい日本の遺産を一つ選ぼう。"}].map(s=>Object.freeze({...s,keys:Object.freeze(s.keys),chapters:Object.freeze(s.chapters)})));
  function storyFor(id){return STORY_ROUTES.find(s=>s.id===id)||null;}
  function storyChapter(story,index){return Number.isInteger(index)&&index>=0&&index<(story?.chapters?.length||0)?story.chapters[index]:"";}
  function storyReport(story,stops,visited,notes,reflection=""){
    if(!story||!Array.isArray(stops))return "";
    const cleanNote=v=>typeof v==="string"?v.slice(0,1000).trim():"";
    const lines=["世界遺産ちきゅうぎ｜探検の記録",story.title,""];
    stops.forEach((s,i)=>{
      lines.push("第"+(i+1)+"章　"+s.name,"観賞："+(visited.has(s.key)?"完了":"未完了（途中で次へ進んだ場合も含む）"),storyChapter(story,i),"発見："+(cleanNote(notes?.[i])||"（未記入）"),"");
    });
    lines.push("旅のふり返り",story.reflection,cleanNote(reflection)||"（未記入）","","https://manabitane.jp/sekaiisan/");
    return lines.join("\n");
  }
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const clean=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[\s・･\-－]/g,"");
  const validSite=s=>s&&typeof s.key==="string"&&Number.isFinite(s.lng)&&Number.isFinite(s.lat)&&Math.abs(s.lat)<=90&&Math.abs(s.lng)<=180;
  function routeSites(route,sites){const m=new Map(sites.filter(validSite).map(s=>[s.key,s]));return route.keys.map(k=>m.get(k)).filter(Boolean);}
  function searchSites(sites,q){const v=clean(q);return sites.filter(validSite).filter(s=>!v||clean([s.name,s.country,s.en,s.reading].join(" ")).includes(v));}
  function duration(route, count, gentle=false,extraMs=0){return Math.round((count*(gentle?14.36:29.5)+3+Math.max(0,extraMs)/1000)/60*10)/10;}
  // Map camera styles are illustrative, not actual aerial footage or flight trajectories.
  const CAMERA_PROFILES=Object.freeze({
    fuji:{style:"rise",pitch:42,from:-8,to:10,dx:0,dy:.65,zoom:.12},
    "w-303":{style:"sweep",pitch:38,from:-26,to:27,dx:.9,dy:0,zoom:0},
    "w-308":{style:"rise",pitch:48,from:5,to:-14,dx:.2,dy:.7,zoom:.14},
    "w-86":{style:"orbit",pitch:40,from:-24,to:28,dx:.65,dy:.15,zoom:0},
    "w-274":{style:"reveal",pitch:43,from:18,to:-13,dx:-.75,dy:.35,zoom:-.15},
    himeji:{style:"orbit",pitch:35,from:-19,to:23,dx:.55,dy:.1,zoom:.1},
    "w-120":{style:"ridge",pitch:46,from:-14,to:6,dx:.45,dy:.65,zoom:-.08},
    "w-252":{style:"axial",pitch:28,from:0,to:0,dx:0,dy:.35,zoom:.2},
    "w-438":{style:"ridge",pitch:44,from:22,to:-15,dx:-.85,dy:.35,zoom:-.08},
    "w-668":{style:"axial",pitch:31,from:8,to:0,dx:0,dy:.25,zoom:.12},
    "w-75":{style:"canyon",pitch:47,from:-18,to:16,dx:.6,dy:.3,zoom:-.2},
    "w-154":{style:"reef",pitch:12,from:-9,to:8,dx:.8,dy:.2,zoom:-.24}
  });
  function cameraProfile(site){return site&&Object.hasOwn(CAMERA_PROFILES,site.key)?CAMERA_PROFILES[site.key]:null;}
  // Original exhibition titles and observation cues; no claims about the direction of real footage.
  const ATTRACTIONS=Object.freeze(Object.fromEntries([
    ["fuji","雲の向こうの富士山","山頂から裾野への輪郭","mountain"],
    ["w-303","水しぶきの大パノラマ","滝の幅と水の流れ","water"],
    ["w-308","巨大な岩壁の谷","谷底と岩壁の形","mountain"],
    ["w-86","砂漠の巨大建築","三角形の面と影","stone"],
    ["w-274","山あいの石の街","斜面と段々の土地","stone"],
    ["himeji","白い城のシルエット","屋根と白壁の重なり","stone"],
    ["w-120","氷河と世界の高峰","峰・雪・氷河の位置","mountain"],
    ["w-252","白い建築の対称美","建物・塔・庭園の配置","stone"],
    ["w-438","山の尾根をつなぐ長城","尾根に沿う城壁の形","stone"],
    ["w-668","森と水に囲まれた寺院","塔と水路の配置","stone"],
    ["w-75","大地に刻まれた大峡谷","谷の広がりと岩の層","canyon"],
    ["w-154","青い海のサンゴ礁","海の色とサンゴ礁の形","water"]
  ].map(([key,title,focus,theme])=>[key,Object.freeze({key,title,focus,theme})])));
  function attractionFor(site,night=false){return !night&&site&&Object.hasOwn(ATTRACTIONS,site.key)?ATTRACTIONS[site.key]:null;}
  // Distances follow the registered coordinates along a spherical Earth, not an aircraft route.
  const TOUR_KEY="sekaiisan-my-tour-v1",TOUR_MAX=8;
  function normalizeTour(keys,sites){
    if(!Array.isArray(keys))return [];
    const known=new Set(sites.filter(validSite).map(s=>s.key)),out=[];
    for(const k of keys){if(typeof k==="string"&&known.has(k)&&!out.includes(k))out.push(k);if(out.length===TOUR_MAX)break;}
    return out;
  }
  function readTour(storage,sites){
    try{const data=JSON.parse(storage.getItem(TOUR_KEY)||"null");return data?.version===1?normalizeTour(data.keys,sites):[];}catch(e){return [];}
  }
  function changeTour(keys,key,action,sites){
    const out=normalizeTour(keys,sites),i=out.indexOf(key);
    if(action==="add"){if(i<0&&out.length<TOUR_MAX&&sites.some(s=>validSite(s)&&s.key===key))out.push(key);}
    else if(action==="remove"){if(i>=0)out.splice(i,1);}
    else if(action==="up"||action==="down"){const j=i+(action==="up"?-1:1);if(i>=0&&j>=0&&j<out.length)[out[i],out[j]]=[out[j],out[i]];}
    return out;
  }
  function tourDistance(keys,sites){
    const map=new Map(sites.filter(validSite).map(s=>[s.key,s])),ss=normalizeTour(keys,sites).map(k=>map.get(k));
    return ss.reduce((n,s,i)=>n+(i?pilotDistance(ss[i-1],s):0),0);
  }
  function flightLeg(stops,index){
    const here=stops[index],prev=stops[index-1],next=stops[index+1];
    if(!validSite(here))return null;
    return {previous:validSite(prev)?prev.name:null,next:validSite(next)?next.name:null,
      incomingKm:validSite(prev)?pilotDistance(prev,here):null,outgoingKm:validSite(next)?pilotDistance(here,next):null};
  }
  function legDistanceLabel(km){
    if(!Number.isFinite(km)||km<0)return "";
    return km<1?"1 km未満":"約 "+Math.round(km).toLocaleString("ja-JP")+" km";
  }
  // The featured tour provides the registered clip length plus a bounded buffer allowance.
  // Playback is still best-effort: unavailable clips retain the usual photo/map view.
  function cinemaBudget(clip,full=false){
    if(!clip)return 14000;
    if(!full)return Number.isFinite(clip.viewMs)?clamp(clip.viewMs,14000,30000):14000;
    return Number.isFinite(clip.duration)&&clip.duration>0?clamp(Math.ceil(clip.duration*1000)+6000,14000,40000):14000;
  }
  function cameraPlan(site,photo,night,gentle,globeZoom,viewMs=14000){
    const c=[site.lng,clamp(site.lat,-85,85)];
    const z=night?Math.max(globeZoom+.5,1.3):photo?clamp((site.zoom|| (site.type==="c"?13:10))-.6,5.5,15):6.2;
    const profile=photo&&!gentle&&!night?cameraProfile(site):null;
    const pitch=gentle||night?0:profile?profile.pitch:photo?48:18;
    const drift=gentle||night?0:Math.min(.8,360/Math.pow(2,z)*.35);
    const end=drift?[((c[0]+drift*(profile?.dx??1)+540)%360)-180,clamp(c[1]+drift*(profile?.dy??0),-85,85)]:c;
    const endZoom=clamp(z+(profile?.zoom??0),0,15);
    return [
      {id:"cross",ms:gentle?180:9000,camera:{center:c,zoom:night?z:Math.min(z,5.1),pitch:0,bearing:0},method:"flyTo"},
      {id:"approach",ms:gentle?180:6500,camera:{center:c,zoom:z,pitch,bearing:gentle||night?0:profile?.from??-12},method:"easeTo"},
      {id:"view",ms:Math.max(14000,Math.min(40000,Number(viewMs)||14000)),camera:{center:end,zoom:endZoom,pitch,bearing:gentle||night?0:profile?.to??15},method:"easeTo"}
    ];
  }
  // Curated arrival framing: a short, bounded lead-in around the registered map point.
  // It is a visual composition, not a surveyed route or a reconstructed aerial view.
  const THEATER_LEAD_STRENGTH=Object.freeze({rise:.14,sweep:.20,orbit:.12,reveal:.18,ridge:.16,axial:.12,canyon:.20,reef:.18});
  function theaterLeadIn(site,camera){
    const profile=cameraProfile(site);
    if(!profile||!validSite(site))return camera;
    const strength=THEATER_LEAD_STRENGTH[profile.style]||.14;
    const span=clamp(360/Math.pow(2,camera.zoom)*strength,.12,2.4);
    const length=Math.hypot(profile.dx,profile.dy);
    if(!Number.isFinite(span)||!length)return camera;
    const [lng,lat]=camera.center;
    const leadLng=lng-span*profile.dx/length;
    return {...camera,center:[((leadLng+540)%360+360)%360-180,clamp(lat-span*profile.dy/length,-85,85)],zoom:Math.max(0,camera.zoom-.25)};
  }
  // Theater stages remain an illustrative map transition, never a real flight path.
  function theaterPlan(site,photo,night,gentle,globeZoom,viewMs,origin,enabled=false){
    const plan=cameraPlan(site,photo,night,gentle,globeZoom,viewMs);
    if(!enabled||gentle||night||!origin||!Number.isFinite(origin.lat)||!Number.isFinite(origin.lng))return plan;
    const c=[((origin.lng+540)%360+360)%360-180,clamp(origin.lat,-85,85)];
    const z=Number.isFinite(globeZoom)?clamp(globeZoom,0,5.1):1.5;
    return [{id:"depart",ms:2200,camera:{center:c,zoom:z,pitch:0,bearing:0},method:"easeTo"},{...plan[0],ms:plan[0].ms-2200,camera:theaterLeadIn(site,plan[0].camera)},...plan.slice(1)];
  }
  function phaseForMode(plan,oldId){
    const index=plan.findIndex(p=>p.id===oldId);
    if(index>=0)return index;
    return Math.max(0,plan.findIndex(p=>p.id==="cross"));
  }
  const THEATER_LABELS=Object.freeze({depart:"離陸",cross:"雲の向こうへ",approach:"接近",view:"絶景を観察"});
  function theaterCue(phase,site,index,count){
    const name=site?.name||"目的地";
    const label=THEATER_LABELS[phase]||"";
    if(!label)return null;
    const stage=phase==="depart"?0:phase==="cross"?1:phase==="approach"?2:3;
    return {stage,label,title:phase==="depart"?(index===0?"世界への旅が始まる":"次の景色へ出発"):phase==="cross"?"地球を横断中":phase==="approach"?name+"に近づいています":name+"に到着",caption:(index+1)+" / "+count+" · "+label};
  }
  function parkNextChoices(stops,visited,scenes,time,films,geologyKeys=[]){
    const observed=stops.filter(s=>visited.has(s.key)),out=[];
    // Only offer formation theaters for sites actually observed during this trip.
    const geology=new Set(geologyKeys);
    for(const s of observed.filter(s=>geology.has(s.key))){
      if(out.some(a=>a.key===s.key))continue;
      out.push({id:"geology:"+s.key,kind:"geology",key:s.key,title:"地形形成シアター",description:s.name+"はどうできた？ 4つの場面で大地の変化を探ろう"});
    }
    const history=observed.find(s=>Object.hasOwn(time||{},s.key)),film=observed.find(s=>Object.hasOwn(films||{},s.key));
    if(history)out.push({id:"history:"+history.key,kind:"history",key:history.key,title:"時代をくらべる",description:history.name+"の現在・昔の記録・建造時代を調べる"});
    if(film)out.push({id:"film:"+film.key,kind:"film",key:film.key,title:"実写をもう一度観察",description:film.name+"の映像を自分のペースで見る"});
    const atlasKeys=[...new Set(observed.filter(s=>Object.hasOwn(scenes||{},s.key)).map(s=>s.key))].slice(0,2);
    if(atlasKeys.length)out.push({id:"atlas",kind:"atlas",keys:atlasKeys,title:"高精細図鑑でくらべる",description:atlasKeys.length===2?"今回訪れた2地点を並べ、形・色・地形の違いを探す":"今回の遺産と比べる相手を選び、形・色・地形を調べる"});
    out.push({id:"missions",kind:"missions",title:"探検ミッションを確認",description:"これまでの探検の記録と次の目標を見る"});
    return out;
  }
  // Rebuild provenance from our catalog. Imported references never supply labels or URLs.
  function flightDiscoveryContext(ref,sites,films={}){
    if(!ref||typeof ref!=="object"||Array.isArray(ref)||ref.kind!=="flight"||ref.phase!=="view"||!Array.isArray(ref.keys)||ref.keys.length!==1||typeof ref.keys[0]!=="string"||!["photo","film","map"].includes(ref.media))return null;
    const site=sites.find(s=>validSite(s)&&s.key===ref.keys[0]);if(!site)return null;
    const media=ref.media,material=media==="photo"&&Object.hasOwn(SCENES,site.key)?SCENES[site.key]:media==="film"&&Object.hasOwn(films,site.key)?films[site.key]:null;
    if(media!=="map"&&(!material||!material.source))return null;
    const materials=material?[{label:material.title||site.name,kind:media==="film"?"実写映像（撮影時の記録）":"実写写真（撮影時の記録）",source:material.source,author:material.author,license:material.license,licenseUrl:material.licenseUrl}]:[
      {label:"世界遺産の登録地点データ",kind:"地点情報",source:"https://www.wikidata.org/",license:"CC0"},
      {label:"地図の形",kind:"背景地図",source:"https://www.naturalearthdata.com/",license:"Public domain"}
    ];
    return {ref:{kind:"flight",keys:[site.key],media,phase:"view"},title:site.name+"の景色から発見",prompt:media==="map"?"地球儀で、場所や周りとの位置関係を見つけよう。写真や映像で確かめたいことも書こう。":material.caption||guideFor(site).caption,sites:[{key:site.key,name:site.name,country:site.country||""}],facts:[{label:"記録した資料",value:media==="film"?"実写映像":media==="photo"?"実写写真":"地球儀の登録地点"}],materials,caution:media==="map"?"地球儀の場所を見た記録です。写真・映像の観賞完了や実際の飛行経路を示すものではありません。背景の航空・衛星画像の出典は地球儀画面のクレジットで確認してね。":"撮影時の景色をもとにした記録です。今の現地の様子や、同じ時代の景色とは限りません。書き込んでも訪問・観察スタンプは増えません。"};
  }
  function readPassport(storage,sites){
    const known=new Set(sites.map(s=>s.key));
    try{
      const p=JSON.parse(storage.getItem("sekaiisan-earth-flight-v1")||"{}");
      return {visits:Object.fromEntries(Object.entries(p.visits||{}).filter(([k,v])=>known.has(k)&&v&&typeof v.date==="string").map(([k,v])=>[k,{date:v.date}])),completed:Object.fromEntries(Object.entries(p.completed||{}).filter(([k,v])=>ROUTES.some(r=>r.id===k&&k!=="free")&&Number.isInteger(v)&&v>0))};
    }catch(e){return {visits:{},completed:{}};}
  }
  function makeSound(env=typeof window!=="undefined"?window:null){
    let ctx=null,master=null,windGain=null,noise=null,noiseFilter=null,timer=0,active=false,stage="cross",scene="default",bar=0,next=0,ducked=false;
    const voices=new Set();
    const clock=()=>ctx?.currentTime||0;
    function level(){if(master&&ctx)master.gain.setTargetAtTime(active?(ducked?.095:.27):0,clock(),.14);}
    function arm(){
      try{
        if(!env)return false;
        if(!ctx){
          const A=env.AudioContext||env.webkitAudioContext;if(!A)return false;
          ctx=new A();master=ctx.createGain();master.gain.value=0;
          const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;limiter.ratio.value=5;master.connect(limiter).connect(ctx.destination);
          windGain=ctx.createGain();windGain.gain.value=0;windGain.connect(master);
          const b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),a=b.getChannelData(0);let prev=0;
          for(let i=0;i<a.length;i++){prev=(prev+(Math.random()-.5)*.06)*.985;a[i]=prev;}
          noise=ctx.createBufferSource();noise.buffer=b;noise.loop=true;
          noiseFilter=ctx.createBiquadFilter();noiseFilter.type="lowpass";noiseFilter.frequency.value=450;noise.connect(noiseFilter).connect(windGain);noise.start();
        }
        if(ctx.state==="suspended")ctx.resume().catch(()=>{});
        return true;
      }catch(e){close();return false;}
    }
    function play(n,start){
      if(!ctx||!master)return;
      const when=start+n.offset,stop=when+n.duration,osc=ctx.createOscillator(),g=ctx.createGain();
      osc.type=n.kind==="pad"?"triangle":"sine";osc.frequency.value=440*Math.pow(2,(n.midi-69)/12);
      const attack=n.kind==="pad"?.45:.025,release=n.kind==="pad"?.5:.15;
      g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(Math.max(.0002,n.velocity),when+Math.min(attack,n.duration*.35));
      g.gain.exponentialRampToValueAtTime(.0001,Math.max(when+.05,stop+release));
      osc.connect(g).connect(master);voices.add(osc);
      osc.onended=()=>{voices.delete(osc);try{osc.disconnect();g.disconnect();}catch(e){}};
      osc.start(when);osc.stop(stop+release+.03);
    }
    function tick(){
      if(!active||!ctx||ctx.state!=="running")return;
      const now=clock();if(next<now-.1)next=now+.05;
      if(next<=now+.25){
        const plan=scorePlan(stage,bar++,scene);
        windGain.gain.setTargetAtTime(plan.wind,next,.35);
        for(const n of plan.notes)play(n,next);
        next+=plan.seconds;
      }
    }
    function start(phase="cross",theme="default"){
      if(!arm())return false;
      stage=Object.hasOwn(SCORE,phase)?phase:"cross";scene=Object.hasOwn(SOUND_SCENES,theme)?theme:"default";
      const texture=soundTexture(stage,scene);
      noiseFilter.frequency.setTargetAtTime(texture.cutoff,clock(),.4);
      windGain.gain.setTargetAtTime(texture.wind,clock(),.4);
      if(!active){active=true;bar=0;next=clock()+.07;level();tick();timer=env.setInterval(tick,90);}
      else level();
      return true;
    }
    function duck(on){ducked=!!on;level();}
    function quiet(){
      if(timer&&env)env.clearInterval(timer);timer=0;active=false;level();
      if(ctx){try{windGain?.gain.setTargetAtTime(0,clock(),.1);}catch(e){}
        for(const o of voices){try{o.stop(clock()+.22);}catch(e){}}
      }
    }
    function close(){
      quiet();if(ctx){const old=ctx;ctx=null;master=null;windGain=null;noise=null;noiseFilter=null;voices.clear();ducked=false;old.close().catch(()=>{});}
    }
    return {arm,start,duck,quiet,close};
  }
  function mount(api){
    const wrap=document.querySelector(".mapwrap"),mapEl=document.getElementById("map"),panel=document.getElementById("panel"),entry=document.getElementById("ef-entry");
    if(!wrap||!mapEl||!panel||!entry)return;
    const sites=api.sites().filter(validSite),byKey=new Map(sites.map(s=>[s.key,s]));
    let passport=readPassport(localStorageSafe(),sites),saved=true,timeStamps=readTimeStamps(localStorageSafe()),timeSaved=true,timeTab="then",timeAnswer=null,timeZoom=false,timeSeen=new Set();
    let map=null,snapshot=null,mode="closed",route=null,stops=[],index=0,phases=[],phaseIndex=0,remaining=0,startedAt=0,timer=0,token=0,paused=false,manualSkip=false,visitedThisTrip=new Set(),lastFocus=null,freeCount=12,fullOwned=false;
    let gentle=matchMedia("(prefers-reduced-motion: reduce)").matches,soundOn=false,terrainOn=false,terrainActive=false,terrainFailed=false,photoOn=true,narrationOn=false;
    let freeStyle="auto",pilotState=null,pilotSite=null,pilotPhoto=false,pilotHold=0,pilotHoldDelay=0,pilotPointer=null,wideView=false,observeOpen=false;
    let tourKeys=readTour(localStorageSafe(),sites),tourSaved=true;
    let immersiveNext=false,immersive=false,immersiveTimer=0,immersiveOwned=false,immersiveEpoch=0;
    let cinema=null,filmQuality=gentle||navigator.connection?.saveData?"off":"standard";
    const cinemaLib=window.EarthCinema;
    function cinemaContext(){return {photos:photoOn,gentle,night:!!route?.night,quality:filmQuality};}
    function cinemaClip(s){return s&&cinemaLib?.filmFor(s.key,cinemaContext());}
    function cinemaView(s){return cinemaBudget(cinemaClip(s),!!route?.fullCinema);}
    function photoSetting(v){
      photoOn=!!v;
      if(!photoOn){
        cinema?.reset();clearScene();resetSceneryReveal();restoreSceneDescription();
        for(const item of images.values()){item.img.onload=item.img.onerror=null;item.img.removeAttribute("src");}
        images.clear();
      }
      syncOptions();
    }
    let pilotStamps=readPilotStamps(localStorageSafe(),sites),pilotSaved=true;
    function persistTour(){try{localStorageSafe().setItem(TOUR_KEY,JSON.stringify({version:1,keys:tourKeys}));tourSaved=true;}catch(e){tourSaved=false;}}
    function persistPilot(){try{localStorageSafe().setItem("sekaiisan-pilot-stamps-v1",JSON.stringify(pilotStamps));pilotSaved=true;}catch(e){pilotSaved=false;}}
    const sound=makeSound();
    let museum=null,expedition=null,entrance=null,discovery=null,expeditionOrigin="";
    function hasStoryNotes(){return Array.from(root.querySelectorAll("[data-ef-story-note],[data-ef-story-reflection]")).some(n=>n.value.trim());}
    function confirmStoryExit(){return !hasStoryNotes()||window.confirm("この画面の探検メモは、移動すると消えます。必要なら先に「探検の記録を書き出す」で保存してね。保存済みの記録は残ります。移動しますか？");}
    function returnToPark(){
      if(!entrance)return false;
      const notes=hasStoryNotes();
      const inTrip=["flying","time","pilot"].includes(mode);
      if(!confirmStoryExit()||(!notes&&inTrip&&!window.confirm("入口へ戻ると、途中の飛行を終了します。保存済みの記録は残ります。戻りますか？")))return false;
      if(close(true)===false)return false;return entrance.open();
    }
    function openExhibit(key=null,tab="now"){if(!museum)return;setFlightSettings(false,true);if(mode==="flying"&&!paused)pause();releasePilot();if(tab==="geology-theater")museum.openFormation(key);else museum.open(key,tab);}
    function openAtlas(keys){if(!museum)return false;if(mode==="flying"&&!paused)pause();releasePilot();museum.openAtlas(keys);return museum.active();}
    function resolveDiscovery(ref){if(ref?.kind==="learning")return window.EarthDiscovery?.learningContext(ref)||null;return ref?.kind==="flight"?flightDiscoveryContext(ref,sites,cinemaLib?.FILMS||{}):window.EarthMuseum?.discoveryContext(ref,sites,SCENES,cinemaLib?.FILMS||{},TIME)||null;}
    function currentDiscoveryRef(){
      if(mode!=="flying"||phases[phaseIndex]?.id!=="view"||!stops[index])return null;
      return {kind:"flight",keys:[stops[index].key],media:root.dataset.scenery||"map",phase:"view"};
    }
    function openDiscovery(ref=null){
      if(!discovery||ref&&!resolveDiscovery(ref))return false;
      if(mode==="flying"&&!paused)pause();releasePilot();
      const opened=discovery.open(ref);if(!opened)api.message("発見シートを開けませんでした。元の展示や記録はそのまま使えます。");return opened;
    }
    function returnToDiscoverySource(ref){
      if(ref.kind==="learning"){const href=window.EarthDiscovery?.learningHref(ref);if(!href)return false;window.open(href,"_blank","noopener,noreferrer");return true;}
      if(ref.kind!=="flight")return museum?.openInquirySource(ref)||false;
      if(JSON.stringify(currentDiscoveryRef())===JSON.stringify(ref)){$('[data-ef="discovery-current"]').focus({preventScroll:true});return true;}
      if(ref.media==="map"){if(close()===false)return false;api.select(ref.keys[0]);return true;}
      if(!museum)return false;openExhibit(ref.keys[0],ref.media==="film"?"film":"now");return museum.active();
    }

    function openExpedition(origin=""){
      if(!expedition)return;
      if(mode==="flying"&&!paused)pause();releasePilot();
      expeditionOrigin=origin;
      if(!expedition.open()){expeditionOrigin="";if(origin==="museum")openExhibit();else api.message("探検ミッションを開けませんでした。");}
    }
    function canExpeditionLaunch(kind){
      if(kind==="observe")return !!museum;
      if(kind==="scale")return !!museum&&!!window.EarthScale;
      return (mode==="closed"?!!api.getMap():!!map&&["lobby","done","passport"].includes(mode));
    }
    function launchExpedition(a){
      if(!canExpeditionLaunch(a.kind))return;
      if(a.kind==="observe"){openExhibit(a.key);return;}
      if(a.kind==="scale"){openExhibit();museum.openScale?.();return;}
      const s=byKey.get(a.key),r=ROUTES.find(r=>r.id===a.key);
      if(a.kind==="route"&&!r||a.kind!=="route"&&!s)return;
      if(mode==="closed")open();if(mode==="closed"||!map)return;
      if(a.kind==="route")start(r,routeSites(r,sites));
      else if(a.kind==="pilot")startPilot(s);
      else if(a.kind==="time")revisitTime(s.key);
      else if(a.kind==="visit")start(ROUTES.find(r=>r.id==="free"),[s]);
    }
    const images=new Map(),localArt=new Map(),artErrors=new Map();
    function discardLocalArt(){for(const url of localArt.values())URL.revokeObjectURL(url);localArt.clear();artErrors.clear();}
    function musicStage(){const phase=phases[phaseIndex]?.id;return route?.night?"night":phase==="depart"?"cross":phase||"view";}
    function musicScene(){return soundScene(stops[index],!!route?.night);}
    function startFlightSound(){return sound.start(musicStage(),musicScene());}
    function previewLocalArt(key,file){
      if(!validLocalArt(file)){artErrors.set(key,"PNG・JPEG・WebPの12MB以下の画像を選んでね。");renderTime();return;}
      const url=URL.createObjectURL(file),image=new Image();
      image.onload=()=>{
        if(mode!=="time"||stops[index]?.key!==key){URL.revokeObjectURL(url);return;}
        const old=localArt.get(key);if(old)URL.revokeObjectURL(old);
        localArt.set(key,url);artErrors.delete(key);renderTime();
      };
      image.onerror=()=>{URL.revokeObjectURL(url);if(mode==="time"&&stops[index]?.key===key){artErrors.set(key,"画像を開けませんでした。");renderTime();}};
      image.src=url;
    }
    function appendReconstruction(main,key){
      const art=reconstructionFor(key,photoOn);
      if(!art)return;
      const local=localArt.get(key),frame=el("figure","ef-reconstruction");
      const badge=el("div","ef-time-tag ef-reconstruction-tag",local?"端末の画像｜内容は未検証":"AI生成の歴史再現イラスト｜実写ではない");
      frame.append(badge);
      const area=el("div","ef-time-image ef-reconstruction-image");
      area.classList.toggle("is-zoomed",timeZoom);
      const img=el("img","");img.alt=local?"端末から選んだ画像":art.alt;img.decoding="async";
      const status=el("p","ef-note","再現画を読み込んでいます…");area.append(status);
      const controls=el("div","ef-time-image-tools"),zoom=button(timeZoom?"元の大きさ":"2倍で見る","time-zoom");
      zoom.setAttribute("aria-pressed",String(timeZoom));zoom.disabled=true;controls.append(zoom);
      if(local)controls.append(button("端末の画像を外す","art-clear",key));
      const note=el("figcaption","ef-reconstruction-note");
      note.append(el("strong","",local?"端末からの試し表示":"再現画を見るときの約束"),el("p","",local?"選んだ画像はこの端末内でだけ表示し、外部には送信しません。教材として使用する前に内容を確認してください。":art.notes),link("外装についての資料",art.reference));
      img.onload=()=>{area.replaceChildren(img);zoom.disabled=false;};
      img.onerror=()=>{status.textContent=local?"端末の画像を開けませんでした。":"再現画の本体は別の試作素材です。未配置の場合も先生用の端末内プレビューで試せます。歴史解説はこのまま読めます。";};
      img.src=local||art.src;
      frame.append(area,controls,note);
      const current=SCENES[key];
      if(current){const compare=el("details","ef-art-compare");compare.append(el("summary","","現在の写真と見くらべる"));const content=el("div","ef-art-compare-content");let loaded=false;compare.addEventListener("toggle",()=>{if(!compare.open||loaded)return;loaded=true;const actual=el("img","");actual.alt=current.title+"の現地写真";actual.loading="lazy";actual.decoding="async";actual.referrerPolicy="no-referrer";actual.onerror=()=>actual.replaceWith(el("p","ef-note","写真を取得できませんでした。原本から確認できます。"));actual.src=current.src;content.append(el("strong","","現在の記録写真（撮影時の風景）"),actual,link(current.author+" / 原本",current.source),link(current.license,current.licenseUrl),el("p","ef-note","再現イラストと比べ、表面の色・石の見え方など、観察できる違いを話し合おう。構図や時代の異なる資料なので、厳密な位置の比較ではありません。"));});compare.append(content);frame.append(compare);}
      const details=el("details","ef-art-import");details.append(el("summary","","先生用｜端末の再現素材を試す"));
      const label=el("label","ef-art-label","画像を選択（外部送信・保存なし）");const input=el("input","");input.type="file";input.accept="image/png,image/jpeg,image/webp";input.setAttribute("aria-label","歴史再現画を端末から選ぶ");input.addEventListener("change",()=>{if(input.files?.[0])previewLocalArt(key,input.files[0]);});label.append(input);details.append(label);
      if(artErrors.has(key)){const e=el("p","ef-note",artErrors.get(key));e.setAttribute("role","status");details.open=true;details.append(e);}
      frame.append(details);main.append(frame);
    }
    let sceneKey="",currentSpeech=null,arrivalRevealed=false;
    function resetSceneryReveal(){
      arrivalRevealed=false;const reveal=$("[data-ef-scenery-reveal]");reveal.hidden=true;
      // A fresh decorative node also restarts the reveal when replay happens in one task.
      reveal.replaceWith(reveal.cloneNode(false));
    }
    // This describes the media actually on screen, independently of the flight clock.
    function syncScenery(){
      const medium=cinema?.active()?"film":sceneKey&&sceneKey===stops[index]?.key&&photoOn?"photo":"map";
      root.dataset.scenery=medium;
      syncObservationView();syncImmersive();
      const viewing=mode==="flying"&&!!route?.theater&&root.dataset.theaterPhase==="view"&&phases[phaseIndex]?.id==="view";
      if(viewing)$("[data-ef-theater-note]").textContent=medium==="film"?"実写映像で景色を観察中":medium==="photo"?"写真で景色を観察中":"地球儀で場所を観察中";
      const reveal=$("[data-ef-scenery-reveal]");
      if(!viewing||medium==="map"||gentle||route?.night||!photoOn){reveal.hidden=true;return;}
      if(!arrivalRevealed&&!paused&&medium!=="map"){arrivalRevealed=true;reveal.hidden=false;}
    }
    function restoreSceneDescription(){
      const s=stops[index];if(mode!=="flying"||phases[phaseIndex]?.id!=="view"||!s)return;
      const o=$("[data-ef-observation]");o.textContent=guideFor(s,!!route.night).caption;o.hidden=false;
      const story=$("[data-ef-story]"),chapter=storyChapter(route.story,index);story.textContent=chapter;story.hidden=!chapter;
      $("[data-ef-medium]").textContent=sceneKey===s.key&&photoOn?SCENES[s.key].kind+"（撮影時の風景・写真の移動演出）":route.night?"現在の昼・夜を地球儀で表示":"地図による飛行";
    }
    function warm(scene){
      if(!scene)return null;
      let item=images.get(scene.src);
      if(item&&!item.failed)return item;
      if(item&&performance.now()-item.failedAt<15000)return item;
      const img=new Image();img.decoding="async";img.referrerPolicy="no-referrer";
      item={img,ready:false,failed:false};images.set(scene.src,item);
      const failed=()=>{if(images.get(scene.src)!==item)return;item.failed=true;item.failedAt=performance.now();};
      const ready=()=>{
        if(images.get(scene.src)!==item||item.failed)return;
        item.ready=img.naturalWidth>0&&img.naturalHeight>0;if(!item.ready){failed();return;}
        const s=stops[index],context={mode,paused,night:!!route?.night,photos:photoOn,phase:phases[phaseIndex]?.id,src:s&&SCENES[s.key]?.src};
        if(window.EarthQuality?.canLateScene(context,scene.src)&&s)showScene(s);
      };
      img.onload=()=>{if(typeof img.decode==="function")img.decode().then(ready,failed);else ready();};img.onerror=failed;img.src=scene.src;
      return item;
    }
    function voice(){try{return window.speechSynthesis?.getVoices().find(v=>v.lang.toLowerCase().startsWith("ja")&&v.localService===true)||null;}catch(e){return null;}}
    function stopNarration(){if(currentSpeech){currentSpeech=null;try{window.speechSynthesis.cancel();}catch(e){}}sound.duck(false);}
    function narrate(site){
      if(!narrationOn||!site)return;
      stopNarration();const v=voice();
      if(!v||!window.SpeechSynthesisUtterance){$("[data-ef-voice-note]").textContent="日本語の端末内音声がないため、字幕で案内します。";return;}
      try{const u=new SpeechSynthesisUtterance(guideFor(site,!!route.night).spoken);u.voice=v;u.lang="ja-JP";u.rate=.94;u.volume=.85;
        u.onend=()=>{if(currentSpeech===u){currentSpeech=null;sound.duck(false);}};u.onerror=()=>{if(currentSpeech===u){currentSpeech=null;sound.duck(false);$("[data-ef-voice-note]").textContent="音声を再生できないため、字幕で案内します。";}};
        currentSpeech=u;sound.duck(true);window.speechSynthesis.speak(u);
      }catch(e){stopNarration();$("[data-ef-voice-note]").textContent="音声を再生できないため、字幕で案内します。";}
    }
    function clearScene(){
      const layer=$("[data-ef-scene]");layer.hidden=true;layer.replaceChildren();delete layer.dataset.cameraStyle;sceneKey="";
      layer.replaceWith(layer.cloneNode(false));
      root.classList.remove("ef-photo-active");root.classList.toggle("ef-scene-paused",paused);$("[data-ef-photo-credit]").hidden=true;
      $("[data-ef-observation]").hidden=true;$("[data-ef-story]").hidden=true;$("[data-ef-voice-note]").textContent="";
      syncScenery();
    }
    function showScene(site){
      const scene=sceneFor(site,!!route.night,photoOn),item=warm(scene);
      if(!scene||!item?.ready||item.failed)return false;
      const layer=$("[data-ef-scene]");
      if(sceneKey!==site.key){
        layer.replaceChildren();const img=item.img;img.alt=scene.title+"の"+scene.kind;img.style.objectPosition=scene.position;layer.dataset.cameraStyle=cameraProfile(site)?.style||"glide";layer.append(img);
        sceneKey=site.key;layer.hidden=false;
        const c=$("[data-ef-photo-credit]");c.replaceChildren();
        const source=el("a","",scene.author+" / "+scene.file.replaceAll("_"," "));source.href=scene.source;source.target="_blank";source.rel="noopener noreferrer";
        const license=el("a","",scene.license);license.href=scene.licenseUrl;license.target="_blank";license.rel="noopener noreferrer";
        c.append(source,document.createTextNode(" · "),license,document.createTextNode(" · 表示範囲・拡大を演出"));c.hidden=false;
      }
      root.classList.add("ef-photo-active");root.classList.remove("ef-scene-paused");
      if(!cinema?.active())$("[data-ef-medium]").textContent=scene.kind+"（撮影時の風景・写真の移動演出）";syncScenery();return true;
    }
    function renderSources(){
      const out=$("[data-ef-source-list]");out.replaceChildren();
      Object.values(SCENES).forEach(s=>{const row=el("article","ef-source");row.append(el("strong","",s.title+"｜"+s.kind),el("span","",s.author+" / "+s.file.replaceAll("_"," ")));
        const a=el("a","","原本・撮影者");a.href=s.source;a.target="_blank";a.rel="noopener noreferrer";
        const b=el("a","",s.license);b.href=s.licenseUrl;b.target="_blank";b.rel="noopener noreferrer";row.append(a,b);out.append(row);});
      Object.values(cinemaLib?.FILMS||{}).forEach(s=>{const row=el("article","ef-source");row.append(el("strong","",s.title+"｜"+s.kind),el("span","",s.author+" · "+s.file.replaceAll("_"," ")),el("span","","無音・冒頭から一部を再生。原映像の色・速度は変更しません。"));row.append(link("映像の原本",s.source),link(s.license,s.licenseUrl));out.append(row);});
    }
    function localStorageSafe(){try{return window.localStorage;}catch(e){return {getItem(){return null;},setItem(){throw e;}};}}
    function persist(){try{localStorageSafe().setItem("sekaiisan-earth-flight-v1",JSON.stringify(passport));saved=true;}catch(e){saved=false;} }
    function persistTime(){try{localStorageSafe().setItem("sekaiisan-time-stamps-v1",JSON.stringify(timeStamps));timeSaved=true;}catch(e){timeSaved=false;}}
    const root=document.createElement("div");root.id="ef-root";root.hidden=true;
    root.innerHTML=`<div class="ef-scene" data-ef-scene hidden></div><div class="ef-film" data-ef-film-layer hidden></div><div class="ef-cloud" aria-hidden="true"></div><div class="ef-theater-sweep" aria-hidden="true" hidden></div><div class="ef-flight-atmosphere" data-ef-flight-atmosphere aria-hidden="true" hidden></div><div class="ef-scenery-reveal" data-ef-scenery-reveal aria-hidden="true" hidden></div><div class="ef-vignette" aria-hidden="true"></div>
    <div class="ef-immersive-surface" hidden><button type="button" data-ef="immersive-menu" aria-label="没入フライトの操作を表示">操作</button><div class="ef-immersive-menu" hidden><button type="button" data-ef="immersive-pause">一時停止</button><button type="button" data-ef="immersive-exit">通常表示へ戻る</button></div><div class="ef-immersive-credit"></div></div><header class="ef-head"><div class="ef-brand"><span class="ef-kicker">MANABITANE · EARTH FLIGHT</span><span class="ef-brand-name">地球の翼</span></div><div class="ef-top-actions"><button type="button" data-ef="park" aria-label="テーマパークの入口へ戻る">入口へ</button><button type="button" data-ef="full">全画面</button><button type="button" data-ef="exit" aria-label="フライトを閉じて地球儀へ戻る">とじる ×</button></div></header>
    <section class="ef-sheet" data-ef-view="lobby"><div class="ef-hero"><div class="ef-kicker">THE WORLD IS YOUR CLASSROOM</div><h2 id="ef-title">地球を、飛ぼう。</h2><button type="button" data-ef="immersive-feature" class="ef-immersive-feature"><strong>没入フライトで出発</strong><span>景色だけの画面で、3つの絶景へ</span></button><section class="ef-choices" data-ef-choices hidden></section><button type="button" data-ef="course-jump" class="ef-course-jump">ふつうの画面で選ぶ ↓</button></div><div class="ef-options ef-lobby-options"><button type="button" data-ef="gentle" aria-pressed="false">動きをおさえる</button><button type="button" data-ef="sound" aria-pressed="false">音楽・環境音：OFF</button></div><details class="ef-lobby-details"><summary>ほかの設定<span class="ef-disclosure-icon" aria-hidden="true"></span></summary><div class="ef-options ef-extra-options"><button type="button" data-ef="immersive-next" aria-pressed="false">出発時の没入モード：OFF</button><button type="button" data-ef="film" aria-pressed="true">映像：標準</button><button type="button" data-ef="terrain" aria-pressed="false">3D地形：OFF（試験）</button><button type="button" data-ef="photos" aria-pressed="true">絶景写真：ON</button><button type="button" data-ef="narration" aria-pressed="false">音声ガイド：OFF</button><button type="button" data-ef="passport">地球のパスポート <span data-ef-count></span></button></div></details><button type="button" class="ef-museum-banner" data-ef="museum"><span><small>EARTH MUSEUM · 新しい展示室</small><strong>世界遺産ミュージアム</strong><span>写真・歴史資料をじっくり観察</span></span><span aria-hidden="true">↗</span></button><button type="button" class="ef-expedition-banner" data-ef="expedition"><span><small>EARTH EXPEDITION</small><strong>地球探検ミッション</strong><span data-ef-expedition-rank>きみだけの探検家ランク</span></span><span aria-hidden="true">↗</span></button><button type="button" data-ef="film-tour" class="ef-film-banner"><span class="ef-kicker">EARTH CINEMA · REAL FOOTAGE</span><strong>実写シネマの旅</strong><span data-ef-film-note>富士山・イグアス・ヨセミテ・大峡谷</span></button><section class="ef-story-select" aria-labelledby="ef-story-title"><div class="ef-kicker">STORY ADVENTURE</div><h3 id="ef-story-title">物語の旅に出よう</h3><p>3つの景色から問いの答えを探そう。</p><div class="ef-story-grid" data-ef-story-routes></div></section><details class="ef-pack-entry ef-lobby-details"><summary>先生・保護者の方へ<span class="ef-disclosure-icon" aria-hidden="true"></span></summary><div class="ef-pack-content"><span>観察・比較・旅程づくりを紙でも楽しめます。</span><a href="flight/pack/preview.html" target="_blank" rel="noopener noreferrer">A4探検ワークを試す（未販売の試作） ↗</a></div></details><h3 id="ef-course-title" tabindex="-1">コースを選ぶ</h3><div class="ef-routes" data-ef-routes></div><p class="ef-note">映像は撮影時の風景です（ライブ映像ではありません）</p><details class="ef-lobby-details"><summary>映像・写真について<span class="ef-disclosure-icon" aria-hidden="true"></span></summary><p class="ef-note">地球儀から実写動画・風景写真へ。動画は標準480pまたは高画質。実写シネマの旅は富士山・イグアスの滝・ヨセミテ・グランドキャニオンの4地点です。実写シネマは長めの観賞時間を確保します（長い素材は一部再生）。対応端末で再生し、通信状況により写真や地図に戻ります。</p></details><button type="button" data-ef="sources">写真・動画の出典</button></section>
    <section class="ef-sheet" data-ef-view="sources" hidden><button type="button" data-ef="lobby">← コースへ</button><h2>写真・動画の出典</h2><p class="ef-note">Wikimedia Commonsの実写素材の原本と個別ライセンスを掲載します。写真は表示範囲・拡大を演出、動画は無音・冒頭から一部再生します。タイムラプスは時間を短くした撮影映像です。</p><div data-ef-source-list></div></section><section class="ef-sheet" data-ef-view="free" hidden><button type="button" data-ef="lobby">← コースへ</button><h2>どこへ飛ぶ？</h2><div class="ef-free-style" role="group" aria-label="飛び方を選ぶ"><button type="button" data-ef="free-style" data-ef-key="auto" aria-pressed="true"><strong>おまかせ飛行</strong><span>空の旅をゆっくり楽しむ</span></button><button type="button" data-ef="free-style" data-ef-key="pilot" aria-pressed="false"><strong>自分で操縦</strong><span>目的地を見つけよう</span></button><button type="button" data-ef="free-style" data-ef-key="tour" aria-pressed="false"><strong>自分の旅をつくる</strong><span>2〜8か所を選んで飛ぼう</span></button></div><section class="ef-tour-builder" data-ef-tour-builder hidden aria-labelledby="ef-tour-title"><h3 id="ef-tour-title">きみだけの旅程</h3><p class="ef-tour-help">下の遺産を押して追加。上下ボタンで順番を変えられるよ。</p><p data-ef-tour-count role="status" tabindex="-1"></p><ol class="ef-tour-list" data-ef-tour-list></ol><p data-ef-tour-distance></p><div class="ef-tour-actions"><button type="button" data-ef="tour-start" disabled>この旅に出発 →</button><button type="button" data-ef="tour-export" disabled>旅程を書き出す</button><button type="button" data-ef="tour-clear" disabled>選択をすべて外す</button></div><p class="ef-note" data-ef-tour-status></p></section><label class="ef-search">世界遺産・国の名前<input type="search" data-ef-search placeholder="例：富士山、ペルー" autocomplete="off"></label><p class="ef-note" data-ef-resultcount></p><div class="ef-free-list" data-ef-results></div><button type="button" data-ef="more">もっと見る</button></section>
    <section class="ef-sheet" data-ef-view="passport" hidden><button type="button" data-ef="lobby">← コースへ</button><div class="ef-kicker">MY EARTH PASSPORT</div><h2>地球のパスポート</h2><div data-ef-passport></div></section>
    <section class="ef-flight" data-ef-view="flying" hidden><div class="ef-hud"><div class="ef-kicker" data-ef-course></div><div class="ef-progress-row"><progress data-ef-progress max="1" value="0" aria-label="フライトの進み具合"></progress><span data-ef-step></span></div><div class="ef-journey-leg"><span data-ef-leg-current></span><span data-ef-leg-next></span></div><div class="ef-theater-progress" data-ef-theater-progress hidden><strong data-ef-theater-label></strong><ol class="ef-theater-steps" aria-label="この地点のフライトの流れ"><li data-phase="depart">離陸</li><li data-phase="cross">移動</li><li data-phase="approach">接近</li><li data-phase="view">観賞</li></ol><span data-ef-theater-note>地図による演出</span></div></div><div class="ef-observe-bar" data-ef-observe-bar hidden><div class="ef-observe-summary"><strong data-ef-observe-name></strong><span data-ef-observe-state aria-live="polite"></span></div><button type="button" data-ef="observe-info" aria-expanded="false" aria-controls="ef-observe-panel">見どころ・出典</button></div><div class="ef-caption" id="ef-observe-panel" role="region" aria-label="景色の見どころと出典" aria-live="polite"><div class="ef-observe-panel-head" data-ef-observe-panel-head hidden><strong>見どころ・出典</strong><button type="button" data-ef="observe-close" aria-label="見どころと出典を閉じる">閉じる ×</button></div><div class="ef-location" data-ef-country></div><h2 data-ef-name></h2><p class="ef-attraction-label" data-ef-attraction hidden></p><p data-ef-status></p><p data-ef-observation class="ef-observation" hidden></p><p data-ef-story class="ef-story-prompt" hidden></p><div data-ef-voice-note class="ef-medium"></div><div data-ef-medium class="ef-medium"></div><div data-ef-photo-credit class="ef-photo-credit" hidden></div><div data-ef-film-credit class="ef-photo-credit ef-film-credit" hidden></div><a data-ef-terrain-credit hidden class="ef-terrain-credit" href="https://mapterhorn.com/attribution/" target="_blank" rel="noopener noreferrer">立体地形：© Mapterhorn・各標高データ提供元</a><button type="button" class="ef-discovery-current" data-ef="discovery-current" hidden>この景色の発見をまとめる</button></div><div class="ef-controls"><div class="ef-primary-controls" role="group" aria-label="フライトの主な操作"><button type="button" data-ef="pause">一時停止</button><button type="button" data-ef="arrive-view" hidden disabled title="現在の目的地の景色へ進みます。観賞完了にはなりません">絶景へ進む</button><button type="button" data-ef="replay-view" disabled title="目的地に到着すると、景色をもう一度見られます">もう一度見る</button><button type="button" data-ef="next">次へ</button><button type="button" data-ef="wide" aria-pressed="false">景色を広く</button><button type="button" data-ef="gentle" aria-pressed="false">動きをおさえる</button><button type="button" data-ef="flight-settings" aria-expanded="false" aria-controls="ef-flight-settings">設定・展示</button></div><div id="ef-flight-settings" data-ef-flight-settings class="ef-flight-settings" role="group" aria-label="フライトの設定と展示" hidden><strong>設定・展示</strong><p class="ef-note">音楽・環境音はオリジナルの合成音です（現地録音ではありません）。</p><div class="ef-flight-settings-grid"><button type="button" data-ef="immersive" aria-pressed="false">没入フライト</button><button type="button" data-ef="lobby">コース</button><button type="button" data-ef="museum-current">展示を見る</button><button type="button" data-ef="sound" aria-pressed="false">音楽・環境音：OFF</button><button type="button" data-ef="film" aria-pressed="true">映像：標準</button><button type="button" data-ef="terrain" aria-pressed="false">3D地形：OFF</button><button type="button" data-ef="narration" aria-pressed="false">音声ガイド：OFF</button></div></div></div></section>
    <section class="ef-pilot" data-ef-view="pilot" hidden>
      <div class="ef-pilot-target"><div class="ef-kicker">MANUAL FLIGHT · 地球のパイロット</div><h2 data-pilot-name></h2><p data-pilot-country></p><div class="ef-pilot-readout"><div class="ef-pilot-compass" aria-hidden="true"><span>進</span><i data-pilot-arrow>↑</i></div><div><strong data-pilot-distance></strong><span data-pilot-direction></span></div></div><p class="ef-pilot-goal" data-pilot-status role="status"></p></div>
      <div class="ef-pilot-pin" data-pilot-pin hidden aria-hidden="true"><span>目的地</span><i></i></div>
      <div class="ef-pilot-dock">
        <div class="ef-pilot-keys" role="group" aria-label="飛行の方向"><button type="button" data-ef="pilot-step" data-ef-key="left" aria-label="左に旋回">↶<small>左</small></button><button type="button" data-ef="pilot-step" data-ef-key="forward" aria-label="前に進む">↑<small>進む</small></button><button type="button" data-ef="pilot-step" data-ef-key="right" aria-label="右に旋回">↷<small>右</small></button><button type="button" data-ef="pilot-step" data-ef-key="back" aria-label="後ろに進む">↓<small>戻る</small></button></div>
        <div class="ef-pilot-alt" role="group" aria-label="高度と表示"><button type="button" data-ef="pilot-step" data-ef-key="out">＋ 高く</button><button type="button" data-ef="pilot-step" data-ef-key="in">− 低く</button><button type="button" data-ef="pilot-look" aria-pressed="true">ななめ視点</button><button type="button" data-ef="gentle" aria-pressed="false">動きをおさえる</button></div>
        <div class="ef-pilot-speed" role="group" aria-label="進む速さ"><button type="button" data-ef="pilot-speed" data-ef-key="0" aria-pressed="false">ゆっくり</button><button type="button" data-ef="pilot-speed" data-ef-key="1" aria-pressed="true">ふつう</button><button type="button" data-ef="pilot-speed" data-ef-key="2" aria-pressed="false">はやい</button></div>
        <div class="ef-pilot-actions"><button type="button" data-ef="pilot-arrive" disabled>到着を記録</button><button type="button" data-ef="pilot-auto">自動飛行に切替</button><button type="button" data-ef="pilot-reset">出発地点へ</button><button type="button" data-ef="lobby">コース</button></div>
        <p class="ef-pilot-help">ボタンを押すと移動・長押しで連続操作。キーボードは ↑ ↓ ← →、W A S D、Q E（高度）。距離は登録地点までの目安。高度は地図の拡大率で表現します。</p>
      </div>
    </section><section class="ef-sheet ef-time" data-ef-view="time" hidden><div data-ef-time-content></div></section><section class="ef-sheet ef-arrival" data-ef-view="done" hidden><div class="ef-kicker">WELCOME BACK</div><h2>おかえりなさい。</h2><p data-ef-summary></p><section class="ef-choices" data-ef-suggestions hidden></section><div data-ef-theater-result class="ef-theater-result" hidden></div><div data-ef-story-result class="ef-story-result" hidden></div><div class="ef-arrivals" data-ef-arrivals></div><section class="ef-next-park" data-ef-next-park hidden></section><div class="ef-options"><button type="button" data-ef="tour-edit" hidden>自分の旅程を編集する</button><button type="button" data-ef="lobby">次の旅を選ぶ</button><button type="button" data-ef="passport">パスポートを見る</button><button type="button" data-ef="expedition">ミッションを確認</button><button type="button" data-ef="exit">地球儀へ戻る</button></div></section>`;
    wrap.appendChild(root);
    const $=s=>root.querySelector(s),$$=s=>Array.from(root.querySelectorAll(s));
    const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
    const button=(label,action,key)=>{const b=el("button","",label);b.type="button";b.dataset.ef=action;if(key)b.dataset.efKey=key;return b;};
    if(cinemaLib)cinema=cinemaLib.mount($("[data-ef-film-layer]"),{
      visual(on,clip){
        const photoCredit=$("[data-ef-photo-credit]"),c=$("[data-ef-film-credit]");
        const creditFocused=mode==="flying"&&wideView&&observeOpen&&(photoCredit.contains(document.activeElement)||c.contains(document.activeElement));
        root.classList.toggle("ef-film-active",on);
        c.replaceChildren();c.hidden=!on;
        if(on&&clip){c.append(link(clip.title+" / "+clip.author,clip.source),document.createTextNode(" · "),link(clip.license,clip.licenseUrl),document.createTextNode(" · 無音・一部再生"));
          $("[data-ef-medium]").textContent=clip.kind+"（撮影時の映像）";
          const o=$("[data-ef-observation]");o.textContent=clip.caption;o.hidden=false;
        }else restoreSceneDescription();
        syncScenery();
        if(creditFocused){const source=on?c.querySelector("a[href]"):photoOn&&!photoCredit.hidden?photoCredit.querySelector("a[href]"):null;(source||$('[data-ef="observe-close"]')).focus({preventScroll:true});}
      },
      fallback(clip){if(mode==="flying"&&stops[index]?.key===clip.key&&phases[phaseIndex]?.id==="view"&&!paused){$("[data-ef-medium]").textContent=sceneKey===clip.key?"映像を再生できないため写真で観賞中":"映像を再生できないため地球儀で観賞中";}}
    });
    function syncOptions(){
      $('[data-ef="immersive-feature"]').disabled=!featuredSites().length;
      const next=$('[data-ef="immersive-next"]');next.setAttribute("aria-pressed",String(immersiveNext));next.textContent="出発時の没入モード："+(immersiveNext?"ON":"OFF");
      $$('[data-ef="gentle"]').forEach(b=>{b.setAttribute("aria-pressed",String(gentle));b.textContent=gentle?"動き：ひかえめ":"動きをおさえる";});
      $$('[data-ef="sound"]').forEach(b=>{b.setAttribute("aria-pressed",String(soundOn));b.textContent=soundOn?"音楽・環境音：ON":"音楽・環境音：OFF";b.title="オリジナル音楽と合成した環境音です。現地録音ではありません。";});
      $$('[data-ef="film"]').forEach(b=>{b.hidden=!cinema;b.disabled=gentle||!photoOn;b.setAttribute("aria-pressed",String(!gentle&&photoOn&&filmQuality!=="off"));b.textContent=gentle?"映像：動きひかえめ":!photoOn?"映像：画像OFF":cinemaLib?.modeLabel(filmQuality)||"映像：OFF";b.title="押すと標準・高画質・OFFを切り替えます";});
      const tour=$('[data-ef="film-tour"]');tour.hidden=!cinema;tour.disabled=gentle||!photoOn;
      $("[data-ef-film-note]").textContent=gentle?"動きをおさえる設定を解除して観賞":!photoOn?"絶景写真をONにして観賞":"富士山・イグアス・ヨセミテ・大峡谷";
      $$("[data-ef=terrain]").forEach(b=>{b.setAttribute("aria-pressed",String(terrainOn));b.textContent=terrainFailed?"3D地形：利用不可":terrainOn?"3D地形：ON（試験）":"3D地形：OFF（試験）";b.disabled=terrainFailed||gentle;});
      $$('[data-ef="photos"]').forEach(b=>{b.setAttribute("aria-pressed",String(photoOn));b.textContent="絶景写真："+(photoOn?"ON":"OFF");});
      $$('[data-ef="narration"]').forEach(b=>{b.setAttribute("aria-pressed",String(narrationOn));b.textContent="音声ガイド："+(narrationOn?"ON":"OFF");});
      wrap.classList.toggle("ef-gentle",gentle);
      root.classList.toggle("ef-wide",wideView);
      $$('[data-ef="wide"]').forEach(b=>{b.setAttribute("aria-pressed",String(wideView));b.textContent=wideView?"通常表示へ":"景色を広く";});
      syncObservationView();
      $$('[data-ef="free-style"]').forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.efKey===freeStyle)));
      $$('[data-ef="pilot-speed"]').forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.efKey)===(pilotState?.speed??1))));
      const look=$('[data-ef="pilot-look"]');if(look){look.setAttribute("aria-pressed",String(!gentle&&!!pilotState?.look));look.textContent=!gentle&&pilotState?.look?"真上から見る":"ななめから見る";look.disabled=gentle;}
      $("[data-ef-count]").textContent=Object.keys(passport.visits).length+"か所";
    }
    function renderStoryRoutes(){
      const out=$("[data-ef-story-routes]");out.replaceChildren();
      for(const r of STORY_ROUTES){const b=button("","story-route",r.id);b.className="ef-route ef-story-route";const cover=photoOn&&SCENES[r.cover];
        if(cover){const img=el("img","ef-route-image");img.alt="";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.onerror=()=>img.remove();img.src=cover.src;b.append(img);}
        b.append(el("span","ef-route-no","3章の探検"),el("strong","",r.title),el("span","ef-route-desc",r.sub),el("span","ef-route-meta","物語の旅に出る →"));if(cover)b.append(el("span","ef-route-credit",cover.author+" · "+cover.license));b.disabled=routeSites(r,sites).length!==r.keys.length;out.append(b);
      }
    }
    // This page visit only. Never infer recommendations from the passport.
    const flownCourses=new Set();
    const cinemaTour={id:"free",choice:"film-tour",title:"実写シネマの旅",sub:"富士山から大峡谷まで。",fullCinema:true,theater:true,keys:cinemaLib?.KEYS||[]};
    const choices=[cinemaTour,...["japan","nature","world","history","night"].map(id=>ROUTES.find(r=>r.id===id))];
    const choiceId=r=>r.choice||r.id;
    function cinemaReason(){
      return !cinema?"実写映像を利用できません":gentle?"動きをおさえる設定を解除してね":!photoOn?"絶景写真をONにしてね":"";
    }
    function startCinemaTour(immersiveOnStart=immersiveNext){
      if(cinemaReason())return;
      if(filmQuality==="off")filmQuality="standard";
      start(cinemaTour,routeSites(cinemaTour,sites),immersiveOnStart);
    }
    function renderChoices(next=false){
      const section=$(next?"[data-ef-suggestions]":"[data-ef-choices]");
      section.replaceChildren();section.hidden=true;
      if(next&&!immersive)return;
      const list=el("div","ef-choice-list");
      for(const r of choices){
        const id=choiceId(r),targets=routeSites(r,sites);
        const reason=r===cinemaTour?cinemaReason():"";
        if(next&&(flownCourses.has(id)||reason||!targets.length))continue;
        const films=targets.filter(s=>cinemaLib?.FILMS?.[s.key]).length;
        const photos=targets.filter(s=>SCENES[s.key]).length;
        const b=button("","immersive-course",id);
        b.className="ef-choice";b.disabled=!!reason||!targets.length;
        const meta=el("span","ef-choice-meta",targets.length+"地点");
        meta.append(el("span","ef-choice-badge",r.night?"地球儀で昼夜":(films?"実写"+films+"・":"")+"写真"+photos));
        b.append(el("strong","",r.title),el("span","ef-choice-sub",r.sub),meta);
        if(reason)b.append(el("span","ef-choice-reason",reason));
        list.append(b);
        if(next&&list.childElementCount===2)break;
      }
      if(!list.childElementCount)return;
      section.append(el("h3","",next?"次の没入フライト":"ほかの没入フライト"),list);
      section.hidden=false;
    }
    function renderRoutes(){
      renderChoices();
      renderStoryRoutes();
      if(expedition){const st=expedition.stats();$("[data-ef-expedition-rank]").textContent=st.rank.name+" · "+st.completed+"/"+st.total+" 達成";}
      const list=$("[data-ef-routes]");list.replaceChildren();
      const selected=api.selected();
      if(selected&&byKey.has(selected)){const s=byKey.get(selected),b=button("いま見ている場所へ飛ぶ","site",s.key);b.className="ef-current";b.append(el("strong","",s.name));list.append(b);}
      const custom=button("","tour-edit");custom.className="ef-current ef-tour-entry";custom.append(el("strong","","自分だけの旅をつくる →"),el("span","",tourKeys.length?"保存済み "+tourKeys.length+" か所":"好きな世界遺産を2〜8か所選ぶ"));list.append(custom);
      ROUTES.forEach(r=>{
        const targets=routeSites(r,sites),b=button("","route",r.id);b.className="ef-route ef-theme-"+r.theme;
        b.append(el("span","ef-route-no",r.no+" / FLIGHT"),el("strong","",r.title),el("span","ef-route-desc",r.sub),el("span","ef-route-meta",r.id==="free"?"全 "+sites.length.toLocaleString("ja-JP")+" 件から選ぶ":r.timeTravel?targets.length+"時代 · 自分のペースで探検":targets.length+"か所 · 約"+Math.max(1,Math.ceil(duration(r,targets.length,gentle,targets.reduce((n,s)=>n+(cinemaLib?.viewDuration(s.key,{photos:photoOn,gentle,night:!!r.night,quality:filmQuality})||14000)-14000,0))))+"分"));
        const cover=photoOn&&SCENES[COVERS[r.id]];
        if(cover){const img=el("img","ef-route-image");img.alt="";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.style.objectPosition=cover.position;img.onerror=()=>img.remove();img.src=cover.src;b.prepend(img);b.append(el("span","ef-route-credit",cover.author+" · "+cover.license));}
        b.disabled=r.id!=="free"&&!targets.length;list.append(b);
      });
      syncOptions();
    }
    function renderTour(){
      const panel=$("[data-ef-tour-builder]");panel.hidden=freeStyle!=="tour";
      if(panel.hidden)return;
      const list=$("[data-ef-tour-list]");list.replaceChildren();
      tourKeys.forEach((key,i)=>{
        const s=byKey.get(key);if(!s)return;
        const item=el("li","ef-tour-stop"),main=el("div","ef-tour-stop-main"),actions=el("div","ef-tour-stop-actions");
        main.append(el("strong","",s.name),el("span","",s.country||"世界遺産"));
        for(const [action,label,blocked] of [["up","↑",i===0],["down","↓",i===tourKeys.length-1],["remove","外す",false]]){
          const b=button(label,"tour-"+action,key);b.disabled=blocked;b.setAttribute("aria-label",s.name+"を"+(action==="up"?"前へ":action==="down"?"後ろへ":"旅程から外す"));actions.append(b);
        }
        item.append(main,actions);list.append(item);
      });
      const n=tourKeys.length;
      $("[data-ef-tour-count]").textContent=n+" / "+TOUR_MAX+" か所選択中";
      $("[data-ef-tour-distance]").textContent=n>=2?"合計 "+legDistanceLabel(tourDistance(tourKeys,sites))+"（登録地点間の最短距離の合計）":"あと "+Math.max(0,2-n)+" か所選ぶと出発できるよ。";
      $('[data-ef="tour-start"]').disabled=n<2;
      $('[data-ef="tour-export"]').disabled=n===0;
      $('[data-ef="tour-clear"]').disabled=n===0;
      $("[data-ef-tour-status]").textContent=tourSaved?"旅程はこの端末に保存されます。":"端末に保存できません。旅程はこの画面でのみ使えます。";
    }
    function renderFree(){
      const q=$("[data-ef-search]").value,list=searchSites(sites,q),out=$("[data-ef-results]");out.replaceChildren();
      $("[data-ef-resultcount]").textContent=list.length.toLocaleString("ja-JP")+" 件";
      list.slice(0,freeCount).forEach(s=>{
        const isTour=freeStyle==="tour",selected=isTour&&tourKeys.includes(s.key),b=button("",isTour?"tour-toggle":freeStyle==="pilot"?"pilot-site":"site",s.key);
        b.append(el("strong","",s.name),el("span","",(s.country||"世界遺産")+(freeStyle==="pilot"?" · 操縦を始める":"")));
        if(isTour){b.setAttribute("aria-pressed",String(selected));b.append(el("span","ef-tour-choice",selected?"✓ 選択済み（押すと外す）":tourKeys.length>=TOUR_MAX?"8か所選択済み":"＋ 旅程に追加"));b.disabled=!selected&&tourKeys.length>=TOUR_MAX;}
        out.append(b);
      });
      renderTour();
      syncOptions();
      if(!list.length)out.append(el("p","ef-note","見つからなかったよ。別の名前でさがしてね。"));
      $('[data-ef="more"]').hidden=freeCount>=list.length;
    }
    function editTour(){
      if(!confirmStoryExit())return false;cancelTrip();
      freeStyle="tour";freeCount=12;$("[data-ef-search]").value="";show("free");
      return true;
    }
    function updateTour(key,action){
      if(mode!=="free"||freeStyle!=="tour")return;
      const before=tourKeys.join("|");
      tourKeys=changeTour(tourKeys,key,action,sites);
      if(tourKeys.join("|")!==before)persistTour();
      renderFree();
      const kind=action==="add"||action==="remove"?"toggle":action;
      const controls=Array.from(root.querySelectorAll('[data-ef="tour-'+kind+'"]'));
      const focus=controls.find(b=>b.dataset.efKey===key&&!b.disabled);
      if(focus)focus.focus({preventScroll:true});else $("[data-ef-tour-count]").focus();
    }
    function exportTour(){
      if(mode!=="free"||freeStyle!=="tour"||!tourKeys.length)return;
      const ss=tourKeys.map(k=>byKey.get(k)).filter(Boolean);
      const lines=["世界遺産ちきゅうぎ｜自分だけの旅程",...ss.map((s,i)=>(i+1)+". "+s.name+"（"+(s.country||"世界遺産")+"）"+(i?" / 前の地点から "+legDistanceLabel(pilotDistance(ss[i-1],s)):"")),"合計 "+legDistanceLabel(tourDistance(tourKeys,sites)),"※登録地点間の最短距離の合計。航空経路ではありません。","https://manabitane.jp/sekaiisan/"];
      try{const blob=new Blob([lines.join("\n")],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="my-world-heritage-tour.txt";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
      catch(e){$("[data-ef-tour-status]").textContent="旅程を書き出せませんでした。この画面の旅程を確認してね。";}
    }
    function renderPassport(){
      const out=$("[data-ef-passport]");out.replaceChildren();
      if(discovery){const b=button("発見シートを見る · "+discovery.stats().count+" 件","discovery-list");b.className="ef-discovery-list";out.append(b);}
      if(expedition){const st=expedition.stats(),b=button("","expedition");b.className="ef-expedition-banner";const c=el("span","");c.append(el("small","","EXPLORER RANK"),el("strong","",st.rank.name),el("span","",st.completed+" / "+st.total+" ミッション達成"));b.append(c,el("span","","↗"));out.append(b);}
      const keys=Object.keys(passport.visits).sort((a,b)=>passport.visits[b].date.localeCompare(passport.visits[a].date));
      out.append(el("p","ef-big-count",keys.length+" / "+sites.length+" か所"),el("p","ef-note",saved?"旅の記録はこの端末だけに保存します。":"この端末では保存できないため、記録は画面を開いている間だけです。"));
      const p=el("progress");p.max=Math.max(1,sites.length);p.value=keys.length;p.setAttribute("aria-label","訪問した世界遺産");out.append(p);
      const c=el("div","ef-completions");ROUTES.filter(r=>r.id!=="free").forEach(r=>c.append(el("span","",r.title+"： "+(passport.completed[r.id]||0)+"回")));out.append(c);
      const list=el("div","ef-stamps");keys.forEach(k=>{const s=byKey.get(k);if(!s)return;const b=button("","museum-site",k);b.className="ef-stamp";b.append(el("span","ef-stamp-mark","VISITED"),el("strong","",s.name),el("span","",s.country));list.append(b);});if(!keys.length)list.append(el("p","ef-note","フライトで訪れた場所の記録がここに集まるよ。"));out.append(list);
      out.append(el("h3","ef-time-pass-title","時のたからもの"),el("p","ef-note",Object.keys(timeStamps).length+" / "+Object.keys(TIME).length+" 時代のスタンプ"+(timeSaved?"":"（端末に保存できません）")));const ts=el("div","ef-time-stamps");Object.entries(TIME).forEach(([k,t])=>{const item=button("","time-revisit",k);item.className="ef-time-stamp"+(timeStamps[k]?" is-earned":"");item.append(el("span","ef-time-stamp-code",timeStamps[k]?"TIME EXPLORER":"未発見"),el("strong","",t.title),el("span","",t.era));ts.append(item);});out.append(ts);
      const pk=Object.keys(pilotStamps);out.append(el("h3","ef-time-pass-title","地球のパイロット"),el("p","ef-note",pk.length+" か所に自分で到着"+(pilotSaved?"":"（端末に保存できません）")));const ps=el("div","ef-time-stamps");pk.forEach(k=>{const s=byKey.get(k);if(!s)return;const b=button("","pilot-site",k);b.className="ef-time-stamp is-earned";b.append(el("span","ef-time-stamp-code","PILOT ARRIVAL"),el("strong","",s.name),el("span","",s.country));ps.append(b);});if(!pk.length)ps.append(el("p","ef-note","自由飛行の「自分で操縦」で目的地までたどり着こう。"));out.append(ps);
      if(museum){const m=museum.stats();out.append(el("h3","ef-time-pass-title","世界遺産ミュージアム"),el("p","ef-note",m.observed+" か所を観察済み・お気に入り "+m.favorites+" 件"+(m.scale?"・大きさクイズ "+m.scale.completed+"/"+m.scale.total+"問":"")),button("ミュージアムへ","museum"));const grid=el("div","ef-time-stamps");m.keys.forEach(k=>{const s=byKey.get(k);if(!s)return;const b=button("","museum-site",k);b.className="ef-time-stamp is-earned";b.append(el("span","ef-time-stamp-code","MUSEUM EXPLORER"),el("strong","",s.name));grid.append(b);});out.append(grid);}
    }
    function show(view,focus=true){
      if(view!=="flying")endImmersive(false);
      if(view!=="pilot")releasePilot();
      if(view!=="flying"){setFlightSettings(false);observeOpen=false;}
      mode=view;root.dataset.mode=view;$$("[data-ef-view]").forEach(n=>n.hidden=n.dataset.efView!==view);
      syncObservationView();
      if(view==="lobby")renderRoutes();if(view==="free")renderFree();if(view==="passport")renderPassport();if(view==="sources")renderSources();if(view==="time")renderTime();
      if(focus){const s=$('[data-ef-view="'+view+'"]'),target=view==="flying"&&wideView?$('[data-ef="observe-info"]'):s.querySelector('h2')||s.querySelector('button');if(target){if(target.matches("h2"))target.setAttribute("tabindex","-1");target.focus({preventScroll:true});}s.scrollTop=0;}
    }
    function releasePilot(){
      clearTimeout(pilotHoldDelay);clearInterval(pilotHold);pilotHoldDelay=0;pilotHold=0;pilotPointer=null;
      $$('[data-ef="pilot-step"]').forEach(b=>b.classList.remove("is-held"));
    }
    function updatePilot(){
      if(mode!=="pilot"||!pilotState||!pilotSite||!map)return;
      const s=pilotState,target=pilotSite,km=pilotDistance(s,target),bearing=pilotBearing(s,target),arrived=pilotArrived(s,target);
      try{map.jumpTo({center:[s.lng,s.lat],zoom:s.zoom,bearing:gentle?0:s.heading,pitch:gentle||!s.look?0:pilotPhoto?42:18,padding:{top:0,right:0,bottom:0,left:0}});}catch(e){releasePilot();$("[data-pilot-status]").textContent="地図の表示を続けられません。自動飛行に切り替えてね。";return;}
      $("[data-pilot-name]").textContent=target.name;$("[data-pilot-country]").textContent=target.country;
      $("[data-pilot-distance]").textContent=km<1?Math.round(km*1000)+" m":km.toFixed(km<10?1:0)+" km";
      $("[data-pilot-direction]").textContent="目的地："+compassName(bearing)+" ／ 進行："+compassName(s.heading);
      $("[data-pilot-arrow]").style.transform="rotate("+pilotDirection(s.heading,bearing)+"deg)";
      const status=arrived?"到着圏内！ 記録ボタンを押そう。":"目的地へ進もう（到着圏："+(pilotRadius(target)*1000).toLocaleString("ja-JP")+" m）";
      if($("[data-pilot-status]").textContent!==status)$("[data-pilot-status]").textContent=status;
      $('[data-ef="pilot-arrive"]').disabled=!arrived;
      const pin=$("[data-pilot-pin]");
      try{const pt=map.project([target.lng,target.lat]),w=mapEl.clientWidth,h=mapEl.clientHeight;pin.hidden=!(Number.isFinite(pt.x)&&Number.isFinite(pt.y)&&pt.x>=20&&pt.x<=w-20&&pt.y>=30&&pt.y<=h-30);if(!pin.hidden){pin.style.left=pt.x+"px";pin.style.top=pt.y+"px";}}catch(e){pin.hidden=true;}
      syncOptions();
    }
    function startPilot(site){
      if(!site||!map||!confirmStoryExit())return false;
      cancelTrip();pilotSite=site;pilotPhoto=!!api.hasPhoto(site);pilotState=pilotInitial(site,pilotPhoto);
      route={id:"free",title:"自分で操縦｜"+site.name,keys:[site.key]};stops=[site];index=0;visitedThisTrip=new Set();
      api.setNight(false);show("pilot");updatePilot();
    }
    function actPilot(action){
      if(mode!=="pilot"||!pilotState||!["forward","back","left","right","in","out"].includes(action))return;
      pilotState=pilotStep(pilotState,action,pilotSite,pilotPhoto);updatePilot();
    }
    function arrivePilot(){
      if(mode!=="pilot"||!pilotSite||!pilotArrived(pilotState,pilotSite))return;
      releasePilot();
      if(!Object.hasOwn(pilotStamps,pilotSite.key)){pilotStamps[pilotSite.key]=new Date().toISOString();persistPilot();}
      record();finish();
      $("[data-ef-summary]").textContent=pilotSite.name+" に自分で到着したよ！"+(pilotSaved?" 操縦スタンプをパスポートに記録しました。":" この端末では操縦スタンプを保存できません。");
    }
    function link(label,url){
      const a=el("a","",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;
    }
    function renderTime(){
      const s=stops[index],t=s&&TIME[s.key],out=$("[data-ef-time-content]");
      if(!t){out.replaceChildren(el("p","","この場所の時代資料は準備中です。"),button("次へ","time-next"));return;}
      const scroll=$('[data-ef-view="time"]').scrollTop;
      out.replaceChildren();
      const heading=el("div","ef-time-heading");
      const eyebrow=el("div","ef-kicker","TIME GATE · "+String(index+1).padStart(2,"0")+" / "+String(stops.length).padStart(2,"0"));
      const h=el("h2","",t.title);h.tabIndex=-1;
      heading.append(eyebrow,h,el("div","ef-time-era",t.era+"｜"+t.period),el("p","ef-note","同じ場所の、ちがう時代を見比べよう。"));
      out.append(heading);
      const tabs=el("div","ef-time-tabs");tabs.setAttribute("role","group");tabs.setAttribute("aria-label","時代をえらぶ");
      [["now","現在","現地の写真"],["archive",t.archive.date,"歴史資料"],["then",t.era,"建造された時代"]].forEach(([k,label,desc])=>{
        const b=button("","time-tab",k);b.setAttribute("aria-pressed",String(timeTab===k));b.append(el("strong","",label),el("span","",desc));tabs.append(b);
      });out.append(tabs);
      const main=el("section","ef-time-main");
      if(timeTab==="then"){
        main.append(el("div","ef-time-tag","歴史の手がかり｜文章による案内"),el("h3","",t.period+"へ"),el("p","ef-time-story",t.then));
        appendReconstruction(main,s.key);
        const fact=el("div","ef-time-fact");fact.append(el("h4","","資料からわかること"));const ul=el("ul","");t.facts.forEach(f=>ul.append(el("li","",f)));fact.append(ul);
        const unknown=el("div","ef-time-unknown");unknown.append(el("h4","","まだわからないこと"),el("p","",t.unknown));main.append(fact,unknown,el("p","ef-note","建造時の実写はありません。AI再現イラストは資料を手がかりにしたイメージで、史実の証拠ではありません。"));
      }else{
        const image=timeImage(s.key,timeTab,photoOn);
        const archive=timeTab==="archive";
        main.append(el("div","ef-time-tag",archive?"歴史資料｜"+t.archive.date:"現代の記録写真｜撮影時の風景"),el("h3","",archive?t.archive.title:t.title));
        if(image){
          const area=el("div","ef-time-image");area.classList.toggle("is-zoomed",timeZoom);
          const img=el("img","");img.alt=image.alt||image.title+"の現代の写真";img.decoding="async";img.referrerPolicy="no-referrer";
          img.onerror=()=>{area.replaceChildren(el("p","ef-note","画像を読み込めませんでした。下の原本リンクから確認できます。"));};
          img.src=image.src;area.append(img);main.append(area);
          const tools=el("div","ef-time-image-tools");const zoom=button(timeZoom?"元の大きさ":"2倍で見る","time-zoom");zoom.setAttribute("aria-pressed",String(timeZoom));tools.append(zoom,link("原本を開く",image.source));main.append(tools);
          const credit=el("div","ef-time-credit");credit.append(document.createTextNode(image.author+" · "),link(image.license,image.licenseUrl),document.createTextNode(" · "),link("原本・出典",image.source));main.append(credit);
        }else main.append(el("p","ef-note","絶景写真がOFFのため、画像は表示しません。"),link("資料の原本を開く",archive?t.archive.source:SCENES[s.key].source));
        main.append(el("p","ef-time-compare",t.compare));
        if(archive)main.append(el("p","ef-note","建造された当時の画像ではありません。記録・制作された年代を確かめよう。"));
      }
      out.append(main);
      const mission=el("section","ef-time-mission");
      const earned=Object.hasOwn(timeStamps,s.key);
      mission.append(el("div","ef-kicker","TIME MISSION"),el("h3","",earned?"時のたからもの 獲得済み":"時のたからものを見つけよう！"),el("p","",t.question));
      const choices=el("div","ef-time-choices");t.choices.forEach((v,i)=>{const b=button(v,"time-answer",String(i));b.disabled=earned||timeAnswer===t.correct;b.setAttribute("aria-pressed",String(timeAnswer===i));if(earned&&i===t.correct)b.classList.add("ef-correct");choices.append(b);});mission.append(choices);
      const feedback=el("p","ef-time-feedback",earned?t.explain:timeAnswer!==null?"もう一度、建造された時代の手がかりを読んでみよう。":"正解すると、時間のスタンプがパスポートに残るよ。");feedback.setAttribute("role","status");mission.append(feedback);
      out.append(mission);
      const refs=el("details","ef-time-refs");refs.append(el("summary","","歴史解説の参考資料"));t.sources.forEach(([label,url])=>refs.append(link(label,url)));out.append(refs);
      const actions=el("div","ef-time-actions");actions.append(button("コースへ戻る","lobby"),button("展示室でじっくり見る","museum-current"),button(index+1<stops.length?"次の時代へ →":"旅を終える →","time-next"));out.append(actions);
      $('[data-ef-view="time"]').scrollTop=scroll;
    }
    function enterTime(){
      stopPhase();cinema?.reset();clearScene();setRelief(false);sound.quiet();
      timeTab="then";timeAnswer=null;timeZoom=false;
      timeSeen.add(stops[index].key);show("time");
    }
    function nextTime(){
      if(mode!=="time")return;
      index++;if(index>=stops.length){finish();return;}
      show("flying",false);beginStop();
    }
    function revisitTime(key){
      const s=byKey.get(key);if(!s||!TIME[key])return;
      const r={id:"free",title:"時の扉｜"+TIME[key].title,timeTravel:true,keys:[key]};
      start(r,[s]);
    }
    function capture(){
      const handlers=["dragPan","scrollZoom","boxZoom","dragRotate","keyboard","doubleClickZoom","touchZoomRotate","touchPitch"].map(k=>[map[k],map[k]&&map[k].isEnabled&&map[k].isEnabled()]);
      const layers=["wsites","route","base","lines"].filter(k=>map.getLayer(k)).map(k=>[k,map.getLayoutProperty(k,"visibility")||"visible"]);
      return {center:map.getCenter().toArray(),zoom:map.getZoom(),pitch:map.getPitch(),bearing:map.getBearing(),padding:map.getPadding(),photo:api.photo(),night:api.night(),handlers,layers,panelInert:panel.inert,mapInert:mapEl.inert};
    }
    function open(){
      if(mode!=="closed")return;
      map=api.getMap();
      if(!map){api.message(api.mapStatus?.()==="failed"?"地球儀を準備できませんでした。展示室やミッションは使えます。":"地球儀の準備ができてから、もう一度押してね。");return;}
      terrainFailed=false;terrainActive=false;
      lastFocus=document.activeElement;map.stop();snapshot=capture();mode="lobby";root.hidden=false;
      wrap.classList.add("ef-active");wrap.setAttribute("role","dialog");wrap.setAttribute("aria-modal","true");wrap.setAttribute("aria-label","地球の翼 フライト体験");panel.inert=true;mapEl.inert=true;
      snapshot.handlers.forEach(([h])=>{if(h&&h.disable)h.disable();});snapshot.layers.forEach(([k])=>map.setLayoutProperty(k,"visibility","none"));
      map.on("error", terrainError);
      map.resize();map.jumpTo({center:[135,22],zoom:api.globeZoom(),pitch:0,bearing:0,padding:{top:0,right:0,bottom:0,left:0}});
      api.setNight(false);if(api.photoAvailable())api.setPhoto(true);
      show("lobby");requestAnimationFrame(()=>{if(mode!=="closed")map.resize();});
    }
    // The photo cap belongs to the entire terrain visit, even when the tilt is skipped.
    let summit=null,fujiPhoto=null;
    function syncFujiPhoto(){
      const photo=atFuji()?map.getSource("photo"):null;
      if(fujiPhoto?.source===photo)return;
      if(fujiPhoto){
        fujiPhoto.source.maxzoom=fujiPhoto.maxzoom;
        fujiPhoto=null;
      }
      if(photo){
        fujiPhoto={source:photo,maxzoom:photo.maxzoom,failed:false};
        photo.maxzoom=13;
      }
      api.refreshMapCredits?.();
      map.triggerRepaint();
    }
    function waitForSummit(){
      const id=++token, state=summit;
      startedAt=performance.now();
      const check=()=>{
        if(id!==token||paused||state!==summit||mode!=="flying")return;
        const left=remaining-(performance.now()-startedAt);
        if(left<=0||!fujiPhoto||fujiPhoto.failed){restoreSummit();return;}
        if(map.isSourceLoaded("photo")&&map.isSourceLoaded("ef-dem")&&map.queryTerrainElevation(phases[phaseIndex].camera.center)>0){
          state.waiting=false;
          remaining=6000;
          runPhase();
          return;
        }
        timer=setTimeout(check,Math.min(100,left));
      };
      timer=setTimeout(check,Math.min(100,remaining));
    }
    function restoreSummit(){
      if(!summit)return;
      const {sky,limit}=summit;summit=null;
      try{
        map.stop();
        // MapLibre 5.24 merges supplied keys. Reset fog defaults before restoring the original sky.
        map.setSky({"fog-color":"#ffffff","fog-ground-blend":0.5,"horizon-fog-blend":0.8});
        map.setSky(sky);
      }catch{}
      try{map.setMaxPitch(limit);}catch{}
      const ph=phases[phaseIndex];
      if(ph?.tilt||ph?.id==="view"){
        try{map.setPitch(ph.camera.pitch);}catch{}
        if(ph.tilt){
          remaining=0;
          if(!paused){
            const id=++token;clearTimeout(timer);
            timer=setTimeout(()=>{if(id===token&&!paused&&mode==="flying")runPhase();},0);
          }
        }
      }
    }
    function atFuji(){
      return immersive&&terrainActive&&!gentle&&stops[index]?.key==="fuji";
    }
    function addSummit(ph){
      if(!atFuji()||ph.id!=="approach"||ph.tilt||summit)return;
      try{
        if(!fujiPhoto||fujiPhoto.failed||map.getLayoutProperty("photo","visibility")==="none")return;
        const limit=map.getMaxPitch();
        summit={sky:map.getSky(),limit,waiting:true};
        map.jumpTo({...ph.camera,pitch:42});
        map.setMaxPitch(Math.max(75,limit));
        map.setSky({...summit.sky,"fog-color":"#dceaff","fog-ground-blend":0.1,"horizon-fog-blend":0.8});
        if(summit)phases.splice(phaseIndex+1,0,{...ph,tilt:true,ms:8000});
      }catch{restoreSummit();}
    }
    function syncTerrainCredit(){
      if(!mapCredit)return;
      const current=mapCredit.querySelector("[data-summit-source]");
      if(!immersive||!terrainActive){current?.remove();return;}
      if(current)return;
      const link=$("[data-ef-terrain-credit]").cloneNode(true);
      link.removeAttribute("data-ef-terrain-credit");
      link.removeAttribute("class");
      link.hidden=false;link.dataset.summitSource="";
      link.style.cssText="display:block;width:fit-content;padding:4px 0;font-size:12px";
      mapCredit.append(link);
    }
    function setRelief(on){
      if(!map)return;
      if(!on){
        restoreSummit();
        if(terrainActive){terrainActive=false;syncFujiPhoto();try{map.setTerrain(null);}catch(e){}}
        $("[data-ef-terrain-credit]").hidden=true;syncTerrainCredit();return;
      }
      if(terrainActive||terrainFailed)return;
      try{
        if(!map.setTerrain||!map.getTerrain||map.getTerrain()){disableRelief();return;}
        if(!map.getSource("ef-dem"))map.addSource("ef-dem",{type:"raster-dem",url:"https://tiles.mapterhorn.com/tilejson.json",encoding:"terrarium",tileSize:512,attribution:'© Mapterhorn and source data providers'});
        terrainActive=true;syncFujiPhoto();map.setTerrain({source:"ef-dem",exaggeration:1});
        if(terrainActive)$("[data-ef-terrain-credit]").hidden=false;
        syncTerrainCredit();
      }catch(e){disableRelief();}
    }
    function disableRelief(){
      terrainFailed=true;terrainOn=false;setRelief(false);syncOptions();
      if(mode==="flying")$("[data-ef-medium]").textContent="3D地形を読み込めないため、通常の地図で飛行しています。";
    }
    function terrainError(e){if(fujiPhoto&&(e?.sourceId==="photo"||e?.source?.id==="photo"))fujiPhoto.failed=true;if(terrainActive&&e&&(e.sourceId==="ef-dem"||(e.source&&e.source.id==="ef-dem")))disableRelief();}
    function applyRelief(){const ph=phases[phaseIndex];setRelief(!!(terrainOn&&!gentle&&!terrainFailed&&route&&!route.night&&ph&&["approach","view"].includes(ph.id)));}
    function stopPhase(){
      token++;clearTimeout(timer);timer=0;cinema?.pause();if(map)map.stop();root.classList.remove("ef-crossing");root.classList.add("ef-scene-paused");sound.quiet();stopNarration();
    }
    function cancelTrip(){endImmersive(false);setFlightSettings(false);const next=$("[data-ef-next-park]");next.replaceChildren();next.hidden=true;resetTheater();clearAttraction();const t=$("[data-ef-theater-result]");t.replaceChildren();t.hidden=true;const r=$("[data-ef-story-result]");if(r){r.replaceChildren();r.hidden=true;}releasePilot();pilotState=null;pilotSite=null;wideView=false;observeOpen=false;root.classList.remove("ef-wide","ef-observe-open");syncObservationView();stopPhase();cinema?.reset();clearScene();setRelief(false);timeSeen.clear();timeAnswer=null;timeZoom=false;paused=false;phases=[];phaseIndex=0;remaining=0;manualSkip=false;visitedThisTrip.clear();$('[data-ef="pause"]').textContent="一時停止";}
    function close(approved=false){
      if(!approved&&!confirmStoryExit())return false;
      if(discovery?.active()&&discovery.close()===false)return false;
      if(entrance?.active())entrance.close();
      if(expedition?.active())expedition.close("external");
      if(museum?.active())museum.close();
      if(mode==="closed")return true;
      cancelTrip();sound.close();discardLocalArt();map.off("error",terrainError);try{if(map.getSource("ef-dem"))map.removeSource("ef-dem");}catch(e){}mode="closed";root.hidden=true;wrap.classList.remove("ef-active","ef-gentle");wrap.removeAttribute("role");wrap.removeAttribute("aria-modal");wrap.setAttribute("aria-label","地球儀");
      panel.inert=snapshot.panelInert;mapEl.inert=snapshot.mapInert;
      snapshot.layers.forEach(([k,v])=>{if(map.getLayer(k))map.setLayoutProperty(k,"visibility",v);});
      api.setPhoto(snapshot.photo);api.setNight(snapshot.night);
      snapshot.handlers.forEach(([h,on])=>{if(on&&h&&h.enable)h.enable();});
      if(map.touchZoomRotate&&map.touchZoomRotate.disableRotation)map.touchZoomRotate.disableRotation();
      map.resize();map.jumpTo({center:snapshot.center,zoom:snapshot.zoom,pitch:snapshot.pitch,bearing:snapshot.bearing,padding:snapshot.padding});
      const oldMap=map;requestAnimationFrame(()=>oldMap.resize());if(fullOwned&&document.fullscreenElement===wrap&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});fullOwned=false;
      if(lastFocus&&lastFocus.isConnected)lastFocus.focus({preventScroll:true});
      snapshot=null;map=null;
      return true;
    }
    function lobby(){if(!confirmStoryExit())return false;cancelTrip();api.setNight(false);map.jumpTo({center:[135,22],zoom:api.globeZoom(),pitch:0,bearing:0});show("lobby");return true;}
    function showRecordPage(view){if(!confirmStoryExit())return false;cancelTrip();show(view);return true;}
    function clearAttraction(){const label=$("[data-ef-attraction]");label.hidden=true;label.textContent="";delete root.dataset.attractionTheme;}
    function renderAttraction(site){
      const a=attractionFor(site,!!route?.night),label=$("[data-ef-attraction]");
      if(!a){clearAttraction();return;}
      label.textContent=a.title+" ｜ 観察： "+a.focus;
      label.hidden=false;root.dataset.attractionTheme=a.theme;
    }
    function resetTheater(){resetSceneryReveal();root.classList.remove("ef-theater-active");delete root.dataset.theaterPhase;$("[data-ef-theater-progress]").hidden=true;$(".ef-theater-sweep").hidden=true;$("[data-ef-flight-atmosphere]").hidden=true;const b=$('[data-ef="arrive-view"]');b.hidden=true;b.disabled=true;}
    function drawTheater(phase){
      if(!route?.theater||mode!=="flying"){resetTheater();return;}
      const cue=theaterCue(phase,stops[index],index,stops.length),progress=$("[data-ef-theater-progress]");if(!cue){resetTheater();return;}
      const atmospheric=!gentle&&!route.night;
      root.classList.toggle("ef-theater-active",atmospheric);root.dataset.theaterPhase=phase;
      $("[data-ef-flight-atmosphere]").hidden=!atmospheric;
      progress.hidden=false;$(".ef-theater-sweep").hidden=gentle||!!route.night||!["depart","approach","view"].includes(phase);
      $("[data-ef-theater-label]").textContent=cue.caption;
      $("[data-ef-theater-note]").textContent=gentle?"動きひかえめ":phase==="view"?"写真・映像・地図で観賞":"地球儀と雲・光の演出（実際の飛行映像ではない）";
      const planned=new Set(phases.map(p=>p.id));
      Array.from(progress.querySelectorAll("li[data-phase]")).forEach((n,i)=>{
        const included=planned.has(n.dataset.phase),current=n.dataset.phase===phase;
        n.hidden=!included;n.classList.toggle("is-current",current);n.classList.toggle("is-complete",included&&i<cue.stage);
        if(current)n.setAttribute("aria-current","step");else n.removeAttribute("aria-current");
      });
      syncScenery();
    }
    function currentPlan(site){let origin=null;try{const c=map.getCenter();origin={lat:c.lat,lng:c.lng};}catch(e){}return theaterPlan(site,api.hasPhoto(site),!!route.night,gentle,api.globeZoom(),cinemaView(site),origin,!!route.theater);}
    function start(r,ss,immersiveOnStart=immersiveNext){
      if(!ss.length||!confirmStoryExit())return false;
      cancelTrip();route=r;stops=ss;index=0;visitedThisTrip=new Set();api.setNight(!!r.night);show("flying");syncOptions();beginStop();if(immersiveOnStart&&mode==="flying")startImmersive();
      return true;
    }
    function featuredSites(){return (cinemaLib?.FEATURE_KEYS||cinemaLib?.KEYS||[]).map(k=>byKey.get(k)).filter(Boolean);}
    function startFeatured(immersiveOnStart=immersiveNext){
      const ss=featuredSites();if(!ss.length)return false;
      return start({id:"free",title:"絶景シネマの旅",fullCinema:true,theater:true,keys:ss.map(s=>s.key)},ss,immersiveOnStart);
    }
    function renderLeg(){
      const leg=flightLeg(stops,index),from=$("[data-ef-leg-current]"),next=$("[data-ef-leg-next]");
      from.textContent=leg?.previous?"前の遺産から "+legDistanceLabel(leg.incomingKm)+"（地球上の最短距離）":"今回の旅の出発地点";
      next.textContent=leg?.next?"次： "+leg.next+" · "+legDistanceLabel(leg.outgoingKm):"この旅の最後の地点";
    }
    function setFlightSettings(open,restore=false){
      if(open)setObservationInfo(false);
      const toggle=$('[data-ef="flight-settings"]'),panel=$("[data-ef-flight-settings]");
      const focused=panel.contains(document.activeElement);
      panel.hidden=!open;toggle.setAttribute("aria-expanded",String(!!open));
      toggle.textContent=open?"設定を閉じる":"設定・展示";
      if(!open&&restore&&focused)toggle.focus({preventScroll:true});
    }
    // A disclosure over the current scene. It never restarts the flight or its media.
    function syncObservationView(){
      const active=mode==="flying"&&wideView,panel=$("#ef-observe-panel"),bar=$("[data-ef-observe-bar]"),toggle=$('[data-ef="observe-info"]');
      const panelFocused=panel.contains(document.activeElement),barFocused=bar.contains(document.activeElement);
      if(!active)observeOpen=false;
      const opened=active&&observeOpen;
      root.classList.toggle("ef-observe-open",opened);bar.hidden=!active;$(".ef-hud").hidden=active;
      panel.hidden=active&&!opened;$("[data-ef-observe-panel-head]").hidden=!opened;
      toggle.setAttribute("aria-expanded",String(opened));toggle.textContent=opened?"見どころを閉じる":"見どころ・出典";
      const record=$('[data-ef="discovery-current"]');record.hidden=!discovery||!currentDiscoveryRef();
      if(active){
        const s=stops[index],name=s?.name||"空の旅",phase=phases[phaseIndex]?.id;
        const stage=paused?"一時停止中":({depart:"離陸",cross:"移動中",approach:"接近中",view:"観賞中"}[phase]||"出発の準備");
        const medium=root.dataset.scenery==="film"?cinemaLib?.FILMS[s?.key]?.kind||"実写映像":root.dataset.scenery==="photo"?"写真":"地球儀";
        const state=(index+1)+" / "+stops.length+" · "+stage+" · "+medium;
        const title=$("[data-ef-observe-name]"),status=$("[data-ef-observe-state]");
        if(title.textContent!==name)title.textContent=name;if(status.textContent!==state)status.textContent=state;
      }
      if(active&&!opened&&panelFocused)toggle.focus({preventScroll:true});
      else if(!active&&mode==="flying"&&barFocused)$('[data-ef="wide"]').focus({preventScroll:true});
    }
    function setObservationInfo(open,restore=false){
      observeOpen=mode==="flying"&&wideView&&!!open;
      if(observeOpen)setFlightSettings(false,true);
      syncObservationView();
      if(!observeOpen&&restore&&mode==="flying"&&wideView)$('[data-ef="observe-info"]').focus({preventScroll:true});
    }
    function syncViewActions(){
      const b=$('[data-ef="replay-view"]'),enabled=mode==="flying"&&phases[phaseIndex]?.id==="view";
      if(!enabled&&document.activeElement===b)$('[data-ef="pause"]').focus({preventScroll:true});
      b.disabled=!enabled;b.hidden=!enabled;b.title=enabled?"この地点の観賞を最初から再開します":"目的地に到着すると、景色をもう一度見られます";
      const arrive=$('[data-ef="arrive-view"]'),canArrive=mode==="flying"&&!!route?.theater&&!enabled&&phases.some(p=>p.id==="view");
      if(!canArrive&&document.activeElement===arrive&&enabled)b.focus({preventScroll:true});
      arrive.hidden=!canArrive;arrive.disabled=!canArrive;
    }
    function beginStop(){
      setFlightSettings(false,true);setObservationInfo(false);resetSceneryReveal();cinema?.reset();
      const s=stops[index];if(!s){finish();return;}
      clearScene();warm(sceneFor(s,!!route.night,photoOn));
      // Fetch one upcoming scene early, never the entire catalog.
      if(stops[index+1])warm(sceneFor(stops[index+1],!!route.night,photoOn));
      phases=currentPlan(s);phaseIndex=0;remaining=phases[0].ms;manualSkip=false;
      $("[data-ef-course]").textContent=route.title;
      $("[data-ef-country]").textContent=s.country||"世界遺産";
      $("[data-ef-name]").textContent=s.name;renderAttraction(s);
      $("[data-ef-step]").textContent=(index+1)+" / "+stops.length;renderLeg();syncViewActions();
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
      if(phases[phaseIndex]?.tilt&&!summit){
        phaseIndex++;remaining=phases[phaseIndex].ms;
      }
      const ph=phases[phaseIndex];if(!ph)return;syncViewActions();
      if(ph.tilt&&summit?.waiting){waitForSummit();return;}
      if(ph.hold){
        const id=++token;
        map.setPitch(75);
        startedAt=performance.now();
        timer=setTimeout(()=>{
          if(id!==token||paused||mode!=="flying")return;
          phaseIndex++;remaining=phases[phaseIndex].ms;runPhase();
        },remaining);
        return;
      }
      const msg={depart:"空の旅へ出発します",cross:route.night?"地球の昼と夜を移動中":"雲の向こうへ、移動中",approach:"目的地に近づいています",view:"景色をじっくり見てみよう"}; const cue=route.theater?theaterCue(ph.id,stops[index],index,stops.length):null;$("[data-ef-status]").textContent=cue?.title||msg[ph.id];drawTheater(ph.id);
      applyRelief();
      const s=stops[index];
      const clip=cinemaClip(s);
      const story=$("[data-ef-story]");story.hidden=true;
      if(ph.id==="view"){
        const observation=$("[data-ef-observation]");observation.textContent=guideFor(s,!!route.night).caption;observation.hidden=false;
        if(!showScene(s)){clearScene();observation.textContent=guideFor(s,!!route.night).caption;observation.hidden=false;}
        if(clip&&cinema?.prepare(clip,filmQuality))cinema.play();else if(!clip)cinema?.reset();
        if(clip&&cinema?.active()){observation.textContent=clip.caption;observation.hidden=false;}
        const chapter=storyChapter(route.story,index);story.textContent=chapter;story.hidden=!chapter;
        if(narrationOn)narrate(s);
      }else{clearScene();if(ph.id==="approach"&&clip)cinema?.prepare(clip,filmQuality);else if(ph.id==="cross"||ph.id==="depart")cinema?.reset();}
      root.classList.remove("ef-scene-paused");
      root.classList.toggle("ef-crossing",ph.id==="cross"&&!gentle&&!route.night);
      if(soundOn&&!startFlightSound()){soundOn=false;syncOptions();}
      const id=++token;startedAt=performance.now();const ms=Math.max(0,remaining);
      let camera=ph.camera;
      if(summit&&ph.tilt)camera={...camera,pitch:75,easing:fujiTilt};
      else if(summit&&ph.id==="view")camera={...camera,pitch:75};
      else if(atFuji()&&ph.id==="approach")camera={...camera,pitch:42};
      try{if(gentle){map.jumpTo(ph.camera);}else{map[ph.method]({...camera,duration:ms,essential:false});}}catch(e){restoreSummit();try{map.jumpTo({...ph.camera,pitch:0,bearing:0});}catch(e2){api.message("地球儀の表示を続けられませんでした");close();return;}}
      timer=setTimeout(()=>{if(id!==token||paused||mode!=="flying")return;map.stop();root.classList.remove("ef-crossing");
        if(ph.id==="view"){stopNarration();record();if(route.timeTravel&&TIME[s.key]){enterTime();return;}index++;beginStop();}
        else{
          if(ph.tilt&&summit)phases.splice(phaseIndex+1,0,{...ph,hold:true,ms:2000});
          else addSummit(ph);
          phaseIndex++;remaining=phases[phaseIndex].ms;runPhase();}
      },ms+60);
    }
    function pause(){
      if(mode!=="flying")return;
      if(paused){paused=false;$('[data-ef="pause"]').textContent="一時停止";runPhase();}
      else{remaining=Math.max(0,remaining-(performance.now()-startedAt));paused=true;stopPhase();$("[data-ef-status]").textContent="一時停止中";$('[data-ef="pause"]').textContent="再開";}
      syncObservationView();syncImmersive();
    }
    // Shorten only the current leg's map transition; do not skip the site or award a visit.
    function arriveView(){
      if(mode!=="flying"||!route?.theater||!stops[index]||phases[phaseIndex]?.id==="view")return;
      const target=phases.findIndex(p=>p.id==="view");if(target<0)return;
      setObservationInfo(false);stopPhase();cinema?.reset();clearScene();resetSceneryReveal();
      phaseIndex=target;remaining=phases[target].ms;paused=false;
      const approach=phases.find(p=>p.id==="approach")||phases[target];
      try{map.jumpTo(approach.camera);}catch(e){/* runPhase retains the existing camera fallback */}
      $('[data-ef="pause"]').textContent="一時停止";
      runPhase();if(mode==="flying")$('[data-ef="replay-view"]').focus({preventScroll:true});
    }
    function replayView(){
      if(mode!=="flying"||phases[phaseIndex]?.id!=="view"||!stops[index])return;
      setObservationInfo(false);stopPhase();cinema?.reset();clearScene();resetSceneryReveal();
      paused=false;remaining=phases[phaseIndex].ms;manualSkip=false;$('[data-ef="pause"]').textContent="一時停止";
      runPhase();
    }
    function skip(){if(mode!=="flying")return;stopPhase();manualSkip=true;paused=false;$('[data-ef="pause"]').textContent="一時停止";index++;beginStop();}
    function startStory(id){
      const story=storyFor(id),ss=story?routeSites(story,sites):[];
      if(!story||ss.length!==story.keys.length)return false;
      return start({id:"free",title:story.title,keys:story.keys,story},ss);
    }
    function renderStoryResult(){
      const out=$("[data-ef-story-result]");out.replaceChildren();out.hidden=!route?.story;if(!route?.story)return;
      out.append(el("h3","","旅のふり返り"),el("p","",route.story.reflection),el("p","ef-note","見た景色や資料から考えたことを書こう。個人情報は入力しないでね。メモは端末に自動保存されません。次の旅や退出の前に書き出して保存できます。"));
      const list=el("div","ef-story-notes");
      stops.forEach((s,i)=>{
        const label=el("label","ef-story-note");
        label.append(el("strong","","第"+(i+1)+"章　"+s.name),el("span","ef-note",visitedThisTrip.has(s.key)?"観賞完了":"観賞未完了：あとで資料を調べて書いてもOK"),el("span","",storyChapter(route.story,i)));
        const area=el("textarea","");area.maxLength=1000;area.rows=3;area.dataset.efStoryNote=String(i);area.placeholder="わかったこと・気づいたこと";label.append(area);list.append(label);
      });
      const label=el("label","ef-story-note");label.append(el("strong","","旅全体のふり返り"));const area=el("textarea","");area.maxLength=1000;area.rows=4;area.dataset.efStoryReflection="";area.placeholder="比べて気づいたこと・次に調べたいこと";label.append(area);list.append(label);out.append(list);
      const status=el("p","ef-note");status.dataset.efStoryStatus="";status.setAttribute("role","status");
      out.append(button("探検の記録を書き出す","story-export"),status);
    }
    function exportStory(){
      if(mode!=="done"||!route?.story)return;
      const notes=Array.from(root.querySelectorAll("[data-ef-story-note]")).map(a=>a.value);
      const report=storyReport(route.story,stops,visitedThisTrip,notes,$("[data-ef-story-reflection]")?.value);
      if(!report)return;
      try{const url=URL.createObjectURL(new Blob([report],{type:"text/plain;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="earth-story-report.txt";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);$("[data-ef-story-status]").textContent="記録の書き出しを開始しました。";}
      catch(e){$("[data-ef-story-status]").textContent="記録を書き出せませんでした。メモをコピーして保存してね。";}
    }
    function nextParkChoices(){return parkNextChoices(stops,visitedThisTrip,SCENES,TIME,cinemaLib?.FILMS||{},window.EarthMuseum?.GEOLOGY_KEYS||[]).filter(a=>a.kind==="missions"?!!expedition:!!museum);}
    function renderNextPark(){
      const out=$("[data-ef-next-park]");out.replaceChildren();const choices=nextParkChoices();out.hidden=!choices.length;
      if(!choices.length)return;
      out.append(el("span","ef-kicker","NEXT ADVENTURE"),el("h3","","次の冒険へ"),el("p","ef-note","観賞完了した遺産の展示や、これまでの探検の記録を見に行けるよ。"));
      const grid=el("div","ef-next-park-grid");
      for(const a of choices){const b=button("","park-next",a.id);b.append(el("strong","",a.title+" →"),el("span","",a.description));grid.append(b);}out.append(grid);
      if(discovery)out.append(el("p","ef-note","展示や比較で「発見をまとめる」を押すと、出典付きの発見シートを保存・印刷できるよ。"),button("保存した発見シートを見る","discovery-list"));
    }
    function launchNextPark(id){
      if(mode!=="done")return;
      const a=nextParkChoices().find(x=>x.id===id);if(!a)return;
      if(a.kind==="missions")openExpedition();
      else if(a.kind==="geology")openExhibit(a.key,"geology-theater");
      else if(a.kind==="atlas")openAtlas(a.keys);
      else if(a.kind==="history")openExhibit(a.key,"compare");
      else if(a.kind==="film")openExhibit(a.key,"film");
    }
    function finish(){
      flownCourses.add(choiceId(route));renderChoices(true);
      resetTheater();clearAttraction();stopPhase();cinema?.reset();clearScene();setRelief(false);sound.close();paused=false;$('[data-ef="pause"]').textContent="一時停止";
      if(route.id!=="free"&&stops.every(s=>visitedThisTrip.has(s.key)&&(!route.timeTravel||timeSeen.has(s.key)))){passport.completed[route.id]=(passport.completed[route.id]||0)+1;persist();}
      $("[data-ef-summary]").textContent=route.title+"で "+visitedThisTrip.size+" か所を訪れました。"+(route.timeTravel?" 時の扉を "+timeSeen.size+" か所で開きました。":"")+"気になる世界遺産をもっと調べよう。";
      const theaterResult=$("[data-ef-theater-result]");theaterResult.replaceChildren();theaterResult.hidden=!route.theater;if(route.theater){theaterResult.append(el("span","ef-kicker","EARTH THEATER · JOURNEY COMPLETE"),el("strong","","空の旅から、おかえりなさい。"),el("span","ef-note",visitedThisTrip.size+" / "+stops.length+" 地点を観賞完了。気になる景色は展示室で、もう一度じっくり見てね。"));}
      renderStoryResult();renderNextPark();
      const out=$("[data-ef-arrivals]");out.replaceChildren();
      stops.filter(s=>visitedThisTrip.has(s.key)).forEach(s=>{const b=button("","museum-site",s.key);b.append(el("strong","",s.name),el("span","",s.country+" · 展示室で観察"));out.append(b);});
      $('[data-ef-view="done"] [data-ef="tour-edit"]').hidden=!route?.customTour;
      show("done");syncOptions();
    }
    // The map attribution can gain lines when tiles load or the viewport rotates.
    const mapCredit=wrap.querySelector("#attrib");
    function positionImmersiveCredit(){
      if(!immersive||!mapCredit)return;
      const clearance=root.getBoundingClientRect().bottom-mapCredit.getBoundingClientRect().top;
      root.style.setProperty("--ef-map-clearance",Math.ceil(clearance)+"px");
    }
    const creditObserver=window.ResizeObserver?new ResizeObserver(positionImmersiveCredit):null;
    function syncImmersive(){
      if(!immersive)return;
      const credit=$(".ef-immersive-credit"),medium=root.dataset.scenery;
      const source=medium==="film"?$("[data-ef-film-credit]"):medium==="photo"?$("[data-ef-photo-credit]"):null;
      credit.replaceChildren(...(source&&!source.hidden?[...source.childNodes].map(n=>n.cloneNode(true)):[]));
      credit.hidden=!credit.childNodes.length;
      $('[data-ef="immersive-pause"]').textContent=paused?"再開":"一時停止";
    }
    function revealImmersive(){
      if(!immersive)return;
      const menu=$(".ef-immersive-menu");menu.hidden=false;root.classList.remove("ef-immersive-idle");clearTimeout(immersiveTimer);
      immersiveTimer=setTimeout(()=>{if(!menu.contains(document.activeElement)){menu.hidden=true;root.classList.add("ef-immersive-idle");}},3500);
    }
    function endImmersive(focus=true){
      if(!immersive)return;
      immersive=false;syncFujiPhoto();syncTerrainCredit();restoreSummit();immersiveEpoch++;clearTimeout(immersiveTimer);
      creditObserver?.disconnect();
      window.removeEventListener("resize",positionImmersiveCredit);
      root.style.removeProperty("--ef-map-clearance");
      root.classList.remove("ef-immersive","ef-immersive-idle");$(".ef-immersive-surface").hidden=true;$(".ef-immersive-menu").hidden=true;
      $(".ef-immersive-credit").replaceChildren();$('[data-ef="immersive"]').setAttribute("aria-pressed","false");
      if(immersiveOwned&&document.fullscreenElement===wrap)document.exitFullscreen?.().catch(()=>{});
      immersiveOwned=false;if(focus&&mode==="flying")$('[data-ef="flight-settings"]').focus({preventScroll:true});
    }
    function startImmersive(){
      if(mode!=="flying"||immersive)return;
      setObservationInfo(false);setFlightSettings(false);immersive=true;syncFujiPhoto();syncTerrainCredit();const epoch=++immersiveEpoch;
      root.classList.add("ef-immersive");$(".ef-immersive-surface").hidden=false;$('[data-ef="immersive"]').setAttribute("aria-pressed","true");
      positionImmersiveCredit();
      if(creditObserver&&mapCredit){
        creditObserver.observe(mapCredit);
        creditObserver.observe(root);
      }else window.addEventListener("resize",positionImmersiveCredit);
      syncImmersive();$('[data-ef="immersive-menu"]').focus({preventScroll:true});revealImmersive();
      if(!document.fullscreenElement&&wrap.requestFullscreen)try{Promise.resolve(wrap.requestFullscreen()).then(()=>{if(epoch===immersiveEpoch&&immersive)immersiveOwned=document.fullscreenElement===wrap;else if(document.fullscreenElement===wrap&&!fullOwned)document.exitFullscreen?.().catch(()=>{});}).catch(()=>{});}catch{}
    }
    $(".ef-immersive-surface").addEventListener("click",e=>{if(!e.target.closest("button,a"))revealImmersive();});
    $(".ef-immersive-menu").addEventListener("focusout",()=>revealImmersive());
    $('[data-ef="immersive-menu"]').addEventListener("focus",()=>revealImmersive());
    $(".ef-immersive-surface").addEventListener("pointermove",e=>{if(e.pointerType==="mouse"&&root.classList.contains("ef-immersive-idle"))revealImmersive();});
    async function full(){try{if(document.fullscreenElement===wrap){await document.exitFullscreen();fullOwned=false;}else if(wrap.requestFullscreen&&!document.fullscreenElement){await wrap.requestFullscreen();if(mode==="closed"){if(document.fullscreenElement===wrap&&document.exitFullscreen)await document.exitFullscreen();return;}fullOwned=true;}else{$('[data-ef="full"]').textContent="画面いっぱい";} }catch(e){$('[data-ef="full"]').textContent="画面いっぱい";}if(map)map.resize();}
    entry.addEventListener("click",()=>{try{open();}catch(e){console.warn("Earth Flight open failed",e);if(snapshot&&mode!=="closed"){try{close();}catch(e2){}}api.message("この端末ではフライトを開始できませんでした。");}});
    root.addEventListener("click",e=>{
      const b=e.target.closest("button[data-ef]");if(!b)return;const k=b.dataset.efKey;
      switch(b.dataset.ef){
      case "exit":close();break;
      case "park":returnToPark();break;
      case "park-next":launchNextPark(k);break;
      case "discovery-current":{const ref=currentDiscoveryRef();if(ref)openDiscovery(ref);break;}
      case "discovery-list":openDiscovery();break;
      case "full":full();break;
      case "lobby":lobby();break;
      case "immersive-feature":if(mode==="lobby")startFeatured(true);break;
      case "immersive-course":{
        const r=choices.find(r=>choiceId(r)===k);
        if((mode==="lobby"||mode==="done")&&r){
          if(r===cinemaTour)startCinemaTour(true);
          else start(r,routeSites(r,sites),true);
        }
        break;
      }
      case "course-jump":{const h=$("#ef-course-title");h.scrollIntoView({block:"start",behavior:"instant"});h.focus({preventScroll:true});break;}
      case "passport":showRecordPage("passport");break;
      case "sources":showRecordPage("sources");break;
      case "museum":openExhibit();break;
      case "expedition":openExpedition();break;
      case "museum-site":openExhibit(k);break;
      case "museum-current":if(stops[index])openExhibit(stops[index].key,mode==="time"?(timeTab==="archive"?"history":timeTab==="then"?"guide":"now"):"now");break;
      case "time-revisit":revisitTime(k);break;
      case "time-tab":if(mode==="time"&&["now","archive","then"].includes(k)){timeTab=k;timeZoom=false;renderTime();$('[data-ef="time-tab"][data-ef-key="'+k+'"]')?.focus({preventScroll:true});}break;
      case "time-zoom":if(mode==="time"){timeZoom=!timeZoom;renderTime();$('[data-ef="time-zoom"]')?.focus({preventScroll:true});}break;
      case "art-clear":if(mode==="time"&&localArt.has(k)){URL.revokeObjectURL(localArt.get(k));localArt.delete(k);renderTime();}break;
      case "time-answer":if(mode==="time"){const s=stops[index],n=Number(k);if(s&&TIME[s.key]&&Number.isInteger(n)&&n>=0&&n<TIME[s.key].choices.length&&!Object.hasOwn(timeStamps,s.key)){timeAnswer=n;if(timeCheck(s.key,n)){timeStamps[s.key]=new Date().toISOString();persistTime();}renderTime();const f=$('[data-ef="time-answer"][data-ef-key="'+n+'"]');if(f&&!f.disabled)f.focus({preventScroll:true});else $('[data-ef="time-next"]')?.focus({preventScroll:true});}}break;
      case "time-next":nextTime();break;
      case "photos":photoSetting(!photoOn);if(mode==="lobby")renderRoutes();break;
      case "film":if(cinema&&!gentle&&photoOn){filmQuality=cinemaLib.nextMode(filmQuality);cinema.reset();syncOptions();if(mode==="lobby")renderRoutes();if(mode==="flying"&&!paused){const s=stops[index],clip=cinemaClip(s),ph=phases[phaseIndex]?.id;if(clip&&["approach","view"].includes(ph)&&cinema.prepare(clip,filmQuality)&&ph==="view")cinema.play();}}break;
      case "film-tour":startCinemaTour();break;
      case "narration":narrationOn=!narrationOn;syncOptions();if(!narrationOn){stopNarration();$("[data-ef-voice-note]").textContent="";}else if(mode==="flying"&&!paused&&phases[phaseIndex]?.id==="view")narrate(stops[index]);break;
      case "story-route":if(mode==="lobby")startStory(k);break;
       case "story-export":exportStory();break;
       case "route":{const r=ROUTES.find(r=>r.id===k);if(!r)break;if(r.id==="free"){freeStyle="auto";freeCount=12;$("[data-ef-search]").value="";show("free");}else start(r,routeSites(r,sites));break;}
      case "site":{const s=byKey.get(k);if(s)start(ROUTES.find(r=>r.id==="free"),[s]);break;}
      case "free-style":if(mode==="free"&&["auto","pilot","tour"].includes(k)){freeStyle=k;renderFree();}break;
       case "tour-edit":if(["lobby","done","free"].includes(mode))editTour();break;
       case "tour-toggle":updateTour(k,tourKeys.includes(k)?"remove":"add");break;
       case "tour-up":updateTour(k,"up");break;
       case "tour-down":updateTour(k,"down");break;
       case "tour-remove":updateTour(k,"remove");break;
       case "tour-clear":if(mode==="free"&&freeStyle==="tour"&&tourKeys.length&&window.confirm("選んだ旅程だけをすべて外しますか？ 訪問記録は残ります。")){tourKeys=[];persistTour();renderFree();$("[data-ef-search]").focus();}break;
       case "tour-export":exportTour();break;
       case "tour-start":if(mode==="free"&&freeStyle==="tour"&&tourKeys.length>=2){const ss=normalizeTour(tourKeys,sites).map(key=>byKey.get(key)).filter(Boolean);if(ss.length>=2)start({id:"free",title:"自分だけの世界旅行",customTour:true,keys:ss.map(s=>s.key)},ss);}break;
      case "pilot-site":{const s=byKey.get(k);if(s)startPilot(s);break;}
      case "pilot-step":if(e.detail===0)actPilot(k);break;
      case "pilot-speed":if(mode==="pilot"&&pilotState&&["0","1","2"].includes(k)){pilotState.speed=Number(k);syncOptions();}break;
      case "pilot-look":if(mode==="pilot"&&pilotState&&!gentle){pilotState.look=!pilotState.look;updatePilot();}break;
      case "pilot-reset":if(mode==="pilot"&&pilotSite){const speed=pilotState.speed;releasePilot();pilotState=pilotInitial(pilotSite,pilotPhoto);pilotState.speed=speed;updatePilot();}break;
      case "pilot-auto":if(mode==="pilot"&&pilotSite){const s=pilotSite;start(ROUTES.find(r=>r.id==="free"),[s]);}break;
      case "pilot-arrive":arrivePilot();break;
      case "flight-settings":if(mode==="flying")setFlightSettings($("[data-ef-flight-settings]").hidden);break;
      case "immersive-next":immersiveNext=!immersiveNext;syncOptions();break;
      case "immersive":startImmersive();break;
      case "immersive-menu":revealImmersive();break;
      case "immersive-pause":pause();syncImmersive();revealImmersive();break;
      case "immersive-exit":endImmersive();break;
      case "wide":setObservationInfo(false);wideView=!wideView;setFlightSettings(false,true);syncOptions();break;
      case "observe-info":setObservationInfo(!observeOpen);break;
      case "observe-close":setObservationInfo(false,true);break;
      case "more":freeCount+=24;renderFree();break;
      case "detail":if(close()!==false)api.select(k);break;
      case "pause":pause();break;
      case "next":skip();break;
       case "arrive-view":arriveView();break;
       case "replay-view":replayView();break;
      case "terrain":if(!terrainFailed&&!gentle){terrainOn=!terrainOn;syncOptions();if(mode==="flying")applyRelief();}break;
      case "sound":soundOn=!soundOn;if(!soundOn)sound.quiet();else if(!sound.arm())soundOn=false;else if(mode==="flying"&&!paused&&!startFlightSound())soundOn=false;syncOptions();break;
      case "gentle":gentle=!gentle;if(gentle){cinema?.reset();setRelief(false);}syncOptions();if(mode==="flying"){const wasPaused=paused,oldPhase=phases[phaseIndex]?.id;stopPhase();const s=stops[index];phases=currentPlan(s);phaseIndex=phaseForMode(phases,oldPhase);remaining=phases[phaseIndex].ms;drawTheater(phases[phaseIndex].id);syncViewActions();if(!wasPaused)runPhase();}else if(mode==="lobby")renderRoutes();else if(mode==="pilot"){releasePilot();updatePilot();}break;
      }
    });
    $("[data-ef-search]").addEventListener("input",()=>{freeCount=12;renderFree();});
    root.addEventListener("pointerdown",e=>{
      const b=e.target.closest('[data-ef="pilot-step"]');
      if(mode!=="pilot"||!b||e.button!==0||pilotPointer!==null)return;
      e.preventDefault();releasePilot();pilotPointer=e.pointerId;b.classList.add("is-held");
      try{b.setPointerCapture(e.pointerId);}catch(err){}
      const action=b.dataset.efKey;actPilot(action);
      pilotHoldDelay=setTimeout(()=>{if(pilotPointer===e.pointerId&&mode==="pilot")pilotHold=setInterval(()=>actPilot(action),220);},380);
    });
    const pointerDone=e=>{if(e.pointerId===pilotPointer)releasePilot();};
    root.addEventListener("pointerup",pointerDone);root.addEventListener("pointercancel",pointerDone);root.addEventListener("lostpointercapture",pointerDone);
    window.addEventListener("pointerup",pointerDone);window.addEventListener("blur",releasePilot);
    const pilotKeys={ArrowUp:"forward",w:"forward",ArrowDown:"back",s:"back",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right",q:"out",e:"in"};
    
    document.addEventListener("keydown",e=>{
      if(discovery?.active()||entrance?.active()||expedition?.active()||museum?.active()||mode==="closed")return;
      if(mode==="pilot"&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const key=pilotKeys[e.key]||pilotKeys[e.key.toLowerCase()];if(key){e.preventDefault();e.stopImmediatePropagation();actPilot(key);return;}}
      if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();if(immersive){endImmersive();return;}if(observeOpen){setObservationInfo(false,true);return;}close();}
      else if(e.key==="Tab"){
        const focusables=[...wrap.querySelectorAll('button:not(:disabled),input,textarea,a[href]')].filter(n=>n.getClientRects().length&&!n.closest("[inert]"));
        if(focusables.length){const first=focusables[0],last=focusables[focusables.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
      }else if(e.key==="ArrowRight"||e.key==="ArrowLeft")e.stopPropagation();
    },true);
    document.addEventListener("visibilitychange",()=>{if(document.hidden){releasePilot();if(mode==="flying"&&!paused)pause();}});
    document.addEventListener("fullscreenchange",()=>{if(immersive&&immersiveOwned&&document.fullscreenElement!==wrap)endImmersive();if(map&&mode!=="closed"){map.resize();if(mode==="pilot")updatePilot();$('[data-ef="full"]').textContent=document.fullscreenElement===wrap?"全画面を解除":"全画面";}});
    if(window.EarthMuseum){
      museum=window.EarthMuseum.mount({
        sites,scenes:SCENES,time:TIME,art:RECONSTRUCTIONS,films:cinemaLib?.FILMS||{},storage:localStorageSafe(),park:returnToPark,
        guide:s=>guideFor(s).caption,photos:()=>photoOn,setPhotos:photoSetting,
        discovery:window.EarthDiscovery?ref=>openDiscovery(ref):null,discoveryActive:()=>!!discovery?.active(),
        canTravel:()=>mode==="closed"?!!api.getMap():!!map&&["lobby","done","passport"].includes(mode),
        details:k=>{if(mode!=="closed"&&close()===false)return;api.select(k);},
        travel:(k,isTime)=>{const s=byKey.get(k);if(!s)return;if(mode==="closed")open();if(mode==="closed"||!map)return;if(isTime)revisitTime(k);else start(ROUTES.find(r=>r.id==="free"),[s]);},
        onClose:()=>{if(mode==="passport")renderPassport();},
        openMissions:()=>{if(expedition){museum.close();openExpedition("museum");}}
      });
      document.getElementById("ef-museum-entry")?.addEventListener("click",()=>openExhibit());
    }else{
      const b=document.getElementById("ef-museum-entry");if(b)b.hidden=true;
      $$('[data-ef="museum"],[data-ef="museum-current"]').forEach(b=>b.hidden=true);
    }
    if(window.EarthDiscovery){
      discovery=window.EarthDiscovery.mount({resolveContext:resolveDiscovery,storage:localStorageSafe(),photos:()=>photoOn,onReturn:returnToDiscoverySource,onChange:()=>{if(mode==="passport")renderPassport();}});
    }
    if(window.EarthExpedition){
      expedition=window.EarthExpedition.mount({
        sites,routes:ROUTES,timeKeys:Object.keys(TIME),photoKeys:Object.keys(SCENES),
        scaleTotal:()=>museum?.stats().scale?.total||6,
        progress:()=>({visits:Object.keys(passport.visits),routes:Object.keys(passport.completed).filter(k=>passport.completed[k]>0),pilot:Object.keys(pilotStamps),time:Object.keys(timeStamps),observed:museum?.stats().keys||[],scale:museum?.stats().scale?.completed||0}),
        canLaunch:canExpeditionLaunch,launch:launchExpedition,park:returnToPark,
        onClose:reason=>{const origin=expeditionOrigin;expeditionOrigin="";if(reason==="user"&&origin==="museum"){openExhibit();return;}if(mode==="lobby")renderRoutes();if(mode==="passport")renderPassport();}
      });
      document.getElementById("ef-expedition-entry")?.addEventListener("click",()=>openExpedition());
    }else{
      const entry=document.getElementById("ef-expedition-entry");if(entry)entry.hidden=true;
      $$('[data-ef="expedition"]').forEach(b=>b.hidden=true);
    }
    if(window.EarthEntrance){
      let session=null;try{session=window.sessionStorage;}catch(e){}
      entrance=window.EarthEntrance.mount({
        scenes:SCENES,sites,attractions:ATTRACTIONS,films:cinemaLib?.FILMS||{},storage:localStorageSafe(),session,
        photos:()=>photoOn,setPhotos:photoSetting,
        albumRecords:keys=>{
          const scoped=(Array.isArray(keys)?keys.slice(0,12):[]).filter(k=>byKey.has(k)&&Object.hasOwn(ATTRACTIONS,k));
          const observations=museum?.albumRecords(scoped)||{};
          return Object.fromEntries(scoped.map(k=>[k,{visited:passport.visits[k]?.date||null,observed:observations[k]?.observed||null,note:observations[k]?.note||"",favorite:observations[k]?.favorite===true}]));
        },
        state:()=>{const st=expedition?.stats(),ds=discovery?.stats();return {ready:!!api.getMap(),mapStatus:api.mapStatus?.()||"loading",museum:!!museum,scale:!!museum&&!!window.EarthScale,expedition:!!expedition,cinema:!!cinemaLib?.KEYS?.length,catalog:sites.length,discovery:!!discovery,discoveryCount:ds?.count||0,
          recordCounts:{pilot:Object.keys(pilotStamps).length,time:Object.keys(timeStamps).length,timeTotal:Object.keys(TIME).length,discoveryLimit:ds?.limit??null,discoveryReadOnly:ds?.readOnly===true},
          progress:{rank:st?.rank.name||"はじめての旅人",visits:Object.keys(passport.visits).length,visitKeys:Object.keys(passport.visits),observedKeys:museum?.stats().keys||[],completed:st?.completed||0,total:st?.total||16,nextAt:st?.next?.at??null}};},
        launch:(id,options={})=>{
          if(typeof id==="string"&&id.startsWith("exhibit:")){
            const key=id.slice(8),site=byKey.get(key);
            if(!museum||!attractionFor(site))return false;
            openExhibit(key,cinemaLib?.FILMS?.[key]?"film":"now");return museum.active();
          }
          if(id==="globe")return true;
          if(id==="discovery")return openDiscovery();
          if(id==="museum"){if(!museum)return false;openExhibit(byKey.has(options.siteKey)?options.siteKey:null);return museum.active();}
          if(id==="film-gallery"){if(!museum||!cinemaLib?.KEYS?.length)return false;openExhibit(null,"film");return museum.active();}
          if(id==="history-gallery"){if(!museum)return false;openExhibit(null,"compare");return museum.active();}
          if(id==="atlas"){if(!museum)return false;return openAtlas(options.keys||[]);}
          if(id==="gallery"||id==="geology"){if(!museum)return false;openExhibit(null,id);return museum.active();}
          if(id==="scale"){if(!museum||!window.EarthScale)return false;openExhibit();if(!museum.active())return false;museum.openScale();return true;}
          if(id==="expedition"){if(!expedition)return false;openExpedition();return expedition.active();}
          if(!api.getMap())return false;
          if(mode==="closed")open();
          if(mode==="closed"||!map)return false;
          if(typeof id==="string"&&id.startsWith("ride:")){
            const key=id.slice(5),site=byKey.get(key),a=attractionFor(site);
            if(!a){close();return false;}
            start({id:"free",title:a.title,fullCinema:true,theater:true,keys:[key]},[site]);return true;
          }
          if(id==="flight"){show("lobby");return true;}
          if(typeof id==="string"&&id.startsWith("story-")){const ok=startStory(id.slice(6));if(!ok)close();return ok;}
          if(["route-japan","route-world","route-nature","route-history"].includes(id)){const r=ROUTES.find(x=>x.id===id.slice(6));const ss=r?routeSites(r,sites):[];if(!ss.length){close();return false;}start(r,ss);return true;}
           if(id==="cinema"){const ok=startFeatured(options.immersive??immersiveNext);if(!ok)close();return ok;}
          if(id==="tour")return editTour();
           if(id==="pilot"){freeStyle="pilot";freeCount=12;$("[data-ef-search]").value="";show("free");return true;}
          if(id==="time"){const r=ROUTES.find(r=>r.id==="time");if(!r)return false;const ss=routeSites(r,sites);if(!ss.length)return false;start(r,ss);return true;}
          if(id==="passport")return showRecordPage("passport");
          return false;
        },
        failed:()=>{if(mode!=="closed"&&snapshot)try{close();}catch(e){}}
      });
      const b=document.getElementById("ef-entrance-entry");b?.addEventListener("click",()=>{if(!entrance.open())api.message("この端末では入口を開けません。下のボタンから体験を選んでね。");});
      requestAnimationFrame(()=>{if(mode==="closed"&&!museum?.active()&&!expedition?.active()&&!discovery?.active())entrance.maybeOpen(location.hash);});
    }else{const b=document.getElementById("ef-entrance-entry");if(b)b.hidden=true;$('[data-ef="park"]').hidden=true;}
    syncOptions();
    return {active:()=>mode!=="closed"||!!museum?.active()||!!expedition?.active()||!!entrance?.active()||!!discovery?.active(),mapActive:()=>mode!=="closed",close};
  }
  return {VERSION,fujiTilt,ROUTES,STORY_ROUTES,storyFor,storyChapter,storyReport,SCENES,COVERS,TIME,RECONSTRUCTIONS,reconstructionFor,validLocalArt,SCORE,SOUND_SCENES,soundScene,soundTexture,scorePlan,makeSound,pilotDestination,pilotDistance,pilotBearing,pilotInitial,pilotStep,pilotRadius,pilotArrived,pilotDirection,compassName,readPilotStamps,readTimeStamps,timeCheck,timeImage,guideFor,sceneFor,routeSites,searchSites,duration,cameraPlan,cameraProfile,ATTRACTIONS,attractionFor,theaterPlan,phaseForMode,theaterCue,parkNextChoices,flightDiscoveryContext,flightLeg,legDistanceLabel,cinemaBudget,TOUR_KEY,TOUR_MAX,normalizeTour,readTour,changeTour,tourDistance,readPassport,mount,validSite};
})();
  if(typeof module==='object'&&module.exports)module.exports=lib;
  else root.EarthFlight=lib;
})(typeof window!=='undefined'?window:globalThis);
