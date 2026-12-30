import {unzipSync} from '../vendor/fflate.js';
self.onmessage=async({data})=>{
 try{
  const seen=new Set();let total=0;
  const entries=unzipSync(new Uint8Array(await data.arrayBuffer()),{filter:f=>{
   if(!/^(track\.glb|collision\.glb|track\.json|vegetation\.json|vegetation-library\.glb)$/i.test(f.name))return false;
   const key=f.name.toLowerCase();
   if(seen.has(key))throw Error('Duplicate '+key);
   seen.add(key);
   if((total+=f.originalSize)>1800000000)throw Error('Map exceeds 1.8 GB unpacked');
   return true;
  }});
  const parts={};
  for(const [name,value] of Object.entries(entries))parts[name.toLowerCase()]=new Blob([value]);
  self.postMessage({parts});
 }catch(e){self.postMessage({error:e.message})}
};
