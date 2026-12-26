# Scene picking
Level: theme
Kind: ticket
Parent: 77
Status: resolved
Blocked by: 95

## Question

The first delivery ends at [Viewer delivery](58-viewer-delivery.md): a read-only regional viewer, no picking. This point starts the later edit cycle. [Useful viewer](24-3d-observation.md) ships without a click hitting anything. [Scene Z window](22-scene-z-window.md) and [Edit gizmos](23-edit-gizmos.md) need a way to name one actor under the cursor. [3D edits](27-3d-edits.md) waits on it.

[Survey 3D fork options](17-survey-3d-fork-options.md) already rules out a raycast over every actor on a large save.

How does one click resolve to one actor?

Recommend: a GPU id buffer, one id per instance, read back at the cursor. The same id the 2D selection already uses. No raycast over the factory.

## Answer

The first delivery shows only what is already applied. It does not select, move, or preview a placement. This ticket is the later edit cycle, and it does not reopen that. Decided 2026-11-23; do not re-grill.

### Decision 2026-11-29: one GPU id-buffer pick pass, click only

Design over current `dev/regional-viewer` evidence, after [94](94-viewer-baseline.md)/[95](95-milestone-boundary.md). The 2026-11-23 delivery boundary above still holds: read-only delivery ships with no picking; this decision plans the later cycle and does not authorize implementation before [Viewer delivery](58-viewer-delivery.md).

**Mechanism.** A click resolves to one occupant through a dedicated pick pass, not a raycast. The scene already draws solids as `InstancedMesh` with `batch.indices` mapping each instance slot to its scene occupant index (same order as `model.occupants`). The pick pass re-renders those same meshes with a shader writing the occupant index as color (index < 8,000 fits in two bytes; alpha marks empty). No new geometry, no per-actor meshes.

**Readback at the cursor only.** Render with viewport/scissor restricted to 1×1 at the pointer pixel, then `readPixels` in the same frame (renderer has `preserveDrawingBuffer: false`). Vertex load equals one extra main-scene draw; fragment cost is one pixel. No hover picking in the first loop.

**Click vs orbit.** `OrbitControls` owns LEFT=rotate / MIDDLE=pan. A pick fires only on pointerup with <5 px movement and short duration — same threshold a tap uses on touch. Drag never picks. No change to control bindings.

**Pickable vs not.** Pickable: any instance of a solid batch. Multi-part recipes put several slots under the same occupant index — any slot names that occupant; the editor acts on the Selection record, never on a part. Not pickable in the first loop: wire parts, gap lines, uncertain-markers (Points), merged belt surfaces, merged path geometry — no per-occupant id slot. Clicking one is an honest no-op with a status line, never a nearest-actor guess.

**Identity bridge.** Occupant index → `occupant.id` (full `instance_name` for actors; `LightweightBuildable:{type}:{idx}` for lightweight) → id→(bucket,index) lookup over live 2D buckets to set the shared Selection. Wire ids and 2D record ids share a domain after `save_client.js expandPayloadIds` (corrected 2026-11-29; `recordKey` is not the bridge). Lookup miss = honest no-op, never fabricated.

**Fallbacks and budget.** WebGL2 context lost/unavailable → picking disabled with honest status; read-only view unaffected. Budget bounded by the 8,000 admission cap: one duplicate draw-call set per click, no per-click allocation beyond the 1×1 readback. No raycast over the factory at any scale ([17](17-survey-3d-fork-options.md) honoured).

**Unblocks.** [Scene Z window](22-scene-z-window.md) and [Edit gizmos](23-edit-gizmos.md) can now be specced against this mechanism. [3D edits](27-3d-edits.md) remains behind them.

## Parallel planning — 2026-11-29

The human selected selection and editing inside the 3D viewer as the next milestone. This ticket's design work may proceed before read-only viewer delivery in the planning order above. Existing first-viewer exclusions remain intact; implementing this later cycle still requires [Viewer delivery](58-viewer-delivery.md). No answer is resolved or implementation authorized by this organization.

