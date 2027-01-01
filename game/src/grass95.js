import { isHarunaTrack } from './ground95.js';

// Camera-centred, deterministic near-field vegetation. Terrain coordinates are
// visual map units, independent of the adjustable Haruna vehicle scale.
export function grassSurface(role, names) {
  if (!/^(TERRAIN|GROUND|VERGE)$/.test(role)) return false;
  if (/ground95[_ -](?:dirt|gravel|asphalt|concrete)\b/i.test(names)) return false;
  return /ground95[_ -]grass|\b1grass[_ -]|\bgrass\b|\blawn\b|grounddirtweedspatchy|pasto|grasstrs/i.test(names);
}
// Haruna's export names are misleading: 1GRASS_GROUND is textured
// concrete on the handcrafted map, while 1GRASS_t### is aerial imagery.
export function harunaVegetation(role,names){
 if(!/^(TERRAIN|GROUND|VERGE)$/.test(role))return 'none';
 if(/1GRASS_GROUND[_ ]|1ROAD_GUTTER|\bpaishui\b|ground95[_ -](?:dirt|gravel|asphalt|concrete)\b/i.test(names))return 'none';
 if(/1GRASS_t\d|\bterrain_t\d/i.test(names))return 'imagery';
 if(/1GRASS_VERGE|GroundDirtWeedsPatchy/i.test(names))return 'weed';
 return grassSurface(role,names)?'grass':'none';
}
// Read a small texture coverage map, not a second full-resolution texture.
// Aerial-photo greens permit blades; roofs, roads and bare soil do not.
export function greenCoverage(r,g,b){
 return g>r*1.025&&g>b*1.06&&g-r>=3&&g-b>=5&&g>=28;
}
function coverageSampler(THREE,map,cache){
 if(!map)return null;
 if(cache.has(map))return cache.get(map);
 let sampler=null;
 try{
  const image=map.image;if(!image)throw Error('No image');
  const cv=document.createElement('canvas');cv.width=cv.height=128;
  const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0,128,128);
  const px=c.getImageData(0,0,128,128).data,uv=new THREE.Vector2();
  map.updateMatrix();
  sampler=(u,v)=>{uv.set(u,v);map.transformUv(uv);const x=Math.min(127,Math.max(0,Math.floor(uv.x*128))),y=Math.min(127,Math.max(0,Math.floor(uv.y*128))),i=(y*128+x)*4;return greenCoverage(px[i],px[i+1],px[i+2]);};
 }catch{/* Unreadable imagery is not safely classified; skip vegetation. */}
 cache.set(map,sampler);return sampler;
}
export function triangleHeight(t,x,z){
  const u=((x-t[0])*(t[8]-t[2])-(z-t[2])*(t[6]-t[0]))/t[9];
  const v=((t[3]-t[0])*(z-t[2])-(t[5]-t[2])*(x-t[0]))/t[9];
  return u>=-1e-5&&v>=-1e-5&&u+v<=1.00001?t[1]+u*(t[4]-t[1])+v*(t[7]-t[1]):NaN;
}
function placementAt(list,x,z,tolerance){
 let grass=-Infinity,hard=-Infinity,kind='grass';
 for(const t of list){
  if(x<t[11]||x>t[12]||z<t[13]||z>t[14])continue;
  const y=triangleHeight(t,x,z);if(!Number.isFinite(y))continue;
  let candidate=t[10];
  if(candidate&&t[15]==='imagery'){
   const u=((x-t[0])*(t[8]-t[2])-(z-t[2])*(t[6]-t[0]))/t[9];
   const v=((t[3]-t[0])*(z-t[2])-(t[5]-t[2])*(x-t[0]))/t[9];
   const uv=t[16],read=t[17];
   candidate=!!(read&&uv&&read(uv[0]+u*(uv[2]-uv[0])+v*(uv[4]-uv[0]),uv[1]+u*(uv[3]-uv[1])+v*(uv[5]-uv[1])));
  }
  if(candidate){if(y>grass){grass=y;kind=t[15]||'grass';}}
  else hard=Math.max(hard,y);
 }
 return Number.isFinite(grass)&&hard<grass-tolerance?{y:grass,kind}:null;
}
export function surfaceHeight(list,x,z,tolerance){return placementAt(list,x,z,tolerance)?.y??NaN;}
const seeded=(x,z)=>{let s=Math.imul(x,73856093)^Math.imul(z,19349663);return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};};
export const GRASS_LIMITS=Object.freeze({tileMetres:8,grid:24,bladesPerClump:5,maxTiles:64,maxDrawTiles:42,maxSamplesPerFrame:192,buildMs:1.1,highNear:9,highFar:23,medNear:7,medFar:18});
export const HARUNA_GRASS_LIMITS=Object.freeze({...GRASS_LIMITS,tileMetres:6,grid:27,bladesPerClump:6,maxTiles:54,maxDrawTiles:32,maxSamplesPerFrame:176,highNear:7,highFar:20,medNear:4,medFar:13});

