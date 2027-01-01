// Regression for power-on spins from a normal key press. Measure the whole
// heading change as well as slip so counter-rotation cannot mask a spin.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {launch,configure} from '../src/vehicleSpecs.js';
import {makeCar,stepCar,DRIFT_DEFAULTS} from '../src/physics.js';

function corner(params,kmh,hold,side,lift){
 const car=makeCar();
 stepCar(car,{},params);
 car.ySpeed=kmh/27;
 let peak=0,yaw=0;
 for(let tick=0;tick<145;tick++){
  stepCar(car,{[side]:tick<hold,up:!lift||tick<hold},params);
  peak=Math.max(peak,Math.abs(car.headingSlip));
  yaw+=car.yawRate;
 }
 return [peak,Math.abs(yaw),Math.abs(car.driftAngle)];
}
console.log('car,scale_m,kmh,steer_ms,direction,pedal,peak_slip_deg,turn_deg,end_slip_deg');
for(const profile of launch)for(const scale of [4.25,3.4]){
 install(profile.id,scale);
 const params={...DRIFT_DEFAULTS};
 configure(params,profile);
 for(const kmh of [50,60,80])for(const side of ['left','right'])for(const lift of [false,true]){
  const hold=18;
  const result=corner(params,kmh,hold,side,lift);
  const line=[profile.id,scale,kmh,hold*1000/60,side,lift?'lift':'full',...result.map(n=>n.toFixed(2))].join(',');
  console.log(line);
  // A tap must not cause a spin. With power still applied a slide can
  // continue after key release. Test straight-line recovery on lift.
  assert.ok(result[0]<20&&result[1]>1&&result[1]<60,line);
  if(lift)assert.ok(result[2]<5,line);
 }
}
