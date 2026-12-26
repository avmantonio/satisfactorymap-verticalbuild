# Principal terrain masses — source investigation and integration definition

Status: research complete for the bounded source probe; **definition draft, awaiting human decisions**. No product implementation, full-world extraction, runtime benchmark or visual approval.

Branch: [99 — Surface ground](../issues/99-voxel-ground.md). Source probe: [101](../issues/101-height-source-probe.md). This note revises the height-field-only recommendation in [the earlier study](terrain-study.md), without erasing its history.

> Follow-up evidence: [world-piece distribution](terrain-piece-distribution.md) now covers all 2,351 referenced MainGrid/LandscapeGrid packages, 226 referenced asset bounds and 23,347 root boxes. It finds thousands of cliff pieces and 1,006 Arc-family references; separate mesh geography is not proven to be a rare exception. Treat grid+patches as a hypothesis to compare against a schematic exterior-family/assembly approach, not a frozen architecture. A universal size cutoff is contradicted by the measured family retention curves. The bounded native-height decoding below remains a one-patch proof, not a full-grid decode.

> First pilot: [three-sector evaluation](terrain-sector-pilot.md) adds 12 decoded native components, local fixed-view/cost comparisons and 15 sector GLB roundtrips. Agent review rejects the coarsest blanket reduction and keeps an ~8k-rock-triangle test envelope, not an approved architecture/budget. Adaptive height detail is useful where exposed relief warrants it; much sampled base error is hidden by rocks. No complete arch opening was certified and no reference-derived mesh may ship. General seams, principal assembly, runtime and independently authored supply remain open.

## 1. Requested outcome and boundary

The user requested **investigation and definition**, not viewer implementation. The regional factory visit should include simplified **principal terrain masses**. Cave interiors and loose rock assets are excluded. The appropriate degree of smoothing/detail and physical sample size must be investigated, not silently fixed. Irregular principal formations — arches, overhangs and branch-like extensions — are explicit challenge cases.

One height per XY is a useful **base representation**, not a sufficient definition of that outcome. Increasing a height grid from 8 m to 1 m never recovers two surfaces above the same XY. Nor does excluding caves authorize filling the open space under a natural arch.

**Research scope clarified by the subsequent pilot authorization:** investigate principal geographic formations even when stored as static-mesh assets under `Rock/`, while excluding loose/decorative rocks from the intended outcome. Their shipping representation and independently authored supply remain decisions, not implied approval of extracted geometry. A literal exclusion of all rock-source formations conflicts with some requested shapes. Do not silently include background vistas or ordinary trees as landmarks.

## 2. Evidence and reproducibility

Product inspected at `ae94f09aaa06923384168d934049e95765c99643`, with pre-existing uncommitted regional count changes; scratch HEAD `0652bed42f273dc3ba3fcf9846b11a8223384a0a`. Product changes were read, not modified.

Local inputs are from the installed game, mounted by the existing **Cue4Parse-MCP 1.2.0** executable/configuration documented in the model-source skill. No new extractor was installed. The FModel properties-export directory configured on this machine is empty; the sibling model export contains buildables, not the world dump. Thus the old assumption that no local source was accessible was incorrect, while the missing pre-exported dump was real.

Raw diagnostics live **outside the repository and outside `generated/`**, under:

`%LOCALAPPDATA%/Temp/satisfactory-terrain-research/`

They include a ~111 MB world-properties JSON, one ~1.53 MB Landscape cell JSON, one height PNG and two texture-free reference GLBs. Do not pack or publish that folder. It is temporary and must be copied privately if further work needs it.

Durable, non-art evidence:

- [terrain-source-evidence.json](terrain-source-evidence.json): hashes, object counts, two mesh sizes, one height decode check, bounded resolution measurements and analytical cost tables.
- [terrain-research-audit.py](../prototype/terrain-research-audit.py): repeatable offline audit; no game mount, renderer or production extractor. Requires Pillow.

