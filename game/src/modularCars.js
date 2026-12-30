import {catalogFor,stockChoices,loadModularChoices} from './progression.js';
import {alignWheels} from './wheelAlignment.js';
import {applyFinish} from './finishes.js';
export {loadModularChoices};
const data=o=>o.userData||{};
function find(root,predicate){let result=null;root?.traverse(o=>{if(!result&&predicate(o))result=o;});return result;}
const variant=(o,slot,id)=>data(o).sidewaysSlot===slot&&data(o).sidewaysVariant===id;
const catalogRoot=gltf=>gltf.scenes.map(s=>find(s,o=>o.name==='SIDEWAYS_UPGRADES')).find(Boolean);
export function modularOptions(gltf){
 const base=find(gltf.scene,o=>o.name==='SIDEWAYS_CAR');if(!base)return {};
 return Object.fromEntries(Object.entries(catalogFor(data(base).sidewaysCar)).map(([k,v])=>[k,v.map(o=>o.id)]));
}
// Model leaves are from the supplied stock and built E46, not generated
// approximations. Material-separated multi-primitives move together.
const e46Leaf=(root,sourceId)=>find(root,o=>o.name.endsWith('__E46_'+sourceId));
const E46_PANELS={
 front_fenders:{variant:'fitted',built:[134,459],paint:true,section:'fender'},
 front_bumper:{variant:'fitted',built:[134,459],paint:true,section:'bumper'},
 rear_fenders:{variant:'fitted',built:[132,464],paint:true,section:'rear'},
 side_skirts:{variant:'fitted',built:[133,135,0,6,469]},
 hood:{variant:'vented',stock:[177],built:[450],paint:true},
 deck_spoiler:{variant:'fitted',built:[77]},
 exhaust:{variant:'track',stock:[235,233],built:[71,69]}
};
// Disconnected authored mesh islands: fender, bumper corner and rear quarter.
// Face ranges were derived from the original decoded Draco topology. They
// partition both front sides exactly, and omit two stray rear-panel triangles.
const E46_FACE_SECTIONS={"134":{"fender":[[[0,1858],[2820,1]],[[264,832]]],"bumper":[[[1858,962]],[[0,264]]]},"459":{"fender":[[[0,1858],[2820,1]],[[264,832]]],"bumper":[[[1858,962]],[[0,264]]]},"132":{"rear":[[[0,2356],[2357,1]],[[0,1440]]]},"464":{"rear":[[[0,2356],[2357,1]],[[0,1440]]]}};
function e46Section(node,source,key){
 const masks=E46_FACE_SECTIONS[source]?.[key];if(!masks)return;
 const meshes=[];node.traverse(o=>{if(o.isMesh)meshes.push(o);});
 if(meshes.length!==masks.length)throw Error('E46 panel primitive count changed: '+source);
 for(let i=0;i<meshes.length;i++){
  const mesh=meshes[i],g=mesh.geometry,old=g.index?.array;
  if(!old)throw Error('E46 source panel must be indexed');
  const verts=[],indices=[],seen=new Map();
  for(const [start,count] of masks[i]){
   if((start+count)*3>old.length)throw Error('E46 source panel triangle count changed');
   for(let j=start*3;j<(start+count)*3;j++){
    const v=old[j];if(!seen.has(v)){seen.set(v,verts.length);verts.push(v);}indices.push(seen.get(v));
   }
  }
  const sliced=g.clone();
  for(const [name,a] of Object.entries(g.attributes)){
   if(a.isInterleavedBufferAttribute)throw Error('Unexpected interleaved E46 panel attribute');
   const arr=new a.array.constructor(verts.length*a.itemSize);
   for(let k=0;k<verts.length;k++)for(let j=0;j<a.itemSize;j++)arr[k*a.itemSize+j]=a.array[verts[k]*a.itemSize+j];
   const attr=a.clone();attr.array=arr;attr.count=verts.length;attr.needsUpdate=true;
   sliced.setAttribute(name,attr);
  }
  sliced.setIndex(indices);sliced.clearGroups();sliced.setDrawRange(0,indices.length);sliced.computeBoundingBox();sliced.computeBoundingSphere();
  mesh.geometry=sliced;
 }
}
function e46BodyParts(base,catalog,picks){
 const host=find(base,o=>variant(o,'bodykit','stock'));
 const modified=find(catalog,o=>variant(o,'bodykit','forged'));
 if(!host||!modified)throw Error('Missing original E46 panel meshes');
 const hood=e46Leaf(host,177);if(!hood)throw Error('Missing original hood');
 const paint=hood.material;
 function group(slot,v){
  const part=host.clone(false);
  part.name=slot+'__'+v;part.userData={sidewaysSlot:slot,sidewaysVariant:v};
  host.add(part);return part;
 }
 // The stock cabin, doors, roof, bumpers, lights and trim remain. Paintable
 // bolt-ons use the exact original body material, not the donor's carbon map.
 host.traverse(o=>{if(o.isMesh&&o.material===paint)o.userData.sidewaysPaintable=true;});
 for(const [slot,spec] of Object.entries(E46_PANELS)){
  const chosen=picks[slot],isFitted=chosen===spec.variant;
  if(spec.stock){
   const stockGroup=group(slot,'stock');
   for(const source of spec.stock){
    const node=e46Leaf(host,source);if(!node)throw Error('Missing stock '+slot+' node '+source);
    stockGroup.add(node);
   }
   if(isFitted)stockGroup.removeFromParent();
  }
  if(!isFitted)continue;
  const fitted=group(slot,spec.variant);
  for(const source of spec.built){
   const node=e46Leaf(modified,source);
   if(!node)throw Error('Missing upgrade '+slot+' node '+source);
   const clone=node.clone(true);
   if(spec.section)e46Section(clone,source,spec.section);
   if(spec.paint)clone.traverse(o=>{if(!o.isMesh)return;
    const apply=m=>/forged carbon/i.test(m?.name||'')?paint:m;
    o.material=Array.isArray(o.material)?o.material.map(apply):apply(o.material);
    if(o.material===paint||Array.isArray(o.material)&&o.material.includes(paint))o.userData.sidewaysPaintable=true;
   });
   fitted.add(clone);
  }
 }
}
const chevellePanels={front_fenders:'Front_Fender_',rear_fenders:'Rear_Fender_',front_bumper:'Front_Bumper_',side_skirts:'Side_Skirt_'};
function fitChevelle(base,catalog,picks){
 const donor=find(catalog,o=>variant(o,'bodykit','widebody'));
 for(const [slot,prefix] of Object.entries(chevellePanels)){
  if(picks[slot]!=='fitted')continue;
  // Retain the original red shell, glazing and stripes. Only copy bolt-ons.
  const part=donor.clone(false);
  part.name=slot;part.userData={sidewaysSlot:slot,sidewaysVariant:'fitted'};
  for(const child of donor.children)if(child.name.startsWith(prefix))part.add(child.clone(true));
  if(!part.children.length)throw Error('Missing Chevelle panel '+slot);
  base.add(part);
 }
}
export function assembleSidewaysCar(gltf,choices={}){
 const stock=gltf.scene,root=stock.clone(true),base=find(root,o=>o.name==='SIDEWAYS_CAR');
 if(!base||data(base).sidewaysSchema!==2)throw Error('Missing Sideways stock/upgrade catalog v2');
 root.userData.sidewaysCatalog=2;
 if(data(base).sidewaysCar===undefined)throw Error('Missing stock car id');
 base.traverse(o=>{if(data(o).sidewaysSlot&&data(o).sidewaysVariant!=='stock')throw Error('Optional part found in stock scene: '+o.name);});
 const catalog=catalogRoot(gltf),id=data(base).sidewaysCar;
 root.userData.sidewaysCar=id;
 if(!catalog)throw Error('Missing catalog scene');
 const picks={...stockChoices(id),...choices};
 if(id==='cheby')fitChevelle(base,catalog,picks);
 // The Subie's base shell stops at the headlights and tail lights. Use
 // recessed, plain valances until the full intake / vent panels are fitted.
 if(id==='subie')for(const slot of ['front_bumper','rear_bumper']){
  if(picks[slot]!=='none')continue;
  const trim=catalog.children.find(o=>variant(o,slot,'fitted')).clone(true);
  trim.name='factory_'+slot;trim.userData={sidewaysSlot:slot,sidewaysVariant:'none'};
  const panel=trim.children[0];
  for(const child of [...panel.children])if(/Intercooler|Vanes/.test(child.name))panel.remove(child);
  panel.scale.set(.98,.86,.98);panel.position.y=.115;
  base.add(trim);
 }
 if(id==='e46')e46BodyParts(base,catalog,picks);
 const add=(slot,v)=>{
  const wide=id==='cheby'&&(slot==='splitter'?picks.front_bumper==='fitted':picks.rear_fenders==='fitted');
  const kit=wide?'widebody':'stock';
  const template=catalog.children.find(o=>variant(o,slot,v)&&data(o).sidewaysKit===kit) || catalog.children.find(o=>variant(o,slot,v)&&!data(o).sidewaysKit);
  if(!template)throw Error('Missing fitted part '+slot+'/'+v);
  const part=template.clone(true);
  // The supplied ducktail sits on top of the high wing. Mount it at
  // trunk height and taper to the deck width when the wing is removed.
  if(id==='subie'&&slot==='deck_spoiler'&&picks.spoiler==='none'){
   const lip=part.children[0];
   lip.position.set(0,-.69,.25);lip.scale.x=.78;
  }
  base.add(part);
 };
 for(const [slot,list] of Object.entries(catalogFor(id))){
  const v=picks[slot];
  if(!list.some(x=>x.id===v))throw Error('Unknown upgrade '+slot+'/'+v);
  if(slot==='paint'||(id==='cheby'&&Object.hasOwn(chevellePanels,slot)))continue;
  if(id==='e46'&&Object.hasOwn(E46_PANELS,slot))continue;
  if(v==='stock')continue;
  if(v==='none'){find(base,o=>variant(o,slot,'stock'))?.removeFromParent();continue;}
  if(slot==='turbo'){
   // BMV was supplied without separate turbo geometry. Its single kit is functional only.
   if(id!=='bmv'){add(slot,'single');if(v==='twin')add(slot,'second');}
   continue;
  }
  find(base,o=>variant(o,slot,'stock'))?.removeFromParent();
  add(slot,v);
 }
 applyFinish(root,id,picks.paint);
 const byCorner={FL:0,FR:0,RL:0,RR:0};
 root.traverse(o=>{const c=data(o).sidewaysCorner;if(!Object.hasOwn(byCorner,c))return;
  // Stock E46 tires sit inside the OEM arches; the previously supplied
  // upgrade wheels were fitted to the wider forged body. Match each pair.
  if(id==='e46'){const wide=picks[c.startsWith('F')?'front_fenders':'rear_fenders']==='fitted',stockWheel=picks.wheels==='stock';
   if(wide===stockWheel)o.position.x+=(c.endsWith('L')?1:-1)*(wide?.08:-.08);}
  o.traverse(m=>{if(m.isMesh)m.name=c+'W_'+(++byCorner[c]);});});
 for(const [c,n] of Object.entries(byCorner))if(!n)throw Error('Missing wheel '+c);
 alignWheels(root,id,picks);return root;
}
export const modularSelectionKey=(choices={})=>JSON.stringify(Object.entries(choices).sort(([a],[b])=>a.localeCompare(b)));
export const modularAssetURL=id=>'src/models/'+id+'-modular.glb?v='+(id==='cheby'?'chevelle-widebody1':id==='e46'?'e46-modular2':'warehouse6');
