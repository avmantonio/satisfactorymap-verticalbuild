# Three-sector terrain pilot — first evaluation

Status: **bounded research pass complete; representation and delivery not approved**. [107](../issues/107-terrain-fidelity-size.md) remains in progress and its full exit is still gated by [106](../issues/106-principal-landform-inventory.md). No viewer/product implementation.

The user authorized starting the three-sector experiment and autonomously evaluating elapsed time, complexity and quality. This pass deliberately stops before extending to the whole map or refining cosmetic details.

## Evidence and local comparisons

- Frozen numerical evidence: [terrain-sector-pilot-evidence.json](terrain-sector-pilot-evidence.json).
- Local study: `%LOCALAPPDATA%/Temp/satisfactory-terrain-research/sector-pilot-v2/`.
- Current successful visual batch: **`visual-v3/`**.
- Sector sheet: `visual-v3/sector-comparison.png` (three sectors, two fixed views, five candidates).
- Part sheet: `visual-v3/arch-comparison.png` (one actual curved Arc-family part, four views; **not a complete arch opening proof**).
- Earlier failed batches and raw logs remain in the same external research directory. Do not treat their presence as successful validation.

All official geometry and reference-derived reductions are **LOCAL diagnostic assets only**, external to both repos and recursively packaged `generated/`. These GLBs must not be shipped. An independently authored schematic supply is still unresolved. These are temporary local files, not preserved by a commit; archive the external research directory separately if retaining the full study.

## 1. Actual scope

All crops are **254 × 254 m research windows**, not selected runtime chunks. Native height sampling is 1 m. Four components form each crop, including their shared boundaries.

| ID | Native crop minimum XY, metres | Native base Z range | Selected rock references |
| --- | --- | --- | ---: |
| `plateau` | (2286, −2286) | 10.16…17.71 m | 193 |
| `steep` | (2032, −2286) | 9.59…236.28 m | 111 |
| `arch` | (1397, −1143) | −14.84…26.02 m | 83 |

The first two are adjacent. The names describe selection hypotheses, **not certified biomes or complete principal-formation labels**. In particular, the low-native-relief crop is **not an all-flat visible plain**: it contains tall mesh-built cliffs and ribs. This is direct visual evidence that selecting sectors from Landscape height variation alone does not describe the final visible geography. A clean ordinary-ground sector still belongs in the eventual acceptance corpus.

The pass uses **39 unique referenced mesh packages**, reusing previously exported files by hash. Selection is restricted to root `Rock/Cliff`, `Rock/Arc` and `Rock/DesertRock` components whose transformed bounds overlap a crop. No per-piece manual reconstruction. Explicit Vista materials were screened; this is still provisional semantic classification, not a principal-mass allowlist. Attachments, inherited/template mesh references, instanced/spline placement, other grids, source visibility masks and save-dependent destruction are not resolved.

## 2. What was constructed

For each crop:

1. Decode four RG native-height textures, checking owner identity, layout, cached min/max and shared edges.
2. Compare triangular (not bilinear) height reconstruction at 32/16/8/4/2/1 m.
3. Construct bounded adaptive Delaunay/TIN candidates with sampled vertical-error targets of 8/4/2 m. Initial coarse anchors are refined only where measured errors demand it; each crop has a 6,000-point/40-iteration ceiling.
4. Assemble the selected source rocks with native XYZ metre transforms, preserving signed/nonuniform scale. Clip to the research window, without boolean-merging their solid interiors.
5. Compare local reference reductions with 2k/8k/20k target rock triangles. These are geometric-cost probes, **not independent authored models or an authorized supply**.
6. Export/reimport the 15 sector GLBs and render two identical orthographic views per crop/candidate. Separately inspect one Arc-family part in four views.

Clipping at research boundaries can cut a connected landform or leave an apparently floating continuation. That is not evidence of a complete unsupported formation in the game. A later principal-assembly/context-margin policy must avoid making study cuts into production geography.

## 3. Height detail is not uniform across the world

Uniform grid results, measured at all native sample vertices:

| Crop | 16 m P95 / maximum error | 8 m P95 / maximum error | 4 m P95 / maximum error |
| --- | --- | --- | --- |
| Low base relief | 0.62 / 4.08 m | 0.22 / 4.06 m | 0.07 / 4.10 m |
| Steep base relief | **25.26 / 95.63 m** | **15.49 / 97.26 m** | **7.20 / 94.29 m** |
| Coastal Arc crop base | 2.23 / 24.92 m | 0.71 / 28.93 m | 0.25 / 23.90 m |

