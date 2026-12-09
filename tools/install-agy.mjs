#!/usr/bin/env node
/**
 * Install plugins/pstack into Antigravity with native agent tool permissions.
 *
 * Keeps skills/ and agent prompt bodies 100% single-source-of-truth in
 * plugins/pstack/, stamping only Antigravity's required agent frontmatter
 * (tools, model, commandExecutionPolicy) during staging, validating with
 * `agy plugin validate --strict`, and installing via `agy plugin install`.
 */

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_PLUGIN = join(REPO_ROOT, "plugins", "pstack");
const MODELS_CONFIG = join(homedir(), ".config", "pstack-ports", "antigravity-models.json");

const AGY_AGENT_TOOLS = {
  "poteto-agent": ["read_file", "edit_file", "write_file", "run_command", "manage_task"],
  "pstack-reviewer": ["read_file", "run_command", "manage_task"],
  "pstack-researcher": ["read_file", "run_command", "manage_task"],
};

const VALID_MODELS = new Set(["inherit", "flash_lite", "flash", "pro"]);

function loadModelOverrides() {
  if (!existsSync(MODELS_CONFIG)) return {};
  try {
    const parsed = JSON.parse(readFileSync(MODELS_CONFIG, "utf8"));
    const out = {};
    for (const [role, model] of Object.entries(parsed)) {
      if (role in AGY_AGENT_TOOLS && VALID_MODELS.has(model)) {
        out[role] = model;
      }
    }
    return out;
  } catch (err) {
    console.warn(`Warning: ignoring invalid ${MODELS_CONFIG}: ${err.message}`);
    return {};
  }
}

function splitFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error("Agent file missing YAML frontmatter");
  const fm = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (m) fm[m[1]] = m[2].trim();
  }
  return { fm, body: match[2] };
}

function stampAgyAgent(agentPath, name, modelOverrides) {
  const { fm, body } = splitFrontmatter(readFileSync(agentPath, "utf8"));
  const tools = AGY_AGENT_TOOLS[name];
  const model = modelOverrides[name] ?? "inherit";
  const toolLines = tools.map((t) => `  - ${t}`).join("\n");
  const rendered = `---
name: ${name}
description: ${fm.description}
mainAgent: false
subagent: true
model: ${model}
commandExecutionPolicy: sandbox
tools:
${toolLines}
---
${body}`;
  writeFileSync(agentPath, rendered, "utf8");
}

function run(cmd, args) {
  execFileSync(cmd, args, { stdio: "inherit" });
}

const dryRun = process.argv.includes("--dry-run");
const stageParent = mkdtempSync(join(tmpdir(), "pstack-agy-"));
const stageDir = join(stageParent, "pstack");

try {
  cpSync(SOURCE_PLUGIN, stageDir, { recursive: true });

  // Drop Claude/Codex-only metadata from the staged Antigravity bundle
  for (const rel of [
    ".claude-plugin",
    ".codex-plugin",
    "hooks/claude-hooks.json",
    "hooks/codex-hooks.json",
    "hooks/session-start.ps1",
    "hooks/session-start-context.md",
    "package.json",
  ]) {
    rmSync(join(stageDir, rel), { recursive: true, force: true });
  }

  const modelOverrides = loadModelOverrides();
  for (const name of Object.keys(AGY_AGENT_TOOLS)) {
    stampAgyAgent(join(stageDir, "agents", `${name}.md`), name, modelOverrides);
  }

  run("agy", ["plugin", "validate", stageDir, "--strict"]);

  if (dryRun) {
    console.log(`Dry run succeeded: ${stageDir}`);
  } else {
    try {
      run("agy", ["plugin", "uninstall", "pstack"]);
    } catch {
      // Ignore if not previously installed
    }
    run("agy", ["plugin", "install", stageDir]);
    run("agy", ["plugin", "list", "--json"]);
  }
} finally {
  rmSync(stageParent, { recursive: true, force: true });
}
