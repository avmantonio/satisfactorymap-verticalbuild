# Free-form geometry

Date: 2026-11-29
Status: specified branch decisions; original simplified-model refinement tracked on branch [86](../issues/86-recognizable-visual-language.md) (pilot [88](../issues/88-four-model-visual-pilot.md)); not implemented.
Branch: Free-form geometry research (visual-presentation / 85)
Source node: [61 — Free-form and missing 3D shapes](../issues/61-free-form-geometry.md)
Scope: class inventory, source-data availability, initial honest fallback per family, refinement backlog — not mesh authoring.
Package: [Proxy catalog](viewer-28-proxy-catalog.md) · [Family silhouettes](viewer-48-family-silhouettes.md) · [Reserve volumes](viewer-50-reserve-volumes.md) · [Asset supply](viewer-40-asset-supply.md)

## Problem Statement

For classes whose 2D projection does not establish the 3D form, the save pose or available metadata may not describe that form either. Inferring a solid from a flat footprint — or equating missing shape with missing pose or dimensions — would fabricate geometry. Initial coverage needs an evidence-supported fallback per family, with refinement tracked separately.

## Solution

Re-verify the inventory against the current Docs table, investigate whether legitimate source data describes the form, and fix an initial fallback per family from the honest end of the scale: published-box → reserve-aabb → path → adaptive-prism → plan-rect → point-uncertain. Unknown scale overrides every volumetric fallback ([50](viewer-50-reserve-volumes.md)). Refinement to original simplified models stays on branch [86](../issues/86-recognizable-visual-language.md) and does not close this research.

## User Stories

1. As a pioneer, I want sizeless objects to remain visible as uncertain locations, so that missing table data never silently drops them.
2. As a pioneer, I want lifts and other shapeless classes shown as location plus uncertainty rather than an invented solid, so that I never mistake a placeholder for the real form.
3. As a pioneer, I want recognizable simplified forms where evidence allows them, so that dense factories still read.

## Implementation Decisions

### Inventory (re-verified 2026-11-29, `game_data.zip` Docs `buildings.json`, 546 classes)

- Complete named W×D×H: **227** — foundation grid pieces, frames, roofs.
- Clearance-only: **274** — all 24 Production classes, power/logistics stations, walls (90), miners, portals, HUB, Space Elevator.
- Neither: **45** — 6 belts, 6 lifts, 3 blueprint designers, 3 foundation passthroughs, poles, elevator, floodlight wall, hypertube walls, ladder, pipe/railroad/power-line tracks, Xmas line, 5 vehicle paths, signals, supports.

### Source data

- Docs table: lifts carry `adaptiveLength: {MeshHeight: 200, OpposingConnectionClearance: 0}` — `MeshHeight` is one repeating segment (2 m), not the actor height. No clearance, no dimensions.
- Save: lift travel is on `mSplineData`, which is not collected anywhere in the product (no spline handling in `rust_parser/core/src`). Legitimate source data exists on the save; collecting it is a parser change, out of scope here.
- Spline geometry remains governed by 42/49; this spec does not reopen them.

### Initial fallback per family (six tokens)

| Token | Classes | Draw | Honesty |
| --- | --- | --- | --- |
| `published-box` | 227 | Prism from the named box; volume height follows `height_extent_meters` | Approximate grid piece, not an exact measure |
| `reserve-aabb` | 274 | Clearance XY union × floored Z extent | Labeled reserve, never the true shell |
| `path` | belts/pipes/hypertube/rails/wires | Payload polyline | Samples are real; thickness and tangent Z are not |
| `adaptive-prism` | beams | Instance length × clearance cross-section | Length is instance; section is a reserve |
| `plan-rect` | designers, curated companions, vehicles, Elevator/FloodlightWall XY | Horizontal rectangle at actor z | Z unknown; never extrude |
| `point-uncertain` | 45 neither, incl. lifts | Location mark plus visible uncertainty | Do not invent a size; do not drop; never an exact solid |

### Lift decision (explicit)

Conveyor lifts (6 classes, all "neither") are `point-uncertain`: location + uncertainty, no height. The shipped 2D substring fallback (`ConveyorLift` → 1.0×1.0 m plan in `geometry.rs`) remains a 2D-map convenience and must not be presented as the lift's 3D form; `height_extent_meters` returns `None`, so no extruded volume. Item direction must not be inferred from which head is higher (pilot 88 finding). Mk.1–Mk.6 share one token.

## Recorded Evidence

- Counts recomputed from `game_data.zip` Docs `buildings.json` on 2026-11-29: 546 classes; 227 complete, 274 clearance-only, 45 neither (class list and full survey in [proxy-catalog research](../research/proxy-catalog.md)).
- Lift entry `Build_ConveyorLiftMk1_C`: `adaptiveLength: {MeshHeight: 200, OpposingConnectionClearance: 0}`, `clearance: []`, `dimensions: {}`.
- Product source (read-only): `FALLBACK_FOOTPRINTS_METERS` holds one entry (`ConveyorLift`, (1.0, 1.0)); a test asserts lift height extent is `None`; `conveyor_belt_only_type_paths` excludes lifts from line buckets; no spline collection under `rust_parser/core/src`.
- Pilot 88 models a conveyor lift with wiki image refs (article, Mk.1 image, connectivity and chained-lift images); those support independent head orientation, not a complete angle list or the save encoding.

## Testing Decisions

Validate observable honesty, not geometry counts:

- A "neither" class must remain visible as a location mark and must not render as an exact solid; a lift must not gain an extruded 1×1×N volume.
- The six tokens are the classification contract: changing a family's token needs evidence that the previous token misdescribed it.
- Coverage honesty: recognizable silhouettes are required for families with an available simplified model ([40](viewer-40-asset-supply.md)/[48](viewer-48-family-silhouettes.md)); families without one remain "pending coverage" — never listed as covered.

These are required evidence or review criteria, not checks reported as run.

## Integration Boundaries

- This spec defines representation honesty; it does not author meshes. Original simplified models are branch [86](../issues/86-recognizable-visual-language.md): 87 grammar, 88 pilot (smelter, constructor, storage container, curved/sloped belt, conveyor lift, structural context), 89 occupancy separation, 90 approval gate, 91 rollout, 92 high-impact families.
- Asset provenance stays under 40: no Coffee Stain meshes in git; FModel glTF stays out of git and out of releases.
- Unknown scale overrides every volumetric fallback under 42/43/50 (shape uncertainty is not sizeKind).

## Out of Scope

- No parser changes: collecting lift splines would be a new extract contract, not decided here.
- No collision certification, no connection validation, no whole-save rendering.
- No change to the shipped 2D lift fallback beyond the honesty constraint above.

## Further Notes / refinement backlog

- Per-family refinement stays on branch 86; pilot 88 already covers the conveyor lift as its logistics sample, so lift refinement does not need a new ticket.
- If spline collection is wanted later (lift travel from `mSplineData`), it needs its own extract ticket under 42/49 with wire-format changes — never a viewer-side guess.
