// Fit the vertical alignment before building the mesh, terrain, props and collision.
// Distances are plan distances in metres. Protect surveyed structures and junctions.
export function gradeRoad(plan, percent) {
  const points = plan.samples, limit = percent / 100;
  if (!(limit > 0) || points.length < 3 || plan.roundabouts?.length ||
      plan.crossings?.length || points.some(p => p.structure)) return null;
  const loop = plan.closed, n = points.length;
  const step = plan.length / (loop ? n : n - 1);
  const grades = points.slice(1).map((p,i) =>
    Math.abs(p.h - points[i].h) / Math.max(.01, p.s - points[i].s));
  grades.sort((a,b) => a-b);
  // Reduce relief in extreme terrain so the cut never becomes a vertical wall.
  const scale = Math.min(1, 1.65*limit / Math.max(.001,grades[Math.floor(.9*grades.length)]));
  const center = points.reduce((a,p) => a+p.h,0)/n;
  const relief = y => center + (y-center)*scale;
  const index = i => loop ? (i%n+n)%n : Math.max(0,Math.min(n-1,i));
  // Average upper and lower grade envelopes. Both directions are important
  // to avoid pushing a height error at the start through the entire route.
  const low = points.map(p => relief(p.h)), high = low.slice();
  for (const direction of [1,-1]) {
    for(let k=1;k<(loop?2*n:n);k++){
      const i=index(direction===1?k:n-1-k), j=index(i-direction);
      const ds=Math.abs(points[i].s-points[j].s);
      const rise=limit*(loop?Math.min(ds,plan.length-ds):ds);
      low[i]=Math.min(low[i],low[j]+rise);
      high[i]=Math.max(high[i],high[j]-rise);
    }
  }
  let y=low.map((v,i)=>(v+high[i])/2);
  // Two moving averages give a triangular kernel and round the crests.
  // Reflect the grade at the ends to preserve a steady incline.
  const radius=Math.min(n-1,Math.ceil(Math.max(27,limit*340)/step));
  for(let pass=0;pass<2;pass++){
    const at=i=>loop ? y[index(i)] : i<0 ? 2*y[0]-y[-i] :
      i>=n ? 2*y[n-1]-y[2*n-2-i] : y[i];
    let sum=0;
    for(let j=-radius;j<=radius;j++)sum+=at(j);
    y=y.map((_,i)=>{
      if(i)sum+=at(i+radius)-at(i-radius-1);
      return sum/(2*radius+1);
    });
  }
  // Equal-index smoothing alone can exceed the selected grade where
  // a tight hairpin has closer samples than the following straight.
  for(const dir of [1,-1]){
    for(let k=1;k<(loop?2*n:n);k++){
      const i=index(dir===1?k:n-1-k),prev=index(i-dir);
      const ds=Math.abs(points[i].s-points[prev].s);
      const rise=limit*Math.max(0,loop?Math.min(ds,plan.length-ds):ds);
      y[i]=Math.min(y[prev]+rise,Math.max(y[prev]-rise,y[i]));
    }
  }
  points.forEach((p,i)=>{
    if(Math.abs(p.h-y[i])>.005)p.elevationSource='graded terrain';
    p.h=y[i];
  });
  return {relief,scale,percent};
}
