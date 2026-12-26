# Milestone boundary
Level: theme
Kind: ticket
Parent: 93
Type: grilling
Status: resolved
Blocked by: 94

## Question

Given the current viewer baseline, what is the first useful selection-and-editing loop inside the 3D viewer, and what evidence will make it acceptable?

## Context

The user wants milestone planning and improvement of individual 3D models to proceed in parallel.

## Confirmed direction — 2026-11-29

The human selected: "El paso posterior: selección y edición dentro del visor 3D". Plan that later cycle alongside model refinement. Do not re-ask whether this milestone is read-only consolidation. The selection granularity, editing operations, interaction design and acceptance criteria are not yet agreed; this ticket remains open for those decisions.

## Human decisions

- Choose a concrete first-use scenario: selecting individual occupants and/or a volume, then which existing edit operations must be usable in 3D. Treat move/rotate/copy/paste/delete and their batching as scope questions, not a promised all-at-once feature set.
- State required capabilities, exclusions and acceptable uncertainty. Decide which existing open decisions belong to this stage; reuse those tickets instead of duplicating them.
- Set observable acceptance criteria and planned validation for geometry, lifecycle/runtime, 2D regression and supported shells as applicable.
- Identify any specific model increment required by that outcome. Keep unrelated catalogue refinement parallel.

## Existing boundaries

[Viewer delivery](58-viewer-delivery.md) remains the prerequisite for implementing the later 3D edit cycle. Planning that cycle can happen earlier. Preserve regional membership, source-derived spatial authority, privacy and one shared browser/Tauri frontend. No terrain or full-catalogue requirement is implied.

## Resolution evidence

Agreed 2026-11-29 with the human (grilling; three questions answered in session). Baseline evidence: [94](94-viewer-baseline.md) (resolved).

### Agreed first loop

- **Selection granularity (Q1): single occupant.** One click names one occupant inside the already-loaded region, with the same Selection identity the 2D map uses. Implementation path (still to be specced in 26): GPU id buffer, one id per instance, read back at the cursor; no raycast over every actor.
- **Operations (Q2): move + rotate + delete.** Gizmo move/rotate and delete on the current Selection. Commit only through the existing edit path (`applyEdits`, re-parse, undo from pristine) — no second writer. Copy/paste stay out of the 3D loop; the paste panel stays for numbers and the clipboard.
- **Z written by the gizmo (Q3): floor of the travelers.** Same rule as Height view / [14](14-height-driven-edits.md): Z = floor of what travels, never bbox center. Bbox remains a visual device only.
- **Delete guardrails (from 23):** no weld, no geometric belt split, no new chain actor; chained-belt-delete stays a documented trick (`docs/chained-belt-delete.md`).

### Exclusions (first loop)

Copy/paste in 3D, brush/drag multi-select, terrain, full-catalogue models, collision certification, and any second editor. Model refinement beyond the lift top-transform data dependency stays parallel under [92](92-high-impact-model-families.md); it is not a gate for this loop.

### Acceptance (planned, not passed)

Selection identity holds across 2D/3D via the id bridge (wire occupant `id` = 2D record `id` after prefix expansion; corrected 2026-11-29 — it is not `recordKey`, which is `bucket.key#index`; bridging needs id→(bucket,index) lookup); move/rotate/delete round-trip through re-parse with real-save integrity and undo; Z lands at traveler floor; scene invalidates and rebuilds after an edit instead of showing stale geometry; failure recovery and resource lifecycle verified on browser and Tauri. Evidence after implementation: geometry vs save + 2D regression + lifecycle/runtime checks + cross-shell parity. Nothing here claims a pass.

### Stage membership

Required decisions reused, in order: [26](26-scene-picking.md) (how a click identifies an occupant) → [22](22-scene-z-window.md) (volume relating click + shared Z window) → [23](23-edit-gizmos.md) (move/rotate/delete binding to the editor) → [27](27-3d-edits.md) (integration/coverage check for a sufficiently specified edit cycle). Delivery gate [58](58-viewer-delivery.md) remains the implementation prerequisite; planning continues regardless.

No implementation, no spec synthesis, no product-code change authorized or performed by this decision. Both decisions recorded; this ticket is resolved.

