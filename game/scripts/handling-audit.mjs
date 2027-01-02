// Run with Node 24. Each test starts with a new car on dry, flat ground.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {configure} from '../src/vehicleSpecs.js';
import {axles} from '../src/axles.js';
import {makeCar,stepCar,DRIFT_DEFAULTS,ensureRapier,setWheelRadiusM,getPhysicsBackend} from '../src/physics.js';
registerHooks({resolve(id,ctx,next){
 if(id.includes('rapier3d-compat@'))return {url:new URL('../vendor/rapier.js',import.meta.url).href,shortCircuit:true};
 return next(id,ctx);
}});
assert.ok(await ensureRapier());
export function install(id,length=4.25){
 const [sign,points]=axles[id],scale=length/200;
 const hubs=points.map(([x,y,z])=>({x:sign*x*scale,z:sign*z*scale})).sort((a,b)=>b.z-a.z);
 assert.equal(hubs.length,4);
 assert.ok(hubs[1].z>0 && hubs[2].z<0);
 setWheelRadiusM(points.reduce((s,h)=>s+h[5]*scale,0)/4,hubs);
}
export function runTest(profile,turbo,length){
 const id=profile.id;
 install(id,length);
 const params={...DRIFT_DEFAULTS};
 configure(params,profile,turbo);
 let peakPitch=0,peakRoll=0,air=0,minLoaded=4;
 function step(car,keys){
  stepCar(car,keys,params);
  assert.equal(getPhysicsBackend(),'rapier');
  assert.ok(Number.isFinite(car.xPos+car.yPos+car.speed+car.driftAngle+car.pose.roll+car.pose.pitch),id);
  peakPitch=Math.max(peakPitch,car.pose.pitch*180/Math.PI);
  minLoaded=Math.min(minLoaded,car.pose.grounded.filter(Boolean).length);
  if(car.pose.grounded.some(g=>!g))air++;
 }
 // Start at an identical speed, without including the last acceleration
 // step's load transfer or a different amount of overshoot for each car.
 function rolling(kmh,deg=0){
  const car=makeCar();
  step(car,{});
  const v=kmh/27;
  car.xSpeed=-v*Math.sin(deg*Math.PI/180);
  car.ySpeed=v*Math.cos(deg*Math.PI/180);
  return car;
 }
 const car=makeCar();
 let lastSpeed=0,lastKW=0,power=0,seconds=0;
 for(let i=1;i<=900;i++){
  step(car,{up:true});
  const speed=car.speed*27;
  if(speed>=100){
   const fraction=(100-lastSpeed)/(speed-lastSpeed);
   seconds=(i-1+fraction)/60;
   power=Math.max(power,lastKW+fraction*(car.driveKW-lastKW));
   break;
  }
  power=Math.max(power,car.driveKW);lastKW=car.driveKW;lastSpeed=speed;
 }
 assert.ok(seconds>0,id+' 0-100');
 assert.equal(air,0,id+' wheel lift on launch');
 // Same 367 ms turn and 267 ms hydraulic lock on every build. Compare
 // a deliberate catch with the same input released to center, no auto-catch.
 const maneuver=(t,catchSlide)=>({up:t<12?.35:0,right:t<22,
   left:catchSlide&&t>=22&&t<43,eBrake:t>=12&&t<28});
 const entry=rolling(80);
 let turn=0;
 for(let t=0;t<75;t++){
  step(entry,maneuver(t,false));
  if(t===11)turn=Math.abs(entry.yawRate)*60;
  peakRoll=Math.max(peakRoll,Math.abs(entry.pose.roll)*180/Math.PI);
 }
 const held=Math.abs(entry.driftAngle);
 const catchCar=rolling(80);
 for(let t=0;t<75;t++)step(catchCar,maneuver(t,true));
 const corrected=Math.abs(catchCar.driftAngle);
 for(let t=0;t<75;t++)step(catchCar,{});
 const residual=Math.abs(catchCar.driftAngle);
 // Compare turn-in before an uncorrected full-lock slide can spin.
 const drift=rolling(65);
 for(let t=0;t<96;t++){
  step(drift,{right:true,up:t<16?.15:1});
  peakRoll=Math.max(peakRoll,Math.abs(drift.pose.roll)*180/Math.PI);
 }
 const slide=drift.headingSlip;
 const brake=rolling(100);
 for(let i=0;i<360&&brake.ySpeed>.05;i++)step(brake,{down:true});
 assert.ok(Math.abs(brake.speed)<.1,id+' braking');
 const distance=-brake.yPos/8;
 return {rating:params.wheelKW,power,seconds,turn,slide,peakRoll,peakPitch,distance,mass:profile.chassis.mass,air,held,corrected,residual,minLoaded};
}
