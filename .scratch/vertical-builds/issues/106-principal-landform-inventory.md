# Principal-landform inventory
Level: theme
Kind: ticket
Parent: 99
Type: research
Status: claimed

Claim: pi — extend the read-only source scan to global partition/proxy metadata and a spatial sample of real pieces; no viewer implementation.
Blocked by: 101

## Question

Which actual playable principal formations require more than a height field, where are they, and which exterior features must a simplified representation retain?

## Scope

The user requests main terrain masses, no cave interiors or loose/decorative rock catalogue, with explicit attention to arches and branch-like extensions. [The source investigation](../research/terrain-integration-definition.md) found native Landscape data and separate rock-bridge static assets; its first inspected bridge instance is a background Vista, not a validated playable landmark.

Anto confirmed that the storage type is unknown and asked how to identify the principal bodies, potentially by size, and to scan the distribution of pieces/volumes. Investigate size as a candidate filter, not an automatic semantic decision. A principal mass may be a mesh asset, but this does not authorize every rock/tree or official mesh redistribution.

For each actual representative formation record world XY/Z bounds, source package/object and transform, hash, playable-vs-vista evidence, Landscape contact, and exterior outline/opening/underside/branch-connectivity features. Distinguish source geometry from an approved independently authored patch. Identify missing references explicitly.

## Investigation progress — source pieces and size

Completed a properties census of **all 2,351 existing MainGrid/LandscapeGrid packages** referenced by the full persistent streaming index, at every hierarchy level. No additional mesh/texture geometry export. Retrieved bounds for 226 directly referenced mesh packages and measured 23,347 root-component boxes, with skipped transforms/templates accounted for.

Findings: [world-piece distribution](../research/terrain-piece-distribution.md). Evidence: [terrain-piece-evidence.json](../research/terrain-piece-evidence.json). Reproduction: [offline piece audit](../prototype/terrain-piece-audit.py).

Observed 7,069 `FGCliffActor` records, 2,289 native Landscape components and 1,006 direct `Rock/Arc` mesh references (28 assets). References are pieces, not complete formations. A size-only ≥50 m rule would retain 356/995 perimeter-overlapping measured Arc-family references while also retaining 332 tree and 142 cave references. Semantic family, source role, assembled contacts and visible exterior features are necessary.

Still open: principal-formation assembly, actual surface contacts/voids, visual review of specific playable arch/branch cases, unresolved templates/attachments/splines/instances and other grids. Do not mark this ticket resolved from counts/bounding boxes alone. The base-grid-plus-a-few-patches assumption needs re-evaluation against the large separate-mesh population.

## First visual source slice

The [three-sector pilot](../research/terrain-sector-pilot.md) assembled 39 source mesh packages across three 254 m study windows. The low-Landscape-relief window still contains tall mesh-built cliffs: native-height variation alone does not classify visible terrain. Four isolated `ArcLarge_03` views show a curved tapering rib/segment, not a complete opening. Source counts/names must therefore remain part inventory, not arch counts. Cropping can cut continuations outside a study window. Next: one complete principal assembly with opening/context and an ordinary visible-ground control, not a whole-map manual catalogue. No source geometry is approved for release.

## Exit evidence

- Located source crops for ordinary ground, cliff/pillar, coast, arch, branch-like formation, tile-crossing form and Landscape/rock junction.
- Classification explains inclusion/exclusion by geographic role, not only package name or mesh size.
- Exact exterior features to preserve; no cave network extraction.
- Human boundary decision recorded; unresolved forms remain gaps, not covered by the base grid.

## Out

No viewer implementation, official mesh redistribution, full rock catalogue, foliage or cave interiors. A source manifest alone is not visual fidelity acceptance.
