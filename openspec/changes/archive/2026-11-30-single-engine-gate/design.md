## Context

The matrix is decided and in force (#281; `.github/AGENTS.md`): Chromium gates pull requests, the nightly and the release; Firefox and WebKit run the smoke set weekly on macOS and inform; conformance runs on Node 24 in the three configurations of AD-1.

## Decisions

- Text only: each delta restates the requirement as the workflows now behave; scenarios about the product's behaviour in each engine are untouched.
- "One bundle on Bun and Node" is replaced by "One bundle on Node": the bundle still takes no Bun-only API, but no suite runs it on Bun.
- The release gate follows `release.yml`: the nightly cadence's set on Linux (`e2e-release`). The engine exception has nothing left to except, so it is removed, not reworded; the gate requirement is replaced under a new name.
- The keyboard-navigation requirement keeps its point (WebKit's Tab on macOS needs the system setting) for the weekly run only.
- Spine: Tests row (browser engines, cadence, Node 24, conformance runtime) and the CI diagram label amended in place; the Node table entry says CI runs 24. No AD changes; the solution design repeats no matrix.

## Changes in flight

None touch these requirements.
