# Simplification plan 1.0.0

Decided by the PO on 2026-11-30 after a simplification review. This file is the run's source of truth: a session that resumes the run reads it first and updates the status table at the end.

## Why

Measured on `origin/main` on 2026-11-30:

- 105,000 lines of source against 236,000 of tests; `tools/` holds 9,000 lines plus 18,000 of tests of the tools.
- In the last 12 changes, production code is 9-22% of a pull request: per source line, 2.9 lines of tests and 1.6 of OpenSpec artifacts.
- 25% of the last 150 commits are archive pull requests; 37% are product.
- CI fails in 40% of its runs and the nightly e2e in about half.
- Six of the ten packages have one consumer or none.
- The five widgets left for 1.0.0 and #90 repeat what a published page already does.

## The PO's decisions

| Decision | Answer |
|---|---|
| Integration | Branch `simplify` from `origin/main`. Each step is a pull request into `simplify`, merged by the agent when its gate is green. `main` is untouched; the PO merges or drops one pull request `simplify` → `main`. |
| Scope | #125 to #129 and #90 move to after 1.0.0 and stay open. 1.0.0 has 13 widgets. |
| Tree, Gantt, Table | Not touched in this run. An Issue with the data asks the PO whether they stay editable. |
| Benchmark #132 | The agent takes over `early-benchmark`, completes it and runs the light benchmark under a spending cap. |

## Defaults the agent takes (the PO may overrule any of them)

- **Benchmark cap:** 20 USD of model spend, on the cheapest model the protocol in `addendum.md` allows; the run stops at the cap and reports what it measured.
- **Gate of a step:** `bun run check:agent` and `openspec validate --all --strict` green, on CI when it runs for pull requests into `simplify`, otherwise locally; plus the Chromium smoke set when the step touches `packages/view`, `packages/widgets` or the browser harness.
- **Runtime kept for conformance:** Node, the shipped form. The Bun runs go.
- **Browser engines:** Chromium is the gate and the nightly. Firefox and WebKit run the smoke set weekly, informative.
- **Small-change lane:** a change under 150 added source lines that alters no requirement, AD or schema needs no OpenSpec change: an Issue, tests, a pull request.
- **Archive:** the last commit of the change's own pull request, not a second pull request.
- **A step that fails its gate twice after a fix** is parked: its pull request stays open as a draft, an Issue says why, and the run goes on with the steps that do not depend on it.
- **Never in this run:** a push or merge to `main`, a force-push, a release, a version bump, a change to Tree, Gantt, Table or `compute`'s behaviour, a touch to the `ui-ux-review` worktree or to pull request #276.

## Steps

Steps 1, 3 and 7 start together; the others follow in order, because each rewrites files the next one reads.

| # | Step | What changes | Depends on |
|---|---|---|---|
| 0 | Set up | Branch `simplify`, this plan committed on it. | |
| 1 | Process | `AGENTS.md`, `openspec/config.yaml`, `askboard-delivery`: the small-change lane, the archive in the same pull request, a cap on `tasks.md` (one line per task, no prose), a row in `docs/harness-history.md`. | 0 |
| 2 | CI and tests | Chromium as gate and nightly; Firefox and WebKit weekly smoke; conformance on Node only; the open `source:e2e` Issues sorted into fixed, quarantined, or moot because their engine left the gate. | 1 |
| 3 | Scope | `ROADMAP.md` and the PRD: 13 widgets for 1.0.0; #125 to #129 and #90 moved to after 1.0.0 with a comment. | 0 |
| 4 | Unshipped configurations | Codex interop (the `setup.sh` block, the `codex` CI job, the AGENTS section); the Bun executable, its launcher and cache (AD-19 and AD-22 amended in place); the `FormulaEngine` port, the own engine called directly. | 2 |
| 5 | Tools | Remove the checks that guard nothing shipped once steps 2 and 4 are in (test-timing tables, shard merging, engine-specific runner options); keep `check:imports`, `check:licences`, `check:skills` and the chunk-size guard. The step lists what it removed and the lines saved. | 4 |
| 6 | Packages | Ten packages to seven: `core`, `hooks` and `molecules` move into `server` as folders; AD-1's diagram and `check:imports` follow. Behaviour unchanged, proven by the unchanged test suite. | 5 |
| 7 | Benchmark | `early-benchmark` rebased on `simplify`, completed, run under the cap; the result on #132. | 0 |
| 8 | Hand over | One pull request `simplify` → `main` with the lines removed per step and what is left; the Issue on Tree, Gantt and Table; an Issue listing the browser cases worth moving to unit tests (not done in this run). | all |

