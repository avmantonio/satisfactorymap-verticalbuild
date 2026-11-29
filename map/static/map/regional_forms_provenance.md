# Regional form recipes — provenance and separation

All displayed forms are hand-authored studies, not extracted game meshes and
not traced Coffee Stain geometry. Sources and simplification choices are
recorded in the regional model README and [ticket 92 in the scratch worktree](../../../../satisfactorymap-scratch/.scratch/vertical-builds/issues/92-high-impact-model-families.md).

Two coordinate spaces are deliberately separate:

- **Reserve geometry** is normalized to `[-0.5, +0.5]` and transformed by the
decoded local extent/offset, actor pose and scale. It represents the parser's
source-space volume or clearance, not the visible shape.
- **Model geometry** is authored in actor-local metres and transformed by the
actor pose and scale only. It may differ from, exceed or sit inside the reserve.
It never defines admission, bounds, uncertainty, paths or visual-Z decisions.

The neutral reserve is independently drawable for named-box and
clearance-reserve forms. Exact class allowlists live in
`regional_models/registry.js`; unsupported classes retain the existing honest
box, reserve, trace or marker fallback.

| Recipe/family | Exact coverage | Current evidence and limitation |
| --- | --- | --- |
| Foundations | Exact FICSIT, asphalt, polished-concrete, concrete and metal classes at 1/2/4 m. | Wiki dimensions establish 8×8 m plan and listed thicknesses. The FICSIT study uses a framed/corrugated silhouette; the other finishes use low-detail slab forms and material groups. Frame/glass foundations and other footprints remain fallback. Actor-local placement still needs representative save/pivot review. |
| Single/double ramps | No visual model registered; exact classes retain named-box fallback. | Wiki lists 8×8 m single ramps at 1/2/4 m and double ramps at 2/4/8 m. Images establish a wedge silhouette, but the save-local slope axis/pivot has not been validated. Do not let the reserve box masquerade as the surface. |
| Basic wall panels | `Build_Wall_8x4_01_C`, `Build_Wall_8x4_02_C`. | Authored 8×4 m framed panels with simplified surface ribs. Material/other wall variants and all openings remain fallback unless exact class and silhouette are supported. Actor-local orientation/pivot remains for visual review. |
| Full-frame glazing | `Build_Wall_Window_Thin_8x4_01_C`. | Simplified outer frame and glazing. Other window patterns are not guessed into this recipe. |
| Pillars/barriers | No family model currently registered. | Wiki thumbnails show distinct solid/frame pillars and low/high/road barriers, but do not establish all actor-local dimensions/pivots. They remain on reserve or named-box fallback. |
| Conveyor/pipeline supports and power poles | No family model currently registered. | Wiki provides selected height/footprint data and representative images, but adjustable/stacked instances and actor-local pivots/orientations have not been verified from saves. No belt, pipe, wire or support-chain connections are fabricated. |
| Conveyor belts Mk.1–Mk.6 | Saved clipped path fragments, with an approximate shared cross-section. | Surfaces follow saved centreline samples; the estimated cross-section is not connectivity or flow validation. Disjoint fragments are never joined. |
| Conveyor lifts Mk.1–Mk.6 | No model registered. | `mTopTransform` is absent from the current regional contract. `lift.js` remains an unregistered study; example heights/head rotations are never used in live scenes. |

Other pre-existing authored studies (production/logistics cues) remain exact-class
assignments in the registry and outside the new family rollout decision. Their
presence does not approve their visual likeness. The neutral reserve and
uncertainty states remain authoritative for spatial interpretation.
