// Six comparison courses from the existing museum's canonical qualitative models.
import {createModel,IDS,STEPS} from "./model.mjs";
const names=Object.freeze({volcano:"富士山を題材にした火山",river:"グランドキャニオンを題材にした流水",glacier:"ヨセミテを題材にした氷河"});
export function createComparison(museum){
 const model=createModel(museum),bySite=new Map(IDS.map(id=>[model.meta(id).site,id]));
 const courses=Object.freeze([
  ...museum.GEOLOGY_CROSS.map(c=>Object.freeze({id:c.id,label:c.label,kind:"cross",models:Object.freeze(c.slots.map(s=>bySite.get(s[0]))),question:c.question,explanation:c.answer})),
  ...IDS.map(id=>Object.freeze({id:"before-"+id,label:model.meta(id).label.split("｜")[0]+"の前後",kind:"before",models:Object.freeze([id,id]),question:model.meta(id).prediction,explanation:model.meta(id).explanation}))
 ]);
 if(courses.length!==6||courses.some(c=>c.models.length!==2||c.models.some(id=>!IDS.includes(id))))throw Error("Invalid comparison registry");
 const course=id=>courses.find(c=>c.id===id)||null;
 const initial=(id=courses[0].id)=>({course:course(id)?id:courses[0].id,step:0,cut:true,outline:true,quality:"standard"});
 function transition(s,a){
  if(!course(s?.course)||!Number.isInteger(s.step)||s.step<0||s.step>STEPS)throw Error("Invalid comparison state");
  switch(a?.type){
   case "course":return course(a.id)?{...s,course:a.id,step:0}:s;
   case "step":return Number.isInteger(a.value)&&a.value>=0&&a.value<=STEPS?{...s,step:a.value}:s;
   case "advance":return {...s,step:Math.min(STEPS,s.step+1)};
   case "undo":return {...s,step:Math.max(0,s.step-1)};
   case "cut":return {...s,cut:!s.cut};
   case "outline":return {...s,outline:!s.outline};
   case "quality":return {...s,quality:s.quality==="standard"?"low":"standard"};
   default:return s;
  }
 }
 function panels(s){
  const c=course(s.course);if(!c)throw Error("Unknown comparison");
  return c.models.map((id,i)=>{
   const step=c.kind==="before"&&i===0?0:s.step,meta=model.meta(id),profile=model.profile(id,step);
   if(!profile)throw Error("Invalid profile");
   const normalized=v=>Math.round(v*1000)/10;
   return {id,step,title:names[id],label:c.kind==="before"?(i===0?"A｜はじめ":"B｜変化後"):(i===0?"A":"B"),profile,initial:model.profile(id,0),center:normalized(profile[40]),centerStart:normalized(model.profile(id,0)[40]),shoulder:normalized(profile[20]),description:step?meta.observation:meta.initial,site:meta.site,sources:museum.geologyFor(meta.site).sources};
  });
 }
 function meshes(s){return panels(s).map(p=>model.mesh(p.id,p.step,{cut:s.cut,segments:s.quality==="low"?20:40}));}
 return Object.freeze({courses,course,initial,transition,panels,meshes});
}
