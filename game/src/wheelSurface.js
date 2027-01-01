// Wheel-space maps are built once. No external image requests. The hub
// spins about local X, so both shoulders stay registered with the tread.
import * as T from 'three';
const tau=2*Math.PI;
const maps=new Map();
function texture(canvas,color=true){
 const tex=new T.CanvasTexture(canvas);
 if(color)tex.colorSpace=T.SRGBColorSpace;
 tex.wrapS=T.RepeatWrapping;
 tex.anisotropy=8;
 return tex;
}
function surface(w,h){
 const c=document.createElement('canvas'); c.width=w;c.height=h;
 return c.getContext('2d',{willReadFrequently:true});
}
function finish(kind){
 if(maps.has(kind))return maps.get(kind);
 const rubber=kind==='rubber', rotor=kind==='disc';
 const w=rubber?2048:512,h=512;
 const ctx=surface(w,h), relief=surface(w,h), gloss=surface(w,h);
 const img=ctx.createImageData(w,h),data=img.data;
 const rough=gloss.createImageData(w,h);
 let seed=84;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;
  const r=Math.hypot(x-256,y-256);
  const noise=rand()-.5;
  const lathe= Math.sin(r*2.23)+.6*Math.sin(r*1.35)+.4*Math.sin(r*.31);
  let base,matte;
  if(rubber){
   base=39+noise*13+Math.sin(y*.31)*1.8;
   matte=204+noise*30;
  }else if(rotor){
   base=(r>244?69:r<107?60:128)+lathe*12+noise*16;
   matte=125+noise*30+lathe*16;
  }else{
   base=229+noise*12+lathe*3-35*Math.exp(-Math.pow((r-188)/22,2));
   matte=180+lathe*17+noise*36;
  }
  data[i]=base;data[i+1]=base;data[i+2]=base+(rubber?2:0);data[i+3]=255;
  rough.data[i]=rough.data[i+1]=rough.data[i+2]=matte;rough.data[i+3]=255;
 }
 ctx.putImageData(img,0,0);gloss.putImageData(rough,0,0);
 relief.fillStyle='#888';relief.fillRect(0,0,w,h);
 if(rubber){
  for(const c of [ctx,relief]){
   const raised=c===relief;
   c.lineCap='round';
   for(const y of [157,217,295,355]){
    c.strokeStyle=raised?'#333':'#121315';c.lineWidth=10;
    c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();
   }
   for(const dir of [1,-1]){
    c.save();if(dir<0){c.translate(w,h);c.rotate(Math.PI);}
    for(let t=-1;t<=64;t++){
     const x=32*t;
     c.lineWidth=5;c.strokeStyle=raised?'#444':'#151619';
     c.beginPath();c.moveTo(x,114);c.bezierCurveTo(x,138,x+7,149,x+15,157);
     c.moveTo(x+15,161);c.quadraticCurveTo(x+29,177,x+30,205);c.stroke();
     c.lineWidth=1.8;c.beginPath();c.moveTo(x+13,121);c.lineTo(x+20,141);
     c.moveTo(x+5,221);c.lineTo(x+19,241);c.stroke();
     c.fillStyle=raised?'#aaa':'#393a3c';c.fillRect(x,97,3,10);
    }
    for(const y of [18,23,90,94,110]){
     c.fillStyle=raised?'#ccc':'#39393b';c.fillRect(0,y,w,2);
    }
    c.translate(0,130);c.scale(1,-1);
    c.textBaseline='middle';c.textAlign='center';
    for(let n=0;n<2;n++){
     c.fillStyle=raised?'#eee':'#4c4d4f';c.font='italic 900 52px sans-serif';
     c.fillText('SIDEWAYS',256+n*1024,57,395);
     c.font='bold 30px monospace';c.fillText('S-01   /   SPORT',767+n*1024,56);
    }
    c.restore();
   }
  }
 }
 if(rotor){
  for(const c of [ctx,relief]){
   for(let j=0;j<24;j++)for(let k=0;k<4;k++){
    const a=j*tau/24+k*.048,r=136+k*31;
    const x=256+Math.cos(a)*r,y=256+Math.sin(a)*r;
    c.fillStyle='#17191c';c.beginPath();c.arc(x,y,4.5,0,tau);c.fill();
    c.strokeStyle='#b9b7b1';c.lineWidth=1.5;c.stroke();
   }
   for(let j=0;j<5;j++){
    const x=256+Math.cos(j*tau/5)*73,y=256+Math.sin(j*tau/5)*73;
    c.fillStyle='#212326';c.beginPath();c.arc(x,y,11,0,tau);c.fill();
   }
  }
 }
 const out={map:texture(ctx.canvas),roughnessMap:texture(gloss.canvas,false)};
 if(rubber||rotor){
  const v=relief.getImageData(0,0,w,h),a=v.data;
  const norm=relief.createImageData(w,h),b=norm.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=4*(y*w+x);
   const dx=(a[i+(x?-4:(w-1)*4)]-a[i+(x===w-1?(1-w)*4:4)])*.012;
   const dy=(a[i+(y===h-1?0:4*w)]-a[i-(y?4*w:0)])*.012;
   const scale=127/Math.hypot(dx,dy,1);
   b[i]=128+scale*dx;b[i+1]=128+scale*dy;b[i+2]=128+scale;b[i+3]=255;
  }
  relief.putImageData(norm,0,0);out.normalMap=texture(relief.canvas,false);
 }
 maps.set(kind,out);return out;
}