Large worst errors can remain on narrow source features even when aggregate errors fall. Native visibility masks have not been interpreted, and rock geometry occludes some of this base. Therefore these numbers **must not be treated as visible-terrain error everywhere**, nor do they justify spending detail on hidden ground.

Adaptive results:

| Crop | Triangles at sampled error ≤4 m | Triangles at sampled error ≤2 m | Native 1 m triangles |
| --- | ---: | ---: | ---: |
| Low base relief | **130** | **168** | 129,032 |
| Steep base relief | **5,693** | **8,487** | 129,032 |
| Coastal Arc crop base | **521** | **1,010** | 129,032 |

All candidates met their sampled limits within the ceiling. This is not a continuous Hausdorff guarantee between sample vertices. The native common border between the adjacent crops matched exactly; independent TIN borders also matched on this particular edge at all three error targets. **One easy border is not a general stitching or mixed-resolution proof.**

## 4. Whole-crop quality/cost comparison

Source references below are texture-free cropped diagnostic geometry plus native base. They are not source archive sizes or proposed release budgets.

| Crop | Reference triangles | Very coarse triangles | Intermediate adaptive triangles | Intermediate GLB | Finer triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low-base / cliff masses | 805,809 | 2,500 | **8,124** | **620 KiB** | 20,163 |
| Steep / cliff masses | 413,847 | 2,509 | **13,693** | **1,044 KiB** | 28,486 |
| Coastal rib / rock masses | 361,998 | 2,511 | **8,520** | **650 KiB** | 21,010 |

Very coarse = 16 m base + ~2k rock triangles. Intermediate = sampled-error-4 m TIN + ~8k rock triangles. Finer = sampled-error-2 m TIN + ~20k rock triangles. The intermediate reduces triangle counts **96.7–99.0%** versus these references. Byte counts are actual uncompressed GLBs with normals/materials, **not predictions of production transfer/GPU/heap cost**.

### Agent visual review

Both sector views and all four part views were opened and inspected after successful GLB roundtrips.

- **Very coarse: reject as the general target.** Main bodies remain recognizable, but walls become jagged wedges, some ribs/salients flatten, and important profiles lose their shape. The low-base crop has up to ~70 px boundary deviation in its oblique view. A high aggregate silhouette IoU does not save a damaged small feature.
- **Intermediate: retain as a useful research cost envelope, not an approved delivery.** Major masses, steps and several curved extensions remain legible with drastically less geometry. Some faceting/noisy small parts and local profile errors persist. Two-view silhouette IoU is ~0.963–0.991, with P95 contour displacement ~2–4 px, but this is not topology/contact approval.
- **Finer: retain as a comparison, do not make it a blanket default.** It visibly improves contours, especially in side views, but takes roughly 2–2.5× the intermediate geometry. Much of the additional surface detail is outside the user's macro-terrain goal.
- **Adaptive is conditional, not universally better.** In the steep crop, 8 m uniform base + the same ~8k rocks is ~10,048 triangles, versus ~13,693 adaptive. The two fixed-view silhouettes are almost identical because much of the base is behind rocks. Visibility/exposure needs to govern extra terrain detail; global sampled-height error alone would overspend.

These are the agent's observations, **not user visual approval**. Materials are deliberately untextured/neutral; no photoreal or final visual-language claim.

## 5. The Arc-family part is not a complete arch

The isolated `ArcLarge_03` has **1,026 source triangles** and is a long curved, tapering rib/segment. Four views show why an asset-family name cannot define a complete geographical opening.

- ~80 target / **79 actual** triangles significantly flatten its curve/profile.
- ~240 target / **239 actual** triangles preserve its curved profile substantially better.
- **No valid bounded opening witness was found in any of the four isolated-part views.** The report's clearance ROI values are zero and occlusion checks absent/null. This means **NOT COVERED**, not “opening passed”. The filled-opening negative control was consequently not exercised on a real opening.

A complete arch needs the rest of its actual assembly and appropriate views/contact evidence. Do not resolve 106, certify topology or claim a traversable arch based on the isolated curved part. The source/reduced part sheet is an informative profile comparison only; unlike the 15 sector GLBs, it was rendered from the in-Blender part candidates, not separately exported part roundtrips.

## 6. Time and complexity self-evaluation

Measured machine runs on **Intel Core i5-8265U**, with Intel UHD 620 and NVIDIA GeForce MX110 listed by Windows. Blender **5.3.0**, Workbench. GPU enumeration does not establish which adapter actually rendered the batch.

