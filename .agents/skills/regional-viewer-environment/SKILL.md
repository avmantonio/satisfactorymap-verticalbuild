---
name: regional-viewer-environment
description: Prepare or refresh the Linux Cloud workspace for Satisfactory regional 3D viewer development, real-save testing, browser inspection and scratch tracker access.
---

# Regional viewer workspace

Run commands from the repository root. Use a Linux image with Git, curl, Python 3
with venv, Node.js, a C/C++ build toolchain and Chromium runtime libraries.
Select `dev/regional-viewer` as the Cloud checkout after this change lands.
For an existing task branch keep that branch. Check `git status -sb` before work.

1. Configure the Cloud install command as `bash tools/codex-cloud.sh` and the
   start command as `bash tools/codex-cloud.sh --start`. For an existing clone
   run the start command directly. It also supports a fresh checkout.
   Allow GitHub release downloads, PyPI, Rust distribution and crates, and
   Playwright downloads if the image lacks Chromium. Prefer the preloaded image.
2. Before reading documentation run `git sync-scratch`. If this fails report
   stale documentation and inspect the sibling checkout. Preserve local edits.
   Read `../satisfactorymap-scratch/.scratch/vertical-builds/map.md` and
   `../satisfactorymap-scratch/CONTEXT.md`. Keep tracker files separate.
3. Target feature PRs at `dev/regional-viewer`. Startup only fast-forwards
   that branch when checked out and clean. Review divergence manually.
4. Run `bash tools/codex-cloud.sh --test` for Rust scene tests, assets, wire
   format, height limits, real-save 3D, renderer fixtures and hooks. Inspect
   `ui_shots/regional.png`. The 3D suite uses the public solo_autosave_1.sav
   fixture and fixed coordinates. Keep saves and generated files out of Git.
5. For manual review on a graphical desktop run
   `bash tools/codex-cloud.sh --review`. Resume in Playwright Inspector to finish.
   Set VIEWER_SWIFTSHADER=0 for native graphics. Software WebGL results are
   unsuitable for hardware performance conclusions.

The app ships approved GLBs in `map/static/map/regional_models`. Compare
`deliveries.js` with the compiled directory if models appear missing. The
normal build does not require study folders. For rapid frontend iteration
after a full build use `.venv/bin/python tools/build_site.py --skip-wasm`.
