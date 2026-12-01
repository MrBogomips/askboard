# UX test proposal 1.0.0: AskBoard against AskUserQuestion on 20 interdependent questions

Proposed on 2026-11-30, not decided. The PO will evaluate it later. Context: the benchmark on #132 found AskBoard 1.2 to 3.1 times more expensive per run on rich questions, with equal correctness; its answers were given by a script, so it did not measure how well and how fast a person decides. This test measures that.

## Design

- **Two equivalent scenarios, A and B.** A person cannot answer the same 20 questions twice. The two scenarios share their structure and differ in content, on neutral material (the repository is public).
- **Crossover.** Half of the participants do A on the board and B in the terminal, the other half the opposite; the order alternates too.
- **Planted dependencies.** Each scenario has a key: about 8 constraints between answers ("choosing X at question 3 rules out option B at question 11") and 3 traps, where the recommended option contradicts an earlier choice. Errors can then be counted.
- **References to documents.** About 6 questions cite requirement IDs the person must look up to answer well.
- **A real agent, fixed content.** The brief holds the 20 decisions already worded. The agent only chooses how to present them, with the same model and the same prompt in both arms.

The difference the test must expose: AskUserQuestion shows at most 4 questions per call, so 20 questions take at least 5 rounds, and an answer already given is corrected only in words.

## Measures

| Measure | How |
|---|---|
| Total time and the person's active time | Transcript timestamps and a screen recording |
| Consistency errors | Constraints violated in the final set, against the key |
| Traps noticed | Out of 3 |
| Revisions | How many answers changed, and the turns and tokens each one costs |
| Outside lookups | How many times the person leaves the tool to open a document |
| Tokens, cost, turns | From the transcript, revisions and clarifications included |
| Perceived workload | NASA-TLX, short form (6 scales), after each arm |
| Ease, and confidence in the choices | Two questions, 1 to 7 |
| Recall | The day after, 5 questions on what was decided and why |

## Participants

- **The PO alone:** a direction, not evidence. The PO built AskBoard and is not a neutral observer.
- **The PO and 3 or 4 colleagues who never used it (recommended):** the least that can be defended, about 40 minutes each.

## Thresholds, fixed before the data

AskBoard costs 1.2 to 3.1 times more, so it is justified only if at least one holds:

- consistency errors are halved;
- time drops by at least 25% with equal errors.

If neither holds, the conclusion is maintenance only. The thresholds are a proposal, to be corrected before the start.

## To prepare

- The two scenarios with their keys, the agent's brief, the questionnaire.
- A script that extracts times, turns and tokens from the transcript (the code in `packages/bench` already reads token counts).
- To verify: whether the board records the instant of each answer; if not, active time comes from the screen recording.

## Open decisions

- Who takes part.
- Whether the thresholds stand.