- Initial bounded acquisition: **19.39 s** (41 reference meshes and 12 diagnostic texture attempts).
- Revised crop acquisition, reusing reference hashes: **10.45 s**, including only two additional mesh exports.
- Individual adaptive fits: **0.02–8.96 s**; the hard 2 m steep crop is the expensive one.
- Successful assembly/reduction/export/reimport/render batch: **203.48 s (~3 min 23 s)**, including all 15 sector exports and 42 final renders.
- Successful per-crop build/reduction/export/render work: ~**112 / 45 / 40 s** for the three crops. This is tooling execution, not manual modelling time or browser frame time.
- Preparing the tools, investigating rejected inputs/export issues and reviewing evidence took substantially longer than generation. About **20 minutes had elapsed from the recorded acquisition-start baseline when numerical comparison was complete**, excluding earlier conversation/research and subsequent report/check work. Do not advertise “seconds per whole-map sector” from the acquisition numbers.

The expensive initial setup is reusable, but this is not a credible whole-map time estimate: three non-random crops do not measure semantic review, independently authored supply or exceptional-landmark work.

### Rejected attempts and guard value

1. Same-named `Heightmap_*` exports in a two-proxy package resolved the wrong owner. Cached-range checks rejected them. The revised low-relief study uses a different, adjacent unambiguous crop; **the extractor ambiguity is not fixed**.
2. All 12 texture API operations still report the known `Export wrote no files` defect. Their PNGs were individually checked for identity, layout, hashes and cached bounds before diagnostic use. This is **validated diagnostic salvage, not production export success**.
3. A render attempt incorrectly expected `ExtendedBounds` to be tight around LOD0. They can be padded; containment is now checked with recorded tolerance, without rescaling the source to fit a box. This further weakens “bounding-box volume = terrain importance”.
4. Another attempt detected invalid/degenerate reduction topology during GLB roundtrip. The mesh is now rebuilt with physical nondegenerate triangles and no unused vertices before export. The final **15/15 sector GLBs** preserved bounds within **1e-4 m** and triangle counts; recorded max bounds drift is **0**.

Failures are retained and are not silently counted as successful studies.

## 7. Decisions after this pass

1. **Stop this pass; do not expand to the full map or polish microdetail.** The main representation/cost questions now have concrete comparisons.
2. Use **~8k selected rock triangles per 254 m test crop as an intermediate experimental reference**, not a universal budget, output format or runtime chunk size.
3. Preserve principal masses and necessary curved extensions with **independently authored family/assembly shapes**, rather than preserving every source rock block and its wrinkles. The local automatic reductions expose the cost envelope, not the approved delivery technique.
4. Use adaptive base detail **where exposed relief needs it**. Do not choose one global 1/4/8 m setting from these samples or subdivide hidden ground to repair an invisible error metric.
5. Next bounded work should resolve **one complete principal assembly with a real opening and context**, plus an ordinary visible-ground control. Review source masks, cross-boundary continuation and visible-Z behavior before deciding whether the intermediate envelope is sufficient. No all-map manual catalogue.
6. Keep full-world extraction, general seams/chunking, source/supply approval, save/factory frame proof, browser/Tauri resource measurement and visual acceptance open. Occupants, Selection, admission, the 8,000 cap and current visual-Z policy are untouched.

## 8. Reproduction and checks

Scripts live under `prototype/` in this scratch worktree:

```text
terrain-sector-pilot.py      # --scan-dir --transport-helper --extractor --config --output NEW [--reuse-study OLD]
terrain-sector-heights.py    # --study NEW
terrain-sector-adaptive.py   # --study NEW; writes sampled meshes and adjacent-border check
terrain-sector-render.py     # Blender -b --python SCRIPT -- --study STUDY --output NEW_VISUAL
terrain-sector-review.py     # --study STUDY --visual VISUAL --evidence NEW_JSON
```

Use external study outputs; never `generated/`. The collector has a 48-asset ceiling and only three fixed crops, not a general extraction/release pipeline. It reuses the existing local Cue4Parse stdio transport without installing/modifying it. Dependencies: existing transport/extractor/configuration; Python NumPy/SciPy/Pillow; installed Blender. Local extractor/config paths are documented in the source skill; no configuration/credentials are copied here.

Checks executed: input hashes; owner/layout/cached-range checks on 12 PNGs; zero native tile seams; actual triangular interpolation against analytical slopes and a non-bilinear diagonal case; sampled TIN ceilings; one adjacent border; source-axis/scale containment; installed GLB smoke roundtrip; 15 complete sector roundtrips; fixed-view raster silhouettes; manual agent image review; configured Ruff diagnostics. Opening coverage remained absent and is explicitly recorded. No product tests, runtime FPS, GPU/heap budget or user acceptance are claimed.
