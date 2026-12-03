import { describe, expect, test } from "bun:test";
import type { RichArm } from "../src/rich.ts";
import type { RichMeasure } from "../src/rich-measure.ts";
import { buildRichReport, renderRichMarkdown } from "../src/rich-report.ts";

const measure = (arm: RichArm, run: number, patch: Partial<RichMeasure> = {}): RichMeasure => ({
  caseId: "R2",
  arm,
  run,
  valid: true,
  requests: 10,
  tokensIn: arm === "askboard" ? 100_000 : 60_000,
  tokensOut: arm === "askboard" ? 3_000 : 1_500,
  turns: 9,
  wallMs: arm === "askboard" ? 40_000 : 30_000,
  costUsd: arm === "askboard" ? 0.05 + run / 1_000 : 0.04,
  asks: 1,
  contextAtFirstAsk: arm === "askboard" ? 12_000 : 6_000,
  complete: true,
  correct: true,
  problems: [],
  ...patch,
});

const runs = (arm: RichArm, n: number, patch: Partial<RichMeasure> = {}) =>
  Array.from({ length: n }, (_, i) => measure(arm, i + 1, patch));

describe("buildRichReport", () => {
  const measures = [
    ...runs("askboard", 4),
    measure("askboard", 5, { valid: false, reason: "timed out" }),
    ...runs("auq", 5),
  ];
  const report = buildRichReport(measures, { model: "claude-haiku-5-5", runId: "x" });

  test("one row per case and arm: valid of runs, medians with their range, per question and per 100", () => {
    const row = report.rows.find((entry) => entry.arm === "askboard");
    expect(row).toMatchObject({ caseId: "R2", runs: 5, valid: 4, correct: 4, questions: 5 });
    expect(row?.costUsd.median).toBeCloseTo(0.0525, 4);
    expect(row?.costPerQuestion).toBeCloseTo(0.0105, 4);
    expect(row?.costPer100).toBeCloseTo(1.05, 2);
    expect(row?.tokensOut).toMatchObject({ median: 3_000, min: 3_000, max: 3_000 });
  });

  test("lists each invalid run with its reason, and the spend of every run", () => {
    expect(report.invalid).toEqual([
      { caseId: "R2", arm: "askboard", run: 5, reason: "timed out" },
    ]);
    expect(report.spendUsd).toBeCloseTo(0.05 * 5 + 0.015 + 0.04 * 5, 3);
  });

  test("break-even: the extra context AskBoard carries priced over the session, against its saving per question", () => {
    const [entry] = report.breakEven;
    expect(entry?.extraContext).toBe(6_000);
    // AskBoard costs more per question here, so it never pays for itself.
    expect(entry?.questions).toBe("never");
    const cheaper = buildRichReport(
      [...runs("askboard", 5, { costUsd: 0.02 }), ...runs("auq", 5, { costUsd: 0.2 })],
      { model: "claude-haiku-5-5", runId: "x" },
    );
    const found = cheaper.breakEven[0]?.questions;
    expect(typeof found).toBe("number");
  });

  test("the markdown names every column and the invalid runs", () => {
    const text = renderRichMarkdown(report);
    for (const word of [
      "Tokens in",
      "Tokens out",
      "Turns",
      "Wall",
      "Cost per question",
      "per 100",
      "Correct",
      "timed out",
      "Break-even",
    ]) {
      expect(text).toContain(word);
    }
  });
});