### Reproduce the bounded source probe

Use the existing executable with `--config <local-config>`; never commit the configuration. Supply an external `<diagnostics>` directory.

```text
ls satisfactory FactoryGame/Content/FactoryGame/Map/GameLevel01
export-json satisfactory FactoryGame/Content/FactoryGame/Map/GameLevel01/Persistent_Level --out <diagnostics>/raw
export-json satisfactory FactoryGame/Content/FactoryGame/Map/GameLevel01/Persistent_Level/_Generated_/085M34SZ923WS8WSPBXC3089W --out <diagnostics>/raw-cell
export-textures satisfactory FactoryGame/Content/FactoryGame/Map/GameLevel01/Persistent_Level/_Generated_/085M34SZ923WS8WSPBXC3089W.Heightmap_0 --format png --out <diagnostics>/height-texture
export-mesh satisfactory FactoryGame/Content/FactoryGame/Map/GameLevel01/Persistent_Level.StaticMesh_112 --format gltf --lods highest --no-materials --out <diagnostics>/mesh-landscape
export-mesh satisfactory FactoryGame/Content/FactoryGame/Map/GameLevel01/Persistent_Level.StaticMesh_418 --format gltf --lods highest --no-materials --out <diagnostics>/mesh-hlod
```

**Observed tool defect:** `export-textures` wrote `Heightmap_0.png` but exited 1 with `Export wrote no files`. The file was subsequently opened, hashed and numerically checked. This is **partial diagnostic success, not a successful production export**. An eventual exporter must resolve the defect or explicitly reconcile return status, emitted outputs and content validation. Do not accept any nonzero exit just because some files exist. `inspect --props` also truncates at ~200,000 characters; its properties string was not valid complete JSON. Use `export-json` for full properties.

Audit invocation after resolving the actual local file paths:

```text
python .scratch/vertical-builds/prototype/terrain-research-audit.py \
  --persistent <Persistent_Level.json> --landscape-cell <cell.json> \
  --height-png <Heightmap_0.png> --mesh <StaticMesh_112.glb> \
  --mesh <StaticMesh_418.glb> --report <new-report.json>
```

The audit refuses to overwrite an evidence report. It deliberately validates this sample, not arbitrary Landscape exports.

## 3. What is actually available

### 3.1 World partition and low-detail world meshes

`Persistent_Level.json` contains **24,577 serialized objects**, including:

| Observed class | Count | Meaning / limitation |
| --- | ---: | --- |
| `Landscape` | 1 | Landscape identity/settings, not all height samples |
| `WorldPartitionHLOD` | 697 | 572 labels prefixed `WPHLOD_Landscape`, 125 `WPHLOD_LandscapeSimple`; prefixes are not a semantic allowlist |
| `StaticMesh` | 720 | Embedded meshes; 1,653,301 first-LOD triangles in aggregate; overlapping levels must not all be drawn |
| `LandscapeMeshProxyComponent` | 148 | Points to Landscape proxy meshes; example has `ProxyLOD=6` |
| `WorldPartitionRuntimeCellDataSpatialHash` | 4,524 | Spatial metadata useful to discover relevant cells |

There are **4,520 generated packages**, not a need to dump everything blindly. Runtime spatial metadata includes **144 `LandscapeGrid` entries**; inspect their package references to find native Landscape cells. Other grids include MainGrid, FoliageGrid, ExplorationGrid and HLOD grids. Do not turn all of those into terrain.

A material-name classifier finds 148 `LandscapeGrid` mesh records, with 169,203 first-LOD triangles; the other 572 records total 1,484,098. These are **measured source counts**, not a release size, pure-terrain guarantee or runtime budget.

Two local exports demonstrate that the subobject mesh path works:

| Source object | Actual GLB bytes | Triangles | Images |
| --- | ---: | ---: | ---: |
| `Persistent_Level.StaticMesh_112` | 454,916 | 7,159 | 0 |
| `Persistent_Level.StaticMesh_418` | 134,280 | 954 | 0 |

