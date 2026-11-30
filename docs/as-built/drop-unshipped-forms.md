# As built: `drop-unshipped-forms`

In code and documents since `drop-unshipped-forms` (Issue #280): what existed only for a form AskBoard does not ship is gone.

- **No executable-form code existed.** A search of `packages/*/src`, `scripts/`, `tools/`, `tools/release/`, the workflows and the runners found no launcher, cache, fetch or `bun build --compile`; only documents and one comment in `packages/mod/src/transport.ts` (removed) described them.
- **Spine:** AD-19 is "One plugin, shipped as a Node bundle" (the Executable rule and the licence-exception use removed); AD-22 keeps the session-file prune, diagnostics and environments; AD-11 states that AskBoard's code makes no outbound connection at all; one Deferred entry holds the executable, launcher, cache, fetch, `askboard doctor` and the log-level key. IDs unchanged.
- **Documents:** `SOLUTION-DESIGN.md` (4.10 marked as history, launcher bullets cut), the PRD's NFR-6 and the addendum's exception (used only if the form returns), `docs/README.md`, `AGENTS.md` (Stack, No telemetry), the threat-model skill, `ROADMAP.md`.
- **Spec:** `packaging` loses its "until the launcher replaces it" wording in three requirements.
- **Compute:** `engine/port.ts` is now `engine/types.ts`, the engine's value types and `isEngineError`; `FormulaEngine` is deleted and `createOwnEngine()` returns the exported `OwnEngine` class, which `evaluateGraph` takes as its optional second argument. The `FormulaEngine` type export is gone; no other package used it. Behaviour is identical.
- **Network use that remains:** none in shipped code; the board's own `fetch` and the mod's `$.http.fetch` reach the local API only, and the benchmark's answerer reads the local board.
