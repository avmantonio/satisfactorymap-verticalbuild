// Source dimensions: exact Foundation class variants and Satisfactory wiki
// Foundations table/images. Internal detailing remains a low-detail study.
import { block, slab } from './primitives.js';

function makeFicsitFrame(parts, heightM) {
  const panelHeight = heightM - .32;
  const panelY = .16 + panelHeight / 2;

  // The FICSIT foundation is a framed, corrugated-sided module, not a concrete
  // slab. The image establishes the massing; rib spacing is a visual reduction.
  slab(parts, 'black', 0, .08, 0, 8, .16, 8, .12);
  slab(parts, 'silver', 0, heightM - .07, 0, 7.72, .14, 7.72, .12);
  for (const x of [-3.9, 3.9]) {
    for (const z of [-3.9, 3.9]) {
      block(parts, 'edge', x, panelY, z, .20, panelHeight, .20);
    }
  }
  for (const z of [-3.9, 3.9]) {
    block(parts, 'steel', 0, panelY, z, 7.6, panelHeight, .10);
    for (const x of [-3.25, -2.45, -1.65, -.85, -.05, .75, 1.55, 2.35, 3.15]) {
      block(parts, 'rib', x, panelY, z, .055, panelHeight, .13);
    }
    block(parts, 'edge', 0, .17, z, 7.72, .18, .16);
    block(parts, 'edge', 0, heightM - .16, z, 7.72, .18, .16);
  }
  for (const x of [-3.9, 3.9]) {
    block(parts, 'steel', x, panelY, 0, .10, panelHeight, 7.6);
    for (const z of [-3.25, -2.45, -1.65, -.85, -.05, .75, 1.55, 2.35, 3.15]) {
      block(parts, 'rib', x, panelY, z, .13, panelHeight, .055);
    }
    block(parts, 'edge', x, .17, 0, .16, .18, 7.72);
    block(parts, 'edge', x, heightM - .16, 0, .16, .18, 7.72);
  }
}

export function make(parts, heightM = 1, surface = 'concrete') {
  if (![1, 2, 4].includes(heightM)) throw new Error('Unsupported foundation height: '+heightM);
  if (surface === 'ficsit') {
    makeFicsitFrame(parts, heightM);
    return;
  }
  slab(parts, 'edge', 0, heightM*.46, 0, 7.96, heightM*.92, 7.96, .19);
  slab(parts, surface, 0, heightM*.91, 0, 7.89, heightM*.18, 7.89, .16);
}
