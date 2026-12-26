# Replaceable buildable models

Each buildable has its own JavaScript module exporting `make(parts)`. Replace
that function to update a model without changing scene transport or filters.
`registry.js` maps exact class names to these modules and compiles geometry
once per material. `primitives.js` supplies the shared construction helpers.

- `smelter.js`, `constructor.js`, `storage.js`: the detailed original study
  from `.scratch/vertical-builds/prototype/model-language-pilot/pilot.js` in
  the sibling scratch checkout. Prototype scene placements are excluded.
- Remaining models: `verticalbuild-catalogo-3d.zip`, `forms.js` and
  `additional-forms.js`. These are authored studies, not extracted game meshes.
- `belt.js` sweeps a tier-specific conveyor section along each saved regional fragment.
  The synthetic demonstration route is excluded.
- `railway.js` sweeps a simplified `SM_TrainTrack_02` LOD0 cross-section (5.66 m wide,
  1.352 m tall, base flush at local Z=0, outer power rails with 6 m brackets) along
  saved `Build_RailroadTrack_C` and `Build_RailroadTrackIntegrated_C` cubic Hermite
  fragments, and exports an extensible straight segment (`make`, default 12 m) for the
  catalogue and asset preview.
- `glb.js` + `deliveries.js`: approved GLB deliveries transferred into this
  directory by the separate study step `tools/regional_deliveries.py` and
  versioned with the viewer; the normal build copies them as statics. The
  procedural form above remains the fallback when a file cannot load. See
  `docs/regional-glb-models.md` for the catalogue and promotion steps.
- `lift.js`: Mk1–Mk6 share fixed-size heads and a variable shaft, from
  exposed guides to a sealed Mk6. Each mouth faces its own local +X (belt
  tangent away from the joint). The second head uses actor-local
  `mTopTransform` translation and yaw, including for descending lifts.
  Tier and transform distinguish cached geometry and instance batches.
  Missing transforms keep the uncertainty marker.

Static studies use Y-up metres. `modelParts` maps their authored coordinates to
Z-up actor-local metres and does **not** fit them to a classified envelope.
`regional_scene.js` applies actor translation, rotation and signed/nonuniform
scale once to the model; a separate reserve matrix uses the decoded extent and
offset. Both remain independently drawable, including for named-box models.
Changing or removing a model cannot change admission, bounds, uncertainty,
path fragments or visual-Z policy. A named foundation's 1/2/4 m height is an
explicit class mapping backed by wiki dimensions, not a fit to the reserve.
FICSIT has a distinct framed/corrugated low-detail form; smooth, concrete,
asphalt and metal finishes retain simpler slab forms. The default anchor is zero. Explicit `anchorM` offsets in
`registry.js` apply after axis conversion and before actor rotation and scale.
Inline fittings and belt openings use local Z=0. Saved pipe endpoints put
the water extractor outlet at +2.40 m and the fluid buffer ports at +1.75 m.
For adjustable pipeline supports, `mHeight` reaches the centre of the head,
so the upper half extends above the reserve. These are visual corrections
only. Catalogue shapes and horizontal port distances remain approximate.

Conveyor belts use the saved Z as the carrying surface. Regional membership
samples cubic Hermite bends from outgoing and incoming tangents before clipping.
Straight spans and spans without usable tangents retain their chords. Other
path families keep their existing sampling. Each disjoint fragment fits whole
2 m repeats by arc length. Cuts under 1.5 m use the centre of a single tile.
A chevron points from ConveyorAny0 to ConveyorAny1
and conveys orientation even when production is stopped.

| LOD0 section (m) | Width | Below bed | Above bed | Distinguishing features |
| --- | ---: | ---: | ---: | --- |
| Mk1 | 1.782 | .182 | .096 | Straight slats, short side lights |
| Mk2 | 1.788 | .182 | .163 | Offset seams, raised rim |
| Mk3 | 1.794 | .214 | .275 | Upper rail and longer lights |
| Mk4 | 1.982 | .578 | .297 | Deep chassis and studded plates |
| Mk5 | 1.978 | .578 | .425 | Raised guide and diagonal treads |
| Mk6 | 1.984 | .232 | .177 | Recessed luminous surface and C channels |

Profiles simplify the local SM_ConveyorBelt_Mk1 through Mk6 meshes. Treads,
lights and colours are painted procedurally from the game icons and the
[official wiki](https://satisfactory.wiki.gg/wiki/Conveyor_Belts).
The local extraction plan and mesh reports live under
`game_data/generated/models3d/belts-study/` and are unnecessary at runtime.
Stackable crossbars adapt to the deeper skirt at coincident saved endpoints.
Generated region cuts do not count as connections. Filters reuse the material
buffers and clip against visual Z planes.

Only explicitly listed variants are assigned. Industrial storage keeps its
separate legacy form; Mk.2 pumps and smart/programmable splitters are not
silently represented by the standard models. Since the v34 migration
(2026-12-11, `facility.js` / `wallDetail.js`), the catalogue's glazing also
covers the angled, hex, honeycomb and triple frame windows and the
single/frame/panel/reinforced window walls in their three finishes, plus
conveyor-hole walls, standalone signs, lights, power storage, wall outlets,
barriers, fences and the pipeline wall support. Pillar and adjustable-support
families remain on reserve fallbacks until their visual dimensions and
actor-local pivots/orientations can be supported by source evidence.
Since the v36 migration (2026-12-15, `storageExpansion.js`,
`workshopExpansion.js`, `blueprintExpansion.js`, `researchExpansion.js`,
`railRadarExpansion.js`), the catalogue also covers the five personal-storage
variants, the industrial fluid buffer, the biomass burners (automated, legacy
manual and HUB), crafting bench and equipment workshop, blueprint designers
Mk.1–Mk.3, the MAM, the AWESOME Shop, empty train platforms (with and without
catwalks) and the radar tower — 20 exact classes from
`VerticalBuild-Visor-3D-v36.zip`. The access forms followed the same
day (`accessExpansion.js`): power tower and platform, both power
switches, modern and industrial ramp railings (1/2/4 m, left/right
where applicable), side stairs, jump pad and U-Jelly landing pad —
17 more exact classes. The five catalogue-only palette keys
(`towerDeck`, `ficsitOrange`, `portalDark`, `frameDark`, `catwalkGrid`)
joined `MODEL_MATERIALS` with their catalogue colours. `catwalkGrid` is
the standalone viewer's effective flat colour for untextured parts; the
walkway family migrated to the v36 construction on 2026-12-18
(`walkways.js`, all eleven industrial/modern types), and its modern
deck and stair-tread surfaces carry the `catwalk-grid` canvas texture
replicating the catalogue grid. The three access keys (`stairPanel`,
`jellyPaint`, `jellySurface`) joined `MODEL_MATERIALS` the same way.

The site build copies this directory and includes every model in its cache
stamp. Imports use the same stamped Three.js module as the scene. No CDN or
runtime download is required. Materials preserve the pilot/catalogue palette;
glass remains translucent.

Checks: `node tools/check_regional_wire.mjs`,
`python tools/build_site.py --skip-wasm`, `python tools/check_regional_assets.py`
and the renderer group of `tools/ui_behaviour.py`.
