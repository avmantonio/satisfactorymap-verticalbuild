# Frame proof
Level: theme
Kind: ticket
Parent: 99
Type: research
Status: open
Blocked by: 102

## Question

Do height-grid samples at known cooked XY match cooked Z closely enough that a factory on the surface sits where the save says it is?

## Proof

The regional viewer already shares centimetres with the save (`geometry.rs` / `editor.js`). The grid must use that frame, not the wiki’s simplified crop and not an 8192 texture that is not `map_highres.png`.

Minimum residual set from tables we already ship:

- 608 resource-node XY/Z in `resourcePurity.json` (this machine: −142 m … +465 m)
- Crash-site positions
- Perimeter floor/ceiling and water `extentBbox` as bounds, not as a DEM

Report median, P95 and worst |ΔZ| in metres plus independent XY anchors. Node/capsule Z is a secondary cross-check, not automatically the Landscape surface: classify cave placement, principal-rock support, actor offset and elevated objects before diagnosing a transform bug. Never fit the surface by shifting occupants.

Use source component transforms, corner/edge samples and independent multi-region anchors as the primary frame proof. Check world cm → world metres → origin-relative XYZ exactly once; diagnostic GLB axes differ from save XYZ. Verify tile seams, missing-data masks, non-aligned bounds and approved principal-patch contacts/voids. See [current definition](../research/terrain-integration-definition.md). The one height PNG's matching local extrema on 101 are not an end-to-end frame pass.

## Out

Do not “fix” residuals by moving occupants. Occupancy stays save-native. Do not ship a pretty mesh that fails this proof.
