import { describe, expect, test } from "bun:test";
import { RICH_CASES } from "../src/rich.ts";
import { measureRich, type RichInput } from "../src/rich-measure.ts";
import type { Request, Transcript } from "../src/transcript.ts";

const request = (index: number, input: number, output: number, tool?: string): Request => ({
  key: `r${index}`,
  index,
  start: 1_000 * index,
  output,
  thinking: undefined,
  totalInput: input,
  calls: tool === undefined ? [] : [{ id: `t${index}`, name: tool, input: {}, at: 1_000 * index }],
  hasText: tool === undefined,
});

const transcript = (requests: Request[]): Transcript => ({
  requests,
  results: new Map(),
  observed: { versions: [], models: [], efforts: [], cacheWrites: { "5m": 0, "1h": 0 } },
});

const reply = Object.entries(RICH_CASES.R1.expected)
  .map(([key, value]) => `${key}: ${value}`)
  .join("\n");

const input = (patch: Partial<RichInput> = {}): RichInput => ({
  caseId: "R1",
  arm: "auq",
  run: 1,
  main: transcript([
    request(0, 5_000, 40, "AskUserQuestion"),
    request(1, 5_400, 30, "AskUserQuestion"),
    request(2, 5_900, 90),
  ]),
  records: [
    { kind: "auq-hook", questions: 4, matched: [true, true, true, true] },
    { kind: "auq-hook", questions: 4, matched: [true, true, true, true] },
  ],
  init: {
    model: "m",
    version: "1",
    tools: [],
    mcpServers: [],
    plugins: [],
    skills: [],
    result: {
      subtype: "success",
      isError: false,
      costUsd: 0.0123,
      turns: 4,
      durationMs: 9_000,
      text: reply,
    },
  },
  timedOut: false,
  exitCode: 0,
  ...patch,
});

describe("measureRich", () => {
  test("sums the session's requests, takes the run's own cost, turns and time, and checks the reply", () => {
    expect(measureRich(input())).toMatchObject({
      valid: true,
      tokensIn: 16_300,
      tokensOut: 160,
      requests: 3,
      turns: 4,
      wallMs: 9_000,
      costUsd: 0.0123,
      asks: 2,
      contextAtFirstAsk: 5_000,
      complete: true,
      correct: true,
    });
  });

  test("a wrong reply is a valid run that is not correct", () => {
    const init = input().init;
    const measured = measureRich(
      input({
        init: init && { ...init, result: init.result && { ...init.result, text: "D1: Nonsense" } },
      }),
    );
    expect(measured).toMatchObject({ valid: true, complete: false, correct: false });
    expect(measured.problems.length).toBeGreaterThan(0);
  });

  test("a question outside the plan, a missing ask, a timeout and a denied permission each invalidate the run, with the reason", () => {
    const deviated = [{ kind: "auq-hook", questions: 1, matched: [false] }];
    expect(measureRich(input({ records: deviated }))).toMatchObject({
      valid: false,
      reason: "the agent asked a question the script does not hold",
    });
    expect(
      measureRich(input({ main: transcript([request(0, 5_000, 20)]), records: [] })),
    ).toMatchObject({ valid: false, reason: "the agent did not ask through AskUserQuestion" });
    expect(measureRich(input({ timedOut: true }))).toMatchObject({
      valid: false,
      reason: "timed out",
    });
    const denied = [{ kind: "permission", tool: "Bash", behavior: "deny" }];
    expect(measureRich(input({ records: denied }))).toMatchObject({
      valid: false,
      reason: "the host denied a tool",
    });
  });

  test("an AskBoard board that was not answered invalidates the run", () => {
    const records = [{ kind: "board", outcome: "timeout", matched: true }];
    const main = transcript([request(0, 7_000, 300, "mcp__plugin_askboard_askboard__ask")]);
    expect(measureRich(input({ arm: "askboard", main, records }))).toMatchObject({
      valid: false,
      reason: "a board ended timeout",
    });
  });
});
