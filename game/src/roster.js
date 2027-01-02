export {launch,locked} from './vehicleSpecs.js';
import {runs} from './benchmarks.js';
// All bars share one scale per test across the entire fleet and all kits.
// A shorter time or stopping distance fills more of its bar.
const tests=[
 ['Power',' kW',0,false,'Rated wheel power with the fitted turbo kit, before the drive torque adjustment'],
 ['0–100 km/h',' s',2,true,'Standing start on dry pavement'],
 ['Turn-in','°/s',0,false,'Yaw rate after 0.2 s steering from 80 km/h'],
 ['Drift angle','°',0,false,'Slip 1.6 s after turning in at 65 km/h and applying power on dry pavement'],
 ['100–0 km/h',' m',1,true,'Braking distance on dry pavement'],
 ['Mass',' kg',0,false,'Vehicle mass used in the driving simulation']
];
const builds=Object.values(runs).flatMap(Object.values);
const score=(v,i)=>tests[i][3]?1/v:v;
const max=tests.map((_,i)=>Math.max(...builds.map(run=>score(run[i],i))));
export function ratings(car,turbo='none'){
 const base=runs[car.id].none;
 return Object.fromEntries(runs[car.id][turbo].map((v,i)=>{
  const [name,unit,places,,hint]=tests[i];
  const stock=100*score(base[i],i)/max[i],total=100*score(v,i)/max[i];
  const gain=i===0?v-base[i]:0;
  return [name,{stock,total,text:v.toFixed(places)+unit,gain,hint}];
 }));
}
