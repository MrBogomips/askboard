# Design

Relies on AD-17 (the benchmark), AD-10 (fail closed) and AD-1 (`bench` imports only `@askboard/contract`). Changes in flight touched: `early-benchmark` (merged, not yet archived), whose spec is not in `openspec/specs/`; this change therefore adds a capability instead of modifying its requirements.

## Decisions

1. **Whole-task measures.** A rich case is one job from the first request to the final reply, so tokens, turns, wall time and cost are summed over the session (usage once per `requestId`, as in the addendum); cost, turns and wall time are the run's own final figures.
2. **Equal batch sizes.** The addendum compares arms at equal batch sizes, at most 4 questions per AskUserQuestion call; the prompt asks for as few calls or asks as possible in both arms, so AskUserQuestion needs two or more rounds for R1 and R2.
3. **One answerer for any ask the agent builds.** The board answerer answers every question it finds, also inside areas, in one `act`, by option labels (a trailing "(Recommended)" ignored); in the question's table it sets the estimate column, a number column nobody computes, in the rows named by key, whatever item IDs the agent chose. The AskUserQuestion hook answers a planned review in the words the plan gives, which carry the same corrections.
4. **Correctness is a fixed reply.** Each case ends with lines `KEY: value`; `checkReply` compares them with the expected values (numbers as numbers) and names each missing or wrong line. A wrong reply is a valid run that is not correct; a run whose question the script does not hold, whose board did not end answered, that timed out or did not ask through its tool is invalid.
5. **Break-even.** AskBoard's extra context is the median input of the request that emits the first ask, AskBoard arm minus AskUserQuestion arm; it is priced as one cache write plus a read per later request (addendum cost model) and set against the saving per question net of it.
6. **Fairness.** Same model, effort, cache TTL, tool search and prompt apart from the tool sentences; `ENABLE_CLAUDEAI_MCP_SERVERS=false` and the same plugin and skill loading in every arm; both arms may `Read`; the AskBoard prompt is not tuned.

## Risks

- An agent that paraphrases an option label makes the run invalid; invalid runs are listed, never dropped.
- The scripted board answers within a second; wall times therefore hold no human thinking time.
