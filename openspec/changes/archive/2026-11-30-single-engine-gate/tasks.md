## 1. Specs and spine

- [x] 1.1 Delta for `packaging`: replace the bundle and release-gate requirements, remove the engine exception. Verify: `openspec validate single-engine-gate --strict`.
- [x] 1.2 Delta for `view-and-widgets`: modify Atoms end to end and the keyboard-navigation requirement. Verify: the same.
- [x] 1.3 Amend the spine's Tests row, Node entry and CI diagram label in place. Verify: `grep -n "Node 24 and 26\|on Bun" ` finds none in the spine.

## 2. Records

- [x] 2.1 Write `docs/as-built/single-engine-gate.md`. Verify: `bun run check:agent`.
