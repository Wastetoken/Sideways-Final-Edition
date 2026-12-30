// Local single-player progression. Purchases commit before the equipped model changes.
import {rounds,tier,modes} from './championship.js';
export const CAR_IDS = ['cheby','subie','bmv','fard','e46'];
export const CAR_NAMES = {cheby:'Chevelle',subie:'Subie',bmv:'BMV',fard:'Fard',e46:'BMW M3 E46'};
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
export function catalogFor(id) {
 if(id==='subie')return {
  paint:paints,front_bumper:fitted('Intake bumper',350),rear_bumper:fitted('Vented rear valance',300),
  front_fenders:fitted('Louvered front arches',450),rear_fenders:fitted('Wide rear quarters',400),
  side_skirts:fitted('Rocker decks',200),hood:fitted('Hood extractors',200),
  splitter:fitted('Time attack splitter',400),canards:fitted('Front dive planes',250),
  rear_canards:fitted('Rear dive planes',200),deck_spoiler:fitted('Ducktail',300),spoiler:fitted('High wing',550),
  diffuser:fitted('Six-fin diffuser',450),exhaust:fitted('Titanium exhaust tips',350)
 };
 if(id==='e46') return {paint:paints,
  front_fenders:fitted('Vented front fender pair',350),
  front_bumper:fitted('Front bumper corner extensions',150),
  rear_fenders:fitted('Wide rear quarter pair',400),
  side_skirts:fitted('Side skirt / deck pair',200),
  hood:[item('stock','Stock hood',0),item('vented','Vented hood',200)],
  front_lip:fitted('Front splitter',400),
  deck_spoiler:fitted('Deck-mounted rear spoiler',150),
  spoiler:[none,item('carbon_gt','Chassis-mounted GT wing',950)],
  exhaust:[item('stock','Stock exhaust',0),item('track','Track exhaust',150)],
  wheels:[...wheels,item('forged_mesh','Gold mesh / deep dish',750)]
 };
 const c={paint:paints,wheels,spoiler:[none,item('original_wing','Original fitted wing',550),item('carbon_chassis','Chassis-mounted carbon',1200),item('carbon_wing_1','Carbon wing',950)],exhaust:[item('stock','Stock exhaust',0),item('dual','Dual exhaust',500)],diffuser:fitted('Rear diffuser',450)};
 if(id==='bmv'){c.canards=fitted('Canards',300);c.front_lip=fitted('Front lip',350);}
 if(id==='cheby'){
  c.spoiler=[none,item('original_wing','Original fitted wing',550),item('carbon_chassis','Chassis-mounted GT wing',1200),item('carbon_wing_1','Track wing',950)];
  Object.assign(c,{
  front_fenders:fitted('Offset front arches',500),rear_fenders:fitted('Offset rear quarters',500),
  front_bumper:fitted('Corner extensions & valance',350),side_skirts:fitted('Offset side skirts',250)
 });c.splitter=fitted('Front splitter',400);}
 c.turbo=[none,item('single',id==='bmv'?'Single turbo (performance/audio only)':'Single turbo kit',1500)];
 if(id!=='bmv')c.turbo.push(item('twin','Twin turbo upgrade',2200,'single'));
 return c;
}
export const SLOT_NAMES={paint:'Paint & wraps',rear_canards:'Rear canards',rear_bumper:'Rear bumper',front_fenders:'Front fenders',front_bumper:'Front bumper',rear_fenders:'Rear quarters',side_skirts:'Side skirts',hood:'Hood',deck_spoiler:'Deck spoiler',wheels:'Wheels',spoiler:'Wing / spoiler',exhaust:'Exhaust',diffuser:'Rear diffuser',canards:'Canards',front_lip:'Front lip',splitter:'Front splitter',turbo:'Turbo kit'};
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
// Every former E46 bundle owner retains the exact corresponding purchased
// pieces. An unequipped bundle becomes individually owned but not fitted.
const legacyE46Parts={front_fenders:'fitted',front_bumper:'fitted',rear_fenders:'fitted',side_skirts:'fitted',hood:'vented',deck_spoiler:'fitted',exhaust:'track'};
const legacyChevyParts={front_fenders:'fitted',rear_fenders:'fitted',front_bumper:'fitted',side_skirts:'fitted'};
const KEY='sideways.garage.progress.v2';
export const POINTS_PER_CREDIT=80;
const fresh=()=>({version:2,credits:500,earned:0,remainder:0,cars:{},career:{},records:{}});
let state=fresh(), saveError='';
const integer=(x,max=1e9)=>Number.isFinite(x)?Math.min(max,Math.max(0,Math.floor(x))):0;
const record=x=>Number.isFinite(x)?Math.max(0,Math.floor(x*10)/10):0;
const champion=s=>rounds.every(r=>tier(r,s.career[r.track]||0)>0);
function clean(raw){
 const next=fresh();if(raw?.version!==2)return next;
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
   owned[slot]=options.filter(o=>o.price>0&&Array.isArray(r?.owned?.[slot])&&r.owned[slot].includes(o.id)).map(o=>o.id);
   owned[slot]=owned[slot].filter(v=>{const p=options.find(o=>o.id===v);return !p.requires||owned[slot].includes(p.requires);});
   const choice=r?.equipped?.[slot];if(options.some(o=>o.id===choice&&(choice!=='champion'||champion(next))&&(!o.price||owned[slot].includes(choice))))equipped[slot]=choice;
  }
  const kit=id==='e46'?'forged':id==='cheby'?'widebody':null;
  if(kit&&r?.owned?.bodykit?.includes(kit)){
   for(const [slot,part] of Object.entries(id==='cheby'?legacyChevyParts:legacyE46Parts)){
    if(!owned[slot].includes(part))owned[slot].push(part);
    if(r.equipped?.bodykit===kit&&r.equipped?.[slot]===undefined)equipped[slot]=part;
   }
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
 if(slot==='wheels'){
  const i=wheels.findIndex(w=>w.id===v);
  return [[8,5,0],[4,12,0],[0,8,6],[8,0,9],[11,0,0],[4,4,9],[4,7,5]][i-1]||[6,8,0];
 }
 return bonuses[slot]||[0,0,0];
}
export function buildStats(choices){
 return Object.entries(choices).reduce((sum,[slot,v])=>effect(slot,v).map((n,i)=>n+sum[i]),[0,0,0]);
}
export function applyBuild(params,id){
 const [pull,turn,stability]=buildStats(loadModularChoices(id));
 params.accelerationFactor*=1+pull/100;
 params.steeringBoost=turn/100;
 params.stabilityBoost=stability/100;
}
