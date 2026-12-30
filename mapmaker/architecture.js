// Geometry is authored in metres. Site identity is invariant to winding,
// start corner and the local origin chosen by the route.
export function identity(points) {
  const key=points.map(p=>p.slice(0,2).map(v=>Math.round(v*1e6)).join(',')).sort().join(';');
  let h=2166136261;
  for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619);
  return h>>>0;
}
export function roofTone(ring,sample,inside){
  if(!sample)return null;
  const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
  const pixels=[];
  for(let j=1;j<=7;j++)for(let i=1;i<=7;i++){
    const a=x+w*i/8,b=y+h*j/8;
    if(!inside(a,b,ring))continue;
    const c=sample(a,b);
    if(!c||Math.max(...c)>.97||Math.max(...c)<.16||c[1]>1.08*Math.max(c[0],c[2]))continue;
    pixels.push(c);
  }
  if(pixels.length<10)return null;
  const mid=[0,1,2].map(i=>pixels.map(c=>c[i]).sort((a,b)=>a-b)[pixels.length>>1]);
  if(pixels.filter(c=>Math.hypot(...c.map((v,i)=>v-mid[i]))<.21).length<pixels.length*.6)return null;
  return mid.map(v=>Math.round(v*255));
}
// Split the mapped footprint along internal diagonals. Adjacent faces
// share ridge points. Eaves retain every original boundary segment.
export function pitched(ring,tri,height,pitch,emit){
  const n=ring.length,cache=new Map(),base=ring.map(([x,y])=>[x,y,height]);
  if(tri.length!==3*(n-2)||n>48||n<5)return false;
  const rise=Math.tan(Math.min(36,Math.max(12,pitch||22))*Math.PI/180);
  function ridge(i,j){
    if(Math.abs(i-j)===1||Math.abs(i-j)===n-1)return null;
    const key=Math.min(i,j)*n+Math.max(i,j);
    if(cache.has(key))return cache.get(key);
    const x=(ring[i][0]+ring[j][0])/2,y=(ring[i][1]+ring[j][1])/2;
    let d=Infinity;
    for(let k=0;k<n;k++){
      const [a,b]=ring[k],u=ring[(k+1)%n][0]-a,v=ring[(k+1)%n][1]-b;
      const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));
      d=Math.min(d,Math.hypot(x-a-u*t,y-b-v*t));
    }
    const p=[x,y,height+Math.min(3.4,d*rise)];
    cache.set(key,p);return p;
  }
  const faces=[];
  for(let k=0;k<tri.length;k+=3){
    let [i,j,l]=tri.slice(k,k+3);
    const [a,b,c]=[base[i],base[j],base[l]];
    if((b[0]-a[0])*(c[1]-a[1])<(b[1]-a[1])*(c[0]-a[0]))[j,l]=[l,j];
    const v=[i,j,l],m=v.map((q,r)=>ridge(q,v[(r+1)%3]));
    const count=m.filter(Boolean).length;
    if(!count)return false;
    if(count===3){
      faces.push(m);
      for(let r=0;r<3;r++)faces.push([base[v[r]],m[r],m[(r+2)%3]]);
    }else if(count===1){
      const r=m.findIndex(Boolean),a=base[v[r]],b=base[v[(r+1)%3]],c=base[v[(r+2)%3]];
      faces.push([a,m[r],c],[m[r],b,c]);
    }else{
      const r=m.indexOf(null),a=base[v[r]],b=base[v[(r+1)%3]],c=base[v[(r+2)%3]],u=m[(r+1)%3],v2=m[(r+2)%3];
      faces.push([a,b,u],[a,u,v2],[v2,u,c]);
    }
  }
  for(const f of faces)emit(f);
  return true;
}
// Retain every boundary vertex. A planar block's fan differs from the
// original interpolant by <= 2 * tolerance, since both interpolate residuals.
export function reduceGround(mesh,s,h,dist){
  const used=new Uint8Array(s*s),index=(x,y)=>x+y*s;
  for(let y=0;y+4<s;y+=4)for(let x=0;x+4<s;x+=4){
    const id=(a,b)=>index(x+a,y+b),z=(a,b)=>mesh.positions[3*h[id(a,b)]+2];
    const zero=z(0,0),dx=(z(4,0)-zero)/4,dy=(z(0,4)-zero)/4;
    let valid=true;
    for(let j=0;j<=4&&valid;j++)for(let i=0;i<=4;i++){
      if(h[id(i,j)]<0||!(dist[id(i,j)]>12)||Math.abs(z(i,j)-zero-dx*i-dy*j)>.025){valid=false;break}
    }
    if(!valid)continue;
    const rim=[];
    for(let i=0;i<4;i++)rim.push(id(i,0));
    for(let i=0;i<4;i++)rim.push(id(4,i));
    for(let i=0;i<4;i++)rim.push(id(4-i,4));
    for(let i=0;i<4;i++)rim.push(id(0,4-i));
    for(let i=0;i<16;i++){
      mesh.tri(h[id(2,2)],h[rim[i]],h[rim[(i+1)%16]]);
      used[id(i%4,i>>2)]=1;
    }
  }
  return used;
}
