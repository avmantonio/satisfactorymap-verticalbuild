# Viewer baseline
Level: theme
Kind: ticket
Parent: 93
Type: research
Status: resolved

## Question

What viewer capability exists in the current product checkout, and which implementation, acceptance and delivery gaps must inform the next milestone?

## Scope and reason

The tracker still points to starting [Implement the regional 3D viewer](60-regional-viewer-implementation.md) from Phase 1. Inspection on 2026-11-29 found regional scene code, camera documentation and replaceable model modules in the sibling product checkout, including uncommitted work. [High-impact model families](92-high-impact-model-families.md) also records implementation progress and earlier checks. These observations establish a documentation mismatch; they do not certify completion or a release.

## Investigation

- Inspect the current product working tree and the existing integration contract/exit criteria. Preserve local work and distinguish committed, local, implemented, previously checked and currently reproduced evidence.
- Assess entry/exit, regional extraction, camera, visibility/Z, uncertainty/fallbacks, admission limits, resource lifecycle and existing 2D behavior. Inspect relevant checks; run only checks needed to settle a material uncertainty.
- Map evidence and gaps back to [Implement the regional 3D viewer](60-regional-viewer-implementation.md), [Geometry check](54-geometry-check.md), [Stress trial](55-stress-trial.md), [Parity trial](56-parity-trial.md) and [Viewer delivery](58-viewer-delivery.md). Preserve their status unless their own completion evidence supports changing it.
- Separate functional gaps from optional model coverage. Record real shared-data dependencies, especially lift top transforms, without turning all modelling into a prerequisite.
- Record unavailable environments/fixtures, including untested Tauri, weak-hardware or modded-save cases, where applicable. Never inherit a pass from a document or prototype without its limits.

## Resolution evidence

Claimed 2026-11-29 (research only; no product code touched, no staging/commit). Product checkout inspected read-only: `dev/regional-viewer` @ `8432be3` (ahead of `origin/dev/regional-viewer`).

### What exists (committed)

- Entry/exit FSM in `map/static/map/regional_viewer.js` (`idle/querying/building/active`), wired in `index.html` ("View in 3D" bar + overlay + dialog). Entry gated on committed `HeightRegion` rect+band (`height_region.js`); query via `SaveClient.queryRegionalScene` (`save_client.js`/`worker.js`); decode via `regional_codec.js`; render via `regional_scene.js` (Three.js r170, Z-up `OrbitControls`, visual-Z filter + clearance toggle).
- Separate regional extract in Rust (`rust_parser/core/src/regional_scene/{mod,membership,wire}.rs`); 2D payload and editor path untouched by the query (test `a003_query_does_not_mutate_body_payload_or_undo`).
- Admission budget enforced in Rust before buffers: `ADMISSION_LIMIT = 8_000`, 8001 rejects (`mod.rs`, test `a003_8000_admits_and_8001_rejects_before_output_buffers`).
- Resource lifecycle: disposal ledger + `regionalSceneLiveResources()`; visit exit tears down canvas/GL.
- 2D coexistence: `RegionalViewer.isBusyOrActive()` gates editor/selection/height-view edits during a visit; `SelectionTool` identity snapshot restored across the visit.
- Model registry `regional_forms.js` + `regional_models/` (25 files) with honest reserve/unknown fallbacks; wire decode is byte-exact against canonical vectors.

### Checks (distinguish reproduced vs inherited)

- Reproduced here (2026-11-29, this machine): `cargo test -p sav_core --release --test regional_scene` — 17/17 pass; lib unittests 27/27 pass.
- Full `cargo test -p sav_core --release` does not complete in this environment: `editor_clipboard` aborts on a 112 MB allocation (`STATUS_STACK_BUFFER_OVERRUN`). Pre-existing/environmental and unrelated to regional code (no product files modified in this session). Not a regional pass, not a regional fail.
- Not runnable here: Python checks (`tools/check_regional_assets.py`, `tools/check_regional_parity.py`, `tools/ui_regional_*.py`) — no Python interpreter installed; browser suites (daily smoke, opt-in stress/hooks) not executed. Their presence is inventory, not evidence. No pass claimed for them.

### Local uncommitted work (preserved, not part of the delivered viewer)

Main checkout: `game_data/README.md` modified; `3d figures/` (Blender/GLB pilot); `game_data/extractors/process_buildable_glbs*.py`; `rust_parser/core/examples/dump_transform_proof.rs`. Scratch worktree: tracker edits incl. this ticket, `93/95` + `stages/`, deleted `prototype/model-language-pilot/` (its files reappear untracked as `3d figures/` in the main checkout — same content, two places). None of this was staged, moved, or committed.

### Gap map (statuses preserved — this ticket closes nothing)

- [60 Implement the regional 3D viewer](60-regional-viewer-implementation.md): implementation exists and its own regional tests pass, but the ticket still describes "start from Phase 1" and stays `open` until 54–56 exercise it. Doc stale; code not the gap.
- [54 Geometry check](54-geometry-check.md): `open`. No game-reference contrast reproduced here.
- [55 Stress trial](55-stress-trial.md): `open`. Weak-hardware / 600k-wasm cases untested here.
- [56 Parity trial](56-parity-trial.md): `open`. Tauri shell untested here; WASM-vs-native parity script exists but needs Python.
- [58 Viewer delivery](58-viewer-delivery.md): `open`. Gate requires 54–56; delivery is the implementation prerequisite for the editing cycle, not a planning blocker.
- Optional model coverage past the registry minimum stays under [92](92-high-impact-model-families.md) (claimed by another claimant — preserved) and affects visuals only. One real shared-data dependency: lift top transforms (per-instance height + head orientation for lifts Mk.1–Mk.6) — a data gap, not a blocker to baseline or milestone planning.

### Reusable seams for the editing milestone (no new picking/gizmo code exists)

- Identity (corrected 2026-11-29): the regional wire occupant `id` (full `instance_name` for actors; `LightweightBuildable:{type}:{idx}` for lightweight) is in the same domain as the 2D record `id` after `save_client.js expandPayloadIds` restores the `Persistent_Level:PersistentLevel.` prefix. It is NOT `SelectionTool.recordKey` (2D Selection keys by `bucket.key#index`). Bridging a 3D pick to the shared Selection therefore needs an id→(bucket,index) lookup over the live buckets; `SelectionTool.currentEditTargets()` and the `applyEdits` + re-parse editor path are the only commit path — the milestone reuses them, no second writer.
- Geometry entry: `EditorTool.mapPxToWorldXY` (map px → world m) already used by the viewer; `HeightRegion` committed rect/band is the volume anchor.
- Session: `RegionalViewer` FSM + `isBusyOrActive()` interlock currently *blocks* 2D edits during a visit — the editing loop must invert that gate for 3D, not bypass it ad hoc.
- Negative result (verified by search): no raycast/id-buffer picking, no gizmos, no 3D selection in `regional_*.js`. [26 Scene picking](26-scene-picking.md) → [22 Scene Z window](22-scene-z-window.md) → [23 Edit gizmos](23-edit-gizmos.md) → [27 3D edits](27-3d-edits.md) remain fully blocked behind [95 Milestone boundary](95-milestone-boundary.md), which is the next ticket (human grilling, not research).

Recorded capability inventory only. The first selection/edit loop, its acceptance and exclusions are for [95](95-milestone-boundary.md). No product fixes, no Git mutations performed.

