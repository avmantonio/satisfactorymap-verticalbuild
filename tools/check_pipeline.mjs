import assert from 'node:assert/strict';
import * as T from '../map/static/map/vendor/three.module.min.js';
import {PIPE_CLASSES,PIPE_MAX_RADIUS,pipeParts,regionalPipeParts,pipeIndicatorCenters} from '../map/static/map/regional_models/pipeline.js';
import {MODEL_MATERIALS} from '../map/static/map/regional_models/registry.js';

for(const [length,expected] of [[0,[]],[3.999,[]],[4,[2]],[8,[4]],[11.999,[5.9995]],
  [12,[2,10]],[20,[2,10,18]],[56,[4,12,20,28,36,44,52]]]){
  assert.deepEqual(pipeIndicatorCenters(length),expected);
  assert.deepEqual(pipeIndicatorCenters(length,true),[]);
}
const paths=[[[0,0,0],[0,0,8]],[[0,0,0],[0,8,0]],[[0,0,0],[8,0,0]],
  [[0,0,0],[0,0,0],[0,0,8]],[[0,0,0],[2,1,2],[4,2,2],[6,2,0]],
  [[0,0,0],[0,0,4],[0,0,0]],[[0,0,0],[0,0,.1]]];
let cases=0;
for(const name of PIPE_CLASSES)for(const path of paths){
  const parts=pipeParts(path.map(p=>new T.Vector3(...p)),name);
  assert.ok(parts.length);
  for(const {key,geometry} of parts){
    assert.ok(MODEL_MATERIALS[key],key);
    assert.ok([...geometry.attributes.position.array,...geometry.attributes.normal.array].every(Number.isFinite));
    geometry.dispose();
  }
  cases++;
}
// Body diameter measured from SM_Pipe_Static, independent of path length.
for(const name of PIPE_CLASSES)for(const length of [1,8,56]){
  const parts=pipeParts([new T.Vector3(),new T.Vector3(0,0,length)],name);
  let radius=0;
  for(const {geometry} of parts){
    const p=geometry.attributes.position;
    for(let i=0;i<p.count;i++)radius=Math.max(radius,Math.hypot(p.getX(i),p.getY(i)));
    geometry.dispose();
  }
  const original=/MK2/.test(name)?.94:/NoIndicator/.test(name)?.995:.88;
  const profileMax=/MK2/.test(name)?(length<1.6?.94:Math.hypot(.9975,.075)):/NoIndicator/.test(name)?.995:length<4?.88:1;
  const expected=profileMax*.75/original;
  assert.ok(Math.abs(radius-expected)<1e-5,`${name}: ${radius} != ${expected}`);
  assert.ok(radius<=PIPE_MAX_RADIUS);
  const body=parts.find(p=>p.key===(name.includes('NoIndicator')&&!name.includes('MK2')?'ficsitOrange':'orange')).geometry.attributes.position;
  assert.ok(Math.abs(Math.hypot(body.getX(0),body.getY(0))-.75)<1e-6);

}
const clipped=regionalPipeParts([[0,0,0],[8,0,0]],'Build_PipelineMK2_C',{indicators:false});
assert.ok(!clipped.some(p=>p.key==='black'));
// A height window ending on the centreline used to discard the upper shell.
// Every vertex must survive both planes when the new radial margin is applied.
for(const name of PIPE_CLASSES){
  const parts=regionalPipeParts([[0,0,3],[8,0,3]],name);
  let aboveOldCut=false;
  for(const {positions} of parts)for(let i=2;i<positions.length;i+=3){
    aboveOldCut ||= positions[i]>3;
    assert.ok(positions[i]>=3-PIPE_MAX_RADIUS&&positions[i]<=3+PIPE_MAX_RADIUS);
  }
  assert.ok(aboveOldCut);
}
const clean=regionalPipeParts([[0,0,0],[8,0,0]],'Build_Pipeline_NoIndicator_C');
assert.deepEqual(clean.map(p=>p.key),['ficsitOrange']);
assert.deepEqual(pipeParts([new T.Vector3(),new T.Vector3()]),[]);
assert.deepEqual(pipeParts([new T.Vector3(),new T.Vector3(NaN,0,0)]),[]);
console.log(`PASS: indicator thresholds, ${cases} variant/path cases, measured 1.5 m body diameter at 1/8/56 m, materials, clipping, invalid paths`);
