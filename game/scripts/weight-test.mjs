// Run with Node 24. Test small inputs independently of intentional drift entries.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {launch,configure} from '../src/vehicleSpecs.js';
import {makeCar,stepCar,DRIFT_DEFAULTS,getPhysicsBackend} from '../src/physics.js';
import {writeFileSync} from 'node:fs';

const rows=['id,scale_m,tap_peak_slip_deg,tap_peak_yaw_deg_s,reversal_ms,front_load_under_power_pct,front_load_braking_pct'];
for(const length of [4.25,3.4]){
 for(const profile of launch){
  const {id,chassis}=profile;
  const tag=id+' '+length;
  install(id,length);
  const p={...DRIFT_DEFAULTS};
  configure(p,profile);
  function rolling(){
   const car=makeCar();
   for(let i=0;i<30;i++)stepCar(car,{},p);
   car.ySpeed=80/27;
   return car;
  }
  const tap=rolling();
  let slip=0,yaw=0;
  for(let i=0;i<90;i++){
   stepCar(tap,{right:i<6,up:true},p);
   slip=Math.max(slip,Math.abs(tap.driftAngle));
   yaw=Math.max(yaw,Math.abs(tap.yawRate)*60);
   assert.ok(tap.pose.grounded.every(Boolean),tag);
  }
  // A 100 ms correction shouldn't turn into an unrequested drift.
  assert.ok(slip<4 && yaw<25 && Math.abs(tap.driftAngle)<1,tag+' tap');
  const change=rolling();
  for(let i=0;i<16;i++)stepCar(change,{right:true,up:true},p);
  assert.ok(change.yawRate>0,tag);
  let reversal=0;
  while(change.yawRate>0 && reversal<60){
   stepCar(change,{left:true},p);
   reversal++;
  }
  assert.ok(reversal>=5 && reversal<=40,tag+' reversal '+reversal);
  const transfer=rolling();
  for(let i=0;i<36;i++)stepCar(transfer,{up:true},p);
  const power=transfer.loadF;
  for(let i=0;i<24;i++)stepCar(transfer,{down:true},p);
  const braking=transfer.loadF;
  assert.ok(power<chassis.front-.01 && braking>chassis.front+.025,tag+' load '+power+' '+braking);
  assert.equal(getPhysicsBackend(),'rapier');
  rows.push([id,length,slip.toFixed(2),yaw.toFixed(2),Math.round(reversal*1000/60),(power*100).toFixed(2),(braking*100).toFixed(2)].join(','));
 }
}
if(process.argv[2])writeFileSync(process.argv[2],rows.join('\n')+'\n');
console.log(rows.join('\n'));
