# Terrain study: elevation sources and a surface height field

> Historical first survey. The follow-up user scope includes principal arches and branch-like extensions, which a single height field cannot represent. [Current source investigation and integration definition](terrain-integration-definition.md) demonstrates local native height data, distinguishes principal exterior patches, and corrects this note's water, sparse-Z calibration, release-packaging and runtime-map-image assumptions. Retain this survey as history; do not use it alone as the implementation contract.

Survey date: 2026-12-02. Ticket: [Terrain study](../issues/29-simplified-map.md). Representation clarified the same day: **surface only**, not a filled stack of cubes.

This note answers the ticket question: which elevation sources are plausible, how faithful they are, what rights and extract size they carry, and what it costs to share the factory coordinate frame. It also judges high-resolution aerial imagery, without treating it as a mesh. The draw is a **height-field surface** in the same world frame as the factory, so a 100 m mountain is vertices (or one prism) at 100 m, not 100 real 1 m cubes. That is what makes the attached screenshot’s “knowing where you are” possible.

Fact, not a veto: the factory viewer already reads relative Z without ground. Missing ground hides geographic context. A switch on the draw is a technical control (run with or without the surface), not a product exclusion.

## Gist

Today’s generated world tables have **no height field**. They have sparse Z (resource nodes, crash sites, spawners), 2D cave footprints with a z-range, a water outer ring, and a damage perimeter with floor/ceiling altitudes. That is enough to **calibrate** a surface, not to **build** one.

A practicable path for this app is:

1. Extract a compact **height grid** (numbers, not a Landscape mesh) from the cooked world, into `game_data/generated/` — same rights channel as `resourcePurity.json` and `map_highres.png` (not git; yes `game_data.zip`).
2. At regional enter, clip that grid to the isolation XY and build **one surface**: a height-field mesh (or one extruded prism per cell from a floor up to Z). Keep only the top layer. A 100 m hill is one height, not 100 stacked cubes.
3. Color from an original palette or by sampling the already-shipped `map_highres.png`. Ground is **outside the 8,000 occupant cap**, with a switch.

That surface, posed in the same centimetres as the save, is what turns “this factory is on the Grass Fields coast” into a place you can see. Official Landscape meshes, World-LOD glTF, and ground textures stay bucket C and do not enter git or releases; the **heights** still come from that Landscape.

Aerial imagery is **color, not elevation**. `map_highres.png` cannot become terrain by itself.

## What this checkout already has

Sources: `game_data/README.md`, `game_data/extractors/extract_{collectables,world_bounds,caves,map_image}.py`, `CONTRIBUTING.md`, generated `world/` on this machine, `geometry.rs`, `editor.js`.

| Datum | Source | Units | What it is | What it is not |
| --- | --- | --- | --- | --- |
| Resource node XYZ | `resourcePurity.json` from `BP_ResourceNode_C` / fracking / geyser actors in `GameLevel01` | world cm | 608 points. Z range **−142 m … +465 m**, median +24 m; 92 below −18 m; one above +400 m | A surface |
| Crash-site XYZ | `crashSites.json` (`BP_DropPod_C`) | world cm | 118 posed points | A surface |
| Creature spawners | `creatureSpawners.json` | world cm | Sparse fauna anchors | A surface |
| Caves | `caves.json` | world cm | 84 systems; 82 have `zRange` spanning **−172 m … +239 m**; 2D outer rings on a 4 m raster | Rock hulls or a height field |
| Playable XY | `worldBounds.json` perimeter polygon | world cm | 7.92 km × 7.05 km (X −3414…+4501 m, Y −3700…+3349 m) | Landscape vertices |
| Vertical damage | same, `ceilingZ` / `floorZ` | world cm | **+2000 m / −244 m** | Ground |
| Swimmable water | 270 `FGWaterVolume` → outer ring + `extentBbox` | world cm | 49 bodies; extractor-valid water. Visual ocean planes are tens of km and are **not** water | A coast mesh. A volume footprint covers shoreline and some land |
| In-game map image | `extract_map_image.py` fuses 4 `Map_X-Y.png` tiles → `map_highres.png` 8192² | map pixels | The game’s own map UI texture. Already on the 2D map via `game_data.zip` | Height. Not a mesh |

`extract_all.py` already walks `FactoryGame/Map/GameLevel01` as JSON package properties. It does **not** export Landscape height, World LOD, or ground textures. `copy_icons.py` is allowed to discard the rest of the dump after the icon PNGs are copied.

