// One geometry module per buildable. Class assignment is exact and explicit.
import { make as smelter } from './smelter.js';
import { make as constructor } from './constructor.js';
import { make as storage } from './storage.js';
import { make as refinery } from './refinery.js';
import { make as manufacturer } from './manufacturer.js';
import { make as pump } from './pump.js';
import { make as merger } from './merger.js';
import { make as splitter } from './splitter.js';
import { make as assembler } from './assembler.js';
import { make as foundry } from './foundry.js';
import { make as blender } from './blender.js';
import { make as oil } from './oil.js';
import { make as water } from './water.js';
import { make as miner } from './miner.js';
import { make as packager } from './packager.js';
import { make as buffer } from './buffer.js';
import { make as pipeCross } from './pipeCross.js';
import { make as makeFoundation } from './foundation.js';
import { make as wall } from './wall.js';
import { make as window } from './window.js';

export const MODEL_MATERIALS = Object.freeze({
  frame:'#49565c', dark:'#17242b', trim:'#9ca9aa', smelter:'#c9844b',
  constructor:'#d4bd6c', logistics:'#6e9d9a',
  steel:'#424d50', black:'#161e20', rib:'#748381', silver:'#a6aea3',
  orange:'#d77238', amber:'#d59b49', pale:'#d5b67b', teal:'#5c837d',
  concrete:'#888d80', edge:'#4b5554', glass:'#91bbc1',
});

const FOUNDATION_MODELS = [
  { suffix:'ficsit', surface:'ficsit', byHeight:{
    1:['Build_Foundation_8x1_01_C'],
    2:['Build_Foundation_8x2_01_C'],
    4:['Build_Foundation_8x4_01_C'],
  } },
  { suffix:'asphalt', surface:'dark', byHeight:{
    1:['Build_Foundation_Asphalt_8x1_C'],
    2:['Build_Foundation_Asphalt_8x2_C'],
    4:['Build_Foundation_Asphalt_8x4_C'],
  } },
  { suffix:'polished', surface:'silver', byHeight:{
    1:['Build_Foundation_ConcretePolished_8x1_C'],
    2:['Build_Foundation_ConcretePolished_8x2_2_C'],
    4:['Build_Foundation_ConcretePolished_8x4_C'],
  } },
  { suffix:'concrete', surface:'concrete', byHeight:{
    1:['Build_Foundation_Concrete_8x1_C'],
    2:['Build_Foundation_Concrete_8x2_C'],
    4:['Build_Foundation_Concrete_8x4_C'],
  } },
  { suffix:'metal', surface:'steel', byHeight:{
    1:['Build_Foundation_Metal_8x1_C'],
    2:['Build_Foundation_Metal_8x2_C'],
    4:['Build_Foundation_Metal_8x4_C'],
  } },
];

const FOUNDATION_DEFINITIONS = FOUNDATION_MODELS.flatMap((finish) => [1, 2, 4].map((heightM) => ({
  id:'foundation-'+finish.suffix+'-'+heightM+'m',
  make:(parts) => makeFoundation(parts, heightM, finish.surface),
  sizeKind:'named-box',
  classes:finish.byHeight[heightM],
})));

