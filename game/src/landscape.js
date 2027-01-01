// Work entirely in Map Maker metres, before the game registers the scene.
const key=(x,z)=>x*1000003+z;
const cell=(x,z,s)=>key(Math.floor(x/s),Math.floor(z/s));
function corridor(points) {
  const bins=new Map(),region=new Set();
  // Signed curvature in plan space. Sample a chord on either side of
  // each point so a single GPS kink cannot paint a hard band.
  const bend=points.map(({position:[x,,z]},i)=>{
    const [u,,v]=points[Math.max(0,i-3)].position;
    const [a,,b]=points[Math.min(points.length-1,i+3)].position;
    const cross=(x-u)*(b-z)-(z-v)*(a-x);
    const norm=Math.hypot(x-u,z-v)*Math.hypot(a-x,b-z)*Math.hypot(a-u,b-v);
    return Math.max(-1,Math.min(1,76*cross/Math.max(1,norm)));
  });
  let length=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],[x,,z]=a.position,[u,,v]=b.position;
    const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
    if(!len)continue;
    length+=len;
    const r=Math.max(a.width,b.width)/2+29;
    const seg={x,z,dx,dz,len,s:length-len,curve:bend[i-1],change:bend[i]-bend[i-1],w:a.width,dw:b.width-a.width};
    for(let j=Math.floor((Math.min(x,u)-r)/32);j<=Math.floor((Math.max(x,u)+r)/32);j++)
      for(let k=Math.floor((Math.min(z,v)-r)/32);k<=Math.floor((Math.max(z,v)+r)/32);k++){
        const id=key(j,k);
        if(!bins.has(id))bins.set(id,[]);
        bins.get(id).push(seg);
      }
    region.add(cell(x,z,128));
  }
  const bounds=new Set();
  for(const id of region)for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)
    if(i*i+j*j<=21)bounds.add(id+key(i,j));
  function closest(x,z){
    const list=bins.get(cell(x,z,32));
    if(!list)return null;
    let d2=Infinity,side,width,station,curve;
    for(const s of list){
      const px=x-s.x,pz=z-s.z;
      const t=Math.max(0,Math.min(1,(px*s.dx+pz*s.dz)/(s.len*s.len)));
      const dist=(px-t*s.dx)**2+(pz-t*s.dz)**2;
      if(dist>=d2)continue;
      station=s.s+t*s.len;curve=s.curve+t*s.change;d2=dist;side=(px*s.dz-pz*s.dx)/s.len;width=(s.w+s.dw*t)/2;
    }
    return {edge:Math.sqrt(d2)-width,side,width,station,curve};
  }
  return {length,closest,bounds};
}

// Interpolate signed offset across the road. Using absolute distances at the
// vertices would make the centre indistinguishable from either shoulder.
function roadCoordinates(T,g,route) {
  const p=g.attributes.position,a=new Float32Array(4*p.count);
  for(let i=0;i<p.count;i++){
    const q=route.closest(p.getX(i),p.getZ(i));
    a[4*i]=q?.side??0;a[4*i+1]=q?.width??4;
    a[4*i+2]=q?.station??0;a[4*i+3]=q?.curve??0;
  }
  g.setAttribute('roadSection',new T.BufferAttribute(a,4));
}

