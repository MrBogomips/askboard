import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkImports, checkSource, formatViolation, main } from "./check-imports.ts";

const SERVER_UNITS = [
  "mcp-tools",
  "board-host",
  "excerpts",
  "molecule-source",
  "snapshot",
  "notifier",
];
// The folders of the server that were packages of their own: imported by a relative path, through
// their index.
const INDEXED_FOLDERS = ["core", "hooks", "molecules"];
const FOLDERS = [...SERVER_UNITS, ...INDEXED_FOLDERS];
const sourceOf = (unit: string, name: string): string =>
  FOLDERS.includes(unit) ? `packages/server/src/${unit}/${name}` : `packages/${unit}/src/${name}`;
const fileOf = (unit: string): string => sourceOf(unit, "index.ts");
// The specifier an importing file uses for a unit: a relative path to the index of a folder of the
// server, otherwise the specifier as given.
const reach = (file: string, specifier: string): string => {
  const unit = /^@askboard\/(core|hooks|molecules)$/.exec(specifier)?.[1];
  if (unit === undefined) return specifier;
  const target = fileOf(unit).split("/");
  const from = file.split("/").slice(0, -1);
  let common = 0;
  while (common < from.length && from[common] === target[common]) common++;
  const up = from.length - common;
  const path = [...Array(up).fill(".."), ...target.slice(common)].join("/");
  return up === 0 ? `./${path}` : path;
};
const importOf = (specifier: string): string =>
  `import { x } from "${specifier}";\nexport { x };\n`;

// Each allowed edge of design decision 6, as [importing unit, specifier].
const ALLOWED: [string, string][] = [
  ["compute", "@askboard/contract"],
  ["core", "@askboard/contract"],
  ["core", "@askboard/compute"],
  ...SERVER_UNITS.flatMap((unit): [string, string][] => [
    [unit, "@askboard/core"],
    [unit, "@askboard/contract"],
  ]),
  ["molecule-source", "@askboard/molecules"],
  ["snapshot", "@askboard/view/assemble"],
  ["molecules", "@askboard/contract"],
  ["view", "@askboard/contract"],
  ["view", "@askboard/compute"],
  ["widgets", "@askboard/contract"],
  ["widgets", "@askboard/compute"],
  ["widgets", "@askboard/view/catalog"],
  ["widgets", "@askboard/view/markdown"],
  ["widgets", "@askboard/view/icons"],
  ["mod", "@askboard/contract"],
  ["hooks", "@askboard/contract"],
  ["bench", "@askboard/contract"],
];

// Disallowed edges, as [importing unit, specifier].
const DISALLOWED: [string, string][] = [
  ["contract", "@askboard/core"],
  ["contract", "@askboard/compute"],
  ["compute", "@askboard/core"],
  ["core", "@askboard/server"],
  ["core", "@askboard/view"],
  ["core", "@askboard/molecules"],
  ["mcp-tools", "@askboard/server"],
  ["mcp-tools", "@askboard/compute"],
  ["board-host", "@askboard/view/assemble"],
  ["mcp-tools", "@askboard/view/assemble"],
  ["notifier", "@askboard/molecules"],
  ["snapshot", "@askboard/view"],
  ["snapshot", "@askboard/view/catalog"],
  ["snapshot", "@askboard/view/markdown"],
  ["core", "@askboard/view/markdown"],
  ["snapshot", "@askboard/view/icons"],
  ["core", "@askboard/view/icons"],
  ["molecules", "@askboard/core"],
  ["view", "@askboard/core"],
  ["view", "@askboard/widgets"],
  ["widgets", "@askboard/view"],
  ["widgets", "@askboard/view/assemble"],
  ["widgets", "@askboard/core"],
  ["mod", "@askboard/core"],
  ["mod", "@askboard/server"],
  ["hooks", "@askboard/server"],
  ["bench", "@askboard/server"],
  ["bench", "@askboard/compute"],
  ["core", "@askboard/unknown"],
];

