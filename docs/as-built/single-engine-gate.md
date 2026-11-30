# single-engine-gate

Aligns the specs and the architecture spine with the CI matrix decided in #281 (Issue #284). Text only; no code.

- `openspec/specs/packaging/spec.md`: "One bundle on Node" replaces "One bundle on Bun and Node" (conformance on Node 24 only); "The release gate waits for Chromium and Node conformance" replaces "The release gate runs the end-to-end suites"; "An engine left out of the release gate" is removed.
- `openspec/specs/view-and-widgets/spec.md`: "Atoms end to end" names Node 24 alone; "Keyboard cases with the platform's keyboard navigation" now concerns the weekly smoke run in Firefox and WebKit on macOS.
- `docs/architecture-askboard-2026-10-27/ARCHITECTURE-SPINE.md`: the Tests row (engines, cadence, Node 24), the Node stack entry and the CI diagram label; AD IDs unchanged.
- Scenarios that describe the product's behaviour in each engine are untouched.
- Left as it was: the perf requirement's wording "nightly or weekly run" (`view-and-widgets`), which a later change may tidy.
