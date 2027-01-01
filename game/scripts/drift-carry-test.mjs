// Node 24. Run on level, dry pavement so wall contact and grade cannot
// hide a gear change. All steering feedback here belongs to the test driver.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {launch, configure} from '../src/vehicleSpecs.js';
import {makeCar, stepCar, getPhysicsBackend, BUILD, DRIFT_DEFAULTS} from '../src/physics.js';
import {DriftScore} from '../src/scoring.js';

const highTorque = {turnFactor:.60, steeringTravel:49, accelerationFactor:.30,
  diffLock:100, driftFactor:3.5, brakeBias:62, oversteer:1.95};
const builds = [['high torque',highTorque,'twin'],['default',{},'none'],['default',{},'twin']];
const failures=[];
console.log('build,car,length_m,tune,turbo,driver,start_kmh,first_exit_kmh,final_kmh,peak_slip_deg,mean_kW_1.5_to_3s,right_drift_s,left_drift_s,combo_linked');
function run(profile,length,name,tune,turbo,driver){
  const p={...DRIFT_DEFAULTS,...tune};
  configure(p,profile,turbo);
  const c=makeCar(),score=new DriftScore(p.maxSpeed);
  const hold=driver==='held key', digital=driver==='keyboard';
  const entry=hold?65:60;
  stepCar(c,{},p);
  c.ySpeed=entry/27;
  let steer=1, peak=0, exit=0, work=0, first=0, second=0, broken=false;
  const half=hold?210:180;
  for(let t=0;t<(hold?half:half*2);t++){
    const dir=t<half?1:-1;
    if(!hold && t%(digital?6:3)===0){
      const rate=c.yawRate*60-dir*30;
      if(digital){
        // A, D or neither, sampled every 100 ms. No analog steering.
        const next=dir*(c.headingSlip+.18*rate);
        steer=dir*(next<23?1:next>33?-1:0);
      }else{
        const error=dir*28-(c.headingSlip+.20*Math.max(-75,Math.min(75,rate)));
        steer=Math.max(-1,Math.min(1,error*.07-c.headingSlip*.021+dir*.03));
      }
    }
    const keys={up:true,right:steer>0,left:steer<0};
    if(driver==='stick')keys.steering=steer;
    stepCar(c,keys,p);
    c.groundSpeed=Math.hypot(c.xSpeed,c.ySpeed);
    score.update(c,[],true,true);
    if(t===half-1)exit=c.groundSpeed*27;
    if(t>=90 && t<180)work+=c.driveKW/90;
    if(score.banked || score.events.some(e=>e.type==='spin'))broken=true;
    peak=Math.max(peak,Math.abs(c.headingSlip));
    if(score.isDrifting && c.headingSlip*dir>15){
      if(dir>0) first++;
      else second++;
    }
  }
  const final=c.groundSpeed*27;
  const linked=first>0 && second>0 && !broken && score.combo>0;
  const row=[BUILD,profile.id,length,name,turbo,driver,entry,...[exit,final,peak,work,first/60,second/60].map(x=>x.toFixed(2)),hold?'':linked].join(',');
  console.log(row);
  assert.equal(getPhysicsBackend(),'rapier');
  const carries=hold ? exit>60 && peak<60 && first>60 :
    linked && exit>entry && final>=entry && peak<90 && first>48 && second>54;
  if(!carries || !(work>0 && work<=p.wheelKW*p.accelerationFactor/.18+.01))failures.push(row);
}
for(const profile of launch)for(const length of [4.25,3.4]){
  install(profile.id,length);
  if(length===4.25)run(profile,length,...builds[0],'held key');
  for(const build of builds)for(const input of ['stick','keyboard'])run(profile,length,...build,input);
}
assert.equal(failures.length,0,failures.join('\n'));
