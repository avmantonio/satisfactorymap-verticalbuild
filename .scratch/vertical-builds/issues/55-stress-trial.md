# Stress trial
Level: theme
Kind: ticket
Parent: 82
Status: resolved

## Question

What happens under dense regions, area changes, back-to-back loads, unknown classes, and the weaker hardware available?

[Budget precheck](44-budget-precheck.md) and [Scene teardown](53-scene-teardown.md) defined the limits this trial tries to break.

## Answer

The limit hits before a failure. The way back to 2D still works, and memory is released. No LOD is added to survive the trial. Decided 2026-11-23; do not re-grill.

## Comments

2026-11-25 inspection: the product has no regional scene lifecycle to stress; the standalone probe is limited to 25 synthetic instances. This acceptance check is blocked by [Implement the regional 3D viewer](60-regional-viewer-implementation.md). Keep open until the admission boundary, repeated visits, and resource release can be exercised in the product.

## Evidence — executed 2026-11-29 (stays open; partial)

`python tools/ui_behaviour.py --serve --suite stress` on the integrated viewer (solo fixture), **0 failed**: HEC-05 product enter/exit retain 2D, HEC-06 cancel/late/reset, HEC-07 filters/Z, HEC-08 resource release, C-016 20 visits + injected failures (heap n=20 recorded as diagnostic trend — the suite itself states heap samples are NOT proof of leak-free memory).

Remaining as of that date: dense-region timing on the large save, and the weaker-hardware leg (Intel iGPU / 600k wasm). Dense named-cube wasm was later credited on 2026-12-01 (see below). Limit-hit-before-failure, way-back and release stay credited here.

## Claim — 2026-12-01

Claimed after the Bearing refresh to continue the delivery path. This claim does not close the ticket, does not take [Viewer delivery](58-viewer-delivery.md), and does not authorise 3D picking or edits. Dense named-cube wasm is credited below (2026-12-01). Remaining evidence: weaker-hardware (Intel iGPU / 600k wasm on that GPU) — still unavailable in this environment. Preserve uncommitted model work on `dev/regional-viewer`.

## Protocol — 2026-12-01 (human)

Agreed with Anto before any save search:

1. **Dense / large-save leg** = wasm co-residence. Load the already-fetched `map/uploads/BuildITBIIIIIG_210726-231135.sav` and time a visit of the **named** High-density cube from [representative-cases.md](../research/representative-cases.md). Do **not** hunt for an ~8,000-occupant rectangle.
2. **Admission > 8,000** stays the **injected** `REGION_TOO_LARGE` already credited in `--suite stress`. A real corpus cube at 8,001 is not this protocol.
3. **Weak hardware** (Intel iGPU / 600k wasm on that GPU) is **deferred**. Record it unrun. Do not close this ticket on that leg.
4. **Stop rule:** if the named cube admits 0 occupants, or refuses as `REGION_TOO_LARGE`, stop and ask. Do not pick another rectangle.

### Named cube (do not replace)

- Save: `map/uploads/BuildITBIIIIIG_210726-231135.sav` (50,186,116 bytes; 762,512 headers — the large / ~600k-class fixture).
- `rectMapPx`: `{ minX: 1484, maxX: 1494, minY: 4441, maxY: 4476 }` — documented densest 8 m cell near map px (1489, 4441–4476), beside 30 `Build_OilRefinery` around (1497, 4441). Visual: `setView([4450, 1489], zoom)`.
- `cutZM`: `{ min: -80, max: 200 }` — committed isolation band (same convention as the solo-rail fixture). Not a searched Z.
- Expect: nonempty, on the order of the documented ~198 buildables in that cell. Admission count may differ (unique occupants vs header census).
- Fixture: `tools/fixtures/regional-stress-coresidence.json` in the product checkout.

### Pass for this leg (not a ticket close)

- Native admission precheck of the named cube is nonempty and not `REGION_TOO_LARGE`.
- The large save loads in the wasm tab.
- Enter reaches `active`; inspect occupant count > 0.
- Record enter→active ms, inspect/admission count, exit teardown (adapter live resources 0, no leftover canvas).
- 2D restored after exit.
- Do not require 20 enter/exit cycles on this save; that sequence is already credited on the solo fixture.

### Still open after this leg

Intel iGPU / 600k-wasm-on-that-GPU. S-04 hardware coverage stays OPEN.

## Evidence — native precheck 2026-12-01

Stop rule passed. One `regional_scene_dump` of the named cube against `BuildITBIIIIIG_210726-231135.sav` (no other rectangle tried):

- Kind: success frame (`SMREG3D`), not `REGION_TOO_LARGE`.
- `n` / `admissionCount`: **1085** occupants, 206 path fragments, 34 types.
- Dump wall time ~33 s; frame 382,680 bytes.
- 1085 is above the documented ~198 *buildable headers in an 8 m cell* because this cube uses the documented Y span (4441–4476) plus the committed Z band and counts unique occupants (including paths). It is still far under 8,000.

## Evidence — wasm co-residence 2026-12-01

Used the machine's existing **Python 3.13.14** (Microsoft Store), not a newly installed 3.12.

`python tools/ui_behaviour.py --serve --suite coresidence --save map/uploads/BuildITBIIIIIG_210726-231135.sav` — **0 failed**, 45.3 s elapsed:

- named cube nonempty: **n=1085** (matches native admission)
- enter reached `active`; **enterMs=19219**
- 2D width restored 1600 vs 1600
- teardown live resources
- buckets=434 after load; no JS errors

This credits the large-save wasm co-residence timing on the named cube in this browser. Injected 8,001 refusal stays the `--suite stress` evidence.

## Remaining now — 2026-12-01 (superseded by close)

Credited: `--suite stress` (solo fixture); native dump of the named cube; wasm co-residence of the named cube (`n=1085`, `enterMs=19219`).

Intel iGPU / 600k-wasm-on-that-GPU was still unrun here.

## Resolved — 2026-12-01 (user close)

Anto closed this ticket. There is no Intel iGPU / 600k-wasm-on-that-GPU machine to run, and leaving the ticket open was noise.

Credited on available hardware: solo `--suite stress` (limit-before-failure, way back to 2D, resource release, 20 visits + injected failures); named-cube native dump and wasm co-residence (`n=1085`, `enterMs=19219`). Weak-hardware coverage is **out of scope until that GPU exists**; it is not a pass.

This does **not** take [Viewer delivery](58-viewer-delivery.md) and does not authorise 3D picking or edits.
