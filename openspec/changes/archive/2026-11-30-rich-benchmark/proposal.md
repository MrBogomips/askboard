# Proposal

## Why

The first light-benchmark run (S1 and S6, plain questions) showed AskBoard losing to AskUserQuestion on every plain-question measure but one, as R5 warned. Whether the product is worth having rests on rich questions (many interdependent decisions, choices citing documents by bare IDs, a plan or table to review and edit), and the benchmark protocol defines no rich case: SOLUTION-DESIGN §7's S2 to S7 need widgets and batching the early benchmark did not have, and none is a scripted comparison of whole tasks.

Issue: #132

## What Changes

- **Three rich cases**, R1 to R3, in the addendum's measurement protocol and SOLUTION-DESIGN §7, each run in both arms: R1 eight interdependent decisions with recommended options, R2 five choices citing requirement IDs whose text is in a project file, R3 a 12-row work-breakdown table to review, correct in two estimates and approve. Serves FR-32, SM-1 to SM-4, SM-C1, R5.
- **Same task, same scripted answers, checkable result:** one prompt for both arms except the sentences naming the tool; one scripted user per case (a board answerer that answers in one act and edits table cells; an AskUserQuestion hook that answers in the words a user would type); the agent ends with a fixed reply format that `bench` checks for completeness and correctness.
- **Measured per run, not per ask:** tokens in and out, turns, wall time, the run's own cost, ask calls and correctness; per case and arm the medians and ranges, the cost per question and per 100, every invalid run with its reason, the spend, and the break-even of AskBoard's extra context.
- **Command:** `run --cases R1,R2,R3`; the plain cases and their report are unchanged.

## Capabilities

### New Capabilities

- `rich-benchmark`: the rich cases, their scripted users and checks, and their report.

## Impact

- `packages/bench`: new `rich.ts`, `rich-measure.ts`, `rich-report.ts`, `answerer/rich-board.ts`; small changes to `board.ts`, `auq.ts`, `command.ts`, `run.ts`, `settings.ts`, `transcript.ts`, `cli.ts`.
- `docs/prd-askboard-2026-10-25/addendum.md` (measurement protocol) and SOLUTION-DESIGN §7: the three cases. No PRD requirement, AD or schema changes.
