// Authored Y-up metres. Only the shaft stretches; both head pivots stay on
// the saved belt traces, even when the second end is below the actor.
import { block, slab, strut } from './primitives.js';

// Casing, guide trim and chamfer progress from exposed iron to sealed Mk6.
const tiers = [
  { shell: 'steel', trim: 'orange', cut: .10 },
  { shell: 'orange', trim: 'silver', cut: .14 },
  { shell: 'steel', trim: 'amber', cut: .19 },
  { shell: 'teal', trim: 'silver', cut: .23 },
  { shell: 'silver', trim: 'orange', cut: .27 },
  { shell: 'barrierWhite', trim: 'statusBlue', cut: .32 },
];

function placeHead(parts, pos, yaw, tier) {
  const { shell, trim, cut } = tiers[tier - 1];
  const head = [];
  slab(head, shell, 0, 0, -.13, 2.04, 1.78, 1.72, cut);
  // A recessed throat clears the 1.70 m belt including its raised edges.
  block(head, 'black', 0, .10, .77, 1.80, 1.26, .12);
  for (const side of [-1, 1]) {
    block(head, 'steel', side * .965, .10, 1.02, .17, 1.20, .72);
    block(head, 'silver', side * .965, .10, 1.39, .18, 1.20, .10);
    if (tier >= 2) block(head, trim, side * 1.025, 0, -.16, .09, 1.22, .32);
  }
  block(head, 'rib', 0, -.60, 1.02, 2.10, .20, .84);
  block(head, 'steel', 0, .79, 1.02, 2.10, .18, .84);
  block(head, trim, 0, .79, 1.45, 1.48, .12, .05);
  if (tier >= 3) slab(head, 'dark', 0, .92, 0, 1.94, .10, 1.80, cut);
  if (tier >= 4) slab(head, shell, 0, 1.01, 0, 1.76, .10, 1.64, cut);
  if (tier >= 5) slab(head, 'dark', 0, -.94, 0, 1.94, .12, 1.80, cut);
  // Registry maps study +Z to actor -Y. Both ports face local +X, then
  // only the remote port takes the saved relative yaw. Scene applies actor pose.
  for (const part of head) {
    part.geometry.rotateY(Math.PI / 2 + yaw).translate(...pos);
    parts.push(part);
  }
}

function shaft(parts, to, tier, passthrough) {
  const span = Math.hypot(...to);
  const inset0 = passthrough[0] ? 0 : .8;
  const inset1 = passthrough[1] ? 0 : .8;
  if (span <= inset0 + inset1) return; // head housings already meet
  const { shell, trim } = tiers[tier - 1];
  const start = to.map(v => v * inset0 / span);
  const end = to.map(v => v - v * inset1 / span);
  function rail(key, x, z, w, d) {
    strut(parts, key, [start[0] + x, start[1], start[2] + z],
      [end[0] + x, end[1], end[2] + z], w, d);
  }
  // Open track → paired guides → corner cage → side armour → split
  // fairings → continuous casing. Constant cost regardless of lift height.
  rail(tier === 6 ? shell : 'black', 0, 0, tier === 6 ? 1.52 : .64, tier === 6 ? 1.58 : 1.12);
  for (const s of [-1, 1]) {
    if (tier <= 2) rail('steel', 0, s * .64, .88, .20);
    if (tier === 2) rail(trim, 0, s * .76, .38, .08);
    if (tier >= 3 && tier <= 5) {
      for (const t of [-1, 1]) rail(tier === 3 ? trim : 'steel', t * .49, s * .60, .36, .24);
    }
    if (tier === 4 || tier === 5) rail(shell, 0, s * .72, 1.18, .16);
    if (tier === 5) {
      for (const t of [-1, 1]) rail(shell, s * .66, t * .42, .20, .54);
    }
    if (tier === 6) {
      rail('dark', s * .77, 0, .08, .44);
      rail(trim, s * .82, 0, .04, .10);
    }
  }
}

export function make(parts, spec) {
  if (!spec) return;
  const { translationM: [x, y, z], yaw, tier, passthroughEnds = [false, false] } = spec;
  const to = [x, z, -y];
  shaft(parts, to, tier, passthroughEnds);
  if (!passthroughEnds[0]) placeHead(parts, [0, 0, 0], 0, tier);
  if (!passthroughEnds[1]) placeHead(parts, to, yaw, tier);
}