const MODEL_DEFINITIONS = [
  { id:'smelter-cue', make:smelter, classes:['Build_SmelterMk1_C'] },
  { id:'constructor-cue', make:constructor, classes:['Build_ConstructorMk1_C'] },
  { id:'storage-cue', make:storage, classes:['Build_StorageContainerMk1_C'] },
  { id:'refinery-cue', make:refinery, classes:['Build_OilRefinery_C'] },
  { id:'manufacturer-cue', make:manufacturer, classes:['Build_ManufacturerMk1_C'] },
  { id:'pump-cue', make:pump, axes:'depth-width-height', classes:['Build_PipelinePump_C'] },
  { id:'merger-cue', make:merger, classes:['Build_ConveyorAttachmentMerger_C'] },
  { id:'splitter-cue', make:splitter, classes:['Build_ConveyorAttachmentSplitter_C'] },
  { id:'assembler-cue', make:assembler, classes:['Build_AssemblerMk1_C'] },
  { id:'foundry-cue', make:foundry, classes:['Build_FoundryMk1_C'] },
  { id:'blender-cue', make:blender, classes:['Build_Blender_C'] },
  { id:'oil-cue', make:oil, classes:['Build_OilPump_C'] },
  { id:'water-cue', make:water, classes:['Build_WaterPump_C'] },
  { id:'miner-cue', make:miner, classes:['Build_MinerMk1_C'] },
  { id:'packager-cue', make:packager, classes:['Build_Packager_C'] },
  { id:'buffer-cue', make:buffer, classes:['Build_PipeStorageTank_C'] },
  { id:'pipe-cross-cue', make:pipeCross, classes:['Build_PipelineJunction_Cross_C'] },
  ...FOUNDATION_DEFINITIONS,
  { id:'wall-panel', make:wall, axes:'depth-width-height', classes:[
    'Build_Wall_8x4_01_C','Build_Wall_8x4_02_C',
  ] },
  // The catalogue glazing is a full frame. Other window patterns keep their fallback.
  { id:'window-cue', make:window, axes:'depth-width-height', classes:['Build_Wall_Window_Thin_8x4_01_C'] },
];

// Authored vertices are actor-local metres. The zero anchor is an explicit
// source-pivot choice, not a pivot inferred from the reserve or mesh bounds.
export const BUILDABLE_MODELS = Object.freeze(MODEL_DEFINITIONS.map((model) => Object.freeze({
  ...model,
  axes: model.axes || 'y-up',
  anchorM: Object.freeze(model.anchorM || [0, 0, 0]),
})));

/** Merge an authored metre-space study by material, without fitting it to a
 * named box or clearance reserve. Axis conversion and actor anchoring are the
 * only local transforms applied here.
 */
export function modelParts(model) {
  const source = [];
  const groups = new Map();
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  const anchor = model.anchorM;
  if (!Array.isArray(anchor) || anchor.length !== 3 || anchor.some((v) => !Number.isFinite(v))) {
    throw new Error('Invalid actor-local model anchor: '+model.id);
  }
  try {
    model.make(source);
    for (const {key,geometry} of source) {
      if (!MODEL_MATERIALS[key]) throw new Error('Unknown model material: '+key);
      const flat = geometry.index ? geometry.toNonIndexed() : geometry;
      try {
        const a = flat.attributes.position.array;
        if (!groups.has(key)) groups.set(key,[]);
        const out = groups.get(key);
        for (let i=0;i<a.length;i+=3) {
          const raw = model.axes === 'depth-width-height'
            ? [a[i+2],a[i],a[i+1]] : [a[i],-a[i+2],a[i+1]];
          const p = [raw[0]+anchor[0], raw[1]+anchor[1], raw[2]+anchor[2]];
          for (let k=0;k<3;k++) {
            if (!Number.isFinite(p[k])) throw new Error('Nonfinite model vertex: '+model.id);
            min[k]=Math.min(min[k],p[k]); max[k]=Math.max(max[k],p[k]);
          }
          out.push(...p);
        }
      } finally {
        if (flat !== geometry) flat.dispose();
      }
    }
    const span = max.map((v,k)=>v-min[k]);
    if (!groups.size || span.some(v=>!(v>0))) throw new Error('Empty model: '+model.id);
    return Array.from(groups,([key,positions])=>Object.freeze({
      name:'model-'+key, kind:'solid', color:MODEL_MATERIALS[key],
      opacity:key==='glass' ? .21 : 1,
      positions:Object.freeze(positions),
      space:'model',
    }));
  } finally {
    source.forEach(({geometry})=>geometry.dispose());
  }
}
