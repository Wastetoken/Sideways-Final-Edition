export function unzip(file){
 return new Promise((resolve,reject)=>{
  const w=new Worker(new URL('./unpack.js',import.meta.url),{type:'module'});
  w.onmessage=({data})=>{w.terminate();data.error?reject(Error(data.error)):resolve(data.parts)};
  w.onerror=e=>{w.terminate();reject(Error(e.message))};w.postMessage(file);
 });
}
export async function header(file){
 const h=new DataView(await file.slice(0,20).arrayBuffer()),u=i=>h.getUint32(i,true);
 if(u(0)!==0x46546c67||u(4)!==2||u(8)!==file.size||u(16)!==0x4e4f534a||u(12)>64000000)throw Error('Invalid or incomplete GLB');
 const doc=JSON.parse(await file.slice(20,20+u(12)).text());
 if([...doc.buffers,...doc.images??[]].some(i=>i.uri))throw Error('Only embedded GLBs are supported');
 return doc;
}
export async function openPackage(files,readTrack){
 const parts={};
 for(const f of files){
  const n=(f.name||'track.glb').toLowerCase();
  const entries=n.endsWith('.zip')?await unzip(f):{[n.endsWith('.glb')&&!['collision.glb','vegetation-library.glb'].includes(n)?'track.glb':n]:f};
  for(const [key,value] of Object.entries(entries)){
   if(Object.hasOwn(parts,key))throw Error('Select one map at a time.');
   if(['track.glb','collision.glb','track.json','vegetation.json','vegetation-library.glb'].includes(key))parts[key]=value;
  }
 }
 const visual=parts['track.glb'],collision=parts['collision.glb'];
 if(!visual)throw Error('Select a Map Maker ZIP or track.glb together with collision.glb.');
 const doc=await header(visual),m=doc.scenes?.[doc.scene??0]?.extras?.track;
 if(!m)throw Error('Missing track metadata. Select the visual track.glb.');
 if(parts['track.json']){
  const meta=JSON.parse(await parts['track.json'].text());
  if(meta.length!==m.length||JSON.stringify(meta.origin)!==JSON.stringify(m.origin))throw Error('track.json is from a different map.');
 }
 if(collision){
  const c=await header(collision),id=c.scenes?.[c.scene??0]?.extras?.mapId;
  if(id&&m.mapId&&id!==m.mapId)throw Error('Collision file belongs to another map.');
  if(!c.nodes?.some(o=>/^COLLISION_1ROAD_CONTINUOUS/.test(o.name)))throw Error('Missing continuous collision road.');
 }
 let vegetation;
 if(parts['vegetation.json']){
  const v=JSON.parse(await parts['vegetation.json'].text());
  if(!v.embedded&&v.instances?.length){
   const lib=parts['vegetation-library.glb'];
   if(!lib)throw Error('Select the ZIP and vegetation-library.glb together.');
   await header(lib);vegetation={lib,instances:v.instances};
  }
 }
 const track=await readTrack(visual);
 track.collisionFile=collision;track.vegetation=vegetation;
 return track;
}
