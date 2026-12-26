# Terrain fidelity and size
Level: theme
Kind: ticket
Parent: 99
Type: research
Status: claimed
Claim: pi — bounded three-sector fidelity/cost pilot; no viewer or release changes
Blocked by: 106

## Question

What physical sampling/detail size and chunk extent preserve the principal terrain masses and irregular forms at a defensible regional cost?

## Starting evidence

[Source evidence](../research/terrain-source-evidence.json) proves one native 1 m Landscape sample and measures 1/2/4/8/16 m bilinear reconstruction on a 127 m underwater square. It is not a representative-world comparison or selected default. [Current definition](../research/terrain-integration-definition.md) separates source spacing, simplification error and chunk size, and provides analytical cost tables.

[Piece/bounds census](../research/terrain-piece-distribution.md) now demonstrates a substantial separate-mesh population: 7,069 cliff actors and 1,006 Arc-family component references, not necessarily complete formations. Do not benchmark only Landscape or assume a few isolated patches. Include reusable schematic family/assembly candidates and measure per-formation topology, contact joins and total data cost. Global size-only selection is not defensible from the observed tree/cave/arc retention curves.

## Authorized bounded pilot

The user authorized starting three representative research sectors and autonomously evaluating time, complexity and quality. Initial source slice: two adjacent 254 m crops with low/high native relief and a separate 254 m coastal arch crop. These are study windows, not selected runtime chunks. Full 106 classification remains a gate for closing this ticket; provisional source roles and unresolved visibility/templates remain explicit.

Compare uniform meshes against sampled-error adaptive TINs, plus LOCAL-ONLY reference-derived rock reductions to understand geometric cost. Official source/reduced geometry remains external to both repos and generated/. This does not authorize redistribution or resolve independently authored supply.

## Experiment

Use the actual source corpus from 106 with fixed views, poses, region bounds and untextured lighting. Compare base spacing 16/8/4/2/1 m; investigate 8/4 m first, without assuming acceptance. Compare globally anchored chunks of 128/256/512 m. Keep valid/missing data and source transforms explicit.

Measure per crop: median/P95/worst vertical error on single-valued relief, symmetric surface distance for principal patches, silhouette displacement, normals and seam discontinuities. Treat arch opening, underside, principal branch connectivity and contact silhouette as hard qualitative checks, not errors averaged away over flat ground. A finer XY grid alone cannot solve multi-surface topology.

Compare base-grid-plus-authored-patches against an exterior-mesh approach if patch count or joins become excessive. Never decimate and redistribute official HLOD meshes under a numbers-table label. Keep local references outside recursively packaged generated/.

Record source and candidate bytes, triangles, decode/build peak estimates and then real incremental runtime/memory measurements in the shared browser/Tauri frontend before setting a hard terrain budget. Analytical byte counts are not measured FPS. The unchanged 8,000 occupant cap does not bound terrain area.

## First pilot result

[Three-sector evaluation](../research/terrain-sector-pilot.md) and [frozen evidence](../research/terrain-sector-pilot-evidence.json): 12 native components, 39 source mesh packages, 15 roundtripped sector GLBs and 42 final fixed-view renders. Uniform spacing is not a universal answer; adaptive sampled-error candidates use 130/5,693/521 ground triangles at a 4 m target. Whole intermediate crops cost 8,124/13,693/8,520 triangles and ~620/1,044/650 KiB in LOCAL diagnostic GLBs, not approved release budgets. Successful generation/validation/render batch: 203.48 s, excluding setup and rejected attempts.

Agent review rejects blanket ~2.5k-triangle crops, retains the intermediate as an experimental envelope, and does not adopt finer geometry or adaptivity everywhere. Much high base-height error is occluded by rock masses in the inspected views. The isolated Arc asset is a curved segment, not a complete arch: no valid opening ROI was found, so opening/topology acceptance is NOT COVERED. Source masks, complete principal assembly and general seams/runtime remain open. Stop before full-map expansion or cosmetic refinement.

## Exit evidence

- Per-region comparison and source hashes; both successful and failed hard-form candidates retained.
- Proposed spacing/error/chunk choices and a human comparison, with hardware and unmeasured limits explicit.
- Principal-feature retention and tile/patch join strategy demonstrated, or an explicit unresolved blocker.
- No automatic runtime LOD/degradation introduced implicitly.

## Out

No full-world production extraction, viewer integration, photoreal texturing, cave interiors or collision certification. Native 1 m data does not mean the delivered mesh must use 1 m everywhere.
