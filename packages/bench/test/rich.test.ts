import { describe, expect, test } from "bun:test";
import {
  checkReply,
  isRichId,
  normalizeLabel,
  RICH_CASES,
  RICH_IDS,
  resolveLabel,
  richPlan,
  richPrompt,
} from "../src/rich.ts";
import { chooseFor } from "../src/scenarios.ts";

describe("rich cases", () => {
  test("R1 to R3 run in the AskBoard and AskUserQuestion arms only", () => {
    expect(RICH_IDS).toEqual(["R1", "R2", "R3"]);
    for (const id of RICH_IDS) expect(RICH_CASES[id].arms).toEqual(["askboard", "auq"]);
    expect(isRichId("R2")).toBe(true);
    expect(isRichId("S1")).toBe(false);
  });

  test("R1 holds eight decisions, each with a recommended option and a scripted answer among its options", () => {
    const { questions } = RICH_CASES.R1;
    expect(questions).toHaveLength(8);
    for (const question of questions) {
      expect(question.options.map((option) => option.label)).toContain(question.answer);
    }
    expect(questions.filter((q) => q.answer !== q.recommended).length).toBeGreaterThan(0);
  });

  test("R2 holds five choices that cite IDs defined in requirements.md and in no option", () => {
    const { questions, files } = RICH_CASES.R2;
    expect(questions).toHaveLength(5);
    const file = files.find((entry) => entry.name === "requirements.md")?.content ?? "";
    for (const id of ["FR-09", "FR-12", "NFR-03", "NFR-11", "ADR-2", "ADR-5"]) {
      expect(file).toContain(id);
    }
    for (const question of questions) {
      for (const option of question.options) expect(option.description).toBe("");
    }
  });

  test("R3 holds a 12-row table in wbs.md and a review to approve with two corrections", () => {
    const file = RICH_CASES.R3.files.find((entry) => entry.name === "wbs.md")?.content ?? "";
    expect(file.split("\n").filter((line) => /^\| WP-\d\d /.test(line))).toHaveLength(12);
    const [entry] = richPlan("R3");
    expect(entry?.choice).toEqual(["Approve with corrections"]);
    expect(entry?.edits).toEqual([
      { key: "WP-04", value: 8 },
      { key: "WP-09", value: 2 },
    ]);
    expect(entry?.detail).toContain("WP-04");
  });

  test("a recommended mark does not change which plan entry a question has", () => {
    const plan = richPlan("R1");
    const [first] = RICH_CASES.R1.questions;
    const labels = first?.options.map((option) => `${option.label} (Recommended)`) ?? [];
    expect(chooseFor(plan, labels).matched).toBe(true);
    expect(normalizeLabel("Kubernetes (Recommended)")).toBe("kubernetes");
    expect(normalizeLabel("Kubernetes [recommended]")).toBe("kubernetes");
    expect(resolveLabel(["Kubernetes (Recommended)", "VM fleet"], "Kubernetes")).toBe(
      "Kubernetes (Recommended)",
    );
  });
});

describe("rich prompts", () => {
  test("both arms get the same task and differ only in the tool sentences", () => {
    for (const id of RICH_IDS) {
      const lines = (arm: "askboard" | "auq") =>
        richPrompt(id, arm)
          .split("\n")
          .filter((line) => !/^(Ask me|After you ask|Wait for my answers)/.test(line));
      expect(lines("askboard")).toEqual(lines("auq"));
      expect(richPrompt(id, "auq")).toContain("AskUserQuestion");
      expect(richPrompt(id, "askboard")).toContain("AskBoard's ask tool");
    }
  });
});

describe("reply check", () => {
  test("a reply with every expected line is complete and correct", () => {
    const expected = Object.entries(RICH_CASES.R1.expected).map(([k, v]) => `${k}: ${v}`);
    expect(checkReply("R1", expected.join("\n"))).toEqual({
      complete: true,
      correct: true,
      problems: [],
    });
  });

  test("markdown decoration and a Recommended mark do not matter", () => {
    const expected = Object.entries(RICH_CASES.R1.expected).map(
      ([k, v]) => `- **${k}**: \`${v}\` (Recommended)`,
    );
    expect(checkReply("R1", expected.join("\n")).correct).toBe(true);
  });

  test("a missing line is incomplete and a wrong one is incorrect, each named", () => {
    const lines = Object.entries(RICH_CASES.R1.expected).map(([k, v]) => `${k}: ${v}`);
    const missing = checkReply("R1", lines.slice(1).join("\n"));
    expect(missing.complete).toBe(false);
    expect(missing.problems[0]).toContain("D1");
    const wrong = checkReply("R1", ["D1: Nonsense", ...lines.slice(1)].join("\n"));
    expect(wrong).toMatchObject({ complete: true, correct: false });
  });

  test("R3 compares numbers, so 54.0 days is 54", () => {
    const lines = Object.entries(RICH_CASES.R3.expected).map(
      ([k, v]) => `${k}: ${/^\d+$/.test(v) ? `${v}.0 days` : v}`,
    );
    expect(checkReply("R3", lines.join("\n")).correct).toBe(true);
    expect(RICH_CASES.R3.expected.TOTAL).toBe("54");
  });
});
