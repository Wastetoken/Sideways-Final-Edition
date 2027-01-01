// Compare course through a bend, then countersteer on exit. No waypoint
// following, velocity correction or steering assistance in this test.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {launch,configure} from '../src/vehicleSpecs.js';
import {makeCar,stepCar,DRIFT_DEFAULTS,getPhysicsBackend} from '../src/physics.js';

function run(p,entry,controls){
  const c=makeCar();
  stepCar(c,{},p);
  c.ySpeed=entry/27;
  let peak=0,locked=0,abs=0,course,apex,slipDuration=0;
  for(let tick=0;tick<180;tick++){
    stepCar(c,controls(tick,c),p);
    if(tick===33)course=Math.atan2(c.xSpeed,c.ySpeed)*180/Math.PI;
    if(tick===75)apex=Math.hypot(c.xSpeed,c.ySpeed)*27;
    if(c.absActive)abs++;
    if(Math.abs(c.headingSlip)>12.5)slipDuration++;
    if(c.treadSpeed[0]<1 && c.treadSpeed[1]<1 && c.speed*27>25)locked++;
    peak=Math.max(peak,Math.abs(c.headingSlip));
  }
  assert.equal(getPhysicsBackend(),'rapier');
  const exit=c.speed*27;
  // Allow the suspension to settle after releasing the steering key.
  for(let i=0;i<60;i++)stepCar(c,{},p);
  return {peak,locked,abs,course,apex,slipDuration,end:Math.abs(c.headingSlip),exit};
}
console.log('id,scale_m,lock_ticks_off,lock_ticks_on,course_off_deg,course_on_deg,apex_kmh,exit_kmh,grip_peak_deg,kick_peak_deg,kick_drift_s,caught_end_deg,brake_exit_deg');
for(const car of launch)for(const size of [3.4,4.25]){
  install(car.id,size);
  const p={...DRIFT_DEFAULTS};configure(p,car);
  // Feed in power before the apex, then countersteer on exit
  // to test recovery. The sustained power test covers staying on the gas.
  const brake=(t,c)=>({down:t<34,right:t<76,up:t>=52&&t<125,
    left:t>=125 && t<155 && c.headingSlip>8});
  const off=run({...p,abs:0},80,brake);
  const on=run(p,80,brake);
  const slide=(kick,catchIt)=>t=>({right:t<54,left:catchIt&&t>=54&&t<72,
    up:t<(catchIt?54:87),clutch:kick&&t>=17&&t<33});
  const corner=run(p,60,slide(false,false)),kick=run(p,60,slide(true,false)),caught=run(p,60,slide(true,true));
  const row=[car.id,size,off.locked,on.locked,...[off.course,on.course,on.apex,on.exit,corner.peak,kick.peak,kick.slipDuration/60,caught.end,on.end].map(v=>v.toFixed(2))].join(',');
  console.log(row);
  assert.ok(!off.abs && on.abs>0 && on.locked===0 && on.course>3 && on.exit>on.apex && on.end<3,row);
  assert.ok(kick.peak>corner.peak+4 && kick.slipDuration>0 && caught.end<4 && caught.exit>25,row);
}
