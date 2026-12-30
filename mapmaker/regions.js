import borders from './borders.js';
import local from './local.js';
const groups=[
['Pacific','JP KR TW','render_white fibro_white render_grey brick_cream','tile_charcoal tile_slate',25,1.45,7,33],
['Mediterranean','ES PT IT GR HR CY MT TR','render_white render_sand render_terracotta','terracotta tile_red',22,1.55,7,34],
['Atlantic','GB IE BE NL','brick_red brick_brown brick_cream render_white','tile_slate tile_charcoal tile_red',38,1.8,7,36],
['Nordic','SE NO FI DK IS','brick_red fibro_white render_white render_grey','tile_red tile_charcoal',36,2,7,38],
['Alpine','DE AT CH CZ SI PL SK HU RO FR','render_white render_sand brick_cream','tile_red tile_brown tile_slate',34,1.65,7.5,36],
['Oceania','AU NZ','brick_cream brick_red fibro_white render_white','tile_charcoal zinc tile_brown',22,1.5,8,42],
['Americas','MX BR CO PE CL AR UY CR EC PA','render_sand render_white brick_red render_terracotta','terracotta tile_red tile_sand',20,1.5,8,36],
['North America','US CA','brick_red render_white fibro_white brick_cream','tile_slate tile_charcoal tile_brown',30,1.52,8.2,42],
['South Asia','IN LK PK BD NP','render_white render_sand render_grey brick_red','tile_red zinc',25,1.5,8,34],
['SE Asia','TH VN MY ID PH SG','render_white render_grey render_sand','tile_red tile_brown zinc',26,1.5,8,34],
['Southern Africa','ZA NA BW ZW','brick_cream brick_red render_sand','tile_brown zinc',23,1.5,8,40]];
const inList=(list,code)=>list.split(' ').includes(code);
function inside(x,y,ring){
 let ok=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,d]=ring[j];
  if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)ok=!ok;
 }
 return ok;
}
export function profile([x,y]){
 const code=borders.find(([k,w,e,s,n,r])=>x>=w&&x<=e&&y>=s&&y<=n&&inside(x,y,r))?.[0]||'ZZ';
 let row=groups.find(v=>inList(v[1],code));
 if(code==='US'&&x< -114&&x> -122&&y<35.6&&y>32)row=['Southern California','US','render_sand render_white brick_cream fibro_white render_terracotta','tile_sand tile_brown terracotta tile_charcoal',21,1.52,8.2,42];
 if(code==='FR'&&y<44.7)row=groups[1];
 const [name,,walls,roofs,pitch,walk,lamp,spacing]=row||['Generic','','','',24,1.5,8,40];
 return {code,name,walls:walls.split(' ').filter(Boolean),roofs:roofs.split(' ').filter(Boolean),pitch,walk,lamp,spacing,
 side:inList('AU NZ GB IE JP IN LK PK BD NP MY ID TH SG ZA NA BW ZW KE TZ UG JM CY MT HK MO MU FJ TT BS BB BT BN LS MW MZ SZ ZM GY SR PG TL',code)?1:-1,
 yellow:inList('US CA MX BR CO PE CL AR KR PH NO',code),
 blade:inList('US CA MX AU NZ',code)?'#116446':'#1c3f94',
 stop:inList('MX CR GT HN SV NI PA',code)?'ALTO':inList('BR AR CL CO PE UY EC',code)?'PARE':code==='JP'?'止まれ':'STOP'};
}
export function source(elements,origin){
 const useLocal=Math.abs(origin[0]+117.1255)<.004&&Math.abs(origin[1]-32.7465)<.004;
 const ways=[],stops=[];
 for(const o of elements||[]){
  const t=o.tags||{};
  if(t.bridge==='yes'||t.tunnel==='yes'||Number(t.layer||0)!==0)continue;
  if(o.type==='node'&&t.highway==='stop')stops.push([o.id,t.direction,t.stop]);
  if(o.type==='way'&&o.nodes&&o.geometry&&/^(primary|secondary|tertiary|residential|living_street|unclassified|trunk|motorway)$/.test(t.highway))
    ways.push([o.nodes,o.geometry.map(p=>[p.lon,p.lat]),t.highway,t.lit,t.name,t.sidewalk,t['sidewalk:left'],t['sidewalk:right'],t.lanes,t.oneway,t.surface]);
 }
 return {ways:ways.length?ways:useLocal?local.ways:[],stops:elements?.length?stops:useLocal?local.stops:[],walk:!elements?.length&&useLocal?local.walk:[]};
}
export function match(src,project,h,road,protectedRoad,region){
 const samples=h.samples, tags=[], controls=[], lamp=[], lanes=new Map(),counts=new Map();
 for(const [ids,pts,cls,lit,name,walk,left,right,num,one,surface] of src.ways){
   const points=pts.map(project);
   for(let k=1;k<points.length;k++){
    const a=points[k-1],b=points[k],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    if(len<.1||len>5000)continue;
    const dir=[dx/len,dy/len];
    for(const id of [ids[k-1],ids[k]]){if(!lanes.has(id))lanes.set(id,[]);lanes.get(id).push({dir,point:id===ids[k]?b:a,cls})}
    const steps=Math.ceil(len/1.5);
    for(let j=0;j<=steps;j++){
      const hit=road.nearest(a[0]+dx*j/steps,a[1]+dy*j/steps,6);if(!hit)continue;
      const p=samples[hit.seg],dot=dir[0]*p.tan[0]+dir[1]*p.tan[1];
      if(Math.abs(dot)<.84||hit.dist>Math.min(5,p.width*.55))continue;
      const rank=hit.dist+4*(1-Math.abs(dot));
      if(tags[hit.seg]?.rank<=rank)continue;
      const sides=[left||walk,right||walk].map((v,i)=>v==='yes'||v==='both'||v===(i?'right':'left')?true:v==='no'||v==='none'||v==='separate'||v==='left'||v==='right'?false:null);
      tags[hit.seg]={rank,cls,lit,name,sides:dot<0?sides.reverse():sides,lanes:parseInt(num),one:one==='yes'||one==='-1',surface};
    }
   }
 }
 for(let j=0;j<tags.length;j++)if(tags[j]){
   if(tags[j].cls==='motorway')protectedRoad[j]=1;
   counts.set(tags[j].cls,(counts.get(tags[j].cls)||0)+1);
 }
 for(const [id,direction,stop] of src.stops){
  const list=lanes.get(id)||[];
  for(const {point,dir,cls} of list){
    if(cls==='motorway')continue;
    const hit=road.nearest(...point,4);if(!hit||protectedRoad[hit.seg])continue;
    const s=samples[hit.seg],dot=s.tan[0]*dir[0]+s.tan[1]*dir[1];
    if(Math.abs(dot)<.86||s.structure)continue;
    if(stop!=='all'&&!['forward','backward'].includes(direction))continue;
    for(const sign of stop==='all'?[1,-1]:[Math.sign(dot)*(direction==='forward'?1:-1)]){
      const index=hit.seg-sign*(stop==='all'?Math.ceil((s.width/2+3)/Math.max(.1,samples[1].s)):0);
      if(!samples[index]||protectedRoad[index]||controls.some(q=>q.sign===sign&&Math.abs(q.s-samples[index].s)<7))continue;
      controls.push({index,sign,s:samples[index].s,side:region.side*sign});
    }
  }
 }
 return {tags,controls,classes:Object.fromEntries(counts)};
}
