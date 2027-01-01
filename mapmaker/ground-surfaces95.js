// World-space procedural ground classification. Aerial pixels are evidence, not albedo.
export const surfaceMetres = {grass: 2, dirt: 2.5, gravel: 2, asphalt: 3, concrete: 3};
export const roughness = {grass: .97, dirt: .95, gravel: .94, asphalt: .86, concrete: .88};
export const materialFor = kind => `ground95_${kind}`;
const kinds = Object.keys(surfaceMetres);
const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));
export function mappedKind(t={}) {
  if(t.bridge==='yes'||t.tunnel==='yes'||(t.layer&&Number(t.layer)!==0)||t.building) return null;
  if(t.natural==='water'||t.water||t.landuse==='reservoir')return null;
  const s=t.surface;
  if(/^(grass|grass_paver)$/.test(s||''))return 'grass';
  if(/^(dirt|earth|ground|mud|sand|clay|unpaved)$/.test(s||''))return 'dirt';
  if(/^(gravel|fine_gravel|compacted|pebblestone)$/.test(s||''))return 'gravel';
  if(/^(asphalt|paved)$/.test(s||''))return 'asphalt';
  if(/^(concrete|concrete:plates|paving_stones|sett|cobblestone)$/.test(s||''))return 'concrete';
  if(t.amenity==='parking'&& !/^(underground|multi-storey|rooftop)$/.test(t.parking||''))return 'asphalt';
  if(/^(grass|meadow|village_green|recreation_ground)$/.test(t.landuse||'')||/^(grassland|wood|scrub)$/.test(t.natural||'')||/^(park|garden|pitch)$/.test(t.leisure||''))return 'grass';
  return null;
}
export function imageKind(r,g,b) {
  if(![r,g,b].every(Number.isFinite))return null;
  const mean=(r+g+b)/3, chroma=Math.max(r,g,b)-Math.min(r,g,b);
  if(mean<.085|| (b>g*1.13&&b>r*1.13))return null; // deep shadow or blue: not evidence of pavement
  if(g-b>.025&&g>=r*.92&&(2*g-r-b)>.045)return 'grass';
  if(r-b>.07&&g-b>.035&&r>=g*1.04)return 'dirt';
  if(chroma<.065&&mean>.55)return 'concrete';
  if(chroma<.045&&mean>.20&&mean<.46)return 'asphalt';
  if(chroma<.10&&mean>.39)return 'gravel';
  return null;
}
export function makeTile(chunk,rgba,size,step=2) {
  const span=chunk.maxX-chunk.minX, w=clamp(Math.ceil(span/step),1,256), data=new Uint8Array(w*w);
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const votes=new Uint8Array(kinds.length+1);
    for(const dy of [.2,.5,.8])for(const dx of [.2,.5,.8]){
      const ix=clamp(Math.floor((x+dx)*size/w),0,size-1),iy=clamp(Math.floor((y+dy)*size/w),0,size-1),p=(iy*size+ix)*4;
      const kind=rgba[p+3]>=128?imageKind(rgba[p]/255,rgba[p+1]/255,rgba[p+2]/255):null;
      votes[kinds.indexOf(kind)+1]++;
    }
    let best=0; for(let k=1;k<votes.length;k++)if(votes[k]>votes[best])best=k;
    data[y*w+x]=votes[best]>=5?best:0;
  }
  return {chunk,span,w,data};
}
function inside(x,y,ring){let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,d]=ring[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes;
}return yes;}
export function makeClassifier(tiles,features,local,buildings=[]){
  const grids=new Map(), bins=new Map(), large=[], cell=40;
  for(const t of tiles){if(!grids.has(t.span))grids.set(t.span,new Map());grids.get(t.span).set(`${Math.floor(t.chunk.minX/t.span)},${Math.floor(t.chunk.minY/t.span)}`,t);}
  const ordered=[...grids].sort((a,b)=>a[0]-b[0]).map(([span,grid])=>[span,grid,span/grid.values().next().value.w]);
  // Mixed pixels, granite and shaded trees are not reliable evidence of
  // pavement. Hard surfaces require an explicit mapped polygon. Fill uncertain
  // pixels from neighbouring vegetation measurements, including across tiles.
  function vegetation(grid,span,x,y){
    const tile=grid.get(`${Math.floor(x/span)},${Math.floor(y/span)}`);
    if(!tile)return 0;
    const ix=clamp(Math.floor((x-tile.chunk.minX)*tile.w/span),0,tile.w-1);
    const iy=clamp(Math.floor((tile.chunk.maxY-y)*tile.w/span),0,tile.w-1);
    const v=tile.data[iy*tile.w+ix];
    return v===1?1:v===2?-1:0;
  }
  function register(ring,kind,priority){
    if(ring.length<3||ring.some(p=>!p.every(Number.isFinite)))return;
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    for(const [x,y] of ring){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
    const item={ring,kind,priority,area:(maxX-minX)*(maxY-minY)},x0=Math.floor(minX/cell),x1=Math.floor(maxX/cell),y0=Math.floor(minY/cell),y1=Math.floor(maxY/cell);
    if((x1-x0+1)*(y1-y0+1)>2000){large.push(item);return;}
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const key=`${x},${y}`;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(item);}
  }
  for(const f of features||[]){const k=mappedKind(f.tags);if(k)register(f.pts.map(p=>local.toLocal(p)),k, f.tags?.surface||f.tags?.amenity==='parking'?2:1);}
  // Building footprint overrides roof imagery on the terrain, not the building mesh.
  for(const b of buildings)register(b.ring,'dirt',3);
  const stats={mapped:0,imagery:0,fallback:0,triangles:{}};
  function classify(x,y,count=true){
    let chosen=null;
    for(const f of [...(bins.get(`${Math.floor(x/cell)},${Math.floor(y/cell)}`)||[]),...large]){
      if(chosen&&(f.priority<chosen.priority||f.priority===chosen.priority&&f.area>=chosen.area))continue;
      if(inside(x,y,f.ring))chosen=f;
    }
    if(chosen){if(count)stats.mapped++;return chosen.kind;}
    for(const [span,grid,step] of ordered){
      let vote=vegetation(grid,span,x,y);
      if(!vote){
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
          vote+=vegetation(grid,span,x+i*step,y+j*step);
      }
      if(vote){if(count)stats.imagery++;return vote>0?'grass':'dirt';}
    }
    if(count)stats.fallback++;
    return 'grass';
  }
  return {classify,stats};
}
// Split existing triangles by surface without moving any vertex or changing winding.
// Positions are already glTF axis order: [east, elevation, -north].
export function splitSurface(mesh, classifier){
  if(!mesh?.indices?.length)return [];
  const groups=new Map(), out=[];
  function group(kind){let g=groups.get(kind);if(!g||g.remap.size>65532){g={kind,remap:new Map(),pos:[],norm:[],uv:[],indices:[]};groups.set(kind,g);out.push(g);}return g;}
  for(let i=0;i<mesh.indices.length;i+=3){
    const ids=[mesh.indices[i],mesh.indices[i+1],mesh.indices[i+2]],p=mesh.positions;
    const x=ids.reduce((v,j)=>v+p[j*3],0)/3,y=-ids.reduce((v,j)=>v+p[j*3+2],0)/3;
    const kind=classifier.classify(x,y),g=group(kind),m=surfaceMetres[kind];
    classifier.stats.triangles[kind]=(classifier.stats.triangles[kind]||0)+1;
    for(const id of ids){let n=g.remap.get(id);if(n===undefined){n=g.remap.size;g.remap.set(id,n);g.pos.push(...p.subarray(id*3,id*3+3));g.norm.push(...mesh.normals.subarray(id*3,id*3+3));g.uv.push(p[id*3]/m,p[id*3+2]/m);}g.indices.push(n);}
  }
  return out.map((g,i)=>({...mesh,name:`${mesh.name}_${g.kind}_${i}`,material:materialFor(g.kind),positions:Float32Array.from(g.pos),normals:Float32Array.from(g.norm),uvs:Float32Array.from(g.uv),indices:Uint16Array.from(g.indices),originalTriangles:(mesh.originalTriangles??mesh.indices.length/3)*g.indices.length/mesh.indices.length}));
}
// Deterministic seamless synthetic albedo + tangent normal maps (no external assets).
export function texture(kind,size=512){
  const palette={grass:[83,110,53],dirt:[123,102,77],gravel:[123,119,111],asphalt:[72,74,74],concrete:[158,155,147]}[kind];
  const height=new Float32Array(size*size),albedo=new Uint8Array(size*size*4),normal=new Uint8Array(albedo.length);
  const hash=(x,y,seed)=>{let z=Math.imul(x+seed,374761393)^Math.imul(y+seed*3,668265263);z=Math.imul(z^(z>>>13),1274126177);return ((z^(z>>>16))>>>0)/4294967295;};
  function noise(x,y,f,seed){const u=x*f/size,v=y*f/size,a=Math.floor(u),b=Math.floor(v);let s=u-a,t=v-b;s=s*s*(3-2*s);t=t*t*(3-2*t);const h=(i,j)=>hash((i+f)%f,(j+f)%f,seed);return (h(a,b)*(1-s)+h(a+1,b)*s)*(1-t)+(h(a,b+1)*(1-s)+h(a+1,b+1)*s)*t;}
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x, coarse=noise(x,y,8,13)-.5, mid=noise(x,y,64,29)-.5, fine=hash(x,y,41)-.5;
    let h=mid*.45+fine*.25, v=coarse*18+mid*22+fine*13;
    if(kind==='grass'){const blade=noise(x,y,128,57);h+=blade*.5;v+=blade*16-8;}
    if(kind==='gravel'){h+=fine*.4;v+=fine*26;}
    if(kind==='asphalt'){v*=.65;h*=.65;}
    if(kind==='concrete'){v*=.65;h*=.45;}
    height[i]=h;for(let c=0;c<3;c++)albedo[i*4+c]=clamp(Math.round(palette[c]+v),0,255);albedo[i*4+3]=255;
  }
  const at=(x,y)=>height[((y+size)%size)*size+(x+size)%size];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const dx=(at(x+1,y)-at(x-1,y))*.7,dy=(at(x,y+1)-at(x,y-1))*.7,n=Math.hypot(dx,dy,1),i=(y*size+x)*4;normal.set([Math.round(127.5*(1-dx/n)),Math.round(127.5*(1+dy/n)),Math.round(127.5*(1+1/n)),255],i);}
  return {albedo,normal,size};
}