These official meshes are **reference only**. They have not been visually reviewed for arches or approved for shipping. The finest available Landscape textures, not the very coarse `ProxyLOD=6` mesh, should be the baseline for the resolution experiment.

### 3.2 Native height sample — demonstrated

Generated package `085M34SZ923WS8WSPBXC3089W` contains:

- 2 `LandscapeStreamingProxy` actors;
- 32 `LandscapeComponent` objects, 127 quads per component, one subsection;
- 32 matching collision components and 66 textures;
- `LandscapeComponent_1220` referencing `Heightmap_0`, 128×128 `PF_B8G8R8A8`, mip 0;
- sample root scale `(100,100,100)`, location `(-50800,-304800,100)` cm.

The 128×128 RGBA PNG is **32,615 bytes**. Decode raw red/green as:

```text
h16 = (R << 8) + G
localZ = (h16 - 32768) / 128
sampleWorldZCm = 100 + localZ * 100
```

Decoded codes **22,049…24,908** give local Z **−83.7421875…−61.40625**, matching the source component's `CachedLocalBox` extrema to its serialized precision. World Z is **−82.7421875…−60.40625 m**. This is a 127 m square with **1 m source spacing**, underwater; it proves usable numeric elevation on this source path, not global coverage or factory alignment.

For a real extractor: resolve each component's owner/root hierarchy, `SectionBaseX/Y`, `LandscapeSectionOffset`, subsection duplication, `HeightmapScaleBias`, texture reference and visibility masks. Missing/default serialized fields require their source defaults, not blanket assumptions. The source PNG contains data channels, not a color image: no sRGB/gamma resampling, JPEG, brightness-as-height or interpolation across missing samples.

### 3.3 Irregular formations — initial probe, superseded by the piece census

The world contains `StaticMeshActor` instances labelled `SM_DesertRock_Bridge_12`, referencing:

`/Game/FactoryGame/World/Environment/Rock/DesertRock/Mesh/SM_DesertRock_Bridge_01`

The inspected first instance uses a **Vista** material and lies beyond the playable crop. That is evidence of the asset/actor distinction, **not** proof that this instance is one of the requested playable arches. A subsequent [complete selected-grid piece census](terrain-piece-distribution.md) finds the native `Rock/Arc` family (28 referenced assets, 1,006 direct component references) and in-region bridge examples. The initial `Arch`/`WorldLOD` substring search missed the actual naming. Principal assembly, source-surface contacts and the specific branch-like examples still need review; package naming or piece count is not a physical-landform inventory.

## 4. Representation alternatives and recommendation

| Candidate | Ordinary relief | Arches / branching / overhangs | Main risk | Verdict |
| --- | --- | --- | --- | --- |
| Uniform height grid alone | Good, resolution dependent | Cannot represent multiple Z surfaces at the same XY | Fills open space, turns overhang into wall | Insufficient for requested complete scope |
| Height grid + authored landmark patches | Compact base; independent patches | Can preserve selected exterior underside, opening and branches | Selection, join and rights/authoring work | **Recommended hypothesis to test** |
| Whole exterior simplified triangle terrain | Handles all shapes if source topology does | Yes, subject to simplification | Hard semantic filtering; more authoring/data; decimated official meshes cannot simply ship | Compare if hybrid patch count/join cost becomes excessive |
| Layered height fields | Some stacked surfaces possible | Poor generality for near-vertical/branch topology | Layer matching and invented joins | Not first implementation |
| Filled voxels / one floor-to-top prism per cell | Blocky relief | Fills arch void and space under branches | Wrong topology plus interior/side cost | Reject for principal irregular forms |

Recommended conceptual shape:

```text
Cooked world (local references, never in the release)
    ├─ native Landscape channels + transforms ──> base-grid candidate crops
    └─ principal-formation inventory ──────────> authored exterior patch candidates
                         │
                 fidelity / frame / supply gates
                         │
        versioned generated terrain manifest + bounded tiles
                         │
        shared frontend terrain loader (no save bytes, no Rust binding)
                         │
         regional scene: grid surface + optional approved patches
                         │
          exact region clip + visual Z + deterministic teardown
```

A patch is **not an extra rock catalogue**. It is a scoped representation of an approved principal formation. Its acceptance record must cover: outline, opening(s), underside where visible, connection to base relief, branch count/connectivity and minimum retained thickness. No arbitrary triangle target can certify those features. If the height-field base would fill the patch's void, replace/mask the relevant base area; merely adding a mesh over a topmost height field is wrong. Blend only at surveyed terrain contacts; never interpolate across an arch opening.

## 5. How to determine the physical detail size

Three independent quantities must not be called just “size”:

1. **Base sample spacing**, in metres: relief detail retained.
2. **Maximum approximation error**, in metres plus silhouette pixels at fixed cameras: fidelity of the simplified surface.
3. **Chunk extent**, in metres: loading, clipping and lifetime granularity; not visual detail.

### 5.1 Existing sample experiment (bounded evidence)

Bilinear reconstruction from decimated native samples, explicitly retaining the 127 m endpoint:

| Spacing | Median | P95 | Maximum | Meaning |
| ---: | ---: | ---: | ---: | --- |
| 1 m | 0 m | 0 m | 0 m | Native baseline against itself |
| 2 m | 0.008 m | 0.125 m | 1.387 m | One underwater square only |
| 4 m | 0.029 m | 0.270 m | 1.187 m | One underwater square only |
| 8 m | 0.083 m | 0.558 m | 1.529 m | One underwater square only |
| 16 m | 0.259 m | 1.146 m | 2.369 m | One underwater square only |

Non-monotonic maxima are possible because the chosen anchor grids differ. This is **not a benchmark of the entire map**, triangle-rendered interpolation, normals, shoreline or an arch. It does not establish a default. It does establish a repeatable way to start measuring rather than guessing.

### 5.2 Required representative corpus before choosing

Inventory and locate at least these actual source crops with world XY bounds and source hashes:

- smooth ordinary ground / a factory base;
- broad ridge and plateau edge;
- sharp near-vertical cliff and narrow pillar;
- coast or riverbank (if water is included);
- natural arch with open space beneath;
- branch-like principal extension and underside;
- a formation crossing a prospective tile boundary;
- transition between Landscape base and a principal rock formation.

Use identical world poses, framing and untextured lighting for all candidates. For **16 / 8 / 4 / 2 / 1 m** base spacing, measure coverage, vertical error on single-valued areas, symmetric surface distance on patches, silhouette displacement and worst-case principal-feature retention. Report by crop, not only an aggregate mean; never let large flat areas hide a lost arch.

Investigate **8 m and 4 m first** as plausible base costs, retaining finer samples locally if warranted. This is a research order, not a selected default or permission for dynamic runtime LOD. Existing viewer policy has no automatic degradation. If a hybrid patch cannot preserve a principal feature, reject it or request a decision; do not call a filled arch “simplified.”

Chunk candidates: **128 / 256 / 512 m**, globally anchored in world coordinates. Compare tile count, fetch/decode overhead, edge duplication, source-cell compatibility, and actual memory against region dimensions. Candidate quality may be baked offline. Runtime topology swaps/LOD remain a separate decision.

### 5.3 Analytical cost, not an FPS claim

Current calibrated map crop spans **7,499.61216 m**. A uniform grid using `ceil(span/cell)+1` vertices per side would cost:

| Spacing | Whole-crop uint16 heights | 400 m square triangles | 2 km square triangles |
| ---: | ---: | ---: | ---: |
| 16 m | 0.42 MiB | 1,250 | 31,250 |
| 8 m | 1.68 MiB | 5,000 | 125,000 |
| 4 m | 6.71 MiB | 20,000 | 500,000 |
| 2 m | 26.84 MiB | 80,000 | 2,000,000 |
| 1 m | 107.32 MiB | 320,000 | 8,000,000 |

