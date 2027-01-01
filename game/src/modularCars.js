import {fitWheelSet} from './wheelSets.js';
import {prepareCar} from './prepareCar.js';
import {alignWheels} from './wheelAlignment.js';
import {loadModularChoices} from './progression.js';
import {applyFinish} from './finishes.js';
export {loadModularChoices};
export const modularSelectionKey=choices=>JSON.stringify(choices);
export const modularAssetURL=id=>'src/models/roster/'+id+'.glb';

export function assembleSidewaysCar(gltf,choices={}){
 const root=gltf.scene.clone(true);
 applyFinish(root,root.userData.sidewaysCar,choices.paint);
 fitWheelSet(root,choices.wheels);
 alignWheels(root,choices);
 return root;
}

// Share prepared models between selection and driving. Only a few need to
// remain resident, and an interrupted download must never poison the cache.
const prepared=new Map(),inFlight=new Map();
export async function loadVehicle(loader,id){
 if(prepared.has(id)){
  const car=prepared.get(id);
  prepared.delete(id);prepared.set(id,car);
  return car;
 }
 if(inFlight.has(id))return inFlight.get(id);
 const request=(async()=>{
  let raw;
  for(let i=0;i<3;i++){
   try{
    raw=await loader.loadAsync(modularAssetURL(id)+(i?'?retry='+i:''));
    break;
   }catch(e){
    if(i===2)throw e;
    await new Promise(resolve=>setTimeout(resolve,300*(i+1)));
   }
  }
  const car=prepareCar(raw,id);
  prepared.set(id,car);
  if(prepared.size>3)prepared.delete(prepared.keys().next().value);
  return car;
 })().finally(()=>inFlight.delete(id));
 inFlight.set(id,request);
 return request;
}