## Status

Run closed on 2026-11-30. Against `main`: 401 files changed, 1,546 lines added, 2,245 removed. Most of the removal is tooling and workflows (1,232 lines); production source is nearly unchanged in size, because the executable form had no code and the three folded packages moved rather than shrank.

| # | State | Pull request | Notes |
|---|---|---|---|
| 0 | done | | |
| 1 | done | #277 | |
| 2 | done | #281 | E2E jobs: nightly 22 to 9, weekly 19 to 5, release about 31 to 9. The release gate is Chromium full too |
| 3 | done | #279 | #278 asks whether Tree, Gantt and Table stay editable |
| 4 | done | #282, #286 | No executable-form code existed (documents only). The harness's Codex port is gone: 856 lines |
| 5 | done | #291 | Little was dead: 436 lines of source and workflow, 189 of tests. #290 lists the live tools for the PO's decision |
| 6 | done | #288 | Ten packages to seven; AD-1's rules kept as folder rules |
| 7 | done | #283 | Plain questions on one model only: AskBoard costs 7.6 times AskUserQuestion per 100 questions. Rich questions and two models are left, see #132 |
| 8 | done | | The pull request `simplify` to `main` |

## Left to the PO

- Merge or drop the pull request `simplify` to `main`. It closes #280, #284, #285 and #289.
- #278: do Tree, Gantt and Table stay editable?
- #290: which build and check tools to keep.
- #287: moving browser cases to unit tests would save 10-14% of the browser lines, not more.
- #132: the benchmark on rich questions, and on the two other models (a run the session's permission check refused).
- Eleven `source:e2e` Issues fail only on Firefox or WebKit in files outside the smoke set; they can no longer be observed and wait to be closed: #244, #207, #206, #205, #204, #201, #200, #174, #145, #144, #192.
- The unit tests are load-sensitive: under a busy machine `check:agent` failed on a different timing test at each run (#219 is one of them); CI was green.
- The browser suites still start the session process on Bun while conformance runs on Node.
- `openspec/specs/view-and-widgets/spec.md` line 2814 still names WebKit in a rendering-time requirement.

## Round two (2026-11-30 to 2026-12-01)

The PO's answers on the list above: the pull request `simplify` to `main` merged (#293); Tree, Gantt and Table stay editable (#278 closed); the benchmark stays; the eleven Firefox and WebKit Issues stay open, to be judged again if those engines return; the release gate on Chromium alone is accepted.

| Work | State | Pull request | Notes |
|---|---|---|---|
| Browser cases to unit tests | merged into `simplify-2` | #296 | 19 cases moved; about 300 lines saved. #287 stays open, with the advice to stop there |
| Rich-question benchmark | merged into `simplify-2` | #297 | Cases R1 to R3 on two models: AskBoard costs 1.2 to 3.1 times more per run, correctness equal. Results on #132 |
| `simplify-2` to `main` | open, green | #298 | The PO merges or drops it |
| Trim of the tools' tests | open, green | #295 | A proposal, the answer to #290: about 2,620 lines fewer |

Left to the PO after round two: #298 and #295; #132, #287 and #290; the UX test proposed in `drafts/ux-test-proposal-1.0.0.md`; a trial of the WBS as a skill of the sibling `pm-artifacts` plugin, measured on case R3, handed to another session.
