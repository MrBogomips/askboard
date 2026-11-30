# Design

Relies on AD-1, AD-11, AD-13, AD-19, AD-22; no change in flight is touched.

## Decisions

1. **The spine states what ships.** AD-19 keeps its ID and its Bundle, Hooks, Browsers, Dependencies and Independence rules, retitled "One plugin, shipped as a Node bundle"; its Executable rule and the Bun-executable licence-exception paragraph move to the Deferred entry. AD-22 keeps Diagnostics (stderr log; `askboard doctor` is deferred), Environments (remote hosts, native Windows named WSL, uninstall) and the session-file prune; its Executables rule and the launcher's failed-start answer go.
2. **One Deferred entry.** The existing row on the Bun executable form now carries what moved: executables for four targets, launcher, cache, fetch and SHA-256 check, gzip assets, mirror, `askboard doctor`, the musl prerequisites, the LGPL exception's use. It returns only as a ROADMAP line after 1.0.0.
3. **Telemetry invariant.** Searching `packages/*/src`, `scripts/` and `tools/release/` finds no outbound connection: the mod's `$.http.fetch` and the browser's `fetch` reach the local API and the local board only. So AD-11 and AGENTS.md say AskBoard's own code makes none. The dev-time `check:licences` queries the npm registry and GitHub, and the build downloads dependencies; neither ships.
4. **The licence exception.** NFR-6 and the addendum keep the exception as granted but say it applies only if the executable form returns.
5. **Port removal.** `FormulaEngine` has one implementation. The value types (`EngineCell` and the rest) stay, in `engine/types.ts`, because the interpreter, functions and `evaluateGraph` use them and `index.ts` exports them. `evaluateGraph(graph, engine = createOwnEngine())` keeps its optional engine, typed as the `OwnEngine` class, so a test can record what the adapter loads.
6. **Specs.** The packaging requirements for the server entry, the bundle and the hooks file lose their "until the launcher and executable replace it" wording.

## Risks

None for behaviour: the compute, core and widgets tests run unchanged apart from the spy in `evaluate.test.ts`, which subclasses `OwnEngine`.
