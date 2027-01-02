import {LapRecorder,bestSegments,hz,distance} from './driftRecorder.js';
import {BUILD,DRIFT_DEFAULTS,axleOffsetsM,getBodyState} from './physics.js';
import {loadModularChoices} from './progression.js';
import {DEFAULT_IDS} from './tracks.js';

const $=id=>document.getElementById('rec'+id);
const rad=Math.PI/180;
const num=n=>Math.round(n*1000)/1000;
const memory=new Map();
let db;
function access(mode,action) {
  db??=new Promise((resolve,reject)=>{
    const req=indexedDB.open('sideways.drifts',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('runs',{keyPath:'id'}).createIndex('track','track');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  return db.then(d=>new Promise((resolve,reject)=>{
    const tx=d.transaction('runs',mode), req=action(tx.objectStore('runs'));
    tx.oncomplete=()=>resolve(req.result);
    tx.onabort=()=>reject(tx.error);
  }));
}
async function load(track) {
  const saved=await access('readonly',s=>s.index('track').getAll(track)).catch(()=>[]);
  const all=new Map(saved.map(r=>[r.id,r]));
  for(const r of memory.values()) if(r.track===track) all.set(r.id,r);
  return [...all.values()].sort((a,b)=>b.ended-a.ended);
}

export function bindRecorder(game,carId,weather) {
  const dialog=$('Dialog'), hud=$('Hud'), canvas=$('Plot'), ctx=canvas.getContext('2d');
  const seek=$('Seek'), select=$('Run'), compare=$('Compare'), best=$('Best');
  let runs=[],run,highlights=[],frame,project,range,request=0;
  const recorder=game.recorder=new LapRecorder(r=>{
    r.id=r.ended+'-'+Math.random().toString(36).slice(2);
    memory.set(r.id,r);
    access('readwrite',s=>s.put(r)).then(()=>memory.delete(r.id)).catch(()=>{
      $('Status').textContent='Storage unavailable. Export session runs before leaving.';
    });
  });
  recorder.available=()=>game.mode==='freeroam' && DEFAULT_IDS.includes(game.track?.id) &&
    (!game.track.local || game.track.builtIn);
  const stop=recorder.stop.bind(recorder);
  recorder.stop=reason=>{stop(reason);hud.hidden=true;};
  recorder.checkSetup=()=>{
    if(Object.entries(recorder.meta.tune).some(([k,v])=>game.params[k]!==v)) recorder.stop('tune changed');
  };
  recorder.sample=(input,impact,bump,events)=>{
    const c=game.car, scale=recorder.meta.scale, prev=recorder.rows.at(-1);
    const x=num(c.xPos/scale),z=num(c.yPos/scale),y=num(getBodyState()?.p.y??0);
    const vx=num(c.xSpeed*hz/scale),vz=num(-c.ySpeed*hz/scale);
    const axle=offset=>[num(x-offset*Math.sin(c.yaw*rad)),num(z+offset*Math.cos(c.yaw*rad))];
    const [front,rear]=axleOffsetsM();
    recorder.add({x,y,z,vx,vz,kmh:num(Math.hypot(vx,vz)*3.6),
      ax:prev?num((vx-prev.vx)*hz):0,az:prev?num((vz-prev.vz)*hz):0,
      yaw:num(c.yaw),slip:num(c.headingSlip??c.driftAngle),steer:num(c.steer),
      steering:input.steering??Number(!!input.right)-Number(!!input.left),
      throttle:+input.up||0,brake:+input.down||0,handbrake:!!input.eBrake,clutch:!!input.clutch,
      gear:c.gear,rpm:Math.round(c.rpm),wheelMps:c.treadSpeed.map(num),
      front:axle(front),rear:axle(rear),wet:num(game.params.weatherWetness),
      road:!!game.onRoadCache,hit:impact>0||bump>0,spin:events.some(e=>e.type==='spin'),
      drift:game.score.isDrifting});
    if(recorder.active && recorder.rows.length%12===1)
      hud.textContent='● REC   LAP '+(recorder.laps+1)+'   '+(recorder.rows.length/hz).toFixed(1)+'s';
  };
  function start() {
    const scale=game.track.physicsScale||8,c=game.car;
    recorder.start({track:game.track.id,scale,build:BUILD,car:carId(),parts:loadModularChoices(carId()),
      weather:weather(),tune:Object.fromEntries(Object.keys(DRIFT_DEFAULTS).map(k=>[k,game.params[k]]))},
      {x:c.xPos/scale,z:c.yPos/scale,yaw:c.yaw});
    hud.hidden=false;
    hud.textContent='● REC   READY';
    dialog.close();
    document.getElementById('pauseBtn').click();
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame=null;
    $('Play').textContent='Play';
  }
  dialog.onclose=()=>{request++;pause();runs=[];highlights=[];run=null;};
  dialog.onkeydown=e=>e.stopPropagation();
  $('Close').onclick=()=>dialog.close();
  $('Open').onclick=()=>{
    if(!recorder.available()) return;
    dialog.showModal();
    refresh();
  };
  $('Toggle').onclick=()=>{
    if(!recorder.active) start();
    else { recorder.stop('manual'); refresh(); }
  };
  const label=(r,i)=>'#'+(runs.length-i)+' '+(r.valid?'':'! ')+(r.complete?'Lap':'Part')+' '+r.seconds.toFixed(1)+'s '+r.car;
  async function refresh(){
    pause();
    $('Toggle').textContent=recorder.active?'Stop & save':'Record here';
    $('Status').textContent='Loading runs…';
    const id=++request;
    const result=await load(game.track.id);
    if(!dialog.open || id!==request) return;
    runs=result;
    cached='';
    $('Status').textContent=memory.size?'Session data pending or unsaved. Export before leaving.':
      recorder.active?'Recording paused. Close and resume to continue, or stop to save this section.':
      'Start on the line, facing forward. Cross it again after 100 m to save each lap. Reset or exit saves a partial run.';
    select.replaceChildren(...runs.map((r,i)=>new Option(label(r,i),i)));
    compare.replaceChildren(new Option('None',''),...runs.map((r,i)=>new Option(label(r,i),i)));
    const resultBest=bestSegments(runs);
    highlights=[];
    best.replaceChildren(new Option('Full run',''));
    function mark(name,s) {
      if(s) best.add(new Option(name+' · '+Math.round(s.score),highlights.push(s)-1));
    }
    if(resultBest.lap) mark('Best clean lap',{run:resultBest.lap,score:resultBest.lap.score});
    mark('Best link',resultBest.link);
    resultBest.corners.forEach((s,i)=>mark('Corner '+(i+1)+' · '+Math.round(s.at.slip)+'°',s));
    choose();
  }
  function choose(segment) {
    pause();
    run=segment?.run??runs[+select.value];
    select.value=String(runs.indexOf(run));
    if(compare.value===select.value) compare.value='';
    for(const el of [seek,$('Export'),$('All'),$('Delete'),$('Play')]) el.disabled=!run;
    range=[segment?.start??0,segment?.end??(run?run.rows.length-1:0)];
    seek.min=range[0];seek.max=range[1];seek.value=segment?.peak??range[0];
    $('Info').textContent=run?
      [run.car,run.weather,'v'+run.build,new Date(run.ended).toLocaleString(),run.reason,
       run.valid?'Clean':'Incident',Math.round(run.metres)+' m',run.corners.length+' corners',
       run.links.length+' links',Math.round(run.score)+' drift pts'].join(' · '):
      'No recordings on '+game.track.name+'. Free Ride • 60 Hz • Saved in this browser';
    draw();
  }
  best.onchange=()=>choose(best.value===''?null:highlights[+best.value]);
  select.onchange=()=>{best.value='';choose();};
  compare.onchange=$('Heat').onchange=()=>draw();
  seek.oninput=()=>{pause();draw();};
  $('Play').onclick=()=>{
    if(frame) return pause();
    const start=+seek.value===range[1]?range[0]:+seek.value, t=performance.now();
    $('Play').textContent='Pause';
    function tick(now) {
      seek.value=Math.min(range[1],start+Math.floor((now-t)*hz/1000));
      draw();
      if(+seek.value>=range[1]) pause();
      else frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  };
  $('Export').onclick=()=>download(false);
  $('All').onclick=()=>download(true);
  function download(all) {
    const blob=new Blob([JSON.stringify({format:'sideways.drift.v1',
      units:'X/Z map metres, Y up, yaw degrees clockwise from -Z, axle pairs X/Z, velocity m/s, acceleration m/s², wheels FL FR RL RR, seconds = row index / hz',
      ...(all?{runs}:{selectedFrames:range,run})})],{type:'application/json'});
    const a=document.createElement('a');
    a.download=run.track+'-'+(all?'all':run.car)+'-'+run.ended+'.json';
    a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  $('Delete').onclick=async()=>{
    if(!confirm('Delete this recording from this browser?')) return;
    const id=run.id;
    try {await access('readwrite',s=>s.delete(id));}
    catch {if(!memory.has(id)) {$('Status').textContent='Delete failed';return;}}
    memory.delete(id);refresh();
  };
  // Cache the road mask and complete lines while scrubbing at display rate.
  const background=document.createElement('canvas');
  const bg=background.getContext('2d');
  let cached='';
  function draw() {
    const w=canvas.clientWidth*2,h=canvas.clientHeight*2;
    if(!w||!h||!dialog.open) return;
    const other=compare.value!=='' && compare.value!==select.value ? runs[+compare.value] : null;
    const key=[game.track.id,w,h,run?.id,other?.id,$('Heat').checked,...range].join('/');
    if(cached!==key) {
      cached=key;
      canvas.width=background.width=w;canvas.height=background.height=h;
      const size=4096/(game.track.physicsScale||8);
      let left=size,right=0,top=size,bottom=0;
      for(let i=range[0];run&&i<=range[1];i++){
        const p=run.rows[i];
        left=Math.min(left,p.x);right=Math.max(right,p.x);
        top=Math.min(top,p.z);bottom=Math.max(bottom,p.z);
      }
      if(!run) {left=top=0;right=bottom=size;}
      const k=Math.min(w/(right-left+35),h/(bottom-top+35));
      const ox=w/2-k*(left+right)/2,oz=h/2-k*(top+bottom)/2;
      project=p=>[ox+p.x*k,oz+p.z*k];
      bg.globalAlpha=.35;
      bg.drawImage(game.roadCv,ox,oz,k*size,k*size);
      bg.globalAlpha=1;
      if($('Heat').checked){
        bg.fillStyle='#ff953522';
        bg.globalCompositeOperation='lighter';
        for(const r of runs) for(const p of r.rows) if(p.drift&&p.road&&!p.hit){
          const [x,y]=project({x:p.rear[0],z:p.rear[1]});
          bg.beginPath();bg.arc(x,y,Math.max(k*.6,5),0,Math.PI*2);bg.fill();
        }
        bg.globalCompositeOperation='source-over';
      }
      function line(r,start,end,color) {
        bg.lineWidth=color?4:5;bg.lineCap='round';
        for(let i=start+1;i<=end;i++){
          const p=r.rows[i];
          bg.strokeStyle=color||(!p.road||p.hit||p.spin?'#ff4855':p.drift?'#46ecc0':'#d6e1ee');
          bg.beginPath();bg.moveTo(...project(r.rows[i-1]));bg.lineTo(...project(p));bg.stroke();
        }
      }
      if(other) line(other,0,other.rows.length-1,'#449dff');
      if(run){
        line(run,...range);
        bg.save();bg.translate(...project(run.gate));bg.rotate(run.gate.yaw*rad);
        bg.fillStyle='#ffc460';bg.fillRect(-10*k,-2,20*k,4);bg.restore();
      }
    }
    ctx.clearRect(0,0,w,h);ctx.drawImage(background,0,0);
    if(!run){$('Read').textContent='';return;}
    const i=+seek.value,p=run.rows[i];
    ctx.save();ctx.translate(...project(p));ctx.rotate(p.yaw*rad);
    ctx.fillStyle='#ff6730';ctx.strokeStyle='#fff';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(12,14);ctx.lineTo(0,9);ctx.lineTo(-12,14);
    ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    let delta='';
    if(other && other!==run){
      let near=8,match;
      for(const q of other.rows) {
        const d=distance(p,q);
        if(d<near && Math.cos((p.yaw-q.yaw)*rad)>.5) {near=d;match=q;}
      }
      if(match) delta='Blue nearby '+Math.round(match.kmh)+' km/h · '+Math.round(match.slip)+'°';
    }
    $('Read').textContent=[(i/hz).toFixed(2)+' s',Math.round(p.kmh)+' km/h',
      'Slip '+Math.round(p.slip)+'°','Steer '+Math.round(p.steer)+'°',
      'Gas '+Math.round(100*p.throttle)+'%','Brake '+Math.round(100*p.brake)+'%',
      p.handbrake?'HAND':null,p.spin?'SPIN':p.hit?'CONTACT':!p.road?'OFF ROAD':null,delta].filter(Boolean).join(' · ');
  }
  canvas.onclick=e=>{
    if(!run) return;
    pause();
    const at={x:e.offsetX*2,z:e.offsetY*2};
    let min=Infinity;
    for(let i=range[0];i<=range[1];i++){
      const [x,z]=project(run.rows[i]),d=distance(at,{x,z});
      if(d<min){min=d;seek.value=i;}
    }
    draw();
  };
  new ResizeObserver(()=>{if(range)draw();}).observe(canvas);
}
