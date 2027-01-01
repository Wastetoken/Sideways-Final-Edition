// Map Maker positions are in metres, east/up/south. Sample one field for the
// entire route, including vertices duplicated at material and chunk seams.
// The same pass runs on pre-blend ZIPs when they are opened in Sideways.
const clamp = x => Math.min(1,Math.max(0,x));
const smooth = t => t*t*(3-2*t);
const mix = (a,b,t) => a+(b-a)*t;
const key = (i,j) => i*1000003+j;
function hash(i,j) {
  let v=Math.imul(i,374761393)+Math.imul(j,668265263);
  v=Math.imul(v^(v>>>13),1274126177);
  return ((v^(v>>>16))>>>0)/4294967296;
}
function noise(x,z,period) {
  x/=period; z/=period;
  const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i),v=smooth(z-j);
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}

// Sparse grids keep long, narrow routes proportional to the mapped land area.
// Weight by horizontal area so a change in tessellation doesn't change biome.
function grid(step) {
  const bins=new Map(), filtered=new Map();
  function add(x,z,area,grass) {
    const k=key(Math.floor(x/step),Math.floor(z/step));
    let b=bins.get(k);
    if(!b) bins.set(k,b={area:0,green:0});
    b.area+=area; b.green+=area*grass;
  }
  const kernel=[1,4,6,4,1];
  function read(i,j) {
    const k=key(i,j);
    let result=filtered.get(k);
    if(result)return result;
    let area=0,green=0;
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
      const bin=bins.get(key(i+a,j+b));
      if(!bin)continue;
      const w=kernel[a+2]*kernel[b+2];
      area+=w*bin.area; green+=w*bin.green;
    }
    result={area,green};
    filtered.set(k,result);
    return result;
  }
  function sample(x,z,fallback) {
    x=x/step-.5; z=z/step-.5;
    const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;
    const a=read(i,j),b=read(i+1,j),c=read(i,j+1),d=read(i+1,j+1);
    const area=mix(mix(a.area,b.area,u),mix(c.area,d.area,u),v);
    if(!area)return fallback;
    const green=mix(mix(a.green,b.green,u),mix(c.green,d.green,u),v);
    return mix(fallback,green/area,smooth(clamp(area/(step*step*128))));
  }
  return {add,sample};
}

// Keep a common fine grain at grazing angles, independent of regional tint.
// A neutralized texture lets glTF viewers reproduce the blend without shaders.
function detailTexture(T,source) {
  const canvas=document.createElement('canvas'),img=source.image;
  canvas.width=Math.min(1536,img.width); canvas.height=Math.min(1536,img.height);
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),p=pixels.data;
  let avg=0;
  for(let i=0;i<p.length;i+=4)avg+=p[i]*.3+p[i+1]*.6+p[i+2]*.1;
  avg=avg*4/p.length;
  for(let i=0;i<p.length;i+=4) {
    const v=202+1.4*(p[i]*.3+p[i+1]*.6+p[i+2]*.1-avg);
    p[i]=p[i+1]=p[i+2]=v; p[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.flipY=false;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=8;
  tex.userData.mimeType='image/jpeg';
  tex.name='Ground_detail';
  return tex;
}

export function blendTerrain(T,meshes,metres=4,legacyImagery=false,trees=[]) {
  const ground=[],fine=grid(7),broad=grid(32);
  let best=-1,source;
  const prepared=new Set();
  for(const m of meshes) {
    const mat=m.material;
    if(mat?.name==='TerrainBlend95' && m.userData.terrainBlend && mat.map && !prepared.has(mat)){
      addDetail(mat);
      prepared.add(mat);
    }
    if(!m.isMesh||!mat?.map?.image||m.userData.terrainBlend||!m.geometry.index)continue;
    const match=/^(?:backdrop_)?ground95_(grass|dirt|asphalt|concrete|gravel)$/.exec(mat.name);
    if(!legacyImagery && match && !['grass','dirt'].includes(match[1]))continue;
    if(!match)continue;
    const far=/^BACKDROP/.test(m.name)||m.userData.kind==='BACKDROP';
    const grass=Number(match[1]==='grass');
    const score=(far?0:8)+(mat.roughnessMap?4:0)+(mat.normalMap?2:0)+(match[1]==='dirt'?1:grass*.5);
    if(score>best){best=score;source=mat;}
    ground.push(m);
    const g=m.geometry,p=g.attributes.position,idx=g.index;
    for(let i=0;i<idx.count;i+=3) {
      const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);
      const ax=p.getX(a),az=p.getZ(a),bx=p.getX(b),bz=p.getZ(b),cx=p.getX(c),cz=p.getZ(c);
      const area=.5*Math.abs((bx-ax)*(cz-az)-(bz-az)*(cx-ax));
      if(!area)continue;
      const x=(ax+bx+cx)/3,z=(az+bz+cz)/3;
      broad.add(x,z,area,grass);
      if(!far)fine.add(x,z,area,grass);
    }
  }
  if(!ground.length)return 0;
  const shade=canopyField(trees);
  const mat=source.clone();
  mat.name='TerrainBlend95';
  mat.map=detailTexture(T,source.map);
  mat.color.setHex(0xffffff);
  mat.vertexColors=true;
  addDetail(mat);
  // Very early exports put unrelated detail on UV1.
  if(mat.normalMap?.channel)mat.normalMap=null;
  mat.normalScale?.setScalar(.56);
  const soil=new T.Color(0xac9278),meadow=new T.Color(0x78894f),stone=new T.Color(0x8a827b);
  const color=new T.Color();
  for(const m of ground) {
    const g=m.geometry,p=g.attributes.position,n=g.attributes.normal;
    const colors=new Float32Array(p.count*3),uv=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),z=p.getZ(i);
      const ridge=noise(x,z,71),patch=noise(x+31,z-8,19),grain=noise(x,z,6);
      const region=broad.sample(x,z,.48);
      const cover=fine.sample(x,z,region);
      const canopy=shade(x,z);
      const lush=smooth(clamp(.06+1.02*mix(region,cover,.82)+.58*(patch-.5)+.42*(ridge-.5)+.65*canopy));
      const slope=1-Math.abs(n.getY(i));
      const rock=smooth(clamp((slope-.16+.12*(patch-.5))/.36))*(1-.85*canopy);
      color.copy(soil).lerp(meadow,lush).lerp(stone,rock);
      color.multiplyScalar((.57+.49*ridge+.26*patch+.12*grain)*(1-.44*canopy));
      color.toArray(colors,i*3);
      uv[2*i]=x/metres; uv[2*i+1]=z/metres;
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    g.setAttribute('uv',new T.BufferAttribute(uv,2));
    g.deleteAttribute('tangent');
    g.deleteAttribute('uv1');
    m.material=mat;
    m.userData.terrainBlend=1;
  }
  return ground.length;
}

