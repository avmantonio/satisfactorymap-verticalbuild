# Build artifact

Date: 2026-11-29
Status: settled branch decisions. Named-file UX details remain open (tracked on the branch).
Branch: Build artifact (build-package / 66)
Scope: the transferable package carrying a Build from save A to save B, and its relationship to peer tools; not named-file interaction design.
Package: [Survey peer tools](../issues/05-survey-peer-tools.md) → [Transfer artifact](../issues/03-transfer-artifact.md).

## Problem Statement

Ctrl+C / Ctrl+V already move selected objects between saves in-session, but no file on disk can be kept or sent. The player needs a portable Build package — the editor splices save bytes — without inventing a new object model or adopting the game's blueprint format.

## Solution

Both paths, one payload: the existing clipboard package remains the in-session transfer pipe, and a named file carries that same package under a name for keep/share. Not the game's blueprint, not a new object model.

This document consolidates the settled decisions of the branch ([03](../issues/03-transfer-artifact.md), [05](../issues/05-survey-peer-tools.md)). It is the primary composition unit for the branch.

## User Stories

1. As a pioneer, I want Ctrl+C/V for the same session and a file to keep or share a Build, so that the package travels without losing the spliced-bytes model.
2. As a pioneer, I want the same payload in both paths, so that no capability gap opens between clipboard and file.
3. As a pioneer, I want hidden children to stay out of the package (isolation hole made explicit), so that transfer never invents what the selection cannot see.

## Consolidated Contract

### Artifact (from 03)

- Clipboard-only vs named-file-only vs both: **both**. Ctrl+C/V for same-session/same-machine; a file when the player wants to keep or share the Build. The file is the existing clipboard package with a name.
- Same payload on both paths; not a new object model; not the game's `.sbp` blueprint.
- Existing blob facts apply: JSON + zstd/base64 v2, version-locked to the save; browser caps 50k / 150k / 200 MB; desktop native slots uncapped. Hidden children (e.g. sign poles) are not in the selection and never enter the blob — an isolation hole, not a reason to invent a new format.
- Open (not decided by this spec): named-file UX details — extension, import flow, caps UX. They do not reopen the payload decision.

### Peer context (from 05)

No surveyed tool (SCIM, in-game Designer, Factorio/DSP-style editors) both isolates an existing factory volume well enough and exports it as a portable artifact. The project therefore defines its own artifact rather than adopting a peer format; findings are preserved in `research/peer-tools.md`.

### Acceptance (planned, not passed)

Both paths carry the same payload; a file round-trip of a clipboard copy yields identical pasted bytes. Named-file UX acceptance is due with the open UX decisions, not with this spec.

### Gate

No delivery gate attaches to the payload decision (it is already shipped). Named-file UX implementation remains open.
