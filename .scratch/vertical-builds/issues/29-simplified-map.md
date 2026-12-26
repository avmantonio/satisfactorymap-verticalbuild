# Terrain study
Level: theme
Kind: ticket
Parent: 99
Type: research
Status: resolved

## Question

What elevation sources are plausible, how faithful are they, what rights and extract size do they carry, and what would it cost to share the factory coordinate frame?

Judge high-resolution aerial imagery explicitly, without assuming it is a reusable mesh. The current `map_highres.png` is Coffee Stain art and stays out of git. Output: a feasibility note and the alternatives.

## Answer

Possible. Today’s world tables have no height field; aerial RGB is color, not elevation. The path is a new extractor that writes a compact height grid from Landscape or World-LOD into `game_data/generated/` (not git; yes `game_data.zip`), then an isolation-clipped **surface** (one Z per cell — a 100 m mountain is vertices at 100 m, not 100 cubes) in the same centimetres as the factory. Sparse node/cave/water Z calibrate that grid. Official Landscape meshes stay out of git. Product entry is not this ticket.

Findings: [research/terrain-study.md](../research/terrain-study.md). The 2026-11-23 fact still holds as physics, not as a veto: the factory viewer already reads relative Z without ground.

## Scope amendment after the bounded source probe

The user's follow-up includes principal irregular arches and branch-like extensions, excludes cave interiors/loose rocks, and requests investigation/definition rather than implementation. A height grid remains viable as the base but is not the complete representation. [Current investigation](../research/terrain-integration-definition.md) demonstrates native local numeric heights, records tool limitations and proposes a hybrid experiment. Water outer limits are not water-presence geometry; sparse actor Z is not an unconditional ground truth. Historical feasibility below does not close those questions.

## Resolution evidence

Claimed and researched 2026-12-02. No product code touched.

Today’s `world/` tables (608 resource nodes, 84 caves, water outer ring, perimeter floor/ceiling) have Z samples and 2D outlines, not a DEM. `extract_all.py` does not export Landscape height. The factory frame is already shared (`geometry.rs` / `editor.js`; ≈ 0.916 m per map pixel). Draw is the top layer only, not a filled voxel lattice. Official Landscape meshes, World-LOD glTF and ground textures stay out of git and releases.
