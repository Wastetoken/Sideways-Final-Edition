// Node 24. Exercise launches and recovery on the actual rain and storm
// profiles. A soft torque plateau can pin pitch without hitting a hard cut.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {fleet,configure} from '../src/vehicleSpecs.js';
import {weatherProfile} from '../src/weather.js';
import {makeCar,stepCar,DRIFT_DEFAULTS} from '../src/physics.js';

console.log('car,weather,kit,scale_m,peak_rpm_1s,peak_slip_m_s_1s,peak_rpm_8s,first_shift_s,first_shift_drop_rpm,peak_slide_deg,final_slide_deg');
const failures=[];
for(const car of fleet) for(const scale of [4.25,3.4]){
  install(car.id,scale);
  for(const mode of ['rain','storm']) for(const kit of ['none','single','twin']){
    const p={...DRIFT_DEFAULTS,weatherWetness:weatherProfile(mode).wetness};
    configure(p,car,kit);
    const c=makeCar();
    let launch=0, slip=0, peak=0, shift=0, before=0, drop=0, slide=0;
    for(let tick=0;tick<480;tick++){
      stepCar(c,{up:true},p);
      if(tick<60){
        launch=Math.max(launch,c.rpm);
        slip=Math.max(slip,c.rearSlipSpeed);
      }
      peak=Math.max(peak,c.rpm);
      if(!shift && c.gear>1){shift=tick;before=c.rpm;}
      if(shift && tick===shift+14)drop=before-c.rpm;
      assert.ok(!c.limiting && Number.isFinite(c.engineLoad) && c.engineLoad<=1,car.id);
    }
    const turn=makeCar();
    stepCar(turn,{},p);
    turn.ySpeed=75/27;
    for(let t=0;t<165;t++){
      stepCar(turn,{right:t<25,eBrake:t>=9&&t<23,left:t>=25&&t<53,up:true},p);
      slide=Math.max(slide,Math.abs(turn.headingSlip));
    }
    const end=Math.abs(turn.headingSlip);
    const row=[car.id,mode,kit,scale,...[launch,slip,peak,shift/60,drop,slide,end].map(x=>x.toFixed(2))].join(',');
    console.log(row);
    if(!(launch<3000 && slip<2 && peak<6300 && shift && drop>650 && slide>3 && slide<40 && end<4 && turn.speed>0))failures.push(row);
  }
}
assert.equal(failures.length,0,failures.join('\n'));
