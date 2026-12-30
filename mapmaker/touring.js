import {parseGeographic,projectPath,processElevations} from './geographic.js';
import {analyzeSignageRoute} from './corners.js';
import {clearGeographicCache} from './geo-cache.js';
const $=id=>document.getElementById(id);
export function imports(set){
 let paths=[];
 const apply=()=>{
  try{
   const p=projectPath(paths[+$('paths9').value]);
   if(p.points.length>60000)throw Error('Split routes above 60,000 points before import.');
   const coords=p.points.map(q=>[q.lon,q.lat]),full=p.points.every(q=>Number.isFinite(q.elevation));
   const spikes=full?processElevations(p.points).spikes.length:0;
   const source=full&&!spikes?{length:p.length,points:p.points.map(q=>[q.s,q.elevation])}:null;
   $('note9').textContent=coords.length+' points · '+(source?'File elevations':spikes?spikes+' isolated elevation spikes. Using terrain.':'Using terrain heights')+' · Clear to resume pin editing';
   set({coords,distance:p.length,source,trimmed:[],uturns:[],roundabouts:[]});
  }catch(e){$('note9').textContent=e.message}
 };
 $('paths9').onchange=apply;
 $('route9').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
   const parsed=parseGeographic(await f.text(),f.name);
   if(parsed.kind==="native"&&parsed.data.route?.every(q=>Number.isFinite(q.geoLon)&&Number.isFinite(q.geoLat)))parsed.paths=[{coordinates:parsed.data.route.map(q=>({lon:q.geoLon,lat:q.geoLat,elevation:q.elevation}))}];
   if(!parsed.paths?.length)throw Error('Export a geographic line from TOUGE Works first.');
   paths=parsed.paths;
   $('paths9').replaceChildren(...paths.map((p,i)=>new Option(p.name||'Path '+(i+1),i)));
   $('paths9').hidden=paths.length<2;apply();
  }catch(err){$('note9').textContent=err.message}
  finally{e.target.value=''}
 };
 $('purge9').onclick=async()=>{try{await clearGeographicCache();$('purge9').textContent='Elevation cache cleared'}catch(e){$('purge9').textContent=e.message}};
}
export function profile(h,source,base){
 let i=1;
 const route=h.samples.map(q=>{
  q.baseHeight=base(...q.pos);
  if(source){
   const p=source.points,s=q.s/h.length*source.length;
   while(i<p.length-1&&p[i][0]<s)i++;
   const [a,b]=p[i-1],[c,d]=p[i];
   q.h=b+(d-b)*Math.min(1,Math.max(0,(s-a)/(c-a||1)));
   q.elevationSource='route file';
  }
  return {x:q.pos[0],z:-q.pos[1],y:q.h,s:q.s,h:Math.atan2(q.tan[0],-q.tan[1])};
 });
 if(h.closed&&route.at(-1).s<h.length)route.push({...route[0],s:h.length});
 h.corners=analyzeSignageRoute(route,h.closed).corners;
}
export function chart(h,preview){
 const c=$('profile9'),g=c.getContext('2d'),q=h.samples;
 let lo=Infinity,hi=-Infinity;
 for(const p of q){lo=Math.min(lo,p.h,p.baseHeight);hi=Math.max(hi,p.h,p.baseHeight)}
 g.clearRect(0,0,c.width,c.height);
 for(const k of ['baseHeight','h']){
  g.beginPath();g.strokeStyle=k==='h'?'#ffca40':'#8ba2b9';g.lineWidth=3;
  for(const p of q)g.lineTo(c.width*p.s/h.length,141-(p[k]-lo)*130/(hi-lo||1));g.stroke();
 }
 $('summary9').textContent=Math.round(lo)+'–'+Math.round(hi)+' m · '+h.corners.length+' bends · '+h.corners.filter(a=>a.kind==='hairpin').length+' hairpins';
 c.onclick=e=>{
  const s=h.length*e.offsetX/c.clientWidth,j=Math.max(0,Math.min(q.length-2,q.findIndex(p=>p.s>=s)<0?q.length-2:q.findIndex(p=>p.s>=s)));
  const eye=p=>[p.pos[0],p.h+1.55,-p.pos[1]];
  $('preview').hidden=false;preview.open();preview.view(eye(q[j]),eye(q[Math.min(j+6,q.length-1)]));
  $('summary9').textContent=(q[j].s/1000).toFixed(2)+' km · '+q[j].h.toFixed(1)+' m · '+(q[j].elevationSource||'terrain');
 };
}
export function handoff(parts){
 const btn=$('drive9');btn.hidden=false;
 btn.onclick=()=>{
  const token=crypto.randomUUID(),win=open('./game/?map='+token,'_blank');
  if(!win)return alert('Allow pop-ups to launch Sideways or open track.glb in the game.');
  function send(e){
   if(e.source!==win||e.origin!==location.origin||e.data?.ready!==token)return;
   win.postMessage({token,files:Object.entries(parts).map(([name,bytes])=>new File([bytes],name))},location.origin);
   removeEventListener('message',send);
  }
  addEventListener('message',send);setTimeout(()=>removeEventListener('message',send),120000);
 };
}
