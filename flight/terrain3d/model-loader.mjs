// The source bytes are already normalized and validated; only this path uses the addon.
import {GLTFLoader} from "./vendor/addons/loaders/GLTFLoader.js";
import {LoadingManager} from "./vendor/three.module.min.js";
import {disposeObject} from "./renderer.mjs";
export async function loadReviewedScene(validated){
 if(!(validated?.buffer instanceof ArrayBuffer))throw Error("Missing validated model");
 const manager=new LoadingManager();
 // The permitted subset has no external or embedded texture URLs.
 manager.setURLModifier(()=>{throw Error("External resource blocked");});
 const gltf=await new GLTFLoader(manager).parseAsync(validated.buffer,"");
 try{
  if(!gltf.scene||gltf.animations.length||gltf.scenes.length!==1)throw Error("Unexpected scene");
  let triangles=0,vertices=0;
  gltf.scene.traverse(o=>{
   if(o.isMesh){const g=o.geometry,p=g.getAttribute("position");if(!p||!p.count)throw Error("Missing positions");
    triangles+=(g.index?g.index.count:p.count)/3;vertices+=p.count;
   }else if(o.isLight||o.isCamera||o.isSkinnedMesh||o.isPoints||o.isLine)throw Error("Unexpected object");
  });
  if(triangles!==validated.stats.triangles||vertices!==validated.stats.vertices)throw Error("Decoded geometry count mismatch");
  return gltf.scene;
 }catch(e){disposeObject(gltf.scene);throw e;}
}
