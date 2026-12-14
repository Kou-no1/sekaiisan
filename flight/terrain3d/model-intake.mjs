// Restricted, self-contained glTF 2.0 review subset. No network, persistence or approval.
export const SLOTS=Object.freeze([
 Object.freeze({id:"SEK-3D-ARCH-GIZA-01",site:"giza",label:"ギザの大ピラミッド"}),
 Object.freeze({id:"SEK-3D-ARCH-HIMEJI-01",site:"himeji",label:"姫路城"}),
 Object.freeze({id:"SEK-3D-ARCH-MACHU-01",site:"machu",label:"マチュ・ピチュ"})
]);
export const LIMITS=Object.freeze({fileBytes:5*1024*1024,jsonBytes:512*1024,triangles:60000,vertices:180000,nodes:128,meshes:64,primitives:128,accessors:512,bufferViews:512,materials:64,depth:16});
const enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
const GLB=0x46546c67,JSON_CHUNK=0x4e4f534a,BIN_CHUNK=0x004e4942;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const plain=o=>o!==null&&typeof o==="object"&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype;
const fail=msg=>{throw Error(msg);};
function fields(o,allowed,label){
 if(!plain(o)||Object.keys(o).some(k=>!allowed.includes(k)))fail(label+"：未対応の項目または形式");
 if(own(o,"name")&&(typeof o.name!=="string"||o.name.length>120))fail(label+"：名前が長すぎます");
}
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const finite=(n,min=-1e6,max=1e6)=>typeof n==="number"&&Number.isFinite(n)&&n>=min&&n<=max;
const vec=(v,n,min,max)=>Array.isArray(v)&&v.length===n&&v.every(x=>finite(x,min,max));
function list(o,k,max,required=false){
 const a=o[k];if(a===undefined&&!required)return [];
 if(!Array.isArray(a)||a.length>max||required&&!a.length)fail(k+"：件数または形式");return a;
}
function index(v,a,label){if(!integer(v,0,a.length-1))fail(label+"：参照範囲外");return v;}
const align=n=>Math.ceil(n/4)*4;
export function classify(name,slot){
 const selected=SLOTS.find(s=>s.id===slot);if(!selected||typeof name!=="string")return null;
 return [".glb",".gltf"].find(ext=>name===selected.id+ext)||null;
}
function parseJSON(bytes){
 if(bytes.length>LIMITS.jsonBytes)fail("JSON部分が大きすぎます");
 let value;try{value=JSON.parse(dec.decode(bytes));}catch{fail("JSONの読み込みに失敗しました");}
 if(!plain(value))fail("glTFのJSON形式ではありません");
 return value;
}
export function encodeGLB(doc,binary){
 const json=enc.encode(JSON.stringify(doc)),jl=align(json.length),bl=align(binary.length);
 const out=new Uint8Array(12+8+jl+8+bl),v=new DataView(out.buffer);
 v.setUint32(0,GLB,true);v.setUint32(4,2,true);v.setUint32(8,out.length,true);
 v.setUint32(12,jl,true);v.setUint32(16,JSON_CHUNK,true);out.fill(32,20,20+jl);out.set(json,20);
 v.setUint32(20+jl,bl,true);v.setUint32(24+jl,BIN_CHUNK,true);out.set(binary,28+jl);return out.buffer;
}
function unpack(data,ext){
 if(!(data instanceof ArrayBuffer)||data.byteLength<20||data.byteLength>LIMITS.fileBytes)fail("ファイル容量が範囲外です（最大5MiB）");
 const bytes=new Uint8Array(data);
 if(ext===".glb"){
  const v=new DataView(data);
  if(v.getUint32(0,true)!==GLB||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length)fail("GLB 2.0のヘッダーが不正です");
  const jl=v.getUint32(12,true);
  if(!jl||jl%4||jl>LIMITS.jsonBytes||20+jl+8>bytes.length||v.getUint32(16,true)!==JSON_CHUNK)fail("GLBのJSONチャンクが不正です");
  const at=20+jl,bl=v.getUint32(at,true);
  if(!bl||bl%4||at+8+bl!==bytes.length||v.getUint32(at+4,true)!==BIN_CHUNK)fail("GLBのBINチャンクが不正です");
  return {doc:parseJSON(bytes.subarray(20,at)),binary:bytes.slice(at+8),embedded:false};
 }
 if(ext!==".gltf")fail("未対応形式です");
 // Embedded JSON may contain up to 5 MiB of base64; check metadata length after removing it.
 let doc;try{doc=JSON.parse(dec.decode(bytes));}catch{fail("glTF JSONが不正です");}
 if(!plain(doc)||!Array.isArray(doc.buffers)||doc.buffers.length!==1||!plain(doc.buffers[0]))fail("単一の内包バッファが必要です");
 const uri=doc.buffers[0].uri,match=typeof uri==="string"&&uri.match(/^data:application\/(?:octet-stream|gltf-buffer);base64,([A-Za-z0-9+/]+={0,2})$/);
 if(!match||match[1].length%4)fail("外部バッファやURLは利用できません");
 let raw;try{raw=atob(match[1]);}catch{fail("内包バッファが不正です");}
 const binary=Uint8Array.from(raw,c=>c.charCodeAt(0));
 delete doc.buffers[0].uri;
 if(enc.encode(JSON.stringify(doc)).length>LIMITS.jsonBytes)fail("JSON部分が大きすぎます");
 return {doc,binary,embedded:true};
}
export function preflight(data,ext){
 const {doc,binary,embedded}=unpack(data,ext);
 // Deliberately strict initial subset: no textures, animations, skins, morphs, cameras, extras or extensions.
 fields(doc,["asset","scene","scenes","nodes","meshes","materials","buffers","bufferViews","accessors"],"glTF");
 fields(doc.asset,["version","generator","copyright","minVersion"],"asset");
 if(doc.asset.version!=="2.0"||doc.asset.minVersion!==undefined&&doc.asset.minVersion!=="2.0")fail("glTF 2.0のみ対応");
 for(const k of ["generator","copyright"])if(doc.asset[k]!==undefined&&(typeof doc.asset[k]!=="string"||doc.asset[k].length>512))fail("assetメタデータが不正です");
 const buffers=list(doc,"buffers",1,true);fields(buffers[0],["byteLength","name"],"buffer");
 const length=buffers[0].byteLength;
 if(!integer(length,1,binary.length)||binary.length-length>(embedded?0:3)||binary.subarray(length).some(x=>x!==0))fail("バッファ容量が一致しません");
 const views=list(doc,"bufferViews",LIMITS.bufferViews,true);
 for(const v of views){
  fields(v,["buffer","byteLength","byteOffset","target","name"],"bufferView");
  const offset=v.byteOffset??0;
  if(v.buffer!==0||!integer(offset,0,length)||offset%4||!integer(v.byteLength,1,length-offset)||v.target!==undefined&&![34962,34963].includes(v.target))fail("bufferView：範囲外またはインターリーブ未対応");
 }
 const accessors=list(doc,"accessors",LIMITS.accessors,true),dv=new DataView(binary.buffer,binary.byteOffset,binary.byteLength);
 const types={SCALAR:1,VEC2:2,VEC3:3,VEC4:4},bytes={5121:1,5123:2,5125:4,5126:4};
 let totalAccessorElements=0;
 const info=accessors.map(a=>{
  fields(a,["bufferView","byteOffset","componentType","count","type","min","max","normalized","name"],"accessor");
  const view=views[index(a.bufferView,views,"accessor")],components=types[a.type],size=bytes[a.componentType],off=a.byteOffset??0;
  if(!components||!size||!integer(a.count,1,LIMITS.vertices)||!integer(off,0,view.byteLength)||off%size||(off+(view.byteOffset??0))%size||a.count*components*size>view.byteLength-off||a.normalized!==undefined&&typeof a.normalized!=="boolean")fail("accessor：型・範囲・件数が不正です");
  totalAccessorElements+=a.count*components;
  if(totalAccessorElements>2_000_000)fail("属性データの総件数超過");
  const offset=(view.byteOffset??0)+off,read=i=>a.componentType===5126?dv.getFloat32(offset+i*4,true):a.componentType===5125?dv.getUint32(offset+i*4,true):a.componentType===5123?dv.getUint16(offset+i*2,true):dv.getUint8(offset+i);
  const min=Array(components).fill(Infinity),max=Array(components).fill(-Infinity);
  for(let i=0;i<a.count*components;i++){const n=read(i);if(!Number.isFinite(n)||a.componentType===5126&&Math.abs(n)>1e6)fail("属性に非有限値または大きすぎる値があります");const c=i%components;min[c]=Math.min(min[c],n);max[c]=Math.max(max[c],n);}
  // Use bounds computed from actual bytes, never trust claimed min/max.
  a.min=min;a.max=max;
  return {a,components,read};
 });
 const materials=list(doc,"materials",LIMITS.materials);
 for(const m of materials){
  fields(m,["name","pbrMetallicRoughness","emissiveFactor","alphaMode","alphaCutoff","doubleSided"],"material");
  if(m.alphaMode!==undefined&&m.alphaMode!=="OPAQUE")fail("透過材質は次版で対応します");
  if(m.alphaCutoff!==undefined&&!finite(m.alphaCutoff,0,1)||m.doubleSided!==undefined&&typeof m.doubleSided!=="boolean"||m.emissiveFactor!==undefined&&!vec(m.emissiveFactor,3,0,1))fail("material：値が不正");
  if(m.pbrMetallicRoughness!==undefined){const p=m.pbrMetallicRoughness;fields(p,["baseColorFactor","metallicFactor","roughnessFactor"],"PBR材質");
   if(p.baseColorFactor!==undefined&&!vec(p.baseColorFactor,4,0,1)||p.metallicFactor!==undefined&&!finite(p.metallicFactor,0,1)||p.roughnessFactor!==undefined&&!finite(p.roughnessFactor,0,1))fail("PBR材質：値が不正");}
 }
 const meshes=list(doc,"meshes",LIMITS.meshes,true);let primitiveCount=0;
 const meshStats=meshes.map(mesh=>{
  fields(mesh,["name","primitives"],"mesh");const ps=list(mesh,"primitives",LIMITS.primitives,true);primitiveCount+=ps.length;
  if(primitiveCount>LIMITS.primitives)fail("primitive総数超過");
  let triangles=0,vertices=0;
  for(const p of ps){
   fields(p,["attributes","indices","material","mode"],"primitive");
   if(p.mode!==undefined&&p.mode!==4)fail("三角形メッシュのみ対応");
   fields(p.attributes,["POSITION","NORMAL","COLOR_0","TEXCOORD_0"],"attribute");
   const pos=info[index(p.attributes.POSITION,info,"POSITION")].a;
   if(pos.type!=="VEC3"||pos.componentType!==5126||pos.normalized)fail("POSITIONはFloat32 VEC3のみ");
   for(const key of ["NORMAL","COLOR_0","TEXCOORD_0"])if(own(p.attributes,key)){
    const a=info[index(p.attributes[key],info,key)].a;
    if(a.count!==pos.count||a.componentType!==5126||a.normalized||!(key==="COLOR_0"?["VEC3","VEC4"].includes(a.type):a.type===(key==="NORMAL"?"VEC3":"VEC2")))fail(key+"：Float32属性のみ対応");
    if(key==="COLOR_0"&&(a.min.some(v=>v<0)||a.max.some(v=>v>1)))fail("頂点色の範囲が不正");
   }
   let count=pos.count;
   if(p.indices!==undefined){const i=info[index(p.indices,info,"indices")];
    if(i.a.type!=="SCALAR"||![5121,5123,5125].includes(i.a.componentType)||i.a.normalized||i.a.max[0]>=pos.count)fail("頂点インデックスが不正");count=i.a.count;}
   if(count%3)fail("三角形の個数が不正");
   if(p.material!==undefined)index(p.material,materials,"material");
   triangles+=count/3;vertices+=pos.count;
  }
  return {triangles,vertices};
 });
 const nodes=list(doc,"nodes",LIMITS.nodes,true),scenes=list(doc,"scenes",1,true);
 fields(scenes[0],["name","nodes"],"scene");
 if(doc.scene!==undefined&&doc.scene!==0)fail("単一シーンのみ対応");
 const roots=list(scenes[0],"nodes",LIMITS.nodes,true);
 for(const n of nodes){
  fields(n,["name","mesh","children","translation","rotation","scale"],"node");
  if(n.mesh!==undefined)index(n.mesh,meshes,"node mesh");
  if(n.translation!==undefined&&!vec(n.translation,3,-1e4,1e4)||n.scale!==undefined&&!vec(n.scale,3,.001,100)||n.rotation!==undefined&&(!vec(n.rotation,4,-1,1)||Math.abs(Math.hypot(...n.rotation)-1)>.002))fail("node：変換が不正");
  for(const c of list(n,"children",LIMITS.nodes))index(c,nodes,"child");
 }
 const seen=new Set(),usedMeshes=new Set();let triangles=0,vertices=0,instances=0;
 function visit(i,depth){
  index(i,nodes,"scene node");
  if(seen.has(i)||depth>LIMITS.depth)fail("ノードの重複・循環・深さ超過");seen.add(i);
  const n=nodes[i];
  if(n.mesh!==undefined){const stat=meshStats[n.mesh];usedMeshes.add(n.mesh);triangles+=stat.triangles;vertices+=stat.vertices;instances++;}
  if(triangles>LIMITS.triangles||vertices>LIMITS.vertices)fail("描画予算を超過しています");
  for(const c of n.children||[])visit(c,depth+1);
 }
 roots.forEach(i=>visit(i,1));
 if(seen.size!==nodes.length||usedMeshes.size!==meshes.length||!triangles)fail("未使用ノード・メッシュまたは空モデルは未対応");
 const stats=Object.freeze({triangles,vertices,nodes:nodes.length,meshes:meshes.length,instances,materials:materials.length,bytes:data.byteLength,format:ext.slice(1)});
 return {buffer:encodeGLB(doc,binary.subarray(0,length)),stats};
}
