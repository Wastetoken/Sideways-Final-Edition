// Run in Node 24. Exercise real first-gear starts, including the approach
// to the corner. Rolling starts alone never catch driveline saturation.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {launch,configure} from '../src/vehicleSpecs.js';
import {makeCar,stepCar,DRIFT_DEFAULTS} from '../src/physics.js';

console.log('car,length_m,kit,speed_1s_kmh,speed_3s_kmh,peak_slip_m_s,heading_change_after_1.5s_deg,peak_sideslip_deg');
for(const car of launch) for(const length of [4.25,3.4]){
  install(car.id,length);
  for(const kit of ['none','single','twin']){
    const p={...DRIFT_DEFAULTS};
    configure(p,car,kit);
    const c=makeCar();
    let first=0,peak=0;
    for(let i=0;i<180;i++){
      stepCar(c,{up:true},p);
      peak=Math.max(peak,c.rearSlipSpeed);
      if(i===59)first=c.speed*27;
    }
    const speed=c.speed*27;
    const turn=makeCar();
    let angle=0,slip=0;
    for(let i=0;i<210;i++){
      stepCar(turn,{up:true,right:i>=120},p);
      angle+=turn.yawRate;
      slip=Math.max(slip,Math.abs(turn.headingSlip));
    }
    const line=[car.id,length,kit,...[first,speed,peak,angle,slip].map(x=>x.toFixed(2))].join(',');
    console.log(line);
    assert.ok(first>10 && speed>34 && peak<2 && Math.abs(c.yaw)<.5,line);
    assert.ok(angle>30 && angle<120 && slip<45 && turn.speed>0,line);
  }
}
