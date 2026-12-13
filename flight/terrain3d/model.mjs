// Pure learning and geometry adapter. Existing EarthMuseum is the canonical profile source.
export const IDS=Object.freeze(["volcano","river","glacier"]);
export const STEPS=5,SEGMENTS=40;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const valid=(id,step)=>IDS.includes(id)&&Number.isInteger(step)&&step>=0&&step<=STEPS;
export function createModel(museum){
 if(typeof museum?.geologyModelProfile!=="function"||typeof museum?.geologyModel!=="function")throw Error("Missing canonical museum model");
 const profiles=new Map();
 for(const id of IDS)for(let step=0;step<=STEPS;step++){
  const p=museum.geologyModelProfile(id,step);
  if(!Array.isArray(p)||p.length!==81||p.some(h=>!Number.isFinite(h)||h<0||h>1))throw Error("Invalid canonical profile");
  profiles.set(id+":"+step,Object.freeze(p.slice()));
 }
 const profile=(id,step)=>valid(id,step)?profiles.get(id+":"+step):null;
 const meta=id=>IDS.includes(id)?museum.geologyModel(id):null;
 function initial(id="volcano"){return {id:IDS.includes(id)?id:"volcano",step:0,prediction:null};}
 function transition(state,action){
  if(!state||!valid(state.id,state.step))throw Error("Invalid learning state");
  if(action?.type==="select")return IDS.includes(action.id)?initial(action.id):state;
  if(action?.type==="predict"&&[0,1].includes(action.value))return {...state,prediction:action.value};
  if(action?.type==="advance")return {...state,step:clamp(state.step+1,0,STEPS)};
  if(action?.type==="undo")return {...state,step:clamp(state.step-1,0,STEPS)};
  if(action?.type==="reset")return initial(state.id);
  return state;
 }
 function heightAt(id,step,x,z){
  const p=profile(id,step);if(!p||!Number.isFinite(x)||!Number.isFinite(z))throw Error("Invalid model sample");
  const coordinate=id==="volcano"?clamp(Math.hypot(x,z),0,1):clamp(x,-1,1);
  const index=(coordinate+1)*40,i=Math.floor(index),t=index-i;
  return p[i]*(1-t)+p[Math.min(80,i+1)]*t;
 }
 // Mesh is an illustrative extension, not an elevation map or simulation of real terrain.
 // Cut face at z=0 reproduces the existing 81-point section exactly.
 function mesh(id,step,{cut=true,segments=SEGMENTS}={}){
  if(!valid(id,step)||typeof cut!=="boolean"||![20,40,80].includes(segments))throw Error("Invalid mesh request");
  const positions=[],indices=[],walls=[],bands=[];
  const n=segments,depth=cut?n/2:n;
  const zAt=j=>-1+2*j/n;
  const xAt=i=>-1+2*i/n;
  for(let j=0;j<=depth;j++)for(let i=0;i<=n;i++){
   const x=xAt(i),z=zAt(j);positions.push(x,heightAt(id,step,x,z),z);
  }
  const row=n+1;
  for(let j=0;j<depth;j++)for(let i=0;i<n;i++){
   const a=j*row+i,b=a+row;indices.push(a,b,a+1,a+1,b,b+1);
  }
  function quad(out,a,b,c,d){out.push(...a,...b,...c,...a,...c,...d);}
  function wall(x1,z1,x2,z2){quad(walls,[x1,0,z1],[x2,0,z2],[x2,heightAt(id,step,x2,z2),z2],[x1,heightAt(id,step,x1,z1),z1]);}
  for(let j=0;j<depth;j++){wall(-1,zAt(j),-1,zAt(j+1));wall(1,zAt(j),1,zAt(j+1));}
  for(let i=0;i<n;i++){wall(xAt(i),-1,xAt(i+1),-1);if(!cut)wall(xAt(i),1,xAt(i+1),1);}
  if(cut){
   const current=profile(id,step);
   const base=Array(81).fill(0);
   const layers=id==="volcano"?[base,...Array.from({length:step+1},(_,i)=>profile(id,i))]:id==="river"?[base,...Array.from({length:9},(_,i)=>current.map(h=>Math.min(h,(i+1)/9)))]:[base,current];
   for(let k=0;k<layers.length-1;k++){
    const lower=layers[k],upper=layers[k+1],vertices=[];
    for(let i=0;i<80;i++){
     const a=(i-40)/40,b=(i+1-40)/40;
     quad(vertices,[a,lower[i],0],[b,lower[i+1],0],[b,upper[i+1],0],[a,upper[i],0]);
    }
    bands.push(vertices);
   }
  }
  const before=profile(id,0).flatMap((h,i)=>[(i-40)/40,h,.006]);
  return {positions,indices,walls,bands,before,triangles:indices.length/3+walls.length/9+bands.reduce((n,b)=>n+b.length/9,0)};
 }
 function describe(state){
  const m=meta(state.id);if(!m||!valid(state.id,state.step))return "";
  if(!state.step)return m.initial;
  return m.observation+" "+(state.prediction===null?"予想はまだ選んでいません。":state.prediction===m.correct?"予想とモデルの変化が一致しました。":"予想とモデルの変化を比べ直そう。");
 }
 return Object.freeze({profile,meta,initial,transition,heightAt,mesh,describe});
}
