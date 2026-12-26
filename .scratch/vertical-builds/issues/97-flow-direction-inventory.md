# Per-class flow direction inventory
Level: theme
Kind: ticket
Parent: 96
Type: research
Status: resolved

## Objective

For every buildable family that has extension or sense (in/out ports, a transport sense, a head orientation), establish from evidence which properties carry that information in the save: the lift head orientation and reversed transport mode, the merger/splitter port roles (which connections are incoming, which is outgoing), the belt/pipe segment direction, and the machine input/output port placement. Do not infer direction from which head is higher, from proximity, or from appearance.

## Remaining work

- Inventory the affected classes/families against the representative saves; mark what the save, the Docs tables, the 2D projection, or human appearance supplies, and what remains unavailable.
- Dump saves that contain known cases (lifts with differently oriented heads, mergers, splitters, machines with multiple ports) and identify which actor properties / chain data carry orientation and sense. Chain-actor item ordering alone does not establish direction (see [36](36-linear-paths.md) and the lift findings in [88](88-four-model-visual-pilot.md)).
- Specify the honest initial representation per family where evidence allows one (port markers, sense arrows, head orientation), keeping its limits visible. Without an encoding, preserve location and uncertainty under [61](61-free-form-geometry.md); never draw a sensed form from a guessed sense.
- Record a per-class follow-up backlog for any parser collection the encoding needs (for example, lift travel on the uncollected `mSplineData`), with asset/provenance notes under [40](40-asset-supply.md) for any appearance derived from it.
- Separate visual direction (where a mesh points) from save direction (where items actually flow): the conveyor-lift connectivity images in [88](88-four-model-visual-pilot.md) support head orientation, not the saved sense.

## Completion

A referenced per-class inventory, evidence of the encoding or its absence per family, initial representation decisions, and explicit backlog exist. A generic "arrows seem helpful" statement or a similarity-based guess does not complete this investigation. If a family's encoding is deferred, its remaining scope stays tracked as open work rather than being silently closed with this ticket.

## Scope and dependencies

Related: [Free-form geometry](61-free-form-geometry.md) (honesty floor), [Linear paths](36-linear-paths.md) (static geometry, lifts as the missing trace), [Static networks](49-static-networks.md) (static networks, no production simulation), [Pilot](88-four-model-visual-pilot.md) (lift head orientation references), [Asset supply](40-asset-supply.md) (provenance of any derived appearance). Research can proceed in parallel; unsensed classes must not be described as sensed. This ticket does not reopen the agreed renderer, the regional read-only scope, or the static-network rule (no animated flow, no production simulation).

## Evidence — partial findings 2026-11-29 (still claimed; investigation open)

