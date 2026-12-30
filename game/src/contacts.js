import * as T from 'three';
import {MeshBVH} from '../vendor/index.js';
// The collision scene is never attached to the rendered scene. Both use the same world matrix.
export function prepareContacts(root,visual,track){
 root.applyMatrix4(visual.matrixWorld);root.updateMatrixWorld(true);
 const obstacles=[],point=new T.Vector3(),bounds=new T.Box3();
 let count=0,road=false;
 root.traverse(o=>{
  if(!o.isMesh)return;
  const name=o.name.replace(/^COLLISION_/,'');
  const surface=/^1ROAD_CONTINUOUS/.test(name);
  const kind=surface||/^1STREET/.test(name)?'ROAD':/^1(GRASS|KERB|ROAD_GUTTER|SAND|GRAVEL|DIRT)/.test(name)?'TERRAIN':'SOLID';
  o.userData.mmRole=kind;
  if(kind!=='SOLID'){
   o.material.side=T.DoubleSide;
   if(surface){bounds.expandByObject(o);road=true}
   return;
  }
  const g=o.geometry,p=g.attributes.position,idx=g.index;
  for(let i=0;i<(idx?.count??p.count);i++){
   point.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);
   obstacles.push(point.x,point.y,point.z);
  }
  count++;
 });
 const start=track.start;
 if(!road||start.x<bounds.min.x-2||start.x>bounds.max.x+2||start.y<bounds.min.z-2||start.y>bounds.max.z+2)throw Error('Collision road does not match the visual start.');
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(obstacles,3));
 const tree=obstacles.length?new MeshBVH(geometry):null;
 const axis=new T.Line3(),box=new T.Box3(),wall=new T.Vector3(),probe=new T.Vector3(),normal=new T.Vector3();
 const scale=track.physicsScale;
 track.solidCount=count;
 track.contact=(x,z,h,r)=>{
  if(!tree||!Number.isFinite(h))return null;
  axis.start.set(x,h+.18*scale,z);axis.end.set(x,h+1.35*scale,z);
  box.min.copy(axis.start);box.max.copy(axis.end);
  box.min.x-=r;box.min.z-=r;box.max.x+=r;box.max.z+=r;
  let best=null;
  tree.shapecast({
   intersectsBounds:b=>box.intersectsBox(b),
   intersectsTriangle:tri=>{
    tri.getNormal(normal);
    if(Math.abs(normal.y)>.75||Math.max(tri.a.y,tri.b.y,tri.c.y)<axis.start.y||Math.min(tri.a.y,tri.b.y,tri.c.y)>axis.end.y)return false;
    tri.closestPointToSegment(axis,wall,probe);
    const dx=x-wall.x,dz=z-wall.z,d=Math.hypot(dx,dz);
    if(d>1e-6&&d<r&&(!best||r-d>best.depth))best={depth:r-d,nx:dx/d,ny:dz/d};
    return false;
   }
  });
  return best;
 };
}
export function plantLibrary(scene,library,instances){
 const groups=new Map(),matrix=new T.Matrix4(),combined=new T.Matrix4();
 for(const v of instances){
  const key=v.id+'@'+v.chunk;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(v);
 }
 library.updateMatrixWorld(true);
 for(const items of groups.values()){
  const id=items[0].id;
  const template=library.getObjectByName(id);
  if(!template)throw Error('Missing vegetation asset '+id);
  template.traverse(o=>{
   if(!o.isMesh)return;
   const mesh=new T.InstancedMesh(o.geometry,o.material,items.length);
   mesh.name='Forest_'+id;
   mesh.userData.kind=/^tree|custom/.test(id)?'TREE':/grass/.test(id)?'GRASS':/rock/.test(id)?'ROCK':'BUSH';
   items.forEach((v,i)=>{
    matrix.makeRotationY(v.yaw).scale(new T.Vector3().setScalar(v.scale)).setPosition(...v.position);
    mesh.setMatrixAt(i,combined.multiplyMatrices(matrix,o.matrixWorld));
   });
   scene.add(mesh);
  });
 }
}
