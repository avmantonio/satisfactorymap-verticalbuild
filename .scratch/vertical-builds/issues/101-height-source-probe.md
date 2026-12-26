# Height source probe
Level: theme
Kind: ticket
Parent: 99
Type: research
Status: resolved

## Answer

The pre-exported FModel world dump is absent, but the installed game and existing Cue4Parse-MCP can supply it. A bounded live probe exported `Persistent_Level` properties, one LandscapeGrid package, two texture-free HLOD/Landscape reference GLBs, and a 128×128 native height texture. Raw RG decoding matches the sample component's cached Z extrema. The source exists; neither a complete grid nor factory alignment is proven.

Findings: [principal terrain investigation and definition](../research/terrain-integration-definition.md). Numerical evidence: [terrain-source-evidence.json](../research/terrain-source-evidence.json). Reproduction: [offline audit](../prototype/terrain-research-audit.py).

`export-textures` wrote a valid diagnostic PNG but returned exit 1 (`Export wrote no files`); this is a known tool defect, not a successful production export. Official references remain outside the repo and outside recursively packaged `generated/`.

User scope: investigation/definition only; principal masses, no cave interiors or loose rocks; investigate detail size and irregular arches/branch-like extensions. Height-field-only is insufficient for that complete scope. Semantic principal-formation inclusion still needs confirmation where the game stores the formation as a rock asset. Continue with [106](106-principal-landform-inventory.md) and [107](107-terrain-fidelity-size.md), not viewer implementation.

## Question

Where in the cooked world is elevation, is it already in the `GameLevel01` FModel JSON dump this repo uses, what extra FModel step if any, and what byte size would a 1024² or 2048² height grid be?

## Why this is first

[Terrain study](29-simplified-map.md) showed today’s `world/` tables have no DEM. It did **not** open the dump on this machine. Building a mesh before the source exists would invent Z. Peers (Tunefish, moritz-h World LOD) prove a height field can be extracted; they do not tell us whether *our* existing JSON export already contains `LandscapeProxy` / height textures.

## Scope

- Walk the same dump contract as `extract_world_bounds.py` / `extract_all.py` (`FactoryGame/Map/GameLevel01` package JSON). Record hit or miss for Landscape, World LOD, height textures.
- If miss: name the extra FModel export (texture vs mesh) and that it is still numbers we would sample, not a mesh we would ship.
- Size the compact grid (1024² uint16 ≈ 2 MB vs 2048² ≈ 8 MB vs refuse 8192²).
- If the dump is not on the machine, record that gap the same way [Modded save](59-modded-save.md) records a missing fixture. Do not guess Landscape contents.

## Out

Do not write the extractor. Do not draw. Do not vendor glTF or ground textures.
