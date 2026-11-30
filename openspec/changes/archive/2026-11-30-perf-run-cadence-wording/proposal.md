# Proposal

Issue: #289

## Why

The weekly run now runs only the smoke set in Firefox and WebKit; it measures no perf. The perf requirements still say the perf pass runs in "the nightly or weekly run" and that "the weekly run" measures a Table edit on the macOS runner.

## What Changes

- "Timed bounds judged in the perf pass": the Markdown test machine scenario names the nightly run alone.
- "Timed bounds on a hosted runner": the macOS scenario says the perf pass on a macOS runner, not the weekly run.

## Capabilities

### Modified Capabilities
- `view-and-widgets`: wording of two perf requirements; no behaviour changes.

## Impact

Spec text only. Record: `docs/as-built/perf-run-cadence-wording.md`.
