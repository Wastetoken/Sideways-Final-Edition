// Compare the same powered entry with two amounts of opposite lock.
// The test driver only supplies controls. No mutations after rolling start.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {fleet,configure} from '../src/vehicleSpecs.js';
import {BUILD,DRIFT_DEFAULTS,makeCar,stepCar,getPhysicsBackend} from '../src/physics.js';
import {DriftScore} from '../src/scoring.js';
const failures=[];
function run(p,sign,mode,lock){
 const c=makeCar();stepCar(c,{},p);c.ySpeed=75/27;
 const course=()=>Math.atan2(c.xSpeed,c.ySpeed)*180/Math.PI;
 let t=0;
 for(;t<135 && sign*c.headingSlip<21;t++)
  stepCar(c,{right:sign>0,left:sign<0,up:t<16?.15:1,eBrake:t>=16&&t<28},p);
 const initial=sign*c.headingSlip, start=course();
 for(let i=0;i<24;i++)stepCar(c,{steering:-lock*sign,up:mode==='power',
   eBrake:mode==='handbrake',down:mode==='brake'?.5:0},p);
 assert.equal(getPhysicsBackend(),'rapier');
 return [initial,sign*((course()-start+540)%360-180),sign*c.headingSlip,27*Math.hypot(c.xSpeed,c.ySpeed)];
}
console.log('build,car,kit,mode,entry_deg,course_deg,angle_deg,kmh,opposite_lock_course_deg,opposite_lock_angle_deg,opposite_lock_kmh');
for(const car of fleet){
 install(car.id);
 for(const kit of ['none','twin']){
  const sign=kit==='none'?1:-1,p={...DRIFT_DEFAULTS};configure(p,car,kit);
  for(const mode of ['coast','brake','handbrake','power']){
   const [entry,path,angle,v]=run(p,sign,mode,.2);
   const [,out,recover,speed]=run(p,sign,mode,1);
   const row=[BUILD,car.id,kit,mode,...[entry,path,angle,v,out,recover,speed].map(x=>x.toFixed(2))].join(',');
   console.log(row);
   // Heading change is the sum of path change and slip change.
   if(!(entry>=21&&path>out+4&&path+angle>out+recover+5&&v>25))failures.push(row);
  }
 }
}
assert.equal(failures.length,0,failures.slice(0,5).join('\n'));
// Unassisted 360 entries with a fixed driver trace. Count signed physical
// rotation across the yaw wrap and require a forward, rolling catch.
for(const car of fleet.filter(c=>['s13','z350','mk4'].includes(c.id)))for(const dir of [-1,1]){
 install(car.id);
 const c=makeCar(),p={...DRIFT_DEFAULTS},score=new DriftScore(p.maxSpeed);
 configure(p,car);stepCar(c,{},p);c.ySpeed=128/27;
 let rotation=0,credited=false;
 for(let t=0;t<240;t++){
  const steer=t<48?dir:t>=80&&t<177?-dir:0;
  stepCar(c,{left:steer<0,right:steer>0,up:t>=174,eBrake:t>=12&&t<96},p);
  rotation+=dir*c.yawRate;
  c.groundSpeed=Math.hypot(c.xSpeed,c.ySpeed);
  const snap=score.update(c,[],true,t>=174);
  if(snap.events.some(e=>e.type==='entry'))credited=true;
 }
 console.error(car.id,dir,rotation,c.headingSlip,c.groundSpeed*27,credited);
 assert.ok(rotation>=360&&rotation<450&&Math.abs(c.headingSlip)<40&&c.speed>0&&c.groundSpeed*27>35&&credited);
}