describe("unit boundaries (AD-1)", () => {
  test.each(ALLOWED)("%s may import %s", (unit, specifier) => {
    const reached = reach(fileOf(unit), specifier);
    expect(checkSource(fileOf(unit), importOf(reached))).toEqual([]);
  });

  test.each(DISALLOWED)("%s may not import %s", (unit, specifier) => {
    const reached = reach(fileOf(unit), specifier);
    const violations = checkSource(fileOf(unit), importOf(reached));
    expect(violations).toHaveLength(1);
    expect(violations[0]).toMatchObject({ file: fileOf(unit), specifier: reached });
  });

  test("a unit may import its own files and package", () => {
    expect(checkSource("packages/server/src/core/a.ts", importOf("./b.ts"))).toEqual([]);
    expect(checkSource("packages/view/src/shell.ts", importOf("./assemble/index.ts"))).toEqual([]);
    expect(checkSource("packages/view/src/shell.ts", importOf("@askboard/view/catalog"))).toEqual(
      [],
    );
    expect(checkSource("packages/view/src/shell.ts", importOf("@askboard/view/markdown"))).toEqual(
      [],
    );
    expect(checkSource("packages/server/src/board-host/a.ts", importOf("./listener/b.ts"))).toEqual(
      [],
    );
  });

  test("a server unit may not import another server unit by a relative path", () => {
    const violations = checkSource(
      "packages/server/src/mcp-tools/tools.ts",
      importOf("../board-host/index.ts"),
    );
    expect(violations).toHaveLength(1);
    expect(violations[0]?.rule).toContain("never another server unit");
  });

  test.each([
    ["packages/server/src/core/a.ts", "../../../contract/src/index.ts", "contract"],
    ["packages/server/src/snapshot/a.ts", "../../../view/src/assemble/index.ts", "view/assemble"],
    ["packages/widgets/src/a.ts", "../../view/src/catalog/internal/x.ts", "view/catalog"],
    ["packages/widgets/src/a.ts", "../../view/src/markdown/index.ts", "view/markdown"],
    ["packages/server/test/core/a.test.ts", "../../../compute/src/index.ts", "compute"],
  ])("%s may not reach an allowed unit by the relative path %s", (file, specifier, unit) => {
    const violations = checkSource(file, importOf(specifier));
    expect(violations).toHaveLength(1);
    expect(violations[0]?.target).toBe(unit);
    expect(violations[0]?.rule).toContain(`import @askboard/${unit}`);
  });

  test("a widgets file may import the Markdown renderer's entry, and no other file of view (document-review, design decision 6)", () => {
    expect(checkSource("packages/widgets/src/a.ts", importOf("@askboard/view/markdown"))).toEqual(
      [],
    );
    for (const specifier of [
      "../../view/src/catalog/text/index.tsx",
      "../../view/src/catalog/text/markdown.ts",
      "@askboard/view/src/markdown/markdown.ts",
      "@askboard/view/markdown/markdown",
    ]) {
      const violations = checkSource("packages/widgets/src/a.ts", importOf(specifier));
      expect(violations, specifier).toHaveLength(1);
    }
  });

  test("a view file imports the renderer by a relative path to its folder", () => {
    expect(
      checkSource("packages/view/src/catalog/text/index.tsx", importOf("../../markdown/index.ts")),
    ).toEqual([]);
  });

  test("a relative path into a unit the rules forbid breaks the unit rule", () => {
    const notifier = checkSource("packages/server/src/core/a.ts", importOf("../notifier/index.ts"));
    expect(notifier.map((violation) => violation.rule)).toEqual([
      expect.stringContaining("core may import only contract, compute"),
    ]);
    const assemble = checkSource(
      "packages/widgets/src/a.ts",
      importOf("../../view/src/assemble/index.ts"),
    );
    expect(assemble.map((violation) => violation.rule)).toEqual([
      expect.stringContaining("widgets may import only"),
    ]);
  });

  test("relative paths inside the importing package pass", () => {
    expect(checkSource("packages/server/src/core/a.ts", importOf("./b.ts"))).toEqual([]);
    expect(
      checkSource("packages/server/test/core/a.test.ts", importOf("../../src/core/index.ts")),
    ).toEqual([]);
    expect(checkSource("packages/server/src/core/a.ts", importOf("../core/b.ts"))).toEqual([]);
    expect(checkSource("packages/view/src/assemble/a.ts", importOf("../catalog/index.ts"))).toEqual(
      [],
    );
    expect(checkSource("packages/server/src/snapshot/a.ts", importOf("./b/c.ts"))).toEqual([]);
    expect(checkSource("packages/server/src/snapshot/a.ts", importOf("../snapshot/b.ts"))).toEqual(
      [],
    );
  });

  test("a relative path that leaves packages/ fails", () => {
    const violations = checkSource(
      "packages/server/src/core/a.ts",
      importOf("../../../../tools/x.ts"),
    );
    expect(violations).toHaveLength(1);
    expect(violations[0]?.rule).toContain("outside packages/");
  });

  test.each([
    "/repo/packages/core/src/index.ts",
    "file:///repo/packages/core/src/index.ts",
    "#core",
  ])("%s, which the check cannot resolve to a unit, fails", (specifier) => {
    const violations = checkSource("packages/contract/src/a.ts", importOf(specifier));
    expect(violations).toHaveLength(1);
    expect(violations[0]?.rule).toContain("cannot resolve");
  });

  // The isolated linker links each declared @askboard/* dependency into the package's own
  // node_modules, so such a path leaves the package although its text stays inside it.
  test.each([
    ["packages/widgets/src/a.ts", "../node_modules/@askboard/view/src/assemble/x.ts"],
    ["packages/widgets/src/a.ts", "../node_modules/@askboard/view/src/catalog/x.ts"],
    ["packages/server/src/core/a.ts", "./node_modules/x.ts"],
  ])("%s may not import %s through node_modules", (file, specifier) => {
    const violations = checkSource(file, importOf(specifier));
    expect(violations).toHaveLength(1);
    expect(violations[0]?.rule).toContain("node_modules");
  });

  // Design decision 9 (AD-1 as amended by E1): the session process entry point, the files of
  // packages/server/src outside the nine unit folders, composes the units, and nothing imports it.
  test.each([
    "@askboard/contract",
    "@askboard/contract/validate",
    ...SERVER_UNITS.map((unit) => `./${unit}/index.ts`),
    "./core/index.ts",
    "./identity.ts",
  ])("the session process entry point may import %s", (specifier) => {
    expect(checkSource("packages/server/src/main.ts", importOf(specifier))).toEqual([]);
  });

  test.each([
    "@askboard/compute",
    "@askboard/view",
    "@askboard/view/assemble",
    "@askboard/widgets",
    "./molecules/index.ts",
    "@askboard/mod",
  ])("the session process entry point may not import %s", (specifier) => {
    const violations = checkSource("packages/server/src/main.ts", importOf(specifier));
    expect(violations).toHaveLength(1);
    expect(violations[0]?.rule).toContain("entry point");
  });

  // AD-1 as push delivery amends it (spine-update-draft block 1): the entry point runs the hook
  // mode and the local API client of the same executable (AD-19), so it may import `hooks`; `hooks`
  // still imports `contract` only, and no other unit imports `hooks`.
  test.each(["packages/server/src/main.ts", "packages/server/src/hook-mode.ts"])(
    "the session process entry point, %s, may import @askboard/hooks",
    (file) => {
      expect(checkSource(file, importOf("./hooks/index.ts"))).toEqual([]);
    },
  );

  test.each([
    ["../core/index.ts", "core"],
    ["@askboard/compute", "compute"],
    ["@askboard/server", "server"],
    ["@askboard/mod", "mod"],
    ["@askboard/view", "view"],
    ["../board-host/index.ts", "board-host"],
    ["../mcp-tools/index.ts", "mcp-tools"],
    ["../main.ts", "server"],
    ["../core/ask.ts", "core"],
  ])("hooks may not import %s", (specifier, target) => {
    const violations = checkSource("packages/server/src/hooks/runner.ts", importOf(specifier));
    expect(violations).toHaveLength(1);
    expect(violations[0]).toMatchObject({ target });
    expect(violations[0]?.rule).toContain("hooks may import only contract");
  });

  test.each([
    ...SERVER_UNITS.map((unit) => `packages/server/src/${unit}/index.ts`),
    "packages/server/src/core/index.ts",
    "packages/contract/src/index.ts",
    "packages/mod/src/index.ts",
    "packages/bench/src/index.ts",
    "packages/view/src/index.ts",
  ])("%s may not import the hooks folder", (file) => {
    const violations = checkSource(file, importOf(reach(file, "@askboard/hooks")));
    expect(violations).toHaveLength(1);
    expect(violations[0]?.target).toBe("hooks");
  });

  test.each([
    ...SERVER_UNITS.flatMap((unit): [string, string][] => [
      [`packages/server/src/${unit}/index.ts`, "../main.ts"],
      [`packages/server/src/${unit}/index.ts`, "../identity.ts"],
      [`packages/server/src/${unit}/index.ts`, "@askboard/server"],
    ]),
    ["packages/server/src/core/index.ts", "@askboard/server"],
    ["packages/server/src/core/index.ts", "../main.ts"],
    ["packages/view/src/index.ts", "@askboard/server"],
  ])("%s may not import the entry point as %s", (file, specifier) => {
    expect(checkSource(file, importOf(specifier))).toHaveLength(1);
  });

  // fold-single-consumer-packages: core, hooks and molecules are folders of the server, reached
  // from outside only through their index; the scoped names no longer exist.
  test.each(INDEXED_FOLDERS)("the package name @askboard/%s is no longer a package", (folder) => {
    const violations = checkSource(fileOf("mcp-tools"), importOf(`@askboard/${folder}`));
    expect(violations).toHaveLength(1);
    expect(violations[0]?.rule).toContain("not an AskBoard package");
  });

  test.each([
    ["packages/server/src/mcp-tools/a.ts", "../core/index.ts"],
    ["packages/server/src/mcp-tools/a.ts", "../core/index"],
    ["packages/server/src/mcp-tools/a.ts", "../core"],
    ["packages/server/src/main.ts", "./hooks/index.ts"],
    ["packages/server/src/molecule-source/a.ts", "../molecules/index.ts"],
    ["packages/server/test/mcp-tools/a.test.ts", "../../src/core/index.ts"],
  ])("%s may reach a folder through its index, as %s", (file, specifier) => {
    expect(checkSource(file, importOf(specifier))).toEqual([]);
  });

  test.each([
    ["packages/server/src/mcp-tools/a.ts", "../core/ask.ts"],
    ["packages/server/src/main.ts", "./core/lifecycle/index.ts"],
    ["packages/server/src/main.ts", "./hooks/runner.ts"],
    ["packages/server/src/molecule-source/a.ts", "../molecules/wbs-pert/index.ts"],
    ["packages/server/test/mcp-tools/a.test.ts", "../../src/core/graph-check.ts"],
  ])("%s may not reach into a folder, as %s", (file, specifier) => {
    const violations = checkSource(file, importOf(specifier));
    expect(violations).toHaveLength(1);
    expect(violations[0]?.rule).toContain("only through its index");
  });

  test("a folder may import its own files, and the tests of a folder reach its files", () => {
    expect(checkSource("packages/server/src/core/a.ts", importOf("./lifecycle/b.ts"))).toEqual([]);
    expect(checkSource("packages/server/src/hooks/a.ts", importOf("./runner.ts"))).toEqual([]);
    expect(
      checkSource("packages/server/test/hooks/a.test.ts", importOf("../../src/hooks/runner.ts")),
    ).toEqual([]);
  });

  test.each([
    ["core", "node:fs"],
    ["core", "bun"],
  ])("the %s folder may not import the built-in %s", (folder, specifier) => {
    const violations = checkSource(sourceOf(folder, "a.ts"), importOf(specifier));
    expect(violations).toHaveLength(1);
  });

  test("the hooks and molecules folders may import contract only", () => {
    for (const folder of ["hooks", "molecules"]) {
      const file = sourceOf(folder, "a.ts");
      expect(checkSource(file, importOf("@askboard/contract"))).toEqual([]);
      expect(checkSource(file, importOf("@askboard/compute"))).toHaveLength(1);
      expect(checkSource(file, importOf("../core/index.ts"))).toHaveLength(1);
    }
  });

  test("third-party packages are outside the unit rules", () => {
    expect(checkSource("packages/view/src/a.ts", importOf("react"))).toEqual([]);
    expect(checkSource("packages/server/src/core/a.ts", importOf("@scope/lib/sub"))).toEqual([]);
  });

  test("the rule names the importing unit and what it may import", () => {
    const [violation] = checkSource(fileOf("widgets"), importOf("@askboard/view"));
    expect(violation?.rule).toContain(
      "widgets may import only contract, compute, view/catalog, view/markdown",
    );
    expect(violation?.rule).toContain("AD-1");
  });
});