const finished=new WeakSet();
export function finishRoad(mat,shoulder=false) {
  if(finished.has(mat))return;
  finished.add(mat);
  const previous=mat.onBeforeCompile,cache=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>cache+(shoulder?'-verge-2':'-road-wear-3');
  mat.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    shader.vertexShader='attribute vec4 roadSection; varying vec4 wear; varying vec2 routeWear;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nwear=vec4(position.xz,roadSection.xy);routeWear=roadSection.zw;');
    shader.fragmentShader='varying vec4 wear; varying vec2 routeWear;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 st=wear.xy;
      float patches=texture2D(map,mat2(.025,.016,-.016,.025)*st).g;
      float grit=texture2D(map,st*.48).r;
      float sRoad=routeWear.x;
      float bend=routeWear.y;
      float apex=wear.z+bend*min(1.2,wear.w*.28);
      float offsetM=abs(wear.z)+.08*sin(dot(st,vec2(.31,.19)))+.12*(patches-.25);
      float edgeM=wear.w-offsetM;
      float rubber=abs(abs(abs(apex)+.075*sin(.23*sRoad)-wear.w*.5)-.81);
      float polished=(1.-smoothstep(.045,.53,rubber))*(1.-smoothstep(.18,1.25,fwidth(offsetM)));
      float gravel=1.-smoothstep(-.22,.82,edgeM+.64*(grit-.25));
      diffuseColor.rgb*=clamp(.82+patches*.65+grit*.32,.73,1.32);
      // Broad rubber deposits plus narrower wheel paths. Fade the fine
      // streaks with footprint size to keep distant asphalt stable.
      float streaks=sin(23.*offsetM+3.*patches)*.5+.5;
      float lineFade=1.-smoothstep(.02,.16,fwidth(offsetM));
      diffuseColor.rgb*=1.-polished*(.25+.13*streaks*lineFade);
      // Paired arcs darken toward the apex, with broken aggregate
      // showing through. Cross-road repair seams fade out at distance.
      float skid=abs(abs(apex+.23*sin(.155*sRoad+patches))-.76);
      float arcs=(1.-smoothstep(.055,.27,skid))*abs(bend)*lineFade;
      float joint=abs(fract(sRoad/43.+.003*wear.z+.001*grit)-.5)*43.;
      float seamWear=(1.-smoothstep(.018,.092,joint))*(1.-smoothstep(.04,.23,fwidth(sRoad)));
      diffuseColor.rgb*=1.-arcs*(.16+.19*streaks)-.32*seamWear;
      diffuseColor.rgb*=.92+.28*grit+.18*patches;
      vec3 dust=vec3(.135,.105,.076)*(.56+grit*2.);
      diffuseColor.rgb=mix(diffuseColor.rgb,dust,gravel*.74);
      ${shoulder?`
        float seam=smoothstep(.04,1.58,-edgeM+.73*(grit-.24)+.65*(patches-.15));
        diffuseColor.rgb=mix(dust*.9,vec3(.17,.133,.096)*(.61+grit*2.6),seam);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.69,.37),seam*smoothstep(.12,.29,patches));
      `:''}
    `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-.09*polished+.08*gravel,.12,1.);');
  };
}

function crossed(T,id) {
  const pos=[],uv=[],idx=[];
  for(let j=0;j<2;j++){
    const l=j*4,u=(id%4)/4,v=id<4?.5:0;
    for(const h of [0,1])for(const w of [-.5,.5]){
      pos.push(j?w:0,h,j?0:w);
      uv.push(u+.125+w*.247,v+.003+h*.494);
    }
    idx.push(l,l+1,l+2,l+1,l+3,l+2);
  }
  // A sloped crown keeps the silhouette filled from the drone camera.
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,b=a+Math.PI/3,l=pos.length/3;
    pos.push(0,.81,0,.41*Math.cos(a),.46,.41*Math.sin(a),.41*Math.cos(b),.46,.41*Math.sin(b));
    const u=(id%4+.5)/4,v=id<4?.75:.25;
    uv.push(u,v,u+.093*Math.cos(a),v+.165*Math.sin(a),u+.093*Math.cos(b),v+.165*Math.sin(b));
    idx.push(l,l+1,l+2);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}

export async function dressLandscape(T,root,points,loader,editor=false){
  if(!points?.length)return;
  const route=corridor(points),terrain=[],occupied=new Set();
  root.traverse(m=>{
    if(!m.isMesh)return;
    const kind=m.userData.kind;
    if(kind==='VERGE' && m.material?.map && m.material.name==='verge'){
      roadCoordinates(T,m.geometry,route);
      if(editor)finishRoad(m.material,true);
    }
    if(kind==='ROAD' && m.material?.map && !m.userData.alley){
      roadCoordinates(T,m.geometry,route);
      if(editor)finishRoad(m.material);
    }
    if(m.userData.terrainBlend && /^(TERRAIN|BACKDROP)$/.test(kind))terrain.push(m);
    if(!/^(BUILDING|SIDE_ROAD|STRUCTURE|SIDEWALK|WATER|DRIVEWAY|PARKING)$/.test(kind))return;
    const g=m.geometry,p=g.attributes.position;
    // Exclude footprints triangle by triangle, including merged city blocks.
    for(let i=0;i<(g.index||p).count;i+=3){
      const a=g.index?g.index.getX(i):i,b=g.index?g.index.getX(i+1):i+1,c=g.index?g.index.getX(i+2):i+2;
      const ax=p.getX(a),bx=p.getX(b),cx=p.getX(c),az=p.getZ(a),bz=p.getZ(b),cz=p.getZ(c);
      if(Math.max(ax,bx,cx)-Math.min(ax,bx,cx)>500 || Math.max(az,bz,cz)-Math.min(az,bz,cz)>500)continue;
      for(let x=Math.floor((Math.min(ax,bx,cx)-2)/5);x<=Math.floor((Math.max(ax,bx,cx)+2)/5);x++)
        for(let z=Math.floor((Math.min(az,bz,cz)-2)/5);z<=Math.floor((Math.max(az,bz,cz)+2)/5);z++)occupied.add(key(x,z));
    }
  });
  if(!terrain.length || root.userData.track?.landscape===false)return;
  const tex=new T.TextureLoader(),stone='/assets/pbr/RockBoulderLarge049';
  const [atlas,model,diffuse,normal]=await Promise.all([
    tex.loadAsync('/game/src/models/foliage/canopy.png'),loader.loadAsync(stone+'.glb'),
    tex.loadAsync(stone+'-c.jpg'),tex.loadAsync(stone+'-n.jpg')]);
  atlas.colorSpace=diffuse.colorSpace=T.SRGBColorSpace;
  diffuse.flipY=normal.flipY=false;
  const rock=new T.MeshStandardMaterial({map:diffuse,normalMap:normal,roughness:.94});
  const leaves=new T.MeshBasicMaterial({map:atlas,alphaTest:.32,side:T.DoubleSide});
  const geometry=Array.from({length:8},(_,id)=>crossed(T,id));
  geometry.push(model.scene.children[0].geometry);
  const groups=new Map(),dummy=new T.Object3D(),color=new T.Color();
  const coverage=new Set(),counts={trees:0,scrub:0,rock:0};
  let seed=301095;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function place(id,x,y,z,h){
    const tree=id<5,stone=id===8;
    const w=h*[.63,.64,.64,.89,.84,1.47,.98,1.04,1][id];
    const k=id+':'+cell(x,z,tree?384:128);
    if(!groups.has(k))groups.set(k,{id,items:[]});
    groups.get(k).items.push([x,y,z,w,h,random()*6.283,.74+.57*random()]);
    counts[tree?'trees':stone?'rock':'scrub']++;
  }
  // Sampling by projected area keeps the distribution independent of mesh
  // subdivision. The two budgets scale separately on long stages.
  const nearBudget=Math.min(1,2400/route.length),farBudget=Math.min(1,1150/route.length);
  for(const m of terrain){
    const g=m.geometry,p=g.attributes.position,idx=g.index,far=m.userData.kind==='BACKDROP';
    if(!idx)continue;
    for(let i=0;i<idx.count;i+=3){
      const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);
      const x=p.getX(a),y=p.getY(a),z=p.getZ(a);
      if(far&&!route.bounds.has(cell(x,z,128)))continue;
      const dx=p.getX(b)-x,dz=p.getZ(b)-z,dy=p.getY(b)-y;
      const ex=p.getX(c)-x,ez=p.getZ(c)-z,ey=p.getY(c)-y;
      const area=Math.abs(dx*ez-ex*dz)*.5;
      const slope=Math.hypot(dy*ez-ey*dz,dx*ey-ex*dy)/(area*2+.0001);
      const samples=Math.min(256,Math.floor(area*(far?.011*farBudget:.14*nearBudget)+random()));
      for(let n=0;n<samples;n++){
        let a=random(),b=random();if(a+b>1){a=1-a;b=1-b;}
        const u=x+dx*a+ex*b,v=z+dz*a+ez*b,h=y+dy*a+ey*b;
        const edge=route.closest(u,v)?.edge??Infinity;
        if(edge<(far?28:1.45)||occupied.has(cell(u,v,5)))continue;
        const patch=Math.sin(.062*u+.024*v)+Math.cos(.081*v-.03*u)+Math.sin(.017*u+.042*v);
        if(!far && edge<20 && slope>.12 && random()<(.018+.080*slope)*Math.min(1,1200/route.length) && counts.rock<380){
          const size=Math.min(edge*.55,.26+random()**2*(.65+3.9*slope));
          place(8,u,h-size*.23,v,size);
        }else if(!far && edge<33 && random()<.48+.14*patch && counts.scrub<16000){
          place(random()<.47?5:random()<.88?6:7,u,h-.17,v,.48+random()**2*1.9);
        }else if(edge>4.6 && random()<(far?.56:.26)+patch*(far?.21:.115) && counts.trees<30000){
          const k=cell(u,v,3.6);if(coverage.has(k))continue;
          coverage.add(k);
          const id=random()<.56+patch*.12?(random()<.5?0:1):(random()<.5?3:4);
          const size=(id<3?8.5:5.4)+random()*7.4;
          place(id,u,h-.46,v,Math.min(size,edge*1.65));
        }
      }
    }
  }
  const layer=new T.Group();layer.name='Landscape detail';layer.userData.runtimeLandscape=true;
  for(const {id,items} of groups.values()){
    const m=new T.InstancedMesh(geometry[id],id===8?rock:leaves,items.length);
    const kind=id<5?'TREE':id===8?'ROCK':'BUSH';
    m.name='Landscape_'+kind+'_'+layer.children.length;
    m.userData={kind,mmRole:kind,landscape:true,shadow:true};
    m.castShadow=m.receiveShadow=true;
    items.forEach(([x,y,z,w,h,r,t],i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(w,h,w);dummy.rotation.y=r;dummy.updateMatrix();
      m.setMatrixAt(i,dummy.matrix);
      m.setColorAt(i,color.setRGB(t,t*.98,t*.91));
    });
    layer.add(m);
  }
  shadeGround(T,terrain,layer,points);
  root.add(layer);
  return counts;
}

// Bake a small top-down occlusion field from actual placements. The terrain
// shader samples it in metres so it follows slopes without floating decals.
function shadeGround(T,terrain,layer,points) {
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const {position:[x,,z]} of points){
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,z);bottom=Math.max(bottom,z);
  }
  left-=190;top-=190;right+=190;bottom+=190;
  const sx=right-left,sz=bottom-top;
  const canvas=document.createElement('canvas');
  canvas.width=Math.min(2048,Math.ceil(sx*2));canvas.height=Math.min(2048,Math.ceil(sz*2));
  const ctx=canvas.getContext('2d');
  ctx.scale(canvas.width/sx,canvas.height/sz);ctx.translate(-left,-top);
  ctx.fillStyle='white';ctx.fillRect(left,top,sx,sz);
  const stamp=document.createElement('canvas');stamp.width=stamp.height=64;
  const c=stamp.getContext('2d'),grad=c.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'rgba(0,0,0,.83)');grad.addColorStop(.34,'rgba(0,0,0,.57)');grad.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=grad;c.fillRect(0,0,64,64);
  for(const m of layer.children){
    const a=m.instanceMatrix.array;
    for(let i=0;i<a.length;i+=16){
      const x=a[i+12],z=a[i+14],r=Math.max(.8,a[i+5]*(m.userData.kind==='TREE'?.53:1.23));
      if(x<left-r||x>right+r||z<top-r||z>bottom+r)continue;
      ctx.drawImage(stamp,x-r,z-r,2*r,2*r);
    }
  }
  const shade=new T.CanvasTexture(canvas);shade.flipY=false;
  const surfaces=new Set(terrain.map(o=>o.material));
  for(const mat of surfaces){
    const previous=mat.onBeforeCompile;
    mat.customProgramCacheKey=()=> 'sideways-terrain-occluded-1';
    mat.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer);
      shader.uniforms.landShade={value:shade};
      shader.uniforms.landBounds={value:new T.Vector4(left,top,sx,sz)};
      shader.fragmentShader='uniform sampler2D landShade; uniform vec4 landBounds;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 canopyUV=(landXZ-landBounds.xy)/landBounds.zw;
        vec2 border=min(canopyUV,1.-canopyUV)*landBounds.zw;
        float shadeAmt=(1.-texture2D(landShade,canopyUV).r)*smoothstep(0.,60.,min(border.x,border.y));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.18,.32,.21),shadeAmt);
      `);
    };
    mat.addEventListener('dispose',()=>shade.dispose());
    mat.needsUpdate=true;
  }
}
