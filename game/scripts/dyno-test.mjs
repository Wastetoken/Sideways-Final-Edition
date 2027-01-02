// Verify bundled MP3 sets separately from browser-local overrides.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {bankKeys, catalog, collectBanks, decodeBank, saveBanks, loadDynoEngine, removeBanks} from '../src/audio/dynoBanks.js';
import {REDLINE_RPM} from '../src/physics.js';
const sound={duration:2.4,numberOfChannels:1,getChannelData:()=>new Float32Array([.25])};
const ctx={decodeAudioData:async raw=>raw.byteLength?sound:null};
const sample=new Blob(['test']);
const requests=[];
globalThis.fetch=async url=>{
  const key=url.pathname.split('/').pop();
  requests.push(key);
  return new Response(await readFile(url));
};
const entries={'Dyno Banks/AE86-STOCK/idle.mp3':sample,'S14-SR20DE-FBO/500_0.mp3':sample};
for(const name of ['AE86-FBO','BMW_S14B23_M3-STOCK','BMW_S14B23_M3-FBO','vq35de-STOCK']){
  const base='Dyno Banks/'+name+'/mp3/';
  entries[base+'idle.mp3']=entries[base+'limiter.mp3']=sample;
  for(let rpm=1000;rpm<=11000;rpm+=500)for(const load of [0,100])
    entries[base+rpm+'_'+load+'.mp3']=sample;
}
assert.equal(catalog.length,14);
const groups=collectBanks(entries);
assert.equal(groups.length,4);
assert.equal(bankKeys('chaser',true)[0],'crown-FBO');
assert.equal(bankKeys('fc',false)[0],'fd-STOCK');
const banks=[];
for(const group of groups){
  const data=await decodeBank(ctx,group,REDLINE_RPM);
  assert.equal(data.engine.idle,sound);
  assert.equal(data.engine.limiter.buf,sound);
  banks.push(data.bank);
}
await saveBanks(banks);
const pick=(id,upgrade=false)=>loadDynoEngine(ctx,id,upgrade,REDLINE_RPM,()=>true);
assert.match((await pick('e30')).label,/STOCK$/);
assert.match((await pick('e30',true)).label,/FBO$/);
assert.match((await pick('ae86')).label,/FBO$/);
assert.equal(await pick('m3e46'),null);
assert.equal((await pick('z350',true)).points.at(-1).name,'dyno_off_7000.mp3');
const partial=groups[0];
partial.clips.on_2000=new Blob([]);
assert.ok(!(await decodeBank(ctx,partial,REDLINE_RPM)).bank.clips.off_2000);
for(let r=2500;r<6500;r+=500)delete partial.clips['off_'+r];
assert.equal(await decodeBank(ctx,partial,REDLINE_RPM),null);
assert.equal(requests.length,0,'Imported banks take priority');
await removeBanks();
for(const run of catalog){
  const [id,variant]=run.key.split('-');
  const engine=await pick(id,variant==='FBO');
  assert.equal(engine.label,run.label);
  assert.equal(requests.at(-1),run.key+'.zip');
  assert.ok(engine.idle && engine.limiter);
  const count=(Math.min(REDLINE_RPM,run.high)-run.low)/500+1;
  assert.equal(engine.points.length,2*count,run.key);
}
assert.equal(requests.length,catalog.length);
assert.match((await pick('mk4',true)).label,/FBO$/);
assert.equal(requests.length,catalog.length,'Avoid repeat requests on the current car');
assert.match((await pick('e30')).label,/STOCK$/);
assert.match((await pick('chaser',true)).label,/1JZ-GTE · FBO$/);
assert.match((await pick('fc')).label,/RX-7 FD · STOCK$/);
assert.match((await pick('s197')).label,/Coyote · FBO$/);
assert.equal(await pick('m3e46'),null);
console.log('Dyno selection, cutoff, incomplete banks, paired layers and fallback passed.');