// icon-set design decision 5: Lucide enters only as `lucide-react/icons/<name>`, in the icon module.
describe("the icon set's import rule (icon-set, design decision 5)", () => {
  const ICON_MODULE = "packages/view/src/icons/index.ts";

  test.each([
    ["packages/widgets/src/a.tsx", "lucide-react"],
    ["packages/widgets/src/a.tsx", "lucide-react/icons/check"],
    [ICON_MODULE, "lucide-react"],
    [ICON_MODULE, "lucide-react/icons"],
    [ICON_MODULE, "lucide-react/dynamic"],
    ["packages/view/src/shell/a.tsx", "lucide-react/dynamic"],
    ["packages/view/src/shell/a.tsx", "lucide-react/dynamicIconImports"],
    [ICON_MODULE, "lucide-react/dynamicIconImports"],
    [ICON_MODULE, "lucide-react/dist/esm/icons/x.mjs"],
    ["packages/view/src/shell/a.tsx", "lucide-react/dist/esm/icons/x.mjs"],
    ["packages/view/src/shell/x.tsx", "lucide-react/icons/check"],
    ["packages/view/src/icons/other.ts", "lucide-react/icons/check"],
    ["packages/view/test/browser/a.ts", "lucide-react/dynamic"],
    ["packages/view/src/icons/index.test.ts", "lucide-react/icons"],
    // Another case resolves on a case-insensitive disk and would bundle Lucide into the shell (X-1).
    ["packages/view/src/shell/a.tsx", "Lucide-React/icons/x"],
    [ICON_MODULE, "Lucide-React/icons/x"],
    [ICON_MODULE, "LUCIDE-REACT"],
    [ICON_MODULE, "lucide-react/icons/Check"],
    [ICON_MODULE, "lucide-react/icons/check/"],
    [ICON_MODULE, "lucide-react/icons/check.js"],
    [ICON_MODULE, "lucide-react/icons/a/b"],
  ])("%s may not import %s", (file, specifier) => {
    const violations = checkSource(file, importOf(specifier));
    expect(violations).toHaveLength(1);
    expect(violations[0]).toMatchObject({ file, specifier });
    expect(violations[0]?.rule).toContain("lucide-react");
  });

  test.each([
    [ICON_MODULE, "lucide-react/icons/check"],
    [ICON_MODULE, "lucide-react/icons/message-square-reply"],
    ["packages/view/src/icons/index.test.ts", "lucide-react/icons/check"],
    ["packages/view/test/browser/a.ts", "lucide-react/icons/check"],
    ["packages/widgets/src/a.tsx", "@askboard/view/icons"],
    ["packages/view/src/shell/a.tsx", "../icons/index.ts"],
  ])("%s may import %s", (file, specifier) => {
    expect(checkSource(file, importOf(specifier))).toEqual([]);
  });

  test("the failure names the file and the rule", () => {
    const [violation] = checkSource(
      "packages/view/src/shell/x.tsx",
      importOf("lucide-react/icons/check"),
    );
    expect(formatViolation(violation as NonNullable<typeof violation>)).toContain(
      "packages/view/src/shell/x.tsx",
    );
    expect(violation?.rule).toContain("packages/view/src/icons/index.ts");
  });
});

