# High-impact model families
Level: theme
Kind: ticket
Parent: 86
Status: claimed

## Question

Which of the four high-volume buildable families can be modeled and integrated from save-native evidence, with reusable simplified forms and no change to regional spatial behavior?

## User-directed scope — 2026-11-28

The user explicitly requested investigation and implementation of these four candidates. This authorizes work on this listed scope; it does not close [90 — Visual review](90-visual-approval-gate.md) or [91 — Family coverage](91-approved-family-rollout.md), approve every pilot detail, or authorize the remaining catalogue.

1. **Conveyor lifts Mk.1–Mk.6.** Resolve per-instance height and both head orientations from saved data. The existing `lift.js` is a study only and must not supply example dimensions or head angles to live scenes.
2. **Pillars, barriers and walls.** Reuse a small number of recognizable family forms while distinguishing supported small/large, material, frame and wall variants by exact class.
3. **Foundations, ramps and frames.** Reuse slab/ramp/frame geometry across concrete, asphalt, polished, metal and glass finishes; differentiate materials without making a unique mesh for every finish. Unsupported silhouettes retain their existing fallback.
4. **Logistics/electrical supports and poles.** Cover the important pipeline supports, conveyor poles/mounts and power-pole family with reusable forms. Do not invent wire, pipe or belt connections.

The save counts motivating this work are corpus observations, not universal counts: the user's sample reports 7,939 lifts in the solo save and 22,168 in the large save; 37,366 pillars, 20,419 barriers and 29,841 walls in the large save; and thousands of pipeline, conveyor and electrical supports.

## Investigation — lift data

A temporary read-only probe of the checked-in saves found:

| Save | Mk.1 | Mk.2 | Mk.3 | Mk.4 | Mk.5 | Mk.6 | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `solo_autosave_1.sav` | 806 | 173 | 1,587 | 27 | 1,112 | 4,234 | 7,939 |
| `BuildITBIIIIIG_210726-231135.sav` | 1,122 | 164 | 2,261 | 2,391 | 13,357 | 2,873 | 22,168 |

Every lift actor in both saves had an `mTopTransform` with a `Translation`. The translation varies per instance (observed local Z offsets include positive and negative values); it is therefore the source for the upper endpoint, not a fixed class height or the catalogue study. `mTopTransform.Rotation` is serialized on many but not all instances. The actor transform provides the saved actor frame; the relative top transform provides per-instance upper-head translation and, when present, relative rotation. Both must be composed with the saved actor transform and scale once. Determine and test the serialized default for an omitted relative rotation before treating it as identity.

The current regional record/wire carries actor pose, scale, class reserve and clipped path vertices, but drops `mTopTransform`. `regional_scene::visit_source_records` currently reads the actor transform and only `BeamLength` from actor properties; the JS scene cannot recover the upper transform from the v1 pose. The study in `regional_models/lift.js` hard-codes example head positions and a 90-degree upper rotation, so it remains unregistered until the saved transform is carried through a validated parser/wire/frontend path. Do not derive height from clearance or `adaptiveLength`, use an absent transform as a guessed pose, infer item direction, or join lifts because their heads appear close.

## Supplementary save census and transform probe — 2026-11-29

A second read-only probe walked both ordinary actor headers and the
`FGLightweightBuildableSubsystem`. The earlier actor-header-only inspection
missed most structural instances: pillars, barriers, foundations, ramps and
many walls are lightweight groups. The counts below are observations from
`map/uploads/BuildITBIIIIIG_210726-231135.sav`, not universal totals or visual
approval.

### Lightweight structural families

- **Pillars:** 37,338 lightweight instances across 8 exact classes, plus 28
  ordinary `Build_Pillar_Small_Frame_C` actors = 37,366. Major groups include
  big metal 14,898, small concrete 10,660, big frame 6,658, and pillar bases
  2,343; the smaller groups are small metal 1,492, small frame 928, small
  bases 256, and big concrete 103.
