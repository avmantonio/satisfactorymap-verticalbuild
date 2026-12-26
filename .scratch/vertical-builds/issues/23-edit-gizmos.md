# Edit gizmos
Level: theme
Kind: ticket
Parent: 68
Status: resolved
Blocked by: 22

## Question

[Scene Z window](22-scene-z-window.md) chooses the volume. This point is how that volume is edited. [3D edits](27-3d-edits.md) does not open until this answer exists.

Scope: [Viewer delivery](58-viewer-delivery.md) is read-only. Hiding foundations and walls in that viewer is category filters ([Shared visibility](51-shared-visibility.md)), not an opacity toggle. Do not pull gizmos or a transparency effect into the first delivery.

How do move and rotate bind to the editor that already exists?

Still open here:

- Gizmos act on Selection. Commit is still the existing edit path (`applyEdits`, re-parse), not a second writer.
- Which Z the gizmo writes. Height view already uses the floor of what travels, not the bbox center.
- The paste panel stays for numbers and the clipboard.
- No weld, no geometric belt split, no new chain actor.
- Interior opacity is not carried in from the old bar. Reopen it only as its own later decision.

Recommend: gizmos move and rotate the current Selection; the Z they write is that floor. Click still commits through the editor you have. No opacity toggle in this answer.

## Answer

Move, rotate, and placement preview are outside the first delivery. Hiding foundations and walls there is the category filters on Shared visibility, not an opacity toggle. Decided 2026-11-23; do not re-grill.

### Decision 2026-11-29: gizmos bind to `buildMoveOps`/`deleteTargets` on Selection ∩ window

Design over current `dev/regional-viewer` + [26](26-scene-picking.md)/[22](22-scene-z-window.md) + [95](95-milestone-boundary.md) (move+rotate+delete, traveler-floor Z, paste panel stays for numbers/clipboard). Still no implementation authorised before [Viewer delivery](58-viewer-delivery.md).

**Single funnel, no second writer.** Every gizmo commit goes through the existing `EditorTool` action path: `applyAction(ops)` (`SaveClient.applyEdits` + re-parse + `applyPayload`; undo replays from pristine). Gizmo drag and numeric input both reduce to the ops the editor already builds: `buildMoveOps(targets, deltaWorld, rotDeg, pivotWorld)` (`moveActors`/`moveLightweight`) and `deleteTargets` (`deleteActors`/`deleteLightweight`).

**Visit gate, narrowed — never removed.** Today `visitGatesEdits()` blocks all of `applyAction`/`deleteTargets`/`undo`/`redo` during a regional visit (correct while the viewer is read-only). The loop opens exactly one exception: an explicit regional-action entry on `EditorTool` that emits an op batch for the scene's own Selection ∩ window targets and clears its marker immediately after the call. All 2D entry points stay gated; the scene can only emit current-window targets. Undo/redo stay functional inside the visit (history ops on the shared `actions[]` array).

**Move gizmo (3 axes).** Arrows drag in world space; drag = ghost preview of instances only, no commit. Release on a valid drop (or Enter) commits the measured delta (world cm) via `buildMoveOps` with the selection anchor as pivot; Esc drops the preview and restores. Z drag computes `deltaZ = targetFloor − currentFloor(selection)` — traveler-floor rule — never bbox center. Floor unknown (no Z on payload) disables the Z drag with an honest status, mirroring the paste-panel Z field.

**Rotate gizmo (yaw ring, Z axis).** Ring drag snaps to 90-degree stops — the same step semantics the 2D Move flow uses (`rotSteps`) — committed as `rotateYawDeg` with the selection anchor as pivot. Free yaw stays out of the widget; arbitrary integer degrees remain available through the shared numeric dialog below (already supported by `applyOffsetDialog`).

**Delete.** Immediate `deleteTargets` on release/confirm, no confirmation dialog (undo is the safety net, as in 2D). Guardrails stand: no weld, no geometric belt split, no new chain actor (`docs/chained-belt-delete.md`).

**Numerics.** The existing offset dialog (`dx/dy/dz/rot` → `buildMoveOps`) is the numeric editor for gizmo commits — no new panel. The paste panel stays for paste/clipboard only.

**Invalidation.** After any commit, the scene invalidates and rebuilds from the fresh payload (existing stamp/invalidated path). Live instance patching is prohibited — stale geometry is never shown as current.

**Unblocks.** [3D edits](27-3d-edits.md) has its full chain: [26](26-scene-picking.md) names it, [22](22-scene-z-window.md) bounds it, this binds it to the editor.

## Parallel planning — 2026-11-29

The human selected selection and editing inside the 3D viewer as the next milestone. This ticket's design work may proceed before read-only viewer delivery in the planning order above. Existing first-viewer exclusions remain intact; implementing this later cycle still requires [Viewer delivery](58-viewer-delivery.md). No answer is resolved or implementation authorized by this organization.
