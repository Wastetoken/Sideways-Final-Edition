"""Run against the local preview with Playwright and Chromium installed."""
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

game = Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/game/'
# Exercise the renderer's private rig without loading a circuit or ticking a race.
src = (game / 'src/render3d.js').read_text()
rig = src[src.index('  function bakeAuthoring'):src.index('  let modularRequest')]
start = src.index('  function setupWheels')
rig += src[start:src.index('  function setMods(', start)]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--no-sandbox'])
    page = browser.new_page()
    page.route(url, lambda r: r.fulfill(content_type='text/html',
               body=(game / 'index.html').read_text().split('</script>')[0] + '</script>'))
    page.goto(url)
    page.on('console', lambda m: print(m.text, flush=True) if m.type == 'log' else None)
    page.evaluate("""async () => {
    const THREE=await import('three'), wheelRigs=new WeakMap();
    const {GLTFLoader}=await import('./vendor/GLTFLoader.js');
    const {DRACOLoader}=await import('./vendor/DRACOLoader.js');
    const {prepareCar}=await import('./src/prepareCar.js');
    const {assembleSidewaysCar,modularAssetURL}=await import('./src/modularCars.js');
    const {axles}=await import('./src/axles.js');
    """ + rig + """
    const loader=new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'));
    const {loadWheelSets}=await import('./src/wheelSets.js');
    const {catalogFor,CAR_IDS}=await import('./src/progression.js');
    await loadWheelSets(loader);
    for(const id in axles){
      const raw=prepareCar(await loader.loadAsync(modularAssetURL(id)),id);
      let maxGap=0;
      const variants=CAR_IDS.includes(id)?catalogFor(id).wheels.map(w=>w.id):['stock'];
      for(const variant of variants)for(const angle of (variant==='stock'?[0,-5,-10,5]:[-10])){

        const car=assembleSidewaysCar(raw,{wheels:variant,frontCamber:angle,rearCamber:angle});
        const {drive,wheels}=buildGenericCar(car);
        drive.scale.setScalar(.17);
        setupWheels(drive,wheels);
        const rig=wheelRigs.get(drive);
        for(const corner of ['fl','fr','rl','rr']){
          const w=rig[corner], ax=w.sp.parent;
          const tires=w.sp.children.filter(m=>m.userData.tire);
          for(const mesh of [...w.sp.children,...ax.children.filter(m=>m.isMesh)]){
            const {map}=mesh.material;
            const uv=mesh.geometry.getAttribute(map?.channel?'uv'+map.channel:'uv');
            if(!map?.image?.width||!uv||uv.count!==mesh.geometry.attributes.position.count)
              throw Error([id,variant,corner,mesh.material.name,'missing map or UV'].join(' '));
          }
          if(variant!=='stock' && (!ax.children.some(m=>m.userData.caliper) ||
              !w.sp.children.some(m=>m.material.userData.wheelSurface==='disc')))
            throw Error([id,variant,corner,'missing brake assembly'].join(' '));
          const axis=new THREE.Vector3(1,0,0).applyQuaternion(ax.quaternion);
          const expected=Math.sin(angle*Math.PI/180)*(corner[1]==='l'?-1:1);
          if(!tires.length || Math.abs(axis.y-expected)>1e-6 || Math.abs(axis.z)>1e-6 ||
             w.sp.children.some(m=>m.userData.caliper)) throw Error(id+' '+corner+' axle');
          if(corner[0]==='f') w.st.rotation.y=.5;
          for(let step=0;step<32;step++){
            w.sp.rotation.x=step*Math.PI/16;
            drive.updateMatrixWorld(true);
            const hub=w.sp.getWorldPosition(new THREE.Vector3());
            if(hub.distanceTo(w.base.clone().multiplyScalar(.17))>1e-5) throw Error(id+' hub');
            let y=Infinity;
            for(const m of tires){
              const e=m.matrixWorld.elements,p=m.geometry.attributes.position;
              for(let i=0;i<p.count;i++)
                y=Math.min(y,e[1]*p.getX(i)+e[5]*p.getY(i)+e[9]*p.getZ(i)+e[13]);
            }
            if(!(y>=-.0001 && y<.04))throw Error([id,variant,corner,angle,step,y].join(' '));
            maxGap=Math.max(maxGap,y);
          }
        }
      }
      console.log(id+' '+variants.length+' sets, max gap in world units '+maxGap.toFixed(5));
    }
    }""")
    browser.close()
