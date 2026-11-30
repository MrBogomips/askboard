// The scripted user of a rich board (rich-benchmark design): it answers every question on the board
// in one act, by the plan's option labels, and corrects the estimates of a table the plan names.
// It works on the document as the agent built it: it never needs the agent's item IDs.

import { chooseFor, entryFor, type PlanEntry, resolveLabel } from "../scenarios.ts";

type Item = {
  readonly type?: unknown;
  readonly id?: unknown;
  readonly rev?: unknown;
  readonly props?: Record<string, unknown>;
};

export type RichAct = {
  readonly type: "answer";
  readonly itemId: string;
  readonly rev: number;
  readonly choice?: readonly string[];
  readonly values?: Readonly<Record<string, unknown>>;
  readonly when: string;
};

const isItem = (value: unknown): value is Item => typeof value === "object" && value !== null;

const itemsOf = (item: Item): Item[] =>
  Array.isArray(item.props?.items) ? item.props.items.filter(isItem) : [];

/** The questions of a board's top-level items, whether or not they sit in areas. */
const questionsOf = (items: readonly unknown[]): Item[] =>
  items.filter(isItem).flatMap((item) => (item.type === "area" ? itemsOf(item) : [item]));

const tablesIn = (item: Item): Item[] =>
  itemsOf(item).flatMap((child) => [
    ...(child.type === "table" ? [child] : []),
    ...tablesIn(child),
  ]);

const key = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, "");

type Row = Record<string, unknown>;
type Column = { field?: unknown; label?: unknown; type?: unknown; formula?: unknown };

const isRow = (value: unknown): value is Row => typeof value === "object" && value !== null;

// The estimate column: a number column nobody computes, preferably one the label calls an estimate.
const estimateField = (columns: readonly Column[]): string | undefined => {
  const open = columns.filter((c) => c.type === "number" && c.formula === undefined);
  const named = open.find((c) => /estimate|days|effort/i.test(String(c.label)));
  const field = (named ?? open[0])?.field;
  return typeof field === "string" ? field : undefined;
};

const rowHolds = (row: Row, wanted: string): boolean =>
  Object.values(row).some((value) => typeof value === "string" && key(value).includes(key(wanted)));

/** The table's full props with the plan's estimates set, or undefined when a row or column is missing. */
const corrected = (
  table: Item,
  edits: NonNullable<PlanEntry["edits"]>,
): Record<string, unknown> | undefined => {
  const props = table.props ?? {};
  const columns = Array.isArray(props.columns) ? (props.columns as Column[]) : [];
  const rows = Array.isArray(props.rows) ? props.rows.filter(isRow) : [];
  const field = estimateField(columns);
  if (field === undefined) return undefined;
  const found = edits.map((edit) => rows.findIndex((row) => rowHolds(row, edit.key)));
  if (found.some((index) => index === -1)) return undefined;
  const next = rows.map((row, index) => {
    const edit = edits[found.indexOf(index)];
    return edit === undefined ? row : { ...row, [field]: edit.value };
  });
  return { ...props, rows: next };
};

const labelsOf = (question: Item): string[] =>
  Array.isArray(question.props?.options)
    ? question.props.options.flatMap((option: unknown) =>
        isItem(option) && typeof (option as { label?: unknown }).label === "string"
          ? [(option as { label: string }).label]
          : [],
      )
    : [];

/** The acts that answer a board's questions, and whether every question was a planned one. */
export const richActs = (
  items: readonly unknown[],
  plan: readonly PlanEntry[],
  when: string,
): { acts: RichAct[]; matched: boolean } => {
  let matched = true;
  const acts = questionsOf(items).flatMap((question): RichAct[] => {
    const itemId = typeof question.id === "string" ? question.id : undefined;
    if (itemId === undefined || typeof question.rev !== "number") return [];
    const shown = labelsOf(question);
    const picked = chooseFor(plan, shown);
    const entry = entryFor(plan, shown);
    let ok = picked.matched;
    const choice =
      shown.length === 0
        ? undefined
        : [resolveLabel(shown, picked.choice[0] ?? "") ?? shown[0] ?? ""];
    let values: Record<string, unknown> | undefined;
    if (entry?.edits !== undefined && ok) {
      for (const table of tablesIn(question)) {
        const props = corrected(table, entry.edits);
        if (props !== undefined && typeof table.id === "string") {
          values = { [table.id]: props };
          break;
        }
      }
      ok = values !== undefined;
    }
    if (!ok) matched = false;
    if (choice === undefined && values === undefined) return [];
    return [
      {
        type: "answer",
        itemId,
        rev: question.rev,
        ...(choice === undefined ? {} : { choice }),
        ...(values === undefined ? {} : { values }),
        when,
      },
    ];
  });
  return { acts, matched };
};