- **Barriers:** 20,421 lightweight instances: high 16,995, low 3,316, corner
  108, and road/concrete 2. This differs by two from the earlier reported
  20,419; the exact count/scope needs reconciliation.
- **Walls:** 29,737 lightweight instances across 36 nonempty classes whose
  names start `Build_Wall` or `Build_SteelWall`; the matching ordinary actor
  classes add 588 in this scan (30,325 total for that explicit name filter).
  This does not reproduce the earlier reported 29,841, so preserve that as a
  separate corpus observation until its class filter is known. The lightweight
  groups include basic, frame, window, gate, angular, ramp-wall and finish
  variants; they must not be collapsed by substring into one model.
- **Foundations/frames:** 200,962 lightweight instances across 16 exact
  `Build_Foundation*` / `Build_Flat_Frame*` classes. High-volume examples are
  asphalt 4 m 71,763; frame foundation 28,514; asphalt 1 m 20,861; polished
  concrete 4 m 19,588; metal 1 m 11,397; and glass 4,834. The save therefore
  makes frame/glass fallbacks meaningful coverage gaps, not merely rare
  catalogue variants.
- **Ramp-like names:** 67,516 lightweight instances across 52 nonempty names
  containing `Ramp` or `QuarterPipe`. This deliberately broad census includes
  corner, inverted, double, frame, railing and catwalk forms; it is not a
  count of one interchangeable ramp silhouette. The largest groups are frame
  inverted ramp 25,266 and polished inverted ramp 8×2 21,014.

For all nonempty lightweight groups in those name filters, the probe found
finite positions, unit-norm quaternions (tolerance 1e-6), and scale exactly
`[1,1,1]` in the three doubles read by the existing lightweight scale decoder.
This supports using the saved actor transform without a per-instance scale
fit, but does **not** establish each mesh's local pivot, axes or visual bounds.

### Logistics/electrical actor data

In the same save, ordinary actor counts include 7,255 `Build_PipelineSupport_C`,
1,599 stackable pipe supports, 538 pipeline wall supports, 691 pipeline wall
holes, 6,670 conveyor poles, 2,177 stackable conveyor poles, 646 ceiling
attachments, 10 conveyor wall mounts, and power poles Mk.1/Mk.2/Mk.3 at
1,379/55/1,090. `Build_PipelineSupport_C` has `mHeight` on all 7,255 actors:
7,008 are 175 cm; 35 are 275 cm; 117 are 375 cm; 95 are 475 cm.
`mSelectedPoleVersion` values 1/2/3 also occur 35/117/95 times; the probe
compared marginal counts, not the per-instance height/version pairings. This
is usable per-instance height evidence for a later simple support study, not
proof of the support mesh's ground pivot or pole segmentation. The representative
properties inspected for the other support/pole classes did not expose a
corresponding height field; that is not yet a class-wide absence proof. Their
fixed class form and attachment local frame still need asset evidence.

### Lift detail and unresolved default semantics

On the 22,168-lift large save, every Mk.1–Mk.6 actor had a parseable
`mTopTransform.Translation`. `Rotation` is present on 12,290 and omitted on
9,878: by mark the omitted counts are 91/90/1,007/1,743/5,897/1,050. Every
serialized relative quaternion was finite, normalized, and had no meaningful
X/Y component (the saved relative rotation is about local Z). No
`Scale3D` member was serialized in the sampled `mTopTransform` structs. The
translation is usually vertical, but Mk.4 includes actor-local X/Y offsets up
to 162.2/37 cm; a Z-only endpoint reconstruction would discard saved data.
The large-save per-mark Z ranges are Mk.1 −4,400…10,800 cm, Mk.2
−1,500…1,600 cm, Mk.3 −2,300…2,000 cm, Mk.4 −4,800…27,295.4 cm, Mk.5
−10,800…6,600 cm, and Mk.6 −14,300…14,800 cm. The solo save has Mk.6 values
up to +70,700 cm. Do not clamp to wiki lengths or invent typical heights.