Executed (read-only; product untouched): `cargo build --example dump_payload --example dump_queries` + `dump_payload map/uploads/belt_item_state.sav` (index: 384 type paths; 15 lifts Mk1–6, mergers, splitters, belts, machines present) + `dump_queries map/uploads/belt_item_state.sav` (372 describes incl. every class's first instance). Dumped JSON kept outside git (`%TEMP%\belt_queries.json`, regenerable in one command per run).

Findings per family (all from actual save data):

- **Belts** carry `mSplineData` per actor: ordered records of `Location`, `ArriveTangent`, `LeaveTangent` in world space (e.g. Locations `[0,0,0]`→`[500,0,0]` with tangents `[1,0,0]`/`[250,0,0]`: a cubic-spline segment). `mConveyorChainActor` orders segments along the shared chain.
- **The chain already parses the same data**: `FGConveyorChainActor.belts[].elements` (9 doubles/record = Location + two tangents) are parsed in `object.rs`/`store.rs` (`ChainBelt.elements`) and are **parsed but unused** — no consumer in `mapdata` (item windows only). `mSplineData` is not parsed at all. Direction/form for belts and lifts is therefore **already in the parsed graph**; exposing it is a payload change, not a format guess.
- **Lifts**: no `mSplineData` on the described instances; they carry `mTopTransform` (upper-head pose rel. actor origin: translation `[0,0,400]` in all six describes, rotation absent = identity here), `mSnappedPassthroughs` (empty refs in this instance), and chain membership — the vertical route lives in the shared `ChainBelt.elements`. No direction/sense property found; reversed mode unestablished (no property observed; needs a reversed-lift fixture). "Higher head = output" stays excluded as a rule ([88](88-four-model-visual-pilot.md)).
- **Mergers/splitters** (incl. smart/programmable) carry `mSavedDirections`: per-slot `EFactoryConnectionDirection` values (`FCD_INPUT`/`FCD_OUTPUT`, e.g. merger `[INPUT, OUTPUT, INPUT, INPUT]`, splitter `[OUTPUT, INPUT, OUTPUT, OUTPUT]`), plus `mCurrentInputIndex`/`mCurrentOutputIndex` for the active routing. Port roles are save-encoded; slot→world-face mapping still needs the class port-anchor convention + actor yaw.
- **Machines** (smelter, assembler observed) carry `mInputInventory` / `mOutputInventory` / `mPowerInfo` component refs (structure only). No direction property; port placement is class convention + actor yaw (RelativeTransform), not save data.

Open probes (next step): confirm chain `elements` order is input→output (correlate item `chain_offset`/lead/tail with a known input); find or construct a reversed-lift fixture; check pipes/railroad/power-line actors for the same encoding; build the slot→face convention table for attachments/machines from class + yaw.

## Evidence — final probes 2026-11-29 (resolved)

Executed read-only: Playwright probe (`%TEMP%\probe97.py`, regenerable) driving `SaveClient.describeInstance` for all 62 target instances in `belt_item_state.sav` (15 lifts, 11 attachment variations, belts/pipes/railroad/junctions ✓); output `%TEMP%\probe97_describes.json`.

- **Lifts (15 in corpus)**: `mTopTransform` covers all instances. 13 are up (`[0,0,+400]`, identity rotation or unspecified); **2 are inverted placements** (`Translation [0,0,−400]` with `Rotation` quat `[0,0,−1,~0]` = 180° yaw) — inverted lifts exist in the corpus and their **head orientation is save-encoded** via `mTopTransform`. No transport-sense property exists on any describe → reversed mode stays deferred. `mSnappedPassthroughs` refs are **empty on all 15** (fixtures isolate lifts; chain connectivity cannot be learned from this corpus).
- **Belts/pipes/hypertube/railroad**: same wire pattern everywhere — `mSplineData` per actor plus `RailroadTrack.mTrackGraphID = 5` for rail. Power lines are a chord (`mWireInstances.Locations` + `mCachedLength`), undirected by nature.
- **Fluid actors** (junctions, pumps, valves, storage tank): no `mSavedDirections`, no `mSplineData` — power/inventory structure + `mColorSlot` only. Per-actor fluid sense is **network-resolved** (positional; `FGPipeNetwork` actors exist) and is not save-encoded per actor; drawing a fluid sense per actor would be fabrication.
- **Attachments**: direction arrays are **fixed per class** across every instance (merger `[FCD_INPUT, FCD_OUTPUT, FCD_INPUT, FCD_INPUT]`; all splitters `[FCD_OUTPUT, FCD_INPUT, FCD_OUTPUT, FCD_OUTPUT]`). What varies per instance is the active routing (`mCurrentInputIndex`/`mCurrentOutputIndex`).
- **describe does not expose yaw**: describe keys are `instanceName/typePath/label/position/[basePowerConsumptionMW]/rawProperties` only. Slot→world-face mapping therefore needs class port anchors (not in our tables) + the actor pose carried by the payload (42/43), not by describe.

## Decisions (initial representation per family)

- Linear traces (belt/pipe/hypertube/railroad): draw the spline trace from `ChainBelt.elements` (already parsed; `mSplineData` equivalent); **no sense arrows** until parameter order is proven to be travel direction ([98](98-deferred-direction-proofs.md)).
- Lifts: upgraded from [61](61-free-form-geometry.md)'s `point-uncertain` — the column and head pose are save-encoded (`mTopTransform`): draw origin→top column with the encoded head orientation, labelled as geometry-only; transport sense stays unclaimed ([98](98-deferred-direction-proofs.md)).
- Attachments: save-encoded per-slot roles (`mSavedDirections` + active index) become visible **only** against a curated slot→face anchor table; until then occupancy-only honesty ([98](98-deferred-direction-proofs.md)).
- Machines: input/output structure from inventory refs; face placement by class convention + payload pose ([98](98-deferred-direction-proofs.md)).
- Power: chord, undirected. Fluid actors: occupancy reserve, no per-actor sense.

Deferred proofs stay **open on [98](98-deferred-direction-proofs.md)** (keeps branch 96 open); this resolution does not silently close them.

- The 2D map's `FALLBACK_FOOTPRINTS_METERS` lift entry is a plan-size convenience, not a sensed form, and must not be presented as one.
