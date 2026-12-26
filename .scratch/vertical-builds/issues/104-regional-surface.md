# Regional surface
Level: theme
Kind: ticket
Parent: 99
Type: task
Status: open
Blocked by: 103

## Question

How is the isolation-clipped top-layer mesh drawn in the regional visit: skirt at the clip, existing water ring as a plane, switch, teardown — without stacking cubes, without counting toward the 8,000 cap, and without changing occupancy?

## Draw

- One Z per height-grid cell inside the isolation XY. A 100 m hill is that height once.
- Base indexed height field plus approved principal exterior patches if the inventory requires them. No floor-to-height prisms beneath arches/branches: they fill the requested openings. A patch must replace/mask any base surface that would fill its void. Skirts only on deliberate outer presentation cuts, never through source openings.
- Water is a separate optional sublayer. `worldBounds.water.outerRing` is an outer limit, **not** a water-presence polygon, and cannot be filled at a universal −18 m. Require verified surfaces/body heights or explicitly omit it.
- Color: original palette first. `map_highres.png` is a build input; current `dist/` serves its tile pyramid, not that PNG. Any map-derived coloring needs an explicit data path and cost. No Landscape textures.
- Lifecycle: lazy shared frontend loader after occupant admission, separate terrain budget before allocation, visit-id/abort checks, nonfatal unavailable-ground state, exact loaded-region/visual-Z clipping, dispose on exit and failure. Ground is not an occupant and must not enter counts, Selection or picking identity. A huge empty region still needs a terrain budget.
- Preserve current origin-relative world-metre frame, save-native spatial authority and browser/Tauri parity. No static terrain in Rust bindings. Review whether visual Z hides useful ground under elevated factories; do not expand it silently.

Current work is [research/definition](../research/terrain-integration-definition.md), not authorization to implement. Dataset supply, fidelity, frame proof, runtime budget and human decisions must precede integration.

## Out

WASD fly, nav cube, whole-save 500k, cave voids, collision, paste clearance, greedy whole-map 1024² unclipped. Those stay fog or other tickets.
