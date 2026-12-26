# 3D edit loop

Date: 2026-11-29
Status: settled branch decisions; implementation gated by [Viewer delivery](../issues/58-viewer-delivery.md).
Branch: 3D edit loop (edit-controls / 68)
Scope: the first selection/editing loop inside the regional 3D viewer, after the read-only delivery; not the whole campaign strand.
Package: [Milestone boundary](../issues/95-milestone-boundary.md) → [Viewer baseline](../issues/94-viewer-baseline.md); chain 26 → 22 → 23 → 27.

## Problem Statement

The regional viewer observes applied state but cannot name one actor under the cursor, bound an editable volume, or move/rotate/delete through the existing editor. A first usable 3D selection/edit loop needs a bounded decision set without building a second editor, a second height slider, or a second writer.

## Solution

One click names one occupant (GPU id-buffer pick pass over drawn solid batches, bridged by `occupant.id` to the shared 2D Selection). The editable set is that Selection ∩ the live shared Z window (the clamped `Altitude.getRange()` predicate, never a second slider). Move, rotate and delete commit only through the existing `applyEdits` + re-parse path, with Z written as the traveler floor and the scene rebuilt from the fresh payload after every commit.

This document consolidates the settled decisions of the branch. Per-ticket decisions (26/22/23/27, 95) remain the traceability record; this spec is the primary composition unit for the branch.

## User Stories

1. As a pioneer, I want to click one occupant in the 3D view and have it be the same Selection as the 2D map, so that 2D and 3D edits act on one set.
2. As a pioneer, I want gizmos to move/rotate that Selection on the shared Z window, so that stacked floors can be edited from the 3D view without leaving it.
3. As a pioneer, I want delete to behave like 2D delete (immediate, undo as safety), so that mistakes are recoverable in one place.
4. As a pioneer, I want the scene to rebuild after each commit, so that I never mistake stale geometry for the current save.

## Consolidated Contract

### Selection (from 26)

- One GPU id-buffer pick pass renders the drawn solid `InstancedMesh` batches with the occupant index as color; viewport/scissor restricted to 1×1 at the pointer pixel; `readPixels` in the same frame. No raycast over the factory; no hover picking in the first loop.
- A pick fires only on pointerup with <5 px movement (same threshold as a touch tap). Orbit/pan bindings unchanged.
- Pickable: any solid batch instance (multi-part recipes: any slot names the occupant; the editor acts on the Selection record, never on a part). Not pickable: wire parts, gap lines, uncertain-markers, merged belt surfaces, merged path geometry — honest no-op with status, never a nearest-actor guess.
- Identity: occupant index → `occupant.id` (full `instance_name` for actors; `LightweightBuildable:{type}:{idx}` for lightweight) → id→(bucket,index) lookup over live 2D buckets. Wire ids and 2D record ids share a domain after `save_client.js expandPayloadIds`; `recordKey` is not the bridge. Lookup miss = honest no-op.

### Volume (from 22)

- The window already exists and is the only window: the live `Altitude.getRange()` range, clamped during a visit by `Altitude.beginRegionalWindow(loadedZ, initialZ)` to the loaded interval ([51](../issues/51-shared-visibility.md)). Changing it never re-extracts, never changes membership/admission, never touches the committed Cut band.
- Editable set = current Selection ∩ window evaluated at edit (gizmo) time — not frozen at pick time. Selection outside the moved window refuses gizmo edits with honest status. The committed region (rect + Cut band) is the rail and is never dropped by a click.
- Out-of-window occupants are not drawn, not pickable, not editable (no fade, no second opacity state). The pick pass renders only drawn records under the same Z clipping.
- Straddlers (AABB crossing the window edge) are editable as whole actors; no partial-volume edit.

### Editing (from 23)

- Single funnel: every gizmo commit goes through `EditorTool` `applyAction(ops)` (`SaveClient.applyEdits` + re-parse + `applyPayload`; undo replays from pristine). Gizmo drag and numeric input reduce to `buildMoveOps(targets, deltaWorld, rotDeg, pivotWorld)` and `deleteTargets`.
- Visit gate narrowed, never removed: exactly one explicit regional-action entry on `EditorTool` emits a batch for the scene's own current-window targets and clears its marker immediately. All 2D entries stay gated. Undo/redo stay functional inside the visit.
- Move gizmo (3 axes): drag = ghost preview only; release/Enter commits the measured delta (world cm) with the selection anchor as pivot; Esc cancels. Z drag writes `deltaZ = targetFloor − currentFloor(selection)` (traveler-floor rule, never bbox center); floor unknown disables Z with honest status.
- Rotate gizmo (yaw ring): drag snaps to 90-degree stops (same semantics as 2D Move `rotSteps`); free yaw stays out of the widget; arbitrary integer degrees remain available via the shared numeric dialog.
- Delete: immediate `deleteTargets`, no confirmation (undo is the safety net). No weld, no geometric belt split, no new chain actor (`docs/chained-belt-delete.md`).
- Numerics: the existing offset dialog (`dx/dy/dz/rot`) is the numeric editor; the paste panel stays for paste/clipboard only.
- Invalidation: after every commit the scene rebuilds from the fresh payload (existing stamp/invalidated path). Live instance patching is prohibited.
- Implementation constraint: while a gizmo handle is grabbed, `OrbitControls` is disabled and re-enabled on release.

### Exclusions

Copy/paste in 3D, brush/drag multi-select, terrain, full-catalogue models, collision certification, a second editor, a second height slider, an interior-opacity toggle, and any second writer stay out.

### Acceptance (planned, from 95)

Selection identity holds across 2D/3D via the id bridge; move/rotate/delete round-trip through re-parse with real-save integrity and undo; Z lands at traveler floor; the scene invalidates and rebuilds after edits (no stale geometry); failure recovery and resource lifecycle verified on browser and Tauri. Evidence after implementation: geometry vs save + 2D regression + lifecycle/runtime + cross-shell parity. Nothing here claims a pass.

### Gate

Implementation remains gated by [Viewer delivery](../issues/58-viewer-delivery.md) and its inputs 54–56. This spec closes planning for the branch; it does not certify collisions, connections, or future pastes.
