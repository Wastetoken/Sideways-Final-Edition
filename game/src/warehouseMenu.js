import {launch,locked,ratings} from './roster.js';
import {loadWheelSets,wheelSetsReady} from './wheelSets.js';
import * as THREE from 'https://esm.sh/three@0.187.0';
import {DRACOLoader} from 'https://esm.sh/three@0.187.0/examples/jsm/loaders/DRACOLoader.js';
import {GLTFLoader} from 'https://esm.sh/three@0.187.0/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'https://esm.sh/three@0.187.0/examples/jsm/environments/RoomEnvironment.js';
import {assembleSidewaysCar,loadVehicle,modularSelectionKey} from './modularCars.js';
import {CAR_IDS,CAR_NAMES,SLOT_NAMES,catalogFor,loadModularChoices,owns,wallet,purchaseOrEquip,resetToStock,storageError,saveAlignment,CAMBER} from './progression.js';
import {releaseMenuGPU, menuPixelRatio} from './menuGpu.js';
const REV='warehouse8';
const URL='src/models/warehouse-garage-sideways.glb?v='+REV;
const TRACK_IDS=['sideways','short','race','backwoods','japanese'];
const BAY=Object.fromEntries(CAR_IDS.map(id=>[id,0]));
const TITLES=Object.fromEntries(CAR_IDS.map(id=>[id,CAR_NAMES[id].toUpperCase()]));
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const ease=x=>x*x*(3-2*x);
const bySlot=(root,slot,variant)=>{let result;root?.traverse(o=>{if(!result&&o.userData.sidewaysSlot===slot&&(!variant||o.userData.sidewaysVariant===variant))result=o;});return result;};
function contactTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');const g=ctx.createRadialGradient(64,64,8,64,64,62);
 g.addColorStop(0,'rgba(0,0,0,.64)');g.addColorStop(.48,'rgba(0,0,0,.38)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 return new THREE.CanvasTexture(c);
}
// One real warehouse scene. The old track selector is instantiated only on demand.
export async function createWarehouseGarage(trackCanvas,opts={}){
 const host=trackCanvas.parentElement;host.classList.add('warehouse-mode');
 const fallback=document.createElement('div');fallback.hidden=true;fallback.style.cssText='position:absolute;inset:0;background-color:#18191b;background-size:contain;background-position:center;background-repeat:no-repeat;pointer-events:none';const fallbackLabel=document.createElement('div');fallbackLabel.style.cssText='position:absolute;top:20%;left:50%;transform:translateX(-50%);padding:10px;background:#191919e8;color:#eee;font-size:12px;text-align:center';fallbackLabel.textContent='3D selector unavailable — track selection still works. Reload to restore the lever scene.';fallback.append(fallbackLabel);host.insertBefore(fallback,trackCanvas);
 const canvas=document.createElement('canvas');canvas.id='warehouseCv';host.insertBefore(canvas,trackCanvas);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
 // Preserve paint hue through the highlight roll-off in the car and parts views.
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.NeutralToneMapping;
 renderer.toneMappingExposure=.78;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x18191b);
 const camera=new THREE.PerspectiveCamera(41,1,.05,120);
 const loader=new GLTFLoader();const carDraco=new DRACOLoader();carDraco.setDecoderPath('../draco/');loader.setDRACOLoader(carDraco);
 const hud=document.createElement('section');hud.id='warehouseHUD';
 hud.innerHTML=`<div class="wh-top"><div class="wh-eyebrow" data-class></div><h1 data-name>CAR COLLECTION</h1><div class="wh-stats" data-info></div></div>
 <div class="wh-wallet"><span>CREDITS</span><strong data-credits>0 CR</strong></div>
 <div class="wh-parts" data-parts hidden><div class="wh-parts-head"><h2>UPGRADES</h2><button data-back class="wh-icon" aria-label="Back to car collection">×</button></div><div data-categories class="wh-categories"></div><div class="wh-option"><div data-alignment hidden>
   <div class="wh-axle-title">CAMBER <button type="button" data-level>Zero both</button></div>
   <label>Front <output data-front></output><input type="range" data-angle="frontCamber" aria-label="Front camber"></label>
   <label>Rear <output data-rear></output><input type="range" data-angle="rearCamber" aria-label="Rear camber"></label>
   <p>Negative tilts the tops inward. Visual adjustment only.</p>
  </div><div data-part-options><span data-current-slot hidden></span><div class="wh-option-row"><button data-prev class="wh-icon" aria-label="Previous part">‹</button><strong data-part></strong><button data-next class="wh-icon" aria-label="Next part">›</button></div><div data-detail class="wh-detail"></div><div data-effect></div><div data-swatches></div></div><button data-buy class="wh-primary"></button><div data-message role="status"></div></div><button class="wh-text" data-reset>RETURN TO STOCK</button></div>
 <div class="wh-bottom"><div class="wh-browse"><button data-step="-1" aria-label="Previous car">‹</button><div class="wh-cars" data-cars></div><button data-step="1" aria-label="Next car">›</button></div><div class="wh-actions"><button class="wh-secondary" data-custom>UPGRADE CAR</button><button class="wh-primary" data-drive>DRIVE <span>→</span></button></div></div>
 <div class="wh-loading" data-loading role="status">Loading warehouse…</div>
 <button data-retry hidden>Retry car download</button>`;
 hud.querySelector('.wh-wallet span').textContent='CREDITS';
 host.append(hud);const q=s=>hud.querySelector(s);
 const meters=new Map();
 for(const name of Object.keys(ratings(launch[0]))){
  const row=document.createElement('div');
  const meter=document.createElement('i');
  meter.setAttribute('role','meter');
  meter.setAttribute('aria-label',name);
  meter.setAttribute('aria-valuemin','0');
  meter.setAttribute('aria-valuemax','100');
  const value=document.createElement('span');
  const bonus=document.createElement('b');
  row.append(name,value,bonus,meter);
  q('[data-info]').append(row);
  meters.set(name,meter);
 }

 const style=document.createElement('style');
 style.textContent=`
 #warehouseCv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}
 #warehouseCv:active{cursor:grabbing} #warehouseCv[hidden],#warehouseHUD[hidden]{display:none!important}
 #mGarage.warehouse-mode #garageCv,#mGarage.warehouse-mode #xhair,#mGarage.warehouse-mode #gPrompt,#mGarage.warehouse-mode #gHint,#mGarage.warehouse-mode #gRow,#mGarage.warehouse-mode #gActRow{display:none!important}
 #mGarage.warehouse-mode #gTop,#mGarage.warehouse-mode #gTools{z-index:5}
 #warehouseHUD{position:absolute;inset:0;z-index:3;pointer-events:none;display:block;color:#f3f3f0;font-family:system-ui,sans-serif;text-shadow:0 2px 10px #0008}
 #warehouseHUD [hidden]{display:none!important} #warehouseHUD button{pointer-events:auto;cursor:pointer;color:#f3f3f0;border:1px solid #ffffff24;background:#181a1dda;font-weight:650;font-family:inherit;letter-spacing:.07em;transition:background .15s,border-color .15s;min-height:42px}
 #warehouseHUD button:hover:not(:disabled){border-color:#d8bc8d;background:#37332b} #warehouseHUD button:disabled{opacity:.47;cursor:default}
 #warehouseHUD .wh-top{position:absolute;left:clamp(16px,4vw,64px);top:18%;max-width:92vw;text-shadow:0 3px 16px #000}
 .wh-eyebrow{font-size:10px;letter-spacing:.35em;color:#d9bf8f;margin-bottom:6px} #warehouseHUD h1{font-size:clamp(26px,4vw,62px);font-weight:780;letter-spacing:-.055em;line-height:.95;margin:0} .wh-sub{margin-top:12px;font-size:clamp(10px,1vw,14px);letter-spacing:.13em;color:#e4ddcf}
 .wh-wallet{position:absolute;right:clamp(16px,4vw,64px);top:18%;text-align:right} .wh-wallet span{display:block;font-size:10px;letter-spacing:.18em;color:#b4b4b0}.wh-wallet strong{font-size:clamp(17px,2vw,28px);font-variant-numeric:tabular-nums}
 .wh-bottom{position:absolute;bottom:max(22px,env(safe-area-inset-bottom));left:clamp(16px,4vw,64px);right:clamp(16px,4vw,64px);display:flex;gap:16px;align-items:end;justify-content:space-between}
 .wh-cars{display:flex;gap:8px;flex-wrap:wrap}.wh-cars button{min-width:clamp(72px,9vw,155px);padding:12px 14px;text-align:left;border-radius:3px;font-size:11px;background:#111317ae!important;backdrop-filter:blur(10px)}.wh-cars button[aria-pressed="true"]{border-color:#e4c18d!important;background:#493a28da!important}.wh-cars small{display:block;margin-top:5px;color:#a4a39d;font-size:9px;letter-spacing:.06em}
 .wh-actions{display:flex;gap:8px;margin-right:150px}.wh-primary,.wh-secondary{padding:12px 22px;border-radius:3px;white-space:nowrap;font-size:11px}.wh-primary{background:#cdb185!important;color:#151411!important;border-color:#e0c79c!important;text-shadow:none}.wh-primary:hover:not(:disabled){background:#efcf9e!important}.wh-actions .wh-primary span{padding-left:15px}
 .wh-parts{position:absolute;right:clamp(16px,4vw,64px);top:28%;width:min(330px,31vw);max-height:62vh;overflow:auto;background:linear-gradient(120deg,#191b1de8,#141516d9);border:1px solid #ffffff25;border-radius:4px;backdrop-filter:blur(12px);padding:14px;pointer-events:auto;box-sizing:border-box;scrollbar-width:thin;text-shadow:none}
 .wh-parts-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}.wh-parts h2{font-size:13px;letter-spacing:.15em;margin:0}.wh-icon{font-size:23px!important;line-height:1;padding:0 12px;border-radius:3px}
 .wh-categories{display:grid;grid-template-columns:1fr 1fr;gap:5px}.wh-categories button{font-size:10px;text-align:left;padding:6px 8px;min-height:35px!important;letter-spacing:.02em!important}.wh-categories button[aria-pressed="true"]{background:#453b2b!important;border-color:#d7b77d!important}
 .wh-option{border-top:1px solid #ffffff1a;margin-top:14px;padding-top:12px}.wh-option>[data-slot]{font-size:10px;color:#a6a39d;text-transform:uppercase;letter-spacing:.12em}.wh-option-row{display:grid;grid-template-columns:42px 1fr 42px;align-items:center;gap:8px;margin-top:7px}.wh-option-row strong{font-size:15px;text-align:center;font-weight:650}.wh-detail{font-size:12px;color:#b9b8af;line-height:1.5;margin:10px 0;min-height:18px}.wh-option [data-buy]{width:100%;margin:4px 0}.wh-option [data-message]{font-size:11px;color:#e6c697;min-height:15px;margin-top:6px}.wh-text{background:transparent!important;border:0!important;text-align:left;font-size:10px!important;color:#aaa!important;padding:8px 0!important}
 #warehouseHUD [data-retry]{position:absolute;top:58%;left:50%;transform:translateX(-50%);padding:12px 20px}
 #warehouseHUD [data-swatches].wh-wheels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
 #warehouseHUD [data-swatches].wh-wheels button{font-size:10px;transform:none;letter-spacing:0;padding:5px;line-height:1.2;min-height:32px}
 #warehouseHUD [data-swatches].wh-wheels button[aria-pressed=true]{outline:none;color:#f8d59a;border-color:#d7b77d;background:#453b2b}
 .wh-loading{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:12px 20px;background:#141719e6;border:1px solid #726b5e;font-size:12px;color:#efdfc1;max-width:75%;text-align:center}
 @media(max-width:760px){#warehouseHUD .wh-top{top:15%;max-width:92vw}.wh-wallet{top:15%}.wh-bottom{flex-direction:column;align-items:stretch;gap:8px}.wh-cars{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.wh-cars button{padding:8px 5px;font-size:9px;min-width:0}.wh-cars small{font-size:8px}.wh-actions{justify-content:space-between;margin-right:0}.wh-actions button{flex:1;min-height:38px!important;padding:8px}.wh-parts{top:auto;bottom:132px;max-height:43vh;width:min(340px,56vw);padding:9px}.wh-parts-head{margin-bottom:5px}.wh-categories{gap:3px}.wh-categories button{font-size:9px}.wh-option{margin-top:7px;padding-top:6px}.wh-option-row strong{font-size:12px}.wh-detail{font-size:10px;margin:4px 0}.wh-option [data-message]{min-height:0}}
 @media(min-width:761px) and (max-width:1100px){.wh-bottom{flex-wrap:wrap}.wh-actions{margin-left:auto}}
 @media(max-height:560px){.wh-top,.wh-wallet{top:22%!important}.wh-parts{top:21%;bottom:65px;max-height:none;width:33vw}.wh-bottom{bottom:6px!important}.wh-cars small{display:none}.wh-cars button{min-height:34px!important;padding:5px}.wh-actions button{min-height:34px!important;padding:5px 12px}}
 #warehouseHUD .wh-cars{display:flex;flex-wrap:nowrap;overflow-x:auto;min-width:0;max-width:100%;gap:6px;padding-bottom:5px;scrollbar-color:#cfa975 #18191a;pointer-events:auto}
 #warehouseHUD .wh-cars button{flex:0 0 112px;min-width:0;text-align:center;padding:6px;line-height:1.3}
 #warehouseHUD .wh-cars button:disabled{opacity:1;background:#90918e!important;color:#111!important;cursor:default}
 .wh-cars img{display:block;width:85px;height:34px;margin:auto}
 .wh-actions{flex-shrink:0}
 `;document.head.prepend(style);
 let disposed=false,visible=false,mode='cars',quality='high',frame=0,selected=CAR_IDS.includes(opts.selectedCar)?opts.selectedCar:'ae86',slot=null,preview=null,track=opts.track,trackView=null,trackPromise=null,transition=0;
 let carLoaded=0, contextLost=false, gpuAwake=true;const cars=new Map(),pending=new Map(),clickGroups=[];let gallery;try{gallery=await loader.loadAsync(URL);}catch(e){renderer.dispose();canvas.remove();hud.remove();style.remove();fallback.remove();host.classList.remove('warehouse-mode');throw e;}
 if(disposed)throw Error('Warehouse disposed');
 // Check world-space orientation, not just the raw glTF vertex data.
 // The bundled warehouse's parent already converts Z-up to Y-up.
 // Keep markers intact if an alternate unrotated architecture is supplied.
 const architecture=new THREE.Group();architecture.name='Warehouse architecture (Y up)';
 gallery.scene.add(architecture);
 const warehouseMeshes=[];gallery.scene.updateMatrixWorld(true);
 gallery.scene.traverse(o=>{if(o.isMesh)warehouseMeshes.push(o);});
 const rawBounds=new THREE.Box3();for(const m of warehouseMeshes)rawBounds.union(new THREE.Box3().setFromObject(m,true));
 const span=rawBounds.getSize(V(0,0,0));
 const zUp=span.y>span.z*2&&Math.abs(rawBounds.min.z)<.25&&rawBounds.min.y<-5;
 if(zUp){for(const m of warehouseMeshes)architecture.attach(m);architecture.rotation.x=-Math.PI/2;architecture.updateMatrixWorld(true);}
 scene.add(gallery.scene);
 const warehouseBounds=new THREE.Box3();gallery.scene.updateMatrixWorld(true);for(const m of warehouseMeshes)warehouseBounds.union(new THREE.Box3().setFromObject(m,true));
 console.info('[warehouse] architecture ready',zUp?'Z-up corrected to Y-up':'Y-up retained',warehouseBounds.min.toArray(),warehouseBounds.max.toArray());
 gallery.scene.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=false;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m)continue;if('envMapIntensity'in m)m.envMapIntensity=.48;}}});
 // The warehouse GLB carries baked wall/floor maps but no punctual lights.
 // Its authored empty markers are the positions for real area-like practicals.
 function makeEnvironment(){const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
 // Long reflection strips in the probe, not painted onto car textures.
 const stripMat=new THREE.MeshBasicMaterial({color:new THREE.Color(3.3,3.1,2.8),side:THREE.DoubleSide});
 for(const x of [-2.8,2.8]){const strip=new THREE.Mesh(new THREE.PlaneGeometry(.65,9),stripMat);strip.rotation.x=Math.PI/2;strip.position.set(x,5,0);room.add(strip);}
 const target=pmrem.fromScene(room,.035);room.dispose();pmrem.dispose();return target;}
 let env=makeEnvironment();scene.environment=env.texture;scene.environmentIntensity=.68;
 scene.add(new THREE.HemisphereLight(0xe1e8f3,0x77716a,.74));
 // All cars use one lit display bay.
 const lights=new Map();
 {
  const id=selected;
  // Allow headroom for the reflection strips on upward-facing panels.
  const z=BAY[id],l=new THREE.SpotLight(0xfffcf7,165,26,Math.PI/3.1,.74,2);
  l.position.set(0,7.6,z+1.8);l.target.position.set(0,.2,z);l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.camera.near=.2;l.shadow.camera.far=18;l.shadow.bias=-.0002;l.shadow.normalBias=.035;scene.add(l,l.target);lights.set(id,l);
  const fill=new THREE.PointLight(0xd6e5ff,28,16,2);fill.position.set(4.2,3.4,z-2.4);scene.add(fill);
 }
 renderer.shadowMap.needsUpdate=true;
 const shadowMap=contactTexture();
 for(const id of CAR_IDS){
  const p=new THREE.Group();p.position.set(0,0,BAY[id]);p.visible=id===selected;scene.add(p);
  const blob=new THREE.Mesh(new THREE.PlaneGeometry(3.5,5.6),new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.78,polygonOffset:true,polygonOffsetFactor:-2}));blob.rotation.x=-Math.PI/2;blob.position.y=.022;p.add(blob);
  const model=new THREE.Group();p.add(model);cars.set(id,{id,p,model,raw:null,key:null,bounds:null});clickGroups.push(model);model.userData.carId=id;
 }
 function resize(){invalidate();if(disposed||!gpuAwake||contextLost)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setPixelRatio(menuPixelRatio(w,h,quality==='low'?1:quality==='med'?1.25:1.5));renderer.setSize(w,h,false);camera.aspect=w/h;
  const narrow=w<720&&h>w;
  const shift=narrow ? 0 : slot ? .145 : -.153;
  camera.setViewOffset(w,h,w*shift,h*(narrow ? .20 : slot ? 0 : .105),w,h);
  camera.updateProjectionMatrix();}
 let dragAngle=0;
 let cameraTarget=V(0,1,BAY[selected]),goal=V(5.2,2.25,BAY[selected]+5.2),goalTarget=cameraTarget.clone(),fovGoal=41,fromPos=goal.clone(),fromTarget=cameraTarget.clone(),fromFov=41,moveAt=performance.now()-2000,moveDur=1000;
 camera.position.copy(goal);camera.lookAt(cameraTarget);
 let viewRear=false;
 function focus(instant=false){
  dragAngle=0;resize();
  const car=cars.get(selected),base=car.p.position;let local=V(0,.94,0),offset=V(5.45,1.55,4.7),fov=37;
  if(slot){
   const choices=loadModularChoices(selected),chosen=preview??choices[slot];let target=bySlot(car.model,slot,chosen);
   if(slot==='wheels'){let front=null;car.model.traverse(o=>{if(!front&&o.userData.sidewaysCorner==='FL')front=o;});target=front;}
   if(target){const box=new THREE.Box3().setFromObject(target,true);if(!box.isEmpty())local=box.getCenter(V(0,0,0)).sub(base);}
   if(slot==='wheels'){local=target?local:V(1,.43,1.15);offset=V(1.82,.4,1.04);fov=32;}
   else if(slot==='camber'){
    const big=selected==='subie';
    local=V(0,big?1.03:.7,0);offset=V(0,.06,(big?7.2:5.85)*(viewRear?-1:1));fov=36;
   }
   else if(slot==='paint'){local=V(0,.95,0);offset=V(4.9,1.65,4.8);fov=39;}
   else if(slot==='front_fenders'){if(!target)local=V(0,.75,1.25);offset=V(3.3,1.2,2.5);fov=35;}
   else if(slot==='rear_fenders'){if(!target)local=V(0,.85,-1.15);offset=V(3.3,1.2,-2.5);fov=35;}
   else if(slot==='side_skirts'){if(!target)local=V(0,.35,0);offset=V(3.8,.65,.9);fov=38;}
   else if(slot==='hood'){if(!target)local=V(0,1.05,1.35);offset=V(2.6,2.1,2.6);fov=37;}
   else if(slot==='deck_spoiler'){if(!target)local=V(0,1.3,-1.9);offset=V(3.15,1.2,-3.35);fov=37;}
   else if(slot==='spoiler'){if(!target)local=V(0,1.3,-1.9);offset=V(3.45,1.1,-3.9);fov=37;}
   else if(['exhaust','diffuser','rear_bumper','rear_canards'].includes(slot)){if(!target)local=V(0,.35,-1.9);offset=V(2.75,.7,-3.3);fov=34;}
   else if(slot==='turbo'){if(!target)local=V(0,1.0,1.25);offset=V(3.2,2.5,3.45);fov=37;}
   else {if(!target)local=V(0,.35,1.9);offset=V(2.75,.85,3.2);fov=35;}
   // Leave room for both ends of the car when previewing finishes.
   if(slot==='paint')offset.multiplyScalar(1.06);
  }
  const portrait=host.clientWidth<720&&camera.aspect<1;
  if(!slot||slot==='paint'){
   offset.multiplyScalar(portrait?Math.max(1.88,1.12/camera.aspect):Math.max(1.20,1.82/camera.aspect));
  }else offset.multiplyScalar(portrait?2.45:Math.max(1.13,1.6/camera.aspect));
  // Keep the camera inside the warehouse even on narrow screens.
  const distance=offset.length();
  if(distance>9.6){
   fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(fov/2))*distance/9.6));
   offset.setLength(9.6);
  }
  fromPos.copy(camera.position);fromTarget.copy(cameraTarget);fromFov=camera.fov;goalTarget.copy(base).add(local);goal.copy(goalTarget).add(offset);fovGoal=fov;moveAt=performance.now();
  moveDur=(instant||matchMedia('(prefers-reduced-motion: reduce)').matches)?1:clamp(fromPos.distanceTo(goal)*100,700,1650);
 }
 function updateCar(id,choices=loadModularChoices(id)){
  const car=cars.get(id);if(!car.raw)return false;
  if(choices.wheels!=='stock'&&!wheelSetsReady())choices={...choices,wheels:'stock'};
  const key=modularSelectionKey(choices);if(car.key===key)return true;
  const fitted=assembleSidewaysCar(car.raw,choices),stock=car.bounds;
  const factor=4.65/Math.max(stock.max.z-stock.min.z,1e-4);
  fitted.scale.setScalar(factor);const center=stock.getCenter(V(0,0,0));
  let ground=Infinity;car.raw.scene.traverse(o=>{if(o.userData.sidewaysCorner){const b=new THREE.Box3().setFromObject(o,true);if(!b.isEmpty())ground=Math.min(ground,b.min.y);}});
  fitted.position.set(-center.x*factor,-(Number.isFinite(ground)?ground:stock.min.y)*factor,-center.z*factor);
  function garageMaterial(m){
   if(m && 'envMapIntensity' in m)m.envMapIntensity=1.0;
   return m;
  }
  fitted.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.material=Array.isArray(o.material)?o.material.map(garageMaterial):garageMaterial(o.material);}});
  releaseMenuGPU(car.model,fitted);car.model.clear();car.model.add(fitted);car.model.updateWorldMatrix(true,true);car.key=key;renderer.shadowMap.needsUpdate=true;invalidate();return true;
 }
 let wheelRequest=null,wheelError=false;
 function fetchWheels(){
  if(wheelSetsReady()||wheelRequest)return;
  wheelError=false;
  wheelRequest=loadWheelSets(loader).then(()=>{
   if(disposed)return;
   applyPreview();
   if(slot==='wheels')focus(true);
  }).catch(e=>{
   wheelError=true;
   console.error('[warehouse] wheel catalog',e);
  }).finally(()=>{wheelRequest=null;if(!disposed)refresh();});
 }
 // Decode only the latest selection when the user scrolls through the list.
 // Never retain a failed promise, or let a late response replace the chosen car.
 let loadTimer;
 function load(car){
  clearTimeout(loadTimer);
  if(car.raw&&!car.error)return;
  car.error=null;
  refresh();
  loadTimer=setTimeout(async()=>{
   if(disposed||selected!==car.id||pending.has(car.id))return;
   pending.set(car.id,true);
   try{
    const raw=await loadVehicle(loader,car.id);
    if(disposed||selected!==car.id)return;
    car.raw=raw;
    car.bounds=new THREE.Box3().setFromObject(raw.scene,true);
    carLoaded++;
    if(slot==='wheels'||loadModularChoices(car.id).wheels!=='stock')fetchWheels();
    updateCar(car.id,previewChoices(loadModularChoices(car.id)));
    focus(true);
   }catch(e){
    if(disposed || selected!==car.id)return;
    car.error=e;car.raw=null;car.key=null;
    console.error('[warehouse] car load',car.id,e);
   }finally{
    pending.delete(car.id);
    if(!disposed)refresh();
   }
  },80);
 }
 q('[data-retry]').onclick=()=>load(cars.get(selected));
 function refresh(){
  const car=cars.get(selected),choices=loadModularChoices(selected);
  host.classList.toggle('shopping',!!slot);
  q('[data-info]').hidden=slot==='wheels';
  q('[data-name]').textContent=TITLES[selected];
  const profile=launch.find(c=>c.id===selected);
  const turbo=previewChoices(choices).turbo||'none';
  const kit={none:'STOCK',single:'SINGLE TURBO',twin:'TWIN TURBO'}[turbo];
  q('[data-class]').textContent=profile.sub.toUpperCase()+' · '+profile.chassis.mass+' KG · DRY · BASE TUNE / '+kit+(turbo!==choices.turbo?' PREVIEW':'');
  for(const [name,{stock,total,text,gain,hint}] of Object.entries(ratings(profile,turbo))){
   const meter=meters.get(name);
   meter.parentNode.title=hint;
   meter.style.setProperty('--base',(name==='Power'?stock:total)+'%');
   meter.style.setProperty('--rating',total+'%');
   meter.previousElementSibling.previousElementSibling.textContent=text;
   meter.previousElementSibling.textContent=gain>0?'+'+gain:'';
   meter.setAttribute('aria-valuenow',total.toFixed(2));
   meter.setAttribute('aria-valuetext',text+(gain>0?', including '+gain+' kW from upgrades':''));
  }
  q('[data-credits]').textContent=wallet().toLocaleString()+' CR';
  const launchButton=document.getElementById('launch');
  if(launchButton && mode==='cars'){
   launchButton.dataset.carReady=String(!!car.raw&&!car.error&&!contextLost);
   launchButton.disabled=launchButton.dataset.carReady==='false'||launchButton.dataset.roundLocked==='true';
  }
  q('[data-retry]').hidden=!car.error||contextLost;
  q('[data-loading]').hidden=mode!=='loading'&&!contextLost&&!!car.raw&&!car.error;
  q('[data-loading]').textContent=mode==='loading'?'Loading track selector…':contextLost?'Graphics memory exhausted. Waiting for WebGL recovery; if it does not recover, reload this tab.':car.error?'Unable to load '+TITLES[selected]+'. Retry or select another car.':'Loading '+TITLES[selected]+'…';
  for(const b of q('[data-cars]').querySelectorAll('button')){b.setAttribute('aria-pressed',String(b.dataset.car===selected));if(b.dataset.car)b.disabled=false;}
  q('[data-parts]').hidden=!slot;q('[data-custom]').textContent=slot?'CAR COLLECTION':'UPGRADE CAR';q('[data-custom]').disabled=!car.raw||!!car.error;q('[data-drive]').disabled=!car.raw||!!car.error;
  const top=document.getElementById('sidewaysUpgradeGarage');if(top){top.disabled=!car.raw;top.textContent=slot?'BACK TO PLAY':'GARAGE';}
  if(!slot)return;
  for(const b of q('[data-categories]').querySelectorAll('button')){
   b.setAttribute('aria-pressed',String(b.dataset.slot===slot));
   b.classList.toggle('installed',b.dataset.slot==='camber'?!!(choices.frontCamber||choices.rearCamber):!['none','stock'].includes(choices[b.dataset.slot]));
  }
  q('[data-alignment]').hidden=slot!=='camber';
  q('[data-part-options]').hidden=slot==='camber';
  if(slot==='camber'){
   showAngles();
   const same=choices.frontCamber===preview.frontCamber&&choices.rearCamber===preview.rearCamber;
   q('[data-buy]').disabled=same||!car.raw;
   q('[data-buy]').textContent=same?'EQUIPPED':'APPLY CAMBER · FREE';
   return;
  }
  const item=catalogFor(selected)[slot].find(i=>i.id===preview);if(!item)return;
  const owned=owns(selected,slot,item.id),fitted=choices[slot]===item.id,locked=(item.id==='champion'&&!owned)||(item.requires&&!owns(selected,slot,item.requires));
  q('[data-current-slot]').textContent=SLOT_NAMES[slot];q('[data-part]').textContent=item.label;
  const lockLabel=item.id==='champion'?'Win bronze in all five rounds':'Requires single turbo';
  q('[data-detail]').textContent=fitted?'Currently fitted':locked?lockLabel:owned?'Owned · free to install':item.price.toLocaleString()+' CR';
  const gain=ratings(profile,turbo).Power.gain;
  q('[data-effect]').textContent=slot==='paint'?'Cosmetic finish':slot==='wheels'?(wheelError?'Select a wheel to retry the download.':wheelSetsReady()?'Fits all four corners · stock tire diameter':'Loading wheel models…'):gain?'+'+gain+' kW over stock':'Stock power';
  const swatches=q('[data-swatches]');
  if(swatches.dataset.view!==slot+selected+preview){
   swatches.dataset.view=slot+selected+preview;swatches.replaceChildren();
   swatches.classList.toggle('wh-wheels',slot==='wheels');
   if(slot==='wheels')for(const variant of catalogFor(selected).wheels){
    const b=document.createElement('button');
    b.type='button';b.dataset.wheel=variant.id;b.textContent=variant.label;
    b.setAttribute('aria-pressed',String(preview===variant.id));
    b.onclick=()=>{preview=variant.id;q('[data-message]').textContent='';fetchWheels();applyPreview();};
    swatches.append(b);
   }
   if(slot==='paint')for(const p of catalogFor(selected).paint){
    const b=document.createElement('button');b.title=p.label;b.setAttribute('aria-label',p.label);
    b.style.background=p.color||'linear-gradient(135deg,#fff 49%,#121417 51%)';
    if(p.id==='forged')b.style.background='repeating-linear-gradient(45deg,#202126 0 3px,#666 3px 5px)';
    b.setAttribute('aria-pressed',String(preview===p.id));
    b.onclick=()=>{preview=p.id;q('[data-message]').textContent='';applyPreview();};swatches.append(b);
   }
  }
  const buy=q('[data-buy]');buy.disabled=(slot==='wheels'&&preview!=='stock'&&!wheelSetsReady())||!car.raw||fitted||locked||(!owned&&wallet()<item.price);
  buy.textContent=fitted?'EQUIPPED':locked?'LOCKED':owned?'EQUIP':wallet()<item.price?'INSUFFICIENT CR':'BUY & FIT · '+item.price.toLocaleString()+' CR';
 }
 const ranges=[...hud.querySelectorAll('[data-angle]')];
 function showAngles(){
  for(const input of ranges){
   const degrees=preview[input.dataset.angle];
   input.value=degrees;
   input.previousElementSibling.textContent=(degrees>0?'+':'')+degrees.toFixed(1)+'°';
  }
 }
 let redraw=0;
 for(const input of ranges){
  Object.assign(input,CAMBER);
  input.oninput=()=>{
   preview[input.dataset.angle]=input.valueAsNumber;
   q('[data-message]').textContent='';
   showAngles();
   const rear=input.dataset.angle==='rearCamber';
   if(viewRear!==rear){viewRear=rear;focus();}
   if(!redraw)redraw=requestAnimationFrame(()=>{redraw=0;if(slot==='camber')applyPreview();});
  };
 }
 const angles=({frontCamber,rearCamber})=>({frontCamber,rearCamber});
 q('[data-level]').onclick=()=>{q('[data-message]').textContent='';preview={frontCamber:0,rearCamber:0};applyPreview();};
 function previewChoices(choices){
  if(!slot)return choices;
  return slot==='camber'?{...choices,...preview}:{...choices,[slot]:preview};
 }
 function applyPreview(){updateCar(selected,previewChoices(loadModularChoices(selected)));refresh();}
 function selectSlot(key){
  if(key==='camber'){
   slot=key;viewRear=false;preview=angles(loadModularChoices(selected));
   q('[data-message]').textContent='';applyPreview();focus();
   q('[data-alignment]').scrollIntoView({block:'nearest'});
   return;
  }
  if(!catalogFor(selected)[key])return;
  slot=key;
  if(slot==='wheels')fetchWheels();
  const options=catalogFor(selected)[slot];
  const current=loadModularChoices(selected)[key];
  preview=options.length===2&&current===options[0].id?options[1].id:current;q('[data-message]').textContent='';applyPreview();focus();}
 function listSlots(){const rail=q('[data-categories]');rail.replaceChildren();for(const key of ['paint','camber',...Object.keys(catalogFor(selected)).filter(k=>k!=='paint')]){const b=document.createElement('button');b.type='button';b.dataset.slot=key;b.textContent=key==='camber'?'Camber':SLOT_NAMES[key];b.onclick=()=>selectSlot(key);rail.append(b);}}
 function closeParts(){if(!slot)return;slot=null;preview=null;updateCar(selected);refresh();focus();}
 function toggle(){if(!cars.get(selected).raw)return;if(slot)closeParts();else{document.getElementById('eventPanel').hidden=true;document.getElementById('gTools').hidden=true;listSlots();selectSlot('paint');}}
 function cyclePart(dir){if(!slot||slot==='camber')return;const list=catalogFor(selected)[slot],i=list.findIndex(p=>p.id===preview);preview=list[(i+dir+list.length)%list.length].id;q('[data-message]').textContent='';applyPreview();focus();}
 function select(id,notify=true){
  if(!cars.has(id))return;
  if(id===selected){if(cars.get(id).error)load(cars.get(id));return;}
  const was=slot;closeParts();const old=cars.get(selected);old.p.visible=false;releaseMenuGPU(old.model);old.model.clear();old.raw=null;old.key=null;old.bounds=null;selected=id;cars.get(id).p.visible=true;renderer.shadowMap.needsUpdate=true;if(notify)opts.onSelect?.(id);
  if(was){listSlots();selectSlot(was==='camber'||Object.hasOwn(catalogFor(id),was)?was:'paint');}else{refresh();focus();}
  reveal();load(cars.get(id));
 }
 for(const id of CAR_IDS){const b=document.createElement('button');b.type='button';b.dataset.car=id;b.textContent=TITLES[id];const type=document.createElement('small');type.textContent=launch.find(c=>c.id===id).sub;b.append(type);b.onclick=()=>select(id);q('[data-cars]').append(b);}
 for(const id of locked){
  const b=document.createElement('button'),img=document.createElement('img');
  b.type='button';b.disabled=true;b.setAttribute('aria-label','Locked car');
  img.src='src/models/roster/'+id+'.png';img.alt='';
  b.append(img,'🔒 LOCKED');q('[data-cars]').append(b);
 }
 for(const b of hud.querySelectorAll('[data-step]')){
  b.onclick=()=>select(CAR_IDS[(CAR_IDS.indexOf(selected)+Number(b.dataset.step)+CAR_IDS.length)%CAR_IDS.length]);
 }
 const strip=q('[data-cars]');
 strip.addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){strip.scrollLeft+=e.deltaY;e.preventDefault();}},{passive:false});
 function reveal(){strip.querySelector('[data-car="'+selected+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'});}
 requestAnimationFrame(reveal);

 q('[data-prev]').onclick=()=>cyclePart(-1);q('[data-next]').onclick=()=>cyclePart(1);q('[data-custom]').onclick=toggle;q('[data-back]').onclick=closeParts;
 q('[data-buy]').onclick=()=>{
  if(!slot)return;
  if(slot==='camber'){
   const saved=saveAlignment(selected,preview.frontCamber,preview.rearCamber);
   q('[data-message]').textContent=saved?'Alignment saved.':storageError();
   applyPreview();return;
  }
  const r=purchaseOrEquip(selected,slot,preview);q('[data-message]').textContent=r.message;if(r.ok){applyPreview();opts.onSelect?.(selected);}refresh();};
 q('[data-reset]').onclick=()=>{if(!resetToStock(selected)){q('[data-message]').textContent=storageError();return;}preview=slot==='camber'?angles(loadModularChoices(selected)):loadModularChoices(selected)[slot];applyPreview();opts.onSelect?.(selected);q('[data-message]').textContent='Stock fitted. Owned parts retained.';focus();};
 q('[data-drive]').onclick=()=>{closeParts();opts.onAction?.();};
 const top=document.getElementById('sidewaysUpgradeGarage');if(top){top.onclick=toggle;top.disabled=true;}
 const ray=new THREE.Raycaster(),p2=new THREE.Vector2();let start=null;
 canvas.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY,last:e.clientX,moved:false};canvas.setPointerCapture(e.pointerId);opts.onFirstTouch?.();});
 canvas.addEventListener('pointermove',e=>{if(!start)return;if(Math.abs(e.clientX-start.x)+Math.abs(e.clientY-start.y)>7)start.moved=true;if(start.moved){dragAngle+=(e.clientX-start.last)*.007;invalidate();start.last=e.clientX;}});
 canvas.addEventListener('pointerup',e=>{if(start&&!start.moved){const r=canvas.getBoundingClientRect();p2.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(p2,camera);for(const hit of ray.intersectObjects([cars.get(selected).model],true)){let o=hit.object;while(o&&!o.userData.carId)o=o.parent;if(o){select(o.userData.carId);break;}}}start=null;});
 canvas.addEventListener('pointercancel',()=>{start=null;});
 // Validate each shadow-map rebuild, not every frame. PCF uses depth
 // comparison samplers in r187. If the driver rejects that combination,
 // rebuild as Basic (regular depth sampler), then retain the baked lighting
 // and contact shadow even on a device with no working dynamic shadows.
 let shadowMode='PCF',checkedShadowBuilds=0;
 function clearGarageShadowMaps(){for(const light of lights.values()){light.shadow.map?.depthTexture?.dispose();light.shadow.map?.dispose();light.shadow.map=null;light.shadow.mapPass?.dispose();light.shadow.mapPass=null;}scene.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)m.needsUpdate=true;});renderer.shadowMap.needsUpdate=true;}
 function renderWarehouse(){
  const check=renderer.shadowMap.enabled&&renderer.shadowMap.needsUpdate,gl=renderer.getContext();
  function errors(){const out=[];for(let i=0;i<16;i++){const e=gl.getError();if(e===gl.NO_ERROR)break;out.push(e);}return out;}
  if(check)errors();renderer.render(scene,camera);
  if(!check||gl.isContextLost())return;
  checkedShadowBuilds++;let issues=errors();if(!issues.includes(gl.INVALID_OPERATION))return;
  if(renderer.shadowMap.type===THREE.PCFShadowMap){console.warn('[warehouse] PCF unavailable; using compatible depth shadows.');shadowMode='Basic';renderer.shadowMap.type=THREE.BasicShadowMap;clearGarageShadowMaps();renderer.render(scene,camera);issues=errors();}
  if(issues.includes(gl.INVALID_OPERATION)){console.warn('[warehouse] dynamic shadows unavailable; baked lighting/contact shadows retained.');shadowMode='Baked';renderer.shadowMap.enabled=false;clearGarageShadowMaps();renderer.render(scene,camera);}
 }
 // Once the camera arrives, keep the last frame until the view changes.
 function invalidate(){
  if(!frame&&visible&&mode==='cars'&&!disposed&&!contextLost&&gpuAwake)frame=requestAnimationFrame(loop);
 }
 function loop(t){frame=0;if(!visible||mode!=='cars'||disposed||contextLost||!gpuAwake)return;
  const k=ease(clamp((t-moveAt)/moveDur,0,1));cameraTarget.lerpVectors(fromTarget,goalTarget,k);camera.position.lerpVectors(fromPos,goal,k);camera.fov=THREE.MathUtils.lerp(fromFov,fovGoal,k);
  if(k===1&&dragAngle){
   const off=camera.position.clone().sub(cameraTarget).applyAxisAngle(V(0,1,0),dragAngle);
   camera.position.copy(cameraTarget).add(off);
  }
  camera.lookAt(cameraTarget);camera.updateProjectionMatrix();renderWarehouse();if(k<1)invalidate();
 }
 function sleepWarehouse(){
  if(frame)cancelAnimationFrame(frame);frame=0;
  if(!gpuAwake)return;gpuAwake=false;releaseMenuGPU(scene);
  if(!contextLost){renderer.setSize(1,1,false);env.dispose();scene.environment=null;}
 }
 function setWarehouse(on){canvas.hidden=!on||contextLost;hud.hidden=!on;host.classList.toggle('warehouse-mode',on);
  if(on&&visible){if(!gpuAwake&&!contextLost){env=makeEnvironment();scene.environment=env.texture;gpuAwake=true;renderer.shadowMap.needsUpdate=true;}resize();if(!frame&&!contextLost)frame=requestAnimationFrame(loop);}else sleepWarehouse();}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;gpuAwake=false;if(frame)cancelAnimationFrame(frame);frame=0;canvas.hidden=true;refresh();});
 canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;gpuAwake=false;env.dispose();scene.environment=null;if(visible&&mode==='cars')setWarehouse(true);refresh();});

 function previewTrack(){fallback.style.backgroundImage='url(src/track-previews/'+(TRACK_IDS.includes(track)?track:'sideways')+'.png)';}
 function toCars(){++transition;fallback.hidden=true;mode='cars';trackView?.setVisible(false);trackCanvas.hidden=true;setWarehouse(visible);opts.onMode?.('cars');refresh();focus(true);}
 async function toTracks(){
  if(mode!=='cars'||!cars.get(selected).raw)return;
  closeParts();const token=++transition;mode='loading';q('[data-loading]').hidden=false;q('[data-loading]').textContent='Loading track selector…';q('[data-drive]').disabled=true;sleepWarehouse();canvas.hidden=true;
  try{
   if(!trackPromise)trackPromise=import('./showroom.js').then(({createShowroom})=>createShowroom(trackCanvas,{...opts,trackOnly:true,onBackToWarehouse:toCars,onTrack:id=>{track=id;opts.onTrack?.(id);},onMode:m=>{if(m==='tracks')opts.onMode?.('tracks');}})).then(v=>trackView=v).catch(e=>{trackPromise=null;throw e;});
   const v=await trackPromise;if(disposed||token!==transition)return;mode='tracks';setWarehouse(false);trackCanvas.hidden=false;v.setQuality(quality);v.setTrack(track);v.jumpToTracks();v.setVisible(visible);
  }catch(e){console.error('[warehouse] track selector',e);if(token===transition){mode='tracks';setWarehouse(false);previewTrack();fallback.hidden=!visible;opts.onMode?.('tracks');}}
 }
 function key(e){
  if(visible&&e.code==='Escape'&&slot==='camber'&&e.target?.matches?.('[data-angle]')){
   closeParts();e.preventDefault();return;
  }
  if(!visible||!document.getElementById('raceLoading').hidden||(mode!=='cars'&&!(mode==='tracks'&&!trackView))||e.repeat||e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open],.modal:not([hidden]),#swEditorShell:not([hidden])')||e.target?.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName))return;
  if(mode==='tracks'&&!trackView){if(['ArrowLeft','KeyA'].includes(e.code))api.stepTrack(-1);else if(['ArrowRight','KeyD'].includes(e.code))api.stepTrack(1);else if(['Escape','KeyS'].includes(e.code))toCars();else if(['KeyW','KeyE','Enter'].includes(e.code)&&e.target?.tagName!=='BUTTON')opts.onRace?.();else return;e.preventDefault();e.stopImmediatePropagation();return;}
  if(!document.getElementById('gTools').hidden||!document.getElementById('eventPanel').hidden)return;
  if(e.code==='KeyG'){toggle();}
  else if(e.code==='Escape'&&slot){closeParts();}
  else if(e.code==='ArrowLeft'||e.code==='KeyA'){if(slot)cyclePart(-1);else select(CAR_IDS[(CAR_IDS.indexOf(selected)+CAR_IDS.length-1)%CAR_IDS.length]);}
  else if(e.code==='ArrowRight'||e.code==='KeyD'){if(slot)cyclePart(1);else select(CAR_IDS[(CAR_IDS.indexOf(selected)+1)%CAR_IDS.length]);}
  else if((e.code==='KeyE'||(e.code==='Enter'&&e.target?.tagName!=='BUTTON'))&&!slot){opts.onAction?.();}
  else return;e.preventDefault();e.stopImmediatePropagation();
 }
 const refit=()=>focus(true);
 window.addEventListener('keydown',key,true);window.addEventListener('resize',refit);
 trackCanvas.hidden=true;refresh();focus(true);
 // Other cars load on demand.
 load(cars.get(selected));
 let creditTimer=setInterval(()=>{if(visible&&mode==='cars')refresh();},1200);
 // Warm the shared catalog once the initial car is usable, including the
 // case where a purchased wheel is already fitted on the next selection.
 const warmWheels=setTimeout(()=>{if(!disposed && visible && !wheelError)fetchWheels();},1800);
 const api={
  isWarehouse:true,mode:()=>mode==='tracks'?'tracks':mode==='loading'?'fly':'cars',getAim:()=>({kind:'drivecar',id:selected}),setSelectedCar:id=>select(id,false),setMods(){},refreshUpgrades(id){if(!id||id===selected){if(slot)applyPreview();else updateCar(selected);refresh();}else if(cars.has(id))updateCar(id);},
  setTrack(id){track=id;trackView?.setTrack(id);if(!fallback.hidden)previewTrack();},getTrack:()=>trackView?.getTrack()||track,stepTrack(dir){if(trackView)trackView.stepTrack(dir);else if(mode==='tracks'){let i=TRACK_IDS.indexOf(track);track=TRACK_IDS[(Math.max(0,i)+dir+TRACK_IDS.length)%TRACK_IDS.length];previewTrack();opts.onTrack?.(track);}},flyToTracks:toTracks,flyToCars:toCars,
  setQuality(q){quality=q;resize();trackView?.setQuality(q);},setVisible(on){visible=!!on;if(mode==='tracks'){setWarehouse(false);trackView?.setVisible(visible);fallback.hidden=!!trackView||!visible;}else if(mode==='cars'){setWarehouse(visible);}else if(!visible){setWarehouse(false);}},
  garageAudit(){return {version:REV,mode,selected,carLoaded,architectureCorrected:zUp,warehouseBounds:[warehouseBounds.min.toArray(),warehouseBounds.max.toArray()],shadowMode,checkedShadowBuilds,cars:[...cars.values()].map(c=>({id:c.id,loaded:!!c.raw,wheelSet:c.model.children[0]?.children.find(o=>o.userData.sidewaysCorner)?.userData.sidewaysVariant||"stock",choices:loadModularChoices(c.id)}))};},
  dispose(){disposed=true;clearTimeout(warmWheels);clearTimeout(loadTimer);carDraco.dispose();visible=false;++transition;clearInterval(creditTimer);cancelAnimationFrame(frame);window.removeEventListener('resize',refit);window.removeEventListener('keydown',key,true);trackView?.dispose();env.dispose();shadowMap.dispose();const geo=new Set(),mat=new Set(),tex=new Set();for(const r of [scene,...[...cars.values()].flatMap(c=>c.raw?.scenes||[])])r.traverse(o=>{if(o.isMesh){geo.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){mat.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v);}}});geo.forEach(x=>x.dispose());mat.forEach(x=>x.dispose());tex.forEach(x=>x.dispose());renderer.dispose();canvas.remove();hud.remove();style.remove();fallback.remove();host.classList.remove('warehouse-mode');}
 };
 window.__warehouseGarage=api;return api;
}