const key=(i,j)=>`${i},${j}`;
const hardRoles=/^(ROAD|SIDE_ROAD|SIDEWALK|FOOTPATH|CURB|KERB|GUTTER|DRIVEWAY|PARKING|BUILDING|STRUCTURE|TERRAIN|GROUND|VERGE)$/;
// Smooth coverage at the individual blade, not at the boundaries of tiles.
export function grassFade(distance,near,far,variation=0){
  const end=far-4*Math.max(0,Math.min(1,variation));
  const t=Math.max(0,Math.min(1,(distance-near)/Math.max(.01,end-near)));
  return 1-t*t*(3-2*t);
}
export function createRoadsideGrass(THREE,root,track,parent,classify=null){
  const haruna=isHarunaTrack(track),L=haruna?HARUNA_GRASS_LIMITS:GRASS_LIMITS,coverageCache=new Map();
  const fit=track.mesh?.fit;
  const S=Number(fit?.w/fit?.sizeX)||Number(root.userData?.s)||8;
  if(!Number.isFinite(S)||S<=0)throw Error('Invalid visual grass scale');
  const cell=L.tileMetres*S;
  // Multi-resolution spatial index: a huge terrain triangle goes into a coarse
  // bucket instead of allocating thousands of fine cells or being scanned for every tile.
  const levels=[],blockers=new Map();
  let grassTriangles=0,hardTriangles=0;
  function add(t){
    let level=0,size=cell;
    while((Math.floor(t[12]/size)-Math.floor(t[11]/size)+1)*(Math.floor(t[14]/size)-Math.floor(t[13]/size)+1)>16){level++;size*=4;}
    const bins=levels[level]??(levels[level]=new Map());
    for(let i=Math.floor(t[11]/size);i<=Math.floor(t[12]/size);i++)for(let j=Math.floor(t[13]/size);j<=Math.floor(t[14]/size);j++){
      const k=key(i,j);let a=bins.get(k);if(!a)bins.set(k,a=[]);a.push(t);
    }
  }
  function tileTriangles(i,j){const out=[];let divisor=1;for(let level=0;level<levels.length;level++,divisor*=4){const a=levels[level]?.get(key(Math.floor(i/divisor),Math.floor(j/divisor)));if(a)for(const t of a)if(t[11]<(i+1)*cell&&t[12]>=i*cell&&t[13]<(j+1)*cell&&t[14]>=j*cell)out.push(t);}return out;}
  root.updateMatrixWorld(true);
  const meshes=[];
  root.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||!o.visible||!o.geometry?.attributes?.position)return;
    const materials=Array.isArray(o.material)?o.material:[o.material];
    const roles=materials.map(m=>{
      const names=[o.name,m?.name||'',o.userData.terrainBlend?o.userData.surface:''].join(' '),role=classify?classify(o,names):o.userData.mmRole||'';
      // A blended map has one material for soil and meadow. Keep sparse
      // dry growth on soil, while paved surfaces still win the height test.
      const blended=o.userData.terrainBlend && role==='TERRAIN';
      const kind=haruna?harunaVegetation(role,names):grassSurface(role,names)?'grass':blended?'weed':'none';
      const coverage=kind==='imagery'?coverageSampler(THREE,m?.map,coverageCache):null;
      return {role,kind,coverage,channel:m?.map?.channel||0,grass:kind!=='none'&&(kind!=='imagery'||!!coverage),hard:hardRoles.test(role)};
    });
    if(roles.some(r=>r.grass||r.hard))meshes.push({o,roles});
  });
  // No extra geometry unless an actual grass surface is present.
  if(meshes.some(m=>m.roles.some(r=>r.grass)))for(const {o,roles} of meshes){
    const g=o.geometry,p=g.attributes.position,idx=g.index,n=idx?idx.count:p.count,m=o.matrixWorld.elements;
    const xyz=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=i*3;
      xyz[a]=m[0]*x+m[4]*y+m[8]*z+m[12];xyz[a+1]=m[1]*x+m[5]*y+m[9]*z+m[13];xyz[a+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
    }
    // Roofless buildings and vertical wall-only structures still occupy
    // a footprint, even if no horizontal roof triangle is present.
    if(roles.some(r=>/^(BUILDING|STRUCTURE)$/.test(r.role))){
      const b=new THREE.Box3().setFromObject(o),w=b.max.x-b.min.x,d=b.max.z-b.min.z;
      if(!b.isEmpty()&&w>0&&d>0&&w*d<2500*S*S){
        for(let i=Math.floor(b.min.x/cell);i<=Math.floor(b.max.x/cell);i++)for(let j=Math.floor(b.min.z/cell);j<=Math.floor(b.max.z/cell);j++){
          const k=key(i,j);let a=blockers.get(k);if(!a)blockers.set(k,a=[]);a.push(b);
        }
      }
    }
    const groups=roles.length>1&&g.groups?.length?g.groups:[{start:0,count:n,materialIndex:0}];
    for(const group of groups){
      const r=roles[group.materialIndex];if(!r||(!r.grass&&!r.hard))continue;
      for(let i=group.start;i+2<Math.min(n,group.start+group.count);i+=3){
        const a=(idx?idx.getX(i):i)*3,b=(idx?idx.getX(i+1):i+1)*3,c=(idx?idx.getX(i+2):i+2)*3;
        const ax=xyz[a],ay=xyz[a+1],az=xyz[a+2],bx=xyz[b],by=xyz[b+1],bz=xyz[b+2],cx=xyz[c],cy=xyz[c+1],cz=xyz[c+2];
        const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az,det=ux*vz-uz*vx;
        if(!Number.isFinite(det)||Math.abs(det)<1e-6)continue;
        if(r.grass&&Math.abs(det)<Math.hypot(uy*vz-uz*vy,ux*vy-uy*vx))continue;
        const ua=r.channel?g.attributes['uv'+r.channel]:g.attributes.uv;
        let uv=null;
        if(r.kind==='imagery'&&r.coverage&&ua)uv=[ua.getX(a/3),ua.getY(a/3),ua.getX(b/3),ua.getY(b/3),ua.getX(c/3),ua.getY(c/3)];
        add([ax,ay,az,bx,by,bz,cx,cy,cz,det,r.grass,Math.min(ax,bx,cx),Math.max(ax,bx,cx),Math.min(az,bz,cz),Math.max(az,bz,cz),r.kind,uv,r.coverage]);
        if(r.grass)grassTriangles++;else hardTriangles++;
      }
    }
  }
  const group=new THREE.Group();group.name='SIDEWAYS_RUNTIME_GRASS';parent.add(group);
  const p=[],colors=[],indices=[];
  if(haruna){
    // Six narrow, individually arced leaves anchored across a small tuft.
    // The old broad flat pair read as pointed wedges or triangular stakes.
    const random=seeded(73,29),base=new THREE.Color('#414a29'),mid=new THREE.Color('#6d7941'),tip=new THREE.Color('#9eaa65');
    for(let blade=0;blade<L.bladesPerClump;blade++){
      const a=blade*2.39996+(random()-.5)*.5,sx=Math.cos(a),sz=Math.sin(a),nx=-sz,nz=sx,
        h=.075+random()*.105,w=.0035+random()*.0048,bend=.025+random()*.075,root=.006+random()*.032;
      const n=p.length/3,tint=.84+random()*.24;
      for(let t of [0,.28,.58,.82]){
        const width=w*(1-.64*t),offset=root+bend*t*t;
        const y=h*t*(1-.14*t*t),c=base.clone().lerp(mid,Math.min(1,t*2)).lerp(tip,t*t*.8).multiplyScalar(tint);
        for(let side of [-1,1]){
          p.push(sx*offset+nx*width*side,y,sz*offset+nz*width*side);colors.push(c.r,c.g,c.b);
        }
      }
      const c=tip.clone().multiplyScalar(tint);p.push(sx*(root+bend),h*.86,sz*(root+bend));colors.push(c.r,c.g,c.b);
      for(let j=0;j<3;j++){const i=n+j*2;indices.push(i,i+1,i+2,i+1,i+3,i+2);}
      indices.push(n+6,n+7,n+8);
    }
  }else{
    const base=new THREE.Color('#38391a'),tip=new THREE.Color('#afac62');
    for(let blade=0;blade<L.bladesPerClump;blade++){
      const a=blade*2.4,dx=Math.cos(a),dz=Math.sin(a),h=.11+.026*(blade%4),w=.010+.002*(blade%3);
      const n=p.length/3;
      for(const [u,t] of [[-1,0],[1,0],[-.58,.54],[.58,.54],[0,1]]){
        const offset=u*w,c=base.clone().lerp(tip,t),bend=.018+.084*t*t;
        p.push(dx*offset-dz*bend,h*t,dz*offset+dx*bend);colors.push(c.r,c.g,c.b);
      }
      indices.push(n,n+1,n+2,n+1,n+3,n+2,n+2,n+3,n+4);
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
  const geoMed=haruna?new THREE.BufferGeometry():geo;
  if(haruna){
    // Medium retains the same anchored tuft and arc geometry, but half the
    // leaves. No oversized cardboard proxies on slower hardware.
    geoMed.setAttribute('position',new THREE.Float32BufferAttribute(p.slice(0,3*9*3),3));
    geoMed.setAttribute('color',new THREE.Float32BufferAttribute(colors.slice(0,3*9*3),3));
    geoMed.setIndex(indices.slice(0,3*7*3));geoMed.computeVertexNormals();
  }
  const template=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.95,metalness:0});
  const focus={value:new THREE.Vector3()},clock={value:0},range={value:new THREE.Vector2(L.highNear,L.highFar)},units={value:S};
  function material(birthTime){
    const mat=template.clone(),birth={value:birthTime};
    mat.customProgramCacheKey=()=>haruna?'sideways-haruna-fine-grass-v3':'sideways-grass-camera-lod-v2';
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{uGrassFocus:focus,uGrassTime:clock,uGrassRange:range,uGrassUnits:units,uGrassBirth:birth});
      shader.vertexShader=`uniform vec3 uGrassFocus;uniform vec2 uGrassRange;uniform float uGrassTime;uniform float uGrassUnits;uniform float uGrassBirth;\n`+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
 vec3 rootPos=(modelMatrix*instanceMatrix[3]).xyz;
 float d=length(rootPos-uGrassFocus)/uGrassUnits;
 float variation=fract(dot(rootPos.xz/uGrassUnits,vec2(.367,.731)));
 float fade=1.-smoothstep(uGrassRange.x,max(uGrassRange.x+.01,uGrassRange.y-4.*variation),d);
 fade*=smoothstep(0.,.55,uGrassTime-uGrassBirth);
 float h=clamp(position.y/.18,0.,1.);
 transformed.x+=sin(dot(rootPos.xz/uGrassUnits,vec2(.16,.24))+uGrassTime*1.7)*.025*h*h;
 transformed*=fade;
