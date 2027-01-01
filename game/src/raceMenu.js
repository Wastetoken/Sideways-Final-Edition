import {rounds,modes,tier,medals,amount,runValue} from './championship.js';
import {careerBest,openRound,finishRun,personalBest,storageError,wallet,POINTS_PER_CREDIT} from './progression.js';

const $=id=>document.getElementById(id);
const icons={
 career:'M7 3h10v5q0 6-5 7-5-1-5-7zM7 5H3q0 6 5 6m9-6h4q0 6-5 6m-4 4v5m-4 1h8',
 arcade:'M4 18a9 9 0 1 1 16 0H4zm8-4 5-6M6 12l1 1m5-8v2',
 combo:'M3 7h8l5 10h5m-3-3 3 3-3 3M3 17h6l1-2m4-6 2-2h5m-3-3 3 3-3 3',
 angle:'M2 19h20M4 18 19 3M11 11q4 3 4 8m5-10 1-6-6 1',
 survival:'M9 2h6m-3 0v3m6 2 2-2M12 9v5l3 1M4 13a8 8 0 1 0 16 0 8 8 0 1 0-16 0',
 ghost:'M4 21V10a8 8 0 1 1 16 0v11l-4-3-4 3-4-3zM9 9v2m6-2v2',
 freeroam:'M12 12c-3-5-5-6-7-5-5 2-4 10 1 10 4 0 8-10 12-10 5 0 6 8 1 10-2 1-4 0-7-5'
};
export function createRaceMenu({tracks,trackName,currentTrack,chooseTrack,start,ghostBest}){
 let selected='career',index=rounds.findIndex(r=>!tier(r,careerBest(r)));
 if(index<0)index=rounds.length-1;
 const buttons=[];
 for(const [key,path] of Object.entries(icons)){
  const btn=document.createElement('button');
  btn.dataset.mode=key;
  btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg><b>'+
    (key==='career'?'Championship':modes[key].name)+'</b><small></small>';
  btn.onclick=()=>{selected=key;refresh();};
  buttons.push(btn);$('modeList').append(btn);
 }
 function refresh(){
  const career=selected==='career',r=rounds[index],mode=career?r.mode:selected;
  $('careerBoard').replaceChildren();
  const title=document.createElement('strong');
  title.textContent='CHAMPIONSHIP';
  $('careerBoard').append(title);
  rounds.forEach((round,i)=>{
   const best=careerBest(round),row=document.createElement('button');
   row.innerHTML='<span>0'+(i+1)+'  '+round.name+'</span><b>'+(!openRound(i)?'Locked':best?medals[tier(round,best)]+'  ·  '+amount(round.mode,best):'Ready')+'</b>';
   row.onclick=()=>{selected='career';index=i;$('eventPanel').hidden=true;
    if($('mGarage').classList.contains('shopping'))$('sidewaysUpgradeGarage').click();
    refresh();};
   $('careerBoard').append(row);
  });
  const prize=document.createElement('p');
  prize.textContent=rounds.every(r=>tier(r,careerBest(r)))?'Champion gold unlocked':'Win bronze in all five rounds to unlock Champion gold paint.';
  $('careerBoard').append(prize);
  const track=career?r.track:currentTrack();
  for(const btn of buttons){
   const key=btn.dataset.mode;
   btn.setAttribute('aria-pressed',String(key===selected));
   btn.querySelector('small').textContent=key==='career'?rounds.filter(r=>tier(r,careerBest(r))).length+'/5':
    key==='freeroam'?'∞':modes[key].seconds+'s';
  }
  $('raceTitle').textContent=career?r.name:trackName(track);
  $('tRace').textContent=career?'Drive':modes[mode].name.toUpperCase();
  $('raceType').textContent=career?'ROUND 0'+(index+1)+' / 05     ·     '+trackName(track):modes[mode].name+'   /   SELECT CIRCUIT';
  $('raceInfo').textContent=(career?modes[mode].name+' · '+modes[mode].seconds+'s   /   ':'')+modes[mode].rule;
  const best=career?careerBest(r):personalBest(track,mode);
  $('raceGoals').replaceChildren();
  if(career){
   for(const [i,v] of r.goals.entries()){
    const b=document.createElement('span');
    b.className='medal medal'+i;b.textContent=medals[i+1]+' '+v.toLocaleString()+(mode==='angle'?'s':'');
    $('raceGoals').append(b);
   }
   $('raceReward').textContent=!openRound(index)?'Win bronze in round 0'+index+' to unlock':
    tier(r,best)?medals[tier(r,best)]+'  /  Best '+amount(mode,best):'Win bronze  +'+r.prize.toLocaleString()+' CR';
  }else{
   $('raceReward').textContent=mode==='ghost'?(ghostBest(track)?'Ghost  '+amount(mode,ghostBest(track)):'No saved ghost yet'):
    mode==='freeroam'?POINTS_PER_CREDIT+' banked pts = 1 CR':best?'Best  '+amount(mode,best):'Set your first record';
  }
  $('launch').textContent=career&&!openRound(index)?'Locked':career?'Start round':'Drive';
  $('launch').dataset.roundLocked=String(career&&!openRound(index));
  $('launch').disabled=(career&&!openRound(index))||$('launch').dataset.carReady==='false';
  $('raceGoals').hidden=!career;
  $('circuitView').hidden=career;
  $('roundRail').hidden=!career;
  $('roundRail').replaceChildren();
  rounds.forEach((r,i)=>{
   const b=document.createElement('button');
   b.title=r.name+' · '+medals[tier(r,careerBest(r))];
   b.textContent='0'+(i+1);b.className=i===index?'active':openRound(i)?'open':'';
   b.onclick=()=>{index=i;refresh();};$('roundRail').append(b);
  });
 }
 function step(dir){
  if(selected==='career')index=(index+dir+rounds.length)%rounds.length;
  else chooseTrack((tracks.indexOf(currentTrack())+dir+tracks.length)%tracks.length);
  refresh();
 }
 function launch(){
  if(selected==='career'){
   if(!openRound(index))return;
   const r=rounds[index];start(r.track,r.mode,index);
  }else start(currentTrack(),selected,null);
 }
 $('stagePrev').onclick=()=>step(-1);$('stageNext').onclick=()=>step(1);
 $('launch').onclick=launch;
 $('circuitView').onclick=()=>{$('quickDriveBtn').click();};
 document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#gTools,#toolsToggle,.modal,dialog'))$('gTools').hidden=true;
  if(!e.target.closest('#eventPanel,#eventBtn'))$('eventPanel').hidden=true;
 });
 $('toolsToggle').onclick=()=>{$('gTools').hidden=!$('gTools').hidden;$('eventPanel').hidden=true;};
 $('eventBtn').onclick=()=>{$('eventPanel').hidden=!$('eventPanel').hidden;$('gTools').hidden=true;};
 $('recordsClose').onclick=()=>{$('eventPanel').hidden=true;};
 window.addEventListener('keydown',e=>{
  if(document.body.dataset.screen!=='menu'||!$('raceLoading').hidden||$('mGarage').classList.contains('tracks')||
    document.querySelector('.modal:not([hidden]),dialog[open],#swEditorShell:not([hidden])')||e.target.matches('input,textarea,select'))return;
  if(e.code==='Escape'){ $('eventPanel').hidden=true;$('gTools').hidden=true; }
  if($('mGarage').classList.contains('shopping')||!$('gTools').hidden||!$('eventPanel').hidden)return;
  if(['ArrowUp','ArrowDown'].includes(e.code)){
   const i=buttons.findIndex(b=>b.dataset.mode===selected);
   buttons[(i+(e.code==='ArrowUp'?-1:1)+buttons.length)%buttons.length].click();
   e.preventDefault();
  }
  if(e.code==='BracketLeft'||e.code==='BracketRight')step(e.code==='BracketLeft'?-1:1);
 });
 function results(game,score){
  const round=rounds[game.round],mode=game.mode,value=runValue(game,score);
  const saved=finishRun(game.track.id,mode,value,game.round);
  const rank=round?tier(round,value):0;
  $('heatTitle').textContent=round?rank?medals[rank]+'  /  '+round.name:'Try again  /  '+round.name:
    saved&&value>saved.previous?'Personal best':modes[mode].name;
  $('heatValue').textContent=amount(mode,value);
  $('heatNote').textContent=!saved?storageError()||'Run not saved':round?
   (!rank?'Bronze requires '+amount(mode,round.goals[0]):game.round===rounds.length-1?
     'Champion gold paint unlocked for every car.':'Round 0'+(game.round+2)+' unlocked')+
    (rank&&rank<3?'  ·  '+medals[rank+1]+' at '+amount(mode,round.goals[rank]):''):
    'Best  '+amount(mode,Math.max(saved.previous,value));
  $('heatCredits').textContent='+'+game.runCredits.toLocaleString()+' CR banked   /   +'+(saved?.prize||0).toLocaleString()+' CR bonus   /   '+wallet().toLocaleString()+' CR total';
  const next=game.round+1;
  $('heatNext').hidden=!round||!rank||!openRound(next);
  $('heatNext').onclick=()=>{index=next;refresh();$('heatResult').hidden=true;launch();};
  if(round)index=rank&&openRound(next)?next:game.round;
  $('heatResult').hidden=false;
 }
 refresh();
 return {refresh,launch,results,trackMode:()=>selected==='career'?'freeroam':selected};
}