Excludes headers, masks, borders, compression, patches, skirts and water. Using position+normal float32[3], RGB uint8[3] and triangle indices, the 2 km/8 m mesh is ~2.34 MiB; 2 km/4 m is ~12.19 MiB and needs 32-bit indices if not split. CPU arrays, copies, decoder peaks and GPU-driver overhead are **additional**. A patch is not priced by these height-grid formulas. The 8,000 occupant cap places **no bound on terrain area**: a huge empty region can still overload it. Define a separate pre-allocation terrain budget from measurements; do not lower the occupant cap to conceal terrain cost.

## 6. Proposed integration contract (not implemented)

### Data and frame

A versioned manifest should identify game/source fingerprint, coordinate frame (world cm, XYZ/Z-up), world bounds, sample layout (vertex vs cell centre), spacing, dimensions, Z offset/scale/quantization, valid-sample mask, tile bounds and hashes. Patch entries add world bounds, authored provenance, triangle/byte counts, base replacement mask and revision. Do not embed this static dataset into `sav_core` or duplicate it per save.

Do not assume uint16 means one-centimetre accuracy: choose explicit Z origin/step from the valid range and quantify encoding error separately from XY simplification. Reserve no-data explicitly; holes are not zero height. Grid sharing uses world-coordinate anchors, edge overlap for normals and matched boundary samples. Exact polygon/triangle clipping at the isolation box must handle negative coordinates, non-cell-aligned regions and partial edge cells. No interpolated triangle should bridge a no-data hole.

The current scene is **origin-relative world metres, Z-up**, not map pixels. Convert world cm to metres and subtract `model.originM` once. The diagnostic GLB accessor coordinates match source bounds under a **Y/Z swap and cm→m**, unlike direct save XYZ; importer conventions are part of the proof. Do not apply a Blender recipe blindly to raw GLB buffers or reflect twice. Keep `geometry.rs` / `editor.js` projection constants unchanged.

### Ownership and ordering

| Existing owner / seam | Proposed responsibility |
| --- | --- |
| Source tools / `extract_all.py` | Eventually add a validated terrain stage with explicit input preflight; ordinary existing data refresh must remain usable if optional terrain inputs are absent |
| `package_game_data.py` | Explicit release allowlist/exclusion or equivalent policy before any terrain references are placed in `generated/`; current recursive packing is unsafe for research assets |
| `tools/build_site.py` | Explicitly copy only approved terrain outputs into `dist/terrain/`; it does not copy `generated/world/` today |
| New shared frontend terrain module | Validate manifest/version/dimensions/hashes/count budgets; lazy same-origin fetch only for intersecting tiles; abort/stale handling |
| `regional_viewer.js` | Start terrain work after successful occupant admission; use visit id + abort signal; late results cannot attach to another visit |
| `regional_scene.js` | Separate ground group, six-plane loaded-region clip plus visual-Z clip, per-visit ledger disposal; no occupant ids, picking ids or category-count membership |
| `sav_core`, WASM/Tauri bindings | Unchanged for static terrain; remain sole occupant authority |

Current map art is **not served as `map_highres.png`**: `build_site.py` emits a tile pyramid. Therefore “sample the already shipped map PNG” in the old study is not a current runtime integration. Prefer original schematic colors first, without new ground textures. If map coloring is later wanted, bake an approved low-resolution color table offline, or deliberately read existing map tiles; price its bytes, GPU upload and licensing separately.

### Lifecycle, clipping and failure

