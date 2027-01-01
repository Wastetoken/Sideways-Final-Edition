// Node 24. Same rolling entry and steering for each run. Only the throttle
// changes. No clutch, brake, handbrake, steering controller or yaw injection.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {fleet, configure} from '../src/vehicleSpecs.js';
import {BUILD, DRIFT_DEFAULTS, getPhysicsBackend, makeCar, stepCar} from '../src/physics.js';

function run(p, pedal){
  const c=makeCar();
  stepCar(c,{},p);
  c.ySpeed=65/27;
  const angles=[];
  let peak=0,lock,speedAtLift,exit;
  for(let tick=0;tick<336;tick++){
    const up=tick<16 ? .15 : pedal(tick);
    stepCar(c,{right:true,up},p);
    if(tick===96)lock=c.steer;
    peak=Math.max(peak,Math.abs(c.headingSlip));
    angles.push(c.headingSlip);
    exit=27*Math.hypot(c.xSpeed,c.ySpeed);
    if(tick===203)speedAtLift=exit;
  }
  const late=angles.slice(120,270);
  return {lock,peak,entry:angles[96],low:Math.min(...late),
    mean:late.reduce((a,b)=>a+b,0)/late.length,atLift:angles[203],
    coastMin:Math.min(...angles.slice(108,204)),coastEntry:angles[107],
    reapplied:Math.max(...angles.slice(215)),speedAtLift,exit};
}
console.log('build,car,turbo,lock_deg,light_deg_1.6s,powered_deg_1.6s,minimum_deg_2_to_4.5s,average_deg_2_to_4.5s,peak_deg,exit_kmh_5.6s,lift_deg_3.4s,reapply_peak_deg,coast_start_deg,coast_min_deg,coast_end_kmh,reapply_end_kmh,continued_coast_end_kmh');
const failures=[];
for(const profile of fleet){
  install(profile.id);
  for(const kit of ['none','twin']){
    const p={...DRIFT_DEFAULTS};
    configure(p,profile,kit);
    const light=run(p,()=>.15);
    const power=run(p,()=>1);
    const lift=run(p,t=>t>=108&&t<204?0:1);
    // Measure acceleration relative to staying off the gas through the
    // same turn. A lift should no longer reset the angle to nearly zero.
    const coast=run(p,t=>t<108?1:0);
    const row=[BUILD,profile.id,kit,...[power.lock,light.entry,power.entry,power.low,
      power.mean,power.peak,power.exit,lift.atLift,lift.reapplied,lift.coastEntry,lift.coastMin,lift.speedAtLift,lift.exit,coast.exit].map(v=>v.toFixed(2))].join(',');
    console.log(row);
    assert.equal(getPhysicsBackend(),'rapier');
    if(!(Math.abs(power.lock-p.steeringTravel)<.01 && power.entry>light.entry+10 &&
      power.low>12 && power.mean>18 && power.exit>55 && power.peak<60 &&
      lift.coastMin>15 && lift.coastMin>.7*lift.coastEntry && lift.peak<60 &&
      lift.reapplied>15 && lift.exit>coast.exit+10))failures.push(row);
  }
}
assert.equal(failures.length,0,failures.join('\n'));
