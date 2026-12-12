/* Earth Museum 1.26.0 */
(function(root){const m=(function museumModule(){
  "use strict";
  const VERSION="1.26.0",STORAGE="sekaiisan-museum-v1";
  const DIMENSIONS=Object.freeze({"w-120":[5848,4387],"w-308":[6327,4200],"w-252":[4000,3000],fuji:[3245,1729],"w-438":[2304,1536],"w-668":[4328,2212],"w-86":[1833,1208],"w-75":[3264,2448],"w-274":[6048,3417],"w-303":[8832,4171],"w-154":[2272,1704],himeji:[8192,6144]});
  const ARCHIVES=Object.freeze({"w-86":[3432,2494],"w-668":[1390,1080],"w-274":[3072,1910],himeji:[2403,1631]});
  const GUIDES=Object.freeze({
    "w-120":["山と氷河","雪や氷はどんな場所に集まっている？","高い峰・谷・氷河の表面を見比べよう。"],
    "w-308":["氷河と谷","谷を囲む岩壁や滝にはどんな特徴がある？","平らな谷底と切り立った岩壁を比べよう。"],
    "w-252":["左右の配置","タージ・マハルには左右対称に見える部分があるかな？","中心の建物・塔・庭園の配置を見比べよう。"],
    fuji:["山の形","山頂から裾野にかけて、斜面の形はどう変わる？","斜面の形・雪の境目・周りの山々を見比べよう。富士山は信仰や芸術との関わりから登録された文化遺産だよ。"],
    "w-438":["地形と建物","長城はなぜ山の尾根に沿って続いているのかな？","城壁・階段・見張り台・周囲の地形の高低差を見てみよう。"],
    "w-668":["建物と水","寺院の周囲には、どんな形の水路や空間がある？","中心の建物・左右の配置・周囲の水や森を探そう。"],
    "w-86":["形と光","ピラミッドの明るい面と暗い面はなぜ違うのかな？","三角形の面、光の向き、石の表面を見てみよう。"],
    "w-75":["川がつくる地形","谷の壁に見える岩の層はどのように重なっている？","谷底・崖・岩の層の色の違いを見つけよう。"],
    "w-274":["山と人のくらし","急な斜面に暮らすためにどんな工夫をしたのかな？","石の建物・段々になった土地・山と谷の位置に注目。"],
    "w-303":["水と光","滝の水しぶきと虹はどこに見える？","水の落ち方・しぶき・光と虹を探そう。"],
    "w-154":["海と自然","サンゴ礁のある海の色は周りの海とどう違う？","海の色の境目やサンゴ礁の形を見よう。色は深さ以外の条件でも変わるよ。"],
    himeji:["城のつくり","城を守るためにどんな工夫があるかな？","白い壁・重なる屋根・石垣・門を見比べよう。"]
  });
  const has=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
  // Simplified geological narratives; not a measured cross-section or an eruption forecast.
  const GEOLOGY=Object.freeze({
    fuji:{theme:"火山がつくる山",intro:"富士山は成層火山。世界遺産としては信仰と芸術の価値で登録された文化遺産だよ。",steps:[
      ["以前の火山","富士山ができる前にも、この地域には火山があった。","山の下にも昔の火山の記録が残っているよ。今の写真から直接見えるとは限らない。"],
      ["噴火と溶岩","何度も噴火し、溶岩や火山灰などが積み重なって山が成長した。","山頂からすそ野までの形を見よう。"],
      ["山の形が変わる","噴火の場所や噴出物が変わり、山の形も変化した。1707年の宝永噴火では南東の山腹に火口ができ、大量の火山灰や軽石、スコリアなどが噴き出した。","山頂と山腹の違いに注目しよう。宝永噴火の噴出物は主に降り積もった火山灰や軽石など。火口の実際の位置は気象庁の資料で確かめよう。"],
      ["今の富士山","長い火山活動と侵食を経て今の姿になった。現在も活火山に分類される。","斜面の傾きやすそ野の広がりに注目しよう。"]
    ],question:"富士山の大きな山体をつくった主なはたらきは？",choices:["氷河が山を削ったこと","噴火で溶岩や火山灰などが積もったこと","海の波だけで岩が削られたこと"],answer:1,explanation:"噴火を繰り返し、溶岩や火山灰などが堆積して山が成長したよ。",sources:[["気象庁｜富士山の噴火活動史","https://www.data.jma.go.jp/vois/data/tokyo/314_Fujisan/314_history.html"],["気象庁｜富士山の概要","https://www.data.jma.go.jp/vois/data/tokyo/314_Fujisan/314_index.html"],["静岡県｜富士山のなりたち","https://www.pref.shizuoka.jp/kankosports/kanko/mtfuji/1002809/1002802/1019031.html"],["UNESCO｜登録の価値","https://whc.unesco.org/en/list/1418/"]]},
    "w-75":{theme:"川が刻む大地",intro:"グランドキャニオンの岩には、谷そのものよりずっと古い地球の記録が残っているよ。",steps:[
      ["岩ができる","古い岩の上に、長い時間をかけて堆積物が重なり、いくつもの地層になった。","崖の横方向に続く色や形の境目を探そう。"],
      ["大地が持ち上がる","地殻の動きによって、この地域は高い台地になった。","谷の両側に残る高い地形を見よう。持ち上がり方の詳細には研究が続いている。"],
      ["川が下へ削る","コロラド川が長い時間をかけて台地を深く削り、谷を形づくった。","谷底と崖の位置関係を観察しよう。"],
      ["谷が広がる","支流や雨水による侵食、風化などによって谷は広がり、今も変化している。","岩の層によって崖や斜面の形が違うことに注目。"]
    ],question:"グランドキャニオンの深い谷を刻んだ主なはたらきは？",choices:["コロラド川などによる侵食","一度だけの火山噴火","建物をつくる人の工事"],answer:0,explanation:"大地が隆起した後、川が岩を削り、支流なども谷を広げてきたよ。",sources:[["米国国立公園局｜Grand Canyon Geology","https://www.nps.gov/grca/learn/nature/grca-geology.htm"],["米国国立公園局｜Geologic Formations","https://www.nps.gov/grca/learn/nature/geologicformations.htm"]]},
    "w-308":{theme:"氷河が広げる谷",intro:"ヨセミテの切り立った岩壁と平らな谷底には、川と氷河が地形を変えてきた記録があるよ。",steps:[
      ["岩ができる","地下でマグマがゆっくり冷えて固まり、花こう岩などの岩ができた。","岩壁の色や表面を観察しよう。地下で固まった場面は今の写真では見られない。"],
      ["川が谷を刻む","山地が隆起し、川が地面を削って谷をつくった。","水が流れる場所と谷の形を考えよう。"],
      ["氷河が谷を広げる","寒い時期に氷河が繰り返し谷を流れ、岩を削って深く広いU字谷をつくった。","急な両側の壁と広い谷底の関係に注目しよう。"],
      ["氷がとけた後","氷河が後退し、谷底に堆積物がたまり、滝や広い谷の景観が残った。今も侵食や落石が起こる。","滝と谷底の高さの違いに注目しよう。"]
    ],question:"ヨセミテの深く広いU字谷をつくるのに大きく関わったものは？",choices:["砂浜に打ち寄せる波だけ","人が掘ったトンネル","谷を流れた氷河"],answer:2,explanation:"川が刻んだ谷を、何度も流れた氷河がさらに深く広く削ったよ。",sources:[["米国国立公園局｜Yosemite Geology","https://www.nps.gov/yose/learn/nature/geology.htm"],["米国国立公園局｜Geology Hut Exhibits","https://www.nps.gov/yose/learn/nature/geology-exhibits.htm"]]}
  });
  const GEOLOGY_KEYS=Object.freeze(Object.keys(GEOLOGY));
  function geologyFor(key){return has(GEOLOGY,key)?GEOLOGY[key]:null;}
  const GEOLOGY_COMPARE_QUESTIONS=Object.freeze({
    fuji:["古い火山の地形と成長中の火山をくらべ、積み重なったものを考えよう。","噴火が起こる場所や山体の形はどのように変化した？","今の富士山と昔の火山をくらべ、山体が大きくなるしくみを説明しよう。","山が成長することと、山腹に火口ができることの違いを考えよう。","噴火を繰り返すと、山の高さやすそ野はどう変わりうる？","山腹の火口と現在の山全体の形をくらべよう。"],
    "w-75":["地層ができたことと、その大地が高くなったことはどう違う？","地層が重なった大地に、川が谷を刻むと何が見えるようになる？","昔の地層の重なりと今の深い谷を結び付けて考えよう。","台地に川が流れ続けると、谷の深さはどう変わる？","高い台地が現在の広い谷になるまで、何が大地を削った？","谷を深くするはたらきと広げるはたらきをくらべよう。"],
    "w-308":["地下でできた岩が地表に現れ、川に削られるまでを考えよう。","岩ができるはたらきと、氷河が岩を削るはたらきはどう違う？","現在の谷の岩壁ができるまでに、どんな変化が重なった？","川が刻んだ谷と氷河が広げた谷をくらべよう。","川がつくった谷と現在の広い谷底の形をくらべよう。","氷河があった時期と、氷河が後退した後に残った地形をくらべよう。"]
  });
  const GEOLOGY_PAIRS=Object.freeze([[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]].map(Object.freeze));
  function geologyComparison(key,a,b){
    const g=geologyFor(key);
    if(!g||!Number.isInteger(a)||!Number.isInteger(b))return null;
    const index=GEOLOGY_PAIRS.findIndex(p=>p[0]===a&&p[1]===b);
    if(index<0)return null;
    return {a,b,before:g.steps[a],after:g.steps[b],question:GEOLOGY_COMPARE_QUESTIONS[key][index]};
  }

  // Cross-site comparisons use existing formation descriptions; they are not measurements or historical synchronizations.
  const GEOLOGY_CROSS=Object.freeze([{"id":"build-carve","label":"火山と川","slots":[["fuji",1,"加わる","斜面に沿って重なる溶岩や火山灰などの層。"],["w-75",2,"けずられる","谷底の川と、谷で切れた横方向に続く地層。"]],"question":"土地に物質が加わる場合と、物質が削られて運ばれる場合では、地形はどう変わる？","answer":"噴出物が重なると火山体が成長する。川は岩を削り、砕かれた物質を運んで谷を深くする。どちらの地域にも、堆積や侵食など複数のはたらきが関わるよ。"},{"id":"water-ice","label":"川と氷河","slots":[["w-75",2,"流水の侵食","谷の底を流れる川と、露出した地層。"],["w-308",2,"氷河の侵食","谷を満たす厚い氷と、岩壁や谷底との関係。"]],"question":"川と氷河は、どんなところが似ている？ それぞれはどのように岩を削る？","answer":"どちらも岩を削り、物質を運ぶはたらきがある。流水による下方侵食と、谷氷河が底面・側面を削るはたらきを比べよう。谷の形は岩質や地形などにも左右されるよ。"},{"id":"mountain-valley","label":"火山と氷河","slots":[["fuji",1,"山体の成長","新しい噴出物が加わった火山の形。"],["w-308",3,"氷河が残した谷","広い谷底と切り立つ岩壁。"]],"question":"山が成長するしくみと、広い谷ができるしくみは何が違う？","answer":"火山では噴出物が加わって山体が成長する。ヨセミテでは、川が刻んだ谷を氷河がさらに深く広く削った。今も風化や侵食などで地形は変化しているよ。"}].map(c=>Object.freeze({...c,slots:Object.freeze(c.slots.map(Object.freeze))})));
  function geologyCross(id){return typeof id==="string"?GEOLOGY_CROSS.find(c=>c.id===id)||null:null;}

  // Qualitative dimensionless profiles, not a physical solver or measured geology.
  const GEOLOGY_MODEL_STEPS=5;
  const GEOLOGY_MODELS=Object.freeze([{"id":"volcano","label":"火山｜積み重なる","site":"fuji","stage":1,"action":"噴出物を積み重ねる","prediction":"噴火で出た物質が山の上に積み重なると？","options":["山体が成長する","谷底だけが深くなる"],"correct":0,"initial":"もともとの低い火山体。","observation":"噴出物の層が山体に加わり、山が高くなり裾野も広がる。","explanation":"溶岩や火山灰などが重なって山体が成長する。実際の火山では侵食や崩壊なども関わる。"},{"id":"river","label":"川｜谷を深くする","site":"w-75","stage":2,"action":"川が岩を削る","prediction":"川が谷底の岩を削り続けると？","options":["中央に岩が加わる","川の流れる部分が深く刻まれる"],"correct":1,"initial":"地層が重なった台地。","observation":"中央が深く刻まれ、横に続いていた地層が谷の側面に現れる。","explanation":"流水は岩を削り、物質を運ぶ。谷の形成には支流・側方侵食・風化なども関わる。"},{"id":"glacier","label":"氷河｜谷を広げる","site":"w-308","stage":2,"action":"氷河が岩を削る","prediction":"谷氷河が谷底と側面を削ると？","options":["谷底が深く広くなり、U字に近づく","山に噴出物の層が重なる"],"correct":0,"initial":"川が刻んだ比較的狭い谷。","observation":"谷の底面と側面が削られ、谷底が深く広がりU字谷に近づく。","explanation":"谷氷河は底面と側面の岩を削る。実際の谷の形は氷の流れや岩質、もともとの地形にも左右される。"}].map(m=>Object.freeze({...m,options:Object.freeze(m.options)})));
  function geologyModel(id){return typeof id==="string"?GEOLOGY_MODELS.find(m=>m.id===id)||null:null;}
  function geologyModelProfile(id,step){
    if(!geologyModel(id)||!Number.isInteger(step)||step<0||step>GEOLOGY_MODEL_STEPS)return null;
    const peak=(x,width)=>Math.max(0,1-Math.abs(x)/width);
    return Array.from({length:81},(_,i)=>{
      const x=(i-40)/40;
      if(id==="volcano"){let h=.32+.16*peak(x,.65);for(let k=1;k<=step;k++)h+=.07*peak(x,.55+.07*k);return h;}
      if(id==="river")return .76-.09*peak(x,1)-.075*step*peak(x,.12+.045*step);
      const initial=.78-.38*peak(x,.58),target=.78-.51*Math.max(0,Math.min(1,(.80-Math.abs(x))/.30));
      return initial+(Math.min(initial,target)-initial)*step/GEOLOGY_MODEL_STEPS;
    });
  }
  // Chapter labels refer to simplified formation scenes, not equally spaced dates.
  const GEOLOGY_CHAPTERS=Object.freeze({
    fuji:Object.freeze(["古い火山の記録","噴出物が積み重なる","山腹の火口と降灰","火山活動と侵食が残した姿"]),
    "w-75":Object.freeze(["岩に刻まれた古い記録","大地が高い台地になる","川が谷を深く刻む","風化と侵食が谷を広げる"]),
    "w-308":Object.freeze(["地下でゆっくり岩ができる","川が山地を削る","氷河が谷底と側面を削る","氷河の後退後に残った地形"])
  });
  function geologyChapter(key,stage){
    const g=geologyFor(key);
    if(!g||!has(GEOLOGY_CHAPTERS,key)||!Number.isInteger(stage)||stage<0||stage>=g.steps.length)return null;
    return {number:stage+1,total:g.steps.length,title:GEOLOGY_CHAPTERS[key][stage],observation:g.steps[stage][2],last:stage===g.steps.length-1};
  }

  // Evidence-based practice, separate from the existing quiz and persistent passport.
  const GEOLOGY_MISSIONS=Object.freeze({
  "fuji": {
    "pair": [
      0,
      1
    ],
    "tasks": [
      [
        "観察",
        "形成イメージと説明で、山の成長を考える手がかりは？",
        [
          "山をつくる層の重なり",
          "雪の白さだけ",
          "空の青さだけ"
        ],
        0,
        "溶岩や火山灰などの重なりに注目すると、山が成長するしくみを考えられるよ。"
      ],
      [
        "しくみ",
        "火山体に新しい噴出物が加わると、どうなる？",
        [
          "山が必ずなくなる",
          "冷えて固まった溶岩などが重なり山体が成長する",
          "地層がすべて海水になる"
        ],
        1,
        "噴火で出た物質が加わる一方、侵食や崩壊でも山の形は変わるよ。"
      ],
      [
        "資料の限界",
        "この模式画だけでは決められないことは？",
        [
          "山体が成長するという説明",
          "溶岩と火山灰が関係するという説明",
          "過去の各地層の正確な厚さや年代"
        ],
        2,
        "生成された概念画は実測断面ではないよ。正確な厚さや年代は観測・調査資料で確かめよう。"
      ]
    ]
  },
  "w-75": {
    "pair": [
      1,
      2
    ],
    "tasks": [
      [
        "観察",
        "台地と川が刻んだ谷の違いを比べるとき、注目するのは？",
        [
          "雲の数だけ",
          "谷底の川と両側の地層・崖",
          "イラストの明るさだけ"
        ],
        1,
        "川の位置と、谷の壁に現れる岩の層を比べてみよう。"
      ],
      [
        "しくみ",
        "深い谷ができる過程で、川は何をした？",
        [
          "谷底の岩を削り、砕かれた物質を運んだ",
          "地層をすべて新しい溶岩で覆った",
          "一晩で現在の峡谷全体をつくった"
        ],
        0,
        "川が長い時間をかけて大地を刻み、支流や風化なども谷の拡大に関わったよ。"
      ],
      [
        "資料の限界",
        "2枚の模式画から直接測れると考えてはいけないものは？",
        [
          "説明に登場する川の存在",
          "崖と谷底の位置関係",
          "実際の侵食量と谷の深さ"
        ],
        2,
        "縮尺や視点がそろった実測資料ではないので、画像上の長さから現実の寸法は求められないよ。"
      ]
    ]
  },
  "w-308": {
    "pair": [
      1,
      3
    ],
    "tasks": [
      [
        "観察",
        "川が刻んだ谷と氷河後退後の谷を比べるとき、注目するのは？",
        [
          "空の色だけ",
          "木の数だけ",
          "谷底の幅と両側の斜面"
        ],
        2,
        "谷底の形や両側の壁を見比べよう。模式画は谷の形を考えるための資料だよ。"
      ],
      [
        "しくみ",
        "ヨセミテの広いU字谷の形成に大きく関わったものは？",
        [
          "谷を流れた氷河が底や側面を削るはたらき",
          "地面を一度だけ人工的に掘る作業",
          "海岸に打ち寄せる波だけ"
        ],
        0,
        "川が刻んだ谷を、繰り返し流れた氷河がさらに深く広く削ったよ。"
      ],
      [
        "資料の限界",
        "形成前後のイラストだけでは確かめられないことは？",
        [
          "谷底と岩壁の形の違い",
          "実際の氷河の厚さや流れた速さ",
          "川と氷河が地形を変えるという説明"
        ],
        1,
        "氷河の厚さや速さは模式画から測れない。観測や地質学的な調査が必要だよ。"
      ]
    ]
  }
});
  function geologyMission(key){return has(GEOLOGY_MISSIONS,key)?GEOLOGY_MISSIONS[key]:null;}
  function geologyMissionCheck(key,index,choice){
    const mission=geologyMission(key);
    if(!mission||!Number.isInteger(index)||index<0||index>=mission.tasks.length||!Number.isInteger(choice)||choice<0||choice>=mission.tasks[index][2].length)return null;
    const task=mission.tasks[index];return {correct:choice===task[3],explanation:task[4]};
  }
  // Register only reviewed, independently produced art; missing images do not trigger requests.
  const GEOLOGY_ART=Object.freeze([]);
  // Fictional park entrance artwork is independent of geological teaching art.
  const GEOLOGY_PARK_DRAFT=Object.freeze({src:"geology-park-panorama-draft.webp",width:1536,height:1024,bytes:621354,sha256:"9e3fdd255912259dc69a69295ce6caaa995278f4eb17d51ae746d9ef5e1c3d54",status:"draft"});
  const GEOLOGY_THEATER_DRAFT=Object.freeze({src:"geology-theater-draft.webp",width:1536,height:1024,bytes:499758,sha256:"23f0add1c560b35091ba50fb746c113fbe4ed3b61ef4addd8daea372e06c4e87",status:"draft"});
  const GEOLOGY_CROSS_DRAFT=Object.freeze({src:"geology-cross-draft.webp",width:1536,height:1024,bytes:743436,sha256:"3d121a0f79e7815874b9850d2cc9ab5ee1bc05fbabfcd0f85d525c8e491ae59a",status:"draft"});
  const GEOLOGY_LAB_DRAFT=Object.freeze({src:"geology-lab-draft.webp",width:1536,height:1024,bytes:532456,sha256:"033e7547b93d4d40651cd7b5280cb7467d714174673aa0dffbe35a8f9d7093e8",status:"draft"});
  const GEOLOGY_CONCEPT_DRAFTS=Object.freeze({entry:GEOLOGY_PARK_DRAFT,theater:GEOLOGY_THEATER_DRAFT,cross:GEOLOGY_CROSS_DRAFT,lab:GEOLOGY_LAB_DRAFT});
  function planGeologyConceptFiles(files){
    if(!Array.isArray(files)||files.length>4)return null;
    const counts=new Map();
    for(const file of files)counts.set(file?.name,(counts.get(file?.name)||0)+1);
    const accepted=[],rejected=[];
    for(const file of files){
      const slot=Object.keys(GEOLOGY_CONCEPT_DRAFTS).find(k=>GEOLOGY_CONCEPT_DRAFTS[k].src===file?.name);
      if(!slot||counts.get(file?.name)!==1||file?.type!=="image/webp")rejected.push(file);
      else accepted.push({slot,file});
    }
    return {accepted,rejected};
  }
  // Read only the fixed four local draft filenames, only after an explicit request.
  async function readInstalledGeologyConceptPack(location,fetcher,catalog=GEOLOGY_CONCEPT_DRAFTS,subtle=globalThis.crypto?.subtle,signal){
    if(!localGeologyPreviewAllowed(location)||typeof fetcher!=="function"||!subtle||signal?.aborted)return null;
    const accepted=[];let rejected=0;
    for(const [slot,expected] of Object.entries(GEOLOGY_CONCEPT_DRAFTS)){
      if(signal?.aborted)return null;
      const m=catalog?.[slot];
      if(!m||m.src!==expected.src||m.status!=="draft"||m.width!==expected.width||m.height!==expected.height||!Number.isInteger(m.bytes)||m.bytes<1||m.bytes>12*1024*1024||!(/^[a-f0-9]{64}$/).test(m.sha256)){rejected++;continue;}
      try{
        const response=await fetcher("./.geology-concept-preview/"+expected.src,{cache:"no-store",credentials:"same-origin",redirect:"error",signal});
        if(!response.ok)throw Error("missing");
        const length=response.headers?.get("content-length");
        if(length!=null&&Number(length)!==m.bytes)throw Error("size mismatch");
        if(!response.body?.getReader)throw Error("stream unavailable");
        const reader=response.body.getReader(),bytes=new Uint8Array(m.bytes);let used=0;
        try{
          while(true){const {done,value}=await reader.read();if(done)break;if(signal?.aborted||used+value.length>bytes.length){await reader.cancel();throw Error("aborted or size mismatch");}bytes.set(value,used);used+=value.length;}
        }finally{reader.releaseLock();}
        if(signal?.aborted)return null;
        if(used!==m.bytes)throw Error("size mismatch");
        const file={name:expected.src,type:"image/webp",size:used,arrayBuffer:async()=>bytes.buffer};
        if(!await verifyGeologyConceptDraft(file,location,expected,m,subtle))throw Error("hash mismatch");
        if(signal?.aborted)return null;
        accepted.push({slot,file});
      }catch(e){if(signal?.aborted)return null;rejected++;}
    }
    return signal?.aborted?null:{accepted,rejected};
  }
  async function verifyGeologyConceptDraft(file,location,expected,manifest,subtle){
    if(!localGeologyPreviewAllowed(location)||!manifest||manifest.status!=="draft"||manifest.src!==expected.src||manifest.width!==expected.width||manifest.height!==expected.height||!Number.isInteger(manifest.bytes)||manifest.bytes<1||manifest.bytes>12*1024*1024||!(/^[a-f0-9]{64}$/).test(manifest.sha256)||file?.type!=="image/webp")return null;
    return verifyGalleryAsset(file,[manifest],subtle);
  }
  async function verifyGeologyParkDraft(file,location,manifest=GEOLOGY_PARK_DRAFT,subtle=globalThis.crypto?.subtle){
    return verifyGeologyConceptDraft(file,location,GEOLOGY_PARK_DRAFT,manifest,subtle);
  }
  async function verifyGeologyTheaterDraft(file,location,manifest=GEOLOGY_THEATER_DRAFT,subtle=globalThis.crypto?.subtle){
    return verifyGeologyConceptDraft(file,location,GEOLOGY_THEATER_DRAFT,manifest,subtle);
  }
  async function verifyGeologyCrossDraft(file,location,manifest=GEOLOGY_CROSS_DRAFT,subtle=globalThis.crypto?.subtle){
    return verifyGeologyConceptDraft(file,location,GEOLOGY_CROSS_DRAFT,manifest,subtle);
  }
  async function verifyGeologyLabDraft(file,location,manifest=GEOLOGY_LAB_DRAFT,subtle=globalThis.crypto?.subtle){
    return verifyGeologyConceptDraft(file,location,GEOLOGY_LAB_DRAFT,manifest,subtle);
  }
  // Separate, unreviewed teaching drafts. Never load these as formal artwork or fetch their files automatically.
  const GEOLOGY_DRAFTS=Object.freeze([
    {site:"fuji",stage:0,src:"flight/assets/geology/fuji-1.webp",status:"draft",generated:true,width:1536,height:1024,bytes:732588,sha256:"22c8e87cfb1b5c58a0437ca28ea46c6812db1d2f161aa1d79559589814e2b7b1",alt:"旧火山体を題材とした概念イラスト",credit:"まなびたね / GPT Images",notes:"噴気、地形、地層、岩脈の配置は想像を含み、実際の過去の火山群の復元ではありません。"},
    {site:"fuji",stage:1,src:"flight/assets/geology/fuji-2.webp",status:"draft",generated:true,width:1536,height:1024,bytes:702848,sha256:"b079d7d2b1bfc058bc4eeb00712dd278487abc7405c4d2a82c6165524cb83613",alt:"溶岩や火山砕屑物が積み重なり成長する火山の概念イラスト",credit:"まなびたね / GPT Images",notes:"繰り返す噴火による火山体の成長を考えるための模式画。溶岩流、噴煙、植生、火山体の形や地層の配置は想像を含み、実際の時代・地形・規模や同一視点の連続復元ではない。1707年の宝永噴火を描いたものではない。専門監修前。"},
    {site:"fuji",stage:2,src:"flight/assets/geology/fuji-3.webp",status:"draft",generated:true,width:1536,height:1024,bytes:534932,sha256:"d058060f296e1f790c3723c736bb821f813785e1c138c3ceab5e19ec37cd10d3",alt:"富士山の南東山腹から噴煙と火山灰が上がる宝永噴火の概念イラスト",credit:"まなびたね / GPT Images",notes:"1707年の宝永噴火では富士山の南東山腹から軽石・スコリア・火山灰などが噴出した。山頂からの噴火や溶岩流として描かない。噴煙の形、積雪、植生、火口・山体の配置は想像を含み、当時の実際の景観・噴火規模・年代の正確な復元ではない。専門監修前。"},
    {"site":"fuji","stage":3,"src":"flight/assets/geology/fuji-4.webp","status":"draft","generated":true,"width":1536,"height":1024,"bytes":647552,"sha256":"ca3d38cfa77be80969ea2d5a4b7d1f04307b75b8b9bf87c712b72f59c5bcc4f4","alt":"雪を頂いた富士山の山腹と広い裾野を描く現在風の概念イラスト","credit":"まなびたね / GPT Images","notes":"現在の富士山を題材にした模式景観。火口、積雪、植生、斜面や山体の配置は想像を含み、実際の撮影画像・地形の実測値・同一視点の連続復元ではありません。静かな景観でも活火山であり、活動状況の観測や予測を示すものではありません。専門監修前。"},
    {site:"w-75",stage:0,src:"flight/assets/geology/w-75-1.webp",status:"draft",generated:true,width:1536,height:1024,bytes:843754,sha256:"097102636c85fbd04ec090b0af564596f83dae08876cd2fc74c10361fca6173d",alt:"基盤岩と堆積層の重なりを表す概念イラスト",credit:"まなびたね / GPT Images",notes:"色、厚み、岩相、地表環境は模式化したものです。実際の地層名や実測断面は示しません。"},
    {site:"w-75",stage:1,src:"flight/assets/geology/w-75-2.webp",status:"draft",generated:true,width:1536,height:1024,bytes:686716,sha256:"018e1eff0571edc11a8b567d3bdf93303cff4083902c4877423b24d153ff1ae5",alt:"基盤岩と堆積層を残した隆起後の高い台地の概念イラスト",credit:"まなびたね / GPT Images",notes:"隆起後の台地と地層を示す模式画。実際の地形・時代・地層の厚さや色・隆起量を示すものではなく、第1段階と厳密に同一の地形や縮尺ではありません。専門監修前。"},
    {site:"w-75",stage:2,src:"flight/assets/geology/w-75-3.webp",status:"draft",generated:true,width:1536,height:1024,bytes:741824,sha256:"24672d863327985a0e5b173d881c0ba042db4903f746a69fd480eb7ec169c750",alt:"コロラド高原の堆積層を川が深く刻む形成過程の概念イラスト",credit:"まなびたね / GPT Images",notes:"川の下方侵食と露出した地層を考える模式画。峡谷の深さ・幅・水量・岩相・時代の正確な復元ではない。現在の地形や第1・2段階と厳密な同一視点・縮尺ではない。専門監修前。"},
    {site:"w-75",stage:3,src:"flight/assets/geology/w-75-4.webp",status:"draft",generated:true,width:1536,height:1024,bytes:863118,sha256:"8513acdc1e289e864074baa142aa6265d53b5f1669356076fd33171674dac86f",alt:"支流や風化によって幅が広がった峡谷と残存する台地の概念イラスト",credit:"まなびたね / GPT Images",notes:"現在に近い広い峡谷の模式イメージ。支流・岩峰・崖・斜面・川の位置や縮尺は想像を含み、前段階と同一地点・同一視点の連続復元ではない。実際の地形・侵食量・年代を示さず、専門監修前。"},
    {site:"w-308",stage:0,src:"flight/assets/geology/w-308-1.webp",status:"draft",generated:true,width:1536,height:1024,bytes:815278,sha256:"33bc669258486e24b2070f27e781579da8ba57ecb3e4641430327233660eca4a",alt:"地下の花こう岩の形成と現代風の山岳景観を組み合わせた概念イラスト",credit:"まなびたね / GPT Images",notes:"現代風の山岳景観と地下の形成イメージを組み合わせています。同一時代の実際の風景、深さ、温度、岩体の配置、現在のマグマの存在を示すものではありません。"},
    {site:"w-308",stage:1,src:"flight/assets/geology/w-308-2.webp",status:"draft",generated:true,width:1536,height:1024,bytes:727284,sha256:"1d2323f14c0ff2619e94d4651ec74687b7419100daa826b9e932015959f73e97",alt:"花こう岩の山地を川が刻む狭い谷の概念イラスト",credit:"まなびたね / GPT Images",notes:"流水による侵食を考えるための模式画。現在風の岩壁・植生を含み、氷河作用前の実際のヨセミテの地形を復元したものではない。谷幅・深さ・岩壁・水量・年代は実測値ではなく、他段階と厳密に同一地点・同一視点ではない。専門監修前。"},
    {site:"w-308",stage:2,src:"flight/assets/geology/w-308-3.webp",status:"draft",generated:true,width:1536,height:1024,bytes:789162,sha256:"2ce20e7fa3947d2c90b0bfaa79b278c30d485407fa7b09cc7320378c4fe552bb",alt:"花こう岩の谷を満たして流れる厚い谷氷河の概念イラスト",credit:"まなびたね / GPT Images",notes:"氷河による谷底・側面の侵食を考える模式画。氷河の範囲、厚さ、岩壁、植生、年代、氷の流速は実測・復元値ではなく、他段階と同一地点・同一視点ではありません。現在のヨセミテの景観を示す写真でもありません。専門監修前。"},
    {site:"w-308",stage:3,src:"flight/assets/geology/w-308-4.webp",status:"draft",generated:true,width:1536,height:1024,bytes:694376,sha256:"15925eae571464ad317e38fa0df3dc253e8e1d4c5e931af50648d84b1daa8ae0",alt:"氷河の後退後に残った広い谷底と切り立つ花こう岩の壁の概念イラスト",credit:"まなびたね / GPT Images",notes:"氷河の後退後に残るU字谷を考えるための模式画。岩壁・滝・川・植生の配置や縮尺は想像を含み、実際のヨセミテの写真や同一視点での連続復元ではありません。地形の実測値を示さず、専門監修前。"}
  ].map(Object.freeze));
  function geologyDraftsFor(key,catalog=GEOLOGY_DRAFTS){
    if(!geologyFor(key)||!Array.isArray(catalog))return [];
    return catalog.filter(m=>m&&m.site===key&&m.status==="draft"&&m.generated===true&&Number.isInteger(m.stage)&&m.stage>=0&&m.stage<4&&m.src==="flight/assets/geology/"+key+"-"+(m.stage+1)+".webp"&&Number.isInteger(m.width)&&m.width>=1536&&Number.isInteger(m.height)&&m.height>=1024&&Number.isInteger(m.bytes)&&m.bytes>0&&m.bytes<=12*1024*1024&&/^[a-f0-9]{64}$/.test(m.sha256)).filter((m,_,all)=>all.filter(x=>x.stage===m.stage).length===1);
  }
  function geologyStageArtStatus(key,stage,local=null,images=true){
    if(!images)return "画像OFF";
    if(local)return local.matchedDraft?"照合済み試作":"端末内試作";
    if(geologyArtFor(key,stage))return "登録済み";
    if(geologyDraftsFor(key).some(m=>m.stage===stage))return "試作あり・未読込";
    return "原画準備中";
  }
  async function verifyGeologyDraft(file,key,catalog=GEOLOGY_DRAFTS,subtle=globalThis.crypto?.subtle){
    return verifyGalleryAsset(file,geologyDraftsFor(key,catalog),subtle);
  }
  async function verifyGeologyPack(files,catalog=GEOLOGY_DRAFTS,subtle=globalThis.crypto?.subtle){
    if(!Array.isArray(files)||!files.length||files.length>12||!subtle)return null;
    const entries=GEOLOGY_KEYS.flatMap(key=>geologyDraftsFor(key,catalog));
    const accepted=[],seen=new Set();let rejected=0;
    for(const file of files){
      const entry=entries.find(m=>m.src.split("/").pop()===file?.name);
      if(!entry||seen.has(entry.src)){rejected++;continue;}
      let result=null;try{result=await verifyGeologyDraft(file,entry.site,catalog,subtle);}catch(e){}
      if(!result){rejected++;continue;}
      seen.add(entry.src);accepted.push(result);
    }
    return {accepted,rejected};
  }
  function localGeologyPreviewAllowed(location){
    return !!location&&(location.protocol==="http:"||location.protocol==="https:")&&["localhost","127.0.0.1","[::1]"].includes(location.hostname);
  }
  async function readInstalledGeologyPack(location,fetcher,catalog=GEOLOGY_DRAFTS,subtle=globalThis.crypto?.subtle,signal){
    if(!localGeologyPreviewAllowed(location)||typeof fetcher!=="function"||!subtle)return null;
    const entries=GEOLOGY_KEYS.flatMap(key=>geologyDraftsFor(key,catalog)),accepted=[];let rejected=0;
    for(const m of entries){
      if(signal?.aborted)return null;
      const name=m.src.split("/").pop();
      try{
        const response=await fetcher("./.geology-preview/"+name,{cache:"no-store",credentials:"same-origin",redirect:"error",signal});
        if(!response.ok)throw Error("missing asset");
        const length=response.headers?.get("content-length");
        if(length!=null&&Number(length)!==m.bytes)throw Error("size mismatch");
        // Limit the local response to the exact registered size before hashing.
        if(!response.body?.getReader)throw Error("stream unavailable");
        const reader=response.body.getReader(),bytes=new Uint8Array(m.bytes);let used=0;
        try{while(true){const {done,value}=await reader.read();if(done)break;if(used+value.length>bytes.length){await reader.cancel();throw Error("size mismatch");}bytes.set(value,used);used+=value.length;}}
        finally{reader.releaseLock();}
        if(signal?.aborted)return null;
        if(used!==m.bytes)throw Error("size mismatch");
        const result=await verifyGeologyDraft({name,size:used,type:"image/webp",arrayBuffer:async()=>bytes.buffer},m.site,catalog,subtle);
        if(!result)throw Error("hash mismatch");
        accepted.push(result);
      }catch(e){if(signal?.aborted)return null;rejected++;}
    }
    return signal?.aborted?null:{accepted,rejected};
  }
  function geologyArtFor(key,stage,catalog=GEOLOGY_ART){
    if(!geologyFor(key)||!Number.isInteger(stage)||stage<0||stage>=4||!Array.isArray(catalog))return null;
    const matches=catalog.filter(m=>m&&m.site===key&&m.stage===stage);
    if(matches.length!==1)return null;
    const m=matches[0];
    return m.src==="flight/assets/geology/"+key+"-"+(stage+1)+".webp"&&m.status==="reviewed"&&m.generated===true&&Number.isInteger(m.width)&&m.width>=1536&&Number.isInteger(m.height)&&m.height>=1024&&Number.isInteger(m.bytes)&&m.bytes>0&&m.bytes<=12*1024*1024&&/^[a-f0-9]{64}$/.test(m.sha256)&&typeof m.alt==="string"&&m.alt.trim().length>0&&typeof m.credit==="string"&&m.credit.trim().length>0?m:null;
  }
  function geologyCheck(key,choice){const g=geologyFor(key);if(!g||!Number.isInteger(choice)||choice<0||choice>=g.choices.length)return null;return {correct:choice===g.answer,explanation:g.explanation};}
  const fold=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96)).replace(/[\s・･\-－]/g,"");
  function filterSites(sites,scenes,time,records,query,filter,films={}){
    const q=fold(query);
    return sites.filter(s=>(!q||fold([s.name,s.country,s.en,s.reading].join(" ")).includes(q))&&(filter==="all"||filter==="photo"&&has(scenes,s.key)||filter==="gallery"&&GALLERY_KEYS.includes(s.key)||filter==="geology"&&GEOLOGY_KEYS.includes(s.key)||filter==="film"&&has(films,s.key)||filter==="history"&&has(time,s.key)||filter==="favorite"&&records[s.key]?.favorite===true)).sort((a,b)=>Number(has(scenes,b.key))-Number(has(scenes,a.key))||a.name.localeCompare(b.name,"ja"));
  }
  function mediaFor(scenes,time,art,key,tab,enabled=true){
    if(!enabled)return null;
    if(tab==="now"&&has(scenes,key)&&has(DIMENSIONS,key)){const s=scenes[key],d=DIMENSIONS[key];return {...s,width:d[0],height:d[1],category:"現代の記録写真"};}
    if(tab==="history"&&has(time,key)&&has(ARCHIVES,key)){const s=time[key].archive,d=ARCHIVES[key];return {...s,width:d[0],height:d[1],category:"歴史資料｜"+s.date};}
    if(tab==="art"&&has(art,key)){const s=art[key];return {...s,category:"AI生成の再現画｜実写ではない",generated:true};}
    return null;
  }
  function imageUrl(m,high=false){
    if(!m||typeof m.src!=="string")return null;
    if(m.generated)return /^flight\/assets\/reconstructions\/[a-z0-9-]+\.webp$/.test(m.src)?m.src:null;
    const x=m.src.match(/^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/([a-f0-9]\/[a-f0-9]{2})\/([^/]+)\/1280px-([^/]+)$/);
    if(!x||x[2]!==x[3])return null;
    if(!high)return m.src;
    return m.width>3840?m.src.replace("/1280px-","/3840px-"):"https://upload.wikimedia.org/wikipedia/commons/"+x[1]+"/"+x[2];
  }
  // Commons source pages checked for subject, original dimensions and license. No edits to source photos.
  const GALLERY_PHOTOS=Object.freeze([["w-86","pyramid-complex","三大ピラミッドの全景","遠景・周辺環境","The_Giza_pyramid_complex.jpg","5b","Mohamed abdelzaher","by-sa/4.0",15000,10000,"2022-03-23","三つの大きなピラミッドと周囲の地形の位置関係に注目。"],["w-86","great-pyramid","クフ王の大ピラミッド","建築の近景","Great_Pyramid_of_Giza_-_1.jpg","bc","Emőke Dénes","by-sa/4.0",4972,3315,"2018-04-17","斜面の輪郭と、現在見える石の表面を観察しよう。"],["w-668","western-causeway","西参道から見る主寺院","地上の視点","Angkor_Wat,_calzada_oeste.jpg","79","LBM1948","by-sa/4.0",4192,2648,"2014-12-09","参道の先にある建物の配置と塔の輪郭を探そう。"],["w-668","bas-relief","外回廊の浮き彫り","装飾・細部","The_outer_gallery_bas-relifs_-_Angkor_Wat_(6202404866).jpg","18","Jorge Láscar","by/2.0",4288,2848,"2011-01-11","石に刻まれた人物や模様を観察し、彫り方の違いを見つけよう。"],["w-274","terraces","斜面の段々畑","地形・農耕","Terraces_at_Machu_Picchu.jpg","d2","Gedankenstuecke","by-sa/4.0",4000,3000,"2025-11-14","段々の土地と石壁が斜面にどのように配置されているか見よう。"],["w-274","stone-walls","建物内部の石壁","石の細部","Machu_Picchu_Interior_stone_walls.jpg","db","CEllen","by-sa/4.0",1944,2592,"2011-07-19","石の形と石同士の境目を拡大し、組み合わせ方を観察しよう。"],["himeji","keep-wall","城壁と天守","地上の視点","Himeji_Castle_wall_and_keep_tower.jpg","65","Christophe95","by-sa/4.0",4032,3024,"2018-09-22","白い壁・屋根・天守と城壁の重なり方を比べよう。"],["himeji","stone-wall","石垣の細部","材料・細部","Stone_Wall_of_Himeji_Castle.jpg","77","そらみみ","by-sa/3.0",2448,3264,"2013-12-16","石の大きさや形、積み方に注目しよう。"]].map(([site,id,title,angle,file,hash,author,lic,width,height,date,prompt])=>{
    const encoded=encodeURIComponent(file),dir=hash[0]+"/"+hash;
    return Object.freeze({site,id,title,angle,file,author,license:"CC "+lic.replace("by-sa/","BY-SA ").replace("by/","BY "),licenseUrl:"https://creativecommons.org/licenses/"+lic+"/",source:"https://commons.wikimedia.org/wiki/File:"+encoded,src:"https://thumb.wikimedia.org/wikipedia/commons/thumb/"+dir+"/"+encoded+"/1280px-"+encoded,original:"https://upload.wikimedia.org/wikipedia/commons/"+dir+"/"+encoded,width,height,date,prompt,category:"現代の記録写真｜"+angle,kind:"photo"});
  }));
  const GALLERY_ILLUSTRATIONS=Object.freeze({"w-274":Object.freeze({"src":"flight/assets/reconstructions/w-274-v124.webp","title":"山の斜面を生かす建築と段々畑","alt":"マチュ・ピチュを題材にしたAI生成の景観・石垣と地中の断面の解説イラスト","width":1536,"height":1024,"credit":"まなびたね / GPT Images","sha256":"3fceb31f37f418d2a600ef73e1685a7471356602cbd102709ba659e87a2eac6f","bytes":863156,"notes":"山の斜面にある石壁・段状の土地・排水の工夫を説明する教材用の試作です。左下の断面、土や石の層、建物・山の配置、光と植生は模式化・想像を含み、測量図・発掘図・建造当時の復元図ではありません。構造の専門監修前です。","reference":"https://whc.unesco.org/en/list/274/","generator":"GPT Images","kind":"AI生成の構造解説イラスト","status":"制作済み試作・画像本体別素材・監修前"}),"w-668":Object.freeze({"src":"flight/assets/reconstructions/w-668-v125.webp","title":"水と参道・寺院の配置を考える","alt":"アンコール・ワットの参道、水面、寺院の塔を描いたAI生成の景観解説イラスト","width":1536,"height":1024,"credit":"まなびたね / GPT Images","sha256":"3497324c0ebc6c009f3a5dd24f352b2057e64ea29b3bf4774f16e0d21bdfa8cb","bytes":756204,"notes":"アンコール・ワットの周囲の堀、西側の石の参道、寺院の塔という特徴を学ぶための景観イメージです。堀・参道・塔・門・回廊の位置関係や縮尺、植生、光は正確な実測・現地写真とは異なります。建造当時の復元図ではなく、専門監修前の試作です。実写空撮・西参道写真と比較し、実際の配置は現地管理機関の資料で確認してください。","reference":"https://apsaraauthority.gov.kh/2021/06/14/angkor-wat/","generator":"GPT Images","kind":"AI生成の景観解説イラスト","status":"制作済み試作・画像本体別素材・監修前","angle":"景観解説イラスト","id":"layout","prompt":"参道と水面、塔の関係を実写の空撮や西参道写真と比べよう。配置や縮尺が一致しない部分は推定・演出として区別しよう。"}),himeji:Object.freeze({"src":"flight/assets/reconstructions/himeji-v126.webp","title":"白い天守と石垣・門のつくり","alt":"姫路城を題材にした白い天守群、石垣、門、屋根のAI生成建築解説イラスト","width":1536,"height":1024,"credit":"まなびたね / GPT Images","sha256":"b2dc519356da834218cd08c8c5615ec555ddaf2f1e433c6f82d45d42c0df5489","bytes":738126,"notes":"白い漆喰壁、重なる屋根、石垣や門を観察するための教材用イメージです。天守群や門の細かな形、窓・石垣・通路の位置、縮尺、植生は想像・演出を含みます。正確な建築図・実測図・建造当時の復元図ではありません。専門監修前なので実写写真や公的資料と比較してください。","reference":"https://whc.unesco.org/ja/list/661/","generator":"GPT Images","kind":"AI生成の建築解説イラスト","status":"制作済み試作・画像本体別素材・監修前","angle":"建築解説イラスト","id":"castle","prompt":"白壁・屋根・石垣と門の形を見て、実写と共通する特徴や違う部分を見つけよう。"})});
  const GALLERY_KEYS=Object.freeze([...new Set(GALLERY_PHOTOS.map(m=>m.site))]);
  function galleryEntries(scenes,time,art,key){
    if(!GALLERY_KEYS.includes(key))return [];
    const main=mediaFor(scenes,time,art,key,"now"),archive=mediaFor(scenes,time,art,key,"history"),generated=mediaFor(scenes,time,art,key,"art");
    return [
      ...(main?[{...main,id:"overview",angle:"代表写真",kind:"photo",prompt:"全体の形と周囲の地形を見て、別の角度の写真と比べよう。"}]:[]),
      ...GALLERY_PHOTOS.filter(m=>m.site===key),
      ...(archive?[{...archive,id:"archive",angle:"歴史資料",kind:"archive",prompt:"記録された年代と資料の種類を確認しよう。建造当時の姿そのものではありません。"}]:[]),
      ...(generated?[{...generated,id:"reconstruction",angle:"AI再現画",kind:"art",prompt:generated.notes}]:[]),
      ...(GALLERY_ILLUSTRATIONS[key]?[{...GALLERY_ILLUSTRATIONS[key],id:GALLERY_ILLUSTRATIONS[key].id||"structure",angle:GALLERY_ILLUSTRATIONS[key].angle||"構造解説イラスト",kind:"illustration",category:GALLERY_ILLUSTRATIONS[key].kind+"｜実写ではない・監修前",generated:true,prompt:GALLERY_ILLUSTRATIONS[key].prompt||"石壁と段状の土地の関係を、実写写真と見比べよう。断面は仕組みを考えるためのイメージです。"}]:[])
    ];
  }
  function galleryChoice(entries,id){return entries.find(m=>m.id===id)||entries[0]||null;}
  // Five learning lenses refer to existing evidence, not five claimed camera angles.
  const LENS_LABELS=Object.freeze([["overview","全景"],["near","近景"],["detail","細部"],["structure","つくり"],["history","歴史"]]);
  const LENS_MEDIA=Object.freeze({
    "w-86":[["pyramid-complex",null,"三つの大きなピラミッドと周囲の地形の関係を見よう。"],["great-pyramid",null,"斜面の形と地面との境目を観察しよう。"],["great-pyramid","pyramid-complex","石の表面を拡大し、遠くから見た輪郭と比べよう。見えない細部は推測しない。"],["reconstruction","great-pyramid","白い外装の再現イメージと現代写真を比べよう。内部構造を示す実測図ではないよ。"],["archive","overview","記録された年代と現在の写真を比べよう。建造当時の写真ではないよ。"]],
    "w-668":[["overview",null,"建物と周囲の水や森の配置に注目しよう。"],["western-causeway",null,"参道から見える塔や建物の重なりを観察しよう。"],["bas-relief",null,"石に刻まれた人物と模様の違いを見つけよう。"],["layout","western-causeway","水面・参道・塔の関係を生成イラストと実写で比べよう。正確な平面図や内部図ではないよ。"],["archive","overview","昔の記録の年代と写っている範囲を確かめよう。"]],
    "w-274":[["overview",null,"山と谷の間にある建物の位置に注目しよう。"],["terraces",null,"斜面に沿って段々の土地が並ぶ様子を観察しよう。"],["stone-walls",null,"石と石の境目を拡大して、形の違いを見つけよう。"],["structure","terraces","石壁と斜面の工夫を実写と断面イメージで比べよう。地中の断面は模式化した試作だよ。"],["archive","overview","記録された時代の写真と現在を比べ、見える範囲の違いを考えよう。"]],
    himeji:[["overview",null,"天守の全体と周囲の景色を見よう。"],["keep-wall",null,"屋根・白壁・城壁の重なり方を観察しよう。"],["stone-wall",null,"石垣を拡大して、石の大きさや形を比べよう。"],["castle","keep-wall","屋根や白壁、石垣と門のつくりを実写と生成イラストで比べよう。内部の実測図ではないよ。"],["archive","overview","昔の資料と現在の写真を見て、記録年代と写っている部分を比べよう。"]]
  });
  function galleryLenses(key,entries){
    if(!has(LENS_MEDIA,key)||!Array.isArray(entries))return [];const rows=LENS_MEDIA[key];
    return rows.map(([a,b,question],i)=>({id:LENS_LABELS[i][0],title:LENS_LABELS[i][1],a,b,question}))
      .filter(step=>entries.some(m=>m.id===step.a)&&(!step.b||entries.some(m=>m.id===step.b)));
  }
  const GALLERY_FOCUS=Object.freeze({"w-86":[["surface","白い外装",0.65,0.44,"明るい面の石灰岩の表現に注目。外装の存在は資料に基づくが、目地や入口は推定。"],["light","光と影",0.36,0.46,"明暗の違いから面の向きを考える。光はイラストの演出。"],["setting","周囲の景色",0.18,0.61,"地形と川の見え方を考える。川や周囲の景観の位置は未検証。"]],"w-274":[["wall","石の擁壁",0.34,0.74,"左下の石壁と土の断面は模式イメージ。実物の断面や層の厚みを示していない。"],["terrace","段々の土地",0.6,0.6,"斜面に連なる平らな土地の形を見よう。段々畑の配置は実写で確認する。"],["mountain","山の地形",0.65,0.19,"山の傾斜と建物の位置を考える。山や建物の配置は演出を含む。"]],"w-668":[["tower","寺院の塔",0.66,0.2,"塔の輪郭と高さの違いを観察。数や位置は実写と公的資料を確かめる。"],["causeway","石の参道",0.49,0.62,"寺院へ向かう道に注目。参道・門の距離や位置は正確な測量図ではない。"],["water","水面と堀",0.77,0.69,"建物と水面の関係を考える。水面の範囲や植生・反射は演出。"]],"himeji":[["roof","天守と屋根",0.72,0.21,"重なる屋根の形を見てみよう。階数、破風や窓の細部は実写で確認。"],["wall","白い漆喰壁",0.69,0.4,"白壁と黒い瓦の組合せに注目。壁や窓の正確な位置は未監修。"],["gate","石垣と門",0.28,0.73,"門と石垣を見て城を守る工夫を考える。通路と門の位置関係は実物の地図ではない。"]]});
  function galleryFocusPoints(site,media){return media?.generated?(GALLERY_FOCUS[site]||[]).map(([id,label,x,y,note])=>({id,label,x,y,note})):[];}
  function registeredGalleryAssets(art){
    return [...(art?.["w-86"]?[{...art["w-86"],bytes:413592}]:[]),...Object.values(GALLERY_ILLUSTRATIONS)].filter(m=>/^flight\/assets\/reconstructions\/[a-z0-9-]+\.webp$/.test(m.src)&&/^[a-f0-9]{64}$/.test(m.sha256)&&Number.isInteger(m.bytes)&&m.bytes>0&&m.bytes<=12*1024*1024);
  }
  async function verifyGalleryAsset(file,entries,subtle=globalThis.crypto?.subtle){
    const m=entries.find(m=>m.src.split("/").pop()===file?.name);
    if(!m||file.size!==m.bytes||file.type&&file.type!=="image/webp"||!subtle)return null;
    const bytes=await file.arrayBuffer();if(bytes.byteLength!==m.bytes)return null;
    const hash=Array.from(new Uint8Array(await subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
    return hash===m.sha256?{manifest:m,bytes}:null;
  }
  const GALLERY_PRESETS=Object.freeze({
    "w-86":[{id:"perspective",title:"全景と近景",a:"pyramid-complex",b:"great-pyramid",question:"遠くから見た形と近くで見た石の表面を比べよう。"},{id:"art",title:"現在と再現イメージ",a:"great-pyramid",b:"reconstruction",question:"資料から確認できる特徴と、推定・演出の部分を分けよう。"}],
    "w-668":[{id:"perspective",title:"空からと参道から",a:"overview",b:"western-causeway",question:"見える建物や水面の位置は、見る場所によってどう変わる？"},{id:"art",title:"実写と景観イラスト",a:"western-causeway",b:"layout",question:"参道・水面・塔の位置関係を比較し、実際の写真と異なる部分を見つけよう。"}],
    "w-274":[{id:"perspective",title:"全景と石壁の細部",a:"overview",b:"stone-walls",question:"広い景色の中にある石壁を、近くから見るとどう見える？"},{id:"art",title:"段々畑と構造イラスト",a:"terraces",b:"structure",question:"実写で確認できる石壁と、断面イメージの推定部分を区別しよう。"}],
    himeji:[{id:"perspective",title:"天守と石垣の細部",a:"keep-wall",b:"stone-wall",question:"白壁、屋根、石垣の材料や形の違いを探そう。"},{id:"art",title:"実写と建築イラスト",a:"keep-wall",b:"castle",question:"白壁や屋根・石垣の特徴を比較し、生成画の配置が実写と異なる部分を見つけよう。"}]
  });
  function galleryPresets(key,entries){
    return [...(GALLERY_PRESETS[key]||[]),{id:"archive",title:"昔の記録と現在",a:"overview",b:"archive",question:"撮影・記録の年代と、写真に写っている範囲を確認しよう。"}].filter(p=>p.a!==p.b&&entries.some(m=>m.id===p.a)&&entries.some(m=>m.id===p.b));
  }
  function historyComparison(scenes,time,art,key,enabled=true){
    if(!has(time,key))return [];
    const t=time[key];
    return [{id:"now",title:"現在の記録",date:"撮影時の風景",media:mediaFor(scenes,time,art,key,"now",enabled),note:"現在の写真から見える形や材料を観察しよう。建造当時の写真ではありません。"},
      {id:"history",title:"昔の記録資料",date:t.archive.date,media:mediaFor(scenes,time,art,key,"history",enabled),note:"記録された年代の資料です。建造当時の姿と同じとは限りません。"},
      {id:"then",title:"つくられたころ",date:t.era+"｜"+t.period,media:mediaFor(scenes,time,art,key,"art",enabled),note:t.then,unknown:t.unknown}];
  }
  function evidenceQuestion(time,key){
    if(!has(time,key))return null;
    const t=time[key];
    return {question:"「"+t.archive.date+"」の記録資料を見て、どんなことが言える？",choices:["資料の年代に記録された様子が分かる。建造当時の姿は別の資料でも確かめる。","建造当時の姿がすべて確実に分かる。","AIで描いた再現画と同じ証拠として扱える。"],correct:0,explain:"記録された時期・資料の種類・何が写っているかを確認し、そこから言えることと推定を区別しよう。"};
  }
  function validPreview(file){return !!file&&["image/png","image/jpeg","image/webp"].includes(file.type)&&Number.isFinite(file.size)&&file.size>0&&file.size<=12*1024*1024;}
  const ATLAS_PAIRS=Object.freeze([["mountains","山の形をくらべる","fuji","w-120","山頂からすそ野まで、輪郭・雪・氷の位置を比べよう。"],["valleys","谷と岩の形をくらべる","w-75","w-308","谷底・岩壁・岩の層の見え方に注目しよう。"],["water","水がつくる景色をくらべる","w-303","w-154","水の色、流れ、陸との境目を見てみよう。"],["stone","石の建物をくらべる","w-86","w-274","石の形、積み方、土地の使い方の違いを探そう。"],["temples","建物の配置をくらべる","w-252","w-668","中心の建物と、左右や周りの配置を観察しよう。"],["defense","守るための建物をくらべる","w-438","himeji","壁、塔、屋根、周りの地形に注目しよう。"]].map(([id,title,a,b,prompt])=>Object.freeze({id,title,keys:Object.freeze([a,b]),prompt})));
  function atlasKeys(values,sites,scenes){
    if(!Array.isArray(values))return [];
    const known=new Set(sites.filter(s=>has(scenes,s.key)&&has(DIMENSIONS,s.key)&&imageUrl(mediaFor(scenes,{}, {},s.key,"now"))).map(s=>s.key));
    return [...new Set(values.filter(k=>typeof k==="string"&&known.has(k)))].slice(0,2);
  }
  function toggleAtlas(values,key,sites,scenes){
    const keys=atlasKeys(values,sites,scenes);
    if(keys.includes(key))return keys.filter(k=>k!==key);
    return keys.length<2?atlasKeys([...keys,key],sites,scenes):keys;
  }
  function atlasPrompt(keys){
    return ATLAS_PAIRS.find(t=>keys.length===2&&t.keys.every(k=>keys.includes(k)))?.prompt||"形・色・材料・周囲の地形を見比べ、共通点と違いを一つずつ探そう。";
  }
  // Existing paper activities, kept in step with pack/worksheet-catalog.json.
  const DISCOVERY_WORKSHEETS=Object.freeze({
    valley:Object.freeze({label:"谷のかたちを比べよう",href:"./flight/pack/geology-observation.html"}),
    process:Object.freeze({label:"大地はどう変わる？",href:"./flight/pack/geology-process.html"}),
    himeji:Object.freeze({label:"姫路城のつくりと資料を比べよう",href:"./flight/pack/himeji-evidence.html"}),
    stone:Object.freeze({label:"石の建築と土地の工夫を比べよう",href:"./flight/pack/stone-land.html"}),
    model:Object.freeze({label:"大地を変えてみよう！",href:"./flight/pack/geology-experiment.html"})
  });
  // Imported references describe an activity, never their own facts, source URLs or achievements.
  function discoveryContext(ref,sites,scenes,films={},time={}){
    if(!ref||typeof ref!=="object"||Array.isArray(ref)||!Array.isArray(sites))return null;
    const byKey=new Map(sites.filter(s=>s&&typeof s.key==="string"&&typeof s.name==="string").map(s=>[s.key,s]));
    const site=k=>typeof k==="string"&&byKey.has(k)?{key:k,name:byKey.get(k).name,country:typeof byKey.get(k).country==="string"?byKey.get(k).country:""}:null;
    const https=url=>{try{const u=new URL(url);return typeof url==="string"&&u.protocol==="https:"&&!u.username&&!u.password;}catch(e){return false;}};
    const material=(label,kind,m)=>{
      if(!m||!https(m.source))return null;
      const result={label,kind,source:m.source};
      for(const prop of ["author","license"])if(typeof m[prop]==="string"&&m[prop])result[prop]=m[prop];
      if(https(m.licenseUrl))result.licenseUrl=m.licenseUrl;
      return result;
    };
    const sources=keys=>{
      const seen=new Set(),result=[];
      for(const key of keys)for(const [label,source] of geologyFor(key)?.sources||[]){
        if(seen.has(source)||!https(source))continue;seen.add(source);result.push({label,kind:"explanation",source});
      }
      return result;
    };
    const paper=id=>id?{...DISCOVERY_WORKSHEETS[id]}:undefined;
    const geologyPaper=key=>key==="w-308"?"valley":"process";
    const photoCaution="写真は撮影時の記録です。撮影条件・構図・縮尺は異なるため、見た目の大きさから実際の大きさを判断できません。";
    const geologyCaution="形成過程を簡略化した説明です。実測断面図・過去の撮影画像・防災予測ではなく、段階の間隔は実際の年月や変化の速さを表しません。";
    if(ref.kind==="atlas"){
      if(!Array.isArray(ref.keys)||ref.keys.length<1||ref.keys.length>2||new Set(ref.keys).size!==ref.keys.length)return null;
      const keys=atlasKeys(ref.keys,sites,scenes);
      if(keys.length!==ref.keys.length||keys.some((k,i)=>k!==ref.keys[i]))return null;
      const selected=keys.map(site);if(selected.some(s=>!s))return null;
      const materials=selected.map(s=>material(s.name+"｜現在の記録写真","photo",scenes[s.key]));if(materials.some(m=>!m))return null;
      const worksheet=keys.length===2&&keys.includes("w-86")&&keys.includes("w-274")?paper("stone"):undefined;
      return {ref:{kind:"atlas",keys:keys.slice()},title:selected.map(s=>s.name).join("と")+(keys.length===2?"をくらべる":"を観察する"),prompt:keys.length===2?atlasPrompt(keys):guide(selected[0])[1],sites:selected,facts:selected.map(s=>({label:s.name+"の観察の手がかり",value:guide(s)[2]})),materials,caution:photoCaution,...(worksheet?{worksheet}:{})};
    }
    if(ref.kind==="exhibit"){
      if(!Array.isArray(ref.keys)||ref.keys.length!==1||!["now","history"].includes(ref.tab))return null;
      const s=site(ref.keys[0]);if(!s)return null;
      const media=mediaFor(scenes,time,{},s.key,ref.tab),m=material(s.name+"｜"+(ref.tab==="history"?"歴史資料":"現在の記録写真"),ref.tab==="history"?"archive":"photo",media);
      if(!m)return null;
      const history=ref.tab==="history",question=history?evidenceQuestion(time,s.key)?.question:guide(s)[1];if(!question)return null;
      const facts=history?[{label:"記録された年代",value:media.date},{label:"観察の手がかり",value:time[s.key].compare}]:[{label:"観察の手がかり",value:guide(s)[2]}];
      const worksheet=s.key==="himeji"?paper("himeji"):undefined;
      return {ref:{kind:"exhibit",keys:[s.key],tab:ref.tab},title:s.name+"の"+(history?"歴史資料":"写真")+"からの発見",prompt:question,sites:[s],facts,materials:[m],caution:history?"資料に記録された年代と写っている範囲を確かめよう。建造当時の姿がすべて分かる資料ではありません。":photoCaution,...(worksheet?{worksheet}:{})};
    }
    if(ref.kind==="gallery"){
      const s=site(ref.key);if(!s||!GALLERY_KEYS.includes(s.key)||!Array.isArray(ref.media)||ref.media.length<1||ref.media.length>2||ref.media.some(id=>typeof id!=="string")||new Set(ref.media).size!==ref.media.length)return null;
      // Only source-credited photos and archival material are persistent evidence.
      // Generated previews and arbitrary device files remain temporary comparison aids.
      const entries=galleryEntries(scenes,time,{},s.key).filter(m=>!m.generated&&["photo","archive"].includes(m.kind));
      const selected=ref.media.map(id=>entries.find(m=>m.id===id));
      if(selected.some(m=>!m))return null;
      const labels=selected.map((m,i)=>(i===0?"資料A":"資料B")+"｜"+(m.title||m.angle));
      const materials=selected.map((m,i)=>material(labels[i],m.kind,m));if(materials.some(m=>!m))return null;
      const [a,b]=ref.media;
      const lens=galleryLenses(s.key,entries).find(l=>l.a===a&&l.b===(b||null));
      const preset=galleryPresets(s.key,entries).find(p=>p.a===a&&p.b===b);
      const prompt=lens?.question||preset?.question||(b?"2つの資料から見える形・材料・位置の共通点と違いを探そう。撮影・記録年代と見える範囲も確かめよう。":selected[0].prompt);
      const facts=selected.map((m,i)=>({label:labels[i],value:(m.kind==="archive"?"歴史資料":"現在の記録写真")+(m.date?"／撮影・記録："+m.date:"／撮影時の記録")+"。"+(m.prompt||"")}));
      const caution=photoCaution+(selected.some(m=>m.kind==="archive")?" 歴史資料の記録年代と建造当時を区別しよう。":"")+" ここに示すのは選んだ資料の情報で、画像の読み込み・観察完了を証明するものではありません。";
      const worksheet=s.key==="himeji"?paper("himeji"):undefined;
      return {ref:{kind:"gallery",key:s.key,media:ref.media.slice()},title:s.name+"｜"+selected.map(m=>m.title||m.angle).join("・")+"の発見",prompt,sites:[s],facts,materials,caution,...(worksheet?{worksheet}:{})};
    }
    if(ref.kind==="geology"){
      const s=site(ref.key);if(!s)return null;
      const g=geologyFor(s.key),chapter=geologyChapter(s.key,ref.stage);if(!g||!chapter)return null;
      const step=g.steps[ref.stage];
      return {ref:{kind:"geology",key:s.key,stage:ref.stage},title:s.name+"｜第"+chapter.number+"段階の発見",prompt:step[2],sites:[s],facts:[{label:"選んだ段階",value:chapter.number+" / "+chapter.total+"｜"+step[0]},{label:"形成過程の説明",value:step[1]}],materials:sources([s.key]),caution:geologyCaution,worksheet:paper(geologyPaper(s.key))};
    }
    if(ref.kind==="geology-stages"){
      if(!Array.isArray(ref.stages)||ref.stages.length!==2)return null;
      const s=site(ref.key);if(!s)return null;
      const comparison=geologyComparison(s.key,...ref.stages);if(!comparison)return null;
      const stages=[comparison.a,comparison.b],g=geologyFor(s.key);
      return {ref:{kind:"geology-stages",key:s.key,stages},title:s.name+"の形成をくらべる",prompt:comparison.question,sites:[s],facts:stages.map(i=>({label:"第"+(i+1)+"段階｜"+g.steps[i][0],value:g.steps[i][1]})),materials:sources([s.key]),caution:geologyCaution+" 同じ視点・縮尺の復元ではないため、画像の長さや大きさから変化量を測ることはできません。",worksheet:paper(geologyPaper(s.key))};
    }
    if(ref.kind==="geology-cross"){
      const comparison=geologyCross(ref.pairId);if(!comparison)return null;
      const selected=comparison.slots.map(([key])=>site(key));if(selected.some(s=>!s))return null;
      const worksheet=comparison.id==="build-carve"?paper("process"):comparison.id==="water-ice"?paper("valley"):undefined;
      return {ref:{kind:"geology-cross",pairId:comparison.id},title:comparison.label+"のはたらきをくらべる",prompt:comparison.question,sites:selected,facts:comparison.slots.map(([key,stage,process,clue],i)=>({label:selected[i].name+"｜第"+(stage+1)+"段階・"+process,value:geologyFor(key).steps[stage][1]+" 観察の手がかり："+clue})),materials:sources(selected.map(s=>s.key)),caution:"形成過程を説明する資料です。地点間で視点・縮尺・年代はそろっていないため、画像の形や寸法から実際の変化量を測ることはできません。",...(worksheet?{worksheet}:{})};
    }
    if(ref.kind==="geology-model"){
      const model=geologyModel(ref.modelId),s=model&&site(model.site);if(!model||!s||!Number.isInteger(ref.step)||ref.step<0||ref.step>GEOLOGY_MODEL_STEPS||!(ref.prediction===null||Number.isInteger(ref.prediction)&&ref.prediction>=0&&ref.prediction<model.options.length))return null;
      return {ref:{kind:"geology-model",modelId:model.id,prediction:ref.prediction,step:ref.step},title:model.label+"｜実験からの発見",prompt:model.prediction,sites:[s],facts:[{label:"選んだ予想",value:ref.prediction===null?"未選択":model.options[ref.prediction]},{label:"操作回数",value:ref.step+" / "+GEOLOGY_MODEL_STEPS+" 回"},{label:"表示中の模式モデル",value:ref.step===0?model.initial:model.observation}],materials:sources([s.key]),caution:"堆積と侵食の違いを見る簡略モデルです。実測復元や物理計算ではなく、操作回数は実際の年月・速度・物質量に対応しません。",worksheet:paper("model")};
    }
    return null;
  }
  function zoomStep(value,delta){
    const levels=[1,1.5,2,3,4],i=Math.max(0,levels.indexOf(value));
    return levels[Math.max(0,Math.min(levels.length-1,i+Math.sign(delta)))];
  }
  function readRecords(storage,sites){
    const known=new Set(sites.map(s=>s.key));
    try{
      const raw=JSON.parse(storage.getItem(STORAGE)||"{}");
      if(!raw||typeof raw!=="object"||Array.isArray(raw))return {};
      return Object.fromEntries(Object.entries(raw).filter(([k,v])=>known.has(k)&&v&&typeof v==="object"&&!Array.isArray(v)).map(([k,v])=>[k,{favorite:v.favorite===true,note:typeof v.note==="string"?v.note.slice(0,600):"",observed:typeof v.observed==="string"&&Number.isFinite(Date.parse(v.observed))?v.observed:null}]).filter(([,r])=>r.favorite||r.note||r.observed));
    }catch(e){return {};}
  }
  function guide(site,fallback){
    return GUIDES[site.key]||["地形・文化の観察","どんな自然や人のくらしの特徴があるかな？",fallback||"世界遺産の場所や周囲の地形について調べよう。"];
  }
  function observationLog(sites,records){
    const out=["世界遺産ミュージアム｜観察の記録","※個人情報は記入しないようにしましょう。",""];
    for(const s of sites){const r=records[s.key];if(!r||(!r.note&&!r.observed))continue;out.push(s.name+"（"+s.country+"）",r.observed?"観察済み":"観察中","問い："+guide(s)[1],"メモ："+(r.note||"（メモなし）"),"");}
    return out.join("\n");
  }
  function mount(api){
    const sites=api.sites,scenes=api.scenes,time=api.time,art=api.art,films=api.films||{},byKey=new Map(sites.map(s=>[s.key,s]));
    let records=readRecords(api.storage,sites),saved=true,active=false,key=null,tab="now",filter="photo",limit=24,scale=1,high=false,display=false,loadId=0,viewer=null,drag=null,priorFocus=null,filmSession=null,comparePreview=null,atlasSelection=[],galleryId="overview",galleryCompare=null,galleryLocal=null,localRequest=0,assetRequest=0,assetMessage="";
    const verifiedArt=new Map(),registered=registeredGalleryAssets(art);
    let geologyStage=0,geologyChoice=null,geologyPair=null,geologyArtRequest=0,disposeGeologyPlayback=null;
    function stopGeologyPlayback(){if(disposeGeologyPlayback){disposeGeologyPlayback();disposeGeologyPlayback=null;}}
    const geologyLocalArt=new Map(),geologySessionArt=new Map(),pendingGeologyArt=new Set();let geologyPreviewAbort=null;
    function cancelGeologyPreview(){geologyPreviewAbort?.abort();geologyPreviewAbort=null;}
    const geologyArtKey=(site,stage)=>site+":"+stage;
    function releaseGeologySessionArt(){cancelGeologyPreview();geologyArtRequest++;for(const item of geologySessionArt.values())URL.revokeObjectURL(item.url);geologySessionArt.clear();}
    const geologyConceptDisposers=new Set(),geologyConceptControllers=new Map();
    let refreshGeologyConceptPack=null;
    function releaseGeologyArt(){
      refreshGeologyConceptPack=null;
      for(const dispose of geologyConceptDisposers)dispose();
      geologyConceptDisposers.clear();geologyConceptControllers.clear();
      cancelGeologyPreview();geologyArtRequest++;
      for(const item of geologyLocalArt.values())URL.revokeObjectURL(item.url);
      for(const url of pendingGeologyArt)URL.revokeObjectURL(url);
      geologyLocalArt.clear();pendingGeologyArt.clear();
    }
    let disposeSecondary=null;
    function releaseGallerySecondary(){if(disposeSecondary){disposeSecondary();disposeSecondary=null;}}
    function galleryImageUrl(m,high=false){return m?.generated&&verifiedArt.has(m.src)?verifiedArt.get(m.src):imageUrl(m,high);}
    function releaseVerifiedArt(){assetRequest++;for(const url of verifiedArt.values())URL.revokeObjectURL(url);verifiedArt.clear();assetMessage="";}
    const dlg=document.createElement("dialog");
    dlg.id="ef-museum-dialog";dlg.setAttribute("aria-labelledby","ef-museum-title");
    dlg.innerHTML=`<div class="em-shell">
      <header class="em-nav"><div><span class="em-eyebrow">MANABITANE · EARTH MUSEUM</span><strong>世界遺産ミュージアム</strong></div><div class="em-nav-actions"><button type="button" data-em="park" aria-label="テーマパークの入口へ戻る">入口へ</button><button type="button" data-em="photo" aria-pressed="true">画像：ON</button><button type="button" data-em="close">とじる ×</button></div></header>
      <main class="em-scroll" data-em-scroll><section data-em-list><div class="em-hero"><span class="em-eyebrow">DISCOVER · OBSERVE · COLLECT</span><h2 id="ef-museum-title">世界を、もっと近くで。</h2><p>空の旅で出会った風景を、じっくり観察しよう。</p></div><div class="em-stats" data-em-stats></div><button type="button" class="em-expedition-banner" data-em="missions"><span><small>EARTH EXPEDITION</small><strong>地球探検ミッション</strong><span>これまでの学びを探検家ランクに</span></span><span aria-hidden="true">↗</span></button><button type="button" class="es-banner" data-em="scale"><span class="es-banner-label"><span class="em-eyebrow">EARTH SCALE LAB</span><strong>地球のものさし</strong><small>巨大建造物・高い山・大自然を比べよう</small></span><span aria-hidden="true">↗</span></button>
      <div class="em-filters" role="group" aria-label="展示の種類"><button type="button" data-em="filter" data-key="photo">写真展示</button><button type="button" data-em="filter" data-key="atlas">高精細図鑑</button><button type="button" data-em="filter" data-key="gallery">多角度展示</button><button type="button" data-em="filter" data-key="geology">地形・成り立ち</button><button type="button" data-em="filter" data-key="film">実写映像</button><button type="button" data-em="filter" data-key="history">歴史資料</button><button type="button" data-em="filter" data-key="all">全遺産</button><button type="button" data-em="filter" data-key="favorite">お気に入り</button></div><label class="em-search">世界遺産・国名で探す<input type="search" data-em-search placeholder="例：富士山、ペルー" autocomplete="off"></label><p data-em-result role="status" class="em-note"></p><section data-em-atlas hidden></section><div class="em-grid" data-em-grid></div><div class="em-actions"><button type="button" data-em="more">もっと見る</button><button type="button" data-em="export">観察メモを書き出す</button></div></section><section data-em-detail hidden></section><section data-em-scale hidden></section></main></div>`;
    // Attach inside the fullscreen element when a tour is fullscreen; otherwise use the document.
    document.body.append(dlg);
    const $=s=>dlg.querySelector(s),$$=s=>[...dlg.querySelectorAll(s)];
    const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
    const btn=(text,action,k)=>{const b=el("button","",text);b.type="button";b.dataset.em=action;if(k!==undefined)b.dataset.key=k;return b;};
    const link=(text,url)=>{const a=el("a","",text);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
    const scroll=()=> $("[data-em-scroll]");
    const discoveryBusy=()=>typeof api.discoveryActive==="function"&&api.discoveryActive();
    function discoveryActions(host,reference,beforeOpen=null,showWorksheet=true){
      const getRef=typeof reference==="function"?reference:()=>reference;
      const section=el("section","em-discovery-actions"),copy=el("p","em-note","見つけたことと、その手がかりを自分の言葉で残そう。"),button=el("button","em-primary","発見をまとめる"),worksheet=link("","");
      button.type="button";worksheet.className="em-discovery-worksheet";worksheet.dataset.emDiscoveryWorksheet="";
      function current(){return discoveryContext(getRef(),sites,scenes,films,time);}
      function refresh(){
        const context=current();button.hidden=!context||typeof api.discovery!=="function";copy.hidden=button.hidden;
        if(context){button.dataset.emDiscovery=context.ref.kind;button.setAttribute("aria-label",context.title+"：発見をまとめる");}
        worksheet.hidden=!showWorksheet||!context?.worksheet;
        if(context?.worksheet){worksheet.href=context.worksheet.href;worksheet.textContent="関連するA4ワークシート｜"+context.worksheet.label+"（別タブ）";}else worksheet.removeAttribute("href");
        section.hidden=button.hidden&&worksheet.hidden;
      }
      button.addEventListener("click",()=>{const context=current();if(!context||typeof api.discovery!=="function"||discoveryBusy())return;beforeOpen?.();api.discovery(context.ref);});
      section.append(copy,button,worksheet);host.append(section);refresh();return refresh;
    }
    let scaleLab=null,scaleActive=false,scaleFromKey=null,scaleFromTab="now";
    // Return a detached, bounded snapshot of only the requested existing museum records.
    function albumRecords(keys){return Object.fromEntries((Array.isArray(keys)?keys.slice(0,12):[]).filter(k=>byKey.has(k)&&Object.hasOwn(records,k)).map(k=>{const r=records[k];return [k,{observed:r.observed,note:r.note,favorite:r.favorite===true}];}));}
    function counts(){return {observed:Object.values(records).filter(r=>r.observed).length,favorites:Object.values(records).filter(r=>r.favorite).length,keys:Object.keys(records).filter(k=>records[k].observed),scale:scaleLab?.stats()||null};}
    function openScale(k=null){if(!scaleLab)return;stopGeologyPlayback();releaseGeologyArt();releaseGeologySessionArt();releaseGallerySecondary();releaseGalleryLocal();releaseFilm();releaseCompare();releaseAtlas();scaleFromKey=key;scaleFromTab=tab;scaleActive=true;loadId++;viewer=null;drag=null;display=false;sync();$("[data-em-grid]").replaceChildren();$("[data-em-detail]").replaceChildren();$("[data-em-list]").hidden=true;$("[data-em-detail]").hidden=true;$("[data-em-scale]").hidden=false;scaleLab.open(k);scroll().scrollTop=0;}
    function backScale(){scaleActive=false;key=scaleFromKey;tab=scaleFromTab;render();scroll().scrollTop=0;focusHeading();}

    function persist(k,patch){
      if(!byKey.has(k))return;
      const r={favorite:false,note:"",observed:null,...records[k],...patch};
      if(r.favorite||r.note||r.observed)records[k]=r;else delete records[k];
      try{api.storage.setItem(STORAGE,JSON.stringify(records));saved=true;}catch(e){saved=false;}
    }
    function sync(){
      const b=$('[data-em="photo"]');b.setAttribute("aria-pressed",String(api.photos()));b.textContent=api.photos()?"画像：ON":"画像：OFF";
      dlg.classList.toggle("em-display",display);
    }
    function focusHeading(){const h=key?$("[data-em-detail] h2"):$("[data-em-list] h2");if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}
    function list(){
      stopGeologyPlayback();releaseGeologyArt();if(filter!=="geology"||!api.photos())releaseGeologySessionArt();releaseGallerySecondary();releaseGalleryLocal();releaseFilm();releaseCompare();releaseAtlas();loadId++;viewer=null;drag=null;
      const rows=filterSites(sites,scenes,time,records,$("[data-em-search]").value,filter==="atlas"?"photo":filter,films),grid=$("[data-em-grid]"),stats=$("[data-em-stats]"),c=counts();
      stats.replaceChildren();
      for(const [label,n] of [["写真展示",sites.filter(s=>has(scenes,s.key)).length],["歴史資料",sites.filter(s=>has(time,s.key)).length],["実写映像",sites.filter(s=>has(films,s.key)).length],["観察済み",c.observed]]){const nbox=el("div","");nbox.append(el("strong","",String(n)),el("span","",label));stats.append(nbox);}
      $$('[data-em="filter"]').forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.key===filter)));
      $("[data-em-result]").textContent=rows.length.toLocaleString("ja-JP")+" 件"+(saved?"":" ｜ 記録を保存できない端末です");
      grid.replaceChildren();
      if(filter==="atlas")renderAtlas();
      if(filter==="geology"){const lead=el("div","em-history-intro");lead.append(el("span","em-eyebrow","EARTH GEOLOGY PARK"),el("strong","","地形探究パーク"),el("p","","山や谷は、どうして今の形になったのかな？ 3つの体験から自由に探究しよう。富士山は文化遺産、ほか2地点は自然遺産です。"));const availability=el("p","em-note");availability.dataset.emGeologyReleaseNote="";const officialCount=GEOLOGY_KEYS.reduce((n,k)=>n+GEOLOGY[k].steps.filter((_,i)=>geologyArtFor(k,i)).length,0);availability.textContent=officialCount===0?"形成イラストは準備中です。現在の写真・形成過程の説明・実験室の模式図で学べます。":"正式登録した形成イラスト："+officialCount+" / 12枚。未登録の段階は説明から学べます。";lead.classList.add("em-geology-park-intro");lead.append(availability);renderGeologyEntry(lead);const refreshCross=renderGeologyCross(lead);renderGeologyModel(lead);if(api.photos()){const teacherTools=el("section","em-geology-teacher-tools");teacherTools.dataset.emGeologyTeacherTools="";teacherTools.append(el("h3","","先生・保護者向け 素材管理"));renderGeologyConceptPack(teacherTools);renderGeologySessionPack(teacherTools,()=>refreshCross());lead.append(teacherTools);}grid.append(lead);}
      if(filter==="gallery"){const lead=el("div","em-history-intro");lead.append(el("span","em-eyebrow","HERITAGE DEEP GALLERY"),el("strong","","ひとつの遺産を、いろんな角度から。"),el("p","","4つの特別展示。全景・建築・細部の実写写真、歴史資料、登録済み再現画を切り替え、拡大や比較をしよう。"));renderAssetPackControls(lead);grid.append(lead);}
      if(filter==="history"){const lead=el("div","em-history-intro");lead.append(el("span","em-eyebrow","TIME TRAVEL THEATER"),el("strong","","時代をこえて、歴史の手がかりを探そう"),el("p","","4つの遺産の現在・昔の記録・建造された時代を比較しよう。地球儀を読み込まなくても楽しめます。"));grid.append(lead);}
      for(const s of rows.slice(0,limit)){
        const b=btn("",filter==="atlas"?"atlas-toggle":"card",s.key);b.className="em-card";
        const pic=el("div","em-thumb"),m=mediaFor(scenes,time,art,s.key,filter==="history"?"history":"now",api.photos());
        const kind=s.type==="n"?"自然遺産":s.type==="m"?"複合遺産":"文化遺産";
        if(m&&imageUrl(m)){const img=el("img","");img.alt="";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.onerror=()=>pic.replaceChildren(el("span","",kind));img.src=window.EarthQuality?.galleryUrl(imageUrl(m),330)||imageUrl(m);img.srcset=window.EarthQuality?.cardSources(imageUrl(m))||"";img.sizes="(max-width:740px) 50vw, 360px";pic.append(img);}else pic.append(el("span","",kind));
        const body=el("div","em-card-body");body.append(el("span","em-eyebrow",has(films,s.key)?"写真・実写映像":has(scenes,s.key)?has(time,s.key)?"写真・歴史資料":"写真展示":"基本情報"),el("strong","",s.name),el("span","em-note",s.country));
        if(filter==="atlas"){const selected=atlasSelection.includes(s.key),d=DIMENSIONS[s.key];b.setAttribute("aria-pressed",String(selected));b.disabled=!d||!selected&&atlasSelection.length>=2;body.append(el("span","em-atlas-size",d?d[0].toLocaleString("ja-JP")+" × "+d[1].toLocaleString("ja-JP")+" px（原画像）":"原画像サイズ未確認"),el("span","em-atlas-cta",selected?"✓ 選択中（外す）":"＋ 比較する遺産に選ぶ"));}
        if(filter==="geology")body.append(el("span","em-history-era",geologyFor(s.key).theme),el("span","em-history-cta","地球の成り立ちを探る →"));
        if(filter==="gallery")body.append(el("span","em-history-era",galleryEntries(scenes,time,art,s.key).filter(m=>m.kind==="photo").length+"枚の実写写真＋歴史資料"),el("span","em-history-cta","多角度ギャラリーへ →"));
        if(filter==="history"&&time[s.key])body.append(el("span","em-history-era",time[s.key].era+" → "+time[s.key].archive.date+" → 現在"),el("span","em-history-cta","時代をくらべる →"));
        const r=records[s.key],marks=[r?.favorite?"★ お気に入り":"",r?.observed?"✓ 観察済み":""].filter(Boolean).join(" ");
        if(marks)body.append(el("span","em-marks",marks));
        if(m)body.append(el("span","em-credit-small",m.author+" · "+m.license+" · 一部表示"));
        b.append(pic,body);grid.append(b);
      }
      if(!rows.length)grid.append(el("p","em-note",filter==="favorite"?"お気に入りにした場所がここに集まるよ。":"見つからなかったよ。別の名前で探してね。"));
      $('[data-em="more"]').hidden=rows.length<=limit;$('[data-em="export"]').disabled=!Object.values(records).some(r=>r.note||r.observed);
    }
    function releaseAtlas(){
      const panel=$("[data-em-atlas]");if(!panel)return;
      panel.querySelectorAll("img").forEach(img=>{img.onload=null;img.onerror=null;img.removeAttribute("src");});
      panel.replaceChildren();panel.hidden=true;
    }
    function renderAtlasPane(site){
      const m=mediaFor(scenes,time,art,site.key,"now",true),card=el("article","em-atlas-pane");card.dataset.emAtlasPane=site.key;
      card.append(el("span","em-eyebrow",site.country||"世界遺産"),el("h3","",site.name));
      const area=el("div","em-atlas-image");area.tabIndex=0;area.setAttribute("aria-label",site.name+"の写真。拡大したときはスクロールして細部を観察できます。");
      const status=el("p","em-note");status.dataset.emAtlasStatus="";status.setAttribute("role","status");
      const tools=el("div","em-atlas-tools"),quality=el("button","","高精細を読み込む"),zoom=el("button","","2倍で見る"),detailButton=btn("詳しい展示へ →","atlas-detail",site.key);
      quality.type=zoom.type="button";quality.dataset.emAtlasQuality="";zoom.dataset.emAtlasZoom="";quality.setAttribute("aria-pressed","false");zoom.setAttribute("aria-pressed","false");zoom.disabled=true;
      let img=null,requestedHigh=false,enlarged=false,serial=0;
      function resetZoom(){enlarged=false;area.classList.remove("is-zoomed");zoom.setAttribute("aria-pressed","false");zoom.textContent="2倍で見る";area.scrollLeft=area.scrollTop=0;}
      function load(wantHigh,fromFallback=false){
        if(!api.photos()||!m||!imageUrl(m,wantHigh))return;
        const id=++serial;requestedHigh=wantHigh;resetZoom();zoom.disabled=true;
        quality.setAttribute("aria-pressed",String(wantHigh));quality.textContent=wantHigh?"標準画質に戻す":"高精細を読み込む";quality.disabled=wantHigh?false:m.width<=1280;
        if(img){img.onload=null;img.onerror=null;img.removeAttribute("src");}
        area.replaceChildren(el("p","em-note","写真を読み込んでいます…"));status.textContent=fromFallback?"高精細版を取得できなかったため標準写真を読み込み中。":wantHigh?"高精細写真を読み込み中。":"標準写真を読み込み中。";
        img=el("img","");const candidate=img;candidate.alt=m.title+"の記録写真";candidate.decoding="async";candidate.referrerPolicy="no-referrer";candidate.draggable=false;
        candidate.onload=()=>{if(id!==serial||!card.isConnected||!api.photos())return;area.replaceChildren(candidate);zoom.disabled=false;status.textContent=(fromFallback?"高精細取得失敗・標準表示：":wantHigh?"高精細表示：":"標準表示：")+candidate.naturalWidth.toLocaleString("ja-JP")+" × "+candidate.naturalHeight.toLocaleString("ja-JP")+" px";};
        candidate.onerror=()=>{if(id!==serial||!card.isConnected)return;if(wantHigh){load(false,true);return;}area.replaceChildren(el("p","em-note","写真を取得できません。解説や出典で観察できます。"));status.textContent="画像取得失敗。高精細版を再試行することもできます。";};
        // Insert the pending element so navigation can release its network reference.
        candidate.hidden=true;area.append(candidate);candidate.onload=()=>{if(id!==serial||!card.isConnected||!api.photos())return;candidate.hidden=false;area.replaceChildren(candidate);zoom.disabled=false;status.textContent=(fromFallback?"高精細取得失敗・標準表示：":wantHigh?"高精細表示：":"標準表示：")+candidate.naturalWidth.toLocaleString("ja-JP")+" × "+candidate.naturalHeight.toLocaleString("ja-JP")+" px";};
        candidate.src=imageUrl(m,wantHigh);
      }
      quality.addEventListener("click",()=>load(!requestedHigh));
      zoom.addEventListener("click",()=>{if(!img?.naturalWidth)return;enlarged=!enlarged;area.classList.toggle("is-zoomed",enlarged);zoom.setAttribute("aria-pressed",String(enlarged));zoom.textContent=enlarged?"全体に戻す":"2倍で見る";if(!enlarged)area.scrollLeft=area.scrollTop=0;});
      const credit=el("div","em-credit");if(m)credit.append(document.createTextNode(m.author+" · "),link(m.license,m.licenseUrl),document.createTextNode(" · "),link("原本・出典",m.source),el("p","em-note","原画像 "+m.width.toLocaleString("ja-JP")+" × "+m.height.toLocaleString("ja-JP")+" px。アプリ内の高精細版は幅最大3,840px、原本は出典から確認できます。"));
      const g=guide(site,api.guide(site));card.append(area,tools,status,credit,el("p","em-question",g[1]),el("p","",g[2]),detailButton);
      tools.append(quality,zoom);
      if(!api.photos()||!m){area.replaceChildren(el("p","em-note","画像OFF。解説を読んで比べよう。"));quality.disabled=true;status.textContent="画像の取得は行いません。";}
      else queueMicrotask(()=>{if(card.isConnected&&api.photos())load(false);});
      return card;
    }
    function renderAtlas(){
      const panel=$("[data-em-atlas]");panel.hidden=false;atlasSelection=atlasKeys(atlasSelection,sites,scenes);
      panel.append(el("span","em-eyebrow","EARTH ATLAS"),el("h2","em-atlas-title","世界遺産・高精細探検図鑑"),el("p","em-note","実写12地点から2つを選ぶと、別々に拡大して比較できます。画像は撮影時の記録です。構図・縮尺は異なるので、見た目の大きさから実際の大きさを判断しないでね。"));
      const presets=el("div","em-atlas-presets");presets.setAttribute("role","group");presets.setAttribute("aria-label","おすすめの比較テーマ");
      for(const t of ATLAS_PAIRS){if(atlasKeys(t.keys,sites,scenes).length!==2)continue;const b=btn(t.title+" →","atlas-preset",t.id);b.setAttribute("aria-pressed",String(atlasSelection.length===2&&t.keys.every(k=>atlasSelection.includes(k))));presets.append(b);}
      panel.append(presets);
      const heading=el("h3","em-atlas-heading",atlasSelection.length+" / 2 地点を選択中");heading.dataset.emAtlasHeading="";heading.tabIndex=-1;
      panel.append(heading,el("p","em-note",atlasSelection.length===2?"選んだ写真を比べよう。下のカードを押すと選択を外せます。":"下の図鑑カードを押すか、おすすめテーマを選んでね。"));
      const clear=btn("比較する地点をクリア","atlas-clear");clear.disabled=!atlasSelection.length;panel.append(clear);
      if(!atlasSelection.length)return;
      const panes=el("div","em-atlas-panes");atlasSelection.forEach(k=>panes.append(renderAtlasPane(byKey.get(k))));panel.append(panes);
      if(atlasSelection.length===2){const prompt=el("section","em-info");prompt.append(el("h3","","発見チャレンジ"),el("p","em-question",atlasPrompt(atlasSelection)),el("p","em-note","実際の高さは「地球のものさし」で調べよう。個別展示の観察メモも使えます。"));discoveryActions(prompt,()=>({kind:"atlas",keys:atlasSelection.slice()}));panel.append(prompt);}
    }
    function atlasFocus(key){
      const target=key&&Array.from(dlg.querySelectorAll('[data-em="atlas-toggle"]')).find(b=>b.dataset.key===key&&!b.disabled);
      (target||$("[data-em-atlas-heading]"))?.focus({preventScroll:true});
    }
    function resize(preserve=false){
      if(!viewer)return;
      const {area,inner,img,label,minus,plus,reset}=viewer;
      if(!img.naturalWidth||!area.clientWidth||!area.clientHeight)return;
      const ow=Math.max(img.offsetWidth,area.clientWidth),oh=Math.max(img.offsetHeight,area.clientHeight);
      const cx=preserve?(area.scrollLeft+area.clientWidth/2)/ow:.5,cy=preserve?(area.scrollTop+area.clientHeight/2)/oh:.5;
      const fit=Math.min(area.clientWidth/img.naturalWidth,area.clientHeight/img.naturalHeight);
      const w=Math.round(img.naturalWidth*fit*scale),h=Math.round(img.naturalHeight*fit*scale);
      img.style.width=w+"px";img.style.height=h+"px";inner.style.width=Math.max(w,area.clientWidth)+"px";inner.style.height=Math.max(h,area.clientHeight)+"px";
      area.scrollLeft=Math.max(0,cx*Math.max(w,area.clientWidth)-area.clientWidth/2);area.scrollTop=Math.max(0,cy*Math.max(h,area.clientHeight)-area.clientHeight/2);
      area.classList.toggle("is-zoomed",scale>1);label.textContent=scale===1?"全体":scale+"倍";minus.disabled=reset.disabled=scale===1;plus.disabled=scale===4;
    }
    function buildViewer(out,m,site){
      const id=++loadId,frame=el("section","em-frame"),area=el("div","em-image"),inner=el("div","em-image-inner");
      area.tabIndex=0;area.setAttribute("aria-label","画像観察エリア。拡大時はスクロールして移動できます。");inner.append(el("p","em-note","画像を読み込んでいます…"));area.append(inner);frame.append(area);
      const tools=el("div","em-tools"),minus=btn("−","zoom","-1"),plus=btn("＋","zoom","1"),reset=btn("全体へ","reset"),label=el("span","em-zoom","全体"),quality=btn(high?"標準画質":"高精細で見る","high"),big=btn(display?"通常の展示":"大型画面で見る","display");
      minus.setAttribute("aria-label","縮小");plus.setAttribute("aria-label","拡大");minus.disabled=plus.disabled=reset.disabled=true;
      quality.hidden=!!m.generated||m.width<=1280;quality.setAttribute("aria-pressed",String(high));big.setAttribute("aria-pressed",String(display));tools.append(minus,label,plus,reset,quality,big);frame.append(tools);
      const originalSize=el("p","em-note","原画像 "+m.width.toLocaleString("ja-JP")+" × "+m.height.toLocaleString("ja-JP")+" px"+(m.generated?"":" ／ 高精細表示は最大3,840px幅"));originalSize.dataset.emOriginalSize="";const status=el("p","em-note","画像を読み込んでいます…");status.dataset.emDisplaySize="";status.setAttribute("role","status");frame.append(originalSize,status);
      const credit=el("div","em-credit");
      if(m.generated){credit.append(el("strong","",m.credit),el("p","",m.notes),link("歴史資料の参考",m.reference));}
      else credit.append(document.createTextNode(m.author+" · "),link(m.license,m.licenseUrl),document.createTextNode(" · "),link("原本・出典（全解像度）",m.source),document.createTextNode(" · 表示倍率のみ変更"));
      frame.append(credit);out.append(frame);
      const img=el("img","");img.alt=m.alt||m.title+"の"+m.category;img.draggable=false;img.decoding="async";img.referrerPolicy="no-referrer";
      let fallback=false;
      const valid=()=>active&&key===site.key&&id===loadId;
      img.onload=()=>{if(!valid())return;inner.replaceChildren(img);viewer={area,inner,img,label,minus,plus,reset,media:m};resize();status.textContent=(fallback?"高精細版を取得できなかったため標準画像を表示中。":"表示画像：")+img.naturalWidth.toLocaleString("ja-JP")+" × "+img.naturalHeight.toLocaleString("ja-JP")+" px"+(m.generated?"（AI生成）":"");if(fallback){quality.textContent="高精細を再試行";quality.setAttribute("aria-pressed","false");}};
      img.onerror=()=>{if(!valid())return;if(high&&!fallback&&!m.generated){high=false;fallback=true;img.src=imageUrl(m);return;}inner.replaceChildren(el("p","em-note",m.generated?"再現画はまだアプリに配置されていません。解説を読んでみよう。":"画像を取得できませんでした。原本・出典から確認できます。"));status.textContent="写真がなくても観察メモと解説は使えます。";};
      const src=galleryImageUrl(m,high);if(src)img.src=src;else img.onerror();
      area.addEventListener("pointerdown",e=>{if(!valid()||scale<=1||e.pointerType==="touch"||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,l:area.scrollLeft,t:area.scrollTop};try{area.setPointerCapture(e.pointerId);}catch(err){}e.preventDefault();});
      area.addEventListener("pointermove",e=>{if(drag?.id!==e.pointerId)return;area.scrollLeft=drag.l-e.clientX+drag.x;area.scrollTop=drag.t-e.clientY+drag.y;});
      const end=e=>{if(drag?.id===e.pointerId)drag=null;};for(const type of ["pointerup","pointercancel","lostpointercapture"])area.addEventListener(type,end);
    }
    function clearFilmTimer(f){if(f?.timer){window.clearTimeout(f.timer);f.timer=0;}}
    function detachFilmPlayer(f){
      if(!f)return;
      clearFilmTimer(f);const v=f.video;f.video=null;
      if(v){try{v.pause();v.removeAttribute("src");v.load();}catch(e){}v.remove();}
      f.host.hidden=true;f.poster.hidden=false;f.play.disabled=false;f.stop.disabled=true;
    }
    // Theater mode only changes layout. Keep the current media element and its playback position.
    function setFilmTheater(on,focus=true){
      const f=filmSession;if(!f)return false;
      if(on&&(!active||tab!=="film"||!api.photos()))return false;
      f.theater=!!on;dlg.classList.toggle("em-film-theater",f.theater);
      dlg.setAttribute("aria-labelledby",f.theater?"em-film-theater-title":"ef-museum-title");
      f.theaterButton.setAttribute("aria-pressed",String(f.theater));
      f.theaterButton.textContent=f.theater?"通常展示に戻る":"大画面シアターで見る";
      if(focus){scroll().scrollTop=0;f.theaterButton.focus({preventScroll:true});if(!f.theater)f.theaterButton.scrollIntoView({block:"nearest",behavior:"instant"});}
      return true;
    }
    function releaseFilm(){const f=filmSession;if(f)setFilmTheater(false,false);filmSession=null;detachFilmPlayer(f);}
    function setFilmQuality(quality){
      const f=filmSession;if(!f||!["standard","high"].includes(quality))return;
      detachFilmPlayer(f);f.quality=quality;
      f.choices.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.key===quality)));
      f.status.textContent="画質を選びました。再生を押すと映像を読み込みます。";
    }
    function startFilm(){
      const f=filmSession;if(!active||!api.photos()||!f||f.video||tab!=="film")return;
      const url=f.clip.sources?.[f.quality];if(!url)return;
      const v=el("video","em-film-video");
      v.controls=true;v.muted=true;v.defaultMuted=true;v.playsInline=true;v.preload="none";
      v.setAttribute("aria-label",f.clip.title+"（撮影時の実写映像）");v.setAttribute("playsinline","");v.setAttribute("muted","");
      const valid=()=>filmSession===f&&f.video===v&&active&&tab==="film"&&api.photos();
      function fail(){if(!valid())return;detachFilmPlayer(f);f.status.textContent="映像を読み込めませんでした。写真や解説で観察できるよ。もう一度再生することもできます。";}
      function wait(){clearFilmTimer(f);f.timer=window.setTimeout(fail,8000);}
      if(!v.canPlayType("video/webm")){f.status.textContent="この端末ではWebM映像を再生できません。写真・原本・解説で観察できます。";return;}
      f.video=v;f.play.disabled=true;f.stop.disabled=false;f.host.append(v);f.status.textContent="映像を読み込んでいます…";
      v.addEventListener("playing",()=>{if(!valid())return;clearFilmTimer(f);f.poster.hidden=true;f.host.hidden=false;f.status.textContent="実写映像を再生中。停止・巻き戻し・音量は映像の操作バーで変更できます。";});
      v.addEventListener("waiting",()=>{if(valid()&&!v.paused)wait();});
      v.addEventListener("pause",()=>{if(valid()){clearFilmTimer(f);f.status.textContent="一時停止中。映像の再生ボタンで再開できます。";}});
      v.addEventListener("ended",()=>{if(valid()){clearFilmTimer(f);f.status.textContent="観賞完了。もう一度再生することもできます。";}});
      v.addEventListener("error",fail);
      wait();v.src=url;
      try{const promise=v.play();if(promise?.catch)promise.catch(()=>{if(valid())fail();});}catch(e){fail();}
    }
    function buildFilm(out,site,clip){
      const frame=el("section","em-film-frame"),poster=el("div","em-film-poster"),host=el("div","em-film-host");host.hidden=true;
      const scene=mediaFor(scenes,time,art,site.key,"now",true);
      if(scene&&imageUrl(scene)){
        const img=el("img","");img.alt=site.name+"の記録写真";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.onerror=()=>img.replaceWith(el("p","em-note","写真を取得できません。下の解説を読んでね。"));img.src=imageUrl(scene);poster.append(img);
        const credit=el("p","em-credit");credit.append(document.createTextNode("代替写真： "+scene.author+" · "),link(scene.license,scene.licenseUrl),document.createTextNode(" · "),link("写真の原本",scene.source));poster.append(credit);
      }else poster.append(el("p","em-note","ここでは実写映像を選んで観察できます。"));
      const title=el("h3","",clip.title),status=el("p","em-note","再生を押すまで動画は読み込みません。"),tools=el("div","em-film-tools"),quality=el("div","em-film-quality"),choices=[];
      title.id="em-film-theater-title";
      const programKeys=Object.keys(films).filter(k=>byKey.has(k)),program=el("div","em-film-program"),programButtons=el("div","em-film-program-buttons");
      programButtons.setAttribute("role","group");programButtons.setAttribute("aria-label","シアターの上映作品");
      const position=programKeys.indexOf(site.key)+1;
      const meta=el("p","em-film-meta",site.name+" ｜ "+clip.kind+" ｜ 約"+Math.round(clip.duration)+"秒");
      const badge=el("p","em-eyebrow","EARTH CINEMA · "+String(position).padStart(2,"0")+" / "+String(programKeys.length).padStart(2,"0"));
      const theaterButton=btn("大画面シアターで見る","film-theater");theaterButton.setAttribute("aria-pressed","false");
      const topbar=el("div","em-film-topbar");topbar.append(badge,theaterButton);
      for(const k of programKeys){const b=btn(byKey.get(k).name,"film-site",k);b.setAttribute("aria-pressed",String(k===site.key));b.disabled=k===site.key;programButtons.append(b);}
      program.append(el("p","em-eyebrow","シアターの上映作品"),programButtons,el("p","em-note","作品を切り替えると今の映像を閉じます。次の作品も再生ボタンを押すまで動画は読み込みません。"),btn("← 実写映像館の一覧へ","film-list"));
      status.dataset.emFilmStatus="";status.setAttribute("role","status");quality.setAttribute("role","group");quality.setAttribute("aria-label","映像の画質");
      for(const [q,label] of [["standard","標準画質"],["high","高画質"]]){const b=btn(label,"film-quality",q);b.setAttribute("aria-pressed",String(q==="standard"));quality.append(b);choices.push(b);}
      const play=btn("映像を再生する →","film-play"),stop=btn("映像を閉じる","film-stop");play.className="em-primary";stop.disabled=true;
      tools.append(quality,play,stop);const credit=el("div","em-credit");credit.append(document.createTextNode(clip.author+" · "),link(clip.license,clip.licenseUrl),document.createTextNode(" · "),link("映像の原本",clip.source),el("p","em-note","実写・撮影時の風景。タイムラプスは時間を短縮した映像です。最初は無音。"));
      frame.append(topbar,title,meta,poster,host,tools,status,el("p","em-question",clip.caption),credit,program);
      if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)frame.append(el("p","em-note","動きひかえめの端末設定を検出しました。自動再生はしません。写真のままでも観察できます。"));
      out.append(frame);filmSession={clip,quality:"standard",poster,host,play,stop,status,choices,theaterButton,theater:false,video:null,timer:0};
    }
    function releaseCompare(){
      const current=comparePreview;comparePreview=null;
      if(current?.url){URL.revokeObjectURL(current.url);current.url=null;}
    }
    function compareCard(entry){
      const card=el("article","em-compare-card");card.dataset.emCompare=entry.id;
      card.append(el("span","em-eyebrow",entry.title),el("h3","",entry.date));
      const media=entry.media;
      if(media&&imageUrl(media)){
        const frame=el("div","em-compare-image"),img=el("img","");
        const message=el("p","em-note","読み込み中…");frame.append(message);
        img.alt=media.alt||media.title;img.decoding="async";img.referrerPolicy="no-referrer";
        img.onload=()=>{if(frame.isConnected)frame.replaceChildren(img);};
        img.onerror=()=>{if(frame.isConnected)message.textContent=media.generated?"再現画は別素材です。配置されていない場合は解説で学べます。":"画像を読み込めません。下の出典で確認できます。";};
        card.append(frame);img.src=imageUrl(media);
        const credit=el("div","em-credit");
        if(media.generated)credit.append(el("strong","","AI生成の再現イラスト｜実写ではない"),el("p","",media.notes),link("参考資料",media.reference));
        else credit.append(document.createTextNode(media.author+" · "),link(media.license,media.licenseUrl),document.createTextNode(" · "),link("原本・出典",media.source));
        card.append(credit);
      }else card.append(el("p","em-note",!api.photos()?"画像OFF。文章で比較できます。":entry.id==="then"?"この地点の再現画はまだ準備されていません。以下は資料に基づく文章による案内です。":"画像資料は準備中です。"));
      card.append(el("p","",entry.note));
      if(entry.unknown)card.append(el("p","em-uncertain","まだわからないこと： "+entry.unknown));
      if(entry.media)card.append(btn("資料を大きく見る","tab",entry.id==="then"?"art":entry.id));
      return card;
    }
    function addComparison(out,site,t){
      const intro=el("section","em-compare");intro.append(el("span","em-eyebrow","TIME TRAVEL THEATER"),el("h3","","3つの時代の手がかりをくらべる"),el("p","em-note","構図・縮尺・資料の種類が異なるため、同じ位置の厳密な復元比較ではありません。"));
      const grid=el("div","em-compare-grid");historyComparison(scenes,time,art,site.key,api.photos()).forEach(entry=>grid.append(compareCard(entry)));intro.append(grid);
      const facts=el("section","em-info");facts.append(el("h3","","資料からわかっていること"));const ul=el("ul","");t.facts.forEach(v=>ul.append(el("li","",v)));facts.append(ul);
      const refs=el("details","em-refs");refs.append(el("summary","","歴史解説の参考資料"));t.sources.forEach(([label,url])=>refs.append(link(label,url)));facts.append(refs);intro.append(facts);
      const quiz=el("section","em-info em-evidence-quiz"),question=evidenceQuestion(time,site.key);
      quiz.append(el("h3","","資料探偵チャレンジ"),el("p","em-question",question.question));const feedback=el("p","em-note","考えた答えを選んでね。");feedback.dataset.emEvidenceFeedback="";feedback.setAttribute("role","status");
      const choices=el("div","em-evidence-options");question.choices.forEach((text,i)=>{const b=el("button","",text);b.type="button";b.dataset.emEvidenceAnswer=String(i);b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>{Array.from(choices.querySelectorAll("button")).forEach(x=>x.setAttribute("aria-pressed",String(x===b)));feedback.textContent=i===question.correct?"✓ 正解！ "+question.explain:"もう一度考えよう。資料が記録された時期と建造された時期を比べてみてね。";});choices.append(b);});quiz.append(choices,feedback);intro.append(quiz);
      if(api.photos()){
        const local=el("details","em-local-preview");local.append(el("summary","","先生用｜端末の再現イラストを試す"));
        const label=el("label","em-search","端末内のPNG・JPEG・WebP（12MB以下）");const input=el("input","");input.type="file";input.accept="image/png,image/jpeg,image/webp";input.dataset.emCompareFile="";label.append(input);
        const status=el("p","em-note","画像は外部に送信・保存しません。内容は未検証です。");status.setAttribute("role","status");
        const frame=el("div","em-compare-image");frame.hidden=true;
        const clear=el("button","","試し表示を外す");clear.type="button";clear.disabled=true;clear.dataset.emCompareClear="";
        function clearLocal(){if(comparePreview?.url)URL.revokeObjectURL(comparePreview.url);comparePreview=null;frame.replaceChildren();frame.hidden=true;clear.disabled=true;input.value="";}
        clear.addEventListener("click",()=>{clearLocal();status.textContent="試し表示を外しました。";});
        input.addEventListener("change",()=>{const file=input.files?.[0];clearLocal();if(!file)return;if(!validPreview(file)){status.textContent="PNG・JPEG・WebPの12MB以下を選んでね。";return;}
          const url=URL.createObjectURL(file),session={url};comparePreview=session;
          const img=el("img","");img.alt="端末で選んだ再現イラスト（未検証）";img.onload=()=>{if(comparePreview!==session||!frame.isConnected)return;frame.replaceChildren(el("strong","","端末の画像｜内容は未検証・史実の証拠ではない"),img);frame.hidden=false;clear.disabled=false;status.textContent="試し表示中。閉じると画像を解放します。";};
          img.onerror=()=>{if(comparePreview!==session)return;clearLocal();status.textContent="画像を開けませんでした。";};img.src=url;
        });
        local.append(label,status,frame,clear);intro.append(local);
      }
      out.append(intro);
    }
    function releaseGalleryLocal(){
      localRequest++;
      if(galleryLocal?.url)URL.revokeObjectURL(galleryLocal.url);
      galleryLocal=null;if(galleryCompare==="local")galleryCompare=null;
    }
    function renderLocalGalleryControls(section,site){
      if(!api.photos())return;
      const local=el("details","em-local-preview em-gallery-local-controls");local.open=!!galleryLocal;
      local.append(el("summary","","先生用｜写真と端末のイラストをくらべる"),el("p","em-note","PNG・JPEG・WebP（12MB以下）。端末内で一時表示するだけで、アップロード・自動保存しません。史実・監修済みの資料とは扱いません。"));
      const label=el("label","em-search","比較用の画像を選ぶ"),input=el("input","");input.type="file";input.accept="image/png,image/jpeg,image/webp";input.dataset.emGalleryFile="";label.append(input);
      const status=el("p","em-note",galleryLocal?"選択中： "+galleryLocal.width+" × "+galleryLocal.height+" px。内容は未検証。":"画像を選ぶと、主画像のとなりに表示します。");status.dataset.emGalleryLocalStatus="";status.setAttribute("role","status");
      local.append(label,status);
      if(galleryLocal){const clear=btn("試し表示を外す","gallery-local-clear");local.append(clear);}
      input.addEventListener("change",()=>{
        const file=input.files?.[0];if(!file)return;
        if(!validPreview(file)){status.textContent="PNG・JPEG・WebPの12MB以下を選んでね。";input.value="";return;}
        const request=++localRequest,expectedKey=site.key,url=URL.createObjectURL(file),img=new Image();
        status.textContent="端末の画像を読み込んでいます…";
        img.onload=()=>{
          if(request!==localRequest||!active||key!==expectedKey||tab!=="gallery"||!api.photos()){URL.revokeObjectURL(url);return;}
          if(galleryLocal?.url)URL.revokeObjectURL(galleryLocal.url);
          galleryLocal={url,width:img.naturalWidth,height:img.naturalHeight,site:expectedKey};
          galleryCompare="local";detail();$("[data-em-gallery-local-status]")?.scrollIntoView({block:"nearest"});
        };
        img.onerror=()=>{URL.revokeObjectURL(url);if(request===localRequest&&status.isConnected){status.textContent="画像を開けませんでした。";input.value="";}};
        img.src=url;
      });
      section.append(local);
    }
    function renderAssetPackControls(host){
      if(!api.photos()||!registered.length)return;
      const panel=el("details","em-asset-pack");panel.open=verifiedArt.size>0||!!assetMessage;
      panel.append(el("summary","","先生用｜登録済みイラスト素材を一括表示"),el("p","em-note","素材パックを展開し、4枚のWebPをまとめて選択できます。ファイル名・容量・SHA-256が台帳と一致した画像だけを使用します。展示室を閉じると解放します。送信・自動保存はしません。専門監修済みという意味ではありません。"));
      const label=el("label","em-search","展開したWebPファイルを選ぶ"),input=el("input","");input.type="file";input.accept="image/webp,.webp";input.multiple=true;input.dataset.emAssetFiles="";label.append(input);
      const status=el("p","em-note",assetMessage||"この展示で読み込み済み："+verifiedArt.size+" / "+registered.length+" 枚。");status.dataset.emAssetStatus="";status.setAttribute("role","status");
      const clear=btn("一括表示を外す","asset-clear");clear.disabled=verifiedArt.size===0;panel.append(label,status,clear);
      input.addEventListener("change",async()=>{
        const files=Array.from(input.files||[]);input.value="";if(!files.length)return;
        if(files.length>registered.length){status.textContent="登録済みWebPを最大"+registered.length+"枚選んでください。";input.value="";return;}
        if(!globalThis.crypto?.subtle){status.textContent="この環境ではハッシュを確認できません。HTTPSで開くか、個別プレビューを使ってください。";return;}
        const request=++assetRequest;status.textContent="素材の照合中…";
        let accepted=0,rejected=0;
        for(const file of files){
          let result=null;try{result=await verifyGalleryAsset(file,registered);}catch(e){}
          if(request!==assetRequest||!active||!api.photos())return;
          if(!result){rejected++;continue;}
          const src=result.manifest.src,previous=verifiedArt.get(src);
          if(previous)URL.revokeObjectURL(previous);
          verifiedArt.set(src,URL.createObjectURL(new Blob([result.bytes],{type:"image/webp"})));accepted++;
        }
        if(request!==assetRequest||!active)return;
        assetMessage="照合一致："+accepted+"枚／不一致："+rejected+"枚。読み込み済み："+verifiedArt.size+" / "+registered.length+" 枚。";
        if(scaleActive)return;
        render();$("[data-em-asset-status]")?.scrollIntoView({block:"nearest"});
      });
      host.append(panel);
    }
    function renderGalleryFocus(host,site,media){
      const points=galleryFocusPoints(site.key,media);if(!points.length)return;
      const section=el("section","em-focus-guide");section.append(el("h4","","イラストの3つの観察ポイント"),el("p","em-note","描かれた位置への部分拡大です。正確な遺跡の位置や寸法を示すものではありません。"));
      const buttons=el("div","em-focus-options"),status=el("p","em-note","気になる部分を選んでね。");status.dataset.emFocusStatus="";status.setAttribute("role","status");
      for(const point of points){const b=btn(point.label,"gallery-focus",point.id);b.setAttribute("aria-pressed","false");buttons.append(b);}
      section.append(buttons,status);host.append(section);
    }
    function focusGalleryPoint(pointId){
      if(tab!=="gallery"||!key)return;
      const media=galleryChoice(galleryEntries(scenes,time,art,key),galleryId),point=galleryFocusPoints(key,media).find(p=>p.id===pointId);if(!point)return;
      const status=$("[data-em-focus-status]");if(!viewer||viewer.media?.src!==media.src){if(status)status.textContent=point.note+"（画像がまだ表示できないため拡大できません。）";return;}
      const {area,inner,img}=viewer;scale=3;resize();
      area.scrollLeft=Math.max(0,img.offsetWidth*point.x+(inner.clientWidth-img.offsetWidth)/2-area.clientWidth/2);
      area.scrollTop=Math.max(0,img.offsetHeight*point.y+(inner.clientHeight-img.offsetHeight)/2-area.clientHeight/2);
      $$('[data-em="gallery-focus"]').forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.key===pointId)));
      if(status)status.textContent=point.note;
    }
    function renderSecondaryViewer(card,m){
      const area=el("div","em-gallery-secondary-image em-secondary-viewer");area.tabIndex=0;area.setAttribute("aria-label","比較画像。拡大した画像はスクロールして観察できます。");
      const status=el("p","em-note");status.dataset.emSecondaryStatus="";status.setAttribute("role","status");
      const tools=el("div","em-atlas-tools"),quality=el("button","","高精細で見る"),minus=el("button","","−"),plus=el("button","","＋"),reset=el("button","","全体に戻す"),label=el("span","em-secondary-zoom","全体");
      for(const b of [quality,minus,plus,reset])b.type="button";
      quality.dataset.emSecondaryQuality="";minus.dataset.emSecondaryMinus="";plus.dataset.emSecondaryPlus="";reset.dataset.emSecondaryReset="";label.dataset.emSecondaryZoom="";
      minus.setAttribute("aria-label","比較画像を縮小");plus.setAttribute("aria-label","比較画像を拡大");quality.hidden=!!m.generated||m.width<=1280;
      let img=null,serial=0,zoom=1,requestedHigh=false,ready=false;
      function setZoom(value){
        zoom=value;area.classList.toggle("is-zoomed",zoom>1);label.textContent=zoom===1?"全体":zoom+"倍";
        if(img)img.style.width=zoom*100+"%";
        minus.disabled=reset.disabled=!ready||zoom===1;plus.disabled=!ready||zoom===4;
        if(zoom===1)area.scrollLeft=area.scrollTop=0;
      }
      function disposeImage(){if(img){img.onload=null;img.onerror=null;img.removeAttribute("src");img=null;}}
      function load(wantHigh,fromFallback=false){
        if(!api.photos()||!card.isConnected)return;
        const url=galleryImageUrl(m,wantHigh);if(!url)return;
        const id=++serial;requestedHigh=wantHigh;ready=false;disposeImage();setZoom(1);
        quality.setAttribute("aria-pressed",String(wantHigh));quality.textContent=wantHigh?"標準画質に戻す":"高精細で見る";
        area.replaceChildren(el("p","em-note","比較画像を読み込んでいます…"));status.textContent=fromFallback?"高精細取得失敗・標準画像を読み込み中。":"読み込み中。";
        const candidate=el("img","");img=candidate;candidate.alt=m.alt||m.title||m.angle;candidate.decoding="async";candidate.referrerPolicy="no-referrer";candidate.draggable=false;candidate.hidden=true;
        const valid=()=>serial===id&&card.isConnected&&api.photos();
        candidate.onload=()=>{if(!valid())return;candidate.hidden=false;area.replaceChildren(candidate);ready=true;setZoom(1);status.textContent=(fromFallback?"高精細取得失敗・標準表示：":wantHigh?"高精細表示：":"表示画像：")+candidate.naturalWidth.toLocaleString("ja-JP")+" × "+candidate.naturalHeight.toLocaleString("ja-JP")+" px";};
        candidate.onerror=()=>{if(!valid())return;if(wantHigh&&!m.generated){load(false,true);return;}disposeImage();area.replaceChildren(el("p","em-note",m.generated?"再現画はまだ配置されていません。":"画像を取得できませんでした。"));status.textContent="画像がなくても解説・出典で観察できます。";};
        area.append(candidate);candidate.src=url;
      }
      quality.addEventListener("click",()=>load(!requestedHigh));minus.addEventListener("click",()=>{if(ready)setZoom(zoomStep(zoom,-1));});plus.addEventListener("click",()=>{if(ready)setZoom(zoomStep(zoom,1));});reset.addEventListener("click",()=>{if(ready)setZoom(1);});
      setZoom(1);tools.append(minus,label,plus,reset,quality);card.append(area,tools,status);
      disposeSecondary=()=>{serial++;ready=false;disposeImage();};
      queueMicrotask(()=>{if(card.isConnected&&api.photos())load(false);});
    }
    function renderGallery(out,site){
      const entries=galleryEntries(scenes,time,art,site.key),main=galleryChoice(entries,galleryId);
      if(!main)return;
      galleryId=main.id;
      if(galleryCompare===main.id||galleryCompare==="local"&&(!galleryLocal||galleryLocal.site!==site.key)||galleryCompare!=="local"&&!entries.some(m=>m.id===galleryCompare))galleryCompare=null;
      const section=el("section","em-deep-gallery");section.dataset.emDeepGallery="";
      section.append(el("span","em-eyebrow","HERITAGE DEEP GALLERY"),el("h3","","写真と資料で、ひとつの遺産を深く知る"),el("p","em-note","別々の視点や時代の画像です。実写・歴史資料・AI再現画は区別して表示します。"));
      const lenses=galleryLenses(site.key,entries);
      if(lenses.length){
        const route=el("section","em-gallery-lenses");route.append(el("h4","","5つの視点から探検しよう"),el("p","em-note","気になる視点を選んでね。つくりでは実写と未監修の教材イメージを比べます。建築内部を撮影した資料や正確な実測図を意味しません。"));
        const buttons=el("div","em-lens-buttons");buttons.setAttribute("role","group");buttons.setAttribute("aria-label","探検する視点");
        const selected=lenses.find(l=>l.a===galleryId&&l.b===galleryCompare);
        for(const lens of lenses){
          const b=btn("","gallery-lens",lens.id);b.append(el("small","",String(LENS_LABELS.findIndex(x=>x[0]===lens.id)+1).padStart(2,"0")),el("strong","",lens.title));b.setAttribute("aria-pressed",String(selected?.id===lens.id));buttons.append(b);
        }
        route.append(buttons);
        const prompt=el("p","em-question",selected?selected.title+"のミッション："+selected.question:"自由観察中。上の視点からミッションを選べるよ。");prompt.dataset.emLensQuestion="";prompt.setAttribute("role","status");route.append(prompt);section.append(route);
      }
      const tray=el("div","em-gallery-tray");tray.setAttribute("role","group");tray.setAttribute("aria-label","見たい写真・資料");
      for(const m of entries){
        const b=btn("","gallery-select",m.id);b.setAttribute("aria-pressed",String(main.id===m.id));b.className="em-gallery-card";
        const thumb=el("div","em-gallery-thumb");
        if(api.photos()&&imageUrl(m)){
          const img=el("img","");img.alt="";img.loading="lazy";img.decoding="async";img.referrerPolicy="no-referrer";img.onerror=()=>thumb.replaceChildren(el("span","",m.generated?"AI試作・画像未配置":m.angle));img.src=m.generated?galleryImageUrl(m):window.EarthQuality?.galleryUrl(imageUrl(m),330)||imageUrl(m);thumb.append(img);
        }else thumb.append(el("span","",m.generated?"AI・試作":m.angle));
        const kind=m.kind==="illustration"?(m.id==="layout"?"AI景観解説・実写ではない":m.id==="castle"?"AI建築解説・実写ではない":"AI構造解説・実写ではない"):m.kind==="art"?"AI再現画・実写ではない":m.kind==="archive"?"歴史資料":"実写";
        const label=el("span","em-gallery-label");label.append(el("small","",kind+"｜"+m.angle),el("strong","",m.title||m.angle));b.append(thumb,label);tray.append(b);
      }
      section.append(tray);renderAssetPackControls(section);
      if(!entries.some(m=>m.generated))section.append(el("p","em-note","この遺産の生成再現画・構造イラストは未制作です。現在の写真と実在の歴史資料を展示しています。"));
      else section.append(el("p","em-note","AI生成素材は制作済み試作の登録情報です。画像本体が未配置の場合は解説を表示します。専門監修は未実施です。"));
      const presets=galleryPresets(site.key,entries),guideBar=el("div","em-gallery-presets");guideBar.append(el("strong","","おすすめの観察セット"));
      const presetButtons=el("div","em-gallery-compare-choices");presetButtons.setAttribute("role","group");presetButtons.setAttribute("aria-label","おすすめの観察セット");
      for(const preset of presets){const b=btn(preset.title+" →","gallery-preset",preset.id);b.setAttribute("aria-pressed",String(galleryId===preset.a&&galleryCompare===preset.b));presetButtons.append(b);}
      guideBar.append(presetButtons);const selectedPreset=presets.find(p=>p.a===galleryId&&p.b===galleryCompare);if(selectedPreset){const q=el("p","em-question",selectedPreset.question);q.dataset.emGalleryPresetQuestion="";guideBar.append(q);}section.append(guideBar);
      const bar=el("div","em-gallery-bar");bar.append(el("strong","","比較する資料を選ぶ（任意）"));
      const choices=el("div","em-gallery-compare-choices");choices.setAttribute("role","group");choices.setAttribute("aria-label","比較する写真・資料");
      const off=btn("比較なし","gallery-compare","none");off.setAttribute("aria-pressed",String(!galleryCompare));choices.append(off);
      for(const m of entries.filter(m=>m.id!==main.id)){const b=btn(m.angle,"gallery-compare",m.id);b.setAttribute("aria-pressed",String(galleryCompare===m.id));choices.append(b);}
      if(galleryLocal){const b=btn("端末のイラスト","gallery-compare","local");b.setAttribute("aria-pressed",String(galleryCompare==="local"));choices.append(b);}
      bar.append(choices);section.append(bar);renderLocalGalleryControls(section,site);
      const panels=el("div","em-gallery-panels"+(galleryCompare?" is-paired":"")),primary=el("article","em-gallery-primary");primary.dataset.emGalleryPrimary=main.id;
      primary.append(el("p","em-tag","資料A｜"+main.category),el("h3","",main.title||main.angle));
      if(main.date)primary.append(el("p","em-note","撮影・記録： "+main.date));
      panels.append(primary);section.append(panels);out.append(section);
      if(api.photos()&&imageUrl(main)){buildViewer(primary,main,site);}else{
        primary.append(el("p","em-note","画像OFF。解説と出典を使って観察できます。"));
        const credit=el("div","em-credit");
        if(main.generated)credit.append(el("strong","",main.credit),el("p","",main.notes),link("歴史資料の参考",main.reference));
        else credit.append(document.createTextNode(main.author+" · "),link(main.license,main.licenseUrl),document.createTextNode(" · "),link("原本・出典",main.source));
        primary.append(credit);
      }
      primary.append(el("p","em-question",main.prompt));if(api.photos())renderGalleryFocus(primary,site,main);
      if(main.generated)primary.append(el("p","em-uncertain","生成イラストは史料そのものではありません。配置状況は画像表示で確認してください。専門監修前の試作素材です。"));
      const secondary=entries.find(m=>m.id===galleryCompare);
      if(galleryCompare==="local"&&galleryLocal&&api.photos()){
        const card=el("article","em-gallery-secondary");card.dataset.emGallerySecondary="local";card.append(el("p","em-tag","端末のイラスト｜未検証・実写や史料の証拠ではない"),el("h3","","端末で選んだ比較画像"));
        const frame=el("div","em-gallery-secondary-image"),img=el("img","");img.alt="端末で選んだ未検証の比較画像";img.src=galleryLocal.url;frame.append(img);card.append(frame,el("p","em-note","画像寸法 "+galleryLocal.width.toLocaleString("ja-JP")+" × "+galleryLocal.height.toLocaleString("ja-JP")+" px。画面を閉じると解放します。"));panels.append(card);
      }else if(secondary){
        const card=el("article","em-gallery-secondary");card.dataset.emGallerySecondary=secondary.id;card.append(el("p","em-tag","資料B｜"+secondary.category),el("h3","",secondary.title||secondary.angle));
        if(secondary.date)card.append(el("p","em-note","撮影・記録： "+secondary.date));
        if(api.photos()&&imageUrl(secondary)){renderSecondaryViewer(card,secondary);}else card.append(el("p","em-note","画像OFF。解説で比較できます。"));
        const credit=el("div","em-credit");
        if(secondary.generated)credit.append(el("strong","",secondary.credit),el("p","",secondary.notes),link("歴史資料の参考",secondary.reference));
        else credit.append(document.createTextNode(secondary.author+" · "),link(secondary.license,secondary.licenseUrl),document.createTextNode(" · "),link("原本・出典",secondary.source),el("p","em-note","原画像 "+secondary.width.toLocaleString("ja-JP")+" × "+secondary.height.toLocaleString("ja-JP")+" px"));
        card.append(credit,el("p","em-question",secondary.prompt),btn("こちらを大きく見る →","gallery-select",secondary.id));panels.append(card);
      }
      const reference={kind:"gallery",key:site.key,media:[main.id,...(galleryCompare?[galleryCompare]:[])]};
      if(discoveryContext(reference,sites,scenes,films,time))discoveryActions(section,reference,null,true);
      else if(typeof api.discovery==="function")section.append(el("p","em-note","発見シートには出典付きの記録写真・歴史資料の組合せを残せます。AI試作や端末の画像を選んでいるときは、実写・歴史資料を選び直してください。"));
      section.append(el("p","em-note","左右の画像は別々に拡大できます。縮尺・角度は一致しません。原画像の解像度は出典の記録、表示サイズは読み込んだ画像の実測値です。"));
    }




    function renderGeologyConceptPack(host){
      if(!api.photos()||!localGeologyPreviewAllowed(window.location))return;
      const details=el("details","em-local-preview em-geology-concept-pack");details.dataset.emGeologyConceptPack="";
      details.append(el("summary","","先生用｜演出原画4枚をまとめて読み込む"),el("p","em-note","統合素材ZIPを展開し、4枚のWebPを選んでください。選択順は自由です。ファイル名・容量・SHA-256・寸法を照合します。形成原画12枚とは別枠です。照合に失敗した対象枠は表示しません。"));
      const label=el("label","em-search","演出用WebPを最大4枚選ぶ"),input=el("input","");input.type="file";input.multiple=true;input.accept="image/webp,.webp";input.dataset.emGeologyConceptFiles="";label.append(input);
      const count=el("p","em-note");count.dataset.emGeologyConceptCount="";count.setAttribute("role","status");
      const status=el("p","em-note","未公開試作・ローカル限定。画像の送信・保存は行いません。");status.dataset.emGeologyConceptStatus="";status.setAttribute("role","status");
      const clear=el("button","","演出原画をすべて外す");clear.type="button";clear.dataset.emGeologyConceptClear="";
      const installed=el("button","","配置済みの演出原画4枚を読み込む");installed.type="button";installed.dataset.emGeologyConceptInstalled="";
      let serial=0,busy=false,abort=null;
      const valid=id=>id===serial&&active&&!key&&filter==="geology"&&api.photos()&&localGeologyPreviewAllowed(window.location)&&details.isConnected;
      function refresh(){
        const states=[...geologyConceptControllers.values()];
        count.textContent="表示済み："+states.filter(c=>c.loaded()).length+" / 4枚";
        clear.disabled=!busy&&!states.some(c=>c.active());
        input.disabled=busy;installed.disabled=busy;
      }
      function cancel(){serial++;busy=false;if(abort)abort.abort();abort=null;}
      refreshGeologyConceptPack=refresh;
      geologyConceptDisposers.add(cancel);
      clear.addEventListener("click",()=>{
        cancel();
        for(const c of geologyConceptControllers.values())c.release();
        status.textContent="演出原画をすべて解放しました。形成原画には影響しません。";refresh();
      });
      input.addEventListener("change",async()=>{
        const files=Array.from(input.files||[]);input.value="";if(!files.length)return;
        const plan=planGeologyConceptFiles(files);
        if(!plan){status.textContent="4枚以下を選んでください。";return;}
        const id=++serial;busy=true;status.textContent="演出原画を照合中…";refresh();
        const results=await Promise.all(plan.accepted.map(async ({slot,file})=>{
          const c=geologyConceptControllers.get(slot);
          if(!c)return false;
          try{return await c.load(file);}catch{return false;}
        }));
        if(!valid(id))return;
        busy=false;
        status.textContent="照合一致："+results.filter(x=>x===true).length+"枚／不一致・中止："+(plan.rejected.length+results.filter(x=>x!==true).length)+"枚。";
        refresh();
      });
      installed.addEventListener("click",async()=>{
        if(busy)return;
        const id=++serial,controller=new AbortController();abort=controller;busy=true;
        const revisions=new Map([...geologyConceptControllers].map(([slot,c])=>[slot,c.revision()]));
        status.textContent="配置済み演出原画を照合中…";refresh();
        let pack=null;
        try{pack=await readInstalledGeologyConceptPack(window.location,(u,opts)=>window.fetch(u,opts),GEOLOGY_CONCEPT_DRAFTS,globalThis.crypto?.subtle,controller.signal);}catch{}
        if(!valid(id))return;
        if(!pack){busy=false;abort=null;status.textContent="配置済み原画を読み込めません。手動選択も使えます。";refresh();return;}
        const results=await Promise.all(pack.accepted.map(async ({slot,file})=>{
          const c=geologyConceptControllers.get(slot);
          if(!c||c.revision()!==revisions.get(slot))return false;
          try{return await c.load(file);}catch{return false;}
        }));
        if(!valid(id))return;
        busy=false;abort=null;
        status.textContent="ローカル照合一致："+results.filter(x=>x===true).length+"枚／未配置・不一致・中止："+(pack.rejected+results.filter(x=>x!==true).length)+"枚。";
        refresh();
      });
      details.append(el("p","em-note","初回だけ専用配置コマンドを実行すると、次回からこのボタンで読み込めます。未配置・不一致の枠は既に照合済みの画像を維持します。"),installed,label,count,status,clear);host.append(details);refresh();
    }
    function renderGeologyEntryArtwork(host,slot="entry"){
      // Independent local previews, never an actual landscape record or formation illustration.
      if(!api.photos()||!localGeologyPreviewAllowed(window.location))return;
      const slots={
        entry:{prefix:"emGeologyEntryArt",manifest:GEOLOGY_PARK_DRAFT,verify:verifyGeologyParkDraft,labelText:"入口原画",alt:"火山・峡谷・氷河の谷を一つの架空の景観にまとめた入口コンセプトアート",caption:"架空のテーマパーク景観｜AI生成イラスト・未公開試作。実在の地点の位置関係や実際の地形を表すものではありません。"},
        theater:{prefix:"emGeologyTheaterArt",manifest:GEOLOGY_THEATER_DRAFT,verify:verifyGeologyTheaterDraft,labelText:"シアター原画",alt:"長い時間の地形変化を想像するための架空の山岳景観",caption:"架空のシアター景観｜AI生成イラスト・未公開試作。実在の地点・年代・地形形成の復元ではありません。"},
        cross:{prefix:"emGeologyCrossArt",manifest:GEOLOGY_CROSS_DRAFT,verify:verifyGeologyCrossDraft,labelText:"特別展示原画",alt:"さまざまな色の岩層が露出した架空の峡谷の岩壁と川",caption:"架空の岩石景観｜AI生成イラスト・未公開試作。実在の地層・岩石の種類・年代・実測断面を示すものではありません。"},
        lab:{prefix:"emGeologyLabArt",manifest:GEOLOGY_LAB_DRAFT,verify:verifyGeologyLabDraft,labelText:"実験室原画",alt:"穴のある黒い岩石、層状の岩石、結晶の見える岩石、丸い石とルーペを観察台に並べた架空の静物画",caption:"架空の岩石観察イメージ｜AI生成イラスト・未公開試作。実在の標本写真・岩石の同定・採取地点・年代・縮尺を示す資料ではありません。"}
      };
      if(!has(slots,slot))return;
      const {prefix,manifest,verify,labelText,alt,caption:captionText}=slots[slot];
      const section=el("section","em-geology-entry-art");section.dataset[prefix]="";
      const frame=el("figure","em-geology-entry-art-frame");frame.hidden=true;
      const image=el("img","");image.alt=alt;
      const caption=el("figcaption","em-note",captionText);
      frame.append(caption);
      const details=el("details","em-local-preview");details.append(el("summary","","先生用｜"+labelText+"を試す"),el("p","em-note","ローカル開発環境専用。指定のWebPの名前・容量・SHA-256・寸法を照合して端末内だけで表示します。"));
      const label=el("label","em-search",manifest.src+" を選ぶ"),input=el("input","");input.type="file";input.accept="image/webp,.webp";input.dataset[prefix+"File"]="";label.append(input);
      const status=el("p","em-note",labelText+"は未読込。");status.dataset[prefix+"Status"]="";status.setAttribute("role","status");
      const clear=el("button","",labelText+"を外す");clear.type="button";clear.disabled=true;clear.dataset[prefix+"Clear"]="";
      let serial=0,url=null,pending=null;
      function release(message=labelText+"は未読込。"){
        serial++;image.removeAttribute("src");image.remove();frame.hidden=true;if(url)URL.revokeObjectURL(url);if(pending)URL.revokeObjectURL(pending);url=pending=null;clear.disabled=true;status.textContent=message;refreshGeologyConceptPack?.();
      }
      const valid=id=>id===serial&&active&&!key&&filter==="geology"&&api.photos()&&localGeologyPreviewAllowed(window.location)&&section.isConnected;
      async function load(file){
        if(!section.isConnected||!file)return false;
        release("原画を照合中…");const id=serial;clear.disabled=false;refreshGeologyConceptPack?.();
        let result=null;try{result=await verify(file,window.location);}catch{}
        if(!valid(id))return false;
        if(!result){release("照合不一致。指定の試作WebPを選んでください。");return false;}
        const candidate=new Image();const next=URL.createObjectURL(new Blob([result.bytes],{type:"image/webp"}));pending=next;candidate.src=next;
        try{await candidate.decode();}catch{if(valid(id))release("画像を開けませんでした。");return false;}
        if(!valid(id))return false;
        if(candidate.naturalWidth!==result.manifest.width||candidate.naturalHeight!==result.manifest.height){release("寸法不一致。画像は表示しません。");return false;}
        pending=null;url=next;image.src=url;frame.insertBefore(image,caption);frame.hidden=false;clear.disabled=false;status.textContent=labelText+"：照合一致・未公開試作。";refreshGeologyConceptPack?.();return true;
      }
      geologyConceptDisposers.add(()=>release());
      geologyConceptControllers.set(slot,{load,release:()=>release(labelText+"を解放しました。"),loaded:()=>url!==null,active:()=>!clear.disabled,revision:()=>serial});
      clear.addEventListener("click",()=>release(labelText+"を解放しました。"));
      input.addEventListener("change",()=>{const file=input.files?.[0];input.value="";if(file)load(file);});
      details.append(label,status,clear);section.append(frame,details);host.append(section);refreshGeologyConceptPack?.();
    }
    // Formation destinations use the same direct route from the park and between exhibits.
    const geologyDestinations={fuji:{name:"富士山",force:"火山",question:"溶岩が山をつくる"}, "w-75":{name:"グランドキャニオン",force:"流水",question:"川が谷を刻む"}, "w-308":{name:"ヨセミテ",force:"氷河",question:"氷が谷を広げる"}};
    function openGeologyTheater(siteKey){
      if(!byKey.has(siteKey)||!geologyFor(siteKey))return false;
      if(active)choose(siteKey,"geology");else if(!open(siteKey,"geology"))return false;
      const toggle=$("[data-em-geology-theater-toggle]");if(!toggle)return false;
      if(toggle.getAttribute("aria-pressed")!=="true")toggle.click();
      toggle.scrollIntoView({block:"center",behavior:"instant"});toggle.focus({preventScroll:true});return true;
    }
    function geologyNextDestinations(current){
      const nav=el("nav","em-geology-destinations");nav.dataset.emGeologyDestinations="";nav.setAttribute("aria-label","ほかの地形形成シアターへ");
      nav.append(el("h4","","次はどの地形へ？"));
      const grid=el("div","em-geology-destination-grid");
      for(const siteKey of GEOLOGY_KEYS){
        if(siteKey===current||!byKey.has(siteKey)||!geologyFor(siteKey))continue;
        const destination=geologyDestinations[siteKey];if(!destination)continue;
        const button=el("button","em-geology-destination");button.type="button";button.dataset.emGeologyNextSite=siteKey;button.dataset.emGeologyForce=destination.force;
        button.append(el("small","em-geology-destination-force",destination.force),el("strong","",destination.name),el("span","",destination.question),el("small","em-geology-destination-cta","シアターへ →"));
        button.addEventListener("click",()=>openGeologyTheater(siteKey));grid.append(button);
      }
      if(!grid.childElementCount)return null;
      nav.append(grid);return nav;
    }
    // Navigate without persisting a new progress record or reopening an already active exhibit.
    function goGeologyActivity(route,selection=null){
      if(!active||!["entry","compare","experiment"].includes(route))return;
      if(key||filter!=="geology"){
        key=null;filter="geology";limit=24;display=false;scale=1;high=false;
        $("[data-em-search]").value="";render();
      }
      if(route==="entry"){
        const first=$("[data-em-geology-entry] [data-em-geology-entry-site]");
        first?.scrollIntoView({block:"center",behavior:"instant"});first?.focus({preventScroll:true});return;
      }
      const target=route==="compare"?$("[data-em-geology-cross-toggle]"):$("[data-em-geology-model-toggle]");
      if(!target)return;
      if(target.getAttribute("aria-expanded")!=="true")target.click();
      const options=route==="compare"?"[data-em-geology-cross-pair]":"[data-em-geology-model-mode]";
      const field=route==="compare"?"emGeologyCrossPair":"emGeologyModelMode";
      const find=()=>selection?Array.from(dlg.querySelectorAll(options)).find(n=>n.dataset[field]===selection):null;
      const option=find();if(option&&option.getAttribute("aria-pressed")!=="true")option.click();
      const focus=find()||target;
      focus.scrollIntoView({block:"center",behavior:"instant"});focus.focus({preventScroll:true});
    }
    const geologyPairForSite=site=>site==="w-308"?"water-ice":"build-carve";
    function geologyJourneyNav(routes){
      const nav=el("nav","em-geology-journey");nav.setAttribute("aria-label","次の地形探究");
      nav.append(el("strong","","次はどんな体験をする？"));
      const actions=el("div","em-geology-journey-actions");
      for(const [route,label,selection] of routes){
        const button=el("button","",label);button.type="button";button.dataset.emGeologyJourney=route;
        if(selection)button.dataset.emGeologyJourneySelection=selection;
        button.addEventListener("click",()=>goGeologyActivity(route,selection));actions.append(button);
      }
      nav.append(actions);return nav;
    }
    function renderGeologyEntry(host){
      const entry=el("nav","em-geology-entry");entry.dataset.emGeologyEntry="";entry.setAttribute("aria-label","地形探究パークの体験を選ぶ");
      const hero=el("div","em-geology-entry-feature");hero.append(el("span","em-eyebrow","01 · FORMATION THEATER"),el("h3","","地形形成シアター"),el("p","","3つの遺産へ。4つの場面をたどって、今の形ができた理由を探そう。"));
      const sitesGrid=el("div","em-geology-entry-sites");

      for(const k of GEOLOGY_KEYS){
        const button=el("button","em-geology-entry-site");button.type="button";button.dataset.emGeologyEntrySite=k;button.disabled=!byKey.has(k);
        const card=el("article","em-geology-entry-card");card.dataset.emGeologyEntryCard=k;
        const photo=mediaFor(scenes,time,art,k,"now",api.photos()),src=imageUrl(photo);
        const copy=el("div","em-geology-entry-copy");
        const discovery={fuji:"火山はどう成長する？","w-75":"川はどう谷を刻む？","w-308":"氷河はどう谷を広げる？"};
        copy.append(el("strong","",geologyDestinations[k].name),el("span","em-geology-entry-question",discovery[k]),el("small","em-geology-entry-cta","4章のシアターへ →"));
        if(photo&&src){
          const visual=el("span","em-geology-entry-photo");visual.setAttribute("aria-hidden","true");
          const fallback=el("span","em-geology-entry-photo-fallback","現在の写真");
          // Three small, fixed-width thumbnails. No responsive-source race during insertion.
          const img=el("img","");img.alt="";img.loading="eager";img.decoding="async";img.referrerPolicy="no-referrer";
          img.style.objectPosition=photo.position||"50% 50%";
          visual.append(fallback,img);button.append(visual);
          const thumbnail=window.EarthQuality?.galleryUrl(src,330)||src;
          // Start after the complete card has been inserted. Use a single src assignment.
          requestAnimationFrame(()=>{
            if(!img.isConnected||!api.photos())return;
            const reveal=()=>{
              if(!img.isConnected||!api.photos()||!img.naturalWidth)return;
              delete visual.dataset.photoFailed;visual.dataset.photoReady="true";fallback.hidden=true;
            };
            const fail=()=>{
              if(!img.isConnected)return;
              delete visual.dataset.photoReady;visual.dataset.photoFailed="true";img.remove();fallback.hidden=false;fallback.textContent="写真を取得できません";
            };
            img.addEventListener("load",reveal,{once:true});
            img.addEventListener("error",fail,{once:true});
            img.src=thumbnail;
            if(img.complete){if(img.naturalWidth>0)reveal();else if(img.currentSrc)fail();}
            if(typeof img.decode==="function")img.decode().then(reveal,()=>{if(img.complete&&!img.naturalWidth)fail();});
          });
          const credit=el("p","em-geology-entry-credit");credit.append(document.createTextNode("写真（一部表示）："+photo.author+" · "),link(photo.license,photo.licenseUrl),document.createTextNode(" · "),link("出典",photo.source));
          card.append(button,credit);
        }else card.append(button);
        button.append(copy);button.addEventListener("click",()=>openGeologyTheater(k));sitesGrid.append(card);
      }
      hero.append(sitesGrid);renderGeologyEntryArtwork(hero,"theater");entry.append(hero);
      const routes=el("div","em-geology-entry-routes");
      for(const [id,number,title,body,selector] of [
        ["compare","02 · SPECIAL EXHIBITION","3つの力をくらべる","火山・流水・氷河の共通点と違いを見つける。","[data-em-geology-cross-toggle]"],
        ["experiment","03 · EXPERIMENT LAB","大地を変えてみる","予想して操作し、堆積・侵食の断面を観察する。","[data-em-geology-model-toggle]"]
      ]){
        const button=el("button","em-geology-entry-route");button.type="button";button.dataset.emGeologyEntryRoute=id;
        button.append(el("small","em-eyebrow",number),el("strong","",title),el("span","",body),el("small","","体験を開く →"));
        button.addEventListener("click",()=>goGeologyActivity(id));routes.append(button);
      }
      entry.append(routes,el("p","em-note","好きな体験から始めよう。見る・比べる・試すの3つの学びを楽しめます。"));host.append(entry);renderGeologyEntryArtwork(host);
    }
    function renderGeologyModel(host){
      const lab=el("section","em-geology-model");lab.dataset.emGeologyModel="";
      const toggle=el("button","em-primary","地形実験室を開く →");toggle.type="button";toggle.dataset.emGeologyModelToggle="";toggle.setAttribute("aria-expanded","false");
      const content=el("div","em-geology-model-content");content.hidden=true;
      let opened=false,id="volcano",step=0,prediction=null,outline=true;
      function paint(canvas){
        const ctx=canvas.getContext("2d");if(!ctx)return;
        const w=canvas.width,h=canvas.height,pad=32,base=h-25;
        const x=i=>pad+(w-2*pad)*i/80,y=v=>base-(base-24)*v;
        const current=geologyModelProfile(id,step),initial=geologyModelProfile(id,0);
        const surface=values=>{ctx.moveTo(x(0),y(values[0]));for(let i=1;i<values.length;i++)ctx.lineTo(x(i),y(values[i]));};
        const ground=values=>{ctx.beginPath();surface(values);ctx.lineTo(x(80),base);ctx.lineTo(x(0),base);ctx.closePath();};
        ctx.fillStyle="#dcecf1";ctx.fillRect(0,0,w,h);ctx.fillStyle=id==="glacier"?"#918e89":"#8d7158";ground(current);ctx.fill();
        if(id==="volcano"){
          const colors=["#d6a76b","#a96443","#e0b88a","#945949","#c58a5b"];
          for(let k=1;k<=step;k++){const upper=geologyModelProfile(id,k),lower=geologyModelProfile(id,k-1);ctx.beginPath();surface(upper);for(let i=80;i>=0;i--)ctx.lineTo(x(i),y(lower[i]));ctx.closePath();ctx.fillStyle=colors[k-1];ctx.fill();ctx.strokeStyle="#5b3e2d";ctx.lineWidth=1.3;ctx.stroke();}
        }else if(id==="river"){
          ctx.save();ground(current);ctx.clip();const colors=["#d3a46c","#a96947","#e1c293","#b5845f","#d9b48b","#98694f"];
          for(let i=0;i<9;i++){ctx.fillStyle=colors[i%colors.length];ctx.fillRect(pad,24+i*(base-24)/9,w-2*pad,(base-24)/9+1);ctx.strokeStyle="#674c3d";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(pad,24+i*(base-24)/9);ctx.lineTo(w-pad,24+i*(base-24)/9);ctx.stroke();}ctx.restore();
        }
        ctx.beginPath();surface(current);ctx.strokeStyle="#4b382b";ctx.lineWidth=3;ctx.stroke();
        if(outline&&step>0){ctx.beginPath();surface(initial);ctx.strokeStyle="#fff";ctx.lineWidth=5;ctx.stroke();ctx.setLineDash([9,7]);ctx.strokeStyle="#203c4c";ctx.lineWidth=2.5;ctx.stroke();ctx.setLineDash([]);}
        ctx.fillStyle="#344958";ctx.font="15px system-ui,sans-serif";ctx.textAlign="center";ctx.fillText("模式断面・縮尺なし",w/2,h-7);
      }
      function draw(){
        content.replaceChildren();content.hidden=!opened;toggle.setAttribute("aria-expanded",String(opened));toggle.textContent=opened?"地形実験室を閉じる":"地形実験室を開く →";if(!opened)return;
        const model=geologyModel(id);
        const modes=el("div","em-geology-model-row");modes.setAttribute("role","group");modes.setAttribute("aria-label","試したい地形のはたらき");
        for(const m of GEOLOGY_MODELS){const b=el("button","",m.label);b.type="button";b.dataset.emGeologyModelMode=m.id;b.setAttribute("aria-pressed",String(m.id===id));b.addEventListener("click",()=>{id=m.id;step=0;prediction=null;draw();content.querySelector('[data-em-geology-model-mode="'+id+'"]')?.focus({preventScroll:true});});modes.append(b);}
        const predict=el("section","em-geology-model-predict");predict.append(el("strong","","まず予想しよう"),el("p","",model.prediction));
        const options=el("div","em-geology-model-row");options.setAttribute("role","group");options.setAttribute("aria-label","地形の変化の予想");
        const choices=model.options.map((label,i)=>{const b=el("button","",label);b.type="button";b.dataset.emGeologyModelPrediction=String(i);b.addEventListener("click",()=>{prediction=i;update();});options.append(b);return b;});predict.append(options);
        const count=el("strong","");count.dataset.emGeologyModelStep="";count.setAttribute("role","status");
        const progress=el("progress","");progress.max=GEOLOGY_MODEL_STEPS;progress.setAttribute("aria-label","模式モデルの操作回数");
        const frame=el("div","em-geology-model-frame"),canvas=el("canvas","");canvas.width=800;canvas.height=380;canvas.dataset.emGeologyModelCanvas="";canvas.setAttribute("role","img");
        canvas.append(el("span","","地形の模式断面です。下の説明でも変化を確かめられます。"));
        if(api.photos())frame.append(canvas);else frame.append(el("p","em-note","画像OFF｜説明から変化を考えよう。"));
        const legend=el("p","em-note","点線：はじめの地表（表示中のみ）｜実線：現在の地表。水・氷の動きは省略。");legend.hidden=!api.photos();
        const actions=el("div","em-geology-model-row");
        const advance=el("button","em-primary",model.action),undo=el("button","","1回戻す"),reset=el("button","","はじめに戻す"),outlineButton=el("button","","はじめの形を表示");
        for(const [b,key] of [[advance,"advance"],[undo,"undo"],[reset,"reset"],[outlineButton,"outline"]]){b.type="button";b.dataset.emGeologyModelAction=key;actions.append(b);}outlineButton.hidden=!api.photos();
        const description=el("p","em-geology-model-observation");description.dataset.emGeologyModelObservation="";description.setAttribute("role","status");
        const feedback=el("p","em-note");feedback.dataset.emGeologyModelFeedback="";feedback.setAttribute("role","status");
        const summary=el("p","em-question",model.explanation);summary.hidden=true;
        const discovery=el("div","");const refreshDiscovery=discoveryActions(discovery,()=>({kind:"geology-model",modelId:id,prediction,step}),null,false);
        const visit=el("button","","世界遺産の形成シアターで確かめる →");visit.type="button";visit.dataset.emGeologyModelVisit="";visit.disabled=!byKey.has(model.site);
        visit.addEventListener("click",()=>{if(!byKey.has(model.site))return;choose(model.site,"geology");$('[data-em-geology-step="'+model.stage+'"]')?.click();const theater=$("[data-em-geology-theater-toggle]");theater?.click();theater?.focus({preventScroll:true});});
        function update(){
          count.textContent="操作 "+step+" / "+GEOLOGY_MODEL_STEPS+" 回（時間ではありません）";progress.value=step;
          undo.disabled=step===0;reset.disabled=step===0&&prediction===null;advance.disabled=step===GEOLOGY_MODEL_STEPS;
          outlineButton.setAttribute("aria-pressed",String(outline));outlineButton.textContent=outline?"はじめの形を隠す":"はじめの形を表示";
          choices.forEach((b,i)=>{b.setAttribute("aria-pressed",String(prediction===i));b.disabled=step>0;});
          description.textContent=step===0?model.initial:model.observation;
          feedback.textContent=step===0?(prediction===null?"予想は選ばなくても操作できます。":"予想を選んだよ。操作して確かめよう。"):prediction===null?"変化を観察しよう。":prediction===model.correct?"予想と同じ変化だね。":"予想とは違ったね。どこが変わったか比べよう。";
          summary.hidden=step===0;
          if(api.photos()){canvas.setAttribute("aria-label",model.label+"、操作"+step+"回。"+description.textContent);paint(canvas);}
          refreshDiscovery();
        }
        advance.addEventListener("click",()=>{if(step<GEOLOGY_MODEL_STEPS){step++;update();if(advance.disabled)undo.focus({preventScroll:true});}});
        undo.addEventListener("click",()=>{if(step>0){step--;update();if(undo.disabled)advance.focus({preventScroll:true});}});
        reset.addEventListener("click",()=>{step=0;prediction=null;update();advance.focus({preventScroll:true});});
        outlineButton.addEventListener("click",()=>{outline=!outline;update();});
        content.append(modes,predict,count,progress,frame,legend,actions,description,feedback,summary,discovery,visit,geologyJourneyNav([["compare","3つの力をくらべる →",geologyPairForSite(model.site)],["entry","地形探究パークの入口へ",null]]));update();
      }
      toggle.addEventListener("click",()=>{opened=!opened;if(!opened){step=0;prediction=null;}draw();});
      lab.append(el("span","em-eyebrow","GEOLOGY EXPERIMENT LAB"),el("h3","","地形実験室"),el("p","","予想して、はたらかせて、断面の変化を見つけよう。"),el("p","em-note","実測復元や物理計算ではなく、堆積と侵食の違いを見る簡略モデルです。操作回数は年月・速度・物質量に対応しません。"));lab.append(toggle,content);renderGeologyEntryArtwork(lab,"lab");const worksheet=link("先生・保護者向け｜地形実験室のA4ワークシート（別タブ）","./flight/pack/geology-experiment.html");worksheet.className="em-geology-model-worksheet";worksheet.dataset.emGeologyModelWorksheet="";lab.append(worksheet);host.append(lab);
    }
    function renderGeologyCross(host){
      const exhibit=el("section","em-geology-cross");exhibit.dataset.emGeologyCross="";
      const heading=el("h3","","大地を変える3つのはたらき");
      const toggle=el("button","em-primary","特別展示を開く →");toggle.type="button";toggle.dataset.emGeologyCrossToggle="";toggle.setAttribute("aria-expanded","false");
      const content=el("div","em-geology-cross-content");content.dataset.emGeologyCrossContent="";content.hidden=true;
      let opened=false,selected=GEOLOGY_CROSS[0].id,revealed=false;
      function draw(){
        content.replaceChildren();content.hidden=!opened;toggle.setAttribute("aria-expanded",String(opened));toggle.textContent=opened?"特別展示を閉じる":"特別展示を開く →";
        if(!opened)return;
        const comparison=geologyCross(selected);
        const buttons=el("div","em-geology-cross-buttons");buttons.setAttribute("role","group");buttons.setAttribute("aria-label","比べる地形のはたらき");
        for(const c of GEOLOGY_CROSS){
          const button=el("button","",c.label);button.type="button";button.dataset.emGeologyCrossPair=c.id;button.setAttribute("aria-pressed",String(c.id===selected));
          button.addEventListener("click",()=>{selected=c.id;revealed=false;draw();content.querySelector('[data-em-geology-cross-pair="'+c.id+'"]')?.focus({preventScroll:true});});buttons.append(button);
        }
        const panes=el("div","em-geology-cross-panes");
        for(const [siteKey,stage,process,clue] of comparison.slots){
          const site=byKey.get(siteKey),g=geologyFor(siteKey),pane=el("article","em-geology-cross-pane");pane.dataset.emGeologyCrossPane=siteKey;
          pane.append(el("span","em-eyebrow",process),el("h4","",site?.name||g.theme),el("p","em-note","第"+(stage+1)+"段階｜"+g.steps[stage][0]));
          const frame=el("div","em-geology-cross-image"),local=geologySessionArt.get(geologyArtKey(siteKey,stage)),registered=geologyArtFor(siteKey,stage);
          if(api.photos()&&(local||registered)){
            const expected=local?.manifest||registered,image=el("img","");image.alt=expected.alt;image.hidden=true;image.decoding="async";
            const status=el("p","em-note","原画を読み込んでいます…");status.dataset.emGeologyCrossImageStatus="";
            image.onerror=()=>{if(!frame.isConnected)return;image.hidden=true;frame.classList.add("is-unavailable");status.textContent="原画を表示できません。説明で比較しよう。";};
            image.onload=()=>{if(!frame.isConnected||!api.photos())return;if(image.naturalWidth!==expected.width||image.naturalHeight!==expected.height){image.onerror();return;}image.hidden=false;status.textContent=local?"端末内試作・ファイル照合済み・内容未監修":"登録済み教材イメージ（実測図ではない）";};
            frame.append(image);pane.append(frame,status,el("p","em-note",expected.credit));if(local&&expected.notes)pane.append(el("p","em-note",expected.notes));image.src=local?local.url:registered.src;
          }else{frame.classList.add("is-unavailable");frame.append(el("p","em-note",api.photos()?"形成原画は未読込。説明から考えよう。":"画像OFF｜説明から考えよう。"));pane.append(frame);}
          pane.append(el("p","",g.steps[stage][1]),el("p","em-note","観察の手がかり："+clue));
          const enter=el("button","", "この地形の形成シアターへ →");enter.type="button";enter.dataset.emGeologyCrossVisit=siteKey;enter.disabled=!site;
          enter.addEventListener("click",()=>{if(!site)return;choose(siteKey,"geology");const stageButton=$('[data-em-geology-step="'+stage+'"]');stageButton?.click();const theater=$("[data-em-geology-theater-toggle]");theater?.click();theater?.focus({preventScroll:true});theater?.scrollIntoView({block:"center",behavior:"instant"});});
          pane.append(enter);
          const model=GEOLOGY_MODELS.find(m=>m.site===siteKey);
          if(model){const experiment=el("button","","このはたらきを実験する →");experiment.type="button";experiment.dataset.emGeologyCrossExperiment=model.id;experiment.addEventListener("click",()=>goGeologyActivity("experiment",model.id));pane.append(experiment);}
          const refs=el("details","em-refs");refs.append(el("summary","","参考資料"));for(const [label,url] of g.sources)refs.append(link(label,url));pane.append(refs);panes.append(pane);
        }
        const question=el("p","em-question",comparison.question);question.dataset.emGeologyCrossQuestion="";
        const reveal=el("button","","考え方を確かめる");reveal.type="button";reveal.dataset.emGeologyCrossReveal="";reveal.setAttribute("aria-expanded",String(revealed));
        const answer=el("p","em-geology-cross-answer",comparison.answer);answer.dataset.emGeologyCrossAnswer="";answer.hidden=!revealed;
        reveal.textContent=revealed?"考え方を閉じる":"考え方を確かめる";
        reveal.addEventListener("click",()=>{revealed=!revealed;answer.hidden=!revealed;reveal.setAttribute("aria-expanded",String(revealed));reveal.textContent=revealed?"考え方を閉じる":"考え方を確かめる";});
        content.append(buttons,el("p","em-note","生成原画は模式イメージです。地点間で視点・縮尺・年代はそろっていません。画像の寸法や形だけから、実際の変化量を測ることはできません。"),panes,question,reveal,answer);discoveryActions(content,{kind:"geology-cross",pairId:comparison.id});content.append(geologyJourneyNav([["entry","地形探究パークの入口へ",null]]));
      }
      toggle.addEventListener("click",()=>{opened=!opened;revealed=false;draw();});
      exhibit.append(el("span","em-eyebrow","SPECIAL EXHIBITION"),heading,el("p","","火山・流水・氷河。3つの世界遺産を横断して、大地をつくる力を比べよう。"));exhibit.append(toggle,content);renderGeologyEntryArtwork(exhibit,"cross");host.append(exhibit);
      return ()=>{if(opened&&exhibit.isConnected)draw();};
    }
    function renderGeologySessionPack(host,onChange=()=>{}){
      const details=el("details","em-local-preview em-geology-session-pack");details.dataset.emGeologySessionPack="";
      details.open=geologySessionArt.size>0;
      details.append(el("summary","","先生用｜3地点の試作素材を一度に読み込む"),el("p","em-note","展開したWebPをまとめて選ぶと、照合に成功した画像を地点・段階に振り分けます。地形展示を移動してもこのミュージアムを開いている間だけ使えます。画像OFF・地形展示以外への移動・終了で全解除。内容は未監修です。送信・保存はしません。"));
      const label=el("label","em-search","全地点の試作WebPを選ぶ"),input=el("input","");input.type="file";input.multiple=true;input.accept="image/webp,.webp";input.dataset.emGeologySessionFiles="";label.append(input);
      const counts=el("p","em-note");counts.dataset.emGeologySessionCount="";
      const status=el("p","em-note");status.dataset.emGeologySessionStatus="";status.setAttribute("role","status");
      const clear=el("button","","すべての試作画像を外す");clear.type="button";clear.dataset.emGeologySessionClear="";
      const localButton=el("button","","配置済みの試作12枚を読み込む");localButton.type="button";localButton.dataset.emGeologyInstalledLoad="";
      const localAllowed=localGeologyPreviewAllowed(window.location);
      function refresh(){counts.textContent="この回の読み込み済み："+geologySessionArt.size+" / "+GEOLOGY_DRAFTS.length+"枚。";clear.disabled=!geologySessionArt.size&&!geologyPreviewAbort;}
      function store(result){
        for(const {manifest,bytes} of result.accepted){
          const id=geologyArtKey(manifest.site,manifest.stage),old=geologySessionArt.get(id);
          if(old)URL.revokeObjectURL(old.url);
          geologySessionArt.set(id,{url:URL.createObjectURL(new Blob([bytes],{type:"image/webp"})),matchedDraft:true,manifest});
        }
      }
      function validRequest(request){return request===geologyArtRequest&&active&&!key&&filter==="geology"&&api.photos()&&details.isConnected;}
      if(localAllowed)localButton.addEventListener("click",async()=>{
        if(!globalThis.crypto?.subtle){status.textContent="ハッシュ照合には安全なローカル接続が必要です。";return;}
        cancelGeologyPreview();const controller=new AbortController();geologyPreviewAbort=controller;
        const request=++geologyArtRequest;localButton.disabled=true;refresh();
        status.textContent="開発環境の試作素材を照合中…";
        let result=null;try{result=await readInstalledGeologyPack(window.location,(url,opts)=>window.fetch(url,opts),GEOLOGY_DRAFTS,globalThis.crypto.subtle,controller.signal);}catch(e){}
        if(!validRequest(request))return;
        geologyPreviewAbort=null;localButton.disabled=false;
        if(!result){refresh();status.textContent="照合できませんでした。手動読込も使えます。";return;}
        store(result);refresh();onChange();status.textContent="ローカル照合一致："+result.accepted.length+"枚／未配置・不一致："+result.rejected+"枚。内容は未監修です。";
      });
      refresh();clear.addEventListener("click",()=>{releaseGeologySessionArt();localButton.disabled=false;refresh();onChange();status.textContent="全試作画像を解放しました。";});
      input.addEventListener("change",async()=>{
        const files=Array.from(input.files||[]);input.value="";if(!files.length)return;
        if(files.length>12){status.textContent="12枚以下のWebPを選んでください。";return;}
        if(!globalThis.crypto?.subtle){status.textContent="ハッシュ照合にはHTTPSが必要です。";return;}
        cancelGeologyPreview();localButton.disabled=false;refresh();
        const request=++geologyArtRequest,valid=()=>validRequest(request);
        status.textContent="全地点の試作素材を照合中…";
        let result=null;try{result=await verifyGeologyPack(files);}catch(e){}
        if(!valid())return;
        if(!result){status.textContent="照合できませんでした。";return;}
        store(result);refresh();onChange();status.textContent="照合一致："+result.accepted.length+"枚／不一致："+result.rejected+"枚。内容は未監修です。";
      });
      if(localAllowed)details.append(el("p","em-note","開発PCのローカルサーバー専用：一括配置ツールで準備した素材を読み込めます。公開環境にはこの機能を出しません。"),localButton);
      details.append(label,counts,status,clear);host.append(details);
    }
    function renderGeology(out,site){
      const g=geologyFor(site.key);if(!g)return;
      const localArt=i=>geologyLocalArt.get(i)||geologySessionArt.get(geologyArtKey(site.key,i));
      const section=el("section","em-geology");section.dataset.emGeology="";
      section.append(el("span","em-eyebrow","EARTH GEOLOGY LAB"),el("h3","",g.theme),el("p","",g.intro),el("p","em-note","写真は現在の記録。以下は形成過程を簡略化した説明で、実測断面図・過去の撮影画像・防災予測ではありません。"));
      const nav=el("div","em-geology-steps");nav.setAttribute("role","group");nav.setAttribute("aria-label","地形ができるまでの段階");
      const panel=el("div","em-geology-stage");panel.dataset.emGeologyStage="";panel.setAttribute("role","status");
      const screen=el("section","em-geology-screen");screen.dataset.emGeologyScreen="";screen.setAttribute("aria-label","地形形成シアター");
      const artHost=el("section","em-geology-art");artHost.dataset.emGeologyArt="";
      const compareHost=el("section","em-geology-comparison");compareHost.dataset.emGeologyComparison="";
      const draftHost=el("section","em-geology-draft-pack");draftHost.dataset.emGeologyDraftPack="";
      const teacherHost=el("section","em-geology-stage-teacher em-geology-teacher-tools");teacherHost.dataset.emGeologyStageTeacher="";
      let teacherStage=-1;
      function renderDraftPack(){
        draftHost.replaceChildren();draftHost.hidden=!api.photos();if(!api.photos())return;
        const drafts=geologyDraftsFor(site.key);
        if(!drafts.length){draftHost.hidden=true;return;}
        const details=el("details","em-local-preview");details.append(el("summary","","先生用｜制作済み試作素材パックを読み込む"),el("p","em-note","ZIPを展開し、この遺産のWebPを選んでください。ファイル名・容量・SHA-256が一致する場合だけ、対応する段階へ一時表示します。ファイルの一致確認は地質内容の監修を意味しません。"));
        const input=el("input","");input.type="file";input.multiple=true;input.accept="image/webp,.webp";input.dataset.emGeologyDraftFiles="";
        const label=el("label","em-search","試作WebPを選ぶ");label.append(input);
        const status=el("p","em-note","この遺産の照合対象："+drafts.length+"枚。"+drafts.map(m=>m.src.split("/").pop()).join("、"));status.dataset.emGeologyDraftStatus="";status.setAttribute("role","status");
        details.append(label,status);draftHost.append(details);
        input.addEventListener("change",async()=>{
          const files=Array.from(input.files||[]);input.value="";if(!files.length)return;if(playing)stop();
          if(files.length>12){status.textContent="12枚以下のWebPを選んでください。";return;}
          if(!globalThis.crypto?.subtle){status.textContent="ハッシュ照合にはHTTPSが必要です。個別試作プレビューも利用できます。";return;}
          const request=++geologyArtRequest,valid=()=>request===geologyArtRequest&&active&&key===site.key&&tab==="geology"&&api.photos()&&draftHost.isConnected;
          let accepted=0,rejected=0,other=0;const seen=new Set();status.textContent="試作素材を照合中…";
          for(const file of files){
            if(!drafts.some(m=>m.src.split("/").pop()===file.name)){
              if(GEOLOGY_DRAFTS.some(m=>m.site!==site.key&&m.src.split("/").pop()===file.name))other++;else rejected++;
              continue;
            }
            let result=null;try{result=await verifyGeologyDraft(file,site.key);}catch(e){}
            if(!valid())return;
            if(!result||seen.has(result.manifest.stage)){rejected++;continue;}
            const stage=result.manifest.stage,old=geologyLocalArt.get(stage);
            if(old)URL.revokeObjectURL(old.url);
            const url=URL.createObjectURL(new Blob([result.bytes],{type:"image/webp"}));
            geologyLocalArt.set(stage,{url,matchedDraft:true,manifest:result.manifest});seen.add(stage);accepted++;
          }
          if(!valid())return;
          status.textContent="照合一致："+accepted+"枚／不一致："+rejected+"枚／別の遺産："+other+"枚。内容は未監修です。";
          if(accepted){renderFormationArt(current);renderComparison();}
        });
      }
      const compareToggle=el("button","","形成の前後をくらべる");compareToggle.type="button";compareToggle.dataset.emGeologyCompareToggle="";compareToggle.setAttribute("aria-expanded","false");
      const compareContent=el("div","");compareContent.dataset.emGeologyCompareContent="";compareContent.hidden=true;
      let compareSingle=false,compareSide=0;
      compareHost.append(compareToggle,compareContent);
      compareToggle.addEventListener("click",()=>{compareSingle=false;compareSide=0;if(geologyPair){geologyPair=null;}else{if(playing)stop();geologyPair=GEOLOGY_PAIRS[2];}renderComparison();});
      function renderComparison(){
        const selected=geologyPair&&geologyComparison(site.key,...geologyPair);
        compareToggle.textContent=selected?"比較を閉じる":"形成の前後をくらべる";
        compareToggle.setAttribute("aria-expanded",String(!!selected));
        compareContent.hidden=!selected;compareContent.replaceChildren();
        if(!selected)return;
        compareContent.append(el("p","em-note","2つの段階を選んで、説明と形成イメージをくらべよう。年代や地形の寸法はこの比較から測れません。"));
        const pairButtons=el("div","em-geology-pairs");pairButtons.setAttribute("role","group");pairButtons.setAttribute("aria-label","比較する形成段階");
        for(const pair of GEOLOGY_PAIRS){
          const [a,b]=pair,button=el("button","",(a+1)+" → "+(b+1));button.type="button";button.dataset.emGeologyPair=a+"-"+b;
          button.setAttribute("aria-label",(a+1)+"段階 "+g.steps[a][0]+" と "+(b+1)+"段階 "+g.steps[b][0]+" を比較");
          button.setAttribute("aria-pressed",String(selected.a===a&&selected.b===b));
          button.addEventListener("click",()=>{if(playing)stop();geologyPair=pair;compareSide=0;renderComparison();compareContent.querySelector('[data-em-geology-pair="'+a+'-'+b+'"]')?.focus({preventScroll:true});});pairButtons.append(button);
        }
        const panes=el("div","em-geology-compare-panes"),paneList=[];
        const views=el("div","em-geology-view-controls");views.setAttribute("role","group");views.setAttribute("aria-label","比較の見方");
        const sideControls=el("div","em-geology-view-controls");sideControls.setAttribute("role","group");sideControls.setAttribute("aria-label","大きく見る段階");sideControls.dataset.emGeologyCompareSides="";
        const viewButtons=[["並べて見る","side-by-side"],["大きく交互に見る","single"]].map(([label,mode])=>{
          const b=el("button","",label);b.type="button";b.dataset.emGeologyCompareView=mode;
          b.addEventListener("click",()=>{if(playing)stop();compareSingle=mode==="single";updateView();});views.append(b);return b;
        });
        const sideButtons=[selected.a,selected.b].map((i,j)=>{
          const b=el("button","",(j===0?"前":"後")+"・"+(i+1)+" "+g.steps[i][0]);b.type="button";b.dataset.emGeologyCompareSide=String(j);
          b.addEventListener("click",()=>{compareSide=j;updateView();});sideControls.append(b);return b;
        });
        function updateView(){
          panes.classList.toggle("is-single",compareSingle);
          viewButtons.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===(compareSingle?1:0))));
          sideControls.hidden=!compareSingle;
          sideButtons.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===compareSide)));
          paneList.forEach((pane,j)=>{pane.hidden=compareSingle&&j!==compareSide;});
        }
        for(const i of [selected.a,selected.b]){
          const [title,body]=g.steps[i],pane=el("article","em-geology-compare-pane");pane.dataset.emGeologyComparePane=String(i);
          pane.append(el("small","em-eyebrow","第 "+(i+1)+" 段階"),el("h4","",title));
          const local=localArt(i),registered=geologyArtFor(site.key,i),frame=el("div","em-geology-compare-image");
          if(api.photos()&&(local||registered)){
            const image=el("img","");image.alt=local?title+"の端末内試作（未検証）":registered.alt;image.decoding="async";image.hidden=true;
            const label=el("p","em-note",local?(local.matchedDraft?"端末内試作・ファイル照合済み・内容未監修":"端末内試作・未検証"):"登録済み教材イメージ（実測図ではない）");
            const zoom=el("button","","2倍で見る");zoom.type="button";zoom.dataset.emGeologyCompareZoom=String(i);zoom.disabled=true;zoom.setAttribute("aria-pressed","false");zoom.setAttribute("aria-label","第"+(i+1)+"段階の原画を2倍で見る");
            frame.tabIndex=0;frame.setAttribute("aria-label","第"+(i+1)+"段階の原画の観察領域");
            image.onload=()=>{if(!frame.isConnected||!api.photos())return;const expected=local?.manifest||(!local?registered:null);if(expected&&(image.naturalWidth!==expected.width||image.naturalHeight!==expected.height)){image.onerror();return;}image.hidden=false;zoom.disabled=false;};
            image.onerror=()=>{if(frame.isConnected){frame.replaceChildren(el("p","em-note","イラストを表示できません。下の説明でくらべよう。"));zoom.disabled=true;frame.classList.remove("is-zoomed");zoom.setAttribute("aria-pressed","false");zoom.textContent="2倍で見る";zoom.setAttribute("aria-label","第"+(i+1)+"段階の原画を2倍で見る");}};
            zoom.addEventListener("click",()=>{if(playing)stop();const enlarged=zoom.getAttribute("aria-pressed")!=="true";zoom.setAttribute("aria-pressed",String(enlarged));zoom.textContent=enlarged?"全体に戻す":"2倍で見る";zoom.setAttribute("aria-label","第"+(i+1)+"段階の原画を"+(enlarged?"全体に戻す":"2倍で見る"));frame.classList.toggle("is-zoomed",enlarged);if(!enlarged)frame.scrollLeft=frame.scrollTop=0;});
            frame.append(image);pane.append(frame,zoom,label);image.src=local?local.url:registered.src;if(local?.matchedDraft&&local.manifest?.notes)pane.append(el("p","em-note",local.manifest.notes));
          }else{frame.append(el("p","em-note",api.photos()?"形成イラストは準備中":"画像OFF"));pane.append(frame);}
          pane.append(el("p","",body),el("p","em-note","観察のヒント："+g.steps[i][2]));panes.append(pane);paneList.push(pane);
        }
        const question=el("p","em-question",selected.question);question.dataset.emGeologyCompareQuestion="";question.setAttribute("role","status");
        compareContent.append(pairButtons,views,sideControls,el("p","em-note","同じ大きさで表示しても、同じ視点・縮尺の復元ではありません。輪郭を重ねたり、長さを測ったりせず、形やしくみの違いを観察しよう。"),panes,question,el("p","em-note","資料で確かめられたことと、説明から考えたことを分けて観察メモに書いてみよう。"));discoveryActions(compareContent,{kind:"geology-stages",key:site.key,stages:[selected.a,selected.b]},()=>{if(playing)stop();});updateView();
      }
      const previous=el("button","","← 前へ"),next=el("button","","次へ →");previous.type=next.type="button";previous.dataset.emGeologyPrev="";next.dataset.emGeologyNext="";
      let current=0,playTimer=null,playing=false,interval=10000,theaterMode=false;
      const theaterHeader=el("header","em-geology-theater-header");
      const theaterTitle=el("div","em-geology-theater-title");theaterTitle.append(el("span","em-eyebrow","EARTH · FORMATION THEATER"),el("strong","","地形形成シアター"));
      const theaterToggle=el("button","","シアター表示");theaterToggle.type="button";theaterToggle.dataset.emGeologyTheaterToggle="";theaterToggle.setAttribute("aria-pressed","false");
      theaterHeader.append(theaterTitle,theaterToggle);
      const chapterPanel=el("div","em-geology-chapter");chapterPanel.dataset.emGeologyChapter="";chapterPanel.hidden=true;
      const chapterTitle=el("strong","");chapterTitle.dataset.emGeologyChapterTitle="";chapterTitle.setAttribute("role","status");
      const chapterProgress=el("progress","");chapterProgress.dataset.emGeologyChapterProgress="";chapterProgress.max=g.steps.length;chapterProgress.setAttribute("aria-label","現在の形成段階（時間の尺度ではありません）");
      chapterPanel.append(chapterTitle,chapterProgress,el("p","em-note","4つの主な場面を順に追うよ。場面の間隔は実際の年月や変化の速さを表していません。"));
      const theaterContinue=el("button","em-primary","地形探究ミッションへ →");theaterContinue.type="button";theaterContinue.dataset.emGeologyTheaterContinue="";theaterContinue.hidden=true;
      const stageDiscovery=el("div","");const refreshStageDiscovery=discoveryActions(stageDiscovery,()=>({kind:"geology",key:site.key,stage:current}),()=>{if(playing)stop();});
      function updateTheaterChapter(){
        const chapter=geologyChapter(site.key,current);
        chapterTitle.textContent="第"+chapter.number+"章 / "+chapter.total+"章　"+chapter.title;
        chapterProgress.value=chapter.number;
        theaterContinue.hidden=!theaterMode||!chapter.last;
      }
      function setTheater(on){
        stop();theaterMode=!!on;screen.classList.toggle("is-theater",theaterMode);theaterToggle.setAttribute("aria-pressed",String(theaterMode));theaterToggle.textContent=theaterMode?"通常の観察に戻る":"シアター表示";
        chapterPanel.hidden=!theaterMode;
        if(theaterMode){if(geologyPair){geologyPair=null;renderComparison();}screen.insertBefore(artHost,panel);}
        else{screen.insertBefore(artHost,stageDiscovery);}
        updateTheaterChapter();
      }
      theaterToggle.addEventListener("click",()=>setTheater(!theaterMode));
      theaterContinue.addEventListener("click",()=>{
        setTheater(false);
        const target=section.querySelector("[data-em-geology-mission-compare]");
        if(target){target.scrollIntoView({block:"center",behavior:"instant"});target.focus({preventScroll:true});}
      });
      const playback=el("section","em-geology-playback");
      playback.append(el("strong","","連続で観察する"),el("p","em-note","4段階の説明と利用できるイラストを順番に表示します。実際の時間の長さを表すものではありません。"));
      const playControls=el("div","em-actions"),play=el("button","","連続で見る"),restart=el("button","","最初から");
      play.type=restart.type="button";play.dataset.emGeologyPlay="";restart.dataset.emGeologyRestart="";play.setAttribute("aria-pressed","false");
      const playbackStatus=el("p","em-note","自動では始まりません。");playbackStatus.dataset.emGeologyPlaybackStatus="";playbackStatus.setAttribute("role","status");
      const speed=el("div","em-geology-speed");speed.setAttribute("role","group");speed.setAttribute("aria-label","連続表示の間隔");
      const speedButtons=[["ふつう（10秒）",10000],["じっくり（20秒）",20000]].map(([label,ms])=>{const b=el("button","",label);b.type="button";b.dataset.emGeologySpeed=String(ms);b.setAttribute("aria-pressed",String(ms===interval));b.addEventListener("click",()=>{interval=ms;speedButtons.forEach(x=>x.setAttribute("aria-pressed",String(Number(x.dataset.emGeologySpeed)===interval)));if(playing)schedule();});speed.append(b);return b;});
      function stop(message="一時停止中。"){if(playTimer!==null){window.clearTimeout(playTimer);playTimer=null;}playing=false;play.textContent="連続で見る";play.setAttribute("aria-pressed","false");playbackStatus.textContent=message;}
      function schedule(){
        if(playTimer!==null)window.clearTimeout(playTimer);
        playTimer=window.setTimeout(()=>{playTimer=null;if(!playing||!section.isConnected||!active||key!==site.key||tab!=="geology"||document.hidden){stop();return;}if(current>=g.steps.length-1){stop("4段階の観察が終わったよ。");return;}show(current+1);schedule();},interval);
      }
      play.addEventListener("click",()=>{if(playing){stop();return;}if(geologyPair){geologyPair=null;renderComparison();}if(current===g.steps.length-1)show(0);playing=true;play.textContent="一時停止";play.setAttribute("aria-pressed","true");playbackStatus.textContent="連続表示中。好きなときに止められます。";schedule();});
      restart.addEventListener("click",()=>{stop("最初の段階から観察できます。");show(0);});
      function hidden(){if(!discoveryBusy()&&document.hidden&&playing)stop("画面を離れたため一時停止しました。");}
      document.addEventListener("visibilitychange",hidden);
      disposeGeologyPlayback=()=>{stop();document.removeEventListener("visibilitychange",hidden);};
      playControls.append(play,restart);playback.append(playControls,speed,playbackStatus);
      const buttons=g.steps.map(([title],i)=>{const b=el("button","");b.type="button";b.dataset.emGeologyStep=String(i);const badge=el("small","em-geology-art-state");badge.dataset.emGeologyArtState=String(i);b.append(el("small","",String(i+1)),el("strong","",title),badge);b.addEventListener("click",()=>{stop();show(i);});nav.append(b);return b;});
      function refreshArtStates(){buttons.forEach((b,i)=>{const badge=b.querySelector("[data-em-geology-art-state]");badge.textContent=geologyStageArtStatus(site.key,i,localArt(i),api.photos());});}
      function renderFormationArt(i){
        refreshArtStates();
        const reopen=teacherStage===i&&!!teacherHost.querySelector("details[open]");
        const restoreFocus=reopen&&teacherHost.contains(document.activeElement);
        teacherStage=i;teacherHost.replaceChildren();teacherHost.hidden=!api.photos();
        artHost.replaceChildren(el("h4","","形成イラスト"),el("p","em-note","学習用の模式イメージです。実写・実測断面・過去の観測記録ではありません。"));
        if(!api.photos()){artHost.append(el("p","em-note","画像OFF。形成過程の説明で学べます。"));return;}
        const local=localArt(i),registered=geologyArtFor(site.key,i),status=el("p","em-note");status.dataset.emGeologyArtStatus="";status.setAttribute("role","status");
        const frame=el("div","em-geology-art-frame");frame.tabIndex=0;frame.setAttribute("aria-label","形成イラストの観察領域");
        const controls=el("div","em-actions"),zoom=el("button","","2倍で見る");zoom.type="button";zoom.dataset.emGeologyArtZoom="";zoom.setAttribute("aria-pressed","false");zoom.disabled=true;
        let image=null;
        if(local||registered){
          image=el("img","");image.alt=local?g.steps[i][0]+"の端末内試作イラスト（未検証）":registered.alt;image.decoding="async";image.hidden=true;frame.append(image);
          image.onload=()=>{if(!frame.isConnected||!api.photos())return;const expected=local?.manifest||(!local?registered:null);if(expected&&(image.naturalWidth!==expected.width||image.naturalHeight!==expected.height)){image.onerror();return;}image.hidden=false;zoom.disabled=false;status.textContent=(local?(local.matchedDraft?"端末内試作・ファイル照合済み・内容未監修｜":"端末内試作・未検証｜"):"確認済み登録素材｜")+image.naturalWidth+" × "+image.naturalHeight+" px。"+(local?"送信・保存しません。":registered.credit);};
          image.onerror=()=>{if(!frame.isConnected)return;frame.replaceChildren(el("p","em-note","イラストを表示できません。説明と現在の写真で学べます。"));frame.classList.add("is-unavailable");frame.removeAttribute("tabindex");controls.hidden=true;status.textContent="画像の取得または寸法確認に失敗しました。";zoom.disabled=true;};
          image.src=local?local.url:registered.src;
          zoom.addEventListener("click",()=>{if(playing)stop();const enlarged=zoom.getAttribute("aria-pressed")!=="true";zoom.setAttribute("aria-pressed",String(enlarged));zoom.textContent=enlarged?"全体に戻す":"2倍で見る";frame.classList.toggle("is-zoomed",enlarged);if(!enlarged)frame.scrollLeft=frame.scrollTop=0;});
          controls.append(zoom);status.textContent="イラストを読み込んでいます…";
        }else{frame.classList.add("is-unavailable");frame.removeAttribute("tabindex");controls.hidden=true;frame.append(el("p","em-note","この段階の教材イラストは準備中。形成過程の解説と現在の写真で観察しよう。"));status.textContent="画像未登録（準備中）";}
        artHost.append(frame,controls,status);
        if(local?.matchedDraft&&local.manifest?.notes)artHost.append(el("p","em-uncertain",local.manifest.notes),el("p","em-note",local.manifest.credit+"｜専門監修前"));
        const teacher=el("details","em-local-preview");teacher.open=reopen;
        const teacherTitle=el("summary","","先生用｜第"+(i+1)+"段階の試作イラスト");
        const feedback=el("p","em-note",local?"この段階の端末内試作を表示中。":"この段階の端末内試作は未選択。");feedback.dataset.emGeologyTeacherStatus="";feedback.setAttribute("role","status");
        teacher.append(teacherTitle,el("p","em-note",g.steps[i][0]+"｜PNG・JPEG・WebP、12MB以下。段階ごとに一時表示できます。未検証の素材を正式な資料として扱わないでください。"));
        const label=el("label","em-search","端末の画像を選ぶ"),input=el("input","");input.type="file";input.accept="image/png,image/jpeg,image/webp";input.dataset.emGeologyArtFile="";label.append(input);teacher.append(label,feedback,el("p","em-note","この展示の試作画像："+g.steps.filter((_,j)=>localArt(j)).length+" / 4 枚。個別の画像は展示移動で解放し、一括読み込みは地形展示の間だけ保持します。"));
        if(local){const clear=el("button","",geologyLocalArt.has(i)&&geologySessionArt.has(geologyArtKey(site.key,i))?"手動画像を外してパックの試作に戻す":"この段階の試作を外す");clear.type="button";clear.dataset.emGeologyArtClear="";clear.addEventListener("click",()=>{geologyArtRequest++;URL.revokeObjectURL(local.url);if(geologyLocalArt.has(i))geologyLocalArt.delete(i);else geologySessionArt.delete(geologyArtKey(site.key,i));renderFormationArt(i);renderComparison();});teacher.append(clear);}
        input.addEventListener("change",()=>{
          const file=input.files?.[0];input.value="";if(!file)return;if(playing)stop();
          if(!validPreview(file)){feedback.textContent="PNG・JPEG・WebPの12MB以下を選んでください。";return;}
          const request=++geologyArtRequest,url=URL.createObjectURL(file),candidate=new Image();pendingGeologyArt.add(url);feedback.textContent="画像を確認しています…";
          const valid=()=>request===geologyArtRequest&&active&&key===site.key&&tab==="geology"&&api.photos();
          candidate.onload=()=>{pendingGeologyArt.delete(url);if(!valid()||!candidate.naturalWidth||!candidate.naturalHeight||candidate.naturalWidth*candidate.naturalHeight>24*1024*1024){URL.revokeObjectURL(url);if(valid()&&feedback.isConnected)feedback.textContent="画像の寸法が大きすぎるか、確認できません。";return;}const old=geologyLocalArt.get(i);if(old)URL.revokeObjectURL(old.url);geologyLocalArt.set(i,{url});if(current===i&&artHost.isConnected)renderFormationArt(i);if(compareHost.isConnected)renderComparison();};
          candidate.onerror=()=>{pendingGeologyArt.delete(url);URL.revokeObjectURL(url);if(valid()&&feedback.isConnected)feedback.textContent="画像を開けませんでした。";};candidate.src=url;
        });
        teacherHost.append(el("h3","","先生・保護者向け素材確認"),teacher);if(restoreFocus)teacherTitle.focus({preventScroll:true});
      }
      function show(i){current=i;geologyStage=i;const [title,body,prompt]=g.steps[i];buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));panel.replaceChildren(el("span","em-eyebrow",(i+1)+" / "+g.steps.length),el("h4","",title),el("p","",body),el("p","em-question",prompt));previous.disabled=i===0;next.disabled=i===g.steps.length-1;renderFormationArt(i);updateTheaterChapter();refreshStageDiscovery();}
      previous.addEventListener("click",()=>{stop();if(current>0)show(current-1);});next.addEventListener("click",()=>{stop();if(current<g.steps.length-1)show(current+1);});
      const actions=el("div","em-actions em-geology-stage-actions");actions.append(previous,next);screen.append(theaterHeader,chapterPanel,nav,panel,actions,artHost,stageDiscovery,theaterContinue,playback);section.append(screen);
      const destinations=geologyNextDestinations(site.key);if(destinations)section.append(destinations);
      const relatedModel=GEOLOGY_MODELS.find(m=>m.site===site.key);
      if(relatedModel)section.append(geologyJourneyNav([["experiment",relatedModel.id==="volcano"?"火山の成長を実験する →":relatedModel.id==="river"?"川の侵食を実験する →":"氷河の侵食を実験する →",relatedModel.id],["compare","ほかの地形とくらべる →",geologyPairForSite(site.key)],["entry","地形探究パークの入口へ",null]]));
      section.append(compareHost);show(Math.min(geologyStage,g.steps.length-1));renderDraftPack();renderComparison();
      const m=mediaFor(scenes,time,art,site.key,"now",true);out.append(section);
      section.append(el("h4","","現在の記録写真"));if(m&&api.photos())buildViewer(section,m,site);else{section.append(el("p","em-note","写真を表示せずに解説で学べます。"));if(m)section.append(link("写真の原本・出典",m.source));}
      const quiz=el("section","em-info");quiz.append(el("h4","","発見チャレンジ"),el("p","em-question",g.question));
      const choices=el("div","em-geology-choices");choices.setAttribute("role","group");choices.setAttribute("aria-label","問題の答え");
      const result=el("p","em-note","答えを選んでね。");result.dataset.emGeologyResult="";result.setAttribute("role","status");
      const answers=g.choices.map((label,i)=>{const b=el("button","",label);b.type="button";b.dataset.emGeologyAnswer=String(i);b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>{if(playing)stop();geologyChoice=i;showAnswer();});choices.append(b);return b;});
      function showAnswer(){const check=geologyCheck(site.key,geologyChoice);if(!check)return;answers.forEach((a,j)=>a.setAttribute("aria-pressed",String(geologyChoice===j)));result.textContent=(check.correct?"正解！ ":"もう一度考えよう。 ")+check.explanation;}
      showAnswer();quiz.append(choices,result);section.append(quiz);

      const mission=geologyMission(site.key);
      if(mission){
        const lab=el("section","em-geology-mission");lab.dataset.emGeologyMission="";
        const labTitle=el("h4","","地形探究ミッション");
        const prompt=el("p","em-note","観察する → しくみを考える → 資料の限界を知る。イラストがなくても形成過程の説明から考えられるよ。");
        const progress=el("p","em-note");progress.dataset.emGeologyMissionProgress="";progress.setAttribute("role","status");
        const inspect=el("button","","おすすめの形成比較を開く");inspect.type="button";inspect.dataset.emGeologyMissionCompare="";
        inspect.addEventListener("click",()=>{if(playing)stop();geologyPair=mission.pair;compareSingle=true;compareSide=0;renderComparison();compareToggle.scrollIntoView({block:"start",behavior:"instant"});compareToggle.focus({preventScroll:true});});
        const taskHost=el("div","em-geology-mission-tasks"),solved=new Set();
        const reset=el("button","","もう一度挑戦する");reset.type="button";reset.dataset.emGeologyMissionReset="";
        function updateProgress(){progress.textContent=solved.size+" / "+mission.tasks.length+" 問をクリア"+(solved.size===mission.tasks.length?"！ 形の特徴、地形を変えるはたらき、資料の限界を自分の言葉でまとめよう。":"");}
        function drawTasks(){
          taskHost.replaceChildren();
          mission.tasks.forEach(([kind,question,options],index)=>{
            const card=el("article","em-geology-mission-task");card.dataset.emGeologyMissionTask=String(index);
            card.append(el("span","em-eyebrow",(index+1)+" · "+kind),el("p","em-question",question));
            const choices=el("div","em-geology-mission-options");choices.setAttribute("role","group");choices.setAttribute("aria-label",kind+"の問題");
            const feedback=el("p","em-note","選んで考えよう。");feedback.setAttribute("role","status");feedback.dataset.emGeologyMissionFeedback="";
            const buttons=options.map((option,choice)=>{
              const b=el("button","",option);b.type="button";b.dataset.emGeologyMissionChoice=index+"-"+choice;b.setAttribute("aria-pressed","false");
              b.addEventListener("click",()=>{if(playing)stop();const result=geologyMissionCheck(site.key,index,choice);buttons.forEach((a,j)=>a.setAttribute("aria-pressed",String(j===choice)));if(result.correct){solved.add(index);feedback.textContent="正解！ "+result.explanation;buttons.forEach(a=>a.disabled=true);}else{feedback.textContent="もう一度考えよう。比較や形成過程の説明を見直してね。";}updateProgress();});choices.append(b);return b;
            });
            card.append(choices,feedback);taskHost.append(card);
          });updateProgress();
        }
        reset.addEventListener("click",()=>{if(playing)stop();solved.clear();drawTasks();taskHost.querySelector("button")?.focus({preventScroll:true});});
        lab.append(labTitle,prompt,inspect,progress,taskHost,reset,el("p","em-note","このミッションの回答は保存されません。観察メモやパスポートの記録はそのままです。"));
        drawTasks();section.append(lab);
      }
      const refs=el("section","em-credit");refs.append(el("strong","","解説の参考資料"));g.sources.forEach(([title,url])=>{const p=el("p","");p.append(link(title,url));refs.append(p);});section.append(refs,teacherHost,draftHost);
    }
    function detail(){
      stopGeologyPlayback();
      const s=byKey.get(key);if(!s)return;const out=$("[data-em-detail]"),r=records[key]||{},t=time[key],g=guide(s,api.guide(s));
      releaseGallerySecondary();releaseFilm();releaseCompare();releaseAtlas();loadId++;viewer=null;drag=null;out.replaceChildren();
      const top=el("div","em-actions");top.append(btn("← 展示一覧","list"),btn(r.favorite?"★ お気に入り解除":"☆ お気に入り","favorite"));out.append(top);
      const heading=el("div","em-detail-heading");heading.append(el("span","em-eyebrow",s.type==="n"?"NATURAL HERITAGE":s.type==="m"?"MIXED HERITAGE":"CULTURAL HERITAGE"),el("h2","",s.name),el("p","em-note",s.country+(Number.isInteger(s.year)?" · "+s.year+"年登録":"")));out.append(heading);
      const tabs=el("div","em-tabs"),options=[["gallery","多角度ギャラリー",GALLERY_KEYS.includes(key)],["geology","地形・成り立ち",GEOLOGY_KEYS.includes(key)],["now","現代の写真",has(scenes,key)],["film","実写映像",has(films,key)],["history","歴史資料",has(time,key)],["compare","時代をくらべる",has(time,key)],["art","AI再現画",has(art,key)],["guide","解説",true]].filter(v=>v[2]);
      if(!options.some(v=>v[0]===tab))tab=options[0][0];
      for(const [k,name] of options){const b=btn(name,"tab",k);b.setAttribute("aria-pressed",String(k===tab));tabs.append(b);}out.append(tabs);
      if(tab==="gallery"){renderGallery(out,s);}
      else if(tab==="geology"){renderGeology(out,s);}
      else if(tab==="compare"&&t){addComparison(out,s,t);}
      else if(tab==="film"){
        if(api.photos()&&has(films,key)){out.append(el("p","em-tag",films[key].kind));buildFilm(out,s,films[key]);}else out.append(el("p","em-note","画像がOFFです。映像は読み込みません。上のボタンで表示を選べます。"));
      }else if(tab!=="guide"){
        const m=mediaFor(scenes,time,art,key,tab,api.photos());
        if(m){out.append(el("p","em-tag",m.category));buildViewer(out,m,s);}else out.append(el("p","em-note","画像がOFFです。上のボタンで表示できます。"));
        if(tab==="history")out.append(el("p","em-note","建造された当時の画像ではありません。記録された年代を確かめよう。"));
      }
      const info=el("section","em-info");info.append(el("span","em-eyebrow","OBSERVATION QUEST"),el("h3","",g[0]),el("p","em-question",g[1]),el("p","",g[2]));
      if(t&&tab==="guide"){info.append(el("h3","",t.era+"｜"+t.period),el("p","",t.then));const ul=el("ul","");t.facts.forEach(f=>ul.append(el("li","",f)));info.append(ul,el("p","em-note","まだわからないこと："+t.unknown));const refs=el("details","em-refs");refs.append(el("summary","","歴史解説の参考資料"));t.sources.forEach(([label,url])=>refs.append(link(label,url)));info.append(refs);}
      out.append(info);
      if(tab==="now"||tab==="history")discoveryActions(out,{kind:"exhibit",keys:[s.key],tab});
      if(scaleLab?.has(key)){const b=btn("地球のものさしで大きさを比較","scale",key);b.className="em-primary";out.append(b);}
      const note=el("section","em-info em-notes");note.append(el("h3","","観察メモ"));
      const l=el("label","em-search","気づいたこと・もっと調べたいこと"),input=el("textarea","");input.rows=4;input.maxLength=600;input.placeholder="形、色、昔と今の違いなど…";input.value=r.note||"";input.dataset.emNote="";l.append(input);note.append(l);
      const save=el("p","em-note",saved?"入力するとこの端末に自動保存します。個人情報は書かないでね。":"端末に記録を保存できません。");save.dataset.emSave="";note.append(save);
      const stamp=btn(r.observed?"✓ 観察済み":"観察完了・スタンプを獲得","observe");stamp.className="em-primary";stamp.disabled=!!r.observed;note.append(stamp);out.append(note);
      const actions=el("div","em-actions em-detail-actions");actions.append(btn("地球儀の基本情報へ","details"));
      if(api.canTravel()){actions.append(btn("ここへ飛ぶ","fly"));if(t)actions.append(btn("時の扉へ飛ぶ","time"));}
      out.append(actions);sync();
    }
    function render(){
      scaleActive=false;$("[data-em-scale]").hidden=true;sync();$("[data-em-list]").hidden=!!key;$("[data-em-detail]").hidden=!key;
      // Keep only the active view mounted. Hidden file inputs, old images and stale IDs must not survive navigation or image OFF.
      if(key){$("[data-em-grid]").replaceChildren();detail();}else{list();$("[data-em-detail]").replaceChildren();}
    }
    function choose(k,t="now"){if(!byKey.has(k))return;releaseGeologyArt();if(t!=="geology")releaseGeologySessionArt();releaseGalleryLocal();geologyStage=0;geologyChoice=null;geologyPair=null;key=k;tab=t;galleryId="overview";galleryCompare=null;scale=1;high=false;display=false;render();scroll().scrollTop=0;focusHeading();}
    function open(k=null,t="now",initialAtlas=null){
      const entryFilter=t==="compare"?"history":["film","atlas","gallery","geology"].includes(t)?t:null;
      if(active){if(k)choose(k,t);else if(entryFilter){key=null;filter=entryFilter;if(entryFilter==="atlas")atlasSelection=atlasKeys(initialAtlas,sites,scenes);limit=24;$("[data-em-search]").value="";render();scroll().scrollTop=0;focusHeading();}return true;}
      if(typeof dlg.showModal!=="function")return false;
      scaleActive=false;
      active=true;geologyStage=0;geologyChoice=null;geologyPair=null;priorFocus=document.activeElement;key=byKey.has(k)?k:null;tab=t;filter=entryFilter||"photo";atlasSelection=entryFilter==="atlas"?atlasKeys(initialAtlas,sites,scenes):[];galleryId="overview";galleryCompare=null;limit=24;scale=1;high=false;display=false;$("[data-em-search]").value="";
      const host=document.fullscreenElement||document.body;if(dlg.parentNode!==host)host.append(dlg);
      try{dlg.showModal();}catch(e){active=false;if(dlg.parentNode!==document.body)document.body.append(dlg);return false;}
      render();scroll().scrollTop=0;focusHeading();return true;
    }
    function openAtlas(keys){return open(null,"atlas",atlasKeys(keys,sites,scenes));}
    function openInquirySource(reference){
      const context=discoveryContext(reference,sites,scenes,films,time);if(!context)return false;
      const ref=context.ref;
      if(ref.kind==="atlas")return openAtlas(ref.keys);
      if(ref.kind==="exhibit")return open(ref.keys[0],ref.tab);
      const focus=node=>{if(node){node.scrollIntoView({block:"center",behavior:"instant"});node.focus({preventScroll:true});}return !!node;};
      if(ref.kind==="gallery"){
        if(!open(ref.key,"gallery"))return false;
        galleryId=ref.media[0];galleryCompare=ref.media[1]||null;scale=1;high=false;detail();
        return focus($('[data-em="gallery-select"][data-key="'+galleryId+'"]'));
      }
      if(ref.kind==="geology"||ref.kind==="geology-stages"){
        if(!open(ref.key,"geology"))return false;
        if(ref.kind==="geology"){
          const stage=$('[data-em-geology-step="'+ref.stage+'"]'),theater=$("[data-em-geology-theater-toggle]");
          if(!stage||!theater)return false;stage.click();if(theater.getAttribute("aria-pressed")!=="true")theater.click();return focus(stage);
        }
        const compare=$("[data-em-geology-compare-toggle]");if(!compare)return false;
        if(compare.getAttribute("aria-expanded")!=="true")compare.click();
        const selector='[data-em-geology-pair="'+ref.stages.join("-")+'"]',pair=$(selector);if(!pair)return false;
        pair.click();return focus($(selector));
      }
      if(!open(null,"geology"))return false;
      if(ref.kind==="geology-cross"){
        goGeologyActivity("compare",ref.pairId);const selector='[data-em-geology-cross-pair="'+ref.pairId+'"]',pair=$(selector);if(!pair)return false;pair.click();return focus($(selector));
      }
      if(ref.kind==="geology-model"){
        goGeologyActivity("experiment",ref.modelId);
        const selector='[data-em-geology-model-mode="'+ref.modelId+'"]',mode=$(selector);if(!mode)return false;mode.click();
        if(ref.prediction!==null)$('[data-em-geology-model-prediction="'+ref.prediction+'"]')?.click();
        const advance=$('[data-em-geology-model-action="advance"]');if(!advance)return false;
        for(let i=0;i<ref.step;i++)advance.click();return focus($(selector));
      }
      return false;
    }
    function close(){
      if(!active)return;stopGeologyPlayback();releaseGeologyArt();releaseGeologySessionArt();releaseGallerySecondary();releaseVerifiedArt();releaseGalleryLocal();releaseFilm();releaseCompare();releaseAtlas();atlasSelection=[];active=false;loadId++;viewer=null;drag=null;display=false;dlg.classList.remove("em-display");$("[data-em-grid]").replaceChildren();$("[data-em-detail]").replaceChildren();
      if(dlg.open){try{dlg.close();}catch(e){dlg.removeAttribute("open");}}
      if(dlg.parentNode!==document.body)document.body.append(dlg);
      if(priorFocus?.isConnected)priorFocus.focus({preventScroll:true});api.onClose?.();
    }
    function outputLog(){const url=URL.createObjectURL(new Blob([observationLog(sites,records)],{type:"text/plain;charset=utf-8"}));const a=el("a","");a.href=url;a.download="world-heritage-observation.txt";dlg.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
    dlg.addEventListener("click",e=>{
      const b=e.target.closest("button[data-em]");if(!b||b.disabled)return;const k=b.dataset.key;
      switch(b.dataset.em){
        case "close":close();break;
        case "park":api.park?.();break;
        case "scale":openScale(k||null);break;
        case "missions":api.openMissions?.();break;
        case "photo":if(api.photos()){releaseGeologyArt();releaseGeologySessionArt();releaseGalleryLocal();releaseVerifiedArt();}api.setPhotos(!api.photos());scale=1;high=false;if(scaleActive)sync();else render();break;
        case "filter":if(["photo","atlas","gallery","geology","film","history","all","favorite"].includes(k)){filter=k;limit=24;list();}break;
        case "atlas-toggle":if(filter==="atlas"&&!key){atlasSelection=toggleAtlas(atlasSelection,k,sites,scenes);list();atlasFocus(k);}break;
        case "atlas-preset":if(filter==="atlas"&&!key){const t=ATLAS_PAIRS.find(t=>t.id===k);if(t){atlasSelection=atlasKeys(t.keys,sites,scenes);list();atlasFocus();}}break;
        case "atlas-clear":if(filter==="atlas"&&!key){atlasSelection=[];list();atlasFocus();}break;
        case "atlas-detail":if(filter==="atlas"&&!key&&atlasSelection.includes(k))choose(k,"now");break;
        case "more":limit+=24;list();break;
        case "card":choose(k,filter==="geology"?"geology":filter==="gallery"?"gallery":filter==="history"?"compare":filter==="film"?"film":"now");break;
        case "gallery-select":if(tab==="gallery"&&galleryEntries(scenes,time,art,key).some(m=>m.id===k)){const prev=galleryId;if(galleryCompare===k)galleryCompare=prev;galleryId=k;scale=1;high=false;detail();$(`[data-em="gallery-select"][data-key="${k}"]`)?.focus({preventScroll:true});}break;
        case "asset-clear":releaseVerifiedArt();if(!scaleActive)render();break;
        case "gallery-focus":focusGalleryPoint(k);break;
        case "gallery-lens":if(tab==="gallery"){
          const lens=galleryLenses(key,galleryEntries(scenes,time,art,key)).find(l=>l.id===k);
          if(lens){galleryId=lens.a;galleryCompare=lens.b;scale=1;high=false;detail();$('[data-em="gallery-lens"][data-key="'+k+'"]')?.focus({preventScroll:true});}
        }break;
        case "gallery-preset":if(tab==="gallery"){const p=galleryPresets(key,galleryEntries(scenes,time,art,key)).find(p=>p.id===k);if(p){galleryId=p.a;galleryCompare=p.b;scale=1;high=false;detail();$(`[data-em="gallery-preset"][data-key="${k}"]`)?.focus({preventScroll:true});}}break;
        case "gallery-local-clear":releaseGalleryLocal();detail();$("[data-em-gallery-file]")?.focus({preventScroll:true});break;
        case "gallery-compare":if(tab==="gallery"&&(k==="none"||k==="local"&&galleryLocal||k!==galleryId&&galleryEntries(scenes,time,art,key).some(m=>m.id===k))){galleryCompare=k==="none"?null:k;detail();$(`[data-em="gallery-compare"][data-key="${k}"]`)?.focus({preventScroll:true});}break;
        case "list":key=null;display=false;render();scroll().scrollTop=0;focusHeading();break;
        case "film-quality":setFilmQuality(k);break;
        case "film-play":startFilm();break;
        case "film-theater":if(filmSession)setFilmTheater(!filmSession.theater);break;
        case "film-site":if(filmSession&&k!==key&&has(films,k)&&byKey.has(k)){
          const theater=filmSession.theater;choose(k,"film");if(theater)setFilmTheater(true);else filmSession?.theaterButton.focus({preventScroll:true});
        }break;
        case "film-list":if(filmSession){key=null;filter="film";limit=24;display=false;$("[data-em-search]").value="";render();scroll().scrollTop=0;focusHeading();}break;
        case "film-stop":if(filmSession){detachFilmPlayer(filmSession);filmSession.status.textContent="映像を閉じました。写真や解説で観察できます。";filmSession.play.focus({preventScroll:true});}break;
        case "tab":if(["gallery","geology","now","film","history","compare","art","guide"].includes(k)){if(k!=="gallery")releaseGalleryLocal();if(k!=="geology"){releaseGeologyArt();releaseGeologySessionArt();}tab=k;scale=1;high=false;detail();$('[data-em="tab"][data-key="'+k+'"]')?.focus({preventScroll:true});}break;
        case "zoom":if(viewer){scale=zoomStep(scale,Number(k));resize(true);}break;
        case "reset":scale=1;resize();break;
        case "high":high=!high;detail();$('[data-em="high"]')?.focus({preventScroll:true});break;
        case "display":display=!display;sync();b.setAttribute("aria-pressed",String(display));b.textContent=display?"通常の展示":"大型画面で見る";requestAnimationFrame(()=>resize());break;
        case "favorite":if(key){persist(key,{favorite:!records[key]?.favorite});b.textContent=records[key]?.favorite?"★ お気に入り解除":"☆ お気に入り";}break;
        case "observe":if(key){persist(key,{observed:new Date().toISOString()});b.textContent="✓ 観察済み";b.disabled=true;$("[data-em-save]").textContent=saved?"観察スタンプをパスポートに記録したよ！":"観察しました。端末に保存できません。";}break;
        case "export":outputLog();break;
        case "details":{const target=key;close();api.details(target);break;}
        case "fly":case "time":{const target=key,kind=b.dataset.em;if(api.canTravel()){close();api.travel(target,kind==="time");}break;}
      }
    });
    $("[data-em-search]").addEventListener("input",()=>{limit=24;list();});
    dlg.addEventListener("input",e=>{if(key&&e.target.matches("[data-em-note]")){persist(key,{note:e.target.value.slice(0,600)});$("[data-em-save]").textContent=saved?"観察メモを端末に保存しました。":"この端末では記録を保存できません。";}});
    dlg.addEventListener("cancel",e=>{e.preventDefault();if(discoveryBusy())return;if(filmSession?.theater){setFilmTheater(false);}else if(scaleActive){backScale();}else if(display){display=false;sync();const b=$('[data-em="display"]');if(b){b.textContent="大型画面で見る";b.setAttribute("aria-pressed","false");}requestAnimationFrame(()=>resize());}else close();});
    dlg.addEventListener("keydown",e=>{if(!discoveryBusy())e.stopPropagation();});
    dlg.addEventListener("close",()=>{if(active&&!dlg.open)close();});
    document.addEventListener("visibilitychange",()=>{if(!discoveryBusy()&&document.hidden&&filmSession?.video)filmSession.video.pause();});
    window.addEventListener("resize",()=>{if(active&&!discoveryBusy())resize(true);});
    document.addEventListener("fullscreenchange",()=>{if(active&&!discoveryBusy())requestAnimationFrame(()=>{if(!discoveryBusy())resize(true);});});
    if(window.EarthScale){scaleLab=window.EarthScale.mount($("[data-em-scale]"),{storage:api.storage,back:backScale,exhibit:k=>choose(k)});}else $('[data-em="scale"]').hidden=true;
    $('[data-em="filter"][data-key="film"]').hidden=!Object.keys(films).length;
    $('[data-em="park"]').hidden=typeof api.park!=="function";
    if(!window.EarthExpedition||!api.openMissions)$('[data-em="missions"]').hidden=true;
    return {open,openAtlas,openInquirySource,close,openFormation:openGeologyTheater,openScale:k=>{if(active)openScale(k||null);},active:()=>active,stats:counts,albumRecords};
  }
  return {VERSION,DIMENSIONS,ARCHIVES,GUIDES,GEOLOGY_KEYS,GEOLOGY_ART,GEOLOGY_PARK_DRAFT,GEOLOGY_THEATER_DRAFT,GEOLOGY_CROSS_DRAFT,GEOLOGY_LAB_DRAFT,GEOLOGY_CONCEPT_DRAFTS,planGeologyConceptFiles,readInstalledGeologyConceptPack,verifyGeologyParkDraft,verifyGeologyTheaterDraft,verifyGeologyCrossDraft,verifyGeologyLabDraft,GEOLOGY_DRAFTS,GEOLOGY_PAIRS,geologyDraftsFor,verifyGeologyDraft,verifyGeologyPack,localGeologyPreviewAllowed,readInstalledGeologyPack,geologyStageArtStatus,geologyFor,geologyCheck,geologyArtFor,geologyComparison,GEOLOGY_CROSS,geologyCross,GEOLOGY_MODEL_STEPS,GEOLOGY_MODELS,geologyModel,geologyModelProfile,geologyChapter,geologyMission,geologyMissionCheck,GALLERY_PHOTOS,GALLERY_KEYS,GALLERY_ILLUSTRATIONS,galleryEntries,galleryChoice,galleryLenses,galleryPresets,galleryFocusPoints,registeredGalleryAssets,verifyGalleryAsset,filterSites,mediaFor,imageUrl,historyComparison,evidenceQuestion,validPreview,ATLAS_PAIRS,atlasKeys,toggleAtlas,atlasPrompt,discoveryContext,zoomStep,readRecords,observationLog,mount};
})();if(typeof module==='object'&&module.exports)module.exports=m;else root.EarthMuseum=m;})(typeof window!=='undefined'?window:globalThis);