// icon-set design decision 10: `lucide` (the DOM package) enters only through its documented main
// entry, as a static named import of `createElement` and PascalCase icons, in the board page's icon
// file or a test. `createIcons` scans the DOM, so it, `icons`, namespace and default imports,
// re-exports, subpaths, `lucide-*` and `@lucide/*` fail everywhere.
describe("the board page's Lucide import rule (icon-set, design decision 10)", () => {
  const BOARD_ICONS = "packages/view/src/board-page/icons.ts";
  const from = (file: string, source: string) => checkSource(file, source);

  test.each([
    [BOARD_ICONS, 'import { createIcons } from "lucide";'],
    [BOARD_ICONS, 'import { createElement, createIcons } from "lucide";'],
    [BOARD_ICONS, 'import { icons } from "lucide";'],
    [BOARD_ICONS, 'import { replaceElement } from "lucide";'],
    [BOARD_ICONS, 'import * as L from "lucide";'],
    [BOARD_ICONS, 'import L from "lucide";'],
    [BOARD_ICONS, 'import L, { X } from "lucide";'],
    [BOARD_ICONS, 'import "lucide";'],
    [BOARD_ICONS, 'import { type X } from "lucide";'],
    [BOARD_ICONS, 'export { X } from "lucide";'],
    [BOARD_ICONS, 'export * from "lucide";'],
    [BOARD_ICONS, 'const L = await import("lucide");'],
    [BOARD_ICONS, 'import("lucide").then(() => 1);'],
    [BOARD_ICONS, 'import { X } from "lucide"; import { createIcons } from "lucide";'],
    [BOARD_ICONS, 'import X from "lucide/dist/esm/icons/x.mjs";'],
    [BOARD_ICONS, 'import "lucide/dist/esm/icons/x.mjs";'],
    [BOARD_ICONS, 'import createElement from "lucide/dist/esm/createElement.mjs";'],
    [BOARD_ICONS, 'import { X } from "lucide/dist/lucide.js";'],
    [BOARD_ICONS, 'import { X } from "Lucide";'],
    [BOARD_ICONS, 'import { X } from "LUCIDE";'],
    [BOARD_ICONS, 'import { X } from "@lucide/lab";'],
    [BOARD_ICONS, 'import { X } from "@Lucide/lab";'],
    [BOARD_ICONS, 'import { X } from "lucide-static";'],
    [BOARD_ICONS, 'import { X } from "lucide-react";'],
    ["packages/view/src/board-page/reading-panel.ts", 'import { X } from "lucide";'],
    ["packages/view/src/icons/index.ts", 'import { X } from "lucide";'],
    ["packages/widgets/src/a.tsx", 'import { createElement } from "lucide";'],
  ])("%s may not hold %s", (file, source) => {
    const violations = from(file, source);
    expect(violations.length).toBeGreaterThan(0);
    expect(violations[0]?.rule).toContain("lucide");
  });

  test.each([
    [BOARD_ICONS, 'import { createElement, X } from "lucide";'],
    [BOARD_ICONS, 'import { createElement, X as Cross } from "lucide";'],
    [BOARD_ICONS, "import {\n  createElement,\n  MessageSquareReply,\n} from 'lucide';"],
    [BOARD_ICONS, 'import { X } from "lucide";\nimport { other } from "./other.ts";'],
    ["packages/view/src/board-page/icons.test.ts", 'import { createElement, X } from "lucide";'],
    ["packages/view/test/browser/a.ts", 'import { X } from "lucide";'],
  ])("%s may hold %s", (file, source) => {
    expect(from(file, source)).toEqual([]);
  });
});

