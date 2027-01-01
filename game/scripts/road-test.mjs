import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {launch,ratings} from '../src/roster.js';
import {axles} from '../src/axles.js';
import {applyBuild} from '../src/progression.js';
import {makeCar,stepCar,DRIFT_DEFAULTS,ensureRapier,setWheelRadiusM,getPhysicsBackend,setGroundSampler} from '../src/physics.js';
registerHooks({resolve(id,ctx,next){
 if(id.includes('rapier3d-compat@'))return {url:new URL('../vendor/rapier.js',import.meta.url).href,shortCircuit:true};
 return next(id,ctx);
}});
// The offline fallback must also accept each chassis profile.
for(const {id} of launch){
 const c=makeCar(), p={...DRIFT_DEFAULTS};
 applyBuild(p,id);
 for(let t=0;t<120;t++)stepCar(c,{up:true,right:t>90},p);
 assert.ok(c.speed>0 && Number.isFinite(c.yaw) && Number.isFinite(c.bodyPitch));
}
assert.ok(await ensureRapier());
// One driving sequence per car at both built-in scales. Check a straight
// launch, handbrake entry, a correction under power and opposite lock on exit.
function run(profile, length, wetness=0){
 const {id}=profile;
 const [sign,points]=axles[id], scale=length/200;
 const hubs=points.map(([x,y,z])=>({x:sign*x*scale,z:sign*z*scale})).sort((a,b)=>b.z-a.z);
 setWheelRadiusM(points.reduce((s,h)=>s+h[5]*scale,0)/4,hubs);
 const car=makeCar(),p={...DRIFT_DEFAULTS,weatherWetness:wetness};
 applyBuild(p,id);
 let pitch=0,speed=0,drift=0,roll=0,yaw=0;
 for(let i=-60;i<510;i++){
  // A neutral throttle lift carries the drift. Unwind with opposite
  // lock on exit, then check that the car can continue straight.
  const exit=i>=365&&i<405&&car.headingSlip>10;
  const input={up:i>=0&&i<365,right:i>=255&&i<297,left:(i>=321&&i<333)||exit,eBrake:i>=267&&i<282};
  stepCar(car,input,p);
  assert.equal(getPhysicsBackend(),'rapier');
  if(i<255)assert.ok(car.pose.grounded.every(Boolean),id+' wheel lift on launch');
  if(i<365)yaw+=car.yawRate; // entry rotation before the exit correction
  if(i===254){
   speed=car.speed*7.5;
   assert.ok(Math.abs(car.driftAngle)<.5,id+' pulls to one side');
  }
  pitch=Math.max(pitch,car.pose.pitch*180/Math.PI);
  drift=Math.max(drift,Math.abs(car.driftAngle));
  roll=Math.max(roll,Math.abs(car.pose.roll)*180/Math.PI);
 }
 assert.ok(pitch<2 && roll<6,id+' excessive lean');
 if(!wetness){
  assert.ok(drift>10 && drift<65 && yaw>20 && yaw<120,id+' entry '+yaw+' '+drift);
  assert.ok(car.speed>0 && Math.abs(car.driftAngle)<3,id+' failed recovery');
 }
 return {speed,pitch,drift};
}
for(const length of [4.25,3.4]){
 const result={};
 for(const car of launch){
  const {speed,pitch,drift}=result[car.id]=run(car,length);
  console.log(car.id,length,'m',speed.toFixed(1),'m/s',pitch.toFixed(2),'deg pitch',drift.toFixed(1),'deg slide');
 }
 assert.ok(result.mk4.speed>result.ae86.speed);
 assert.ok(result.fd.speed>result.crown.speed);
 assert.ok(run(launch[0],length,1).speed<result.ae86.speed);
}
assert.equal(new Set(launch.map(c=>JSON.stringify(ratings(c)))).size,12);
// A hill must still pitch the body, independent of launch squat.
setGroundSampler((x,z)=>-.1*z);
const parked=makeCar(),params={...DRIFT_DEFAULTS};
applyBuild(params,'ae86');
for(let i=0;i<90;i++)stepCar(parked,{},params);
assert.ok(Math.abs(parked.pose.pitch-Math.atan(.1))<.015);
