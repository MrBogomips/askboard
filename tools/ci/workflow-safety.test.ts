import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The one property of the e2e workflows that `actionlint` and a first run do not show: the
// repository is public, so a pull request from a fork runs them, and they must read the repository
// and nothing else. Their structure (inputs, matrices, cadences) is not asserted here: `actionlint`
// checks its syntax and the first run its behaviour.

const WORKFLOWS = join(import.meta.dir, "..", "..", ".github", "workflows");
const NAMES = ["e2e", "browser", "conformance"] as const;

type Step = { uses?: string; run?: string; with?: Record<string, unknown> };
type Workflow = {
  permissions?: Record<string, string>;
  jobs: Record<string, { permissions?: unknown; steps?: Step[] }>;
};

const texts = NAMES.map((name) => readFileSync(join(WORKFLOWS, `${name}.yml`), "utf8"));
const workflows = texts.map((text) => Bun.YAML.parse(text) as Workflow);
// Without full-line comments, which name what the rules forbid.
const code = (text: string): string =>
  text
    .split("\n")
    .filter((line) => !/^\s*#/.test(line))
    .join("\n");
const steps = workflows.flatMap((workflow, at) =>
  Object.entries(workflow.jobs).flatMap(([job, { steps: list }]) =>
    (list ?? []).map((step) => ({ where: `${NAMES[at]}/${job}`, step })),
  ),
);

describe("the e2e workflows are safe for a pull request from a fork", () => {
  test("read-only token: contents: read, and no job widens it", () => {
    workflows.forEach((workflow, at) => {
      expect(`${NAMES[at]}: ${JSON.stringify(workflow.permissions)}`).toBe(
        `${NAMES[at]}: {"contents":"read"}`,
      );
      for (const [job, value] of Object.entries(workflow.jobs)) {
        expect(`${NAMES[at]}/${job}: ${JSON.stringify(value.permissions ?? null)}`).toBe(
          `${NAMES[at]}/${job}: null`,
        );
      }
    });
  });

  test("pull_request and never pull_request_target; no secret and no GITHUB_TOKEN", () => {
    texts.forEach((text, at) => {
      const hit = /pull_request_target|\bsecrets\b|GITHUB_TOKEN/.exec(code(text))?.[0] ?? "";
      expect(`${NAMES[at]}: ${hit}`).toBe(`${NAMES[at]}: `);
    });
  });

  test("no `${{ }}` expression inside a run script: values reach it through env", () => {
    for (const { where, step } of steps) {
      if (step.run !== undefined) expect(`${where}: ${step.run}`).not.toContain("${{");
    }
  });

  test("every checkout drops its credentials", () => {
    const checkouts = steps.filter(({ step }) => step.uses?.startsWith("actions/checkout@"));
    expect(checkouts.length).toBeGreaterThan(0);
    for (const { where, step } of checkouts) {
      expect(`${where}: ${step.with?.["persist-credentials"]}`).toBe(`${where}: false`);
    }
  });

  test("every `uses` is a local path or an actions/* action pinned by a 40-character SHA", () => {
    const uses = steps.flatMap(({ where, step }) =>
      step.uses === undefined ? [] : [[where, step.uses]],
    );
    expect(uses.length).toBeGreaterThan(0);
    for (const [where, action] of uses) {
      expect(`${where}: ${action}`).toMatch(/: (\.\/\.github\/\S+|actions\/[\w.-]+@[0-9a-f]{40})$/);
    }
  });

  test("an artifact is read only in the run that made it: no run, repository or token", () => {
    for (const { step } of steps) {
      if (!step.uses?.startsWith("actions/download-artifact@")) continue;
      for (const key of ["run-id", "repository", "github-token"]) {
        expect(Object.keys(step.with ?? {})).not.toContain(key);
      }
    }
  });
});
