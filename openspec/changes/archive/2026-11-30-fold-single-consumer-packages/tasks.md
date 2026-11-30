## 1. Move

- [x] 1.1 `git mv` `packages/core` into `packages/server/src/core` and its tests into `test/core`, fixing import and fixture paths; Verify: `bun run typecheck`.
- [x] 1.2 `git mv` `packages/hooks` into `packages/server/src/hooks` and its tests into `test/hooks`; Verify: `bun test packages/server/test/hooks`.
- [x] 1.3 `git mv` `packages/molecules` into `packages/server/src/molecules` and its tests into `test/molecules`; Verify: `bun test packages/server/test/molecules`.

## 2. Configuration

- [x] 2.1 Update the server and root manifests, `bun.lock`, the typecheck script and add `packages/server/tsconfig.core.json`; Verify: `bun run typecheck`.
- [x] 2.2 Point the skills generator at `@askboard/server/molecules`; Verify: `bun run check:skills` reports no drift.
- [x] 2.3 Adapt the workspace, release-version, nested-items, changed-paths and licence tests to the seven packages; Verify: `bun test tools`.

## 3. Boundaries

- [x] 3.1 Make `tools/check-imports.ts` enforce the three folders as units with the index-only rule; Verify: `bun run check:imports`.
- [x] 3.2 Adapt `tools/check-imports.test.ts` and add the folder-rule cases; Verify: `bun test tools/check-imports.test.ts`.

## 4. Documents

- [x] 4.1 Amend the spine (paradigm table, AD-1, Consistency Conventions, Structural Seed) in place; Verify: no `packages/core`, `packages/hooks` or `packages/molecules` left in it.
- [x] 4.2 Align `AGENTS.md`, `tools/AGENTS.md`, `README.md` and the project skills; Verify: grep for the old paths and "ten packages" finds none outside history.
- [x] 4.3 Write `docs/as-built/fold-single-consumer-packages.md`; Verify: it exists.

## 5. Verify

- [x] 5.1 Run `bun run check:agent`, `openspec validate --all --strict --no-interactive`, `bun run build` and `bun run test:e2e:smoke`; Verify: all green.
