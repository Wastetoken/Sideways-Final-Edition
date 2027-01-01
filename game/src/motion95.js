// Render-only snapshots of the last two completed 60 Hz simulation states.
// Never read a partially stepped rigid body or predict past a physics tick.
export const POSE_STEP = 1/60;
const number=(v,fallback=0)=>Number.isFinite(v)?v:fallback;
const lerp=(a,b,t)=>a+(b-a)*t;
const angleDelta=(a,b)=>((b-a+180)%360+360)%360-180;
export function captureRenderPose(car) {
  const p=car.pose;
  const pose=p&&Number.isFinite(p.height)&&Number.isFinite(p.pitch)&&Number.isFinite(p.roll)
    ? {height:p.height,pitch:p.pitch,roll:p.roll,vy:number(p.vy),scale:number(p.scale,8),
       grounded:Array.from({length:4},(_,i)=>p.grounded?.[i]??true),
       travel:Array.from({length:4},(_,i)=>number(p.travel?.[i]))} : null;
  return {xPos:number(car.xPos),yPos:number(car.yPos),angle:number(car.angle),
    driftAngle:number(car.driftAngle),xSpeed:number(car.xSpeed),ySpeed:number(car.ySpeed),
    speed:number(car.speed),steer:number(car.steer),outerSteer:number(car.outerSteer,car.steer),bodyPitch:number(car.bodyPitch),
    bodyRoll:number(car.bodyRoll),pose};
}
export function sampleRenderPose(previous,current,acc,worldScale=8) {
  if(!previous||!current)return current||previous;
  const a=previous,b=current,s=Math.max(.5,number(worldScale,8));
  // Respawns, wall recovery, and wraparound are discontinuities, not travel.
  if(Math.hypot(b.xPos-a.xPos,b.yPos-a.yPos)>3*s||
      !!a.pose!==!!b.pose||
      a.pose&&b.pose&&(Math.abs(b.pose.height-a.pose.height)>1.5*s||a.pose.scale!==b.pose.scale))
    return b;
  const t=Math.min(1,Math.max(0,number(acc)/POSE_STEP));
  // Interpolate the physical nose heading separately from slip. This avoids
  // a 360-degree spin when travel angle and drift angle wrap oppositely.
  const aYaw=a.angle+a.driftAngle,bYaw=b.angle+b.driftAngle;
  const drift=a.driftAngle+angleDelta(a.driftAngle,b.driftAngle)*t;
  const p=a.pose&&b.pose?{
    height:lerp(a.pose.height,b.pose.height,t),
    pitch:lerp(a.pose.pitch,b.pose.pitch,t),
    roll:a.pose.roll+angleDelta(a.pose.roll*180/Math.PI,b.pose.roll*180/Math.PI)*Math.PI/180*t,
    vy:lerp(a.pose.vy,b.pose.vy,t),scale:b.pose.scale,
    grounded:t<.5?a.pose.grounded:b.pose.grounded,
    travel:Array.from({length:4},(_,i)=>lerp(number(a.pose.travel?.[i]),number(b.pose.travel?.[i]),t))
  }:null;
  return {xPos:lerp(a.xPos,b.xPos,t),yPos:lerp(a.yPos,b.yPos,t),
    angle:aYaw+angleDelta(aYaw,bYaw)*t-drift,driftAngle:drift,
    xSpeed:lerp(a.xSpeed,b.xSpeed,t),ySpeed:lerp(a.ySpeed,b.ySpeed,t),
    speed:lerp(a.speed,b.speed,t),steer:lerp(a.steer,b.steer,t),outerSteer:lerp(a.outerSteer,b.outerSteer,t),
    bodyPitch:lerp(a.bodyPitch,b.bodyPitch,t),bodyRoll:lerp(a.bodyRoll,b.bodyRoll,t),pose:p};
}