#endif`);
    };
    return mat;
  }
  const tiles=new Map(),dummy=new THREE.Object3D(),tint=new THREE.Color();
  let job=null,queue=[],lastRefresh=-Infinity,lastQuality='',residentClumps=0,drawClumps=0,drawTiles=0,workSamples=0,buildMs=0;
  const distToTile=(i,j,x,z)=>Math.hypot(Math.max(i*cell-x,0,x-(i+1)*cell),Math.max(j*cell-z,0,z-(j+1)*cell))/S;
  function drop(k,t){if(t.mesh){residentClumps-=t.mesh.count;group.remove(t.mesh);t.mesh.dispose();t.mesh.material.dispose();}tiles.delete(k);}
  function clear(){for(const [k,t] of tiles)drop(k,t);job=null;queue=[];drawClumps=drawTiles=0;}
  function refresh(x,z,far,time){
    const i=Math.floor(x/cell),j=Math.floor(z/cell),r=Math.ceil((far+L.tileMetres)/L.tileMetres)+1;
    const candidates=[];
    for(let a=i-r;a<=i+r;a++)for(let b=j-r;b<=j+r;b++){
      const d=distToTile(a,b,x,z);if(d<=far+L.tileMetres)candidates.push({i:a,j:b,k:key(a,b),d,center:Math.hypot((a+.5)*cell-x,(b+.5)*cell-z)});
    }
    candidates.sort((a,b)=>a.d-b.d||a.center-b.center);
    const wanted=candidates.slice(0,L.maxTiles),keep=new Set(wanted.map(c=>c.k));
    for(const [k,t] of tiles)if(!keep.has(k))drop(k,t);
    if(job&&!keep.has(job.k))job=null;
    queue=wanted.filter(c=>!tiles.has(c.k)&&c.k!==job?.k);
    lastRefresh=time;
    // Fade is evaluated on each blade. Visibility is only removed after all
    // blades in that tile have reached zero. High aerial cameras skip detail.
    const visible=[];
    for(const t of tiles.values())if(t.mesh){
      const dx=Math.max(t.i*cell-x,0,x-(t.i+1)*cell),dz=Math.max(t.j*cell-z,0,z-(t.j+1)*cell),dy=Math.max(t.yMin-focus.value.y,0,focus.value.y-t.yMax);
      const d=Math.hypot(dx,dy,dz)/S;t.mesh.visible=false;if(d<far)visible.push({t,d});
    }
    visible.sort((a,b)=>a.d-b.d);drawClumps=drawTiles=0;
    // With the 28 m radius this cap is normally not reached (roughly 35 tiles).
    for(const {t} of visible.slice(0,L.maxDrawTiles)){t.mesh.visible=true;drawClumps+=t.mesh.count;drawTiles++;}
  }
  function next(){
    while(queue.length){
      const c=queue.shift();if(tiles.has(c.k))continue;
      const all=tileTriangles(c.i,c.j);
      if(!all.some(t=>t[10])){tiles.set(c.k,{...c,mesh:null});continue;}
      return {...c,all,blocked:blockers.get(c.k)||[],rng:seeded(c.i,c.j),cursor:0,placements:[],yMin:Infinity,yMax:-Infinity};
    }
    return null;
  }
  function finish(t,time){
    const a=t.placements;
    if(!a.length){tiles.set(t.k,{i:t.i,j:t.j,mesh:null});return;}
    const mesh=new THREE.InstancedMesh(haruna&&lastQuality==='med'?geoMed:geo,material(time),a.length);mesh.name='Grass clumps';mesh.receiveShadow=true;mesh.castShadow=false;
    for(let n=0;n<a.length;n++){
      const [x,y,z,h,yaw,w,c]=a[n];dummy.position.set(x,y+.006*S,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(w*S,h*S,w*S);dummy.updateMatrix();mesh.setMatrixAt(n,dummy.matrix);tint.setRGB(c,c,Math.min(1,c*1.035));mesh.setColorAt(n,tint);
    }
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();if(mesh.boundingSphere)mesh.boundingSphere.radius+=.12*S;
    mesh.visible=false;group.add(mesh);tiles.set(t.k,{i:t.i,j:t.j,mesh,yMin:t.yMin,yMax:t.yMax+.32*S});residentClumps+=mesh.count;
  }
  return {
    update(x,z,time,q,y=0,warm=false){
      if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(y)||!Number.isFinite(time))return;
      focus.value.set(x,y,z);clock.value=time;
      if(q!=='high'&&q!=='med'||!grassTriangles){if(tiles.size||job)clear();lastQuality=q;return;}
      const near=q==='high'?L.highNear:L.medNear,far=q==='high'?L.highFar:L.medFar;
      range.value.set(near,far);
      if(haruna&&lastQuality&&lastQuality!==q){clear();lastRefresh=-Infinity;}
      if(lastQuality!==q||time<lastRefresh||time-lastRefresh>=.08){lastQuality=q;refresh(x,z,far,time);}
      // A maximum sample count AND a wall-clock budget, spread over frames.
      // The only unbudgeted operation is uploading one completed small tile.
      const start=performance.now();workSamples=0;
      if(!job)job=next();
      if(job){const t=job,N=L.grid;
        while(t.cursor<N*N&&(warm||workSamples<L.maxSamplesPerFrame)&&(warm||workSamples===0||performance.now()-start<L.buildMs)){
          const n=t.cursor++,a=Math.floor(n/N),b=n%N,r=t.rng;
          const x=(t.i+(a+r())/N)*cell,z=(t.j+(b+r())/N)*cell;workSamples++;
          const patch=.5+.5*Math.sin(x/S*.32+Math.sin(z/S*.2)*1.2)*Math.cos(z/S*.29);
          const keep=r(),h=(.6+r()*.7)*(.8+.4*patch),yaw=r()*Math.PI*2,w=.75+r()*.45,c=.82+r()*.18;
          if(keep>.72+.28*patch)continue;
          if(t.blocked.some(b=>x>=b.min.x&&x<=b.max.x&&z>=b.min.z&&z<=b.max.z))continue;
          const placement=placementAt(t.all,x,z,.025*S);if(!placement)continue;
          const y=placement.y,d=track.edge?track.edge(x,z)/S:Infinity;
          // Physical road stays bare. Weeds break up the OUTER dirt edge
          // in occasional uneven tufts rather than a uniform grassy verge.
          if(d<.14)continue;
          const weed=placement.kind==='weed';
          if(weed&&!haruna && keep>.28+.62*patch)continue;
          if(weed&&haruna&&(d<.52||keep>(.045+.14*patch)*Math.min(1,(d-.52)/.7)))continue;
          t.placements.push([x,y,z,h*(weed&&haruna?.63:1),yaw,w*(weed&&haruna?.74:1),c*(weed?.91:1)]);t.yMin=Math.min(t.yMin,y);t.yMax=Math.max(t.yMax,y);
        }
        if(t.cursor===N*N){finish(t,warm?time-.6:time);job=null;lastRefresh=-Infinity;}
      }
      buildMs=performance.now()-start;
    },
    // Camera cuts during offline trailer render must not capture the
    // asynchronous tile warm-up / birth fade. Build the bounded camera
    // neighbourhood before the first encoded frame, at the replay time.
    prepare(x,z,time,q,y=0){
      if(q!=='high'&&q!=='med'||!grassTriangles)return this.update(x,z,time,q,y);
      clear();lastRefresh=-Infinity;
      for(let i=0;i<L.maxTiles+2;i++){
        this.update(x,z,time,q,y,true);
        if(!job&&!queue.length)break;
      }
      this.update(x,z,time,q,y,true);
    },
    withoutDetail(fn){const visible=group.visible;group.visible=false;try{return fn();}finally{group.visible=visible;}},
    dispose(){clear();parent.remove(group);geo.dispose();if(geoMed!==geo)geoMed.dispose();template.dispose();levels.length=0;blockers.clear();},
    stats:()=>({grassTriangles,hardTriangles,blades:drawClumps*(haruna&&lastQuality==='med'?3:L.bladesPerClump),residentBlades:residentClumps*(haruna&&lastQuality==='med'?3:L.bladesPerClump),triangles:drawClumps*(haruna&&lastQuality==='med'?21:indices.length/3),tiles:tiles.size,drawTiles,queued:queue.length+(job?1:0),workSamples,buildMs,scale:S})
  };
}

