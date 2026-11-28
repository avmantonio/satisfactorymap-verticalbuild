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

## Completion

Resolve only when the four scoped families have evidence-backed coverage or explicitly retained fallbacks, the lift transform path is validated against real saved instances, and the visual/spatial invariance checks pass. Record exact coverage and remaining gaps here. This ticket does not certify the whole visual language or remaining catalogue.
