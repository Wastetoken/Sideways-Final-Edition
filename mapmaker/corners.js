const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const wrapStation=(s,total,closed)=>closed?(s%total+total)%total:clamp(s,0,total);

// Route-space analysis is shared by generated tracks and imported route samples.
// It deliberately uses horizontal arc length: elevation and banking must not bend a sign.
export function analyzeSignageRoute(route,closed=false){
  if(!Array.isArray(route)||route.length<8)return{samples:[],corners:[],total:0,step:2};
  const total=route.at(-1).s,step=2,count=Math.max(4,Math.ceil(total/step)),ds=total/count;
  const source=route.map((p,i)=>{const a=route[Math.max(0,i-1)],b=route[Math.min(route.length-1,i+1)];return{...p,h:Number.isFinite(p.h)?p.h:Math.atan2(b.x-a.x,b.z-a.z)};});
  function sample(s){
    const at=wrapStation(s,total,closed);let lo=0,hi=source.length-1;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(source[mid].s<=at)lo=mid;else hi=mid;}
    const a=source[lo],b=source[Math.min(lo+1,source.length-1)],t=clamp((at-a.s)/Math.max(.0001,b.s-a.s),0,1);
    return{x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t),h:a.h+angleDelta(b.h,a.h)*t,s:at};
  }
  const n=closed?count:count+1,samples=[];
  for(let i=0;i<n;i++)samples.push(sample(Math.min(i*ds,total)));
  const index=(i)=>closed?(i%n+n)%n:clamp(i,0,n-1),smoothed=[];
  const radius=Math.max(2,Math.round(8/ds));
  for(let i=0;i<n;i++){
    let x=0,z=0,weightSum=0;
    for(let j=-radius;j<=radius;j++){const p=samples[index(i+j)],w=1-Math.abs(j)/(radius+1);x+=Math.sin(p.h)*w;z+=Math.cos(p.h)*w;weightSum+=w;}
    smoothed.push(Math.atan2(x/weightSum,z/weightSum));
  }
  const look=Math.max(2,Math.round(6/ds));
  for(let i=0;i<n;i++){
    const a=samples[index(i-look)],b=samples[index(i+look)];
    const distance=closed?2*look*ds:Math.abs(b.s-a.s);
    samples[i].h=smoothed[i];samples[i].curvature=angleDelta(smoothed[index(i+look)],smoothed[index(i-look)])/Math.max(ds,distance);
  }
  const enter=.0045,exit=.0028,core=i=>Math.abs(samples[i].curvature)>=enter;
  let start=0;
  if(closed){const straight=samples.findIndex(p=>Math.abs(p.curvature)<exit);if(straight>=0)start=straight;}
  const order=Array.from({length:n},(_,i)=>(i+start)%n),runs=[];
  for(let pos=0;pos<n;){
    const i=order[pos];if(!core(i)){pos++;continue;}
    const sign=Math.sign(samples[i].curvature);let end=pos;
    while(end+1<n&&core(order[end+1])&&Math.sign(samples[order[end+1]].curvature)===sign)end++;
    let a=pos,b=end;
    while(a>0){const j=order[a-1],k=samples[j].curvature;if(Math.abs(k)<exit||Math.sign(k)!==sign||samples[j].s-samples[order[a]].s<-40)break;a--;}
    while(b+1<n){const j=order[b+1],k=samples[j].curvature;if(Math.abs(k)<exit||Math.sign(k)!==sign||samples[j].s-samples[order[b]].s>40)break;b++;}
    runs.push({a,b,sign});pos=end+1;
  }
  const corners=[];
  for(const run of runs){
    let turn=0,peak=0,peakPos=run.a,peakValues=[];
    for(let pos=run.a;pos<=run.b;pos++){
      const k=samples[order[pos]].curvature;turn+=k*ds;peakValues.push(Math.abs(k));
      if(Math.abs(k)>peak){peak=Math.abs(k);peakPos=pos;}
    }
    const length=(run.b-run.a)*ds;
    if(peak<.006||Math.abs(turn)<.18||length<4)continue;
    const startIndex=order[run.a],endIndex=order[run.b],peakIndex=order[peakPos];
    const severity=peak>=.02?'sharp':peak>=.009?'moderate':'gentle';
    let kind=Math.abs(turn)>2.35&&peak>.015?'hairpin':severity;
    const sorted=peakValues.slice().sort((a,b)=>a-b),median=sorted[Math.floor(sorted.length*.5)]||peak;
    if(kind!=='hairpin'&&length>45&&peak/Math.max(.001,median)>2.15)kind='compound-radius';
    corners.push({index:corners.length,start:samples[startIndex].s,end:samples[endIndex].s,s:samples[peakIndex].s,length,turn,curvature:samples[peakIndex].curvature,peak,sign:Math.sign(turn)||run.sign,outside:-(Math.sign(turn)||run.sign),severity,kind,sBend:false,startIndex,endIndex,peakIndex});
  }
  corners.sort((a,b)=>a.start-b.start);corners.forEach((c,i)=>c.index=i);
  for(let i=0;i<corners.length-1;i++){
    const a=corners[i],b=corners[i+1];
    if(a.sign!==b.sign&&b.start-a.end<45&&Math.abs(a.turn)>.2&&Math.abs(b.turn)>.2){a.sBend=b.sBend=true;a.kind=b.kind='s-bend';a.pair=b.index;b.pair=a.index;}
  }
  return{samples,corners,total,step:ds};
}