// Surface finish pass only for Haruna's authored ground and dirt. Keep the
// source albedo/normal detail and remove specular/metal paint from pavement.
// A filtered, bounded world-scale grain gives satellite-ground pixels a
// readable aggregate at tyre level without changing the long-distance map.
export function harunaTerrainMaterial(THREE,source,role,names,scale){
 if(!source||!source.isMeshStandardMaterial||!/^(TERRAIN|VERGE|GROUND)$/.test(role))return source;
 const m=source.clone(),kind=harunaVegetation(role,names);
 m.metalness=0;
 m.roughness=.94;
 m.envMapIntensity=.25;
 if(kind==='none'||/1ROAD_GUTTER/.test(names))m.roughnessMap=null;
 const previous=m.onBeforeCompile;
 m.customProgramCacheKey=()=> 'haruna-dry-ground-v1-'+kind;
 m.onBeforeCompile=(shader,renderer)=>{
  previous.call(m,shader,renderer);
  shader.uniforms.uHarunaScale={value:Math.max(.001,scale)};
  shader.vertexShader='varying vec3 vHarunaGroundWorld;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
    vHarunaGroundWorld=(modelMatrix*vec4(transformed,1.0)).xyz;`);
  shader.fragmentShader=`uniform float uHarunaScale;
varying vec3 vHarunaGroundWorld;
float hgHash(vec2 p){return fract(sin(dot(p,vec2(41.7,289.1)))*43758.5453);}
float hgNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hgHash(i),hgHash(i+vec2(1.,0.)),f.x),mix(hgHash(i+vec2(0.,1.)),hgHash(i+vec2(1.,1.)),f.x),f.y);}
float hgBand(vec2 p,float frequency){vec2 q=p*frequency;float fade=1.-smoothstep(.35,1.0,max(length(dFdx(q)),length(dFdy(q))));return (hgNoise(q)-.5)*fade;}
`+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 hg=vHarunaGroundWorld.xz/uHarunaScale;
    float close=1.-smoothstep(12.,40.,length(cameraPosition-vHarunaGroundWorld)/uHarunaScale);
    float detail=hgBand(hg,11.)*.12+hgBand(hg,29.)*.10+hgBand(hg,72.)*.035;
    diffuseColor.rgb*=1.0+close*detail;`);
 };
 m.needsUpdate=true;return m;
}
