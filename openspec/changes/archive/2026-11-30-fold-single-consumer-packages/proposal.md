# Proposal

## Why

Issue: #285

`packages/core` (`ask-core`), `packages/hooks` and `packages/molecules` each have exactly one consumer, `packages/server`, which composes them into the one shipped bundle. Three workspace packages, three manifests and three type configurations serve no second importer. The PO decided on 2026-11-30 (simplification plan, step 6) to fold them into the server. Serves AD-1; FR-31 and NFR-6 are untouched.

## What Changes

- **Layout.** `packages/core`, `packages/hooks` and `packages/molecules` become `packages/server/src/core/`, `src/hooks/` and `src/molecules/`, their tests `packages/server/test/core/`, `test/hooks/` and `test/molecules/`, moved with `git mv`. Seven packages remain.
- **Boundaries kept as folder rules.** AD-1's edges for the three units stay in `tools/check-imports.ts`; the rest of the server reaches a folder only through its `index.ts`. `core/` still compiles with no DOM, Node or Bun types, under `packages/server/tsconfig.core.json`.
- **Lists of packages follow:** workspace and lockfile, typecheck script, the workspace and release tests, the skills generator's import, the spine (paradigm table, AD-1, Consistency Conventions, Structural Seed), `AGENTS.md`, `tools/AGENTS.md`, `README.md` and the project skills.

## Impact

- No behaviour changes; no test's assertions change. The import check gains 18 tests for the folder rules.
- `@askboard/core`, `@askboard/hooks` and `@askboard/molecules` no longer exist; the generators read the molecules as `@askboard/server/molecules`.
- No delta spec: no requirement in `openspec/specs/` names the packages.
