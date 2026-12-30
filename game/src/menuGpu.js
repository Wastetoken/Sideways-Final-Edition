// Drop GPU copies only: Three can re-upload the retained CPU data on next use.
// Skip PMREM targets, which are regenerated on context restore.
function resources(root){
 const out=new Set();
 root?.traverse(o=>{
  if(o.geometry)out.add(o.geometry);
  for(const m of (Array.isArray(o.material)?o.material:[o.material])){
   if(!m)continue;out.add(m);
   for(const v of Object.values(m))if(v?.isTexture&&!v.isRenderTargetTexture)out.add(v);
  }
 });
 return out;
}
export function releaseMenuGPU(root,keep){
 const retained=resources(keep);
 for(const r of resources(root))if(!retained.has(r))r.dispose();
 root?.traverse(o=>{if(o.isLight&&o.shadow){o.shadow.map?.dispose();o.shadow.map=null;o.shadow.mapPass?.dispose();o.shadow.mapPass=null;}});
}
export function menuPixelRatio(w,h,cap,mp=2.5){
 return Math.min(globalThis.devicePixelRatio||1,cap,Math.sqrt(mp*1e6/Math.max(1,w*h)));
}
