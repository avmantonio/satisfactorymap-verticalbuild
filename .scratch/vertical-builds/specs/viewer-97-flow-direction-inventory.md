# Per-class flow direction inventory

Status: specified decision; implementation and validation are not credited.
Date: 2026-11-29
Source node: [97 — Per-class flow direction inventory](../issues/97-flow-direction-inventory.md)
Scope: how the save encodes (or does not encode) flow direction per buildable family, with honesty decisions for each.
Package: [Free-form geometry](viewer-85-free-form-geometry.md) · [Static networks](viewer-49-static-networks.md)

## Problem Statement

Buildables with extension or sense — lifts, mergers, splitters, belts, machines — carry their flow direction somewhere, or say nothing. Drawing direction from appearance, height, or proximity would be fabrication. The viewer needs, per family, an evidence-backed answer: read the sense, or show it as unknown.

## Solution

Inventory the directed families against representative saves, name the encoding or its absence per family, and fix an initial representation that uses only what the save carries. Whatever the evidence cannot settle stays open on [98](../issues/98-deferred-direction-proofs.md) instead of being guessed here.

## User Stories

1. As a pioneer, I want a conveyor lift drawn with its real column and head pose, so that I can see where it connects.
2. As a pioneer, I want mergers and splitters to show which connections take flow in, so that I can read my lines at a glance.
3. As a pioneer, I want machines to show where items enter and leave, so that I can check my layouts in 3D.

## Implementation Decisions

- Linear traces (belts, pipes, hypertubes, railroad): draw the spline trace — the `ChainBelt.elements` records are already parsed (Location + ArriveTangent + LeaveTangent per record) and match the per-actor `mSplineData`. No sense arrows until parameter order is proven to be travel order ([98](../issues/98-deferred-direction-proofs.md)).
- Lifts: draw the encoded column and head pose from `mTopTransform` (translation + rotation quat), labelled as geometry only. Inverted placements exist in the corpus (2 of 15: head at `z = -400` with a 180° yaw quat) and are distinguished by the same property. Transport sense stays unclaimed.
- Attachments (mergers, splitters, incl. smart/programmable): per-slot roles are save-encoded as `mSavedDirections` (`FCD_INPUT`/`FCD_OUTPUT`, fixed per class), with the active routing in `mCurrentInputIndex`/`mCurrentOutputIndex`. Show them only against a curated slot→face anchor table; until then, occupancy-only honesty.
- Machines: input/output structure from `mInputInventory`/`mOutputInventory` refs; face placement is class convention plus the payload pose ([42](viewer-42-scene-extract.md)/[43](viewer-43-region-occupants.md)).
- Power lines: saved as a chord (`mWireInstances` + `mCachedLength`); undirected. Fluid actors (junctions, pumps, valves, tanks): no per-actor sense is saved (networks resolve positionally); draw as occupancy, never a sensed flowing pipe.

## Recorded Evidence

Executed read-only on `map/uploads/belt_item_state.sav` (384 type paths; 15 lifts, 11 attachment instances, belts/pipes/railroad junctions): Rust dumps (`dump_payload`, `dump_queries`) plus a Playwright probe driving `SaveClient.describeInstance` for all 62 target instances. Probe script and dumped JSON kept outside git (regenerable in one command per run).

- Belt actor `mSplineData` example: Locations `[0,0,0]`→`[500,0,0]` with tangents `[1,0,0]`/`[250,0,0]` — cubic-spline segment, world space.
- All 15 lifts carry `mTopTransform` (13 up `[0,0,+400]`, 2 inverted `[0,0,-400]` with quat `[0,0,-1,~0]`); `mSnappedPassthroughs` refs are empty on all 15 (fixtures isolate lifts).
- Merger `mSavedDirections = [FCD_INPUT, FCD_OUTPUT, FCD_INPUT, FCD_INPUT]`; every splitter variant `[FCD_OUTPUT, FCD_INPUT, FCD_OUTPUT, FCD_OUTPUT]` — identical on every instance.
- Machines carry `mInputInventory`/`mOutputInventory`/`mPowerInfo` only; describe exposes no yaw (`instanceName/typePath/label/position/[basePowerConsumptionMW]/rawProperties`).

## Testing Decisions

Validate honesty at the observable seam, not implementation internals:

- An inverted lift must render its head below its origin (encoded pose), never as a plain upright column by assumption.
- A trace must render without sense arrows until the order proof in [98](../issues/98-deferred-direction-proofs.md) lands; a sense arrow must never appear from the spline's stored order alone.
- A merger's shown input/output faces must match `mSavedDirections` per slot; where the slot→face table has no entry, no face may be marked.
- Fluid actors must never gain a per-actor flow sense.

These are required evidence or review criteria, not checks reported as run.

## Integration Boundaries

- This spec answers what the save carries. It does not author meshes ([40](viewer-40-asset-supply.md) provenance), certify connections, animate flow, or simulate production ([49](../issues/49-static-networks.md)).
- Slot→face anchors are per-class constants not present in our tables; curating them is a [98](../issues/98-deferred-direction-proofs.md) backlog item (wiki/in-game study like the [88](../issues/88-four-model-visual-pilot.md) pilot; curated, never shipped from the game).
- Exposing `ChainBelt.elements` / parsing `mSplineData` is a parser/payload change under [42](viewer-42-scene-extract.md); this spec is its requirement, not its implementation.

## Out of Scope

- No parser changes, no payload changes in this decision.
- No collision certification, no connection validation, no production simulation.
- No claim about which physical face a slot is until the anchor table exists.

## First cut / later

- **First regional cut:** the stories above, as the representations defined by this spec's decisions; supporting evidence constrains implementation without becoming a UI feature.
- **Later:** the deferred proofs on [98](../issues/98-deferred-direction-proofs.md) (parameter order, lift sense, anchor table, connected-fixture) unblock sense arrows and port faces in a later release.
