// Align catalog stock wheels to the baked showroom wheel positions. The fit
// is computed once, independent of owned/rim/wing variations.
const WHEELS={
 cheby:['ChCh_wheel001_Material #1_0','ChCh_wheel003_Material #1_0','ChCh_wheel_Material #1_0','ChCh_wheel002_Material #1_0'],
 bmv:['FLW','FRW','RLW','RRW'],
 fard:['FLW.001','FRW.001','RLW.001','RRW.001']
};
export function showroomAnchor(THREE,old,id){
 old.updateWorldMatrix(true,true);
 const boxes=WHEELS[id].map(n=>{
  const canonical=s=>String(s||'').replace(/[^a-z0-9]/gi,'').toLowerCase();
  let o=old.getObjectByName(n);
  if(!o)old.traverse(v=>{if(!o&&(canonical(v.name)===canonical(n)||canonical(v.userData?.name)===canonical(n)))o=v;});
  if(!o)throw Error('Missing showroom reference wheel '+n);
  return new THREE.Box3().setFromObject(o,true);
 });
 if(boxes.some(b=>b.isEmpty()))throw Error('Empty reference wheel '+id);
 const c=boxes.map(b=>b.getCenter(new THREE.Vector3()));
 const front=c[0].clone().add(c[1]).multiplyScalar(.5);
 const rear=c[2].clone().add(c[3]).multiplyScalar(.5);
 const forward=front.clone().sub(rear);forward.y=0;
 const length=forward.length();if(length<.01)throw Error('Invalid showroom wheelbase '+id);
 return {center:front.clone().add(rear).multiplyScalar(.5),length,yaw:Math.atan2(forward.x,forward.z),ground:Math.min(...boxes.map(b=>b.min.y))};
}
export function makeShowroomMount(THREE,stock,anchor){
 stock.updateWorldMatrix(true,true);
 const boxes=['FL','FR','RL','RR'].map(c=>{
  const o=stock.getObjectByName('Stock_'+c+'W');
  if(!o)throw Error('Missing stock reference wheel '+c);
  return new THREE.Box3().setFromObject(o,true);
 });
 const centers=boxes.map(b=>b.getCenter(new THREE.Vector3()));
 const mid=centers.reduce((s,c)=>s.add(c),new THREE.Vector3()).multiplyScalar(.25);
 const front=centers[0].clone().add(centers[1]).multiplyScalar(.5);
 const rear=centers[2].clone().add(centers[3]).multiplyScalar(.5);
 const wheelbase=front.z-rear.z;if(wheelbase<=0)throw Error('Catalog nose must face +Z');
 const scale=anchor.length/wheelbase;
 const pivot=new THREE.Group();
 pivot.rotation.y=anchor.yaw;pivot.scale.setScalar(scale);
 const offset=new THREE.Vector3(mid.x,Math.min(...boxes.map(b=>b.min.y)),mid.z);
 offset.multiplyScalar(scale).applyAxisAngle(new THREE.Vector3(0,1,0),anchor.yaw);
 pivot.position.set(anchor.center.x-offset.x,anchor.ground-offset.y,anchor.center.z-offset.z);
 return pivot;
}
