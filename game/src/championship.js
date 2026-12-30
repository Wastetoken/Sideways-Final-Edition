// Each event counts a different driving skill. Times use whole simulation ticks.
export const modes = {
  arcade: {name:'Score attack', seconds:60, rule:'Build a multiplier and bank as many points as you can.'},
  combo: {name:'One combo', seconds:45, rule:'Your biggest bank wins. Straighten up for 2 seconds to bank before time runs out.'},
  angle: {name:'Angle trial', seconds:60, rule:'Hold a drift at 30° or more on the road. Only time spent sideways counts.'},
  survival: {name:'Overtime', seconds:35, rule:'Only on-road banks count. Straighten for 2s. Bank 500+ for +6s, up to 90s. Hard hits cost 5s.'},
  ghost: {name:'Ghost duel', seconds:60, rule:'Beat your saved 60-second run. Save a score to set your first ghost.'},
  freeroam: {name:'Free ride', rule:'Practice without a clock. Bank drifts to earn credits.'}
};
export const rounds = [
  {track:'sideways', name:'Opening night', mode:'arcade', goals:[1500,7500,27000], prize:450},
  {track:'short', name:'All in', mode:'combo', goals:[1200,12000,45000], prize:600},
  {track:'backwoods', name:'Full lock', mode:'angle', goals:[4,8,13], prize:800},
  {track:'race', name:'Extra life', mode:'survival', goals:[5500,16000,38000], prize:1000},
  {track:'japanese', name:'Final heat', mode:'arcade', goals:[14000,32000,62000], prize:1500}
];
export const medals = ['No medal','Bronze','Silver','Gold'];
export const tier = (round,value) => round.goals.filter(goal=>value>=goal).length;
export function amount(mode,value) {
  return mode==='angle' ? (Math.floor(value*10)/10).toFixed(1)+' s' : Math.floor(value).toLocaleString()+' pts';
}
export function runValue(game,score) {
  if(game.mode==='combo') return game.bestBank;
  if(game.mode==='survival') return game.eventBanks;
  if(game.mode==='angle') return Math.floor(game.angleTicks/6)/10;
  return score;
}
export function countSkill(game,snap,impact) {
  if(game.mode==='angle' && game.onRoadCache && game.score.isDrifting &&
    Math.abs(game.car.driftAngle)>=30 && impact<=game.wallWipe) game.angleTicks++;
  if(game.mode==='survival' && impact>game.wallWipe && game.wallCd<=0){
    game.arcadeLeft=Math.max(0,game.arcadeLeft-5);
    game.pushFeed({type:'wall',text:'IMPACT  −5s'});
  }
}
export function countBank(game,points) {
  game.bestBank=Math.max(game.bestBank,points);
  if(game.mode==='survival')game.eventBanks+=points;
  if(game.mode==='survival' && points>=500){
    const extra=Math.min(6,90-game.elapsed-game.arcadeLeft);
    if(extra>0){
      game.arcadeLeft+=extra;
      game.pushFeed({type:'mult',text:'OVERTIME  +'+Math.round(extra)+'s'});
    }
  }
}
