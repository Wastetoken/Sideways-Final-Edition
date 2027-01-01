import {openPackage} from './package.js';
// The geometry fit and the simulation's units-per-metre are distinct for
// hand-authored maps whose exported length was normalized to a geographic route.
// The reference AE86 measures 7.063 export units after that normalization;
// Sideways normalizes its playable cars to 34/8 = 4.25 simulation metres.
const VEHICLE_FITS = Object.freeze({
 'e46214bb-afd0-4e67-88b5-b8a693b6d9bb': {initial:1.66,min:0.58,max:2.05},
 'ff5cca20-3679-47a3-8877-dd10b3edb47f': {initial:1.00,min:0.35,max:1.30}
});
const fitOverrides=new Map();
const fitKey=id=>'sideways.vehicleFit.v1.'+id;
function vehicleFit(id){
 const spec=VEHICLE_FITS[id];
 if(!spec)return 1; // ordinary Map Maker exports remain in true metres
 if(fitOverrides.has(id))return fitOverrides.get(id);
 try {
  const saved=globalThis.localStorage?.getItem(fitKey(id));
  if(saved!=null && saved!==''){
   const n=Number(saved);
   if(Number.isFinite(n))return Math.min(spec.max,Math.max(spec.min,n));
  }
 } catch {} // storage disabled: the calibrated default is still usable
 return spec.initial;
}
export async function readTrack(file){
 const head=new DataView(await file.slice(0,20).arrayBuffer());
 const u=i=>head.getUint32(i,true),len=u(12);
 if(u(0)!==0x46546c67||u(4)!==2||u(8)!==file.size||u(16)!==0x4e4f534a||len>64000000)throw Error('Expected a complete Map Maker track.glb');
 const doc=JSON.parse(await file.slice(20,20+len).text());
 const m=doc.scenes?.[doc.scene??0]?.extras?.track,pts=m?.centerline;
 if(!Array.isArray(pts)||pts.length<2||pts.length>200000||m.units!=='m'||m.axes!=='east up south'||[...doc.buffers,...doc.images??[]].some(i=>i.uri))throw Error('Open the embedded visual track.glb from a Map Maker export.');
 let lo=Infinity,hi=-Infinity,top=Infinity,bottom=-Infinity;
 for(const p of [...pts,m.start]){
  const [x,y,z]=p.position;
  if(![x,y,z,...p.forward,p.width].every(Number.isFinite)||p.width<=0||p.width>150||Math.max(Math.abs(x),Math.abs(z))>250000)throw Error('Invalid route metadata');
  lo=Math.min(lo,x);hi=Math.max(hi,x);top=Math.min(top,z);bottom=Math.max(bottom,z);
 }
 const sizeX=hi-lo+40,sizeZ=bottom-top+40,S=Math.max(2,Math.min(8,3600/Math.max(sizeX,sizeZ)));
 const map=p=>({x:2048+(p.position[0]-(lo+hi)/2)*S,y:2048+(p.position[2]-(top+bottom)/2)*S,r:p.width*S/2});
 const path=pts.map(map),bins=new Map(),cell=32*S,key=(i,j)=>i+100000*j;
 if(m.type==='circuit')path.push(path[0]);
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;
  if(!d2)continue;
  if(d2>(500*S)**2)throw Error('Gap in road centerline');
  const seg={a,b,dx,dy,d2},r=Math.max(a.r,b.r)+cell;
  for(let j=Math.floor((Math.min(a.x,b.x)-r)/cell);j<=(Math.max(a.x,b.x)+r)/cell;j++)
   for(let k=Math.floor((Math.min(a.y,b.y)-r)/cell);k<=(Math.max(a.y,b.y)+r)/cell;k++){
    const id=key(j,k);if(!bins.has(id))bins.set(id,[]);bins.get(id).push(seg);
   }
 }
 function edge(x,y){
  let best=cell;
  for(const {a,b,dx,dy,d2} of bins.get(key(Math.floor(x/cell),Math.floor(y/cell)))||[]){
   const t=Math.min(1,Math.max(0,((x-a.x)*dx+(y-a.y)*dy)/d2));
   best=Math.min(best,Math.hypot(x-a.x-t*dx,y-a.y-t*dy)-a.r-t*(b.r-a.r));
  }
  return best;
 }
 function paint(ctx,k){
  ctx.save();ctx.scale(k,k);ctx.lineCap='round';ctx.strokeStyle='#656769';
  for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];ctx.lineWidth=a.r+b.r;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
  ctx.restore();
 }
 // Untimed open routes can start at the very first cross-section.
 // Keep the rear axle on pavement without moving a timed grid or loop.
 let grid=m.start;
 if(m.type==='point-to-point' && m.start.s===0 && pts[0].s===0 && m.length>10){
  const inset=Math.min(8,m.length*.32);
  const next=pts.findIndex(p=>p.s>=inset);
  if(next>0){
   const a=pts[next-1],b=pts[next],t=(inset-a.s)/(b.s-a.s);
   const mix=(v,i)=>v+(b.position[i]-v)*t;
   grid={...a,position:a.position.map(mix),forward:b.forward};
  }
 }
 const f=grid.forward;
 // S still fits the mesh, start, edge and map to the same 4096u world.
 // P calibrates all metre-based consumers together: car, physics, wheels,
 // collision probes, cameras and tyre/smoke effects. No visual-only scaling.
 const P=S*vehicleFit(m.mapId);
 return {route95:pts,loop95:m.type==='circuit',local:true,id:'mapmaker',name:m.name||'Map Maker',mapId:m.mapId,edge,paint,world:4096,physicsScale:P,carScale:P/8,items:[],zones:[],walls:[],
 start:{...map(grid),angle:Math.atan2(f[0],-f[2])*180/Math.PI},
 visualFile:file,mesh:{url:URL.createObjectURL(file),roadMatch:'^1ROAD_[0-9]+',fit:{kind:'geo',sizeX,sizeZ,minX:lo-20,minZ:top-20,w:S*sizeX}}};
}
// Read the shipped visual/collision files directly over the same origin.
 // Retry transient connection/body failures, but do not hide a missing file.
