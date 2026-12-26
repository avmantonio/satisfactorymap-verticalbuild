# Surface ground
Level: branch
Kind: group
Parent: visual-presentation
Status: open

## Purpose

Give a regional 3D visit simplified principal terrain masses at real Z so the factory's place is readable. Exclude cave interiors and loose/decorative rocks; investigate fidelity/detail size and preserve the challenge cases of principal arches, overhangs and branch-like extensions. No filled cube lattice, official Landscape art supply or occupancy change.

Current mandate: **investigation and definition only**, not product implementation. [Research and definition draft](../research/terrain-integration-definition.md) supersedes the earlier height-field-only assumption. Recommended hypothesis: a base height grid plus selected independently authored exterior patches; not yet approved or proven. Confirm semantic inclusion of principal formations stored as rock assets before freezing scope.

The attached screenshot’s factory boxes are already this viewer’s schematic language. Its hills and water are a **height-field surface** in the same centimetres as the save. Whole-save fly of 500k objects, WASD, nav cube, and official ground textures are not this branch.

## Themes

- [29 — Terrain study](29-simplified-map.md) — resolved: possible; surface not stacked cubes; aerial RGB is not Z
- [101 — Height source probe](101-height-source-probe.md) — resolved bounded local source probe, not full extraction
- [106 — Principal-landform inventory](106-principal-landform-inventory.md)
- [107 — Terrain fidelity and size](107-terrain-fidelity-size.md)
- [102 — Height-grid extract](102-height-grid-extract.md)
- [103 — Frame proof](103-frame-proof.md)
- [104 — Regional surface](104-regional-surface.md)
- [105 — Place readout](105-place-readout.md)

## Screenshot vs this branch

| In the capture | This branch | Not this branch |
| --- | --- | --- |
| Principal relief at real Z | Base grid plus investigated exterior patches for non-height-field forms | Official meshes/textures as release supply; cave interiors; loose rock catalogue |
| Water | Existing water ring as a plane | Visual ocean tens of km outside the volumes |
| Schematic factory boxes | Already the regional viewer / models | Full-catalogue photoreal |
| 503k objects, WASD fly, nav cube | — | Fog / later editor bar / another product cut |
| “Knowing where” | Isolation cube + real Z + color knob | Collision, paste clearance, whole-map 3D |

## Order

101 (bounded source resolved) → 106 (principal formations) → 107 (fidelity/spacing/chunks) → 102 (dataset) → 103 (frame/proof) → 104 (integration) → 105 (human look). Research may prepare integration contracts now; implementation requires later authorization. Product entry is Anto's. Occupancy/admission stay on `sav_core`; the 8,000 occupant cap is unchanged and does not bound terrain area. Visual Z remains the existing shared viewer window.

Traceability: [source evidence](../research/terrain-source-evidence.json), [offline audit](../prototype/terrain-research-audit.py), [integration definition draft](../research/terrain-integration-definition.md), [complete selected-grid piece/bounds census](../research/terrain-piece-distribution.md). The census shows thousands of separate cliff/arc pieces; compare representation alternatives rather than assuming only a few exception patches or a universal size filter. No whole-strand completion or primary approved spec is claimed.