describe("runtime-specific imports in core, compute and mod (AD-1)", () => {
  const BUILT_INS = ["node:fs", "fs", "fs/promises", "path", "bun", "bun:sqlite", "bun:test"];

  // The mod runs in Claude Code's mod environment, with no Node and no DOM: it reaches the machine
  // only through the mod API (push delivery, design decision 7).
  test.each(["core", "compute", "mod"])(
    "%s sources may not import Node or Bun built-ins",
    (unit) => {
      for (const specifier of BUILT_INS) {
        const violations = checkSource(sourceOf(unit, "a.ts"), importOf(specifier));
        expect(violations).toHaveLength(1);
        expect(violations[0]?.rule).toContain("no Node-only or Bun-only API");
      }
    },
  );

  test.each([
    "packages/server/src/core/a.test.ts",
    "packages/compute/src/graph/a.test.tsx",
    "packages/server/test/core/helpers.ts",
    "packages/mod/test/fake-mod-api.ts",
  ])("%s, a test file, may import them", (file) => {
    for (const specifier of BUILT_INS) {
      expect(checkSource(file, importOf(specifier))).toEqual([]);
    }
  });

  test("test files still keep to the unit boundaries", () => {
    expect(
      checkSource("packages/server/src/core/a.test.ts", importOf("@askboard/server")),
    ).toHaveLength(1);
  });

  test("other units may import built-ins", () => {
    expect(checkSource(fileOf("board-host"), importOf("node:http"))).toEqual([]);
    expect(checkSource(fileOf("bench"), importOf("bun"))).toEqual([]);
  });
});

