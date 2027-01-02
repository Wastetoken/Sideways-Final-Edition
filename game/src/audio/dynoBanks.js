// Completed runs in Output-Engine-Exporter.txt. Entries give the engine,
// variant, recorded 500 RPM grid and any ignition-cut warning on its last pair.
// Incomplete runs from the same archive must not replace a working engine.
const runs = [
  ['e30', 'BMW_S14B23_M3', 'STOCK', 2000, 7000],
  ['crown', 'crown_1jzgte', 'STOCK', 1000, 7000],
  ['fd', 'Rx-7-FD', 'STOCK', 1500, 9000],
  ['s14', 'S14-SR20DE', 'STOCK', 1000, 7000],
  ['mk4', 'Toyota_2JZ_GTE', 'STOCK', 1000, 10000, true],
  ['z350', 'vq35de', 'STOCK', 1000, 7500, true],
  ['ae86', 'AE86', 'FBO', 1000, 11000, true],
  ['e30', 'BMW_S14B23_M3', 'FBO', 2000, 7000],
  ['crown', 'crown_1jzgte', 'FBO', 1000, 7000],
  ['gt18', 'mustang18_coyote', 'FBO', 1000, 7500],
  ['fd', 'Rx-7-FD', 'FBO', 2000, 9000],
  ['s13', 'S13-SR20DE', 'FBO', 1000, 7500, true],
  ['s15', 'S15-SR20DE', 'FBO', 1000, 7500],
  ['mk4', 'Toyota_2JZ_GTE', 'FBO', 1000, 10000, true],
];
const names = {
  e30:'BMW S14B23 M3', crown:'Crown 1JZ-GTE', fd:'RX-7 FD', s14:'S14 SR20DE',
  mk4:'Toyota 2JZ-GTE', z350:'VQ35DE', ae86:'AE86', gt18:'Mustang 2018 Coyote',
  s13:'S13 SR20DE', s15:'S15 SR20DE'
};
const normalize = s => s.toLowerCase().replace(/[^a-z0-9]/g,'');
export const catalog = runs.map(([id,engine,variant,low,high,cut])=>({
  key:id+'-'+variant, label:names[id]+' · '+variant,
  token:normalize(engine+variant), low, high:cut ? high-500 : high
}));

// Share related engines where there is no model-specific export. FBO is
// preferred with an upgrade. A lone matching recording works with either kit.
const relatives = {chaser:'crown',fc:'fd',s197:'gt18',g35:'z350',sx180:'s13',sileighty:'s13',onevia:'s13'};
export function bankKeys(id,upgraded) {
  const family=relatives[id]||id;
  const keys=[family+'-STOCK',family+'-FBO'];
  return upgraded ? keys.reverse() : keys;
}

function role(path) {
  const name=path.split('/').pop().replace(/\.mp3$/i,'').toLowerCase();
  if (/(?:^|[^a-z])idle(?:$|[^a-z])/.test(name)) return 'idle';
  if (/limiter|revlimit/.test(name)) return 'limiter';
  // Export labels use RPM_load. Also accept engine_on_RPM and engine_off_RPM.
  const pair=name.match(/(?:^|\D)(\d{3,5})(?:[ _-]*rpm)?[ _-]+(?:(?:load|throttle|thr)[ _-]*)?(0+|100)(?:\D|$)/);
  if (pair) return (pair[2]==='100'?'on':'off')+'_'+Number(pair[1]);
  const named=name.match(/(?:^|\W|_)(on|off)[ _-]+(\d{3,5})(?:\D|$)/);
  return named && named[1]+'_'+Number(named[2]);
}

export function collectBanks(entries) {
  const groups=new Map();
  for(const [path,blob] of Object.entries(entries)) {
    if(!/\.mp3$/i.test(path)) continue;
    const slug=normalize(path);
    const run=catalog.find(r=>slug.includes(r.token));
    if(!run) continue;
    const key=role(path);
    if(!key) continue;
    if(!groups.has(run.key)) groups.set(run.key,{run,clips:{}});
    const clips=groups.get(run.key).clips;
    if(clips[key]) throw Error('Duplicate '+run.label+' '+key+' recording. Select one export per engine.');
    clips[key]=blob;
  }
  return [...groups.values()];
}

function usable(buffer) {
  if(!buffer || buffer.duration<.08 || buffer.duration>15 || buffer.numberOfChannels>2) return false;
  for(let c=0;c<buffer.numberOfChannels;c++){
    const data=buffer.getChannelData(c);
    for(let i=0;i<data.length;i+=8) if(Math.abs(data[i])>.001) return true;
  }
  return false;
}

