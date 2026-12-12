// The SessionStart hook each runtime runs: Claude Code and Codex read the
// routing mandate as plain text, Antigravity as one JSON object, and a
// `session hook: off` line in the runtime's model sheet silences it.
import { afterEach, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const plugin = fileURLToPath(new URL("../plugins/pstack", import.meta.url));
const context = readFileSync(join(plugin, "hooks/session-start-context.md"), "utf8");
const agyContext = readFileSync(join(plugin, "hooks/session-start-agy.md"), "utf8");

const made = [];
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});
const home = () => {
  const dir = mkdtempSync(join(tmpdir(), "pstack-hook-home-"));
  made.push(dir);
  return dir;
};
const run = (runtime, env) =>
  spawnSync(join(plugin, "hooks/session-start.sh"), runtime ? [runtime] : [], {
    cwd: plugin,
    encoding: "utf8",
    env: { PATH: process.env.PATH, CLAUDE_PLUGIN_ROOT: plugin, ...env },
  });
const sheetOff = (path) => {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, "feature, refactoring: opus\nsession hook: off\n");
};

test.each(["claude", "codex"])("%s gets the routing mandate as plain text", (runtime) => {
  const result = run(runtime, { HOME: home() });
  expect(result.status).toBe(0);
  expect(result.stdout).toBe(context);
});

test("agy gets the routing mandate as one JSON object", () => {
  const result = run("agy", { HOME: home() });
  expect(result.status).toBe(0);
  const { injectSteps } = JSON.parse(result.stdout);
  expect(injectSteps[0].systemMessage.systemMessage).toBe(agyContext.trimEnd());
});

test.each([
  ["claude", (h) => join(h, ".claude/pstack-models.md"), {}],
  ["claude", (h) => join(h, "config/pstack-models.md"), (h) => ({ CLAUDE_CONFIG_DIR: join(h, "config") })],
  ["claude", (h) => join(h, "project/.claude/pstack-models.md"), (h) => ({ CLAUDE_PROJECT_DIR: join(h, "project") })],
  ["codex", (h) => join(h, ".codex/pstack-models.md"), {}],
  ["codex", (h) => join(h, "codex-home/pstack-models.md"), (h) => ({ CODEX_HOME: join(h, "codex-home") })],
])("%s stays silent when its sheet at %# turns the hook off", (runtime, sheet, env) => {
  const h = home();
  sheetOff(sheet(h));
  const result = run(runtime, { HOME: h, ...(typeof env === "function" ? env(h) : env) });
  expect({ status: result.status, stdout: result.stdout }).toEqual({ status: 0, stdout: "" });
});

test("agy prints an empty object when its sheet turns the hook off", () => {
  const h = home();
  sheetOff(join(h, ".gemini/config/pstack-models.md"));
  expect(run("agy", { HOME: h }).stdout).toBe("{}\n");
});

test("a sheet without the off line leaves the hook on", () => {
  const h = home();
  writeFileSync(join(h, "pstack-models.md"), "session hook: on\n");
  expect(run("codex", { HOME: h, CODEX_HOME: h }).stdout).toBe(context);
});

test("an unknown runtime exits 2 and names the expected ones", () => {
  const result = run("copilot", { HOME: home() });
  expect(result.status).toBe(2);
  expect(result.stderr).toContain("expected agy, claude, or codex");
});

// codex-hooks.json runs session-start.ps1 on Windows. Each PowerShell launch
// takes about a second.
const pwsh = ["pwsh", "pwsh-preview"].find((bin) => spawnSync(bin, ["-v"]).status === 0);
const runPs = (h, env = {}) =>
  spawnSync(pwsh, ["-NoProfile", "-File", join(plugin, "hooks/session-start.ps1"), "codex"], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, USERPROFILE: h, ...env },
  });

test.skipIf(!pwsh)("the PowerShell hook prints the mandate and honors a CRLF or UTF-16 sheet that turns it off", () => {
  const h = home();
  expect(runPs(h).stdout).toBe(context);
  mkdirSync(join(h, ".codex"));
  const sheet = join(h, ".codex/pstack-models.md");
  writeFileSync(sheet, "x: y\r\nsession hook: off\r\n");
  expect(runPs(h).stdout).toBe("");
  writeFileSync(sheet, Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("session hook: off\n", "utf16le")]));
  expect(runPs(h).stdout).toBe("");
  writeFileSync(sheet, "session hook: offx\n");
  expect(runPs(h).stdout).toBe(context);
  writeFileSync(join(h, "pstack-models.md"), "session hook: off\n");
  expect(runPs(h, { CODEX_HOME: h }).stdout).toBe("");
}, 30_000);
