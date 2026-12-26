# Viewer delivery
Level: theme
Kind: ticket
Parent: 71
Status: resolved

## Question

Is the regional viewer accurate enough, limited enough, released enough, and checked on the target shells to publish as a stable feature?

Inputs: [Geometry check](54-geometry-check.md), [Stress trial](55-stress-trial.md), [Parity trial](56-parity-trial.md), [Controlled release](57-controlled-release.md). If no, it stays experimental or the cut shrinks. The edit cycle opens only after this gate. Terrain integration is not required.

## Answer

This delivery does not move objects, certify collisions, validate connections, or predict a future paste. It publishes as a stable feature only when precision, limits, resource release, and the cross-shell tests are credited. Decided 2026-11-23; do not re-grill.

## Inputs status — 2026-12-01

- [54](54-geometry-check.md): **resolved** (suites + wire + Rust green; disclosed limit: no in-game game-reference contrast this run).
- [55](55-stress-trial.md): **resolved** 2026-12-01 (user close). Solo `--suite stress` + named-cube wasm `n=1085`, `enterMs=19219`. Intel iGPU / 600k-wasm-on-that-GPU out of scope (no such hardware).
- [56](56-parity-trial.md): **resolved** 2026-12-01 (user close). Browser/localhost and rebuilt Tauri green (`ui_regional_tauri.py` 0 failed, n=460). Hosted Pages is upstream, out of scope for this fork.
- [57](57-controlled-release.md): resolved (earlier).

All four inputs are resolved.

## Claim — 2026-12-01

Claimed to take the delivery call on this fork.

## Resolved — 2026-12-01 (user: experimental)

Anto chose **experimental**, not stable, not a smaller cut.

The first regional viewer on this fork is a machine-dependent experimental feature. It is not a collision certifier, not a connection validator, and not a paste predictor. Intel iGPU / 600k-wasm-on-that-GPU, hosted Pages / satisfactorymap.net, and in-game geometry contrast stay unrun and out of scope here. A product experimental switch is allowed by [57](57-controlled-release.md) and is not specified by this ticket.

The 3D edit cycle is now **authorised** (planning 94 → 95 → 26 → 22 → 23 → 27). This close does not implement picking, gizmos, or edits. Preserve the [High-impact model families](92-high-impact-model-families.md) claim.