The raw `mIsBeltUsingInputRotation` BoolProperty byte is `0x10` where present,
but occurs both with and without `mTopTransform.Rotation` for every mark; it
cannot fill the missing relative rotation by itself. This probe does not prove
whether an omitted `Rotation`/`Scale3D` is the Unreal identity default in the
save writer. The lift remains fallback-only until that default is validated
against the class/runtime serialization or a representative in-game render.
No belts, connection directions or chains are inferred from head proximity.

### Local asset extraction checkpoint

FModel loaded the installed game archives and exported two unrelated static meshes
(Assembler Mk.1 and conveyor merger) as GLB under the sibling `satis-map/exports`
directory. This confirms a local mesh-export route, but no in-scope pillar,
barrier, wall, foundation, ramp, frame, support or pole mesh has yet been
exported. The exported GLBs have an identity scene root; that says nothing about
a buildable Blueprint's component transforms or actor pivot. The outputs remain
outside both worktrees; no game-derived assets were added to git.

## Behavioral contract

- **Guaranteed:** visual revisions may change silhouettes, material roles and authored dimensions; they do not change actor identity, source pose, sizeKind, admission, region bounds, uncertainty, path fragments, visibility membership or visual-Z decisions.
- **Forbidden:** normalizing a refined model to fill the clearance reserve, using mesh bounds as occupancy, dropping unsupported occupants, inventing lift endpoints/orientations or transport connections, substring-matching unrelated variants, and changing the 2D payload.
- **Free:** internal model-module boundaries, exact tones within the accepted pilot criteria, and geometry detail below the silhouette needed for recognition.

Keep the neutral reserve/uncertainty drawing independent from model geometry. Use exact class allowlists. Author visual dimensions/pivots independently from the reserve; a model may differ from or exceed it without changing spatial authority.

## To implement and verify

- Record representative image sources and the silhouette/proportion choices for each selected family in this ticket or the model README. Keep game-derived images out of git.
- Add reusable low-detail forms and explicit exact-class assignments for the prioritized variants. Make material/finish variants visually distinct where evidence supports it; leave unsupported families/variants on honest fallbacks.
- Carry `mTopTransform` data without confusing actor pose, relative translation, relative rotation, scale and the lower/upper head pivots. Define behavior for absent/default and malformed values; malformed or unavailable source data must not produce a fabricated lift model.
- Keep model dimensions and placement separate from clearance. Replace any test that requires each model to fill the unit reserve; prove instead that changing/removing a model leaves spatial outputs unchanged while its actual geometry changes.
- Validate class mappings, reserve-only fallbacks, unknown transforms, negative/nonuniform scale and relative lift rotation. Compare a representative save before/after visual revisions for ordered occupant IDs/count, source spatial metadata, bounds, uncertainty, path fragments and visual-Z behavior.
- Render representative instances from each family in the regional viewer, measure actual geometry cost, and check browser/Tauri use of the shared frontend. Keep 2D behavior and privacy invariants unchanged.

## Visual reference study and implementation state — 2026-11-28

Wiki artwork was inspected through the article/API and downloaded only to a temporary directory (`/tmp/satisfactory-model-refs`); no game-derived image is committed. These are reference thumbnails/renders, not orthographic measurements or pivot data.

### Pillars, barriers and walls

