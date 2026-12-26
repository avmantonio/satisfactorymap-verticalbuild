# Geometry check
Level: theme
Kind: ticket
Parent: 71
Status: resolved

## Question

How do locations and orientations compare with the save, the 2.5D checks, and any contrastable game reference?

Classify the discrepancies. A class already marked untrustworthy in [Transform proof](35-transform-proof.md) stays an exception. Do not certify collisions.

## Answer

A pass has no systematic axis, height, or rotation error. Decided 2026-11-23; do not re-grill.

## Comments

2026-11-25 inspection: the product scene is not integrated; the standalone renderer probe exercises 25 synthetic instances. This acceptance check is blocked by [Implement the regional 3D viewer](60-regional-viewer-implementation.md). Keep open until the implemented scene can be compared against representative save regions and the transform exceptions.

## Evidence — executed 2026-11-29 (resolved)

Integrated viewer exercised on `dev/regional-viewer` + corpus fixture (`map/uploads/solo_autosave_1.sav`); all checks below **0 failed**, this machine:

- Rust regional suite 17/17 (`cargo test -p sav_core --release --test regional_scene`) and lib 27/27; canonical wire vectors byte-exact vs `regional-scene-v1-vectors.json`.
- Browser (Playwright/Chromium, built `dist/`, solo fixture): `--suite 3d` (WebGL submit, keyboard orbit, shared filters hide without removing membership, altitude=visible section not committed region, reset camera, exit releases all resources, 2D preserved/restored, cancel/failure/retry recovery), `--suite hooks` (HEC-05 retention, HEC-06 cancel/stale, HEC-07 visibility/Z), `--suite renderer` (HEC-08 lifetime/disposal, HEC-09 form fixtures).
- `check_regional_wire.mjs` 0 failed (decode, rejects, 8000/8001 budget, registry, authored solids, belts; golden vectors are decode checks, not game-reference acceptance).

Discrepancies: none in executed checks. Limits (does not reopen): no in-game/FModel game-reference contrast this run; [35](../issues/35-transform-proof.md) exceptions stay exceptions; no collision claim. Tooling note (not viewer): `check_regional_parity.py` resolves the dump binary without `.exe` on Windows — worked around with a build-artifact copy, no source change.
