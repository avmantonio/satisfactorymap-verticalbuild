# Next viewer milestone

Date: 2026-11-29
Status: settled branch decisions; implementation gated by [Viewer delivery](../issues/58-viewer-delivery.md).
Branch: Next viewer milestone (regional-viewer / 93)
Scope: the milestone definition for the first 3D selection/editing loop — baseline, boundary, acceptance — not product implementation.
Package: [Viewer baseline](../issues/94-viewer-baseline.md) → [Milestone boundary](../issues/95-milestone-boundary.md); stage [3D selection and editing](../stages/next-viewer-milestone.md).

## Problem Statement

The tracker pointed at starting the regional viewer from Phase 1 while the product checkout already carried a working implementation. The next milestone — the human-selected 3D selection/editing cycle — could not be bounded until someone established what exists, what has been checked, and what remains owed, and then chose the first usable loop with its acceptance. This branch is that definition.

## Solution

Baseline first ([94](../issues/94-viewer-baseline.md)), then human boundary ([95](../issues/95-milestone-boundary.md)), with the loop's detailed contracts in the [3D edit loop](viewer-68-3d-edit-loop.md) and [Height slicing](viewer-63-height-slicing.md) branch specs. Model refinement ([86](../issues/86-recognizable-visual-language.md)) proceeds in parallel and is not a gate for this milestone.

This document consolidates the settled decisions of the branch. The defining stage remains the milestone's live membership record; this spec is the durable branch contract.

## User Stories

1. As a pioneer, I want the first editing loop to be small enough to ship, so that I get selection and move/rotate/delete in 3D without waiting for the full catalogue or copy/paste.
2. As a pioneer, I want the loop's acceptance to be observable (identity, round-trip, rebuild, shells), so that "done" is evidence, not a claim.
3. As a pioneer, I want the 2D map to stay untouched while the 3D loop lands, so that the current editor never regresses.

## Consolidated Contract

### Baseline (from 94)

The regional viewer exists on `dev/regional-viewer`: entry/exit FSM, separate regional extract preserving the 2D payload, 8,000 admission cap enforced before buffers, resource teardown on exit, `isBusyOrActive()` gating of 2D edits during a visit. Rust `regional_scene` tests pass 17/17 (reproduced); Python/browser suites existed but were not reproduced in the baseline environment and are not evidence. There is no 3D picking, no gizmos, no 3D selection in `regional_*.js`. 60/54/55/56/58 remain open; 58 gates implementation of this milestone.

### Agreed first loop (from 95)

- Selection granularity: single occupant per click, shared 2D Selection identity via the id bridge (wire `id` = 2D record `id` after prefix expansion — corrected 2026-11-29; `recordKey` is not the bridge).
- Operations: move + rotate + delete, commit only via `applyEdits` + re-parse + undo from pristine; Z = floor of the travelers.
- Exclusions: copy/paste in 3D, brush/drag selection, terrain, full catalogue, collision certification, no weld, no belt split, no chain actor.
- Acceptance (planned, not passed): identity across 2D/3D; round-trip with real-save integrity and undo; traveler-floor Z; rebuild-not-stale; failure recovery and lifecycle on browser and Tauri.

### Required decisions (reused, in order)

[26 Scene picking](../issues/26-scene-picking.md) → [22 Scene Z window](../issues/22-scene-z-window.md) → [23 Edit gizmos](../issues/23-edit-gizmos.md) → [27 3D edits](../issues/27-3d-edits.md) (checkpoint: yes, specified enough to build). Their detailed contracts live in the branch specs of 68 and 63, not here.

### Parallel boundary

Model refinement under 86 continues independently (92 claimed, preserved). The only model/data dependency this milestone may impose is lift top transforms; anything else becomes a blocker only if the loop demonstrably needs it. Visual revisions never redefine occupancy, admission, bounds, uncertainty, clipping or visual Z.

### Remaining uncertainty (does not close on this branch)

Browser UI suites and Tauri parity not reproduced in the baseline environment; full `cargo test` has a pre-existing `editor_clipboard` OOM in that environment; delivery 58 and its inputs 54–56 still gate implementation. Stage state, implementation state and release state remain separate.

### Gate

This spec closes milestone definition. It does not authorise implementation, close delivery checks, or approve visual models.
