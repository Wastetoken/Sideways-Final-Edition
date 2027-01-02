// Map plane is X/Z in metres. Yaw zero faces -Z, positive turns right.
const rad = Math.PI / 180;
const direction = a => [Math.sin(a*rad), -Math.cos(a*rad)];
export const hz = 60;
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const clean = p => p.road && !p.hit && !p.spin;

// Integral of sliding distance weighted by angle. Independent of the arcade
// combo bank and of any clipping zones already authored on this track.
export function analyse(rows) {
  const corners = [], links = [], transitions = [];
  let score=0, metres=0, corner, link, gap=0, valid=true;
  function finishCorner() {
    if (corner && corner.end-corner.start>=15) {
      const last=corners.at(-1);
      if (link && last.sign!==corner.sign) {
        let crossing=last.end;
        for(let i=last.end+1;i<=corner.start;i++)
          if(Math.abs(rows[i].slip)<Math.abs(rows[crossing].slip)) crossing=i;
        transitions.push({from:last.end,to:corner.start,crossing});
      }
      corners.push(corner);
      if (!link) link={start:corner.start,count:0,score:0};
      link.end=corner.end;
      link.score+=corner.score;
      link.count++;
    }
    corner=null;
  }
  function finishLink() {
    finishCorner();
    if (link?.count>1) links.push(link);
    link=null;
  }
  rows.forEach((p,i)=>{
    const ds=i ? distance(p,rows[i-1]) : 0;
    metres+=ds;
    if (!clean(p)) {valid=false; finishLink(); return;}
    if (!p.drift) {
      gap++;
      if (gap>12) finishCorner();
      if (gap>45) finishLink();
      return;
    }
    const sign=Math.sign(p.slip);
    if (corner && sign!==corner.sign) finishCorner();
    gap=0;
    const points=ds*Math.min(90,Math.abs(p.slip))/45;
    score+=points;
    if (!corner) corner={start:i,peak:i,sign,score:0};
    if (Math.abs(p.slip)>Math.abs(rows[corner.peak].slip)) corner.peak=i;
    corner.end=i;
    corner.score+=points;
  });
  finishLink();
  return {score,metres,valid,corners,links,transitions,seconds:(rows.length-1)/hz};
}

export function bestSegments(runs) {
  const corners=[];
  let lap,link;
  for(const run of runs) {
    if(run.complete && run.valid && (!lap || run.score>lap.score ||
      (run.score===lap.score && run.seconds<lap.seconds))) lap=run;
    for(const c of run.corners) {
      const at=run.rows[c.peak];
      const i=corners.findIndex(b=>b.sign===c.sign && distance(b.at,at)<18 &&
        Math.cos((b.at.yaw-at.yaw)*rad)>.5);
      if(i<0 || corners[i].score<c.score) corners[i<0?corners.length:i]={...c,at,run};
    }
    for(const l of run.links) if(!link || l.score>link.score) link={...l,run};
  }
  return {lap,link,corners:corners.sort((a,b)=>b.score-a.score)};
}

export class LapRecorder {
  constructor(save) { this.save=save; }
  start(meta,gate) {
    this.meta={...meta,gate,hz};
    this.rows=[];
    this.laps=0;
    this.travel=0;
    this.active=true;
    this.departed=false;
  }
  stop(reason='manual') {
    if(!this.active) return;
    this.active=false;
    if(this.rows.length>1) this.finish(false,reason);
    this.rows=[];
  }
  finish(complete,reason) {
    const rows=this.rows;
    if(complete) this.laps++;
    this.save({...this.meta,rows,complete,reason,ended:Date.now(),...analyse(rows)});
  }
  add(p) {
    if(!this.active) return;
    const rows=this.rows, prev=rows.at(-1), gate=this.meta.gate;
    if (!prev && p.kmh<1) return;
    if(prev) {
      const ds=distance(p,prev);
      if(ds>5) {this.stop('discontinuity');return;}
      this.travel+=ds;
    }
    const [dx,dz]=direction(gate.yaw);
    const along=q=>(q.x-gate.x)*dx+(q.z-gate.z)*dz;
    if(distance(p,gate)>30) this.departed=true;
    rows.push(p);
    if(prev && this.departed && this.travel>100 && along(prev)<0 && along(p)>=0 &&
       Math.abs((p.x-gate.x)*dz-(p.z-gate.z)*dx)<10) {
      this.finish(true,'gate');
      this.rows=[p];
      this.departed=false;
      this.travel=0;
    } else if(rows.length>=hz*600) this.stop('10 minute safety limit');
  }
}
