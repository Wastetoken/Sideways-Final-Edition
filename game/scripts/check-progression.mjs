// Run with node game/scripts/check-progression.mjs. Uses an isolated in-memory save.
import assert from 'node:assert/strict';
import {rounds,countBank,countSkill,runValue} from '../src/championship.js';
let data=JSON.stringify({version:2,credits:500,cars:{cheby:{
 owned:{bodykit:['widebody']},equipped:{bodykit:'widebody'}
}}});
Object.defineProperty(globalThis,'localStorage',{value:{
 getItem:()=>data,setItem:(_,text)=>{data=text;}
}});
const garage=await import('../src/progression.js');
const {purchaseOrEquip:buy,loadModularChoices:build,finishRun:finish,wallet}=garage;
import {launch,locked} from '../src/roster.js';
import {axles} from '../src/axles.js';
assert.equal(launch.length,12);
assert.equal(locked.length,20);
assert.equal(new Set([...garage.CAR_IDS,...locked]).size,32);
const profiles=new Set();
for(const id of garage.CAR_IDS){
 const params={accelerationFactor:1};
 garage.applyBuild(params,id);
 profiles.add(JSON.stringify(params));
 assert.equal(build(id).frontCamber,0);
}
assert.equal(profiles.size,12);
for(const id of [...locked,'cheby']){
 assert.equal(buy(id,'paint','white').ok,false);
 assert.equal(garage.saveAlignment(id,-4,-4),false);
}
assert.equal(buy('ae86','paint','forged').ok,false);
assert.equal(buy('s13','paint','champion').ok,false);
assert.equal(buy('s13','paint','white').ok,true);
assert.equal(garage.saveAlignment('s13',-6.1,3.5),true);
assert.equal(build('s13').frontCamber,-6);
assert.equal(build('s13').rearCamber,3.5);
assert.equal(build('ae86').frontCamber,0);
garage.resetToStock('s13');
assert.equal(build('s13').frontCamber,0);
assert.equal(buy('s13','paint','white').ok,true);
assert.equal(wallet(),320);
assert.equal(finish('short','combo',9999,1),null);
assert.equal(finish('sideways','arcade',100000).prize,0);
assert.equal(garage.openRound(1),false);
assert.equal(finish('sideways','arcade',2000,0).prize,450);
assert.equal(finish('sideways','arcade',2000,0).prize,0);
assert.equal(finish('sideways','arcade',8000,0).prize,225);
assert.equal(finish('sideways','arcade',30000,0).prize,225);
assert.equal(wallet(),1220);
assert.equal(buy('ae86','paint','forged').ok,true);
assert.equal(wallet(),370);
for(let i=1;i<rounds.length;i++){
 const r=rounds[i];
 assert.equal(garage.openRound(i),true);
 assert.equal(finish(r.track,r.mode,r.goals[2],i).prize,2*r.prize);
 assert.equal(finish(r.track,r.mode,r.goals[0],i).prize,0);
}
assert.equal(buy('s13','paint','champion').ok,true);
assert.equal(garage.saveAlignment('m3e46',-30,20),true);
const reload=await import('../src/progression.js?reload');
assert.equal(reload.loadModularChoices('s13').paint,'champion');
assert.equal(reload.loadModularChoices('ae86').paint,'forged');
assert.equal(reload.loadModularChoices('ae86').turbo,'none');
assert.equal(reload.wallet(),wallet());
assert.equal(reload.loadModularChoices('m3e46').frontCamber,garage.CAMBER.min);
assert.equal(reload.loadModularChoices('m3e46').rearCamber,garage.CAMBER.max);
assert.equal(reload.careerBest(rounds[0]),30000);
const game={mode:'survival',bestBank:0,eventBanks:0,elapsed:4,arcadeLeft:21,pushFeed(){},wallWipe:2,wallCd:0};
countBank(game,499);assert.equal(game.arcadeLeft,21);
countBank(game,500);assert.equal(game.arcadeLeft,27);
assert.equal(runValue(game,0),999);
countSkill(game,{},3);assert.equal(game.arcadeLeft,22);
for(let i=0;i<20;i++)countBank(game,600);
assert.equal(game.arcadeLeft+game.elapsed,90);
game.mode='combo';assert.equal(runValue(game,65000),600);
Object.assign(game,{mode:'angle',car:{driftAngle:-31},score:{isDrifting:true},angleTicks:0,onRoadCache:true});
for(let i=0;i<240;i++)countSkill(game,{},0);
game.onRoadCache=false;
for(let i=0;i<60;i++)countSkill(game,{},0);
assert.equal(runValue(game,0),4);
console.log('Save migration, purchases, handling, medals, rewards, persistence and mode checks passed.');
import {readFileSync} from 'node:fs';
for(const id of [...garage.CAR_IDS,...locked]){
 const file=readFileSync(new URL('../src/models/roster/'+id+'.glb',import.meta.url));
 assert.equal(file.toString('ascii',0,4),'glTF');
 assert.equal(axles[id][1].length,4);
 assert.ok(readFileSync(new URL('../src/models/roster/'+id+'.png',import.meta.url)).length);
}
console.log('12 handling profiles and 20 locked models passed.');

// Wheel ownership persists separately from camber, paint and engine choices.
for(const id of garage.CAR_IDS){
 const options=garage.catalogFor(id).wheels;
 assert.equal(options.length,id==='m3e46'?9:8);
 assert.equal(options[0].id,'stock');
}
garage.rewardBank(1000000);
const beforeWheels=wallet();
assert.ok(buy('ae86','wheels','enkei_rs05rr').ok);
assert.equal(wallet(),beforeWheels-800);
garage.resetToStock('ae86');
assert.equal(build('ae86').wheels,'stock');
assert.ok(buy('ae86','wheels','enkei_rs05rr').ok);
assert.equal(wallet(),beforeWheels-800);
assert.equal(build('s13').wheels,'stock');
assert.deepEqual(garage.effect('wheels','enkei_rs05rr'),[0,0,0]);
assert.ok(buy('m3e46','wheels','forged_mesh').ok);
console.log('Wheel catalog, purchases, re-equipping and reset passed.');
