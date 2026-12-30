import * as THREE from 'three';
import {paints} from './progression.js';

// All but the E46 share paint with trim, lamps or decals on an atlas.
// Recolour the original pigment only, retaining highlights and baked shadows.
const atlases={cheby:'Material #0',subie:'carrozzeria.001',bmv:'e30_paint',fard:'primary body parts.001'};
const maps=new WeakMap();
let carbon;
function flakes(){
 if(carbon)return carbon;
 const c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#121418';ctx.fillRect(0,0,512,512);
 let seed=347;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=0;i<18000;i++){
  const x=rand()*512,y=rand()*512,a=rand()*6.28,l=3+rand()*15,w=1+rand()*5;
  const v=12+Math.floor(88*rand()**3);
  ctx.setTransform(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),x,y);
  ctx.fillStyle='rgb('+v+','+(v+2)+','+(v+5)+')';
  ctx.beginPath();ctx.moveTo(-l,0);ctx.lineTo(0,w);ctx.lineTo(l,w*.6);ctx.lineTo(l*.3,-w);ctx.fill();
 }
 carbon=c;return c;
}
function finishMap(original,id,finish){
 const image=original?.image||flakes();
 let cache=maps.get(image);if(!cache)maps.set(image,cache=new Map());
 const key=id+finish.id;
 if(cache.has(key))return cache.get(key);
 const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 const wrap=finish.id==='forged';
 if(wrap){ctx.fillStyle=ctx.createPattern(flakes(),'repeat');ctx.fillRect(0,0,c.width,c.height);}
 const pattern=wrap&&ctx.getImageData(0,0,c.width,c.height).data;
 if(original){
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,c.width,c.height),p=pixels.data;
  const rgb=finish.color.slice(1).match(/../g).map(h=>parseInt(h,16));
  for(let i=0;i<p.length;i+=4){
   const r=p[i],g=p[i+1],b=p[i+2];
   // Rear lamps, number plates and the trunk badges are also red.
   if(id==='cheby'){
    const u=(i/4%c.width)/c.width,v=Math.floor(i/4/c.width)/c.height;
    if((v<.134&&u>.48&&u<.64)||(v>.852&&v<.907&&u<.34)||(u>.9&&v>.6))continue;
   }
   const strength=id==='cheby'? (r-Math.max(g,b)*1.35)/36 :
    id==='bmv'?(r-b*1.4)/90:(b-Math.max(r,g)*1.15)/32;
   if(strength<=0)continue;
   const light=id==='cheby'?r/190:id==='bmv'?r/248:id==='subie'?b/120:b/183;
   const a=Math.min(1,strength);
   for(let k=0;k<3;k++)p[i+k]=p[i+k]*(1-a)+a*light*(wrap?pattern[i+k]:rgb[k]);
  }
  ctx.putImageData(pixels,0,0);
 }
 const tex=new THREE.CanvasTexture(c);
 tex.colorSpace=THREE.SRGBColorSpace;tex.flipY=false;
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 if(!original)tex.repeat.set(3,3);
 cache.set(key,tex);return tex;
}
export function applyFinish(root,id,choice){
 const finish=paints.find(p=>p.id===choice)||paints[0],factory=finish.id==='stock';
 const replacements=new Map();
 root.traverse(o=>{
  if(!o.isMesh)return;
  const convert=m=>{
   const atlas=m.name===atlases[id]&&m.map;
   const panel=(id==='cheby'&&(/^(Wing carbon|Dry carbon|Carbon(\.|$)|Body color)/i.test(m.name)))||
     (id==='fard'&&m.name==='Wing carbon')||
     (id==='subie'&&/^Paint matched/.test(m.name))||o.userData.sidewaysPaintable;
   if(!atlas&&!panel)return m;
   if(factory&&!(panel&&id==='cheby'))return m;
   if(replacements.has(m))return replacements.get(m);
   const mat=m.clone();
   mat.map=atlas?finishMap(m.map,id,finish):finish.id==='forged'?finishMap(null,id,finish):null;
   mat.color.set(mat.map?'#ffffff':factory?'#be0101':finish.color);
   mat.metalnessMap=null;mat.roughnessMap=null;
   if(!atlas){mat.normalMap=null;mat.aoMap=null;mat.anisotropyMap=null;}
   mat.roughness=finish.id==='black' ? .56 : .27;
   mat.metalness=finish.id==='champion' ? .72 : .32;
   mat.userData.customFinish=true;
   replacements.set(m,mat);
   return mat;
  };
  o.material=Array.isArray(o.material)?o.material.map(convert):convert(o.material);
 });
}
