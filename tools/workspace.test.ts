import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { TOOL_DEFINITIONS } from "@askboard/contract";

// The workspace layout of design decision 2, from the spine's layer table.
const PACKAGES = ["bench", "compute", "contract", "mod", "server", "view", "widgets"];
// The server's folders: its six units and the three packages folded into it (fold-single-consumer-packages).
const FOLDED = ["core", "hooks", "molecules"];
const SERVER_UNITS = [
  "board-host",
  "core",
  "excerpts",
  "hooks",
  "mcp-tools",
  "molecule-source",
  "molecules",
  "notifier",
  "snapshot",
];
// Exact versions only (spine, Consistency Conventions); workspace links between packages.
const PINNED = /^(\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?|workspace:\*)$/;
const DEPENDENCY_FIELDS = [
  "dependencies",
  "devDependencies",
  "optionalDependencies",
  "peerDependencies",
];

const root = join(import.meta.dir, "..");
const packageDir = (name: string) => join(root, "packages", name);
const readJson = (path: string) => Bun.file(path).json();
const readConfig = async (path: string) =>
  Bun.JSONC.parse(await Bun.file(join(root, path)).text()) as {
    compilerOptions?: Record<string, unknown>;
  };
const manifestPaths = [
  "package.json",
  ...PACKAGES.map((name) => join("packages", name, "package.json")),
];
const configPaths = [
  "tsconfig.base.json",
  "tsconfig.test.json",
  ...PACKAGES.map((name) => join("packages", name, "tsconfig.json")),
  join("packages", "server", "tsconfig.core.json"),
];
const subdirectories = (path: string) =>
  readdirSync(path, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== "node_modules")
    .map((entry) => entry.name)
    .sort();

describe("workspace layout", () => {
  test("packages/ holds exactly the seven packages", () => {
    expect(subdirectories(join(root, "packages"))).toEqual(PACKAGES);
  });

  test.each(PACKAGES)(
    "%s is a private ESM package at the product version with its entry and type configuration",
    async (name) => {
      const manifest = await readJson(join(packageDir(name), "package.json"));
      expect(manifest).toMatchObject({
        name: `@askboard/${name}`,
        private: true,
        type: "module",
      });
      expect(manifest.version).toBe((await readJson(join(root, "package.json"))).version);
      expect(manifest.exports["."]).toBe("./src/index.ts");
      for (const target of Object.values<string>(manifest.exports)) {
        expect(existsSync(join(packageDir(name), target))).toBe(true);
      }
      expect(existsSync(join(packageDir(name), "tsconfig.json"))).toBe(true);
    },
  );

  test.each(FOLDED)("%s is a folder of the server with an index entry", (name) => {
    expect(existsSync(join(packageDir("server"), "src", name, "index.ts"))).toBe(true);
    expect(existsSync(join(packageDir(name)))).toBe(false);
  });

  test("view exports ./assemble, ./catalog, ./icons, ./markdown and ./strings besides its root entry", async () => {
    const manifest = await readJson(join(packageDir("view"), "package.json"));
    expect(Object.keys(manifest.exports).sort()).toEqual([
      ".",
      "./assemble",
      "./catalog",
      "./icons",
      "./markdown",
      "./strings",
    ]);
  });

  test("server holds the nine unit folders", () => {
    expect(subdirectories(join(packageDir("server"), "src"))).toEqual(SERVER_UNITS);
  });

  test("every dependency is pinned exactly", async () => {
    for (const path of manifestPaths) {
      const manifest = await readJson(join(root, path));
      for (const field of DEPENDENCY_FIELDS) {
        for (const [dependency, version] of Object.entries<string>(manifest[field] ?? {})) {
          expect({ path, dependency, version }).toEqual({
            path,
            dependency,
            version: expect.stringMatching(PINNED),
          });
        }
      }
    }
  });

  // Design decision 8: Dependabot ignores @types/bun, which is bumped by hand with the Bun pin.
  test("@types/bun has the version of the Bun pin in packageManager", async () => {
    const { packageManager, devDependencies } = await readJson(join(root, "package.json"));
    expect(packageManager).toMatch(/^bun@\d/);
    expect(devDependencies["@types/bun"]).toBe(packageManager.slice("bun@".length));
  });

  test("every package that declares @types/bun has the version of the Bun pin", async () => {
    const { packageManager } = await readJson(join(root, "package.json"));
    const pin = packageManager.slice("bun@".length);
    for (const path of manifestPaths) {
      const manifest = await readJson(join(root, path));
      for (const field of DEPENDENCY_FIELDS) {
        const version = manifest[field]?.["@types/bun"];
        if (version !== undefined)
          expect({ path, field, version }).toEqual({ path, field, version: pin });
      }
    }
  });

  // icon-set decision 10: the board page's `lucide` is the same release as the view's `lucide-react`.
  const lucidePinMismatch = (manifest: Record<string, Record<string, string> | undefined>) => {
    const field = DEPENDENCY_FIELDS.find((name) => manifest[name]?.lucide !== undefined);
    const vanilla = field === undefined ? undefined : manifest[field]?.lucide;
    const react = DEPENDENCY_FIELDS.map((name) => manifest[name]?.["lucide-react"]).find(Boolean);
    if (vanilla === react) return undefined;
    return `lucide ${vanilla ?? "(missing)"} and lucide-react ${react ?? "(missing)"} differ`;
  };

  test("a fixture that pins lucide and lucide-react apart fails, naming both versions", () => {
    const message = lucidePinMismatch({
      dependencies: { lucide: "1.73.0", "lucide-react": "1.74.0" },
    });
    expect(message).toContain("1.73.0");
    expect(message).toContain("1.74.0");
    expect(
      lucidePinMismatch({ dependencies: { lucide: "1.73.0", "lucide-react": "1.73.0" } }),
    ).toBe(undefined);
    expect(lucidePinMismatch({ dependencies: { "lucide-react": "1.73.0" } })).toContain("missing");
  });

  test("the view pins lucide and lucide-react to one version", async () => {
    const manifest = await readJson(join(root, "packages/view/package.json"));
    expect(manifest.dependencies.lucide).toMatch(PINNED);
    expect(lucidePinMismatch(manifest)).toBeUndefined();
  });

  // The import check resolves only @askboard/* and relative specifiers, so nothing may alias them.
  test("no configuration aliases imports", async () => {
    for (const path of configPaths) {
      const { paths, baseUrl, rootDirs } = (await readConfig(path)).compilerOptions ?? {};
      expect({ path, paths, baseUrl, rootDirs }).toEqual({
        path,
        paths: undefined,
        baseUrl: undefined,
        rootDirs: undefined,
      });
    }
    for (const path of manifestPaths) {
      const { imports } = await readJson(join(root, path));
      expect({ path, imports }).toEqual({ path, imports: undefined });
    }
  });

  // Design decision 3 and AD-1: no DOM, Node or Bun types in core and compute; nor in mod, which
  // reaches the machine only through the mod API (push delivery, design decision 7). Each states
  // its libraries and types itself, so a change to the base configuration cannot add any.
  // core is a folder of the server, with a configuration of its own beside the server's.
  const isolatedConfig = (name: string) =>
    name === "core"
      ? join("packages", "server", "tsconfig.core.json")
      : join("packages", name, "tsconfig.json");
  test.each(["core", "compute", "mod"])(
    "%s compiles with ECMAScript libraries and no types",
    async (name) => {
      const own = (await readConfig(isolatedConfig(name))).compilerOptions ?? {};
      const lib = own.lib as string[] | undefined;
      expect(lib).toBeArray();
      expect((lib ?? []).every((entry) => /^es/i.test(entry))).toBe(true);
      expect(own.types).toEqual([]);
    },
  );
});

