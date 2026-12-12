// Unit tests for the generator: the version stamp, the changelog check, and
// the plugin rules it enforces on a copy of the repo.
import { afterEach, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

import { assertChangesHeading, parseFrontmatter, problems, stampVersion, VERSIONED_MANIFESTS } from "../tools/generate.mjs";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));

describe("stampVersion", () => {
  test("rewrites the single version field and keeps formatting", () => {
    const text = '{\n  "name": "x",\n  "version":   "0.1.0",\n  "keywords": []\n}\n';
    expect(stampVersion(text, "0.2.0", "m.json")).toBe(
      '{\n  "name": "x",\n  "version":   "0.2.0",\n  "keywords": []\n}\n',
    );
  });

  test("refuses a manifest with zero or two version fields", () => {
    expect(() => stampVersion('{"name":"x"}', "1.0.0", "m.json")).toThrow('m.json: expected exactly 1 "version" field, found 0');
    expect(() => stampVersion('{"version":"1","dep":{"version":"2"}}', "1.0.0", "m.json")).toThrow("found 2");
  });
});

describe("assertChangesHeading", () => {
  test("requires the current version's heading and one shape for every release heading", () => {
    expect(() => assertChangesHeading("## 0.9.1 - title\n## 0.9.0 - older\n", "0.9.1")).not.toThrow();
    expect(() => assertChangesHeading("## 0.9.10 - title\n", "0.9.1")).toThrow('no "## 0.9.1 - <title>" heading');
    expect(() => assertChangesHeading("## 0.9.1 - title\n## 0.9.0 — em dash\n## 0.8.9\n", "0.9.1")).toThrow(
      'read "## <version> - <title>":\n## 0.9.0 — em dash\n## 0.8.9',
    );
  });

  test("a heading newer than VERSION fails naming both, so an entry without a bump cannot ship", () => {
    expect(() => assertChangesHeading("# Changes\n\n## 0.9.71 - newer\n\n## 0.9.70 - current\n", "0.9.70")).toThrow(
      'CHANGES.md\'s newest release heading is "## 0.9.71 - newer", but VERSION is 0.9.70',
    );
  });

  test("a newer version that only extends VERSION fails like any other", () => {
    expect(() => assertChangesHeading("# Changes\n\n## 0.9.70 - newer\n\n## 0.9.7 - current\n", "0.9.7")).toThrow(
      'CHANGES.md\'s newest release heading is "## 0.9.70 - newer", but VERSION is 0.9.7',
    );
  });

  test.each(["## v0.9.71 - newer", "## [0.9.71] - newer", "##  0.9.71 - newer", "##0.9.71 - newer", "### 0.9.71 - newer", "# 0.9.71 - newer"])(
    "an entry headed %s above the VERSION heading fails, whatever its level, spacing, or decoration",
    (heading) => {
      expect(() => assertChangesHeading(`# Changes\n\n${heading}\n\n## 0.9.70 - current\n`, "0.9.70")).toThrow(
        `CHANGES.md's newest release heading is "${heading}", but VERSION is 0.9.70`,
      );
    },
  );

  test.each(["## About this file", "## Unreleased", "## Format since 0.9.13", "## 2.0 plans"])(
    "a heading that does not lead with a three-part version is no entry and may sit above the newest: %s",
    (heading) => {
      expect(() => assertChangesHeading(`# Changes\n\n${heading}\n\n## 0.9.71 - new\n\n## 0.9.70 - old\n`, "0.9.71")).not.toThrow();
    },
  );

  test("a version that heads two entries fails naming both, so new work under the old number cannot ship", () => {
    expect(() => assertChangesHeading("# Changes\n\n## 0.9.70 - newer work\n\n## 0.9.70 - current\n", "0.9.70")).toThrow(
      "CHANGES.md heads two entries with one version:\n## 0.9.70 - newer work\n## 0.9.70 - current",
    );
  });

  test("a heading that is not a release may sit below the newest entry", () => {
    expect(() => assertChangesHeading("## 0.9.1 - title\n\n## Upstream review\n\n## 0.9.0 - older\n", "0.9.1")).not.toThrow();
  });

  test.each([
    ["an older heading quoted in the newest entry", "## 0.9.71 - new\n\n```\n## 0.9.70 - old\n```\n\n## 0.9.70 - old\n"],
    ["a sample heading above the first entry", "```md\n## 1.2.3 - title\n```\n\n## 0.9.71 - new\n\n## 0.9.70 - old\n"],
    ["a tilde fence", "## 0.9.71 - new\n\n~~~\n## 0.9.70 - old\n~~~\n\n## 0.9.70 - old\n"],
    ["an indented fence", "## 0.9.71 - new\n\n ```\n## 0.9.70 - old\n ```\n\n## 0.9.70 - old\n"],
    ["a longer fence holding a shorter one", "## 0.9.71 - new\n\n````\n```\n## 0.9.70 - old\n```\n````\n\n## 0.9.70 - old\n"],
    ["a tilde line inside a backtick fence", "## 0.9.71 - new\n\n```\n~~~\n## 0.9.70 - old\n~~~\n```\n\n## 0.9.70 - old\n"],
    ["a longer run closing a shorter fence", "```\n## 1.2.3 - sample\n````\n\n## 0.9.71 - new\n\n## 0.9.70 - old\n"],
    ["a marker with an info string inside a fence", "```\n```md\n## 1.2.3 - sample\n```\n\n## 0.9.71 - new\n\n## 0.9.70 - old\n"],
  ])("a heading inside a code fence heads no entry: %s", (_, body) => {
    expect(() => assertChangesHeading(`# Changes\n\n${body}`, "0.9.71")).not.toThrow();
  });

  test.each([
    ["in the middle of a line", "Quote a heading in a ``` fence."],
    ["indented four spaces, which is a code block", "    ```"],
  ])("three backticks %s open no fence", (_, line) => {
    expect(() => assertChangesHeading(`# Changes\n\n${line}\n\n## 0.9.71 - new\n\n## 0.9.70 - old\n`, "0.9.71")).not.toThrow();
  });

  test("a VERSION heading that sits only inside a code fence is no heading", () => {
    expect(() => assertChangesHeading("# Changes\n\n```\n## 0.9.71 - new\n```\n\n## 0.9.70 - old\n", "0.9.71")).toThrow(
      'no "## 0.9.71 - <title>" heading',
    );
  });
});


