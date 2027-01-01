// Wheel geometry has already been squared around local X by prepareCar.
// The track rig uses the same center and tilt for every piece of a wheel.
export function alignWheels(root,choices){
 for(const wheel of root.children){
  const {sidewaysCorner:corner,radius}=wheel.userData;
  if(!corner)continue;
  const degrees=(corner[0]==='F'?choices.frontCamber:choices.rearCamber)||0;
  const angle=degrees*Math.PI/180*(corner[1]==='L'?-1:1);
  wheel.rotation.z=angle;
  // Support of the complete rolling tread about X. A single parked
  // vertex, brake part or body panel must not set the axle height.
  const sin=Math.sin(angle),cos=Math.cos(angle);
  let support=0;
  for(const mesh of wheel.children){
   if(!mesh.userData.tire)continue;
   const p=mesh.geometry.attributes.position;
   for(let i=0;i<p.count;i++){
    const r=Math.hypot(p.getY(i)*mesh.scale.y,p.getZ(i)*mesh.scale.z);
    const x=p.getX(i)*mesh.scale.x*(mesh.rotation.y===Math.PI?-1:1);
    support=Math.max(support,cos*r-sin*x);
   }
  }
  wheel.position.y=support||radius;
  const alignment={corner,hub:wheel.position.toArray(),angle,radius};
  for(const mesh of wheel.children)mesh.userData.wheelAlignment=alignment;
 }
 root.updateMatrixWorld(true);
}
