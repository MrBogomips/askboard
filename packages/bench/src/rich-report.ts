// The rich cases' report (rich-benchmark design): medians and ranges per case and arm, every
// invalid run with its reason, the spend, and the break-even of AskBoard's fixed context.

import { pricesFor } from "./cost.ts";
import { RICH_CASES, RICH_IDS, type RichArm, type RichId } from "./rich.ts";
import type { RichMeasure } from "./rich-measure.ts";
import { type Spread, spreadOf } from "./stats.ts";

export type RichContext = { readonly model: string; readonly runId: string };

export type RichRow = {
  readonly caseId: RichId;
  readonly arm: RichArm;
  readonly runs: number;
  readonly valid: number;
  readonly correct: number;
  readonly complete: number;
  /** Decisions, choices or reviews the case asks. */
  readonly questions: number;
  readonly tokensIn: Spread;
  readonly tokensOut: Spread;
  readonly turns: Spread;
  readonly wallMs: Spread;
  readonly costUsd: Spread;
  readonly costPerQuestion: number;
  readonly costPer100: number;
  readonly contextAtFirstAsk?: number;
};

export type BreakEven = {
  readonly caseId: RichId;
  /** What AskBoard carries more than AskUserQuestion when it asks, in tokens. */
  readonly extraContext: number;
  /** That context written once and read by every later request of the session, in USD. */
  readonly fixedUsd: number;
  /** What AskBoard saves per question, net of that context; negative when it costs more. */
  readonly savingPerQuestion: number;
  readonly questions: number | "never";
};

export type RichReport = {
  readonly context: RichContext;
  readonly rows: readonly RichRow[];
  readonly invalid: readonly {
    readonly caseId: RichId;
    readonly arm: RichArm;
    readonly run: number;
    readonly reason: string;
  }[];
  readonly spendUsd: number;
  readonly breakEven: readonly BreakEven[];
};

const ARMS: readonly RichArm[] = ["askboard", "auq"];
const empty: Spread = { n: 0, median: 0, min: 0, p90: 0, max: 0 };
const spread = (values: readonly number[]): Spread => spreadOf(values) ?? empty;
const defined = (values: readonly (number | undefined)[]): number[] =>
  values.filter((value): value is number => value !== undefined);

const rowOf = (caseId: RichId, arm: RichArm, all: readonly RichMeasure[]): RichRow | undefined => {
  const runs = all.filter((m) => m.caseId === caseId && m.arm === arm);
  if (runs.length === 0) return undefined;
  const valid = runs.filter((m) => m.valid);
  const questions = RICH_CASES[caseId].questions.length;
  const costUsd = spread(defined(valid.map((m) => m.costUsd)));
  const context = spreadOf(defined(valid.map((m) => m.contextAtFirstAsk)));
  return {
    caseId,
    arm,
    runs: runs.length,
    valid: valid.length,
    correct: valid.filter((m) => m.correct).length,
    complete: valid.filter((m) => m.complete).length,
    questions,
    tokensIn: spread(valid.map((m) => m.tokensIn)),
    tokensOut: spread(valid.map((m) => m.tokensOut)),
    turns: spread(valid.map((m) => m.turns)),
    wallMs: spread(valid.map((m) => m.wallMs)),
    costUsd,
    costPerQuestion: costUsd.median / questions,
    costPer100: (costUsd.median / questions) * 100,
    ...(context === undefined ? {} : { contextAtFirstAsk: context.median }),
  };
};

// AskBoard's extra context is written to the cache once and re-read by each later request
// (the addendum's cost model with one write of T per session).
const breakEvenOf = (
  caseId: RichId,
  rows: readonly RichRow[],
  all: readonly RichMeasure[],
  model: string,
): BreakEven | undefined => {
  const ab = rows.find((row) => row.caseId === caseId && row.arm === "askboard");
  const auq = rows.find((row) => row.caseId === caseId && row.arm === "auq");
  const prices = pricesFor(model);
  if (ab?.contextAtFirstAsk === undefined || auq?.contextAtFirstAsk === undefined) return undefined;
  if (prices === undefined) return undefined;
  const extraContext = Math.max(0, ab.contextAtFirstAsk - auq.contextAtFirstAsk);
  const requests = spread(
    all
      .filter((m) => m.caseId === caseId && m.arm === "askboard" && m.valid)
      .map((m) => m.requests),
  ).median;
  const fixedUsd =
    (extraContext * (prices.write5m + Math.max(0, requests - 1) * prices.read)) / 1e6;
  const savingPerQuestion = (auq.costUsd.median - (ab.costUsd.median - fixedUsd)) / ab.questions;
  return {
    caseId,
    extraContext,
    fixedUsd,
    savingPerQuestion,
    questions: savingPerQuestion <= 0 ? "never" : Math.ceil(fixedUsd / savingPerQuestion),
  };
};

export const buildRichReport = (
  measures: readonly RichMeasure[],
  context: RichContext,
): RichReport => {
  const rows = RICH_IDS.flatMap((id) => ARMS.flatMap((arm) => rowOf(id, arm, measures) ?? []));
  return {
    context,
    rows,
    invalid: measures
      .filter((m) => !m.valid)
      .map((m) => ({ caseId: m.caseId, arm: m.arm, run: m.run, reason: m.reason ?? "unknown" })),
    spendUsd: measures.reduce((total, m) => total + (m.costUsd ?? 0), 0),
    breakEven: RICH_IDS.flatMap((id) => breakEvenOf(id, rows, measures, context.model) ?? []),
  };
};

const range = (spreadOfValues: Spread, digits = 0): string =>
  `${spreadOfValues.median.toFixed(digits)} (${spreadOfValues.min.toFixed(digits)} to ${spreadOfValues.max.toFixed(digits)})`;

export const renderRichMarkdown = (report: RichReport): string => {
  const lines = [
    `# Rich benchmark, ${report.context.model}`,
    "",
    "Medians over valid runs, with the range in brackets. Cost is the run's own reported cost.",
    "",
    "| Case | Arm | Valid | Tokens in | Tokens out | Turns | Wall (s) | Cost per run (USD) | Cost per question (USD) | Cost per 100 (USD) | Correct |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...report.rows.map(
      (row) =>
        `| ${row.caseId} | ${row.arm} | ${row.valid} of ${row.runs} | ${range(row.tokensIn)} | ${range(row.tokensOut)} | ${range(row.turns, 1)} | ${(row.wallMs.median / 1000).toFixed(1)} (${(row.wallMs.min / 1000).toFixed(1)} to ${(row.wallMs.max / 1000).toFixed(1)}) | ${row.costUsd.median.toFixed(4)} | ${row.costPerQuestion.toFixed(4)} | ${row.costPer100.toFixed(2)} | ${row.correct} of ${row.valid} |`,
    ),
    "",
    "## Break-even",
    "",
    ...report.breakEven.map(
      (entry) =>
        `- ${entry.caseId}: AskBoard carries ${entry.extraContext} more tokens when it asks (${entry.fixedUsd.toFixed(4)} USD over the session); net of that it saves ${entry.savingPerQuestion.toFixed(4)} USD per question; it pays for itself at ${entry.questions === "never" ? "no number of questions" : `${entry.questions} questions per session`}.`,
    ),
    "",
    "## Invalid runs",
    "",
    ...(report.invalid.length === 0
      ? ["None."]
      : report.invalid.map((r) => `- ${r.caseId} ${r.arm} run ${r.run}: ${r.reason}`)),
    "",
    `Spend: ${report.spendUsd.toFixed(2)} USD.`,
    "",
  ];
  return lines.join("\n");
};