describe("parseFrontmatter", () => {
  test("splits the YAML block from the body", () => {
    expect(parseFrontmatter("---\nname: x\nflag: false \n---\n\nbody\n")).toEqual({
      data: { name: "x", flag: false },
      body: "\nbody\n",
    });
  });

  test("reads a CRLF block", () => {
    expect(parseFrontmatter("---\r\nname: x\r\n---\r\nbody\r\n")).toEqual({ data: { name: "x" }, body: "body\r\n" });
  });

  test("returns null data and the whole text when there is no block", () => {
    expect(parseFrontmatter("# title\n---\nname: x\n---\n")).toEqual({
      data: null,
      body: "# title\n---\nname: x\n---\n",
    });
  });
});


describe("the repo", () => {
  const made = [];
  afterEach(() => {
    for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
  });
  const scratch = (prefix) => {
    const dir = mkdtempSync(join(tmpdir(), prefix));
    made.push(dir);
    return dir;
  };
  const repoCopy = () => {
    const dir = scratch("pstack-generate-");
    cpSync(repoRoot, dir, { recursive: true, filter: (src) => ![".git", "node_modules"].includes(basename(src)) });
    return dir;
  };
  const generate = (root, ...args) =>
    spawnSync(process.execPath, [join(root, "tools/generate.mjs"), ...args], { encoding: "utf8" });
  const read = (root, rel) => readFileSync(join(root, rel), "utf8");
  const edit = (root, rel, change) => writeFileSync(join(root, rel), change(read(root, rel)));
  const HOOKS = "plugins/pstack/hooks/codex-hooks.json";

  test("the working tree passes every check", () => {
    expect(problems(repoRoot)).toEqual([]);
    expect(generate(repoRoot, "--check").status).toBe(0);
  });

  test("--check names each manifest whose version differs from VERSION and writes nothing; a write run stamps them all", () => {
    const root = repoCopy();
    writeFileSync(join(root, "VERSION"), "9.9.9\n");
    edit(root, "CHANGES.md", (text) => text.replace(/^## /m, "## 9.9.9 - next\n\n## "));
    const before = VERSIONED_MANIFESTS.map((file) => read(root, file));
    const check = generate(root, "--check");
    expect(check.status).toBe(1);
    for (const file of VERSIONED_MANIFESTS) expect(check.stderr).toContain(`\n  ${file}`);
    expect(VERSIONED_MANIFESTS.map((file) => read(root, file))).toEqual(before);
    const write = generate(root);
    expect(write.status).toBe(0);
    for (const file of VERSIONED_MANIFESTS) expect(read(root, file)).toContain('"version": "9.9.9"');
    expect(generate(root, "--check").status).toBe(0);
  });

  test("a VERSION bump without a CHANGES.md entry fails", () => {
    const root = repoCopy();
    writeFileSync(join(root, "VERSION"), "9.9.9\n");
    expect(generate(root).stderr).toContain('FAIL: CHANGES.md has no "## 9.9.9 - <title>" heading');
  });

  test("problems reports skill frontmatter strict YAML cannot read", () => {
    const root = repoCopy();
    edit(root, "plugins/pstack/skills/why/SKILL.md", (text) => text.replace(/^description: .*$/m, "description: a: b"));
    expect(problems(root)).toEqual([expect.stringMatching(/skills\/why\/SKILL\.md: frontmatter is not valid YAML/)]);
  });

  test("problems reports an agent whose frontmatter name is not its file name", () => {
    const root = repoCopy();
    edit(root, "plugins/pstack/agents/poteto-agent.md", (text) => text.replace(/^name: .*$/m, "name: other"));
    expect(problems(root)).toEqual([
      expect.stringContaining('./agents/poteto-agent.md: frontmatter name "other" != file name "poteto-agent"'),
    ]);
  });

  test("problems reports a bare agent dispatch", () => {
    const root = repoCopy();
    edit(root, "plugins/pstack/skills/unslop/SKILL.md", (text) => `${text}\nsubagent_type: "poteto-agent"\n`);
    expect(problems(root)).toEqual([expect.stringContaining('skills/unslop/SKILL.md:')]);
  });

  test("problems reports a root plugin.json", () => {
    const root = repoCopy();
    writeFileSync(join(root, "plugins/pstack/plugin.json"), "{}");
    expect(problems(root)).toEqual(["plugins/pstack/plugin.json exists; Codex then skips the hooks .codex-plugin/plugin.json names"]);
  });

  test("problems reports a hook script that is missing, outside the plugin, or not executable", () => {
    const root = repoCopy();
    const text = read(root, HOOKS);
    writeFileSync(join(root, HOOKS), text.replaceAll("hooks/session-start.sh", "../../tools/generate.mjs"));
    expect(problems(root)).toEqual([expect.stringContaining("../../tools/generate.mjs does not exist in the plugin")]);
    const outside = join(scratch("pstack-outside-"), "start.sh");
    writeFileSync(outside, "#!/bin/sh\n", { mode: 0o755 });
    symlinkSync(outside, join(root, "plugins/pstack/hooks/linked.sh"));
    writeFileSync(join(root, HOOKS), text.replaceAll("hooks/session-start.sh", "hooks/linked.sh"));
    expect(problems(root)).toEqual([expect.stringContaining("hooks/linked.sh does not exist in the plugin")]);
    writeFileSync(join(root, HOOKS), text);
    chmodSync(join(root, "plugins/pstack/hooks/session-start.sh"), 0o644);
    const failures = problems(root);
    expect(failures).toHaveLength(2);
    for (const failure of failures) expect(failure).toContain("hooks/session-start.sh is not executable");
  });

  test("problems reports a root with no plugin directory and does not throw", () => {
    expect(problems(scratch("pstack-empty-"))).toContainEqual(expect.stringContaining("hooks/claude-hooks.json"));
  });
});