No file under `game_data/` or the parser mentions `Landscape`. A local FModel dump was not on this machine (`SatisExtract` path from `extract_all.py` is another user). Whether `GameLevel01` JSON already contains `LandscapeProxy` / heightmap texture refs is **unverified here**. That is the first job of a later extractor, not a reason to invent heights from nodes.

## Coordinate frame (already shared)

The regional viewer is already in **save-native world meters, Z-up**. The 2D map is `map_highres.png` pixels. The inverse is exact:

- `geometry.rs`: `WORLD_TO_PIXEL_SCALE = 22.887`, offsets `(18282.5, 20480.0)`, descale 20, crop, `MAP_SIZE = 8192`, `world_z_to_meters = z_cm / 100`.
- `editor.js` `mapPxToWorldXY` / `worldToMapPx` mirror that. `CM_PER_PIXEL ≈ 91.55` → **≈ 0.916 m per map pixel**. The 8192 crop is **≈ 7.50 km** on a side.

Wiki “−3246…4253 m × −3750…3750 m” is a **different** crop. A heightmap aligned to wiki extents, or to an 8192 texture that is *not* the sliced map UI, will drift from foundations unless it is reprojected through the same constants.

Proof that a new grid shares this frame: sample the grid at each of the 608 resource-node XY and compare Z to the cooked node Z. Median error in meters is the honesty number. Do not declare a frame match from a README.

Sea level in community docs is about **Z = −18 m**; the highest sampled node here is **+465 m**, matching the wiki Rocky Desert uranium pillar (~470 m). Damage floor **−244 m** matches the wiki underground limit. Those are checks, not a heightmap.

## Alternatives (elevation)

Judged for: faithfulness, rights, extract size, frame cost. Bucket letters follow [asset-supply.md](asset-supply.md).

### 1. Sparse samples we already ship — not a surface

608 nodes over ~47 km² is one sample per ~0.08 km². Interpolation would invent ridges, flatten cliffs, and put water through hills. Use as a **calibration set only**.

### 2. New height grid from Landscape / World LOD — practicable (recommended source)

The cooked world has a Landscape. Unreal stores it as a 16-bit heightmap: values 0…65535 map to a Z range of 512 engine units at scale 100, then multiplied by the Landscape actor’s Z scale, with mid-grey at the actor location ([Landscape Technical Guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/landscape-technical-guide-in-unreal-engine)). Satisfactory’s actual Z scale/location must be read from the cooked actor, not assumed.

How peers get it:

- FICSIT [Extract Game Files](https://docs.ficsit.app/satisfactory-modding/latest/Development/ExtractGameFiles.html): FModel + `FactoryGame.usmap` / `CustomVersions.json`. Redistribution of extracted assets is not allowed without permission.
- [moritz-h/satisfactory-3d-map](https://github.com/moritz-h/satisfactory-3d-map) v0.10/v0.11: **World LOD parsing, rendering, and glTF export** (source-build / feature-flag in 0.10; game-file textures/meshes and water planes in 0.11). GPLv3. Ideas, not a code drop (already a landmine on [3d-fork-options.md](3d-fork-options.md)).
- [Tunefish92/SatisfactoryMapRenderer](https://github.com/Tunefish92/SatisfactoryMapRenderer): 3D view is “the game’s height data as a landscape” plus **official meshes and ground textures**, bundled in the Docker image. That distribution choice is the opposite of this repo’s. Their README is the existence proof that a height field can be extracted and lined up with save poses; it is not a supply we can copy.

**This repo’s legal shape of that source:** sample the Landscape or World-LOD mesh onto a grid of **uint16 (or float32) heights in world centimeters**, write `game_data/generated/world/worldHeight.bin` (or `.json`) plus a header `{originCm, cellCm, width, height, z0, zScale}`. That is the same class of artifact as `resourcePurity.json`: game-derived **numbers**, gitignored, packable in `game_data.zip`. Do **not** pack the glTF, the Landscape mesh, or ground textures.

Suggested grid: **1024² uint16 ≈ 2 MB** (~7.3 m/cell over the 7.5 km map crop) or **2048² ≈ 8 MB** (~3.7 m/cell). 8192² uint16 = 128 MB is the whole map image again; refuse that for wasm convenience.

**Unverified on this machine:** that the existing GameLevel01 JSON dump already contains height. If it does not, the extractor needs one extra FModel step (Landscape height textures, or World-LOD mesh then sample). Record that in the extractor header the same way `extract_world_bounds.py` documents its dump needles.

### 3. Filled voxel volume — not the draw

Stacking real cubes to fill a mountain (100 m → 100 cubes of 1 m) is the wrong geometry. It multiplies instances by height, stores interior that the camera never sees, and is not how the attached screenshot is built. Do not extract or instance a solid Minecraft lattice.

### 4. Surface height field from that grid — the draw (recommended)

Keep **only the top layer**. Each XY cell contributes its cooked Z, once.

Two equivalent meshes, same numbers:

| Mesh | What the GPU holds | Solid-body look |
| --- | --- | --- |
| **Height-field surface** (grid of vertices, two triangles per cell) | One Z per cell. A 100 m mountain is vertices at 100 m. | This *is* the attached screenshot / Tunefish landscape. From the side, add a **skirt** at the isolation clip so you do not see under the sheet. |
| **One prism per cell** (floor → surface Z) | Still one piece per cell, height = the mountain, not N stacked cubes. | Faces on the sides read as a solid. Greedy-merge neighbours of equal Z. |

XY cell size is a quality knob, not a stack of cubes: ~7.3 m at 1024² over the map crop, ~3.7 m at 2048², or 8 m to sit on the foundation grid. **Z stays the real height** from the Landscape, so a miner on a 465 m pillar sits on a 465 m surface, not on a 58-cube tower.

Clip to the isolation rectangle. Vertex counts for a surface (two triangles per cell):

| Isolation XY | ~8 m cells | Tris (surface) |
| ---: | ---: | ---: |
| 56 m | ~7 × 7 | ~100 |
| 200 m | 25 × 25 | ~1,250 |
| 400 m | 50 × 50 | ~5,000 |
| 2 km | 250 × 250 | ~125,000 |

A regional surface is cheap next to 8,000 occupants. Whole-map 1024² is ~2 M triangles if drawn unclipped; clip or chunk it. [Cost probe](scene-budget.md) measured instanced boxes, not a single indexed terrain buffer — a clipped height field is the lighter of the two.

Color, in order of legality:

1. Original schematic palette by coarse biome / height band (bucket B, AGPL).
2. Sample `map_highres.png` at the cell’s map pixel (already in `dist/` for 2D; no new extract). This is how the screenshot’s ground reads as snow / grass / coast without shipping Landscape textures.

Water: a single plane clipped to the existing `water.outerRing`, at ~−18 m, **labeled as the extractor-valid water table**, not the visual ocean. Caves: today’s 2D rings / optional hole; `caves.json` is not a 3D void.

Faithfulness: the surface follows cooked Z, so you know *where* the factory sits. Overhangs and separate rocks do not exist on a height field (Tunefish already notes rocks are separate objects). Quantizing XY makes stairs on cliffs; a finer grid looks closer to the screenshot. That is a knob, not a second extract.

### 5. Aerial imagery as a mesh — not elevation

Judged explicitly, as the ticket asked.

| Image | What it is | Elevation? | Rights | Size | Frame |
| --- | --- | --- | --- | --- | --- |
| `map_highres.png` | In-game map UI, fused 4 tiles | **No.** RGB. Shading is baked art, not a DEM | Coffee Stain; already gitignored; already in `game_data.zip` and `dist/` | 8192² | **This app’s crop** — the only image already in the factory frame |
| Community 8192 “terrain maps” (e.g. r/SatisfactoryGame 2026-10 FModel extracts) | Top-down color / biome masks / slope overlays | Slope/HDR *hints*, not a documented heightmap. Comments asked for a heightmap | Redistributing the extract is the FICSIT prohibition | 8192² PNG each | Unknown until reprojected |
| FICSIT Atlas renders | Photoreal top-down, 48k…387k px | No | Third-party; attribution required; not Coffee Stain’s license to us | 319 MB–17 GB tiles | Their render, not `geometry.rs` |
| In-game screenshot / drone photo | Color | No | Coffee Stain | — | Camera, not map |

Photoreal 3D is out of this destination (`map.md` Out of scope; `assets/03`). Draping `map_highres` onto the surface is a **color** trick, not a source of Z. Do not treat a shaded PNG as a heightmap without a documented 16-bit DEM and a node-Z proof.

### 6. Reconstruct Z from the 2D map’s shading — refuse

The sliced map is an authored illustration. Inferring meters from pixel brightness would invent geography and present it as the world. That violates the honesty rule already used for unknown sizes ([Reserve volumes](../issues/50-reserve-volumes.md)).

## Rights (do not ship a Landscape)

[Asset supply](asset-supply.md) already classifies Coffee Stain meshes, textures, glTF, uasset, and “map art as terrain” as **bucket C**. FICSIT [Reuse Game Files](https://docs.ficsit.app/satisfactory-modding/latest/Development/ReuseGameFiles.html) is a **mod placeholder** trick against the running game; this app is a browser/Tauri map with no in-game asset registry. [NOTICES.md](../../../NOTICES.md): game-derived tables, icons, and the map image belong to Coffee Stain, are not in git, and ride in `game_data.zip` as a convenience for people who already own the game.

| Artifact | Git | `game_data.zip` | `dist/` / hosted | Notes |
| --- | --- | --- | --- | --- |
| Height grid of numbers (cm) | no | yes, with world tables | fetched like other generated JSON | Same channel as `worldBounds.json` |
| JS that instances 8 m boxes | yes (AGPL) | n/a | yes, as code | Bucket A |
| Original biome/height colors | yes | n/a | yes | Bucket B |
| Sampling `map_highres.png` for surface color | no new file | already there | already there | Not a new extract |
| Landscape mesh, World-LOD glTF, ground textures, official rocks | **no** | **no** | **no** | Bucket C. Tunefish’s bundle is not a precedent for this repo |

## Cost to share the factory frame

The frame is already shared. Ground does not need a second projection if the extractor writes **world cm** and the viewer uses the same `project_xy` / `mapPxToWorldXY` already used for occupants.

Work that *does* cost:

1. **Extractor** — find Landscape/World-LOD in the dump; sample; write the grid; self-check against 608 node Z and the perimeter polygon. One new script next to `extract_world_bounds.py`, wired into `extract_all.py`.
2. **Pack size** — 2–8 MB on top of today’s world tables. Refuse 128 MB.
3. **Viewer** — clip the height field to isolation XY; build the surface (skirt at the clip); teardown with the visit; a switch; **not** counted in admission. The 8,000 cap stays occupants.
4. **Honesty** — label it schematic ground. Do not use it for collision, paste clearance, or “will this miner sit on the rock.”

The attached screenshot is this surface in the factory’s centimetres: hills at real Z, water at the water table, factory boxes on top. Isolation-clipped, it is a small indexed mesh. Whole-map needs the same grid, chunked. Photoreal Landscape textures remain a rights problem, not a “heights cannot exist” problem.

## How (product entry is not this note)

| Step | Choice |
| --- | --- |
| Source | **Yes, after a new height-grid extract.** Not from today’s tables. Not from aerial RGB. |
| Draw | **Surface height field** (top layer only). One Z per cell. Not a stack of cubes. |
| Do not ship as art | Official Landscape mesh, World-LOD glTF, ground textures, photoreal Atlas drapes |
| Frame | World cm already used by the regional extract. Prove with node-Z residuals so a 465 m node sits on a 465 m surface |
| Whole-map scale | Same grid, clipped or chunked |

The build path is branch [Surface ground](../issues/99-voxel-ground.md): [Height source probe](../issues/101-height-source-probe.md) → extract → frame proof → regional surface → place readout. Whether that work enters the product is Anto’s.

## Sources

- This repo: `game_data/extractors/extract_{world_bounds,caves,collectables,map_image}.py`, `extract_all.py`, `geometry.rs`, `editor.js`, generated `world/{resourcePurity,caves,worldBounds,crashSites}.json` (this machine, 2026-12-02), [asset-supply.md](asset-supply.md), [scene-budget.md](scene-budget.md), [NOTICES.md](../../../NOTICES.md).
- FICSIT: [Extract Game Files](https://docs.ficsit.app/satisfactory-modding/latest/Development/ExtractGameFiles.html), [Reuse Game Files](https://docs.ficsit.app/satisfactory-modding/latest/Development/ReuseGameFiles.html).
- Epic: [Landscape Technical Guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/landscape-technical-guide-in-unreal-engine) (16-bit height, ±256 units × Z scale).
- Wiki: [World](https://satisfactory.wiki.gg/wiki/World) (size, sea −18 m, peak ~470 m, damage −244 / +1997 m, cm internally).
- Peers: [moritz-h/satisfactory-3d-map](https://github.com/moritz-h/satisfactory-3d-map) releases 0.10–0.11 (World LOD / water planes); [Tunefish92/SatisfactoryMapRenderer](https://github.com/Tunefish92/SatisfactoryMapRenderer) README (height data as landscape; official textures bundled — not our supply).
