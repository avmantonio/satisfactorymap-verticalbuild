# Height slicing

Date: 2026-11-29
Status: settled branch decisions; implementation gated by [Viewer delivery](../issues/58-viewer-delivery.md).
Branch: Height slicing (volume-selection / 63)
Scope: the later 3D scene Z window as an edit-volume predicate after first-viewer delivery; not the loaded region, admission, or a new height widget.
Package: [Shared visibility](../issues/51-shared-visibility.md) window → [Scene Z window](../issues/22-scene-z-window.md).

## Problem Statement

The 2D Height view delimits a rectangle and a Cut band. The regional 3D viewer loads that region and isolates Z for observation ([51](../issues/51-shared-visibility.md)). The later editing cycle needs one answer: how a 3D click plus that Z window becomes a volume an editor may act on — without a second height slider, without redefining the region, and without silently rewriting the committed Cut band.

## Solution

The edit volume is the current Selection ∩ the live shared window, evaluated at edit time. The window is the same `Altitude.getRange()` range the viewer already clamps to the loaded interval during a visit (`beginRegionalWindow`) and applies scene-side via `setVisualZ` — one predicate (`aabbIntersectsZ`, the same one governing `zVisible`) covers visibility, pickability and editability.

This document consolidates the settled decisions of the branch. The deciding record is [22](../issues/22-scene-z-window.md); this spec is the primary composition unit for the branch.

## User Stories

1. As a pioneer, I want the window I narrow in 3D to define what I can edit, so that visibility and editability never disagree.
2. As a pioneer, I want straddlers to stay editable as whole actors, so that the window never demands a partial-volume edit.
3. As a pioneer, I want occupants outside the window to simply be absent (undrawn, unpickable), so that the scene never offers an edit target it cannot commit.

## Consolidated Contract

### The window (from 51)

- One visual Z window inside the interval loaded at entry, driven by the existing shared filtering authority — never a second filter list, never a second height slider, never an opacity toggle.
- Narrowing/widening the visual window only changes visibility among already-loaded occupants. It never expands the loaded volume, never changes membership or the admission count, and never implicitly modifies the committed Cut band (retained independently). To observe outside the loaded interval: back to 2D, explicitly change the committed region, re-enter through admission.
- Acceptance (51, preserved): narrowing then widening restores only already-loaded content; an attempted expansion beyond loaded bounds never triggers implicit extraction or changes the committed region.

### Edit-volume predicate (from 22)

- A click ([26](../issues/26-scene-picking.md)) names one occupant inside the committed region; that occupant is editable iff it intersects the current shared window under the same `aabbIntersectsZ` predicate that governs `zVisible`. Editable set = current Selection ∩ window at edit (gizmo) time — not frozen at pick time; if the slider moves after selecting, editability follows the live range, and a selection now outside the window refuses gizmo edits with an honest status instead of silently committing.
- Out-of-window occupants are not drawn, not pickable, not editable — no fade, no separate "left solid" branch. The pick pass renders only drawn records under the same Z clipping.
- Straddlers (AABB crossing the window edge) are visible (solid clipping applies) and editable as whole actors; no partial-volume edit.
- "Reset section view" frames the visible interval; it is navigation, not an edit-volume setter.

### Exclusions

No new Z widget, no region redefinition, no re-extraction on window change, no gizmos (branch 68 spec owns them), no approval of delivery-gate status (58 still gates implementation).

### Acceptance

22 acceptance (planned, not passed): the edit-volume predicate reuses the live window predicate with no second windowing state; out-of-window records are unreachable by pick and by gizmo commit alike. Full loop acceptance lives in the [3D edit loop spec](viewer-68-3d-edit-loop.md).

### Gate

Implementation remains gated by [Viewer delivery](../issues/58-viewer-delivery.md) and its inputs 54–56. This spec closes planning for the branch.
