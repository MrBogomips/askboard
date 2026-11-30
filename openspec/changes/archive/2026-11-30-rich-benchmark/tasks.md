# Tasks

## 1. Cases, scripted users, measure, report

- [x] 1.1 `packages/bench/src/rich.ts`: R1 to R3, prompts, plan and reply check. Tests first: `test/rich.test.ts`. Verify: `bun test packages/bench/test/rich.test.ts`.
- [x] 1.2 `answerer/rich-board.ts` and `board.ts`: one act for several questions and table edits. Tests first: `test/rich-board.test.ts`, `test/board-answerer.test.ts`. Verify: both pass.
- [x] 1.3 `answerer/auq.ts`: an entry's `detail` as the answer. Tests first: `test/auq-answerer.test.ts`. Verify: passes.
- [x] 1.4 `rich-measure.ts`, `rich-report.ts`, `transcript.ts` result figures. Tests first: `test/rich-measure.test.ts`, `test/rich-report.test.ts`. Verify: both pass.
- [x] 1.5 `command.ts`, `run.ts`, `settings.ts`, `cli.ts`: `--cases R1,R2,R3`, Read in both arms, project files. Tests first: `test/command.test.ts`, `test/settings.test.ts`. Verify: both pass.

## 2. Documents and the run

- [x] 2.1 Addendum measurement protocol and SOLUTION-DESIGN §7: the three cases. Verify: `openspec validate --all --strict --no-interactive`.
- [x] 2.2 Run R1 to R3 on Haiku, then Sonnet if the budget allows; comment on Issue #132. Verify: the comment holds the table, break-even, invalid runs and spend.
- [x] 2.3 `docs/as-built/rich-benchmark.md`; sync and archive as the last commit. Verify: `openspec validate --all --strict --no-interactive` and `bun run check:agent`.
