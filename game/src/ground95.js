// World units throughout. Index only rideable triangles, never ceilings or props.
export let active=null;
export function isHarunaTrack(track){
 return /^haruna-(?:handcrafted|procedural)$/.test(track?.id||'')||
 ['e46214bb-afd0-4e67-88b5-b8a693b6d9bb','ff5cca20-3679-47a3-8877-dd10b3edb47f'].includes(track?.mapId);
}
export function looseSurfaceAt(track,x,z){
 if(!isHarunaTrack(track)||!track?.floor95)return false;
 return track.floor95.sample(x,z)?.surface==='dirt';
}
// Only Map Maker 9.5 route exports use this route-specific sampler.
 // Built-in authored GLBs also set local=true for metric registration, but
 // use the renderer's actual-mesh heightfield/BVH, not route95 metadata.
function hasRoute95(track){
 return !!track?.local && !track.builtIn && Array.isArray(track.route95) && track.route95.length>=2;
}
export function select(track){active=hasRoute95(track)?track.floor95||null:null}
export function install(root,visual,track){
 // Never reuse the previous generated map's surface on an authored track.
 active=null;
 if(track)track.floor95=null;
 if(!track?.local || track.builtIn || track.route95==null || (Array.isArray(track.route95)&&track.route95.length===0))return null;
 if(!hasRoute95(track) || !track.route95.every(p=>Array.isArray(p?.position)&&p.position.length>=3&&p.position.slice(0,3).every(Number.isFinite)&&Number.isFinite(p.width)&&p.width>0)){
  throw new Error('Invalid Map Maker 9.5 route data. Check the route metadata before exporting the map.');
 }
 // Route metadata uses source geometry units; physical metres may be calibrated.
 const G=visual.scale.x,haruna=isHarunaTrack(track),handcrafted=track.id==='haruna-handcrafted'||track.mapId==='e46214bb-afd0-4e67-88b5-b8a693b6d9bb';
 const S=track.physicsScale,C=12*S,key=(i,j)=>i+1000000*j,bins=new Map(),vergeBins=new Map(),lines=new Map();
 const index=(map,x,z,X,Z,item)=>{
  for(let i=Math.floor(x/C);i<=Math.floor(X/C);i++)
   for(let j=Math.floor(z/C);j<=Math.floor(Z/C);j++){
    let id=key(i,j),a=map.get(id);if(!a)map.set(id,a=[]);a.push(item)
   }
 };
 const path=track.route95.map(p=>({x:p.position[0]*G+visual.position.x,z:p.position[2]*G+visual.position.z,h:p.position[1]*G+visual.position.y,r:p.width*G*.5}));
 if(track.loop95)path.push(path[0]);
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,d=dx*dx+dz*dz,r=Math.max(a.r,b.r)+4*S;
  if(d>1e-9)index(lines,Math.min(a.x,b.x)-r,Math.min(a.z,b.z)-r,Math.max(a.x,b.x)+r,Math.max(a.z,b.z)+r,{a,b,dx,dz,d});
 }
 root.updateMatrixWorld(true);
 function indexMesh(o,visualVerge=false){
  if(!o.isMesh||o.isInstancedMesh)return;
  const name=o.name.replace(/^COLLISION_/,'');
  const role=/^1ROAD_(CONTINUOUS|[0-9])/.test(name)?0:/^1(STREET|ROAD_GUTTER|KERB)/.test(name)?1:/^1(GRASS|GRAVEL|SAND|DIRT)/.test(name)?2:-1;
  if(role<0||visualVerge&&role!==2)return;
  const g=o.geometry,p=g.attributes.position,id=g.index,m=o.matrixWorld.elements;
  const v=new Float32Array(3*p.count);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   for(let k=0;k<3;k++)v[i*3+k]=m[k]*x+m[4+k]*y+m[8+k]*z+m[12+k];
  }
  // The handcrafted "1GRASS_GROUND" is actually textured paving, not grass.
  const surface=haruna?(role===0?'asphalt':role===1||handcrafted&&/^1GRASS_GROUND/.test(name)?'paved':'dirt'):null;
  const mesh={v,id,role,surface};
  for(let i=0;i+2<(id?id.count:p.count);i+=3){
   const a=3*(id?id.getX(i):i),b=3*(id?id.getX(i+1):i+1),c=3*(id?id.getX(i+2):i+2);
   const x=Math.min(v[a],v[b],v[c]),X=Math.max(v[a],v[b],v[c]),z=Math.min(v[a+2],v[b+2],v[c+2]),Z=Math.max(v[a+2],v[b+2],v[c+2]);
   if(X-x<300*S&&Z-z<300*S)index(visualVerge?vergeBins:bins,x,z,X,Z,{mesh,i});
  }
 }
 root.traverse(o=>indexMesh(o));
 // Procedural Haruna dirt is a real rendered strip over the terrain collider.
 // Correct that thin visible layer only where collision terrain already
 // supports the wheel; never accept facade/vegetation/road overlays as ground.
 if(haruna&&!handcrafted&&visual!==root){
  visual.updateMatrixWorld(true);
  visual.traverse(o=>{if(/^1GRASS_VERGE_/.test(o.name||''))indexMesh(o,true)});
 }
 function sample(x,z,ref=active===api?api.ref:null){
  const cell=key(Math.floor(x/C),Math.floor(z/C));
  let best=Infinity,h=null,edge=Infinity;
  for(const {a,b,dx,dz,d} of lines.get(cell)||[]){
   const t=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/d)),dist=Math.hypot(x-a.x-t*dx,z-a.z-t*dz),y=a.h+t*(b.h-a.h);
   const cost=dist+(ref==null?0:Math.min(6*S,Math.abs(y-ref)*.8));
   if(cost<best){best=cost;h=y;edge=dist-a.r-t*(b.r-a.r)}
  }
  const inRoad=edge<=.08*S;
  let result=null,shoulder=null,shoulderCost=Infinity;best=Infinity;
  for(const {mesh:{v,id,role,surface},i} of bins.get(cell)||[]){
   if(inRoad&&role!==0&&!haruna)continue;
   const a=3*(id?id.getX(i):i),b=3*(id?id.getX(i+1):i+1),c=3*(id?id.getX(i+2):i+2);
   const u=v[b]-v[a],w=v[b+2]-v[a+2],r=v[c]-v[a],s=v[c+2]-v[a+2],det=u*s-w*r;
   if(Math.abs(det)<1e-9)continue;
   const A=((x-v[a])*s-(z-v[a+2])*r)/det,B=((z-v[a+2])*u-(x-v[a])*w)/det;
   if(A<-.00001||B<-.00001||A+B>1.00001)continue;
   const l=v[b+1]-v[a+1],m=v[c+1]-v[a+1],y=v[a+1]+A*l+B*m;
   const dx=(l*s-m*w)/det,dz=(m*u-l*r)/det,n=Math.hypot(dx,1,dz);
   if(!Number.isFinite(y)||n>2.4)continue;
   const cost=Math.abs(y-(inRoad?h:ref??h??y))+role*.15*S;
   const hit={h:y,nx:-dx/n,ny:1/n,nz:-dz/n,role,...(surface?{surface}:{})};
   // Keep the existing road selection on actual asphalt. But where metadata
   // slightly exceeds the road's triangle edge, use measured shoulder/gutter
   // instead of levitating over an invented centerline plane.
   if(haruna&&inRoad&&role!==0){
    if(cost<shoulderCost&&Math.abs(y-(ref??h??y))<4*S){shoulderCost=cost;shoulder=hit;}
    continue;
   }
   if(cost>=best||inRoad&&cost>2*S)continue;
   best=cost;result=hit;
  }
  const physical=result||shoulder;
  if(physical){
   // Only an actual collision-terrain hit can support a visible dirt verge.
   // Vertical difference is bounded, so stacked/bridge layers cannot capture it.
   if(physical.surface==='dirt'&&vergeBins.size){
    let vHit=null,delta=Infinity;
    for(const {mesh:{v,id},i} of vergeBins.get(cell)||[]){
     const a=3*(id?id.getX(i):i),b=3*(id?id.getX(i+1):i+1),c=3*(id?id.getX(i+2):i+2);
     const u=v[b]-v[a],w=v[b+2]-v[a+2],r=v[c]-v[a],s=v[c+2]-v[a+2],det=u*s-w*r;
     if(Math.abs(det)<1e-9)continue;
     const A=((x-v[a])*s-(z-v[a+2])*r)/det,B=((z-v[a+2])*u-(x-v[a])*w)/det;
     if(A<-.00001||B<-.00001||A+B>1.00001)continue;
     const l=v[b+1]-v[a+1],m=v[c+1]-v[a+1],y=v[a+1]+A*l+B*m;
     const dx=(l*s-m*w)/det,dz=(m*u-l*r)/det,n=Math.hypot(dx,1,dz),d=Math.abs(y-physical.h);
     if(!Number.isFinite(y)||n>2.4||d>.42*S||d>=delta)continue;
     delta=d;vHit={h:y,nx:-dx/n,ny:1/n,nz:-dz/n,role:2,surface:'dirt'};
    }
    if(vHit)return vHit;
   }
   return physical;
  }
  // Retain a short centerline-gap fallback only well inside the actual lane.
  // Missing shoulder ground is unsupported, not synthetic road.
  if(haruna?edge<-G*.4:edge<3*S)return {h,nx:0,ny:1,nz:0,role:3,...(haruna?{surface:'asphalt'}:{})};
  return null;
 }
 const api={sample,ref:null,last:null,recoveries:0,corrections:0};
 const start=sample(track.start.x,track.start.y,null);
 if(!start)throw Error('No supporting road at spawn. Rebuild the map.');
 api.ref=start.h;api.last={x:track.start.x,z:track.start.y,h:start.h,yaw:track.start.angle};
 track.floor95=api;active=api;return api;
}
