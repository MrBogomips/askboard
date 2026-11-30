# Proposal

## Why

Issue: #280

AskBoard ships one form: the Node bundle that `scripts/askboard` starts. AD-19 and AD-22 still decide a Bun-compiled executable with a launcher, an executable cache and a checksum-checked fetch, and no code, test or workflow implements any of it. The same text makes AGENTS.md and AD-11 name a launcher fetch as the one outbound connection, which does not happen. Separately, `compute` hides its own engine behind a `FormulaEngine` port that nothing else implements. The PO decided on 2026-11-30 (simplification plan, step 4) to remove both. Serves FR-28, NFR-1, NFR-6, NFR-9, AD-11, AD-13, AD-19, AD-22.

## What Changes

- **Executable form.** AD-19 states the Node bundle started by `scripts/askboard` as the decision; AD-22 keeps the prune of session files, diagnostics to stderr and the environments, and drops the launcher, the cache, the fetch, the mirror and the musl notes. The executable, its launcher, cache and fetch, `askboard doctor` and the LGPL exception's use become one entry of the spine's Deferred section; it may return after 1.0.0 as a ROADMAP line.
- **No outbound connection.** AD-11, AGENTS.md and the threat-model skill say AskBoard's own code makes none. The only network use left is the dev-time `check:licences` and the build.
- **Port.** `compute` calls its own engine directly: the `FormulaEngine` interface is deleted, `port.ts` becomes `types.ts` (the engine's value types), `createOwnEngine` returns the engine class. Behaviour is identical.
- **Documents.** SOLUTION-DESIGN.md, the PRD and addendum, `docs/README.md` follow. One comment in `packages/mod` that promised the launcher is dropped.

## Impact

- No behaviour changes; the packaging spec drops its future-launcher wording (delta spec).
- No schema, package or public export used elsewhere changes; the `FormulaEngine` type export goes.
