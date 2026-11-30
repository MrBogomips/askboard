## ADDED Requirements

### Requirement: One bundle on Node
The session process SHALL build as one plain JavaScript bundle that runs on Node 24.22.1 or later, using no Bun-only API (AD-19). It is the form AskBoard ships, on Node.

#### Scenario: The bundle on Node
- **WHEN** the conformance suite runs the built bundle on Node 24
- **THEN** it passes in each of AD-1's three configurations

### Requirement: The release gate waits for Chromium and Node conformance
Before publishing, a release SHALL fail when the browser suite fails in Chromium on Linux in the nightly cadence's set of files, or the conformance suite fails on Node 24 (NFR-7, AD-1). Firefox and WebKit are not part of the gate.

#### Scenario: A browser test fails in Chromium
- **WHEN** the workflow is dispatched and one browser test of the nightly set fails in Chromium
- **THEN** publishing does not run, and nothing is pushed or released

#### Scenario: A test fails in Firefox or WebKit only
- **WHEN** a smoke test fails in Firefox or WebKit in the weekly run
- **THEN** the run is red and informative, and the release is not blocked

## REMOVED Requirements

### Requirement: One bundle on Bun and Node
**Reason**: Conformance no longer runs the bundle on Bun; replaced by "One bundle on Node".
**Migration**: None.

### Requirement: The release gate runs the end-to-end suites
**Reason**: The gate no longer runs macOS or WebKit; replaced by "The release gate waits for Chromium and Node conformance".
**Migration**: None.

### Requirement: An engine left out of the release gate
**Reason**: The release gate runs Chromium only, so there is no engine to leave out.
**Migration**: None; Issues tracking Firefox or WebKit failures stay open as before.
