import {unzip} from '../package.js';
import {REDLINE_RPM, IDLE_RPM} from '../physics.js';
import {turboLevel, CAR_NAMES} from '../progression.js';
import {getBus, resumeBus} from './audioBus.js';
import {EngineVoice} from './engineVoice.js';
import {bundled, bankKeys, catalog, collectBanks, decodeBank, loadDynoEngine, removeBanks, saveBanks, storedKeys} from './dynoBanks.js';

export function bindDynoMenu(audio, selected){
  const el=id=>document.getElementById(id);
  const dialog=el('dyno'), files=el('dynoFile'), status=el('dynoStatus');
  const choose=el('dynoChoose'), clear=el('dynoClear'), list=el('dynoList');
  let busy=false, preview=null, frame=0, generation=0;
  function stop(){
    generation++;
    cancelAnimationFrame(frame);
    preview?.dispose();
    preview=null;
    for(const b of list.querySelectorAll('button')) b.textContent='Listen';
  }
  async function listen(run,button){
    const playing=button.textContent!=='Listen';
    stop();
    if(playing) return;
    const token=generation, current=()=>generation===token;
    button.textContent='Loading…';
    const bus=resumeBus();
    const [id,variant]=run.key.split('-');
    const engine=await loadDynoEngine(bus.ctx,id,variant==='FBO',REDLINE_RPM,current);
    if(!current())return;
    if(!engine || engine.label!==run.label) {
      status.textContent='Could not play this bank. Try importing it again.';
      stop();return;
    }
    preview=new EngineVoice(engine);
    preview.output.connect(bus.sfx);
    preview.start();
    button.textContent='Stop';
    const start=performance.now();
    function tick(){
      const t=(performance.now()-start)/1000;
      if(t>=4.5 || document.hidden) return stop();
      const rising=t>.5 && t<2.7;
      const rpm=IDLE_RPM+Math.max(0,Math.min((t-.5)/2.2,(4.3-t)/1.6))*(REDLINE_RPM-250-IDLE_RPM);
      preview.update({rpm,throttle:rising?1:0,limiting:false});
      frame=requestAnimationFrame(tick);
    }
    tick();
  }
  async function refresh(){
    const imported=await storedKeys();
    const keys=new Set([...bundled,...imported]);
    const id=selected(), picks=bankKeys(id,turboLevel(id));
    const selectedBank=picks.find(k=>keys.has(k));
    el('dynoCurrent').textContent=CAR_NAMES[id]+'  /  '+(catalog.find(r=>r.key===selectedBank)?.label||'Built-in audio');
    list.replaceChildren();
    for(const run of catalog.filter(r=>keys.has(r.key))){
      const row=document.createElement('li'), btn=document.createElement('button');
      if(run.key===selectedBank)row.className='active';
      btn.type='button';btn.textContent='Listen';btn.disabled=busy;
      btn.setAttribute('aria-label','Preview '+run.label);
      btn.onclick=()=>listen(run,btn).catch(e=>{stop();status.textContent=e.message;});
      row.append(run.label+(imported.has(run.key)?' · Imported':''),btn);list.append(row);
    }
    clear.hidden=!imported.size;
    clear.disabled=choose.disabled=busy;
  }
  async function change(task){
    if(busy)return;
    busy=true;stop();
    choose.disabled=clear.disabled=true;
    for(const b of list.querySelectorAll('button'))b.disabled=true;
    try{
      const result=await task();
      if(audio.ctx) await audio.setCar(selected());
      status.textContent=result;
    }catch(e){status.textContent=e.message||'Unable to load the selected ZIP.';}
    finally{busy=false;await refresh();}
  }
  files.onchange=()=>{
    const selection=Array.from(files.files);
    files.value='';
    if(!selection.length)return;
    change(async()=>{
      const ctx=getBus().ctx, ready=new Map();
      let rejected=0;
      for(const file of selection){
        status.textContent='Reading '+file.name+'…';
        const groups=collectBanks(await unzip({kind:'dyno',file}));
        for(const bank of groups){
          status.textContent='Checking '+bank.run.label+'…';
          const decoded=await decodeBank(ctx,bank,REDLINE_RPM);
          if(decoded)ready.set(bank.run.key,decoded.bank);
          else rejected++;
        }
      }
      if(!ready.size)throw Error('No playable banks found. Keep the original engine folders with paired RPM_0 and RPM_100 MP3 files in the ZIP.');
      const saved=await saveBanks([...ready.values()]);
      return ready.size+' engine '+(ready.size===1?'bank':'banks')+
        (saved?' saved in this browser.':' loaded for this session. Browser storage unavailable.')+
        (rejected?' Skipped '+rejected+' incomplete.':'');
    });
  };
  choose.onclick=()=>files.click();
  clear.onclick=()=>{
    if(confirm('Remove imported engine recordings from this browser? Your tune and garage progress will stay saved.'))
      change(async()=>{await removeBanks();return 'Built-in recordings restored.';});
  };
  dialog.onclose=stop;
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  el('dynoDone').onclick=()=>dialog.close();
  function open(){
    el('gTools').hidden=true;
    dialog.showModal();
    refresh();
  }
  el('dynoMenu').onclick=el('dynoPause').onclick=open;
  if(new URLSearchParams(location.search).get('dyno')==='1')open();
}
