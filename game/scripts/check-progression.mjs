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
const slots=['front_fenders','rear_fenders','front_bumper','side_skirts'];
for(const k of slots)assert.equal(build('cheby')[k],'fitted');
assert.equal(build('cheby').paint,'stock');
assert.equal(buy('cheby','bodykit','widebody').ok,false);
assert.equal(buy('cheby','front_bumper','none').ok,true);
assert.equal(build('cheby').front_fenders,'fitted');
assert.equal(wallet(),500);
assert.equal(buy('cheby','paint','forged').ok,false);
assert.equal(buy('subie','paint','champion').ok,false);
assert.equal(buy('subie','front_fenders','fitted').ok,true);
assert.equal(garage.saveAlignment('subie',-6.1,3.5),true);
assert.equal(build('subie').frontCamber,-6);
assert.equal(build('subie').rearCamber,3.5);
assert.equal(build('cheby').frontCamber,0);
assert.equal(wallet(),50);
assert.equal(build('subie').rear_fenders,'none');
const params={turnFactor:1,accelerationFactor:1,oversteer:1};
garage.applyBuild(params,'subie');
assert.deepEqual(params,{turnFactor:1,accelerationFactor:1,oversteer:1,steeringBoost:.12,stabilityBoost:0});
garage.resetToStock('subie');
assert.equal(build('subie').frontCamber,0);
assert.equal(build('subie').rearCamber,0);
assert.equal(buy('subie','front_fenders','fitted').ok,true);
assert.equal(wallet(),50);
assert.equal(finish('short','combo',9999,1),null);
assert.equal(finish('sideways','arcade',100000).prize,0);
assert.equal(garage.openRound(1),false);
assert.equal(finish('sideways','arcade',2000,0).prize,450);
assert.equal(finish('sideways','arcade',2000,0).prize,0);
assert.equal(finish('sideways','arcade',8000,0).prize,225);
assert.equal(finish('sideways','arcade',30000,0).prize,225);
assert.equal(wallet(),950);
assert.equal(buy('cheby','paint','forged').ok,true);
assert.equal(wallet(),100);
for(let i=1;i<rounds.length;i++){
 const r=rounds[i];
 assert.equal(garage.openRound(i),true);
 assert.equal(finish(r.track,r.mode,r.goals[2],i).prize,2*r.prize);
 assert.equal(finish(r.track,r.mode,r.goals[0],i).prize,0);
}
assert.equal(buy('subie','paint','champion').ok,true);
assert.equal(garage.saveAlignment('e46',-30,20),true);
const reload=await import('../src/progression.js?reload');
assert.equal(reload.loadModularChoices('subie').paint,'champion');
assert.equal(reload.loadModularChoices('cheby').paint,'forged');
assert.equal(reload.loadModularChoices('cheby').front_bumper,'none');
assert.equal(reload.wallet(),wallet());
assert.equal(reload.loadModularChoices('e46').frontCamber,garage.CAMBER.min);
assert.equal(reload.loadModularChoices('e46').rearCamber,garage.CAMBER.max);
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
const file=readFileSync(new URL('../src/models/subie-modular.glb',import.meta.url));
const gltf=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)));
const catalog=gltf.nodes[gltf.scenes[1].nodes[0]];
const slotsInFile=catalog.children.map(i=>gltf.nodes[i].extras.sidewaysSlot);
assert.deepEqual(slotsInFile.sort(),Object.keys(garage.catalogFor('subie')).filter(s=>s!=='paint').sort());
assert.deepEqual(gltf.nodes.map(n=>n.extras?.sidewaysCorner).filter(Boolean).sort(),['FL','FR','RL','RR']);
const visited=new Set();
function visit(i){
 assert(!visited.has(i),'Duplicated mesh or group '+i);
 visited.add(i);
 for(const child of gltf.nodes[i].children||[])visit(child);
}
for(const scene of gltf.scenes)scene.nodes.forEach(visit);
assert.equal(visited.size,gltf.nodes.length);
console.log('Subie stock scene, four corners and '+slotsInFile.length+' independent part groups passed.');