// Packaging spec, The plugin and its server entry (plugin-release, design decision 1): the server
// runs the start script through sh, which runs the bundle on Node.
describe("the plugin's server entry", () => {
  const entry = async () =>
    (await readJson(join(root, ".claude-plugin", "plugin.json"))).mcpServers.askboard;

  test("is sh with the start script and CLAUDE_PROJECT_DIR, with no timeout key", async () => {
    expect(await entry()).toEqual({
      command: "sh",
      args: [`\${CLAUDE_PLUGIN_ROOT}/scripts/askboard`],
      env: { CLAUDE_PROJECT_DIR: `\${CLAUDE_PROJECT_DIR}` },
    });
    expect(Object.keys(await entry())).not.toContain("timeout");
  });

  test("names neither bun nor the bundle, and the script it names exists", async () => {
    expect(JSON.stringify(await entry())).not.toMatch(/bun|askboard\.mjs/);
    expect(existsSync(join(root, "scripts", "askboard"))).toBe(true);
  });
});

// Packaging spec, The plugin's skill and agents (askboard-skills, design decision 8): the plugin
// carries its skill by the default folder `skills/<name>/SKILL.md`, which Claude Code finds without
// a manifest key, and no agents.
describe("the plugin carries the skill", () => {
  const skillText = () => Bun.file(join(root, "skills", "askboard", "SKILL.md")).text();

  test("skills/askboard/SKILL.md exists and names itself askboard", async () => {
    expect(existsSync(join(root, "skills", "askboard", "SKILL.md"))).toBe(true);
    expect(await skillText()).toMatch(/^---\nname: askboard\n/);
  });

  test("the plugin manifest has no skills or agents key, and there is no agents folder", async () => {
    const manifest = await readJson(join(root, ".claude-plugin", "plugin.json"));
    expect(Object.keys(manifest)).not.toContain("skills");
    expect(Object.keys(manifest)).not.toContain("agents");
    expect(existsSync(join(root, "agents"))).toBe(false);
  });

  test("the skill named in ask's description is the skill's name", async () => {
    const description = TOOL_DEFINITIONS.find(({ name }) => name === "ask")?.description ?? "";
    const named = /[Tt]he (\S+) skill/.exec(description)?.[1];
    const own = /^name: (.+)$/m.exec(await skillText())?.[1];
    expect(named).toBeDefined();
    expect(named).toBe(own);
  });
});
