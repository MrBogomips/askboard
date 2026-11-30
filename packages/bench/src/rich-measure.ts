// One rich run measured (rich-benchmark design): the session's totals, not per ask, since a rich
// question is one piece of work from the first request to the agent's final reply. Tokens are the
// transcripts' usage counted once per request; cost, turns and time are the run's own figures.

import { ASKBOARD_ASK, AUQ } from "./measure.ts";
import { checkReply, type RichArm, type RichId } from "./rich.ts";
import type { Init, Transcript } from "./transcript.ts";

export type RichInput = {
  readonly caseId: RichId;
  readonly arm: RichArm;
  readonly run: number;
  readonly main: Transcript | undefined;
  /** The answerers' record lines. */
  readonly records: readonly unknown[];
  readonly init: Init | undefined;
  readonly timedOut: boolean;
  readonly interrupted?: boolean;
  readonly exitCode: number | null;
};

export type RichMeasure = {
  readonly caseId: RichId;
  readonly arm: RichArm;
  readonly run: number;
  readonly valid: boolean;
  readonly reason?: string;
  readonly requests: number;
  /** Input of every request, cached or not. */
  readonly tokensIn: number;
  /** Output of every request, thinking included. */
  readonly tokensOut: number;
  readonly turns: number;
  readonly wallMs: number;
  readonly costUsd?: number;
  /** Ask or AskUserQuestion calls. */
  readonly asks: number;
  /** Input of the request that emits the first ask: what the agent carries when it asks. */
  readonly contextAtFirstAsk?: number;
  readonly complete: boolean;
  readonly correct: boolean;
  readonly problems: readonly string[];
};

type Row = Record<string, unknown>;
const rowsOf = (records: readonly unknown[]): Row[] =>
  records.filter((r): r is Row => typeof r === "object" && r !== null);

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

const invalidReason = (input: RichInput, asks: number): string | undefined => {
  const { arm, init } = input;
  if (input.interrupted === true) return "interrupted";
  if (input.timedOut) return "timed out";
  if (input.main === undefined) return "no transcript";
  if (init?.result === undefined) return "the session ended without a result";
  if (init.result.isError) return `the session ended with ${init.result.subtype}`;
  const records = rowsOf(input.records);
  if (records.some((r) => r.kind === "permission" && r.behavior === "deny")) {
    return "the host denied a tool";
  }
  const board = records.find((r) => r.kind === "board" && r.outcome !== "answered");
  if (board !== undefined) return `a board ended ${String(board.outcome)}`;
  const deviated = records.some(
    (r) =>
      (r.kind === "board" && r.matched === false) ||
      (r.kind === "auq-hook" && Array.isArray(r.matched) && r.matched.includes(false)),
  );
  if (deviated) return "the agent asked a question the script does not hold";
  if (asks === 0) {
    return `the agent did not ask through ${arm === "askboard" ? "AskBoard" : "AskUserQuestion"}`;
  }
  return undefined;
};

export const measureRich = (input: RichInput): RichMeasure => {
  const requests = input.main?.requests ?? [];
  const isAsk = (name: string) =>
    input.arm === "askboard" ? ASKBOARD_ASK.test(name) : AUQ.test(name);
  const asking = requests.filter((request) => request.calls.some((call) => isAsk(call.name)));
  const asks = sum(
    asking.map((request) => request.calls.filter((call) => isAsk(call.name)).length),
  );
  const reason = invalidReason(input, asks);
  const result = input.init?.result;
  const checked = checkReply(input.caseId, result?.text ?? "");
  const first = asking[0]?.totalInput;
  return {
    caseId: input.caseId,
    arm: input.arm,
    run: input.run,
    valid: reason === undefined,
    ...(reason === undefined ? {} : { reason }),
    requests: requests.length,
    tokensIn: sum(requests.map((request) => request.totalInput)),
    tokensOut: sum(requests.map((request) => request.output)),
    turns: result?.turns ?? requests.length,
    wallMs: result?.durationMs ?? 0,
    ...(result?.costUsd === undefined ? {} : { costUsd: result.costUsd }),
    asks,
    ...(first === undefined ? {} : { contextAtFirstAsk: first }),
    ...checked,
  };
};