describe("triple-slash references (AD-1)", () => {
  const reference = (kind: string, value: string) =>
    `/// <reference ${kind}="${value}" />\nexport {};\n`;

  test.each(["contract", "core", "compute", "mod"])(
    "%s sources may not reference type packages or non-ECMAScript libraries",
    (unit) => {
      for (const [kind, value] of [
        ["types", "bun"],
        ["types", "node"],
        ["lib", "dom"],
        ["lib", "webworker"],
      ]) {
        const violations = checkSource(sourceOf(unit, "a.ts"), reference(kind ?? "", value ?? ""));
        expect(violations).toHaveLength(1);
        expect(violations[0]?.rule).toContain("reference no type package");
      }
    },
  );

  test("ECMAScript libraries, test files and other units are allowed", () => {
    expect(checkSource("packages/server/src/core/a.ts", reference("lib", "es2024"))).toEqual([]);
    expect(
      checkSource("packages/server/src/core/a.ts", reference("lib", "esnext.disposable")),
    ).toEqual([]);
    expect(checkSource("packages/server/src/core/a.test.ts", reference("types", "bun"))).toEqual(
      [],
    );
    expect(checkSource("packages/view/src/a.ts", reference("lib", "dom"))).toEqual([]);
    expect(checkSource(fileOf("board-host"), reference("types", "node"))).toEqual([]);
  });

  test("a path reference counts as an import", () => {
    const outside = checkSource(
      "packages/contract/src/a.ts",
      reference("path", "../../server/src/core/globals.d.ts"),
    );
    expect(outside.map((violation) => violation.target)).toEqual(["core"]);
    expect(checkSource("packages/server/src/core/a.ts", reference("path", "local.d.ts"))).toEqual(
      [],
    );
    const allowed = checkSource(
      "packages/widgets/src/a.ts",
      reference("path", "../../view/src/catalog/x.d.ts"),
    );
    expect(allowed.map((violation) => violation.rule)).toEqual([
      expect.stringContaining("import @askboard/view/catalog"),
    ]);
  });

  test.each(["/repo/packages/core/src/x.d.ts", "file:///repo/packages/core/src/x.d.ts"])(
    "the absolute path reference %s fails",
    (path) => {
      const violations = checkSource("packages/server/src/core/a.ts", reference("path", path));
      expect(violations.map((violation) => violation.rule)).toEqual([
        expect.stringContaining("cannot resolve"),
      ]);
    },
  );
});

