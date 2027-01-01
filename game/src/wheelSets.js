import {wheelSurface,addBrakes} from './wheelSurface.js';
import {Box3,Mesh,Vector3} from 'three';

// Each wheel is the original front left assembly from the modular catalog.
// Bake its transforms once, preserving the donor's tire, spokes and hardware.
let library,request;
export const wheelSetsReady=()=>!!library;
function normalize(node){
 node.updateWorldMatrix(true,true);
 const meshes=[];
 node.traverse(m=>{
  if(!m.isMesh)return;
  const geometry=m.geometry.clone().applyMatrix4(m.matrixWorld);
  if(m.matrixWorld.determinant()<0){
   if(!geometry.index)geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i));
   const a=geometry.index.array;
   for(let i=0;i<a.length;i+=3)[a[i],a[i+2]]=[a[i+2],a[i]];
  }
  geometry.computeBoundingBox();
  meshes.push(new Mesh(geometry,m.material));
 });
 const diameter=m=>m.geometry.boundingBox.getSize(new Vector3()).y;
 const tire=meshes.reduce((best,m)=>diameter(m)>diameter(best)?m:best);
 const center=tire.geometry.boundingBox.getCenter(new Vector3());
 const size=tire.geometry.boundingBox.getSize(new Vector3());
 const radius=(size.y+size.z)/4;
 if(!(radius>0&&size.x>0))throw Error('Invalid tire dimensions');
 for(const m of meshes){
  m.geometry.translate(-center.x,-center.y,-center.z).scale(1/size.x,1/radius,1/radius);
  m.userData.tire=m===tire;
  wheelSurface(m,1,1,node.userData.wheelId);
 }
 addBrakes(meshes,node.userData.wheelId);
 return meshes;
}
export async function loadWheelSets(loader){
 if(library)return;
 if(!request)request=(async()=>{
  for(let attempt=0;attempt<3;attempt++){
   try{
    const glb=await loader.loadAsync('src/models/wheels.glb'+(attempt?'?retry='+attempt:''));
    const sets=new Map();
    for(const node of glb.scene.children)sets.set(node.userData.wheelId,normalize(node));
    if(sets.size!==8)throw Error('Incomplete wheel catalog');
    library=sets;
    return;
   }catch(error){
    if(attempt===2)throw error;
    await new Promise(resolve=>setTimeout(resolve,300*(attempt+1)));
   }
  }
 })().finally(()=>{request=null;});
 return request;
}
export function fitWheelSet(root,id){
 if(!id||id==='stock')return;
 const donor=library?.get(id);
 if(!donor)throw Error('Wheel set not loaded: '+id);
 for(const hub of root.children){
  const {sidewaysCorner:corner,radius}=hub.userData;
  if(!corner)continue;
  const box=new Box3();
  for(const part of hub.children)if(part.userData.tire){
   part.geometry.computeBoundingBox();
   box.union(part.geometry.boundingBox);
  }
  const width=Math.min(radius*.99,Math.max(radius*.54,box.max.x-box.min.x));
  hub.clear();
  hub.userData.sidewaysSlot='wheels';
  hub.userData.sidewaysVariant=id;
  for(const source of donor){
   const mesh=source.clone();
   mesh.name=corner+'W_'+hub.children.length;
   mesh.scale.set(width,radius,radius);
   if(corner[1]==='R')mesh.rotation.y=Math.PI;
   if(mesh.userData.caliper&&corner[1]==='R')mesh.rotation.x=Math.PI;
   hub.add(mesh);
  }
 }
}
