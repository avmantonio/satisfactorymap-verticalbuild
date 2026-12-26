# 3D selection and editing
Status: defined
Tickets: 94, 95, 26, 22, 23, 27

## Outcome

Enable selection and editing inside the 3D viewer as the step after the read-only regional viewer. The human selected this direction on 2026-11-29, and the boundary was agreed the same day in [Milestone boundary](../issues/95-milestone-boundary.md) over the [Viewer baseline](../issues/94-viewer-baseline.md) evidence. This stage is defined as planning. [Viewer delivery](../issues/58-viewer-delivery.md) resolved experimental on 2026-12-01, so building the specified first loop is now authorised. It is not a stable-viewer claim.

## Scope and exclusions

First useful loop (agreed 2026-11-29): single-occupant click selection with the shared 2D Selection identity inside the loaded region; move + rotate + delete through the existing `applyEdits`/re-parse path (no second writer); gizmo Z = floor of the travelers (Height-view rule, never bbox center); paste panel stays for numbers and the clipboard. Exclusions: copy/paste in 3D, brush/drag multi-select, terrain, full-catalogue models, collision certification, no weld, no geometric belt split, no new chain actor. Keep model refinement under [Recognizable visual language](../issues/86-recognizable-visual-language.md) running in parallel. Include a particular model requirement only when the loop needs it; completing the whole catalogue is not an implied gate.

This organization does not implement product capabilities, close existing delivery checks, approve visual models, choose a full-catalogue rollout or waive the existing delivery-before-3D-edits boundary.

## Required decisions

- [Viewer baseline](../issues/94-viewer-baseline.md) — current capability, evidence and gaps.
- [Milestone boundary](../issues/95-milestone-boundary.md) — first usable loop, acceptance, exclusions and actual stage dependencies.
- [Scene picking](../issues/26-scene-picking.md) — how a click identifies an occupant, with budget and fallback constraints.
- [Scene Z window](../issues/22-scene-z-window.md) — how selection and editable volume relate to the loaded region and shared Z.
- [Edit gizmos](../issues/23-edit-gizmos.md) — interaction with the existing edit path, numerical controls and spatial transforms.
- [3D edits](../issues/27-3d-edits.md) — integration/coverage decision for a sufficiently specified edit cycle.

Membership covers planning decisions, not execution tasks. Update it if the agreed loop changes what is required. [Implement the regional 3D viewer](../issues/60-regional-viewer-implementation.md), [Geometry check](../issues/54-geometry-check.md), [Stress trial](../issues/55-stress-trial.md), [Parity trial](../issues/56-parity-trial.md) and [Viewer delivery](../issues/58-viewer-delivery.md) are resolved (delivery experimental). The delivery-before-implementation rule is satisfied.

## Open questions

- Which selection granularity and editing operations form the first useful loop?
- What existing behavior and editor seams can be reused, and with which verification gaps?
- Which users/flows, state, data, failure handling, integrity and runtime/shell constraints materially affect that outcome?
- Does it need any specific model or new source data, such as lift top transforms?
- What must be demonstrated before implementation, and what validation necessarily follows it?

## Acceptance and planned validation

Definition is reviewable — and now reviewable: the baseline has cited evidence ([94](../issues/94-viewer-baseline.md)), the human has selected the first loop ([95](../issues/95-milestone-boundary.md) resolved), decisions 26→22→23→27 are the reusable chain, and criteria, exclusions and remaining uncertainty are explicit. Before producing a spec, review coverage and contradictions across the selected tickets. Stage state, implementation state and release state remain separate.

Agreed acceptance (planned, not passed): selection identity across 2D/3D via the id bridge (wire occupant `id` = 2D record `id` after prefix expansion; `recordKey` is `bucket.key#index` and is not the bridge); move/rotate/delete round-trip through re-parse with real-save integrity and undo; Z lands at traveler floor; scene invalidates and rebuilds after edits (no stale geometry); failure recovery and resource lifecycle on browser and Tauri. Planned evidence after implementation: geometry vs save, 2D regression, lifecycle/runtime, cross-shell parity, hidden/out-of-region occupants, signed/nonuniform transforms, numerical input where the paste panel is used. Check that model revisions and fallbacks cannot change selection or spatial behavior. Prior reported checks and prototype geometry counts are supporting evidence with limits, not a current integrated pass.

Remaining uncertainty (do not close on this stage): delivery [58](../issues/58-viewer-delivery.md) is experimental, not a hardware-complete stable ship; Intel iGPU and hosted Pages stay out of scope. Implementation still needs coverage review before a spec if one is missing.
