"""Verify tire contact against the installed tracks. Run with the game server up."""
import re
import shutil
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/game/'
# Same track loader, Rapier, car assets, suspension and wheel matrices as a drive.
# Skip the garage and stop after wheel placement, before expensive GPU passes.
main = re.sub(r'let directEntry=.*?;', 'let directEntry=true;',
              (root/'src/main.js').read_text(), count=1, flags=re.S)
render = (root/'src/render3d.js').read_text()
render = render.replace('draw(game, replay = null) {',
                        'draw(game, replay = null) { if(!window.measureTires)return true;')
render = render.replace('if(!replay && trailerFrameSink) {',
                        'return true; if(!replay && trailerFrameSink) {')
assert 'window.measureTires' in render and 'return true; if(!replay' in render

# Known cases where the old road heightfield extended into bare dirt.
points = {
    'japanese': [[2168,1838],[1564,2042]],
    'race': [[741,1728],[762,1707],[741,1707]],
    'short': [[636,1182],[657,1182],[594,1203]],
    'backwoods': [[594,1119]],
    'sideways': [],
}

measure = """async ([id,points])=>{
  const {makeCar,stepCar,getPhysicsBackend}=await import('./src/physics.js');
  const {captureRenderPose,sampleRenderPose}=await import('./src/motion95.js');
  const {saveAlignment,purchaseOrEquip,CAR_IDS,applyBuild}=await import('./src/progression.js');
  window.measureTires=false;
  await __drive(id,'freeroam');
  const g=__game,v=__view3d,d=v.debug,T=d.THREE;
  g.stop();
  if(g.track.id!==id || getPhysicsBackend()!=='rapier' || !v.carId.startsWith('z350|'))
    throw Error('Drive failed '+id);
  if(id!=='sideways'&&!d.rideInfo().ready)throw Error('No ride mesh at start '+id);
  const scale=g.track.physicsScale||8;
  const spawn=[g.car.xPos,g.car.yPos];
  window.measureTires=true;
  let min=Infinity,max=-Infinity,count=0;
  function verify(c,ride,steer,air=false){
    g.car=c;g.prevPose=null;g.acc=0;v.setRide(ride);
    const a=captureRenderPose(c),b=captureRenderPose(c);
    if(!air&&!c.pose.grounded.every(Boolean))throw Error('Unloaded at rest '+[id,c.xPos,c.yPos]);
    if(air)for(const s of [a,b]){
      s.pose.height+=.7*scale;
      s.pose.grounded.fill(false);
      s.pose.travel.fill(-.13);
    }
    g.renderPose=sampleRenderPose(a,b,1/120,scale);
    if(g.renderPose.pose.grounded.some(h=>h===air))throw Error('Lost wheel contact mask');
    g.renderPose.steer=steer;g.renderPose.outerSteer=.8*steer;
    v.draw(g);
    const car=d.getModel(),patches=new Map();
    car.updateWorldMatrix(true,true);
    car.traverse(m=>{
      if(!m.userData.tire)return;
      const p=m.geometry.attributes.position,q=new T.Vector3(),hub=m.parent.getWorldPosition(new T.Vector3());
      const surface=d.sampleGround(hub.x,hub.z,g);
      const h=id==='sideways'?d.sampleH(hub.x,hub.z,g):d.sampleMesh(hub.x,hub.z);
      if(!Number.isFinite(h)||Math.abs(surface.h-h)>1e-5)throw Error('Different support and shadow height');
      const n=new T.Vector3(surface.nx,surface.ny,surface.nz);
      const corner=m.userData.wheelAlignment.corner;
      let gap=Infinity;
      hub.y=h;
      for(let i=0;i<p.count;i++){
        q.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
        gap=Math.min(gap,n.dot(q.sub(hub))/scale);
      }
      patches.set(corner,Math.min(patches.get(corner)??Infinity,gap));
    });
    if(patches.size!==4)throw Error('Missing tires');
    for(const [corner,gap] of patches){
      if(air?!(gap>.54 && gap<.6):!(Math.abs(gap)<.006))
        throw Error([id,corner,c.xPos,c.yPos,ride,steer,air,gap].join(' '));
      if(!air){min=Math.min(min,gap);max=Math.max(max,gap);count++}
    }
  }
  function park(x,z){
    const c=makeCar(x,z);
    for(let i=0;i<90;i++)stepCar(c,{},g.params);
    return c;
  }
  for(const pt of [spawn,...points]){
    const c=park(...pt);
    verify(c,0,0);verify(c,2,35);verify(c,-5,-35);verify(c,0,0,true);
  }
  if(id==='japanese'){
    const at=x=>d.sampleGround(x,1838,g);
    if(at(2168).surface!=='dirt'||at(2146).surface!=='asphalt'||
       Math.abs(at(2168).h-at(2146).h)>.035*scale)throw Error('Runoff step');
    // Cross the painted boundary at 54 km/h in both directions.
    for(const sign of [-1,1]){
      const c=makeCar(2156-sign*26,1838);
      c.angle=c.yaw=sign*90;
      stepCar(c,{},g.params);
      c.xSpeed=sign*15*scale/60;
      for(let i=0;i<27;i++){
        stepCar(c,{},g.params);
        if(!c.pose.grounded.some(Boolean)||Math.abs(c.pose.vy)>scale*1.2)
          throw Error('Launched on shoulder '+i);
      }
      if(sign*(c.xPos-2156)<20)throw Error('Failed to cross shoulder');
    }
    saveAlignment('z350',-10,-5);
    if(!purchaseOrEquip('z350','wheels','enkei_jdm').ok)throw Error('Wheel install');
    await v.setCarModel('z350');
    if(!v.carId.includes('enkei_jdm'))throw Error('Missing wheel variant');
    verify(park(...points[0]),2,42);
    saveAlignment('z350',0,0);purchaseOrEquip('z350','wheels','stock');
    for(const car of CAR_IDS){
      applyBuild(g.params,car);
      await v.setCarModel(car);
      if(!v.carId.startsWith(car+'|'))throw Error('Failed to load '+car);
      verify(park(...points[0]),0,0);
      verify(park(...spawn),-5,35);
    }
    await v.setCarModel('z350');
  }
  return {id,count,minMm:+(min*1000).toFixed(3),maxMm:+(max*1000).toFixed(3)};
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--enable-unsafe-swiftshader','--no-sandbox'])
    page = browser.new_page()
    page.add_init_script("""localStorage.setItem('sd_settings_v1',JSON.stringify(
      {qualityMode:'manual',quality:'low',weather:'clear',car:'z350'}));
      localStorage.setItem('sideways.garage.progress.v2',JSON.stringify({version:2,credits:2000,cars:{}}));""")
    page.route('**/main.js',lambda r:r.fulfill(content_type='text/javascript',body=main))
    page.route('**/render3d.js',lambda r:r.fulfill(content_type='text/javascript',body=render))
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function('!!window.__drive',timeout=90000)
    for name,locations in points.items():
        print(page.evaluate(measure,[name,locations]),flush=True)
    browser.close()
