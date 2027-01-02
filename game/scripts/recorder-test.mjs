import assert from 'node:assert/strict';
import {LapRecorder,hz,bestSegments,analyse} from '../src/driftRecorder.js';
const runs=[], recorder=new LapRecorder(r=>runs.push(r));
const gate={x:0,z:0,yaw:0};
const point=(x,z,slip=0)=>({x,z,kmh:60,slip,yaw:0,road:true,drift:!!slip});
recorder.start({track:'race'},gate);
recorder.add({...point(0,0),kmh:0});
assert.equal(recorder.rows.length,0);
for(let lap=0;lap<2;lap++){
  for(let i=0;i<600;i++){
    const a=i*Math.PI/300;
    const p=point(30*(1-Math.cos(a)),-30*Math.sin(a),i<55?40+5*lap:i>=65&&i<120?-35:0);
    recorder.add(p);
  }
  recorder.add(point(0,0));
}
assert.equal(runs.length,2);
assert.equal(runs[0].seconds,600/hz);
assert.equal(runs[0].links[0].count,2);
assert.equal(runs[0].corners.length,2);
assert.deepEqual(runs[0].transitions,[{from:54,to:65,crossing:55}]);
assert.equal(bestSegments(runs).lap,runs[1]);
assert.equal(bestSegments(runs).corners.length,2);
assert.equal(bestSegments(runs).link.run,runs[1]);
recorder.add(point(1,0));
recorder.stop('reset');
assert.equal(runs[2].complete,false);
assert.equal(runs[2].reason,'reset');
const dirty=runs[1].rows.map((p,i)=>({...p,hit:i===61}));
const invalid={...runs[1],...analyse(dirty)};
assert.equal(invalid.links.length,0);
assert.equal(bestSegments([runs[0],invalid]).lap,runs[0]);
assert.equal(bestSegments([invalid]).corners.length,2);
recorder.start({},gate);
for(let i=0;i<600;i++){
  const a=i*Math.PI/300;
  recorder.add(point(30*(1-Math.cos(a)),30*Math.sin(a)));
}
recorder.add(point(0,0));
assert.equal(recorder.laps,0,'reverse crossing');
recorder.add(point(60,0));
assert.equal(runs.at(-1).reason,'discontinuity');
console.log('Recorder gate, repeated laps, drift links, incidents, ranking and reset passed');
