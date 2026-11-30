# Proposal

Issue: #284

## Why

#281 made Chromium the only gating engine and put conformance on Node 24 alone. The specs and the architecture spine still state the old matrix: conformance on Bun, a release gate in WebKit with a Firefox exception, a macOS keyboard-navigation requirement for every engine.

## What Changes

- Conformance runs on Node 24 only (the bundle still uses no Bun-only API): `packaging` One bundle requirement, replaced; `view-and-widgets` Atoms end to end.
- The release gate runs the nightly cadence's set in Chromium and conformance on Node 24; the requirement "An engine left out of the release gate" is removed (`packaging`).
- The macOS keyboard-navigation requirement applies to the weekly smoke set in Firefox and WebKit, informative (`view-and-widgets`).
- The spine's Tests row, Node entry and CI diagram follow (AD IDs unchanged); the PRD and the solution design state no matrix.

## Capabilities

### New Capabilities

### Modified Capabilities
- `packaging`: the bundle's conformance runtime, the release gate, the engine exception removed.
- `view-and-widgets`: atoms' conformance runtime, the keyboard-navigation requirement's scope.

## Impact

Specs and `ARCHITECTURE-SPINE.md` only; no code. Serves NFR-7 and AD-1, AD-19 as stated there. Record: `docs/as-built/single-engine-gate.md`.
