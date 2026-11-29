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
- `belt.js`: the catalogue ribbon/rails, driven by the saved regional fragments.
  The synthetic demonstration route is excluded.
- `lift.js`: retained catalogue geometry for future integration. **Not
  registered for live scenes.** Its example height and 90-degree upper head
  are not evidence of a saved lift's height or upper rotation. Missing geometry
  continues to use the existing trace/uncertainty representation.

Static studies use Y-up metres. `modelParts` maps their authored coordinates to
Z-up actor-local metres and does **not** fit them to a classified envelope.
`regional_scene.js` applies actor translation, rotation and signed/nonuniform
scale once to the model; a separate reserve matrix uses the decoded extent and
offset. Both remain independently drawable, including for named-box models.
Changing or removing a model cannot change admission, bounds, uncertainty,
path fragments or visual-Z policy. A named foundation's 1/2/4 m height is an
explicit class mapping backed by wiki dimensions, not a fit to the reserve.
FICSIT has a distinct framed/corrugated low-detail form; smooth, concrete,
asphalt and metal finishes retain simpler slab forms. The zero actor anchor is
a deliberate source-pivot choice, not inferred from
mesh bounds; individual model pivots and forward axes still require evidence
and visual review before broader rollout.

Belts are different: their length, slope and bends come directly from saved
fragments, in origin-relative world metres. Only the cross-section is an
estimate (1.7 m wide, rails 0.13 m above and skirts 0.26 m below the trace).
No demo length, supports or connections are added. Surfaces are grouped by
material, reuse their buffers across filters and clip against visual Z planes.
Other path families keep their existing line representation.

Only explicitly listed variants are assigned. Industrial storage keeps its
separate legacy form; Mk.2 pumps, smart/programmable splitters and different
window patterns are not silently represented by the standard models. The
catalogue's glazing is assigned only to the full-frame window class. Pillar,
barrier and adjustable-support families remain on reserve fallbacks until their
visual dimensions and actor-local pivots/orientations can be supported by
source evidence. Lift studies remain unregistered until saved head transforms
are carried and validated.

The site build copies this directory and includes every model in its cache
stamp. Imports use the same stamped Three.js module as the scene. No CDN or
runtime download is required. Materials preserve the pilot/catalogue palette;
glass remains translucent.

Checks: `node tools/check_regional_wire.mjs`,
`python tools/build_site.py --skip-wasm`, `python tools/check_regional_assets.py`
and the renderer group of `tools/ui_behaviour.py`.