export async function fetchPresetFile(preset,name,progress=()=>{},fetcher=fetch){
 const url=new URL('../maps/'+preset.folder+'/'+name,import.meta.url);
 let last;
 for(let attempt=1;attempt<=3;attempt++){
  progress('Reading '+preset.name+' / '+name+(attempt>1?' (retry '+attempt+'/3)':'')+'…');
  try{
   const response=await fetcher(url,{cache:'no-store'});
   if(!response.ok){
    const err=Error('HTTP '+response.status);err.permanent=response.status>=400&&response.status<500;throw err;
   }
   const blob=await response.blob();
   const expected=Number(response.headers.get('content-length'));
   if(expected>0&&!response.headers.get('content-encoding')&&blob.size!==expected)throw Error('Incomplete download');
   if(blob.size<20)throw Error('Incomplete GLB');
   const h=new DataView(await blob.slice(0,12).arrayBuffer());
   if(h.getUint32(0,true)!==0x46546c67) {const err=Error('Response is not a GLB file');err.permanent=true;throw err;}
   if(h.getUint32(8,true)!==blob.size)throw Error('Incomplete GLB download');
   return new File([blob],name,{type:'model/gltf-binary'});
  }catch(err){
   last=err;if(err.permanent||attempt===3)break;
   await new Promise(r=>setTimeout(r,250*attempt));
  }
 }
 throw Error(preset.name+' / '+name+': '+(last?.message||last)+'\n'+url.pathname+'\nKeep Start Sideways.py running and check that this map file is present.',{cause:last});
}
export function installMapMaker(play,failed=()=>{}){
 const file=document.getElementById('localFile'),btn=document.getElementById('localMap');
 async function start(files, preset = null, demo = null){
  if(btn.disabled)return;
  btn.disabled=true;
  benchmarkButton.disabled=true;
  const status=document.createElement('div');
  status.style.cssText='position:fixed;z-index:999999;inset:0;background:#101314ed;color:#e4c18a;display:grid;place-items:center;font:600 16px system-ui;letter-spacing:1px';
  status.textContent=preset?'Opening '+preset.name+'…':'Opening Map Maker track · '+(files.reduce((n,f)=>n+f.size,0)/1e6).toFixed(1)+' MB';
  document.body.append(status);
  try{
   if(demo){
    const title=demo==='ridge'?'Ridge':'Slipstream';
    status.textContent='Opening '+title+'…';
    const response=await fetch(new URL('../maps/'+demo+'.zip',import.meta.url));
    if(!response.ok)throw Error('Could not open '+title+' (HTTP '+response.status+').');
    files=[new File([await response.blob()],demo+'.zip',{type:'application/zip'})];
   }
   if(preset){
    // Sequential transfers reduce peak memory and identify the exact failed file.
    files=[];
    for(const name of ['track.glb','collision.glb'])files.push(await fetchPresetFile(preset,name,t=>status.textContent=t));
   }
   const track=await openPackage(files,readTrack);
   if(preset){if(track.mapId!==preset.mapId)throw Error('Wrong GLB for '+preset.name+' (map ID mismatch)');track.id=preset.id;track.name=preset.name;}
   if(!track.collisionFile&&!confirm('No collision.glb found. Use estimated road boundaries only? Cancel to select both files.')){URL.revokeObjectURL(track.mesh.url);return}
   status.textContent=track.collisionFile?'Loading visual and collision meshes…':'Loading visual map…';
   await play(track);document.body.dataset.collision=track.contact?'mesh':'estimated';document.body.dataset.mapmaker='loaded'}
  catch(e){failed();console.error(e);alert(e.message)}
  finally{status.remove();btn.disabled=false;benchmarkButton.disabled=false;file.value=''}
 }
 // A/B maps are separate presets, not overwrites of any shipped track.
 const presets=[
  {id:'haruna-handcrafted',name:'Mt. Haruna · Handcrafted',folder:'haruna-handcrafted',mapId:'e46214bb-afd0-4e67-88b5-b8a693b6d9bb',description:'Original hand-modelled environment'},
  {id:'haruna-procedural',name:'Mt. Haruna · Procedural 9.5',folder:'haruna-procedural',mapId:'ff5cca20-3679-47a3-8877-dd10b3edb47f',description:'Unmodified Shibukawa Map Maker export'}
 ];
 const benchmarkButton=document.createElement('button');
 benchmarkButton.id='harunaBenchmark';benchmarkButton.type='button';
 benchmarkButton.className='btn small';benchmarkButton.textContent='HARUNA A/B';
 benchmarkButton.title='Choose the handcrafted or generated Mt. Haruna track';
 (document.getElementById('gTools')||btn.parentElement).append(benchmarkButton);
 const dialog=document.createElement('dialog');dialog.id='harunaPicker';
 dialog.style.cssText='background:#141918;color:#e9e7df;border:1px solid #65716c;border-radius:8px;padding:20px;width:min(360px,calc(100vw - 48px));box-sizing:border-box;font:14px system-ui;z-index:99999';
 const title=document.createElement('h2');title.textContent='MT. HARUNA';title.style.cssText='font:600 18px system-ui;letter-spacing:2px;margin:0 0 6px';dialog.append(title);
 const sub=document.createElement('p');sub.textContent='Choose a benchmark track. Both use your selected car.';sub.style.cssText='color:#b3b9b5;margin:0 0 16px';dialog.append(sub);
 for(const preset of presets){
  const choice=document.createElement('button');choice.type='button';choice.className='btn';choice.dataset.haruna=preset.id;
  choice.style.cssText='display:block;width:100%;margin:8px 0;padding:12px;text-align:left;height:auto;white-space:normal';
  const label=document.createElement('strong');label.textContent=preset.name;choice.append(label);
  const detail=document.createElement('span');detail.textContent=preset.description;detail.style.cssText='display:block;opacity:.7;font:12px system-ui;margin-top:5px';choice.append(detail);
  choice.onclick=()=>{dialog.close();start([],preset)};dialog.append(choice);
  // Per-map calibration, applied on the next load (never resize a live body).
  const spec=VEHICLE_FITS[preset.mapId];
  const row=document.createElement('div');row.style.cssText='display:flex;gap:8px;align-items:center;margin:0 0 16px;font-size:11px;color:#b3b9b5';
  const fitLabel=document.createElement('label');fitLabel.htmlFor='vehicle-fit-'+preset.id;fitLabel.textContent='Car fit';fitLabel.title='100% is the calibrated default. 35% is the new minimum. Applies when loading the track.';
  const slider=document.createElement('input');slider.type='range';slider.id=fitLabel.htmlFor;slider.min=String(spec.min);slider.max=String(spec.max);slider.step='0.01';slider.value=String(vehicleFit(preset.mapId));slider.style.cssText='flex:1;min-width:0;accent-color:#d8b57a';
  const value=document.createElement('output');value.setAttribute('for',slider.id);value.style.cssText='min-width:38px;text-align:right';
  const reset=document.createElement('button');reset.type='button';reset.className='btn small';reset.textContent='RESET';reset.title='Restore calibrated vehicle fit';reset.style.cssText='font-size:10px;padding:4px 6px';
  const refresh=()=>{value.textContent=Math.round(Number(slider.value)/spec.initial*100)+'%';};
  const apply=()=>{
   fitOverrides.set(preset.mapId,Number(slider.value));
   try{globalThis.localStorage?.setItem(fitKey(preset.mapId),slider.value);}catch{}
   refresh();
  };
  slider.addEventListener('input',apply);reset.onclick=()=>{slider.value=String(spec.initial);apply();};
  refresh();row.append(fitLabel,slider,value,reset);dialog.append(row);
 }
 const close=document.createElement('button');close.className='btn small';close.type='button';close.textContent='CANCEL';close.style.marginTop='10px';close.onclick=()=>dialog.close();dialog.append(close);
 document.body.append(dialog);benchmarkButton.onclick=()=>dialog.showModal();
 btn.onclick=()=>file.click();file.onchange=()=>file.files.length&&start(Array.from(file.files));
 const token=new URLSearchParams(location.search).get('map');
 const demo=new URLSearchParams(location.search).get('demo');
 if(!token && ['slipstream','ridge'].includes(demo))start([],null,demo);
 if(token&&window.opener){
  const timeout=setTimeout(()=>{
   removeEventListener('message',receive);
   history.replaceState(null,'',location.pathname);
   failed();
   alert('The track transfer timed out. Save the ZIP in Map Maker, then open it with Local Map.');
  },45000);
  function receive(e){
   if(e.origin!==location.origin||e.source!==window.opener||e.data?.token!==token||!Array.isArray(e.data.files))return;
   clearTimeout(timeout);
   removeEventListener('message',receive);
   history.replaceState(null,'',location.pathname);
   start(e.data.files);
  }
  addEventListener('message',receive);window.opener.postMessage({ready:token},location.origin);
 }
}
