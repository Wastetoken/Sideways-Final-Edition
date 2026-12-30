import * as T from './vendor/engine.js';

const FILES={
  yokohama:'Yokohama-Banner.glb',motul:'Motul-Banner.glb',
  left:'Left-Chevron-Sign.glb',right:'Right-Chevron-Sign.glb',
  barrier:'Barrier.glb',cone:'Slim-Barrier.glb'
};
const HEIGHT={yokohama:8.5,motul:8,left:4.2,right:4.2,barrier:1.05,cone:.9};
const BANNERS_PER_SIDE=4,BANNER_SPACING=3.6;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

function normalizeModel(root,unreflect=false,singleSided=false,rotateFront=false){
  root.updateMatrixWorld(true);const parts=[];let box=new T.Box3();
  root.traverse(o=>{if(!o.isMesh)return;const g=singleSided&&o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),matrix=o.matrixWorld.clone();if(unreflect){const position=new T.Vector3(),quaternion=new T.Quaternion(),scale=new T.Vector3();matrix.decompose(position,quaternion,scale);scale.set(Math.abs(scale.x),Math.abs(scale.y),Math.abs(scale.z));matrix.compose(position,quaternion,scale);}const flip=matrix.determinant()<0;g.applyMatrix4(matrix);if(singleSided){const position=g.attributes.position,uv=g.attributes.uv,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3();for(let i=0;i<position.count;i+=3){a.fromBufferAttribute(position,i);b.fromBufferAttribute(position,i+1);c.fromBufferAttribute(position,i+2);ab.subVectors(b,a);ac.subVectors(c,a);const area=ab.clone().cross(ac).length()*.5,normal=ab.cross(ac).normalize();if(normal.z<-.8&&area>.4&&area<2)for(let j=0;j<3;j++)uv.setXY(i+j,.38,.09);}uv.needsUpdate=true;}if(flip){if(g.index){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i+1];a[i+1]=a[i+2];a[i+2]=t;}g.index.needsUpdate=true;}else for(const attribute of Object.values(g.attributes)){const a=attribute.array,n=attribute.itemSize;for(let i=0;i<attribute.count;i+=3)for(let k=0;k<n;k++){const x=(i+1)*n+k,y=(i+2)*n+k,t=a[x];a[x]=a[y];a[y]=t;}attribute.needsUpdate=true;}}if(rotateFront)g.rotateY(Math.PI);g.computeBoundingBox();box.union(g.boundingBox);parts.push({g,m:o.material});});
  if(!parts.length||box.isEmpty())throw Error('Track prop has no mesh geometry');
  const center=box.getCenter(new T.Vector3()),minY=box.min.y,size=box.getSize(new T.Vector3());
  for(const part of parts){part.g.translate(-center.x,-minY,-center.z);part.g.computeBoundingBox();part.g.computeBoundingSphere();const materials=Array.isArray(part.m)?part.m:[part.m];for(const m of materials){if(singleSided)m.side=T.FrontSide;if(m.transparent&&m.map){m.alphaTest=Math.max(m.alphaTest,.25);m.transparent=false;m.depthWrite=true;}}}
  return{parts,size};
}

export async function loadTrackAssets(loader,base='assets/track/'){
  // The reflected left-sign hierarchy authors its print on -Z; rotate that
  // supplied mesh so both chevron families expose their print on canonical +Z.
  const entries=await Promise.all(Object.entries(FILES).map(async([key,file])=>{let error;for(let attempt=0;attempt<2;attempt++){try{const gltf=await loader.loadAsync(base+file);return[key,normalizeModel(gltf.scene,key==='yokohama',key==='left'||key==='right',key==='left')];}catch(e){error=e;}}throw Error('Required track prop '+file+' failed to load: '+(error?.message||error));}));
  const models=Object.fromEntries(entries);
  const barrierSize=models.barrier.size,coneSize=models.cone.size;
  const barrierCollider=new T.BoxGeometry(barrierSize.x,barrierSize.y,Math.max(.22,barrierSize.z));barrierCollider.translate(0,barrierSize.y/2,0);
  const coneCollider=new T.CylinderGeometry(coneSize.x*.16,coneSize.x*.5,coneSize.y,8,1,false);coneCollider.translate(0,coneSize.y/2,0);
  return{models,colliders:{barrier:barrierCollider,cone:coneCollider}};
}

// Optional race decoration only. No inferred traffic regulation.
export async function chevrons(p,r,s){
 if(!r.stats.race||r.plan.crossings.length||!r.plan.corners.length)return;
 const draco=new T.DRACOLoader().setDecoderPath('./draco/');
 try {
  const {models}=await loadTrackAssets(new T.GLTFLoader().setDRACOLoader(draco));
  const samples=r.plan.samples,placed=[];
  for(const bend of r.plan.corners){
   if(Math.abs(bend.turn)<1.15||bend.peak<.012)continue;
   const j=samples.findIndex(q=>q.s>=bend.s);
   if(j<4)continue;
   const q=samples[j],prev=samples[Math.max(0,j-10)];
   if(q.structure||q.width>12)continue;
   // Heading increases to the left when measured from positive Z toward X.
   const side=-bend.sign,offset=side*(q.width/2+3.5);
   const x=q.pos[0]+q.left[0]*offset,y=q.pos[1]+q.left[1]*offset;
   const ground=r.ground(x,y);
   if(!ground||ground.edge<2.5||ground.slope>30||placed.some(a=>Math.hypot(x-a[0],y-a[1])<20))continue;
   placed.push([x,y]);
   const model=bend.sign>0?models.left:models.right;
   for(const part of model.parts){
    const mesh=new T.Mesh(part.g,part.m);
    mesh.name='RaceChevron_'+j;mesh.userData={kind:'SIGN',collision:false};
    mesh.scale.setScalar(2.5/model.size.y);
    mesh.rotation.y=Math.atan2(prev.pos[0]-x,y-prev.pos[1]);
    mesh.position.set(x,ground.height,-y);p.visual.add(mesh);
   }
  }
  r.stats.race.chevrons=placed.length;
 }finally{draco.dispose()}
}
