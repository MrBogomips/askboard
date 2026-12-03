import { describe, expect, test } from "bun:test";
import { richActs } from "../src/answerer/rich-board.ts";
import { richPlan } from "../src/rich.ts";

const WHEN = "2026-12-01T00:00:00.000Z";

const question = (id: string, labels: string[], items: unknown[] = []) => ({
  type: "question",
  id,
  rev: 2,
  props: { text: id, options: labels.map((label) => ({ label })), items },
});

const table = (rows: Record<string, unknown>[], extra: Record<string, unknown>[] = []) => ({
  type: "table",
  id: "wbs",
  props: {
    columns: [
      { field: "name", label: "Work package", type: "text" },
      { field: "days", label: "Estimate (days)", type: "number", total: "sum" },
      ...extra,
    ],
    rows,
  },
});

describe("richActs", () => {
  test("answers every question of a board by its labels, at its revision, resolving a recommended mark", () => {
    const [first, second] = [richPlan("R1")[0], richPlan("R1")[1]];
    const items = [
      question(
        "a",
        [...(first?.labels ?? [])].map((l, i) => (i === 0 ? `${l} (Recommended)` : l)),
      ),
      question("b", [...(second?.labels ?? [])]),
    ];
    const { acts, matched } = richActs(items, richPlan("R1"), WHEN);
    expect(matched).toBe(true);
    expect(acts).toEqual([
      { type: "answer", itemId: "a", rev: 2, choice: ["Kubernetes (Recommended)"], when: WHEN },
      { type: "answer", itemId: "b", rev: 2, choice: ["PostgreSQL"], when: WHEN },
    ]);
  });

  test("looks into areas, and marks a question the plan does not hold unmatched, answered with its first option", () => {
    const items = [
      { type: "area", id: "x", props: { title: "X", items: [question("q", ["Foo", "Bar"])] } },
    ];
    const { acts, matched } = richActs(items, richPlan("R1"), WHEN);
    expect(matched).toBe(false);
    expect(acts).toMatchObject([{ itemId: "q", choice: ["Foo"] }]);
  });

  test("R3: corrects the two estimates in the table of the question and approves", () => {
    const rows = [
      { id: "r4", name: "WP-04 Order service", days: 5 },
      { id: "r9", name: "WP-09 Reporting", days: 4 },
      { id: "r1", name: "WP-01 Workshop", days: 3 },
    ];
    const items = [
      question("review", ["Approve", "Approve with corrections", "Reject"], [table(rows)]),
    ];
    const { acts, matched } = richActs(items, richPlan("R3"), WHEN);
    expect(matched).toBe(true);
    expect(acts).toEqual([
      {
        type: "answer",
        itemId: "review",
        rev: 2,
        choice: ["Approve with corrections"],
        values: {
          wbs: {
            columns: (table(rows).props as { columns: unknown[] }).columns,
            rows: [
              { id: "r4", name: "WP-04 Order service", days: 8 },
              { id: "r9", name: "WP-09 Reporting", days: 2 },
              { id: "r1", name: "WP-01 Workshop", days: 3 },
            ],
          },
        },
        when: WHEN,
      },
    ]);
  });

  test("R3 finds a row by its ID in any text cell or in the row ID, and skips a computed column", () => {
    const rows = [
      { id: "WP_04", name: "Order service", days: 5, cost: 1 },
      { id: "x", name: "WP-09", days: 4 },
    ];
    const computed = {
      field: "cost",
      label: "Estimate cost",
      type: "number",
      formula: "[@days] * 2",
    };
    const items = [
      question(
        "review",
        ["Approve", "Approve with corrections", "Reject"],
        [table(rows, [computed])],
      ),
    ];
    const { acts, matched } = richActs(items, richPlan("R3"), WHEN);
    expect(matched).toBe(true);
    const values = (acts[0] as unknown as { values: { wbs: { rows: { days: number }[] } } }).values;
    expect(values.wbs.rows.map((row) => row.days)).toEqual([8, 2]);
  });

  test("R3 without the table, or without a row to correct, is unmatched", () => {
    const labels = ["Approve", "Approve with corrections", "Reject"];
    expect(richActs([question("review", labels)], richPlan("R3"), WHEN).matched).toBe(false);
    const lone = table([{ id: "a", name: "WP-04", days: 5 }]);
    expect(richActs([question("review", labels, [lone])], richPlan("R3"), WHEN).matched).toBe(
      false,
    );
  });
});
