# 3D edits
Level: theme
Kind: ticket
Parent: 68
Status: resolved
Blocked by: 26, 22, 23

## Question

This checkpoint is the edit cycle after the read-only delivery. It stays blocked until [Viewer delivery](58-viewer-delivery.md) is behind [Scene picking](26-scene-picking.md), and until the edit path has answered:

1. [Scene picking](26-scene-picking.md) — a click names one actor.
2. [Scene Z window](22-scene-z-window.md) — choosing the volume.
3. [Edit gizmos](23-edit-gizmos.md) — moving and rotating.

With those three answers, is selection and editing in the schematic viewport specified enough to build?

Recommend: yes, and not before. The regional viewer ships without this checkpoint.

## Answer

The first delivery does not move structures, confirm collisions, validate connections, or predict a future paste. This checkpoint is the later cycle. Decided 2026-11-23; do not re-grill.

### Verdict 2026-11-29: yes — specified enough to build (planning checkpoint)

Coverage check across the decided chain (no contradictions found):

1. **26 Scene picking (resolved)** — a click (<5 px, no hover) resolves to exactly one occupant via one GPU id-buffer pass over drawn solid batches, bridged by occupant `id` to the shared 2D Selection; non-solid content is an honest no-op.
2. **22 Scene Z window (resolved)** — the editable set is Selection ∩ the live shared window (`Altitude.getRange()` clamped to the loaded interval, same `aabbIntersectsZ` predicate as `zVisible`); out-of-window is undrawn/unpickable/uneditable; straddlers edit as whole actors.
3. **23 Edit gizmos (resolved)** — move (3 axes), rotate (90° ring stops), and delete commit only through `buildMoveOps`/`deleteTargets` → `applyAction` (re-parse, undo from pristine); Z writes the traveler floor; the offset dialog is the numeric editor; the visit gate opens only for the scene's own regional-action entry; post-commit the scene rebuilds from the fresh payload.

Against [95](95-milestone-boundary.md) acceptance (id-bridge identity, round-trip with integrity/undo, rebuild-not-stale, browser+Tauri): the mechanism specifies every acceptance point. One named implementation constraint for the build (not a contradiction): while a gizmo handle is grabbed, `OrbitControls` must be disabled and re-enabled on release, or orbit and gizmo drag share one pointer path.

**What this authorises and what it does not.** This checkpoint closes the planning chain. It does not authorise implementation: [Viewer delivery](58-viewer-delivery.md) (with 54–56) remains the implementation gate, and a stage/branch spec synthesis still follows the coverage review. The regional viewer ships without this cycle; the cycle does not certify collisions, connections, or future pastes.

## Parallel planning — 2026-11-29

The human selected selection and editing inside the 3D viewer as the next milestone. This ticket's design work may proceed before read-only viewer delivery in the planning order above. Existing first-viewer exclusions remain intact; implementing this later cycle still requires [Viewer delivery](58-viewer-delivery.md). No answer is resolved or implementation authorized by this organization.
