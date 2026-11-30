# Design

Relies on AD-1, AD-19 and the Structural Seed; no change in flight is touched.

## Decisions

1. **Layout.** The server had no folder named `core`, `hooks` or `molecules`; `core/` keeps its own `molecules/` subfolder (the expansion code), which is not `src/molecules/` (the shipped definitions). Each folder keeps its `index.ts` as its only entry. Tests sit beside the server's own under `test/<folder>/`.
2. **Folder rules, enforced by `tools/check-imports.ts`.** `core/` imports only `contract` and `compute` and no Node or Bun built-in outside its tests; `hooks/` and `molecules/` import only `contract`; no other unit lists them except `server` (core, hooks), `mcp-tools`, `board-host`, `excerpts`, `snapshot` and `notifier` (core), and `molecule-source` (core, molecules) as before. A relative path into one of the three folders from outside is allowed only when it names the folder or its `index.ts`; the scoped package names are unknown packages. The existing machinery for server unit folders carried over, with one extension: an index-only rule for the three folders.
3. **Type isolation.** `core/` compiled alone with `lib: es2024` and `types: []` as a package; now `packages/server/tsconfig.core.json` does that for `src/core`, `bun run typecheck` runs it, and the workspace test reads it.
4. **Generators.** The skills generator reads the molecules through a `./molecules` export of the server package, so `tools/` imports no file by path.
5. **Dependencies.** The server declares `@askboard/compute`, which `core/` used; the root devDependency on `molecules` becomes one on `server`. `@types/node` already covered `hooks/`.
6. **Tests.** Only paths change (imports, fixture and `hooks/hooks.json` locations). The workspace test's per-package cases become per-folder cases. The molecule-source test's check that the adapter imports only workspace units now also lists the two relative index paths.

## Risks

A deep relative import written later would pass `tsc`; the checker fails it. Version lockstep now covers seven packages, the root and the plugin manifest.
