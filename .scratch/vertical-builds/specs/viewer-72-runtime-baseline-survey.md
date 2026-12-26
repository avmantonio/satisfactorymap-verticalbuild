# Runtime baseline survey

Date: 2026-11-29
Status: settled branch decisions. Recorded as a survey, not a shipped guarantee.
Branch: Runtime baseline survey (runtime-limits / 72)
Scope: current map, client and memory constraints informing later runtime decisions; not the regional budget contract (branch 81 spec) or the 2.5D memory work (16).
Package: [Survey the current map](../issues/04-survey-the-current-map.md).

## Problem Statement

Later work (Height view, regional 3D) needs hard walls, not impressions: what `z` means today, how selection and copy/paste behave, where the memory ceiling sits, and which invariants must survive any 2.5D/3D layer.

## Solution

One evidence-backed survey of the then-current map, preserved as the baseline for runtime decisions.

This document consolidates the settled decision of the branch ([04](../issues/04-survey-the-current-map.md)). Findings are preserved in `research/current-map.md`; this spec is the primary composition unit for the branch.

## User Stories

1. As a pioneer, I want later runtime decisions to cite measured walls, so that 3D work is budgeted against reality.
2. As a pioneer, I want the invariants written down, so that a later layer cannot silently break vanilla-JS, payload-diet or privacy rules.

## Consolidated Contract

### Map capabilities (from 04)

- `z` is a 1D altitude filter/depth sort on a 2D orthographic WebGL2 bucket renderer — filter and depth ordinal, not a camera. Selection is rectangle + toggles; lines and buildings are distinct surfaces.
- Copy/paste: zstd-compressed cross-save clipboard with browser caps (50k / 150k / 200 MB) vs native desktop slots; undo replays from the pristine body.
- Known holes recorded then: hidden-object copy (a `TODO.md` item) and the chained-belt-delete trick (`docs/chained-belt-delete.md`).

### Hard walls (from 04 and AGENTS.md invariants)

- wasm32 ~4 GB ceiling with ~2 GB standing after a lean parse on a 600k-object save — the binding constraint for any second buffer; native/Tauri unconstrained (`usize` 64-bit, decompress guard cfg'd to 32-bit).
- Vanilla JS, no bundler; `sav_core` is the engine; payload diet (floats to 2 decimals, client derives `worldPositions`); `ui.js`/`ui.css` shared chrome; the save never leaves the machine.

### Relationship to later constraints

This survey informs — but does not replace — the enforceable contracts that followed: the 8,000 admission cap and resource lifetime live in the [Runtime limits strand spec](viewer-strand-runtime-limits.md) (branch 81), the Height-view Cut-buffer headroom measurement in ticket 16, and budget lifecycle questions in branch 82 (open). Any conflict between this survey's then-current observations and later measured evidence resolves in favour of the later evidence.

### Gate

None attaches. This is a recorded survey, not a shipped guarantee.
