// One control changes per pair. Read chassis or tire state, never the UI.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {launch,configure} from '../src/vehicleSpecs.js';
import {makeCar,stepCar,DRIFT_DEFAULTS} from '../src/physics.js';
install('ae86');
function test(key,lo,hi,kmh,ticks,input,read,minDiff){
  const result=[lo,hi].map(value=>{
    const p={...DRIFT_DEFAULTS,[key]:value};
    configure(p,launch[0]);
    const c=makeCar();
    for(let i=0;i<20;i++)stepCar(c,{},p);
    c.ySpeed=kmh/27;
    for(let i=0;i<ticks;i++)stepCar(c,input,p);
    return read(c);
  });
  console.log(key,result.map(x=>x.toFixed(2)).join(' / '));
  assert.ok(Math.abs(result[0]-result[1])>minDiff,key);
}
const speed=c=>c.speed*27,wheel=c=>c.steer;
test('turnFactor',.08,.6,15,8,{right:true},wheel,10);
test('steeringTravel',18,58,0,50,{right:true},wheel,35);
test('steeringTravel',18,58,120,50,{right:true},wheel,35);
test('driftFactor',.6,3.5,55,48,{up:true,right:true},c=>c.slipR,3);
test('oversteer',.5,2.9,55,25,{up:true,right:true},c=>c.slipR,1);
test('accelerationFactor',.1,.3,0,120,{up:true},speed,8);
test('maxSpeed',3,7,0,180,{up:true},speed,3);
test('decelerationFactor',.04,.34,80,60,{down:true},speed,10);
test('eBrakeDecay',.95,.999,60,12,{eBrake:true},c=>c.treadSpeed[2],8);
test('maxReverseSpeed',-8,-2,0,270,{down:true},speed,10);
