# Height-grid extract
Level: theme
Kind: ticket
Parent: 99
Type: task
Status: open
Blocked by: 101, 107

## Question

Produce a generated height grid in world centimetres, wire it into `extract_all.py` and `game_data.zip`, with a dump self-check?

## Path

Follow [Height source probe](101-height-source-probe.md), the principal-landform inventory and the fidelity/size decision. The bounded source probe is resolved; native LandscapeGrid cells contain numeric height data. Export a versioned grid/tile manifest with coordinate/sample layout, Z encoding, validity masks, source fingerprints and explicit coverage. Use the chosen spacing/chunk size from 107, not an assumed 1024² default. Principal exterior patches, if approved, need a distinct authored supply, join/replacement masks and provenance; decimated official meshes are not an allowed shortcut.

[Integration definition](../research/terrain-integration-definition.md) records a texture exporter that writes a file but exits 1. Resolve/reconcile it before production extraction. Keep raw diagnostics outside `generated/`: `package_game_data.py` recursively packs that folder. Explicit release filtering and `build_site.py` terrain-copy rules are required; a numeric grid is not blanket permission to redistribute meshes. Optional missing terrain inputs must not break the existing world-data refresh.

Header of the new extractor documents dump needles the way `extract_world_bounds.py` does. A self-check fails the run if the dump shape drifted.

## Out

Do not commit Coffee Stain meshes, heightmap PNGs as art, or ground textures. Do not draw in the viewer. Frame residuals against nodes are [Frame proof](103-frame-proof.md), not a silent fudge in this script.