// Split only the triangles crossing the polar seam. Preserve indexing,
// tangents and any author-supplied UV channels used by other maps.
function project(g,kind,r,width,channel){
 const p=g.attributes.position;
 const u=new Float32Array(p.count*2);
 let inner=.85;
 if(kind==='rubber'){
  for(let i=0;i<p.count;i++){
   const d=Math.hypot(p.getY(i),p.getZ(i))/r;
   if(d>.45)inner=Math.min(inner,d);
  }
 }
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)/width,y=p.getY(i)/r,z=p.getZ(i)/r;
  if(kind==='rubber'){
   const shoulder=T.MathUtils.clamp((.96-Math.hypot(y,z))/(.96-inner),0,1);
   u[2*i]=.5+Math.atan2(-z,y)/tau;
   u[2*i+1]=.5+Math.sign(x)*(.64*Math.min(.43,Math.abs(x))+.225*shoulder);
  }else{
   u[2*i]=.5-z*.49;
   u[2*i+1]=.5+y*.49;
  }
 }
 const attribute=channel?'uv1':'uv';
 g.setAttribute(attribute,new T.BufferAttribute(u,2));
 if(kind!=='rubber')return;
 const ix=g.index?Array.from(g.index.array):Array.from({length:p.count},(_,i)=>i);
 const extra=new Map();
 for(let i=0;i<ix.length;i+=3){
  const a=u[ix[i]*2],b=u[ix[i+1]*2],c=u[ix[i+2]*2];
  if(Math.max(a,b,c)-Math.min(a,b,c)<.5)continue;
  for(let j=i;j<i+3;j++){
   const k=ix[j];if(u[2*k]>.5)continue;
   if(!extra.has(k))extra.set(k,p.count+extra.size);
   ix[j]=extra.get(k);
  }
 }
 if(!extra.size)return;
 for(const [name,a] of Object.entries(g.attributes)){
  const data=new a.array.constructor((a.count+extra.size)*a.itemSize);
  data.set(a.array);
  const b=new T.BufferAttribute(data,a.itemSize,a.normalized);
  for(const [old,i] of extra){
   b.copyAt(i,a,old);
   if(name===attribute)b.setX(i,a.getX(old)+1);
  }
  g.setAttribute(name,b);
 }
 g.setIndex(ix);
}

