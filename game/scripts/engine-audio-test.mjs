// Node 24. Exercise the live vehicle -> mixer -> recorded voice path,
// replacing only Web Audio parameters with observers.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {launch,configure} from '../src/vehicleSpecs.js';
import {makeCar,stepCar,DRIFT_DEFAULTS,IDLE_RPM,REDLINE_RPM} from '../src/physics.js';
import {GameAudio} from '../src/audio.js';
import {CarAudio} from '../src/audio/carAudio.js';
import {EngineVoice} from '../src/audio/engineVoice.js';

function monitor(id){
  let gain, mix;
  const engine=Object.assign(Object.create(EngineVoice.prototype),{
    ctx:{currentTime:0},started:true,mode:'sweep',axis:{on:[1000,7000],off:[1000,7000]},
    limV:{g:{gain:{setTargetAtTime(v){gain=v;}}}},limVol:.55,
    _setPair(kind,pair,weight,rpm){mix.rpm=rpm;mix[kind]=weight;},
    update(state){mix={};EngineVoice.prototype.update.call(this,state);}
  });
  const car=Object.assign(Object.create(CarAudio.prototype),{engine,t:0,audible:true,squeal:{update(){}}});
  car.resetSim();
  const audio=Object.assign(Object.create(GameAudio.prototype),{ready:true,ctx:{},car,carId:id,audible:true});
  return {car,tick(vehicle){
    audio.update(1/60,vehicle,5);
    assert.equal(mix.rpm,vehicle.rpm);
    assert.equal(car.gear,vehicle.gear);
    assert.ok(Number.isFinite(mix.on+mix.off));
    return {...mix,gain};
  }};
}
for(const profile of launch){
  install(profile.id);
  const {id}=profile;
  const m=monitor(id);
  for(const kit of ['none','single','twin']){
    const p={...DRIFT_DEFAULTS}, c=makeCar();
    configure(p,profile,kit);
    m.car.resetSim();
    let previous=1, shifts=0, maxLoad=0, before=0, shiftTick=0, checked=0;
    const idle=m.tick(c);
    assert.equal(idle.rpm,IDLE_RPM);
    for(let tick=0;tick<510;tick++){
      stepCar(c,{up:true},p);
      const sound=m.tick(c);
      const tag=[id,kit,tick,c.gear,c.rpm].join(' ');
      assert.equal(sound.gain,0,tag);
      if(tick<45)assert.ok(sound.rpm<2600,tag);
      if(c.gear>previous){
        previous=c.gear;
        shifts++;
        shiftTick=tick;
        before=c.rpm;
        assert.ok(sound.on<.001,tag);
      }
      if(shifts && tick-shiftTick===14){
        assert.ok(sound.rpm<before-650 && sound.on>.5,tag);
        checked++;
      }
      maxLoad=Math.max(maxLoad,sound.on);
    }
    assert.ok(checked>=2 && maxLoad>2*idle.off,id+' '+kit);
    for(let i=0;i<35;i++){
      stepCar(c,{eBrake:true},p);
      const sound=m.tick(c);
      assert.ok(sound.on<.001 && sound.gain===0);
    }
    // Force the driven wheels to the actual cutoff in first. Lifting
    // must release the limiter even if the crank is still at redline.
    const spin=makeCar();
    stepCar(spin,{},p);
    spin.treadSpeed[2]=spin.treadSpeed[3]=19;
    spin.rpm=REDLINE_RPM;
    stepCar(spin,{up:true},p);
    assert.ok(m.tick(spin).gain>0);
    stepCar(spin,{},p);
    assert.equal(m.tick(spin).gain,0);
    m.car.resetSim();
    assert.equal(m.car.rpm,IDLE_RPM);
    assert.equal(m.car.gear,1);
  }
}
console.log('36 launch and shift traces passed including limiter, lift, handbrake and reset checks.');

// A launch with full steering can stay well below a normal road-speed
// shift even as the axle approaches redline. Measure the longest sustained
// high pitch, including when the hard limiter recording is silent.
let worst=0;
for(const profile of launch)for(const wet of [0,.52,.76]){
  install(profile.id);
  const p={...DRIFT_DEFAULTS,weatherWetness:wet};
  configure(p,profile);
  const c=makeCar(),m=monitor(profile.id);
  let held=0;
  for(let t=0;t<300;t++){
    stepCar(c,{up:true,right:true},p);
    const sound=m.tick(c);
    held=sound.rpm>6500?held+1:0;
    worst=Math.max(worst,held);
    assert.ok(held<=12 && sound.gain===0,profile.id+' '+wet+' '+t);
  }
  // Shortest gearing and maximum drive torque with a twin turbo.
  const tuned=makeCar();
  Object.assign(p,{maxSpeed:3,accelerationFactor:.3});
  configure(p,profile,'twin');
  m.car.resetSim();
  for(let t=0;t<60;t++){
    stepCar(tuned,{up:true},p);
    const sound=m.tick(tuned);
    assert.ok(sound.rpm<5000 && sound.gain===0,profile.id+' tuned '+wet+' '+t);
  }
}
console.log('36 held-turn and 36 tuned launches passed. Longest turn above 6500 RPM was '+worst+' ticks at 60 Hz.');
