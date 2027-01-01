import {wheelSurface,addBrakes} from './wheelSurface.js';
import {Box3,Group,Mesh,Vector3,Quaternion,BufferGeometry,BufferAttribute} from 'https://esm.sh/three@0.187.0';
import {axles} from './axles.js';

// Several exports combine all four tires and bodywork in one primitive.
// Partition connected triangles, never slicing a spoke or a body panel.
function partition(g,hubs){
 const p=g.attributes.position, idx=g.index?.array||Uint32Array.from({length:p.count},(_,i)=>i);
 const parent=Int32Array.from({length:p.count},(_,i)=>i);
 function root(i){
  while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}
  return i;
 }
 for(let i=0;i<idx.length;i+=3){
  const a=root(idx[i]);
  parent[root(idx[i+1])]=a;
  parent[root(idx[i+2])]=a;
 }
 const labels=new Map(),v=new Vector3();
 for(let i=0;i<p.count;i++){
  const key=root(i);
  if(labels.get(key)===-1)continue;
  v.fromBufferAttribute(p,i);
  const k=(v.z>0?2:0)+(v.x>0?1:0);
  const {center,axis,r}=hubs[k];
  v.sub(center);
  const depth=v.dot(axis);
  const inside=Math.abs(depth)<r*.66 && v.lengthSq()-depth*depth<(r*1.035)**2;
  labels.set(key,inside && (labels.get(key)??k)===k?k:-1);
 }
 const parts=new Map();
 for(let i=0;i<idx.length;i+=3){
  const k=labels.get(root(idx[i]));
  if(!parts.has(k))parts.set(k,[]);
  parts.get(k).push(idx[i],idx[i+1],idx[i+2]);
 }
 return parts;
}
function subset(g,indices){
 const ids=[...new Set(indices)],map=new Map(ids.map((id,i)=>[id,i]));
 const result=new BufferGeometry();
 result.setIndex(indices.map(i=>map.get(i)));
 for(const [key,a] of Object.entries(g.attributes)){
  const dst=new BufferAttribute(new a.array.constructor(ids.length*a.itemSize),a.itemSize,a.normalized);
  ids.forEach((id,i)=>dst.copyAt(i,a,id));
  result.setAttribute(key,dst);
 }
 return result;
}
// These chassis pieces extend inside the rim cylinder. Never rotate them
// with the wheel, even when their triangles are entirely inside the arch.
const fixedBody={
 ae86:/^(Seatbelt|Trim2)$/,crown:/^(s210|Metallic_1)$/,bmw850:/^BMW8E31_(Sus|Color)$/,
 s13:/^Secondary_Body_Paint$/,shelby:/^fordphong3SG1$/,mk4:/SHADOW/i
};
const loadedTires=new Set(['ct5','c6','viper','gt18','chaser']);
function identifyWheelPart(mesh,r){
 const mat=mesh.material.name;
 mesh.userData.caliper=/cal+ip|^Zphong1$|^FCMAT_Tire_Brake|^cMAT_Tire_Brake|^TOYOTA_SUPRA_BRAKES|^Logo_Plane$/i.test(mat);
 const p=mesh.geometry.attributes.position;
 let outer=0;
 for(let j=0;j<p.count;j++)outer=Math.max(outer,Math.hypot(p.getY(j),p.getZ(j)));
 if(outer<r*.9)return;
 mesh.userData.tire=true;
}
// A few models have a flattened contact patch baked into the tire. Measure
// the undistorted tread across its width, then restore that profile at the
// bottom. Separate tire sections share one profile, preserving the shoulders.
function restoreTread(group,r){
 const tire=group.children.filter(m=>m.userData.tire);
 const profile=new Float32Array(129);
 const bin=x=>Math.round(64+80*x/r);
 for(const m of tire){
  const p=m.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   if(p.getY(i)<0)continue;
   const j=bin(p.getX(i));
   profile[j]=Math.max(profile[j],Math.hypot(p.getY(i),p.getZ(i)));
  }
 }
 for(const m of tire){
  const g=m.geometry,p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),d=Math.hypot(y,z);
   // A baked bulge can extend beyond the unloaded radius too.
   if(d>r*1.002){
    const k=r*1.002/d;
    p.setXYZ(i,x,y*k,z*k);
    continue;
   }
   if(y>-.76*r||d<.90*r)continue;
   const j=bin(x);
   const tread=Math.min(r*1.002,Math.max(profile[j],profile[j-1],profile[j+1]));
   if(tread<=d)continue;
   const t=Math.min(1,(-y/r-.76)/.11);
   const k=1+(tread/d-1)*t*t*(3-2*t);
   p.setXYZ(i,x,y*k,z*k);
  }
  g.computeBoundingBox();g.computeBoundingSphere();
 }
}
const bodyMaterials={ae86:'Primary',s14:'S14phong2SG1',chaser:'Meshesdoor1Mtl',crown:'Metallic',m3e46:'M305'};
export function prepareCar(gltf,id){
 const [sign,measurements]=axles[id], scene=gltf.scene;
 scene.updateMatrixWorld(true);
 const bounds=new Box3().setFromObject(scene,true),origin=bounds.getCenter(new Vector3());
 origin.y=bounds.min.y;
 const scale=200/(bounds.max.z-bounds.min.z);
 const car=new Group();
 car.userData={sidewaysCar:id,sidewaysCatalog:2};
 const hubs=measurements.map(([x,y,z,a,b,r])=>{
  const group=new Group(),center=new Vector3(x,y,z),axis=new Vector3(1,a,b).normalize();
  group.userData.sidewaysCorner=(sign*z>0?'F':'R')+(sign*x>0?'L':'R');
  group.userData.radius=r;
  group.position.set(sign*x,r,sign*z);
  car.add(group);
  return {group,center,axis,r};
 });
 scene.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry.clone().applyMatrix4(o.matrixWorld).translate(-origin.x,-origin.y,-origin.z).scale(scale,scale,scale);
  if(o.matrixWorld.determinant()<0){
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
   const a=g.index.array;
   for(let i=0;i<a.length;i+=3)[a[i],a[i+2]]=[a[i+2],a[i]];
  }
  const fixed=fixedBody[id]?.test(o.material.name)||/_Chassis_Max/.test(o.material.name);
  const parts=fixed?[[-1,null]]:partition(g,hubs);
  for(const [k,indices] of parts){
   const geo=fixed||parts.size===1?g:subset(g,indices);
   const mesh=new Mesh(geo,o.material);
   if(k<0){
    mesh.name='Body_'+o.name;
    mesh.userData.sidewaysPaintable=bodyMaterials[id]===o.material.name || /paint|body.?colou?r|carros|bodypaint/i.test(o.material.name);
    car.add(mesh);
   }else{
    const {group,center,axis}=hubs[k];
    geo.translate(-center.x,-center.y,-center.z);
    geo.applyQuaternion(new Quaternion().setFromUnitVectors(axis,new Vector3(1,0,0)));
    mesh.name=group.userData.sidewaysCorner+'W_'+group.children.length;
    identifyWheelPart(mesh,hubs[k].r);
    group.add(mesh);
   }
   if(sign<0)geo.rotateY(Math.PI);
  }
 });
 for(const {group,r} of hubs){
  if(!group.children.some(m=>m.userData.tire))throw Error('Missing tire on '+id);
  if(loadedTires.has(id))restoreTread(group,r);
  const bounds=new Box3();
  for(const m of group.children)if(m.userData.tire){
   m.geometry.computeBoundingBox();bounds.union(m.geometry.boundingBox);
  }
  for(const m of group.children)wheelSurface(m,r,Math.max(.45*r,bounds.max.x-bounds.min.x));
 }
 batch(car);
 for(const {group,r} of hubs){
  batch(group);
  if(['s13','chaser','crown','s197'].includes(id)){
   const hardware=[];
   addBrakes(hardware,'stock');
   for(const m of hardware){
    m.name=group.userData.sidewaysCorner+'W_'+group.children.length;
    m.scale.set(.73*r,r,r);
    if(group.userData.sidewaysCorner[1]==='R')m.rotation.y=Math.PI;
    if(m.userData.caliper&&group.userData.sidewaysCorner[1]==='R')m.rotation.x=Math.PI;
    group.add(m);
   }
  }
 }
 gltf.scenes=[car];
 gltf.scene=car;
 return gltf;
}

