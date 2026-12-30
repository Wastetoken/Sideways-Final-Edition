// Explicit authored lens geometry. Never infer E46 brake lamps from color,
// generic material names, shared textures, or position.
export function collectE46Lights(root) {
 const brake=[],head=[];
 root.traverse(o=>{
  if(!o.isMesh)return;
  const tag=o.userData.sidewaysLamp,source=o.material,arr=Array.isArray(source)?source:[source];
  const mats=arr.map(m=>{
   if(!m?.emissive)return m;
   // GLTF materials are shared between meshes and cached variants. Isolate
   // each real lens (or any existing emissive non-lens) before mutating it.
   if(tag!=='brake'&&tag!=='head'&&m.emissiveIntensity===0)return m;
   const c=m.clone();
   if(tag==='brake'){
    c.emissive.setHex(0xff1710);c.emissiveIntensity=.4;
    c.emissiveMap=null;c.metalness=0;c.roughness=.23;c.envMapIntensity=.18;
    c.userData.brakeMul=.55;brake.push(c);
   }else if(tag==='head'){
    c.emissive.setHex(0xfff4df);c.emissiveIntensity=.7;
    c.envMapIntensity=.2;head.push(c);
   }else{
    c.emissive.setHex(0);c.emissiveIntensity=0;
   }
   return c;
  });
  o.material=Array.isArray(source)?mats:mats[0];
 });
 return {brake,head};
}