// Shallow shade and understory follow actual planted trees. Asset parts
// share transforms, so mark each planting cell once.
function canopyField(trees) {
  const cells=new Map();
  function plant(x,z){
    const cx=Math.round(x/2),cz=Math.round(z/2);
    if(cells.get(key(cx,cz))===1)return;
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      const weight=Math.max(0,1-(i*i+j*j)/17);
      if(weight){
        const k=key(cx+i,cz+j);
        cells.set(k,Math.max(cells.get(k)||0,weight*weight));
      }
    }
  }
  for(const m of trees){
    if(!/^(TREE|BUSH)$/.test(m.userData.kind))continue;
    const a=m.instanceMatrix?.array;
    if(a)for(let i=0;i<m.count;i++)plant(a[i*16+12],a[i*16+14]);
    else if(m.userData.asset)plant(m.position.x,m.position.z);
  }
  if(!cells.size)return ()=>0;
  const at=(i,j)=>cells.get(key(i,j))||0;
  return (x,z)=>{
    x/=2; z/=2;
    const i=Math.floor(x),j=Math.floor(z);
    return mix(mix(at(i,j),at(i+1,j),x-i),mix(at(i,j+1),at(i+1,j+1),x-i),z-j);
  };
}

// Fine breakup between the baked samples in the editor and game. The
// underlying colors, normal and roughness remain standard glTF material data.
function addDetail(mat) {
  mat.customProgramCacheKey=()=> 'sideways-terrain-3';
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 landXZ;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nlandXZ = position.xz;');
    shader.fragmentShader=`
      varying vec2 landXZ;
      float landNoise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec4 a=fract((i.x+vec4(0.,1.,0.,1.))*.1031);
        vec4 b=fract((i.y+vec4(0.,0.,1.,1.))*.11369);
        vec4 h=(a+b)*(a*b+19.19);
        h=fract((a+h)*(b+h));
        return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=landXZ;
      float band=landNoise(q*.078);
      float speck=landNoise(mat2(.8,-.6,.6,.8)*q*.34+band*1.9);
      float leaf=landNoise(mat2(.6,.8,-.8,.6)*q*1.33+speck*2.);
      float cover=band*.36+speck*.39+leaf*.25;
      float nearLand=1.-smoothstep(.5,3.,max(length(dFdx(q)),length(dFdy(q))));
      float grain=texture2D(map,mat2(.038,-.024,.024,.038)*q).r;
      float fleck=(cover-.5)*nearLand+(grain-.59)*.36;
      float green=smoothstep(.79,1.14,diffuseColor.g/max(.001,diffuseColor.r)+fleck*.97);
      diffuseColor.rgb*=mix(vec3(1.04,.96,.9),vec3(.67,.87,.58),green);
      // Distinct patches of dry litter, exposed soil and understory break
      // up flat low-frequency tint. The texture mip chain handles distance.
      float litter=texture2D(map,mat2(.19,.15,-.15,.19)*q).g;
      float moss=smoothstep(.38,.68,cover+.36*(litter-.5)+.13*green);
      vec3 floorTint=mix(vec3(1.1,.97,.71),vec3(.51,.86,.34),moss);
      diffuseColor.rgb*=floorTint*clamp(.88+fleck*1.18+.64*(litter-.48),.39,1.42);
    `);
  };
}