// All positions have been baked into car or hub coordinates by this point.
// Merge only opaque parts with identical attributes, material and motion.
function batch(group){
 const buckets=new Map();
 for(const mesh of group.children){
  if(!mesh.isMesh || mesh.material.transparent || mesh.material.transmission)continue;
  const g=mesh.geometry;
  if(!g.index || g.groups.length)continue;
  const attrs=Object.entries(g.attributes);
  if(attrs.some(([,a])=>a.isInterleavedBufferAttribute))continue;
  const key=[mesh.material.uuid,mesh.userData.sidewaysPaintable,mesh.userData.tire,mesh.userData.caliper,
   ...attrs.map(([k,a])=>k+a.array.constructor.name+a.itemSize+a.normalized)].join('/');
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(mesh);
 }
 for(const parts of buckets.values()){
  if(parts.length===1)continue;
  const first=parts[0],g=new BufferGeometry();
  const vertices=parts.reduce((s,p)=>s+p.geometry.attributes.position.count,0);
  const count=parts.reduce((s,p)=>s+p.geometry.index.count,0);
  const idx=vertices>65534 ? new Uint32Array(count):new Uint16Array(count);
  for(const [k,a] of Object.entries(first.geometry.attributes)){
   const array=new a.array.constructor(vertices*a.itemSize);
   let offset=0;
   for(const part of parts){
    const src=part.geometry.attributes[k].array;
    array.set(src,offset);offset+=src.length;
   }
   g.setAttribute(k,new BufferAttribute(array,a.itemSize,a.normalized));
  }
  let v=0,i=0;
  for(const part of parts){
   for(const j of part.geometry.index.array)idx[i++]=j+v;
   v+=part.geometry.attributes.position.count;
   if(part!==first)group.remove(part);
  }
  g.setIndex(new BufferAttribute(idx,1));
  first.geometry=g;
 }
}
