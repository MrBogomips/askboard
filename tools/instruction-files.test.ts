import { describe, expect, test } from "bun:test";
import { lstatSync, readdirSync, readFileSync, readlinkSync } from "node:fs";
import { join } from "node:path";

// The instruction files (AGENTS.md): AGENTS.md is the one instruction file, written by hand and
// committed; CLAUDE.md is a symlink to it and Claude Code's own lines are in .claude/CLAUDE.md.
// OpenSpec's shared skills live in the committed .agents/skills/ and are linked from .claude/skills/.
const ROOT = join(import.meta.dir, "..");
const read = (path: string): string => readFileSync(join(ROOT, path), "utf8");
const ignored = (path: string): boolean =>
  Bun.spawnSync(["git", "check-ignore", "-q", "--no-index", path], { cwd: ROOT }).exitCode === 0;

describe("the instruction files", () => {
  test("AGENTS.md is a real file and CLAUDE.md a symbolic link to it", () => {
    expect(lstatSync(join(ROOT, "AGENTS.md")).isFile()).toBe(true);
    expect(lstatSync(join(ROOT, "CLAUDE.md")).isSymbolicLink()).toBe(true);
    expect(readlinkSync(join(ROOT, "CLAUDE.md"))).toBe("AGENTS.md");
  });

  test("every other CLAUDE.md outside .claude/ links to the AGENTS.md beside it", () => {
    const listed = Bun.spawnSync(
      ["git", "ls-files", "--cached", "--others", "--exclude-standard", "*CLAUDE.md"],
      { cwd: ROOT },
    );
    const nested = listed.stdout
      .toString()
      .split("\n")
      .filter((path) => path.endsWith("/CLAUDE.md") && !path.startsWith(".claude/"));
    for (const path of nested) {
      const link = lstatSync(join(ROOT, path)).isSymbolicLink()
        ? readlinkSync(join(ROOT, path))
        : "";
      expect({ path, link }).toEqual({ path, link: "AGENTS.md" });
    }
  });

  test("the instruction files are committed, never ignored", () => {
    for (const source of [
      "AGENTS.md",
      "CLAUDE.md",
      ".claude/CLAUDE.md",
      "docs/AGENTS.md",
      "docs/CLAUDE.md",
      ".github/AGENTS.md",
      ".github/CLAUDE.md",
      "tools/AGENTS.md",
      "tools/CLAUDE.md",
    ]) {
      expect({ source, ignored: ignored(source) }).toEqual({ source, ignored: false });
    }
  });

  test("OpenSpec's shared skills are not ignored", () => {
    for (const openspec of [
      ".agents/skills/.openspec-target",
      ".agents/skills/openspec-propose/SKILL.md",
    ]) {
      expect({ openspec, ignored: ignored(openspec) }).toEqual({ openspec, ignored: false });
    }
  });

  test("every skill linked into .claude/skills resolves to OpenSpec's tracked shared copy", () => {
    const links = readdirSync(join(ROOT, ".claude/skills")).filter((name) =>
      lstatSync(join(ROOT, ".claude/skills", name)).isSymbolicLink(),
    );
    expect(links.length).toBeGreaterThan(0);
    for (const name of links) {
      expect(name).toStartWith("openspec-");
      expect(readlinkSync(join(ROOT, ".claude/skills", name))).toBe(`../../.agents/skills/${name}`);
      const tracked = Bun.spawnSync(
        ["git", "ls-files", "--error-unmatch", `.agents/skills/${name}/SKILL.md`],
        { cwd: ROOT },
      );
      expect({ name, tracked: tracked.exitCode }).toEqual({ name, tracked: 0 });
    }
  });
});