- Admission >8,000 still refuses before creating the scene or terrain buffers.
- Terrain is optional: missing, incompatible or over-budget terrain should leave a useful factory visit with a clear unavailable-ground reason, not crash or change occupants.
- Estimate terrain cost from manifest counts **before** buffer allocation. Keep at most the current visit's decoded CPU/GPU terrain; browser HTTP caching is not permission for an unbounded decoded scene cache.
- Load only intersecting tiles; geometry visible outside loaded XY/Z is clipped. Visual Z never fetches a larger volume or changes membership.
- Draft default follows the existing visual-Z clip. This can hide ground below elevated factories; review that explicitly in the visual gate. If geographical context needs ground outside loaded Z, obtain a scoped context-layer decision rather than secretly expanding the isolation volume or moving the rail.
- Clip terrain in the color and any future depth/picking-occlusion passes consistently. It has no selectable id. When picking is implemented, explicitly test whether terrain occludes hidden-behind-ground occupants rather than making accidental through-ground selection policy.
- Skirts only on deliberate outer presentation edges if necessary, visibly schematic; never fill an arch or render a new solid as if source geology. Cut faces are not cave/collision geometry.
- Exit, cancellation, save change, failure and context loss must dispose pending and attached terrain resources. Test re-entry races and repeated visits. Do not let decorative terrain enlarge factory camera framing unnoticed.

### Water is not a free plane

`extract_world_bounds.py` explicitly says `water.outerRing` is an **outer limit**, not a water-presence polygon. It unions volume footprints and discards topology/body heights. Filling it at −18 m can flood land and misrepresent elevated lakes. This research does not silently authorize that.

Recommendation: terrain first; water is a separate optional sublayer. If included, extract/verify actual water surface transforms or body-specific extents, holes and heights, clip them to the region and test shoreline overlap. Sea level is a sanity reference, not every body's Z. Otherwise omit water with an explicit limitation; no invented ocean.

## 7. Proof and supply gates

| Gate / risk | Required evidence before implementation/release claim |
| --- | --- |
| Native numeric source | Bounded probe passes; preserve known CLI defect. Whole-map exporter still needs per-cell coverage/error accounting. |
| Frame drift / wrong axis | Independent source component/corner landmarks at multiple XY, map projection roundtrip, known Z and source-to-scene bounds. Never shift occupants. |
| Sparse actor Z mismatch | Nodes/capsules are secondary cross-checks classified by cave, rock surface, actor offset or suspended placement. Report median/P95/worst plus classification; do not force all 608 nodes onto Landscape. |
| Principal formation missing or arch filled | Human-approved inventory and fixed-view reference/candidate comparisons; retain opening, underside and connectivity. |
| Detail size / runtime budget | Representative-corpus error/bytes report followed by incremental CPU/GPU/enter/teardown measurements with a loaded save on available browser and Tauri hardware. No analytic table is an FPS result. |
| No-data and seams | Automated fixtures: holes, shared borders, negative/non-aligned bounds, partial cells, mixed patch/base edges; no invented bridges. |
| Isolation / edit regression | Same admission identities/counts and shared Selection with terrain off/on; no generated ground in the save payload or editor operations. |
| Late asynchronous load / leak | Cancel, exit, switch save, re-enter while fetch/decode pending; old visit cannot attach; live resource counts return to baseline. |
| Distribution / accidental official-asset leak | Release manifest audit, explicit allowed files and game-derived notices; no raw world JSON, official GLB, PNG height references or ground textures in git/releases. |
| Product readability | Human review of ordinary, cliff, arch/branch and elevated-factory regions with ground off/on and Z clipping. |

**Rights are a real gate.** Existing project policy lets generated world tables use the game-data channel, while official meshes/World-LOD GLTF/ground textures stay out of git **and releases**. Sampling numbers is not a general copyright exception. A decimated, quantized or re-encoded official mesh is still game-derived mesh; renaming its vertices a table does not bypass that policy. Recommended patch route is independently authored schematic geometry using local references, with recorded provenance and an explicit supply review. If that route cannot meet the fidelity bar, report the policy conflict; do not package official HLOD geometry. See [asset-supply.md](asset-supply.md) and product `NOTICES.md`.

