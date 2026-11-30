# As built: `fold-single-consumer-packages`

Since `fold-single-consumer-packages` (Issue #285) the workspace has seven packages: `core`, `hooks` and `molecules`, each with the session process as its only consumer, are folders of `packages/server`.

| Was | Is |
| --- | --- |
| `packages/core/src`, `test` (`@askboard/core`) | `packages/server/src/core/`, `packages/server/test/core/` |
| `packages/hooks/src`, `test` (`@askboard/hooks`) | `packages/server/src/hooks/`, `packages/server/test/hooks/` |
| `packages/molecules/src`, `test` (`@askboard/molecules`) | `packages/server/src/molecules/`, `packages/server/test/molecules/` |

- **Entries:** each folder's `index.ts`. The rest of the server imports it by a relative path (`../core/index.ts`); the generators in `tools/build/skills` import `@askboard/server/molecules`, an export of the server package.
- **Folder rules** in `tools/check-imports.ts`: `core/` imports only `contract` and `compute`, with no Node or Bun built-in and no type reference outside its tests; `hooks/` and `molecules/` import only `contract`; a path from outside into one of the three must name the folder or its `index.ts`; `@askboard/core|hooks|molecules` fail as unknown packages. `core/` keeps its own `tsconfig` (`packages/server/tsconfig.core.json`: `lib: es2024`, `types: []`), run by `bun run typecheck`.
- **Name clash avoided:** `src/core/molecules/` (the expansion code) is unrelated to `src/molecules/` (the shipped definitions).
- **Dependencies:** the server declares `@askboard/compute`; the root devDependency `@askboard/molecules` became `@askboard/server`.
- **Tests:** same cases, assertions unchanged, paths changed; the workspace test checks folders where it checked packages; 18 cases were added for the folder rules.
