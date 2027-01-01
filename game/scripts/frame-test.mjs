import {getPhysicsBackend} from '../src/physics.js';
// Run identical timed inputs through the actual game loop without drawing.
import assert from 'node:assert/strict';
import {install} from './handling-audit.mjs';
import {Game} from '../src/game.js';
import {DriftScore} from '../src/scoring.js';
import {applyBuild} from '../src/progression.js';
import {launch,ratings} from '../src/roster.js';
globalThis.document={createElement:()=>({})};
globalThis.window=globalThis;
Object.assign(window,{addEventListener(){},innerWidth:1280,innerHeight:720});
globalThis.requestAnimationFrame=()=>0;

function drive(id,fps,steady=false){
 install(id);
 const g=new Game({style:{},getContext:()=>null});
 applyBuild(g.params,id);
 Object.assign(g,{running:true,track:{id:'test'},render(){},sampleRoad:()=>true,
  sandAt:()=>false,resolveWalls:()=>0,resolveGhosts:()=>0,wallTapGap:()=>-1});
 let angle=0;
 for(let frame=0;frame<fps*7;frame++){
  const t=frame/fps;
  g.input=steady ? {up:true,right:t>=4 && t<5} : {up:t<5.2,right:t>=5&&t<5.4,eBrake:t>=5.2&&t<5.6,left:t>=5.4&&t<5.7};
  g._loop((frame+1)*1000/fps);
  assert.equal(getPhysicsBackend(),'rapier',id+' '+fps+' frame '+frame+' '+g.car.xPos+' '+g.car.yPos);
  angle=Math.max(angle,Math.abs(g.car.driftAngle));
 }
 assert.equal(g.stepCount,420,id+' at '+fps+' fps');
 if(!steady)assert.ok(angle>12,id+' slide '+angle);
 return [g.car.xPos,g.car.yPos,g.car.yaw,g.car.groundSpeed,g.score.combo];
}
for(const car of launch){
 const ref=drive(car.id,60);
 for(const fps of [10,30,120])assert.deepEqual(drive(car.id,fps),ref,car.id+' at '+fps);
 // Whole-second input edges are exactly representable at each rate.
 const slowRef=drive(car.id,60,true);
 for(const fps of [2,4,5,6,15])assert.deepEqual(drive(car.id,fps,true),slowRef,car.id+' at '+fps);
 for(const kit of ['none','single','twin']){
  const stats=ratings(car,kit);
  assert.equal(Object.keys(stats).length,6);
  for(const stat of Object.values(stats))assert.ok(stat.total>0&&stat.total<=100);
  const p={};
  applyBuild(p,car.id,{turbo:kit});
  assert.equal(stats.Power.text,Math.round(p.wheelKW)+' kW');
  assert.equal(stats.Power.gain,Math.round(p.wheelKW)-car.kw);
 }
}
const score=new DriftScore();
const car={xPos:0,yPos:0,angle:0,driftAngle:46,speed:1.4,groundSpeed:2,angularVelocity:0};
const zone={id:'test',pts:[[100,100],[120,100]],w:1};
score.update(car,[zone],true,true,[{x:100,y:100},{x:124,y:100}]);
assert.ok(score.isDrifting && score.touching);
score.update({...car,speed:-1.4},[],true,true);
assert.ok(!score.isDrifting);
console.log('12 cars matched across 2–120 FPS. Garage, ground speed and rear clipping checks passed.');

// Press and release in one slow frame. The simulation must retain the
// actual duration of each edge, including a sub-tick handbrake tap.
function queued(fps){
 install('s13');
 const g=new Game({style:{},getContext:()=>null});
 applyBuild(g.params,'s13');
 Object.assign(g,{running:true,track:{id:'test'},render(){},sampleRoad:()=>true,
  sandAt:()=>false,resolveWalls:()=>0,resolveGhosts:()=>0,wallTapGap:()=>-1});
 const events=[[0,'up',true],[3021,'right',true],[3079,'right',false],
   [3151,'left',true],[3186,'left',false],[3818,'eBrake',true],[3819,'eBrake',false],
   [4401,'clutch',true],[4532,'clutch',false]];
 for(let f=1;f<=fps*6;f++){
   const time=1000*f/fps;
   while(events.length && events[0][0]<=time){
     const [at,key,value]=events.shift();
     g.setControl(key,value,at);
   }
   g._loop(time);
 }
 const stats=g.frameStats();
 assert.ok(Math.abs(stats.fps-fps)<.01 && Math.abs(stats.simRate-1)<.01);
 assert.ok(Math.abs(g.car.yaw)>.1);
 return [g.car.yaw,g.car.xPos,g.car.yPos,g.car.speed,g.car.rpm];
}
const baseline=queued(60);
for(const fps of [4,10,15,30,120])assert.deepEqual(queued(fps),baseline);
console.log('Timed throttle, steering, clutch and handbrake inputs matched at 4, 10, 15, 30, 60 and 120 FPS.');
