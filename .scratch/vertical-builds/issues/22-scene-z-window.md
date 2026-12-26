# Scene Z window
Level: theme
Kind: ticket
Parent: 63
Status: resolved
Blocked by: 26

## Question

[Scene picking](26-scene-picking.md) names an actor under the cursor. This point is how that becomes a volume you can edit. It does not move anything. [Edit gizmos](23-edit-gizmos.md) is the next edit point. [3D edits](27-3d-edits.md) waits on this one.

Scope: the first delivery is the regional read-only viewer through [Viewer delivery](58-viewer-delivery.md). That viewer already delimits a region and already isolates Z ([Shared visibility](51-shared-visibility.md)). This ticket does not reopen region-versus-selection, and it does not pull the first viewer back to a whole-save entry.

How does a click plus today’s Z window become an edit volume after that delivery?

Still open here:

- Click a proxy to select it, the same Selection as the map. The region already exists; this ticket does not drop it.
- The 3D clip uses that shared window, not a second height slider.
- Cherry-pick inside the volume only.
- Out-of-window occupants: clipped out of the solid scene, faded, or left solid.

Recommend: click selects inside the region the viewer already has. Rail caps; the window peels inside it. Out of window leaves the solid scene. No gizmos on this point.

## Answer

The first delivery is a delimited region of what is already applied, not a selection and not a preview. This ticket starts only after that delivery and does not reopen region-versus-selection. Decided 2026-11-23; do not re-grill.

### Decision 2026-11-29: edit volume = Selection ∩ shared window at edit time

Design over current `dev/regional-viewer` evidence, after [26](26-scene-picking.md). No new state; this ticket moves nothing and authorises no implementation (still gated by [Viewer delivery](58-viewer-delivery.md)).

**The window already exists and is the only window.** It is the live `Altitude.getRange()` range, clamped during a visit by `Altitude.beginRegionalWindow(loadedZ, initialZ)` to the loaded interval — the visual Z window of [51](51-shared-visibility.md), applied scene-side via `Handle.setVisualZ` (per-record `zVisible` from `originInZ`/`aabbIntersectsZ`; solids clipped by Z planes, lines/points per-vertex filtered). Changing it never re-extracts, never changes membership/admission, never touches the committed Cut band. Widening beyond loaded bounds is impossible in the visit UI by construction (sliders clamped); seeing outside means back to 2D, change the committed region, re-enter.

**The edit volume.** A click ([26](26-scene-picking.md)) names one occupant inside the committed region; that occupant becomes editable iff it intersects the current shared window under the same `aabbIntersectsZ` predicate that governs `zVisible`. Formally: editable set = current Selection ∩ window at edit (gizmo) time — not frozen at pick time. If the slider moves after selecting, editability follows the live range; a selection now outside the window refuses gizmo edits with an honest status instead of silently committing. Region (rect + Cut band) is the rail and is never dropped by a click.

**Out-of-window occupants: not drawn, not pickable, not editable.** This adopts the current scene behavior (out-of-window records are excluded from drawing) as the edit rule — no fade, no second opacity state, no separate "left solid" branch. The pick pass from [26](26-scene-picking.md) must therefore render only drawn records and apply the same Z clipping, so a clipped-away fragment can never be picked ("cherry-pick inside the volume only" falls out of the same predicate).

**Straddlers.** A record whose AABB straddles the window edge intersects it, stays visible (with solid clipping), and is editable as a whole actor — the edit targets the Selection record, never a clipped fragment. No partial-volume edit.

**Camera unchanged.** "Reset section view" frames the current visible interval; it is navigation, not an edit-volume setter.

**Unblocks.** [Edit gizmos](23-edit-gizmos.md) can now be specced against this predicate (gizmo binds to Selection ∩ window; Refuse-with-status when empty). [3D edits](27-3d-edits.md) stays behind it.

## Parallel planning — 2026-11-29

The human selected selection and editing inside the 3D viewer as the next milestone. This ticket's design work may proceed before read-only viewer delivery in the planning order above. Existing first-viewer exclusions remain intact; implementing this later cycle still requires [Viewer delivery](58-viewer-delivery.md). No answer is resolved or implementation authorized by this organization.