describe("import forms", () => {
  const FORMS: [string, string][] = [
    ["static import", 'import { x } from "@askboard/core";\nexport const y = x;'],
    ["side-effect import", 'import "@askboard/core";'],
    ["namespace import", 'import * as core from "@askboard/core";\nexport const y = core;'],
    ["re-export", 'export { x } from "@askboard/core";'],
    ["star re-export", 'export * from "@askboard/core";'],
    ["namespace re-export", 'export * as core from "@askboard/core";'],
    ["literal dynamic import", 'export const m = await import("@askboard/core");'],
    ["template dynamic import", "export const m = import(`@askboard/core`);"],
    ["require call", 'export const m = require("@askboard/core");'],
    ["import.meta.require call", 'export const m = import.meta.require("@askboard/core");'],
    ["type-only import", 'import type { X } from "@askboard/core";\nexport type Y = X;'],
    ["inline type import", 'import { type X } from "@askboard/core";\nexport type Y = X;'],
    ["unused import", 'import { x } from "@askboard/core";'],
    ["type-only re-export", 'export type { X } from "@askboard/core";'],
    ["type-only star re-export", 'export type * from "@askboard/core";'],
    ["import type query", 'export type Y = import("@askboard/core").X;'],
    [
      "type-only import with a comment",
      'import /* c */ type { X } from "@askboard/core";\nexport type Y = X;',
    ],
    [
      "inline type import with a comment",
      'import { /* c */ type X } from "@askboard/core";\nexport type Y = X;',
    ],
    ["unspaced type-only import", 'import type{X}from"@askboard/core";\nexport type Y = X;'],
    ["unspaced type-only re-export", 'export type{X}from"@askboard/core";'],
    [
      "import type query with attributes",
      'export type Y = import("@askboard/core", { with: { "resolution-mode": "import" } }).X;',
    ],
  ];

  test.each(FORMS)("a %s is seen", (_form, source) => {
    const violations = checkSource("packages/contract/src/a.ts", source);
    expect(violations.map((violation) => violation.specifier)).toEqual(["@askboard/core"]);
  });

  test("imports in a .tsx file are seen", () => {
    const source = 'import { x } from "@askboard/core";\nexport const E = () => <div>{x}</div>;';
    expect(checkSource("packages/widgets/src/a.tsx", source)).toHaveLength(1);
  });

  test("a default import named type, or starting with type, is a value import", () => {
    const source = 'import type from "@askboard/core";\nexport const y = type;';
    expect(checkSource("packages/contract/src/a.ts", source)).toHaveLength(1);
    const prefixed = 'import typeX from "@askboard/core";\nexport const y = typeX;';
    expect(checkSource("packages/contract/src/a.ts", prefixed)).toHaveLength(1);
  });

  test("specifiers in strings and line comments are not imports", () => {
    const source = [
      "const s = 'import { x } from \"@askboard/core\"';",
      '// import { y } from "@askboard/core";',
      "export { s };",
    ].join("\n");
    expect(checkSource("packages/contract/src/a.ts", source)).toEqual([]);
  });

  test("a non-literal dynamic import is not resolved", () => {
    const source = "const name = 'x';\nexport const m = import(name);";
    expect(checkSource("packages/contract/src/a.ts", source)).toEqual([]);
  });

  test("a file that does not parse fails", () => {
    const violations = checkSource("packages/server/src/core/a.ts", "import { from;");
    expect(violations).toHaveLength(1);
    expect(violations[0]?.rule).toContain("could not parse");
  });
});

