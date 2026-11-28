# Visual model / occupancy separation
Level: theme
Kind: ticket
Parent: 86
Status: resolved

## Question

How should visual models remain independent from the volume used to determine regional occupancy?

## Context

The user explicitly wants appearance to improve without compromising spatial logic. The repository's existing spatial and uncertainty contracts are constraints to respect, not decisions to reopen through a visual redesign.

## To investigate

- Where are appearance and occupancy currently owned, and where are they coupled?
- What alternatives would allow either representation to evolve independently?
- How should dimensions, transforms and uncertainty remain meaningful when the visual representation changes?
- What observable evidence would demonstrate that appearance changes preserve spatial behavior?

## Completion

Resolved as a design decision. The human accepted both the behavioral separation and keeping occupancy in sav_core while separating spatial calculations from visual representation inside the viewer. The investigation below records the owners, alternatives and required verification. Implementation and before/after invariance evidence remain subsequent work; this resolution does not claim they passed.

## Confirmed behavioral decision — 2026-11-28

The human accepted that a visual model may have proportions different from the clearance reserve while the spatial logic remains unchanged. Improve resemblance to the in-game structure without stretching the model to fill that reserve or changing which objects enter the region.

The visual model and the occupancy reference therefore have distinct responsibilities: appearance may evolve; authoritative spatial data continues to govern regional membership. The human subsequently accepted implementing that separation within the viewer while preserving sav_core's existing spatial contract. Exact export names and data layout are implementation details, not separately approved designs. Existing uncertainty rules remain unchanged; the current frontend coupling has not yet been removed.

## Technical resolution — 2026-11-28

Keep the existing regional query, admission predicate and wire format. Resolve the coupling in the shared frontend:

1. Derive spatial behavior directly from decoded record kind, path state, pose flags, sizeKind, extent, offset, uncertainty and admitted fragments. Compute the metadata AABB or origin-only fallback without consulting the visual recipe, material or mesh bounds.
2. Use that spatial result in `regional_scene.js` record construction, `occupantPaddedZ` and visual-Z intersection. These callers must stop choosing spatial behavior from `classification.visual`. Preserve existing padding and whole-building Z-intersection behavior.
3. Keep exact-class visual lookup, original geometry and material choices in `regional_forms.js`. Give refined models their own authored meter dimensions and explicit model-to-actor placement; do not multiply their dimensions by the reserve extent. A shared actor pose transforms both representations, while their local dimensions and offsets remain separate.
4. Keep the reserve drawing and honest missing-model/unknown-transform fallbacks separate from model parts. Retain batching, signed-scale handling and resource disposal; do not change core, bindings, session identity or occupant counts to support a visual revision.

This is the smallest change because core admission is already independent of meshes; the remaining coupling is in frontend presentation classification and reserve-normalized drawing. Adding model metadata to core/wire would broaden the change without improving the required spatial behavior. Continuing to fit models into reserves would prevent the proportions agreed in 87.

Implementation must satisfy the comparison matrix below before production integration. The pilot may illustrate independent visual and reserve proportions but is not production proof. No code changes are authorized or delivered by this ticket resolution alone.

## Investigation — 2026-11-28

| Source | Finding |
| --- | --- |
| `rust_parser/core/src/regional_scene/mod.rs`, `SourceRecord` / `LocalVolume` | Stores source-native pose, optional volume, type and path data. No visual-model field |
| `regional_scene/membership.rs`, `admit` / `world_volume_aabb` | Known volumes use rotated/scaled/offset corners; missing usable transform/volume uses origin admission. Linear path fragments are clipped to the region |
| `regional_scene/wire.rs`, `extract_from_records` / store extraction | Counts and encodes admitted records/fragments; one actor is one occupant, independent of renderer parts |
| `map/static/map/regional_forms.js`, recipes / `occupantWorldPoint` | Envelopes and schematic cues share normalized coordinates scaled by reserve extent and offset |
| `regional_forms.js`, `classifyOccupant` | Presentation output includes fallback decisions and references to size/uncertainty |
| `map/static/map/regional_scene.js`, `occupantPaddedZ`, record construction, `rebuildDrawing` | Reads `classification.visual` to choose origin/path/AABB behavior. Metadata AABB then governs building Z visibility. Thus frontend spatial behavior is partly coupled to presentation classification |

Core membership already excludes model geometry as an input. Full frontend separation is not established: changing representation classification could alter readouts or Z behavior even without changing Rust admission. More detailed shapes also cannot use reserve dimensions as measured shell proportions.

### Alternatives considered

| Alternative | Tradeoff |
| --- | --- |
| Continue fitting every visual recipe into its reserve | Smallest immediate code change, but proportion changes inherit reserve dimensions and offset; conflicts with faithful visual proportions |
| Separate authored visual mapping locally at the scene adapter | Selected: preserve core/wire, derive spatial behavior only from decoded data, author visual dimensions/pivots independently; requires splitting current frontend classification callers |
| Introduce visual-model metadata in core and wire | Adds Rust/binding/schema responsibilities for presentation-only revisions; no spatial requirement in these tickets justifies it |

