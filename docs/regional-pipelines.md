# Regional pipeline profiles (v36)

The four exact pipeline classes use `regional_models/pipelineProfile.js` through
`pipeline.js`. Their cross sections come from the authored
`VerticalBuild-Visor-3D-v36.zip` / `dist/pipe-support-forms.js` supplied by the user.
Source ZIP SHA-256:
`a3449cf66e732847fb88dd1b1b065e6983cd73696f35d11ec0a0e280f8c13054`.
The ZIP is a reference; runtime does not load files from Downloads.

These are procedural profiles, not a stretched 8 m sample mesh. The saved
centreline remains in world metres. Changing length does not scale the radial
section. The existing regional owner/material batches, visibility, disposal and
pick records remain in use. The visual profile does not redefine clearance.

## Cross sections (corrected against the game mesh)

All four bodies now have radius **0.75 m**, independently of route length.
`SM_Pipe_Static.glb` LOD0 has axial bounds -0.000277 to 0.999723 m on X
and transverse bounds +/-0.749999821 m on Y/Z: body diameter **1.499999642 m**.
The raw GLB has a single identity node, so these bounds require no node transform.
Source SHA-256: `085b48dcf85b8b28c0f23dbd4f40738b0b75150b4780d6769c2e79a03f6d5538`.

The original reference files are under
`game_data/generated/models3d/runs/20261129T233751Z-2ce10781/staging/batch-000/FactoryGame/Content/FactoryGame/Buildable/Factory/`:

- `Pipeline/Mesh/SM_Pipe_Static.glb`.
- `PipeJunction/Mesh/SM_Pipe_Junction_Cross_01.glb`.
- `PipeJunction/Mesh/SM_PipeJunction_T_01.glb`.

Both junctions have flange radial maxima of 0.999706 m in their +X ports
(measured on vertices at X > 1.1 m): approximately **2 m flange diameter**.
The authored junctions' 1.84/1.86 m flanges are smaller than these originals,
but still larger than the corrected 1.5 m pipe body; they are unchanged here.

The inventory has no separate Mk2 mesh. The measured body section is applied
to Mk1/Mk2 and clean variants; a separate measured Mk2 indicator assembly is
not available in this extraction. The indicator and clip proportions remain
v36 approximations, radially reduced with the body, without changing axial
length or spacing. Maximum decorative radius is below 0.86 m. This corrects
the earlier v36 body radii (0.88/0.94/0.995 m), which were too large.

Height clipping previously used planes through the centreline's height limit,
which could remove the top of the visible shell. Only pipe surface batches now
receive a 0.86 m radial margin at those planes; centreline visibility and the
other batches retain their existing height-filter behavior. This retains a
whole cross section at a height boundary rather than slicing through its axis.

## Indicator policy

This is an explicit viewer policy, not a reproduction of undocumented game
spacing. Let L be the length in metres along the supplied polyline:

- Clean variants: zero indicators at every length.
- L < 4: zero indicators.
- Otherwise N = 1 + floor((L - 4) / 8).
- First centre = (L - 8(N - 1)) / 2; subsequent centres are 8 m apart.

Examples: 4 m and 8 m have one indicator; 12 m has two at 2 and 10 m;
56 m has seven at 4, 12, 20, 28, 36, 44 and 52 m. At each threshold the
layout recentres symmetrically. Each centre has at least 2 m to an endpoint.
The longest indicator is 2.2 m, so even the shortest qualifying pipe leaves
orange body on both sides. The shell is omitted beneath the dark assembly.
Mk2 seam centres repeat every 1.6 m with symmetric margins; seams too close
to an indicator are omitted.

## Clipping and geometric limits

The regional frame supplies clipped fragments without original spline length
or an arc-length offset. A generated endpoint (vertex flag 4) therefore disables
indicators for that fragment: recentering on a cropped fragment would invent
positions that move with the region. Shell, seams and variant remain visible.
Accurate indicator clipping would require original arc metadata from `sav_core`;
this change does not extend the protocol.

Frames transport the section along the polyline. Duplicate consecutive points
are removed; empty, collapsed and nonfinite paths produce no geometry.
Vertical segments, slopes and reversal inputs remain finite. Sharp bends can
still self-intersect when the bend radius is smaller than the pipe radius;
the renderer does not change the saved route to hide this. Indicator rings
and fasteners are local rigid components, while the body and dark core sweep
along the path. Flow bands are static visual identity, not live fluid telemetry.

## Verification

`node tools/check_pipeline.mjs` checks indicator thresholds, four variants on
seven path fixtures, measured body diameter at 1/8/56 m, known materials, generated-fragment
indicator suppression, and invalid inputs. `node tools/check_regional_wire.mjs`
checks the existing decoder/registry suite. Neither proves actual-save visual
acceptance or browser performance. Browser/save QA remains separate.

Integration checks completed on 2026-12-15: full `python tools/build_site.py`,
`python tools/check_regional_assets.py` (zero failures), and a headless Chrome
WebGL render of the four straight 8 m profiles (14 material batches, 12,592
triangles, 5,646 lit pixels, GL error 0). The render used diagnostic orange/metal
materials; production material names were checked by the Node fixture.
The temporary HTTP server and browser were closed. This is synthetic render
evidence, not visual acceptance of an actual save or a performance benchmark.
The initial `--skip-wasm` build could not finish because `dist/pkg` was absent;
the successful full build generated it and the asset check was rerun afterward.

Correction validation (2026-12-16): the pipeline fixture now verifies a 1.5 m
body diameter at 1/8/56 m and that all four profiles survive a height window
ending on their centreline when the radial margin is applied. Decoder/registry
and asset checks passed. `ui_behaviour.py --serve --suite renderer --port 8794`
passed with zero failures and no JavaScript errors; its browser/server closed.
Its unrelated unlisted-class fixture used Nuclear, which is now registered;
that single fixture was corrected to an explicitly fictitious class. This
suite validates renderer contracts; it does not reproduce the user's screenshot.
