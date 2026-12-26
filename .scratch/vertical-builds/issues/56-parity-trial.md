# Parity trial
Level: theme
Kind: ticket
Parent: 84
Status: resolved

## Question

What differs across the hosted browser, localhost, and Tauri, including existing 2D functions, WASM and native parse, enter/exit, and filters?

[Renderer probe](18-3d-scene-adapter.md) already tried a small scene. This ticket checks the viewer we would ship, and checks that the 2D editor did not regress.

## Answer

One frontend covers those shells. A difference that blocks the 2D editor fails the trial. A browser that cannot hold an ordinary region is a budget cut, not a second product. Decided 2026-11-23; do not re-grill.

## Comments

2026-11-25 inspection: the product has no regional viewer integration or `SaveClient` query; the renderer probe only establishes the shared local-module seam. This acceptance check is blocked by [Implement the regional 3D viewer](60-regional-viewer-implementation.md). Keep open until available browser and Tauri shells can exercise enter/exit, filters, and existing 2D behavior against the integrated viewer.

## Evidence — executed 2026-11-29 (stays open; partial)

Browser/localhost legs **0 failed**: `check_regional_parity.py --serve --save map/uploads/solo_autosave_1.sav --cases tools/fixtures/regional-viewer-regions.json` (8 cases, 5 identical native/WASM frames, normalized errors, non-empty/empty/disjoint cases exist) and `--suite 3d/hooks/renderer` (enter/exit, filters without membership loss, altitude = visible section, 2D restored).

Remaining as of that date: the **Tauri shell** leg (enter/exit, CSP/native command, 2D regression) — untested then. Tooling note (not viewer): `check_regional_parity.py` resolves the dump binary without `.exe` on Windows; worked around with a build-artifact copy, no source change.

## Claim — 2026-12-01

Claimed to run the rebuilt Tauri shell against the integrated viewer on `dev/regional-viewer`. This claim does not close the ticket, does not take [Viewer delivery](58-viewer-delivery.md), and does not authorise 3D picking or edits. Preserve the [High-impact model families](92-high-impact-model-families.md) claim.

Protocol for this leg:

1. Rebuild `dist/`, then rebuild `sav_tauri` so the desktop app embeds that dist.
2. Launch the real WebView2 window (not localhost Chrome).
3. Load `map/uploads/solo_autosave_1.sav` through the native path command.
4. Pass: `SaveClient.isTauri()`, `regional_scene` IPC used, CSP does not block the module graph, enter reaches `active`, Back restores 2D, no leftover canvas.
5. Hosted production-equivalent headers stay a separate S-03 line; do not invent a Cloudflare run.

## Evidence — Tauri shell 2026-12-01

`python tools/ui_regional_tauri.py` against rebuilt `sav_tauri` + current `dist/` — **0 failed**, 17.5 s after the cached exe:

- `SaveClient.isTauri()`; `currentFile` `tauri:…/solo_autosave_1.sav`; no `worker.js`
- invoke log: `load`, then `regional_scene`
- enter `active`, **n=460** occupants, WebGL draws, shared filters hide without membership loss
- Back: adapter resources all 0, no leftover canvas, 2D width 1400→1400, buckets remain, Height-view region survives
- CSP: `script-src 'self'` (no CDN); no CSP/page errors in the WebView
- supporting: `cargo test -p sav_tauri --release --test regional_scene` 4/4

This credits the rebuilt Tauri shell (enter/exit, native command, CSP, 2D restore).

## Correction — hosted is not this repo (2026-12-01)

S-03's "hosted browser" line means Cloudflare Pages on **upstream** `valentinps/satisfactorymap` → [satisfactorymap.net](https://satisfactorymap.net/). This checkout's `origin` is the fork `avmantonio/satisfactorymap-verticalbuild`. That Pages project is not this fork, this fork has no paid host, and this ticket does not deploy to upstream production.

Runnable S-03 shells **on this fork**: localhost `serve_site.py` (same COOP/COEP as `dist/_headers`) and rebuilt Tauri. Both credited. A local assumption that Cloudflare would emit `_headers` is still not an upstream run; it is also **not owed here**.

## Resolved — 2026-12-01 (user close)

Anto closed this ticket. Hosted Pages / satisfactorymap.net is **out of scope for this fork**. Do not buy hosting. Do not invent an upstream Cloudflare run.

Credited on this fork: localhost browser suites; WASM/native record parity; rebuilt Tauri WebView. No 2D-blocking shell difference found on those shells.

This does **not** take [Viewer delivery](58-viewer-delivery.md) and does not authorise 3D picking or edits.
