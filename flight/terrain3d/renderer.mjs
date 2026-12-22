// Reusable rendering adapter. No learning decisions, persistence, network URLs or automatic motion.
import * as THREE from "./vendor/three.module.min.js";
const palettes={volcano:[0x8d7158,0xd6a76b,0xa96443,0xe0b88a,0x945949,0xc58a5b],river:[0xd3a46c,0xa96947,0xe1c293,0xb5845f,0xd9b48b,0x98694f],glacier:[0x918e89]};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function disposeObject(root){
 const geometries=new Set(),materials=new Set(),textures=new Set(),images=new Set();
 root?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){materials.add(m);for(const v of Object.values(m))if(v?.isTexture){textures.add(v);if(v.image?.close)images.add(v.image);}}});
 for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();for(const i of images)i.close();
}
export function mountTerrain(host,{onError,onView,onPart,comparison=false,ariaLabel="模式地形の3D模型。矢印キーで視点、プラスとマイナスで拡大縮小。"}={}){
 if(String(THREE.REVISION)!=="180")throw Error("Unexpected Three.js version");
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
 const canvas=renderer.domElement;
 canvas.setAttribute("aria-label",ariaLabel);
 canvas.tabIndex=0;canvas.className="terrain-canvas";
 renderer.setClearColor(0xe6eff3);
 const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-4,4,4,-4,.1,40);
 scene.add(new THREE.HemisphereLight(0xffffff,0x546573,2));
 const sun=new THREE.DirectionalLight(0xffecd1,2.1);sun.position.set(-4,8,6);scene.add(sun);
 const group=new THREE.Group();group.scale.set(2.6,3.2,2.6);scene.add(group);
 let disposed=false,raf=0,yaw=.72,pitch=.48,zoom=1,quality="standard";
 let target=new THREE.Vector3(0,1.05,0);
 function disposeGroup(){
  disposeObject(group);group.clear();
 }
 function fail(message){if(!disposed){dispose();onError?.(message);}}
 function request(){
  if(disposed||raf||document.hidden)return;
  raf=requestAnimationFrame(()=>{raf=0;if(disposed||document.hidden)return;try{renderer.render(scene,camera);}catch{fail("3D描画が停止しました。2D図解を使えます。");}});
 }
 function updateCamera(){
  const r=10,p=clamp(pitch,.05,Math.PI/2-.025);
  camera.position.set(target.x+r*Math.sin(yaw)*Math.cos(p),target.y+r*Math.sin(p),target.z+r*Math.cos(yaw)*Math.cos(p));
  camera.lookAt(target);camera.zoom=zoom;camera.updateProjectionMatrix();request();
 }
 function resize(){
  if(disposed)return;
  const width=Math.max(1,Math.floor(host.clientWidth)),height=Math.max(1,Math.floor(host.clientHeight));
  const ratio=width/height,span=comparison?7.8:5.8;
  camera.left=-span/2*Math.max(1,ratio);camera.right=-camera.left;
  camera.top=span/2*Math.max(1,1/ratio);camera.bottom=-camera.top;
  renderer.setPixelRatio(quality==="low"||comparison?1:Math.min(1.25,window.devicePixelRatio||1));
  renderer.setSize(width,height,false);camera.updateProjectionMatrix();request();
 }
 function makeMesh(positions,color,indices=null){
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  if(indices)g.setIndex(indices);g.computeVertexNormals();
  return new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.94,metalness:0,side:THREE.DoubleSide}));
 }
 function setModel(data,id,cut,outline){
  if(disposed)return;
  disposeGroup();group.scale.set(2.6,3.2,2.6);
  const colors=palettes[id],top=id==="volcano"?0xa98b66:id==="river"?0xc19b72:0x949c9e;
  group.add(makeMesh(data.positions,top,data.indices),makeMesh(data.walls,0x8f7964));
  data.bands.forEach((b,i)=>group.add(makeMesh(b,colors[i%colors.length])));
  if(cut&&outline){
   const g=new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(data.before,3));
   const l=new THREE.Line(g,new THREE.LineDashedMaterial({color:0x173f61,dashSize:.065,gapSize:.04,depthTest:false}));l.computeLineDistances();l.renderOrder=5;group.add(l);
  }
  target.set(0,comparison?1.6:1.05,cut?-.9:0);updateCamera();
 }
 // Named procedural parts share the same camera, touch, resize and GPU lifecycle.
 function setParts(parts,selected=null){
  if(disposed)return;
  disposeGroup();group.scale.setScalar(2.5);
  for(const part of parts){
   const [w,h,d]=part.size;
   let geometry;
   if(part.kind==="gable"){
    const v=[-w/2,-h/2,-d/2,w/2,-h/2,-d/2,0,h/2,-d/2,-w/2,-h/2,d/2,w/2,-h/2,d/2,0,h/2,d/2];
    geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(v,3));geometry.setIndex([0,2,1,3,4,5,0,1,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,4]);geometry.computeVertexNormals();
   }else geometry=new THREE.BoxGeometry(w,h,d);
   const material=new THREE.MeshStandardMaterial({color:part.color,roughness:.88,side:THREE.DoubleSide});
   const mesh=new THREE.Mesh(geometry,material);mesh.position.fromArray(part.center);mesh.userData.part=part.part;group.add(mesh);
   const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({color:part.part===selected?0x102f47:0x59616a,transparent:true,opacity:part.part===selected?1:.3}));
   edge.position.copy(mesh.position);group.add(edge);
  }
  group.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(group);
  if(!bounds.isEmpty())bounds.getCenter(target);
  updateCamera();
 }
 // Adopt an already validated detached scene. Normalize for viewing only, not measurement.
 function setImportedScene(object){
  if(disposed||!object?.isObject3D||object.parent)throw Error("Invalid imported scene");
  object.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(object,true),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),extent=Math.max(size.x,size.y,size.z);
  if(bounds.isEmpty()||![...size.toArray(),...center.toArray()].every(Number.isFinite)||extent<=1e-8||extent>1e8||center.length()>1e8)throw Error("Invalid imported bounds");
  disposeGroup();group.scale.setScalar(1);
  const wrapper=new THREE.Group(),factor=3.8/extent;
  wrapper.scale.setScalar(factor);wrapper.position.copy(center).multiplyScalar(-factor);wrapper.add(object);group.add(wrapper);
  target.set(0,0,0);updateCamera();
  return size.toArray();
 }
 function getView(){return {yaw,pitch,zoom};}
 function setView(value){
  if(disposed||!value||![value.yaw,value.pitch,value.zoom].every(Number.isFinite))return;
  yaw=((value.yaw%(Math.PI*2))+Math.PI*2)%(Math.PI*2);pitch=clamp(value.pitch,.05,Math.PI/2-.025);zoom=clamp(value.zoom,.7,2);updateCamera();
 }
 function changeView(action){
  if(disposed)return;
  if(action==="left")yaw-=Math.PI/12;
  if(action==="right")yaw+=Math.PI/12;
  if(action==="in")zoom=clamp(zoom*1.15,.7,2);
  if(action==="out")zoom=clamp(zoom/1.15,.7,2);
  if(action==="front"){yaw=0;pitch=.05;}
  if(action==="top"){yaw=0;pitch=Math.PI/2-.025;}
  if(action==="reset"){yaw=.72;pitch=.48;zoom=1;}
  updateCamera();onView?.(getView());
 }
 const pointers=new Map();
 function down(e){if(e.button!==0&&e.pointerType==="mouse")return;const multi=pointers.size>0;for(const p of pointers.values())p.moved=true;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:multi});try{canvas.setPointerCapture(e.pointerId);}catch{}}
 function move(e){
  const old=pointers.get(e.pointerId);if(!old)return;
  const other=[...pointers].find(([k])=>k!==e.pointerId)?.[1];
  if(other&&pointers.size===2){const before=Math.hypot(old.x-other.x,old.y-other.y),after=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(before>8)zoom=clamp(zoom*after/before,.7,2);}
  else if(pointers.size===1){yaw-=(e.clientX-old.x)*.007;pitch=clamp(pitch+(e.clientY-old.y)*.005,.05,Math.PI/2-.025);}
  old.moved=old.moved||Math.hypot(e.clientX-old.startX,e.clientY-old.startY)>6||pointers.size>1;old.x=e.clientX;old.y=e.clientY;updateCamera();onView?.(getView());
 }
 function up(e){
  const old=pointers.get(e.pointerId);pointers.delete(e.pointerId);
  if(!onPart||e.type!=="pointerup"||!old||old.moved||Math.hypot(e.clientX-old.startX,e.clientY-old.startY)>6||pointers.size)return;
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height||e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)return;
  const ray=new THREE.Raycaster();camera.updateMatrixWorld(true);group.updateMatrixWorld(true);
  ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);
  const hit=ray.intersectObjects(group.children.filter(o=>o.isMesh&&o.userData.part),false)[0];
  if(hit)onPart(hit.object.userData.part);
 }
 function key(e){const map={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"top",ArrowDown:"front","+":"in","=":"in","-":"out",Home:"reset"};if(map[e.key]){e.preventDefault();changeView(map[e.key]);}}
 function lost(e){e.preventDefault();queueMicrotask(()=>fail("3Dの描画機能が利用できなくなりました。2D図解を使えます。"));}
 function visibility(){if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0;}else request();}
 const events=[["pointerdown",down],["pointermove",move],["pointerup",up],["pointercancel",up],["lostpointercapture",up],["keydown",key],["webglcontextlost",lost]];
 for(const [name,fn] of events)canvas.addEventListener(name,fn);
 const observer=new ResizeObserver(resize);document.addEventListener("visibilitychange",visibility);
 host.replaceChildren(canvas);observer.observe(host);resize();updateCamera();
 function dispose(){
  if(disposed)return;disposed=true;
  if(raf)cancelAnimationFrame(raf);observer.disconnect();
  document.removeEventListener("visibilitychange",visibility);for(const [name,fn] of events)canvas.removeEventListener(name,fn);
  pointers.clear();disposeGroup();renderer.dispose();try{renderer.forceContextLoss();}catch{}canvas.remove();
 }
 return {setModel,setParts,setImportedScene,changeView,getView,setView,setQuality(value){quality=value==="low"?"low":"standard";resize();},dispose,getStats(){return {triangles:renderer.info.render.triangles,pixelRatio:renderer.getPixelRatio()};}};
}