- Sources: [Pillars](https://satisfactory.wiki.gg/wiki/Pillars), [Big Metal Pillar](https://satisfactory.wiki.gg/wiki/File:Big_Metal_Pillar.png), [Big Concrete Pillar](https://satisfactory.wiki.gg/wiki/File:Big_Concrete_Pillar.png), [Big Frame Pillar](https://satisfactory.wiki.gg/wiki/File:Big_Frame_Pillar.png), [Small Metal Pillar](https://satisfactory.wiki.gg/wiki/File:Small_Metal_Pillar.png), [Small Concrete Pillar](https://satisfactory.wiki.gg/wiki/File:Small_Concrete_Pillar.png), [Small Frame Pillar](https://satisfactory.wiki.gg/wiki/File:Small_Frame_Pillar.png), and [Walls](https://satisfactory.wiki.gg/wiki/Walls) with [Road Barrier](https://satisfactory.wiki.gg/wiki/File:Road_Barrier.png), [Low Barrier](https://satisfactory.wiki.gg/wiki/File:Low_Barrier.png), [High Barrier](https://satisfactory.wiki.gg/wiki/File:High_Barrier.png), [Basic Wall 4m (FICSIT)](https://satisfactory.wiki.gg/wiki/File:Basic_Wall_4m_(FICSIT).png).
- Observed: large solid pillars are chunky columns, frame pillars are open braced cages, and small pillars have a narrower upright silhouette; supports/base pieces are separate forms. The three barrier images differ in outline/height treatment. Basic walls are broad panels with perimeter framing and face divisions.
- Current product coverage: only `Build_Wall_8x4_01_C` and `Build_Wall_8x4_02_C` use the basic-panel study; `Build_Wall_Window_Thin_8x4_01_C` alone uses the full-frame glazing study. Pillar, barrier, alternate wall material, other window/opening, and support pieces remain exact-class fallbacks. No image establishes a reliable actor-local pivot for these classes, and the generated barrier width/height fields do not distinguish the pictured silhouettes sufficiently to size a mesh.
- No family model is claimed for pillars or barriers. A reserve is more honest than treating clearance as the pillar/barrier shape.

### Foundations, ramps and frames

- Sources: [Foundations](https://satisfactory.wiki.gg/wiki/Foundations), [FICSIT Foundation](https://satisfactory.wiki.gg/wiki/File:Foundation_4m_(FICSIT).png), [Concrete Foundation](https://satisfactory.wiki.gg/wiki/File:Foundation_4m_(Concrete).png), [Grip Metal Foundation](https://satisfactory.wiki.gg/wiki/File:Foundation_4m_(Grip_Metal).png), [Coated Foundation](https://satisfactory.wiki.gg/wiki/File:Foundation_4m_(Coated).png), [Asphalt Foundation](https://satisfactory.wiki.gg/wiki/File:Foundation_4m_(Asphalt).png), [Frame Foundation](https://satisfactory.wiki.gg/wiki/File:Frame_Foundation.png), [FICSIT Ramp](https://satisfactory.wiki.gg/wiki/File:Ramp_4m_(FICSIT).png), and [FICSIT Double Ramp](https://satisfactory.wiki.gg/wiki/File:Double_Ramp_8m_(FICSIT).png).
- The wiki table gives standard full foundations and single ramps as 8×8 m with 1/2/4 m heights; double ramps are 8×8 m with 2/4/8 m heights. The thumbnails distinguish a framed/corrugated FICSIT module, solid concrete/coated/asphalt surfaces, Grip Metal framing, and wedge ramps. They do not specify save-local ramp axis or pivot.
- Current exact mappings cover five foundation finishes (FICSIT, asphalt, polished concrete, concrete, metal) at 1/2/4 m. The FICSIT recipe is now a low-detail framed/corrugated module rather than a generic concrete slab. Single/double ramps, frame foundations, and glass foundations retain honest fallbacks; the reserve box is not represented as the ramp surface. Model geometry and source reserve now use separate matrices, with the reserve overlay available independently.

### Logistics/electrical supports and poles

- Sources: [Conveyor Poles](https://satisfactory.wiki.gg/wiki/Conveyor_Poles), [Pipeline Supports](https://satisfactory.wiki.gg/wiki/Pipeline_Supports), [Power Poles](https://satisfactory.wiki.gg/wiki/Power_Poles), [Conveyor Pole](https://satisfactory.wiki.gg/wiki/File:Conveyor_Pole.png), [Stackable Conveyor Pole](https://satisfactory.wiki.gg/wiki/File:Stackable_Conveyor_Pole.png), [Pipeline Support](https://satisfactory.wiki.gg/wiki/File:Pipeline_Support.png), [Stackable Pipeline Support](https://satisfactory.wiki.gg/wiki/File:Stackable_Pipeline_Support.png), [Power Pole Mk.1](https://satisfactory.wiki.gg/wiki/File:Power_Pole_Mk.1.png), and [Power Pole Mk.2](https://satisfactory.wiki.gg/wiki/File:Power_Pole_Mk.2.png).
- The wiki lists adjustable conveyor/pipeline support heights and distinct stackable ground/extension heights; power pole heights are 7/8/9 m by mark. The renders show support frames, ladders and distinct heads. These observations do not disclose saved per-instance support height, actor pivot, attachment orientation or connection records.
- The old Mk.1 power-pole cue was removed from live classification because it stretched with the clearance reserve and its mast/crossbar proportions were unvalidated. No wire, pipe or belt connections are drawn.

### Curated clearance for Docs-empty logistics — 2026-12-02

Four registered forms were stuck on `uncertain-marker` because Docs left them with empty clearance / incomplete dimensions, so `classify_volume` returned `None` and the viewer never consulted the recipe:

| Class | Curated reserve | Instance height |
| --- | --- | --- |
| `Build_FoundationPassthrough_Pipe_C` | 2×2×1 m (centred) | class only |
| `Build_FoundationPassthrough_Lift_C` | 2×2×2 m (centred) | class only |
| `Build_PipelineSupport_C` | 2×1 × H, floor at z=0 | save `mHeight` stretches Z |
| `Build_ConveyorPole_C` | 2×1 × H, floor at z=0 | save `mHeight` stretches Z (census big save: 300/500/700 cm on 331/6670; omitted ⇒ class 1 m + `class_reserve_length`) |

- Overlay lives in `game_data/curated/buildingClearance.json`; used only when Docs `clearance` is empty; does not feed 2D footprints.
- Registry `extendAxis` for the two adjustable poles is **2** (`pose[12]` = extent Z).
- Occupancy for these four is now `clearance-reserve` (no longer origin-only). Visual model remains independent of the reserve (ticket 89). Pivot/likeness review still open on [90](90-visual-approval-gate.md).
- Same Docs-empty gap remains for hypertube floor/wall holes, wall mounts, hypertube support, pipeline wall support; stackable conveyor pole Docs clearance has inverted min/max and still fails union.

### Contract implementation and verification

- `regional_scene.js` now keeps `actorPoseMatrix` for authored actor-local metre geometry and a separate `reserveMatrix` for source extent/offset. Actor translation, rotation and signed/nonuniform scale are applied once to each appropriate coordinate space. The model cannot redefine spatial classification or visual-Z policy.
- Named-box model recipes now carry an independent normalized reserve wire as well as actor-local model geometry. This was a missed overlay case found during the continuation; hiding clearance affects only the overlay, not model batches, membership or spatial outputs.
- `node tools/check_regional_wire.mjs` passed after the separation changes, including material/class mapping, model-vs-reserve transforms, FICSIT foundation/wall finishes, foundation dimensions, unknown-volume fallback and model-independent Z domain. `python tools/build_site.py --skip-wasm`, `python tools/check_regional_assets.py`, `python tools/ui_behaviour.py --serve`, and `python tools/ui_behaviour.py --serve --suite renderer` passed. The renderer suite reads actual InstancedMesh matrices to distinguish actor-local model transforms from reserve transforms, including negative/nonuniform scale; it also checks reserve-only display toggling. The browser run checked WebGL rendering, shared filters, visual-Z clipping, cancellation and teardown on the representative save.
- These checks do not provide a human likeness verdict, verify actor-local pivots for the new family candidates, compare every spatial field in a before/after real-save export, or validate Tauri separately. Tickets 90 and 91 remain open.

### Exact coverage and remaining blockers

| Family | Current model coverage | Honest fallback / unresolved evidence |
| --- | --- | --- |
| Conveyor lifts Mk.1–Mk.6 | Exact Mk.1–Mk.6 registered in `lift.js` when occupant `topTransform` is valid. | Occupancy stays origin-only (empty class dimensions/clearance). Missing/malformed `mTopTransform` keeps the uncertain marker. Actor-local pivot/head likeness still needs visual review ([90](90-visual-approval-gate.md)). |
| Pillars, barriers and walls | Basic FICSIT wall panel (2 exact classes), full-frame glazing (1 exact class). | Pillars/barriers, alternate wall finishes/openings and wall mounts remain fallback; visual dimensions/pivots/orientation are not established. |
| Foundations, ramps and frames | Five full-foundation finishes × 1/2/4 m exact classes. | Ramps/frame/glass/half-footprint/other silhouettes remain fallback until their actor-local direction and pivot are supported. |
| Logistics/electrical supports and poles | Power poles Mk.1–3; adjustable pipeline support + conveyor pole (`mHeight` + curated clearance); pipe/lift floor holes. | Stackables, wall mounts, hypertube support/holes and pipeline wall support still need clearance or height evidence; no inferred chaining or transport connections. Pivot review on [90](90-visual-approval-gate.md). |

### Lift `mTopTransform` on regional v1 — 2026-12-01

The occupant metadata row now carries `topTransform: null | { translationM, rotation, rotationPresent }`. Pose stride stays 16×f32 / 64 B. Membership, sizeKind, bounds and the 2D payload ignore the field.

- Producer reads `mTopTransform` only for exact `Build_ConveyorLiftMk1–6_C`. Missing/nonfinite Translation, or a present nonfinite/zero quaternion, yields `null` (the occupant is still admitted spatially).
- Omitted `Rotation` is Unreal FTransform identity `[0,0,0,1]` with `rotationPresent:false` (ticket 97 describes + census: relative rotation is yaw about actor Z when present).
- `classifyOccupant` draws `lift.js` only when `topTransform` is valid; otherwise the uncertain marker. Catalogue example heights/90° head are not used. Height is not clamped to wiki lengths.
- Decoder `exactKeys` requires `topTransform`; extra nested keys, degenerate present rotation, and omitted rotation that is not identity are `INVALID_FRAME`.

Remaining for this family: visual pivot/head review, not transport.

### Ladder `heightM` on regional v1 — 2026-12-01

The occupant metadata row now carries `heightM: null | finite number > 0`. Pose stride stays 16×f32 / 64 B. Membership, sizeKind, bounds and the 2D payload ignore the field.

- Producer reads `mNumSegments` only for exact `Build_Ladder_C`. Height is `mNumSegments × MeshHeight / 100` using the class repeating segment (200 cm), never MeshHeight as instance height. Missing/non-positive segments yield `null` (the occupant is still admitted spatially as origin-only).
- Census on `All_080726-163150.sav` / `solo_autosave_1.sav`: ordinary actors only; `mNumSegments` 1–10; scale `[1,1,1]`. 1 segment = 2 m.
- `classifyOccupant` draws `ladder.js` only when `heightM` is valid; otherwise the uncertain marker. Catalogue 7 m specimen is not used live. Height is not clamped to wiki 20 m.
- Decoder `exactKeys` requires `heightM`; omitted key, non-finite, and non-positive values are `INVALID_FRAME`.
- Class dimensions remain incomplete (Width 80 cm, empty clearance), so occupancy stays origin-only.

Remaining for this family: visual pivot review, not transport.

## Completion

Resolve only when the four scoped families have evidence-backed coverage or explicitly retained fallbacks, the lift transform path is validated against real saved instances, and the visual/spatial invariance checks pass. Record exact coverage and remaining gaps here. This ticket does not certify the whole visual language or remaining catalogue.