## 8. Work sequence and decisions still open

Research source 101 is answered by the bounded local probe. Do **not** close extraction, frame proof, viewer drawing or visual approval as a consequence.

Proposed next sequence:

1. **106 — Principal-landform inventory**: locate playable arches/branch-like formations; classify loose assets/vistas, ground contacts, source availability and exterior features. Confirm the semantic scope exception with the user.
2. **107 — Terrain fidelity and size study**: use native reference crops plus patch candidates; compare base 16/8/4/2/1 m and chunk 128/256/512 m; report measured error and analytical costs separately. Choose quality only after human comparison and runtime budget evidence.
3. **102 — Terrain dataset extraction**: after inventory/fidelity decisions, define the final generated manifest, grid/masks and approved patch supply; explicit packaging/build path and optional-input preflight. No raw official mesh redistribution.
4. **103 — Frame and fidelity proof**: full-coverage validation, independent transforms, seams and classified actor cross-checks; do not move save data to fit terrain.
5. **104 — Regional terrain integration**: after source/proof/budget/supply gates, integrate optional bounded loader/group, failure fallback, visual Z and teardown in the shared frontend. This requires a later implementation authorization.
6. **105 — Place readout**: human acceptance on actual regions, especially arch openings, branch silhouette, ground hidden by visual Z and terrain/factory scale. Not self-approved.

Before a full implementation spec/MAP/phase plan is frozen, confirm:

- principal formations can be included schematically even when their game representation is a rock asset;
- the base-grid-plus-selected-patches approach is the hypothesis to evaluate, not an already proven solution;
- exact spacing/chunk size, default visibility outside visual Z, and water remain evidence/decision gates rather than silently settled product behavior.

## Primary sources

- Product: `game_data/extract_all.py`, `game_data/extractors/extract_world_bounds.py`, `game_data/package_game_data.py`, `tools/build_site.py`, `map/static/map/regional_viewer.js`, `map/static/map/regional_scene.js`, `rust_parser/core/src/mapdata/geometry.rs`, `NOTICES.md`, current scratch contracts 42–53/89.
- Local game packages: exact object/package paths and SHA-256 fingerprints above and in [the evidence JSON](terrain-source-evidence.json). The local game revision is represented by input fingerprints, not guessed from old generated node counts.
- Existing CUE4Parse source: `CUE4Parse-Conversion/Dto/LandscapeDataAccess.cs`, `GetHeight` and `GetLocalHeight`, including raw RG decode and component texture offsets. Actual decoded sample checked against game properties.
- [Epic Landscape Technical Guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/landscape-technical-guide-in-unreal-engine): conceptual component/subsection/height precision reference; project transforms are read from the game, not assumed from the guide.
- [moritz-h MapLODReader.cpp, pinned commit](https://github.com/moritz-h/satisfactory-3d-map/blob/6bda73c9bffd1b93c31a794721f8b900391b2c34/map/src/MapWindow/World/MapLODReader.cpp): reads `Persistent_Level`, WorldPartitionHLOD, InstanceComponents, embedded meshes and separate water actors. Confirms this source route; not code copied into this project.
- [Tunefish terrain renderer, pinned commit](https://github.com/Tunefish92/SatisfactoryMapRenderer/blob/51bc5e3ddb7605f4ca7fbb228965e1bbb17e5df0/src/SatisfactoryMapRenderer/Assets/viewer/terrain.js): packed RG height decode and height-field rendering; not proof of arch topology. [Game-data notice](https://github.com/Tunefish92/SatisfactoryMapRenderer/blob/51bc5e3ddb7605f4ca7fbb228965e1bbb17e5df0/gamedata/README.md) excludes game-derived data from that repository's code license.

External source retrieval used read-only GitHub HTTP APIs/raw files after the configured web-fetch tool failed. No peer game data or code was vendored; source snapshots used for reading stay in the temporary diagnostics folder.
