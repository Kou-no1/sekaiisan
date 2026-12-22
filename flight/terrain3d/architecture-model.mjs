// Independent canonical learning adapter: no Three.js or DOM dependency.
export const IDS=Object.freeze(["giza","himeji","machu"]);
const bounded=(n,min,max)=>Math.max(min,Math.min(max,n));
const color={stone:0xd5b17b,wood:0x8a5938,plaster:0xf0ede2,roof:0x455766,ridge:0x65784e,terrace:0xbca17f,water:0x287fbc,tray:0xc6dbe3};
const box=(id,part,center,size,paint,kind="box")=>({id,part,center,size,color:paint,kind});
export function createArchitectureModel(canonical){
 if(!Array.isArray(canonical?.SITES)||typeof canonical.stackModel!=="function"||typeof canonical.waterModel!=="function")throw Error("Missing architecture data");
 const site=id=>IDS.includes(id)?canonical.siteFor(id):null;
 const initial=(id="giza")=>({id:IDS.includes(id)?id:"giza",levels:1,mode:"taper",layers:["wood","plaster","roof"],exploded:false,rain:0,outlet:true,part:null,answer:null});
 function transition(s,a){
  const current=site(s?.id);if(!current)throw Error("Unknown site");
  if(a?.type==="reset")return initial(s.id);
  if(a?.type==="part"&&current.parts.some(p=>p[0]===a.id))return {...s,part:a.id};
  if(a?.type==="answer"&&Number.isInteger(a.value)&&a.value>=0&&a.value<current.choices.length)return {...s,answer:a.value};
  if(s.id==="giza"){
   if(a?.type==="level"&&[1,-1].includes(a.delta))return {...s,levels:bounded(s.levels+a.delta,1,5)};
   if(a?.type==="shape"&&["taper","straight"].includes(a.mode))return {...s,mode:a.mode};
  }
  if(s.id==="himeji"){
   if(a?.type==="explode")return {...s,exploded:!s.exploded};
   if(a?.type==="layer"&&["wood","plaster","roof"].includes(a.id)){
    const has=s.layers.includes(a.id),layers=has?s.layers.filter(id=>id!==a.id):["wood","plaster","roof"].filter(id=>id===a.id||s.layers.includes(id));
    return {...s,layers};
   }
  }
  if(s.id==="machu"){
   if(a?.type==="rain")return {...s,rain:bounded(s.rain+1,0,3)};
   if(a?.type==="dry")return {...s,rain:0};
   if(a?.type==="outlet"&&typeof a.value==="boolean")return {...s,outlet:a.value};
  }
  return s;
 }
 function facts(s){
  if(s.id==="giza")return {levels:canonical.stackModel(s.levels,s.mode)};
  if(s.id==="himeji")return {visible:s.layers.slice(),exploded:s.exploded};
  if(s.id==="machu")return canonical.waterModel(s.rain,s.outlet);
  throw Error("Unknown site");
 }
 function parts(s){
  const result=[],v=facts(s),add=(...args)=>result.push(box(...args));
  if(s.id==="giza"){
   v.levels.forEach((l,i)=>{const width=l.width/100*1.64;add("level-"+l.level,"shape",[0,.09+i*.18,0],[width,.18,width],color.stone);});
  }else if(s.id==="himeji"){
   const shift=id=>s.exploded?({wood:0,plaster:.48,roof:.82}[id]):0;
   function piece(id,part,x,y,z,w,h,d,kind){if(s.layers.includes(part))add(id,part,[x,y+shift(part),z],[w,h,d],color[part],kind);}
   for(const x of [-.46,.46])for(const z of [-.42,.42])piece("post-"+x+"-"+z,"wood",x,.3,z,.09,.6,.09);
   for(const z of [-.42,.42])piece("beam-x-"+z,"wood",0,.56,z,1.02,.10,.1);
   for(const x of [-.46,.46])piece("beam-z-"+x,"wood",x,.56,0,.1,.1,.94);
   for(const x of [-.52,.52])piece("wall-"+x,"plaster",x,.31,0,.07,.44,.84);
   piece("back-wall","plaster",0,.31,-.48,1.04,.44,.07);
   piece("lower-roof","roof",0,.67,0,1.36,.2,1.16,"gable");
   piece("upper-roof","roof",0,.88,0,.83,.22,.72,"gable");
  }else{
   // Abstract stepped land and a separate counting tray. No fluid simulation.
   for(let i=0;i<3;i++){
    const h=.2*(i+1);add("ridge-"+i,"ridge",[-.55+i*.48,h/2,-.42],[.48,h,.72],color.ridge);
    add("terrace-"+i,"terrace",[-.55+i*.48,h+.035,-.42],[.48,.07,.72],color.terrace);
   }
   add("tray","water",[0,.025,.49],[1.54,.05,.58],color.tray);
   add("outlet","water",[.74,.08,.49],[.07,.15,.42],s.outlet?color.tray:color.stone);
   for(let i=0;i<v.remaining;i++)add("water-"+i,"water",[-.54+(i%5)*.25,.11,.36+Math.floor(i/5)*.25],[.13,.12,.13],color.water);
  }
  return result;
 }
 function description(s){
  const v=facts(s);
  if(s.id==="giza")return v.levels.length+"段。底から順に幅 "+v.levels.map(l=>l.width).join("・")+"（底面を100とした模型の値）。"+(s.mode==="taper"?"上に向かって細くなる。":"すべて同じ幅。");
  if(s.id==="himeji")return v.visible.length+" / 3 部位を表示。"+(s.exploded?"説明用に離して表示。":"組み合わせた説明用模型。")+" 実際の天守の部材配置・強度ではありません。";
  return "雨 "+v.steps+" 回｜入った水 "+v.input+" − 出た水 "+v.output+" = 残った水 "+v.remaining+" 個。学習用の数であり、現地の水量ではありません。";
 }
 return Object.freeze({site,initial,transition,facts,parts,description});
}
