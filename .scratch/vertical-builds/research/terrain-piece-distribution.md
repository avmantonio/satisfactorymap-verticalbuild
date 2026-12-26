# How the world is split into terrain pieces

Status: completed **properties and bounding-box census for the declared source scope**; not reconstructed terrain, solid-volume analysis or visual approval. Continuation of [106 — Principal-landform inventory](../issues/106-principal-landform-inventory.md).

The user asked whether main formations are large rock assets, whether size could identify them, and whether the distribution into pieces/volumes had actually been scanned. The earlier work was only a bounded source probe. This follow-up performs a substantially broader scan and distinguishes source pieces from physical landforms.

## 1. Scope and evidence

Inputs use the same local installed game and existing Cue4Parse-MCP **1.2.0**, without installing or modifying an extractor. The parent `Persistent_Level` properties are unchanged from the earlier probe (hash in the evidence). Only properties/bounds were read; **no additional mesh or texture geometry was exported by this census**.

The complete persistent index describes 4,524 spatial metadata records and 4,520 streaming-package references. This scan selected **every existing package referenced in MainGrid and LandscapeGrid, at all hierarchy levels**, without a size or playable-boundary selection filter:

| Source grid | Metadata entries | Existing referenced packages read | Status |
| --- | ---: | ---: | --- |
| MainGrid | 2,209 | **2,208** | All referenced packages read |
| LandscapeGrid | 144 | **143** | All referenced packages read |
| Other grids | 2,171 | 0 | Deliberately outside scope |
| Total scanned | — | **2,351** | 2,351 successes, no export failures |

Two spatial metadata entries, one per selected grid, have no corresponding `PackageNameToLoad` reference; they were recorded explicitly rather than fabricated as files. FoliageGrid, ExplorationGrid, ExplorationGridFar and HLOD-grid packages were not included. The persistent package itself already exposes its embedded HLOD/proxy metadata. Therefore this is **not a census of every actor/instance in every game grid**.

The scan wrote **306,996,416 bytes (~292.77 MiB)** of raw properties outside the repo. These are diagnostics, not the prospective release size. They remain under `%LOCALAPPDATA%/Temp/satisfactory-terrain-research/piece-scan-v3/`, not under recursively packaged `generated/`.

Durable evidence:

- [terrain-piece-evidence.json](terrain-piece-evidence.json): hashes, counts, bounding-box sensitivity and selected examples; no official mesh/texture.
- [terrain-piece-audit.py](../prototype/terrain-piece-audit.py): repeatable offline audit of the retained raw scan, asset bounds and perimeter table. Checks cell/asset hashes before analysis and refuses to overwrite evidence.

### Important discovery/pagination correction

CLI `ls` returned only **500 names** although `totalAssets` was **4,520**. A first expanded pass consequently covered only 249 selected-grid packages. That is not presented as complete. The final run derives the full package set from `WorldPartitionLevelStreamingDynamic.Properties.PackageNameToLoad` in the **untruncated persistent export**, then cross-references every selected-grid metadata record. It reads 2,351 packages successfully. Do not use a truncated folder listing to certify source coverage.

## 2. The world is not one terrain mesh

Observed structure:

```text
Persistent world and streaming spatial index
    |
    +-- LandscapeGrid: base height-field components and their transforms
    |
    +-- MainGrid: placed world actors/components
    |       +-- FGCliffActor: explicit cliff actors
    |       +-- StaticMeshActor: cliff parts, arcs, desert rocks, rubble, etc.
    |       +-- other actors: destructible trees, resource deposits, water/effects...
    |
    +-- other runtime grids: foliage, exploration, HLOD...
    |
    +-- embedded HLOD/proxy representations: already merged/coarsened views
```

**A grid cell is a streaming container, not a geological body. An actor is a placed object, not necessarily a complete mountain. A mesh asset is reusable geometry, not a unique world instance. A bounding box is not material volume.**

The MainGrid scan includes **1,862 level-0 packages and 346 higher-level packages**. Large/spanning objects can live in higher-level cells. Scanning only the smallest spatial cells would bias discovery against the very large formations under investigation. Full counts by hierarchy are in the evidence.

## 3. Native base terrain

The selected LandscapeGrid packages contain:

- **149 `LandscapeStreamingProxy` actors**;
- **2,289 `LandscapeComponent` records**;
- **2,289 matching Landscape collision components**;
- **5,462 texture records**, which include more than height textures.

The earlier 1 m/native-height decode remains a proof for one sample, not a claim that all textures have been decoded. Component count is not a region/mountain count and the source can contain visibility holes or terrain supplied by separate meshes. Do not infer full continuous coverage or a valid rendered DEM merely from these counts.

The earlier persistent-package census also found **697 HLOD actors**, **148 Landscape mesh proxy components** and **720 embedded meshes**. Those representations overlap source terrain and each other; they must not be naively added to the detailed pieces or counted as new geography.

## 4. Main masses really are built with rock assets

Observed across the **2,351 scanned packages**, not inferred from names in a search result:

