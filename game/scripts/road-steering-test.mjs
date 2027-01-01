// Straight rolling start, full throttle, 1.2 s of steering, then release.
// Measure the direction the car actually travels, independent of chassis yaw.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {fleet,configure} from '../src/vehicleSpecs.js';
import {makeCar,stepCar,DRIFT_DEFAULTS,getPhysicsBackend} from '../src/physics.js';

const aggressive={turnFactor:.6,steeringTravel:58,driftFactor:1.9,
  oversteer:1.8,accelerationFactor:.3,decelerationFactor:.28,eBrakeDecay:.958};
console.log('car,scale_m,setup,start_kmh,direction,course_300ms_deg,course_1200ms_deg,speed_1200ms_kmh,turn_in_peak_deg,peak_slip_deg,end_rack_deg');
for(const profile of fleet)for(const scale of [3.4,4.25]){
  install(profile.id,scale);
  for(const setup of ['stock','aggressive']){
    const params={...DRIFT_DEFAULTS,...(setup==='stock'?{}:aggressive)};
    configure(params,profile);
    for(const entry of [0,15,35,60,95]){
      // The touring tires on a Crown have less lateral grip than the
      // sport coupes. Require half a g of average lateral acceleration
      // under power on a rolling corner entry. Parking turns are limited
      // by rack travel instead, so check direction change directly.
      for(const sign of [-1,1]){
        const car=makeCar();
        stepCar(car,{},params);
        car.ySpeed=entry/27;
        const held={up:true,left:sign<0,right:sign>0};
        let early,course,speed,entryPeak,peak=0;
        const heading=()=>sign*Math.atan2(car.xSpeed,car.ySpeed)*180/Math.PI;
        for(let i=1;i<=150;i++){
          stepCar(car,i<=72?held:{up:true},params);
          peak=Math.max(peak,Math.abs(car.headingSlip));
          if(i===18)early=heading();
          if(i===72){
            course=heading();
            entryPeak=peak;
            speed=27*Math.hypot(car.xSpeed,car.ySpeed);
          }
        }
        const name=[profile.id,scale,setup,entry,sign<0?'left':'right'];
        console.log([...name,...[early,course,speed,entryPeak,peak,car.steer].map(n=>n.toFixed(2))].join(','));
        assert.equal(getPhysicsBackend(),'rapier');
        const averageSpeed=(entry+speed)/7.2;
        const lateralG=averageSpeed*(course*Math.PI/180)/1.2/9.81;
        const turns=entry>=35 ? lateralG>.50 : course>(entry===0 ? 30 : 40);
        // Keep the original limit through turn-in. After key release
        // the throttle is still pinned. Test whether the driver can
        // catch a deep power slide rather than requiring an auto-catch.
        assert.ok(early>2 && turns && speed>entry && entryPeak<35 && Math.abs(car.steer)<.1,
          'Poor turn-in, wheelspin or failure to unwind on '+name.join(' '));
        if(peak>=35){
          assert.ok(peak<55 && sign*car.headingSlip>0,name+' reversed or spun under power');
          for(let i=0;i<120;i++){
            // Carry opposite lock until the rear starts to come back.
            // Letting go of the throttle alone is no longer an exit.
            const catchSlide=i<36 && sign*car.headingSlip>10;
            stepCar(car,{right:catchSlide&&sign<0,left:catchSlide&&sign>0},params);
            assert.ok(Math.abs(car.headingSlip)<55,name+' lost control on recovery');
          }
          assert.ok(Math.abs(car.headingSlip)<5,name+' failed to recover with opposite lock');
        }
      }
    }
  }
}
