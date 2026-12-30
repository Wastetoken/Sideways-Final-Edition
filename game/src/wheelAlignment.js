import {Box3, Group, Quaternion, Vector3, MathUtils} from 'https://esm.sh/three@0.187.0';

// Underlying axle slopes (degrees) measured from the outer sidewall planes
// in the supplied stock meshes, in car space. All aftermarket tires and
// the Subie are already square to +X. Spokes and brake geometry are not
// rotationally symmetric and must never be used to infer a spin axis.
function sourceAxle(id,corner,wheels) {
 let y=0,z=0;
 if(wheels==='stock'){
  if(id==='bmv' && corner==='FL')z=-.771;
  if(id==='e46'){y=-.05;z=-.664;}
  if(id==='fard')y=corner.endsWith('L') ? .111 : -.111;
 }
 return new Vector3(1,Math.tan(MathUtils.degToRad(y)),Math.tan(MathUtils.degToRad(z))).normalize();
}

// Assemble once in car coordinates, before warehouse or track scaling.
// +Z is forward. Negative camber pulls both tops toward the chassis.
// The track rig receives the same hub and angle as the static preview.
export function alignWheels(root,id,choices){
 root.updateMatrixWorld(true);
 const corners=[];
 root.traverse(o=>{if(o.userData.sidewaysCorner)corners.push(o);});
 const box=new Box3();
 for(const wheel of corners){
  const corner=wheel.userData.sidewaysCorner;
  const angle=MathUtils.degToRad((corner.startsWith('F')?choices.frontCamber:choices.rearCamber)||0)
    * (corner.endsWith('L')?-1:1);
  const frame=new Group();
  root.add(frame);
  box.setFromObject(wheel,true);
  const floor=box.min.y;
  box.getCenter(frame.position);
  frame.attach(wheel);
  const x=new Vector3(1,0,0);
  const square=new Quaternion().setFromUnitVectors(sourceAxle(id,corner,choices.wheels),x);
  frame.quaternion.setFromAxisAngle(new Vector3(0,0,1),angle).multiply(square);
  frame.updateMatrixWorld(true);
  // Keep the contact patch planted as the outside shoulder comes down.
  frame.position.y+=floor-box.setFromObject(frame,true).min.y;
  const alignment={hub:frame.position.toArray(),angle,radius:(box.max.z-box.min.z)/2};
  wheel.traverse(o=>{if(o.isMesh)o.userData.wheelAlignment=alignment;});
 }
 root.updateMatrixWorld(true);
}
