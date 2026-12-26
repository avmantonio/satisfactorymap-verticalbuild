# Build package — full campaign strand

Date: 2026-11-29
Status: settled branch decisions. Named-file UX details remain open.
Strand: build-package
Scope: the full campaign strand, closed 2026-11-29.
Package: branch 66 ([Build artifact](viewer-66-build-artifact.md)).

## Problem Statement

A Build must travel between saves as bytes the editor already splices — keepable, shareable — without a new object model, without the game's blueprint format, and without opening a clipboard/file capability gap.

## Solution

One payload, two paths: the existing clipboard package for in-session transfer and a named file carrying that same package. Per the [Build artifact branch spec](viewer-66-build-artifact.md), which this strand spec composes unchanged.

## User Stories

1. As a pioneer, I want Ctrl+C/V and a named file to carry identical payloads, so that keep/share loses nothing.
2. As a pioneer, I want version-locked blobs with the documented caps, so that oversized transfers fail explicitly instead of corrupting.

## Consolidated Contract

The branch 66 spec is the contract: both paths, same payload (JSON + zstd/base64 v2, version-locked to the save); browser caps 50k / 150k / 200 MB; desktop native slots uncapped; hidden children never enter the blob; no peer format adopted (05); named-file UX (extension, import flow, caps UX) open and outside this closure.

## Exclusions

Named-file UX implementation, in-game `.sbp` as the package, any second object model. New sharp questions graduate into this strand as new tickets (no other build-package branch exists today).

## Acceptance

Planned, not passed: clipboard/file round-trip yields identical pasted bytes. UX acceptance is due with the open UX decisions.

## Gate

None attaches to the payload decision (already shipped). This spec closes the strand; named-file UX remains open work, reopenable by design.
