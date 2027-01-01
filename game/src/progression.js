import {launch,configure} from './vehicleSpecs.js';
// Local single-player progression. Purchases commit before the equipped model changes.
import {rounds,tier,modes} from './championship.js';
export const CAR_IDS=launch.map(c=>c.id);
export const CAR_NAMES=Object.fromEntries(launch.map(c=>[c.id,c.name]));
const item = (id,label,price,requires=null) => ({id,label,price,requires});
const wheels=[item('stock','Stock wheels',0),item('326_power','326 Power',650),item('enkei_rs05rr','Enkei RS05RR',800),item('enkei_jdm','Enkei JDM',650),item('fifteen52_tarmac_evo','Fifteen52 Tarmac EVO',850),item('fps_z40','FPS Z40',600),item('rotiform','Rotiform',850),item('wedz','Wedz',750)];
const none=item('none','None (stock)',0);
const fitted=(label,price)=>[none,item('fitted',label,price)];
export const paints = [
 item('stock','Factory finish',0),
 {...item('white','Alpine white',180),color:'#e6edea'},
 {...item('red','Rally red',180),color:'#cf1727'},
 {...item('blue','Cobalt blue',180),color:'#1556dc'},
 {...item('yellow','Solar yellow',200),color:'#ffc21b'},
 {...item('teal','Lagoon',220),color:'#00a99b'},
 {...item('violet','Ultra violet',220),color:'#853de0'},
 {...item('black','Satin black',250),color:'#23252a'},
 {...item('forged','Forged carbon wrap',850),color:'#45464a'},
 {...item('champion','Champion gold',0),color:'#e69c2e'}
];
const e46Wheels=[...wheels,item('forged_mesh','Gold mesh / deep dish',750)];
export function catalogFor(id){return {paint:paints,wheels:id==='m3e46'?e46Wheels:wheels,turbo:[none,item('single','Single turbo',1500),item('twin','Twin turbo',2200,'single')]};}
export const CAMBER={min:-10,max:5,step:.5};
function alignment(frontCamber,rearCamber){
 const angle=n=>Number.isFinite(n)?Math.max(CAMBER.min,Math.min(CAMBER.max,Math.round(n/CAMBER.step)*CAMBER.step)):0;
 return {frontCamber:angle(frontCamber),rearCamber:angle(rearCamber)};
}
export function saveAlignment(id,front,rear){
 if(!CAR_IDS.includes(id))return false;
 const next=clean(state);
 Object.assign(next.cars[id].equipped,alignment(front,rear));
 return commit(next);
}
export function stockChoices(id){return Object.fromEntries(Object.entries(catalogFor(id)).map(([k,v])=>[k,v[0].id]));}
const KEY='sideways.garage.progress.v2';
export const POINTS_PER_CREDIT=80;
const fresh=()=>({version:2,credits:500,earned:0,remainder:0,cars:{},career:{},records:{}});
let state=fresh(), saveError='';
const integer=(x,max=1e9)=>Number.isFinite(x)?Math.min(max,Math.max(0,Math.floor(x))):0;
const record=x=>Number.isFinite(x)?Math.max(0,Math.floor(x*10)/10):0;
const champion=s=>rounds.every(r=>tier(r,s.career[r.track]||0)>0);
function clean(raw){
 const next=fresh();if(raw?.version!==2)return next;
 // Preserve retired cars and their purchases when writing an existing save.
 for(const [id,record] of Object.entries(raw.cars||{})){
  if(['cheby','bmv','subie','fard','e46'].includes(id))next.cars[id]=record;
 }
 next.credits=integer(raw.credits);next.earned=integer(raw.earned);next.remainder=integer(raw.remainder,POINTS_PER_CREDIT-1);
 for(const r of rounds) {
  next.career[r.track]=record(raw.career?.[r.track]);
  for(const mode of Object.keys(modes)){
   const key=r.track+'/'+mode;
   next.records[key]=record(raw.records?.[key]);
  }
 }
 for(const id of CAR_IDS){
  const r=raw.cars?.[id],owned={},equipped=stockChoices(id);
  for(const [slot,options] of Object.entries(catalogFor(id))){
   const legacy=slot==='wheels'&&id==='m3e46'?raw.cars?.e46:null;
   const paid=o=>[r,legacy].some(c=>Array.isArray(c?.owned?.[slot])&&c.owned[slot].includes(o.id));
   owned[slot]=options.filter(o=>o.price>0&&paid(o)).map(o=>o.id);
   owned[slot]=owned[slot].filter(v=>{const p=options.find(o=>o.id===v);return !p.requires||owned[slot].includes(p.requires);});
   const choice=r?.equipped?.[slot]??legacy?.equipped?.[slot];if(options.some(o=>o.id===choice&&(choice!=='champion'||champion(next))&&(!o.price||owned[slot].includes(choice))))equipped[slot]=choice;
  }
  Object.assign(equipped,alignment(r?.equipped?.frontCamber,r?.equipped?.rearCamber));
  next.cars[id]={owned,equipped};
 }
 return next;
}
try{state=clean(JSON.parse(localStorage.getItem(KEY)||'null'));}catch{saveError='Save storage is unavailable.';}
function commit(next){
 try{localStorage.setItem(KEY,JSON.stringify(next));state=next;saveError='';return true;}
 catch{saveError='Progress could not be saved. Check browser storage.';return false;}
}
export const wallet=()=>state.credits;
export const storageError=()=>saveError;
export const loadModularChoices=id=>({...alignment(0,0),...stockChoices(id),...state.cars[id]?.equipped});
export const owns=(id,slot,variant)=>(variant!=='champion'||champion(state))&&!!catalogFor(id)[slot]?.find(o=>o.id===variant&&(!o.price||state.cars[id]?.owned?.[slot]?.includes(variant)));
export function purchaseOrEquip(id,slot,variant){
 if(!CAR_IDS.includes(id))return {ok:false,message:'Unknown car'};
 const o=catalogFor(id)[slot]?.find(v=>v.id===variant);
 if(!o)return {ok:false,message:'Unknown part'};
 if(variant==='champion'&&!champion(state))return {ok:false,message:'Win all five rounds first.'};
 if(o.requires&&!owns(id,slot,o.requires))return {ok:false,message:'Buy the single turbo kit first.'};
 const cost=owns(id,slot,variant)?0:o.price;
 if(cost>state.credits)return {ok:false,message:'Not enough credits.'};
 const next=clean(state),car=next.cars[id];next.credits-=cost;
 if(cost)car.owned[slot].push(variant);
 car.equipped[slot]=variant;
 return commit(next)?{ok:true,message:cost?'Purchased and equipped.':'Equipped.'}:{ok:false,message:saveError};
}
export function resetToStock(id){
 if(!CAR_IDS.includes(id))return false;
 const next=clean(state);next.cars[id].equipped=stockChoices(id);return commit(next);
}
export function turboLevel(id){const t=loadModularChoices(id).turbo;return t==='twin'?2:t==='single'?1:0;}
export const turboPower=id=>[1,1.20,1.36][turboLevel(id)];
// Only real, banked drift-score events call this; unbanked, aborted and replay scores never qualify.
export function rewardBank(points){
 const n=integer(points,1000000);if(!n)return 0;
 const next=clean(state),total=n+next.remainder,credits=Math.floor(total/POINTS_PER_CREDIT);
 next.credits=integer(next.credits+credits);next.earned=integer(next.earned+credits);next.remainder=total%POINTS_PER_CREDIT;
 return commit(next)?credits:0;
}
export const careerBest=r=>state.career[r.track]||0;
export const openRound=i=>i>=0&&i<rounds.length&&rounds.slice(0,i).every(r=>tier(r,careerBest(r)));
export const personalBest=(track,mode)=>state.records[track+'/'+mode]||0;
export function finishRun(track,mode,value,index=null){
 if(index!==null&&!Number.isInteger(index))return null;
 const round=index===null?null:rounds[index],next=clean(state);
 if(!rounds.some(r=>r.track===track)||!modes[mode]?.seconds||
   (index!==null&&(!openRound(index)||round.track!==track||round.mode!==mode)))return null;
 const key=track+'/'+mode,previous=personalBest(track,mode);
 next.records[key]=Math.max(previous,record(value));
 let prize=0;
 if(round){
  const best=careerBest(round),before=tier(round,best),after=tier(round,value);
  // First bronze pays the purse, each higher medal adds another 50%.
  if(after>before)prize=round.prize*((after-before)+(before===0?1:0))/2;
  next.career[track]=Math.max(best,record(value));
  next.credits+=prize;next.earned+=prize;
 }
 return commit(next)?{prize,previous}:null;
}

