// Synthetic triangle; not a heritage asset.
import {encodeGLB} from "./model-intake.mjs";
export function fixture(){
 const binary=new Uint8Array(36),dv=new DataView(binary.buffer);
 [0,0,0,1,0,0,0,1,0].forEach((n,i)=>dv.setFloat32(i*4,n,true));
 const doc={asset:{version:"2.0"},scene:0,scenes:[{nodes:[0]}],nodes:[{name:"test triangle",mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0},material:0}]}],materials:[{pbrMetallicRoughness:{baseColorFactor:[.9,.6,.3,1],metallicFactor:0,roughnessFactor:1},doubleSided:true}],buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteOffset:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,count:3,type:"VEC3",min:[0,0,0],max:[1,1,0]}]};
 return {doc,binary,glb:()=>encodeGLB(doc,binary)};
}
export function embeddedFixture(){
 const {doc,binary}=fixture();doc.buffers[0].uri="data:application/octet-stream;base64,"+btoa(String.fromCharCode(...binary));
 return new TextEncoder().encode(JSON.stringify(doc)).buffer;
}
