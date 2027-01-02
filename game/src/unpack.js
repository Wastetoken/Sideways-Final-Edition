import {unzipSync} from '../vendor/fflate.js';
self.onmessage=async({data})=>{
 try{
  const seen=new Set();let total=0;
  const audio=data.kind==='dyno';
  const file=audio?data.file:data;
  if(audio && file.size>512*1024*1024)throw Error('Select a ZIP under 512 MiB.');
  const entries=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>{
   if(audio){
    if(!/\.mp3$/i.test(f.name)||/(^|[\\/])(?:__MACOSX|\.)/i.test(f.name))return false;
    if(f.originalSize>2*1024*1024 || (total+=f.originalSize)>192*1024*1024 || seen.size>=2000)
      throw Error('Choose a ZIP of short MP3 engine loops only.');
   }else{
    if(!/^(track\.glb|collision\.glb|track\.json|vegetation\.json|vegetation-library\.glb)$/i.test(f.name))return false;
    if((total+=f.originalSize)>1800000000)throw Error('Map exceeds 1.8 GB unpacked');
   }
   const key=f.name.toLowerCase();
   if(seen.has(key))throw Error('Duplicate '+key);
   seen.add(key);
   return true;
  }});
  const parts={};
  for(const [name,value] of Object.entries(entries))parts[name.toLowerCase().replaceAll('\\','/')]=new Blob([value]);
  self.postMessage({parts});
 }catch(e){self.postMessage({error:e.message})}
};
