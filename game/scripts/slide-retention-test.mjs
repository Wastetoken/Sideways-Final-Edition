// Node 24. Dry flat skidpad. Single steering inputs, no angle feedback.
// Distinguish staying on the gas at a neutral rack from lifting, and
// holding both the steering key and the hydraulic lever from a short tap.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {fleet,configure} from '../src/vehicleSpecs.js';
import {BUILD,makeCar,stepCar,DRIFT_DEFAULTS,getPhysicsBackend} from '../src/physics.js';

function run(p,mode,sign){
  const c=makeCar();
  stepCar(c,{},p);
  const held=mode==='held',reapply=mode==='reapply';
  const initial=held?100:reapply?90:65;
  c.ySpeed=initial/27;
  let entry,postMin=Infinity,postMax=-Infinity,work=0,peak=0,min=Infinity,locked=0,average=0,count=0,atThree,end;
  for(let tick=0;tick<216;tick++){
    // Same powered entry, then two seconds off the pedal with no
    // steering, the lever pulled, two 200 ms blips, or a deliberate catch.
    const catchIt=mode==='catch' && tick>=126 && tick<152;
    const steering=held||reapply||tick<96 ? sign : catchIt ? -sign : 0;
    const lever=mode==='liftHB' ? tick>=96 : (held||reapply)&&tick>=15&&(held||tick<90);
    const blip=mode==='blip'&&((tick>=126&&tick<138)||(tick>=174&&tick<186));
    const gas=tick<16 ? .15 : Number(tick<96||mode==='neutral'||held||reapply||blip);
    stepCar(c,{up:gas,left:steering<0,right:steering>0,eBrake:lever},p);
    const slip=sign*c.headingSlip, v=27*Math.hypot(c.xSpeed,c.ySpeed);
    if(tick===95)entry=slip;
    if(tick>=96){
      postMin=Math.min(postMin,slip);
      postMax=Math.max(postMax,slip);
      work+=c.driveKW/60;
    }
    if(tick===179)atThree=slip;
    if(lever && Math.abs(c.treadSpeed[2])<.1 && Math.abs(c.treadSpeed[3])<.1)locked++;
    peak=Math.max(peak,Math.abs(slip));
    if(tick>=120 && v>25){
      min=Math.min(min,slip);
      average+=slip;
      count++;
    }
    end=v;
  }
  assert.equal(getPhysicsBackend(),'rapier');
  assert.ok(Math.abs(c.steer-(held||reapply?sign*p.steeringTravel:0))<.01);
  return {entry,postMin,postMax,work,peak,min,mean:average/count,count,atThree,end,locked,final:sign*c.headingSlip};
}

console.log('build,car,kit,direction,input,start_kmh,slip_1.6s,slip_3s,min_slip_2_to_3.6s_above_25_kmh,mean_slip_same_window,peak_abs_slip,final_slip,end_kmh,both_rears_locked_s,min_after_1.6s,max_after_1.6s,drive_kJ_after_1.6s');
const bad=[];
for(const profile of fleet){
  install(profile.id);
  for(const kit of ['none','twin']){
    const p={...DRIFT_DEFAULTS};
    configure(p,profile,kit);
    for(const mode of ['neutral','lift','liftHB','blip','catch','held','reapply']){
      // Mirror the twin-turbo run to exercise the other steering direction.
      const sign=kit==='none'?1:-1;
      const r=run(p,mode,sign);
      const row=[BUILD,profile.id,kit,sign>0?'right':'left',mode,mode==='held'?100:mode==='reapply'?90:65,
        ...[r.entry,r.atThree,r.min,r.mean,r.peak,r.final,r.end,r.locked/60,r.postMin,r.postMax,r.work].map(x=>x.toFixed(2))].join(',');
      console.log(row);
      const carried=r.entry>15 && r.postMin>15 && r.postMin>r.entry*.70 && r.postMax<r.entry+15;
      const passes={
        neutral:r.entry>15&&r.min>15&&r.end>45,
        lift:carried && !r.locked && r.end>35,
        liftHB:carried && r.locked>105 && r.end>20,
        blip:carried && r.work>20 && !r.locked,
        catch:r.entry>15 && Math.abs(r.final)<5,
        held:r.locked>150&&r.count>30&&r.min>15&&r.end<60,
        reapply:r.locked>55&&r.mean>15&&r.min>15&&r.end>40
      };
      if(!passes[mode]||r.peak>70)bad.push(row);
    }
  }
}
assert.equal(bad.length,0,bad.join('\n'));
