# Edit controls — full campaign strand

Date: 2026-11-29
Status: settled branch decisions; 3D-loop implementation gated by [Viewer delivery](../issues/58-viewer-delivery.md).
Strand: edit-controls
Scope: the full campaign strand, closed 2026-11-29.
Package: branch 67 (relocation semantics) + branch 68 ([3D edit loop](viewer-68-3d-edit-loop.md)).

## Problem Statement

Move, rotate, copy, paste and delete must work as one loop driven by the Build volume and Z — in 2D today and in 3D after the read-only viewer — without a second writer, without chain-actor surgery, and without breaking the save.

## Solution

One edit path for every surface: Selection-driven ops through `applyEdits` + re-parse + undo from pristine. 2D relocation (branch 67, contracted by the [2.5D first-cut spec](2-5d-first-cut.md)) and the 3D selection loop (branch 68) bind to the same ops; Z is written as the traveler floor everywhere.

## User Stories

1. As a pioneer, I want to move/rotate/copy/paste/delete in 2D with relocate semantics, so that actor sets travel safely.
2. As a pioneer, I want the same ops from a 3D gizmo, so that 2D and 3D edits are one loop.
3. As a pioneer, I want the editor to refuse chain-unsafe targets explicitly, so that no edit silently corrupts the save.

## Consolidated Contract

### 2D relocation (branch 67)

Safe actor-set relocation with Height-view move and paste, per the [2.5D first-cut spec](2-5d-first-cut.md): copy/paste across saves, no weld, no geometric chain surgery, undo from pristine. The read-only viewer changes none of this.

### 3D edit loop (branch 68)

Per the [3D edit loop spec](viewer-68-3d-edit-loop.md): single-occupant click selection with the shared 2D identity (GPU id-buffer pick); editable set = Selection ∩ shared Z window; move + rotate + delete through the existing ops; traveler-floor Z; scene rebuilt from the fresh payload after every commit. Copy/paste stay out of the 3D loop.

### Safety floor (both branches)

No weld, no geometric belt split, no new chain actor (`docs/chained-belt-delete.md`); semantic refusals leave the session intact and are reported; wasm OOM is never corruption (desktop is the fallback for oversized edits).

## Exclusions

Named-file polish UX beyond sharing the same payload, terrain, full-catalogue models, collision certification. 2D relocation keeps its own scope; the later editor bar retains its own scope. New sharp questions graduate into this strand as new tickets.

## Acceptance

Planned, not passed: 2D relocation round-trips (existing); 3D loop acceptance per the branch 68 spec (identity, round-trip, traveler-floor Z, rebuild-not-stale, browser+Tauri). Nothing here claims a pass.

## Gate

3D-loop implementation gated by [Viewer delivery](../issues/58-viewer-delivery.md) and its inputs 54–56. This spec closes the strand; it does not authorise build work.