// Percentage changes applied to the player's tune, never compounded across previews.
const bonuses={
 front_fenders:[0,12,0],front_bumper:[0,7,0],canards:[0,8,0],front_lip:[0,10,0],splitter:[0,10,0],
 rear_fenders:[0,0,10],rear_bumper:[0,0,6],rear_canards:[0,0,6],diffuser:[0,0,9],deck_spoiler:[0,0,7],
 side_skirts:[0,5,5],hood:[9,0,0],exhaust:[12,0,0]
};
export function effect(slot,v){
 if(v==='stock'||v==='none')return [0,0,0];
 if(slot==='turbo')return [v==='twin'?36:20,0,0];
 if(slot==='spoiler')return [0,0,v==='carbon_chassis'?16:v==='carbon_wing_1'?13:10];
 if(slot==='wheels')return [0,0,0];
 return bonuses[slot]||[0,0,0];
}
export function buildStats(choices){
 return Object.entries(choices).reduce((sum,[slot,v])=>effect(slot,v).map((n,i)=>n+sum[i]),[0,0,0]);
}
export function applyBuild(params,id,choices=loadModularChoices(id)){
 const profile=launch.find(c=>c.id===id);
 if(!profile)throw Error('Unavailable vehicle: '+id);
 configure(params,profile,choices.turbo);
}
export const SLOT_NAMES={wheels:'Wheels',paint:'Paint & wraps',camber:'Camber',turbo:'Turbo kit'};