// Decode only matching layers. Treat each RPM as a pair so a broken file
// never leaves a hole in the sound on a lift or a throttle blip.
export async function decodeBank(ctx,bank,redline,active=()=>true) {
  const {run,clips}=bank;
  const read=async key=>{
    if(!clips[key])return null;
    try{
      const buf=await ctx.decodeAudioData(await clips[key].arrayBuffer());
      return usable(buf)?buf:null;
    }catch{return null;}
  };
  const points=[],valid={};
  let last=0;
  for(let rpm=run.low;rpm<=Math.min(redline,run.high);rpm+=500) {
    if(!active()) return null;
    const on='on_'+rpm,off='off_'+rpm;
    const [a,b]=await Promise.all([read(on),read(off)]);
    if(!a || !b) continue;
    if(last ? rpm-last>1500 : rpm>2500) return null;
    last=rpm;
    points.push({name:'dyno_'+on+'.mp3',buf:a},{name:'dyno_'+off+'.mp3',buf:b});
    valid[on]=clips[on]; valid[off]=clips[off];
  }
  if(last<Math.min(redline,run.high)-500 || points.length<8) return null;
  const [idle,limiter]=await Promise.all([read('idle'),read('limiter')]);
  if(idle) valid.idle=clips.idle;
  if(limiter) valid.limiter=clips.limiter;
  return {
    engine:{points,idle,limiter:limiter?{buf:limiter,vol:.55}:null,vol:1,label:run.label},
    bank:{run,clips:valid}
  };
}

// Store compressed clips under this origin only. No uploads, save-game
// writes or permanent cache of decoded PCM for cars that aren't selected.
let database;
const session=new Map();
async function transact(mode,action) {
  if(!database) database=new Promise((resolve,reject)=>{
    const open=indexedDB.open('sideways.dyno',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('banks');
    open.onsuccess=()=>resolve(open.result);
    open.onerror=()=>reject(open.error);
  });
  const db=await database;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('banks',mode);
    const req=action(tx.objectStore('banks'));
    tx.oncomplete=()=>resolve(req?.result);
    tx.onabort=()=>reject(tx.error);
  });
}

export async function storedKeys(){
  const stored=await transact('readonly',store=>store.getAllKeys()).catch(()=>[]);
  return new Set([...stored,...session.keys()]);
}
export async function saveBanks(banks){
  try{
    await transact('readwrite',store=>{for(const bank of banks)store.put(bank,bank.run.key);});
    for(const bank of banks)session.delete(bank.run.key);
    return true;
  }catch{
    for(const bank of banks)session.set(bank.run.key,bank);
    return false;
  }
}
export async function removeBanks(){
  if(typeof indexedDB!=='undefined') {
    try { await transact('readwrite',store=>store.clear()); }
    catch(error) { if(!session.size) throw error; }
  }
  session.clear();
}

// Each packaged bank is one same-origin request. Keep the compressed data for
// the last selection so starting a race after a preview doesn't fetch it twice.
export const bundled = new Set(catalog.map(run=>run.key));
let lastBank;
async function fetchBank(run) {
  const url=new URL('./clips/dyno/'+run.key+'.zip',import.meta.url);
  const [response,{unzipSync}]=await Promise.all([fetch(url),import('../../vendor/fflate.js')]);
  if(!response.ok) throw Error('HTTP '+response.status);
  const files=unzipSync(new Uint8Array(await response.arrayBuffer()));
  const clips={};
  for(const [name,data] of Object.entries(files)){
    if(/^(idle|limiter|(on|off)_\d{3,5})\.mp3$/.test(name))
      clips[name.slice(0,-4)]=new Blob([data],{type:'audio/mpeg'});
  }
  return {run,clips};
}
function packagedBank(key){
  if(lastBank?.key!==key){
    const request=fetchBank(catalog.find(run=>run.key===key));
    lastBank={key,request};
    request.catch(()=>{if(lastBank?.request===request) lastBank=null;});
  }
  return lastBank.request;
}

export async function loadDynoEngine(ctx,id,upgraded,redline,active) {
  for(const key of bankKeys(id,upgraded)){
    if(!active()) break;
    const bank=session.get(key)??await transact('readonly',store=>store.get(key)).catch(()=>null);
    if(bank){
      const decoded=await decodeBank(ctx,bank,redline,active);
      if(decoded)return decoded.engine;
    }
    if(!active() || !bundled.has(key)) continue;
    try{
      const decoded=await decodeBank(ctx,await packagedBank(key),redline,active);
      if(decoded)return decoded.engine;
    }catch(err){console.warn('[Dyno] Unavailable bank',key,err);}
  }
  return null;
}
