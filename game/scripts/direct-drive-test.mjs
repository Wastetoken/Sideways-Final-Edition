import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {launch,configure} from '../src/vehicleSpecs.js';
import {driveInput} from '../src/game.js';
import {makeCar,stepCar,DRIFT_DEFAULTS,setGroundSampler,setGroundSamplerEx} from '../src/physics.js';
import {gradeRoad} from '../../mapmaker/roadGrade.js';
import {unzipSync} from '../vendor/fflate.js';
import {readFileSync} from 'node:fs';

const params={...DRIFT_DEFAULTS,steeringTravel:58};
configure(params,launch[0]);
install('ae86');
function rolling(kmh,angle=0){
 const car=makeCar();
 stepCar(car,{},params);
 car.ySpeed=kmh/27*Math.cos(angle);
 car.xSpeed=-kmh/27*Math.sin(angle);
 return car;
}
// Neutral steering remains centered even in a 40-degree slide. A given
// input has the same rack trace at walking speed and highway speed.
function rack(speed,slip=0){
 const car=rolling(speed,slip);
 const result=[];
 for(let i=0;i<60;i++){
  stepCar(car,{right:i>=4&&i<36},params);
  result.push(car.steer);
 }
 assert.equal(result[3],0);
 assert.ok(Math.abs(result[35]-58)<1e-5);
 assert.equal(result[59],0);
 return result;
}
assert.deepEqual(rack(5),rack(110));
assert.deepEqual(rack(80,.7),rack(80));
const pad={mapping:'standard',connected:true,axes:[.535],buttons:Array.from({length:8},()=>({value:0}))};
pad.buttons[7].value=.5125;
const half=driveInput({},[pad]),test=makeCar();
for(let i=0;i<60;i++)stepCar(test,half,params);
assert.ok(Math.abs(test.steer-29)<.1 && Math.abs(test._thr-.5)<.001);
assert.equal(driveInput({},[]).up,undefined);
const lock=rolling(80);
for(let i=0;i<12;i++)stepCar(lock,{eBrake:true},params);
assert.ok(lock.treadSpeed.slice(0,2).every(v=>v>15));
assert.ok(lock.treadSpeed.slice(2).every(v=>v===0));
for(let i=0;i<30;i++)stepCar(lock,{},params);
assert.ok(lock.treadSpeed.every(v=>v>15));
// Compare rolling speeds in both height-only and normal-supplying tracks.
for(const normals of [false,true]){
 const speeds=[];
 for(const grade of [-.08,0,.08]){
  setGroundSampler((x,z)=>-grade*z);
  setGroundSamplerEx(normals?(x,z)=>({h:-grade*z,nx:0,ny:1,nz:grade}):null);
  const car=rolling(70);
  for(let i=0;i<120;i++)stepCar(car,{},params);
  speeds.push(car.speed*27);
  assert.ok(Math.abs(car.pose.pitch-Math.atan(grade))<.015);
 }
 assert.ok(speeds[0]>speeds[1]+4&&speeds[1]>speeds[2]+4,speeds.join(' '));
 console.log('Coast after 2 s, downhill / level / uphill (km/h)',speeds.map(x=>x.toFixed(2)));
}
setGroundSamplerEx(null);
setGroundSampler(null);
for(const closed of [true,false]){
 const samples=Array.from({length:500},(_,i)=>({s:i,h:i===200?500:50*Math.sin(i*.04)}));
 gradeRoad({samples,length:closed?500:499,closed},8);
 for(let i=closed?0:1;i<500;i++)assert.ok(Math.abs(samples[i].h-samples.at(i-1).h)<.08001);
}
const track=JSON.parse(new TextDecoder().decode(unzipSync(readFileSync(new URL('../maps/ridge.zip',import.meta.url)),{filter:f=>f.name==='track.json'})['track.json']));
const route=track.centerline;
const grades=route.slice(1).map((p,i)=>(p.position[1]-route[i].position[1])/(p.s-route[i].s));
const peak=Math.max(...grades.map(Math.abs));
assert.ok(peak<.0801 && peak>.02);
assert.ok(track.climb<40 && track.descent>5);
console.log('Ridge peak grade',(100*peak).toFixed(3)+'%');

const {DriftScore}=await import('../src/scoring.js');
const score=new DriftScore();
const slide={speed:2.8,driftAngle:35,angularVelocity:0};
score.update(slide,[],false,true);
score.update({...slide,pose:{grounded:[true,true,false,false]}},[],true,true);
assert.equal(score.combo,0);
score.update(slide,[],true,true);
assert.ok(score.combo>0);
score.update({...slide,speed:-1,groundSpeed:3,headingSlip:115},[],true,true);
assert.equal(score.combo,0);
