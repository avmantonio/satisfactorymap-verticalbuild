# Deferred direction proofs
Level: theme
Kind: ticket
Parent: 96
Type: research
Status: open

## Objective

Close the representation decisions of [97 — Per-class flow direction inventory](97-flow-direction-inventory.md) that the save evidence alone could not settle: which end of a chain is the input, which way items actually travel along a lift column, which world face each attachment slot is, and what chain connectivity looks like on a connected case. Nothing here may be guessed from appearance or from the stored order alone.

## Remaining work

- Prove (or disprove) that the stored parameter order of `ChainBelt.elements` / `mSplineData` is the item travel direction, by correlating item `chain_offset`/lead/tail data with a line whose input is independently known. If the order is not travel, describe the true encoding instead of assuming it.
- Establish lift transport sense: find the save property or behavior that distinguishes upward from downward (reversed) transport — the corpus fixtures only show placement inversion (`mTopTransform`), not item sense. A reversed-lift fixture (or in-game evidence) is required before any sense arrow is drawn on a lift.
- Build the slot→face anchor table for attachments and machines (class port layout + payload pose from [42](../issues/42-scene-contract.md)/[43](../issues/43-region-occupants.md)): which world face each saved slot is, for mergers, splitters, and the common machines. Method follows the pilot study in [88](88-four-model-visual-pilot.md) (wiki/in-game references, recorded observations, curated table; no shipped game art).
- Catch a connected case: all 15 lifts and 7 pipes in `belt_item_state.sav` have empty `mSnappedPassthroughs` refs. Find a connected/-completes case (or instrument a fixture) before describing chain connectivity.
- Trains (low priority): decide whether consist order in `mTrains` is the travel direction, or mark it out of scope as static.

## Completion

Each of these questions has recorded evidence and a drawn conclusion, or an explicit finding that the evidence is not available and the representation stays unsensed. A sense arrow, port face, or travel claim added without that evidence does not complete this ticket.

## Scope and dependencies

Depends on nothing open; blocks no decision in [97](97-flow-direction-inventory.md) — its resolutions only gate the "sense" layer (arrows, port faces) added on top of the geometry-only representations 97 specified. Parser work needed to expose `ChainBelt.elements` or parse `mSplineData` would be a separate extract change under [42](../issues/42-scene-contract.md), named here as a backlog item, not proposed here.