describe("the tree and the command", () => {
  let root = "";
  const write = (path: string, source: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), source);
  };

  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), "check-imports-"));
    write("packages/contract/src/index.ts", "export {};\n");
    write("packages/server/src/core/index.ts", importOf("@askboard/contract"));
    write("packages/server/src/core/notes.md", importOf("@askboard/server"));
    write("packages/server/node_modules/dep/index.ts", importOf("@askboard/server"));
    write("packages/view/src/shell.tsx", "export const S = () => <div />;\n");
    write("packages/view/src/types.d.ts", "export type T = string;\n");
  });

  afterAll(() => rmSync(root, { recursive: true, force: true }));

  test("a clean tree passes, skipping node_modules and non-source files", async () => {
    const result = await checkImports(root);
    expect(result.violations).toEqual([]);
    expect(result.files).toBe(4);
  });

  test("main exits 0 on a clean tree and 1 on a violation", async () => {
    const lines: string[] = [];
    const log = (line: string) => lines.push(line);
    expect(await main([root], log)).toBe(0);
    expect(lines.join("\n")).toContain("4 files");

    write("packages/compute/src/index.ts", importOf("@askboard/server"));
    lines.length = 0;
    expect(await main([root], log)).toBe(1);
    expect(lines.join("\n")).toContain('packages/compute/src/index.ts: "@askboard/server"');
  });

  test("files in dot folders are checked; symbolic links fail", async () => {
    write("packages/server/src/core/.internal/a.ts", importOf("@askboard/server"));
    symlinkSync(
      join(root, "packages/contract/src/index.ts"),
      join(root, "packages/contract/src/link.ts"),
    );
    const { violations } = await checkImports(root);
    const files = violations.map((violation) => violation.file);
    expect(files).toContain("packages/server/src/core/.internal/a.ts");
    const link = violations.find((violation) => violation.file === "packages/contract/src/link.ts");
    expect(link?.rule).toContain("symbolic link");
  });

  test("a violation prints the file, the specifier and the rule", () => {
    const [violation] = checkSource(
      "packages/mod/src/a.ts",
      importOf("../../server/src/core/index.ts"),
    );
    expect(violation).toBeDefined();
    if (violation) {
      expect(formatViolation(violation)).toBe(
        `packages/mod/src/a.ts: "../../server/src/core/index.ts" (core): ${violation.rule}`,
      );
    }
  });
});