| Source record | Count | Interpretation |
| --- | ---: | --- |
| `FGCliffActor` | **7,069** | Explicit game cliff actor class |
| `StaticMeshActor` | **15,331** | Includes terrain parts and non-terrain objects; not all mountains |
| `StaticMeshComponent` | **29,208** | Components, not additional actors |
| `SplineMeshComponent` | 1,414 | Needs deformation-aware treatment if included |
| `InstancedStaticMeshComponent` | 1,136 | Component count, not number of placed instances |
| `HierarchicalInstancedStaticMeshComponent` | 2 | Other grids may contain many more |

Do not add actors and their mesh components together as an object total. An `FGCliffActor` can expose both `mStaticMesh` and a `CliffMesh` component pointing at the same asset: these are two references to one representation, not two cliffs.

Direct `StaticMeshComponent` references, grouped by source asset path:

| Asset family | Referencing components |
| --- | ---: |
| `Rock/Cliff` | **12,268** |
| `Rock/DesertRock` | **5,813** |
| `Rock/Rubble` | 1,471 |
| `Rock/Arc` | **1,006** |
| `Caves` | 914 |
| `Foliage/Trees` | 455 |
| `Foliage/Coral` | 292 |
| `Rock/CaveFloor` | 90 |

The remainder and exact skipped-reference accounting are in the evidence. Family assignment is a discovery aid, **not a final include/exclude rule**. There are **226 unique directly referenced mesh packages** with retrieved source bounds. Sharing a mesh heavily is normal; geometry can be simplified/authored once per eligible family and placed repeatedly rather than authored separately per reference.

### Actual irregular-family references

The native family is named **`Rock/Arc`**, not `Arch`, explaining the earlier failed name search. It contains **28 distinct referenced assets**, including `ArcLarge_*`, `ArcMedium_*`, `ArcSmall_*`, `ArcCrooked_*`, `ArcStump_*`, `Arc_Center`, broken and merged variants. Together they account for 1,006 direct references in this scan.

Additional direct references include:

- **226** to `SM_DesertRock_Bridge_01`;
- **87** to `Foliage/Coral/PlateauShell/PlateauShell`;
- **89** to `Foliage/Coral/CoralTree/SM_CoralTree_02`.

These are **piece/reference counts**, not 1,006 distinct complete arches or 226 separate bridges. Some assets are structural pieces/caps/stumps or scenery. The coral entries are candidates for investigating branch-like geography, **not identification of the user's specific formation or approval to include them**. Large formations may be assembled from multiple pieces in different cells. The matching process still needs source views/geometry and human review.

## 5. Measured sizes: why a single cutoff fails

The audit retrieved properties/bounds for **226 referenced mesh packages**, then applied native root-component rotation, translation and nonuniform/negative scale to source bounds:

- **23,347 root-component boxes measured**;
- 1,770 attached components deferred because their transforms require composition;
- 4,088 components have no direct serialized mesh reference (template/default resolution remains work);
- 3 use bounds with an omitted serialized origin; excluded from this explicit-bounds calculation.

Together those categories account for the 29,208 static mesh components. Spline-deformed and instanced placements are not priced as root boxes. No silent identity transform is used to bypass an explicit parent.

Physical size proxy is the largest side of the **scaled local source box** (rotation independent). World AABBs are used for broadphase overlap with the existing generated playable perimeter. That overlap is conservative: a huge background object's box may overlap the playable polygon even if its actual surface does not. Boundary-table/game-source revision parity is also not certified. These boxes are candidate measurements, not exact playable geometry.

### Size-only sensitivity

Among measured root boxes whose world AABB overlaps the perimeter:

| Family | Measured references | Retained by max scaled side ≥32 m | Retained by ≥50 m | Retained by ≥100 m |
| --- | ---: | ---: | ---: | ---: |
| `Rock/Arc` | 995 | 516 | **356** | 162 |
| `Foliage/Trees` | 455 | 367 | **332** | 133 |
| `Caves` | 914 | 265 | **142** | 31 |
| `Rock/Rubble` | 1,471 | 151 | 6 | 0 |
| `Rock/Cliff` | 12,233 | 8,732 | 6,330 | 1,910 |

A 50 m cutoff drops **639/995 Arc-family references** while still admitting **332 tree references and 142 cave references**. This does not mean every dropped Arc reference is essential, but it decisively shows that size is not a semantic classifier for the requested outcome.

Concrete objects in the original spatial sample had approximate **world AABB** extents:

| Source piece | World AABB sides, approx. | Lesson |
| --- | --- | --- |
| `ArcLarge_03` | 50.6 × 42.8 × 53.0 m | A recognizable arch candidate is a rock asset |
| `ArcCrooked_03` example | 11.5 × 27.1 × 25.9 m | Some arch pieces are below a 50 m cutoff |
| `SM_DesertRock_Bridge_01` example | 51.6 × 82.4 × 14.1 m | Long/thin bridge: volume-only ranking can also mislead |
| `SM_BalloonTree_01`, destructible example | 29.3 × 29.4 × 139.3 m | A very tall asset is not necessarily terrain |
| `PlateauShell` example | 60.3 × 38.0 × 18.4 m | Potential geographic piece stored under Foliage, requiring review |