Selected contract: keep read-only spatial information derived solely from the extract (id, pose/flags, volume kind/extent/offset, uncertainty, conservative AABB or origin-only rule, admitted fragments). Resolve a separate frontend visual model by exact class, with original provenance, revision, actor-local authored geometry, material roles and explicit pivot/orientation mapping. These are conceptual responsibilities, not a frozen export/schema or a requirement for a new framework.

Model revision must not change source records, request, wire, membership, admission count, authoritative region bounds, selection, uncertainty, clipping domain or visual-Z domain/intersection. Do not introduce a second query system. Keep current batching/resource disposal. Browser and Tauri share the same frontend; neither binding changes for local visual metadata.

### Transformation contract

The existing reserve uses `actorPosition + R * (actorScale ⊙ (volumeOffsetM + extentM ⊙ u))`, where `u` is a normalized reserve point. Keep that formula for spatial envelopes.

Visual models need independently authored meter dimensions and a declared model-to-actor mapping. One valid convention is `actorPosition + R * (actorScale ⊙ (anchor + B * (v - pivot)))`, where `v/pivot` are model meters, `B` maps model axes to actor axes and `anchor` is actor-local meters. This illustrates the required order, not a preselected implementation schema. Use signed/nonuniform scale exactly once, then actor rotation. Scene arithmetic uses origin-relative position. Verify actual forward axis, pivot and handedness per model; do not assume floor/centre conventions from appearance.

The visual anchor is not the reserve's `volumeOffsetM`. Do not floor-rewrite an origin-centred reserve, double-apply its offset, or stretch a shell to clearance dimensions. A model may differ from or exceed the reserve: label the discrepancy as illustrative and retain the original spatial values. It never certifies collisions or connections. Future rendering integration must decide how such discrepancies remain readable without changing membership.

### Fallbacks, filters and paths

Unknown scale/orientation overrides an available model: show location plus uncertainty. Unknown volume stays a marker under the existing contract. Known zero scale is known, not unit or missing. Unmapped classes keep a truthful named-box/reserve/marker fallback; missing geometry cannot drop an occupant or upgrade sizeKind.

Reserve overlays stay independent from visual material parts. Preserve current envelope policy; pilot overlay controls do not approve a production UX change. Visual Z uses source spatial data, never mesh bounds, with the existing whole-building intersection rule. Filters affect drawings of already-loaded records; they cannot expand the loaded region or change occupant counts. Model bounds may assist local rendering only, never authoritative camera/isolation/Z readouts.

Decks and rails follow each already-clipped path fragment separately. Preserve disconnected fragments and generated boundary contacts. Do not bridge gaps, invent flow direction, connection sockets or missing tangents. A sloped linear trace remains a linear approximation. Visual width does not expand path admission. The 8,000-occupant cap is unchanged; rendering cost still needs measurement.

### Required implementation evidence

Hold source/query/session/visibility fixed; compare two different visual revisions and missing-model fallback. Prove geometry actually changes so an unused visual registry cannot make the comparison pass. Compare ordered ids, admission count, effective bounds, metadata AABBs/origin rules, uncertainties, wire/input, path fragments/contacts, and visual-Z domain/results. Change pivots, material/part counts and include geometry wholly outside its reserve.

| Case | Required invariant |
| --- | --- |
| Reserve-only / missing model | Same record and honest fallback; no dropped occupant |
| Unknown scale/orientation; known zero scale | Origin/uncertainty precedence; zero never replaced by one |
| Nonzero volume offset; distinct visual pivot | Reserve unchanged; visual anchor transformed once |
| Tilt and signed/nonuniform scale | Same metadata AABB; independent expected visual landmark coordinates |
| Building straddler with origin outside | Metadata crossing admits even if visual shape misses region |
| Sloped path, leave/re-enter, point contact | Same owner/count/endpoints/contacts; no fragment bridge |
| Hide, visual-Z change, restore | Same membership/domain; only drawn state changes |

Run shared frontend checks in browser/Tauri and downstream real-save review. A synthetic pilot cannot prove this production contract. Production integration and its before/after evidence remain subsequent work.

## Checks actually run

- `node tools/check_regional_wire.mjs`: passed, zero failed checks; existing decoder/registry/fallback/transform baseline.
- `rtk cargo test -p sav_core --release --offline --test regional_scene a002_`: passed, five tests / twelve filtered out; current transforms, clipped contacts/fragments, negative scale/unavailable paths and count/extract agreement.
- Model 2 validation passed during the investigation (86 ticket files / 96 projected nodes).

No browser/Tauri visual comparison, new visual revision proof, model construction or production change ran. These baseline checks cannot prove the proposed frontend separation is implemented.
