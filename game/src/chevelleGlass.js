// Chevelle's atlas puts cabin glazing and four headlamps in one shared
// emissive material. Separate its authored polygons before lighting.
export function splitChevelleGlass(root){
 const counts={glass:0,head:0};
 root.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material)||o.material?.name!=='M_ChCh_glass')return;
  const src=o.material,g=o.geometry,p=g.attributes.position,ind=g.index;
  if(!p)return;
  const glass=[],lamp=[];
  for(let t=0;t<(ind?ind.count:p.count);t+=3){
   const a=ind?ind.getX(t):t,b=ind?ind.getX(t+1):t+1,c=ind?ind.getX(t+2):t+2;
   // This model's baked frame has nose +Z, headlamp lenses at 7.25–7.41,
   // cabin glass at -1.92–3.19. This includes both kit and original shells.
   const isHead=Math.min(p.getZ(a),p.getZ(b),p.getZ(c))>6.5;
   (isHead?lamp:glass).push(a,b,c);
  }
  const tint=src.clone();
  tint.name='Chevelle_cabin_glass';tint.userData.chevelleGlass=true;
  tint.map=src.emissiveMap||src.map;tint.emissive.setHex(0);tint.emissiveMap=null;tint.emissiveIntensity=0;
  tint.color.setHex(0x53616c);tint.metalness=0;tint.roughness=.23;tint.envMapIntensity=.25;
  tint.transparent=false;tint.opacity=1;tint.depthWrite=true;
  const head=src.clone();head.name='Chevelle_headlamp_lens';head.userData.chevelleHead=true;
  head.metalness=0;head.roughness=.2;head.envMapIntensity=.15;
  if(glass.length&&lamp.length){
   g.setIndex([...glass,...lamp]);g.clearGroups();g.addGroup(0,glass.length,0);g.addGroup(glass.length,lamp.length,1);
   o.material=[tint,head];
  }else o.material=lamp.length?head:tint;
  counts.glass+=glass.length/3;counts.head+=lamp.length/3;
 });
 return counts;
}