Those sample examples are for explanation, distinct from the full-census scaled-local-box threshold metric. Exact recorded examples/hashes and full-census range examples are retained in the diagnostic evidence.

## 6. Proposed selection procedure

**Do not choose a universal size cutoff. Use semantics first, measurements second, assemblies and visual proof last.**

1. **Build a placement inventory.** Record source grid/cell, actor/component identity, asset and resolved transform. Deduplicate actor/component aliases and HLOD/source duplication. Compose attached transforms and resolve templates before claiming complete placement coverage.
2. **Separate known roles.** Give `FGCliffActor`, cliff/arc/bridge families high candidate priority. Remove resource actors, effects and ordinary destructible foliage from the ground candidate stream. Cave interior is outside scope. Keep ambiguous fixed coral/bone/plateau forms in a review queue; do not blanket-drop everything under `Foliage/` or blanket-accept everything under `Rock/`.
3. **Filter by actual location and visibility.** Use world-space bounds after scale/rotation for an initial playable/region overlap, then inspect source surface contacts and Vista/background evidence. Do not rely on raw asset-local dimensions or actor centre alone. Large off-map boxes are a known false positive.
4. **Measure size within each family.** Track dimensions, footprint, height above the base, elongation and spatial prominence. Evaluate several thresholds and retention curves against labelled examples. A small cap or segment connected to a principal mass is not disposable merely because it is below threshold.
5. **Assemble principal formations across cells.** Start with a spatial broadphase neighbour graph, then verify contacts against source surface geometry, grouping/name clues and fixed views. AABB intersection is not proof of physical connection. Avoid merging overlapping boxes into one continent or breaking a large body at streaming boundaries. Maintain a part→principal-formation relationship.
6. **Decide representation from each formation's topology.** Ordinary single-valued exterior relief can use the height base. A real exposed underside, arch opening or separated elevated branch needs an exterior schematic representation. Height projection alone cannot distinguish solid rock from the open air underneath. Classify using local references, base contacts, exposed surfaces and multiple views, not just asset names.
7. **Apply the fidelity study to the selected principal forms.** Compare base spacing and exterior candidates by error/silhouette/void retention. Prefer reusable independently authored schematic family shapes/parameters when they meet the bar. An extracted/decimated official mesh is still not an authorized release supply.

Candidate labels should be `principal`, `secondary`, `excluded` and `needs-review`, each with a reason. Numerical cutoffs only propose candidates; they do not silently authorize omission of a principal arch, inclusion of trees/caves, or official-mesh redistribution.

## 7. Consequence for the architecture draft

The earlier hypothesis “height base plus a few exceptional patches” must not be assumed cheap merely because height grids are cheap. We now observe **thousands of cliff references and a large Arc family**. Separate mesh geography is not demonstrably a rare exception.

The next comparison should therefore be between:

- **base Landscape plus selected, reusable schematic exterior families/assemblies**, with verified joins and exclusions; and
- **a simplified exterior representation of the selected principal masses**, if a fragmented base/patch approach becomes harder or less faithful.

Neither option may ship the official HLOD/rock mesh. The existing authored-geometry/supply gate still applies. Do not freeze the global grid+patch design or whole-map 8 m resolution from the bounded native-height sample. Resolution, topology and data rights are different decisions.

## 8. What remains unproven

- Which exact playable formations the user wants to recognize, including branch-like examples.
- Mesh-surface connectivity/contact and exterior-vs-interior classification.
- True solid volumes, boolean unions, cave/arch void geometry, terrain coverage and visible silhouettes.
- Template/attachment/spline/instancing cases not covered by the root-box metric.
- Principal formations in other grids and save-dependent destruction, if such forms are later included.
- Final physical detail size, family simplification, release bytes and runtime budget.

Thus **106 stays in progress**, not resolved merely because the broad source scan succeeded.

## 9. Reproduction and checks

The acquisition pass uses the existing stdio client to call `export_json` sequentially for each fully indexed package:

```json
{"game":"satisfactory","path":"FactoryGame/Content/FactoryGame/Map/GameLevel01/Persistent_Level/_Generated_/<cell>","outDir":"<external diagnostics>/raw-cells"}
```

It has an explicit 512 MiB raw-data/480 s collection budget and records completion/errors, every cell hash, classes and source scope in the external progress/selection files. The final run completed at ~293 MiB. Raw mesh-asset properties for bounds are separate external files. Do not copy the extractor configuration into reports. The reused Python transport helper is present locally, not a guaranteed tracked dependency; the owning API operation is documented above.

Run the portable offline audit on retained diagnostics:

```text
python .scratch/vertical-builds/prototype/terrain-piece-audit.py \
  --persistent <Persistent_Level.json> --scan-dir <piece-scan-v3> \
  --perimeter <worldBounds.json> --report <new-report.json>
```

Checks executed: cell and asset SHA-256 verification; complete-scope/error accounting; root-box measurement accounting; known 90° yaw with negative/nonuniform scale; perimeter overlap including enclosing, crossing, outside and boundary-touch cases; configured Ruff diagnostics. These do not replace visual/source-geometry review. No product tests or browser rendering were claimed for this read-only investigation.