const colors={
 '326_power':0xe3e4e6,enkei_rs05rr:0x8996a4,enkei_jdm:0xcb9856,
 fifteen52_tarmac_evo:0xeae8df,fps_z40:0xcacfd5,rotiform:0xada6a1,wedz:0x858d98
};
const channelOne=new WeakMap();
function secondary(tex){
 if(!channelOne.has(tex)){const t=tex.clone();t.channel=1;channelOne.set(tex,t);}
 return channelOne.get(tex);
}
const cache=new WeakMap();
export function wheelSurface(mesh,r,width,id='stock'){
 const source=mesh.material;
 const rubber=!!mesh.userData.tire;
 const rotor=/rotor|disc|disk/i.test(source.name);
 const kind=rubber?'rubber':rotor?'disc':'alloy';
 const g=mesh.geometry;
 const hasUV=!!g.attributes.uv,painted=source.map&&hasUV;
 const useSecond=hasUV && (source.normalMap||source.roughnessMap||source.aoMap||source.metalnessMap);
 const key=id+kind+!!painted+!!useSecond;
 if(!painted)project(g,kind,r,width,!!useSecond);
 if(!cache.has(source))cache.set(source,new Map());
 const table=cache.get(source);
 if(!table.has(key)){
  const m=source.isMeshStandardMaterial?source.clone():new T.MeshStandardMaterial({map:source.map,color:source.color});
  m.userData.wheelSurface=kind;
  if(!painted){
   const textures=finish(kind);
   for(const [name,tex] of Object.entries(textures)){
    if(name==='map'||!m[name])m[name]=useSecond?secondary(tex):tex;
   }
   if(rubber||rotor)m.color.set(0xffffff);
   else if(colors[id] && !/badge|lugs|bolt|chrome|black/i.test(m.name) && m.color.r>.1)m.color.setHex(colors[id]);
   else if(id==='stock'&&m.name==='material_0')m.color.setHex(0x788490);
   else if(m.color.r<.004&&!mesh.userData.caliper)m.color.setHex(0x595e63);
  }
  if(rubber){m.roughness=painted?.79:.96;m.metalness=0;}
  else if(!painted){
   m.metalness=mesh.userData.caliper?.4:rotor?.77:.79;
   m.roughness=rotor?.75:.45;
  }
  table.set(key,m);
 }
 mesh.material=table.get(key);
}

// Aftermarket wheels replace the complete hub. Fill only the missing
// hardware, with the disc on the spindle and the caliper on the upright.
const hardware=new Map();
export function addBrakes(parts,id){
 const hasRotor=parts.some(m=>/rotor|disc|disk/i.test(m.material.name));
 const face=({enkei_rs05rr:-.02,fifteen52_tarmac_evo:.06,wedz:-.02}[id]??-.16);
 let kit=hardware.get(id);
 if(!kit){
  kit=[];
  if(!hasRotor){
   const geo=new T.CylinderGeometry(.52,.52,.061,64).rotateZ(-Math.PI/2).translate(face-.031,0,0);
   project(geo,'disc',.52,1,false);
   const m=new T.MeshStandardMaterial({...finish('disc'),name:'Vented disc',metalness:.71,roughness:.72});
   m.userData.wheelSurface='disc';
   kit.push(new T.Mesh(geo,m));
  }
  const shape=new T.Shape();
  shape.moveTo(-.16,.39);shape.lineTo(.16,.39);shape.lineTo(.195,.45);
  shape.lineTo(.16,.53);shape.quadraticCurveTo(0,.59,-.16,.53);
  shape.lineTo(-.195,.45);shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:.105,bevelSegments:2,steps:1,bevelSize:.018,bevelThickness:.018,curveSegments:6});
  g.rotateY(Math.PI/2).rotateX(Math.PI/2).translate(face-.073,0,0);
  project(g,'alloy',.62,1,false);
  const m=new T.MeshStandardMaterial({...finish('alloy'),color:0xbc3420,name:'Caliper',metalness:.38,roughness:.5});
  m.userData.wheelSurface='caliper';
  const caliper=new T.Mesh(g,m);
  caliper.userData.caliper=true;
  kit.push(caliper);
  hardware.set(id,kit);
 }
 parts.push(...kit.map(m=>m.clone()));
}
