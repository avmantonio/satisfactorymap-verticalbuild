// Saved Locations transformed back into actor space (metres), solo and BuildITBIIIIIG.
import { BUILDABLE_MODELS, modelParts } from '../map/static/map/regional_models/registry.js';
import { Triangle, Vector3 } from '../map/static/map/vendor/three.module.min.js';

const models = BUILDABLE_MODELS.filter(m => /^(power-tower|wall-outlet-)/.test(m.id));
if (models.length !== 8) throw new Error("Expected two towers and six wall outlets");
for (const model of models) {
  const tower = model.id.startsWith('power-tower');
  const targets = tower ? [[0,6.1,24.5],[0,-6.1,24.5],[0,0,12.1]]
    : model.id.includes('double') ? [[.7,0,0],[-.7,0,0]] : [[.8,0,0]];
  const parts = modelParts(model);
  for (const xyz of targets) {
    const point = new Vector3(...xyz), tri = new Triangle(), near = new Vector3();
    let gap = Infinity;
    for (const { positions: a } of parts) {
      for (let i = 0; i < a.length; i += 9) {
        tri.a.fromArray(a,i);
        tri.b.fromArray(a,i+3);
        tri.c.fromArray(a,i+6);
        gap = Math.min(gap, tri.closestPointToPoint(point,near).distanceTo(point));
      }
    }
    console.log(model.id, xyz, gap.toFixed(3), 'm');
    if (!(gap < .03)) process.exitCode = 1;
  }
}
