#!/usr/bin/env bun
// Stamps VERSION into every manifest that carries a copy, and checks the
// plugin's cross-file rules. Idempotent. `bun tools/generate.mjs --check`
// writes nothing and fails when a copy is stale or a rule is broken.

import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { isMain, PLUGIN, SKILLS } from "./plugin.mjs";
import { markdownFiles, pathIsInside, validateProsePaths, validateSkillsTree, walk } from "./validate-skills.mjs";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const repoRelative = (root, file) => relative(root, file).split(sep).join("/");

export const VERSIONED_MANIFESTS = [
  ".claude-plugin/marketplace.json",
  `${PLUGIN}/.claude-plugin/plugin.json`,
  `${PLUGIN}/.codex-plugin/plugin.json`,
  `${PLUGIN}/.antigravity-plugin/plugin.json`,
];

// The hooks files Claude Code and Codex load. Antigravity's hooks.json has
// another shape, and `agy plugin validate --strict` checks it.
const HOOKS_FILES = ["hooks/claude-hooks.json", "hooks/codex-hooks.json"];

// Replace the manifest's single "version" value, preserving all formatting.
// A second "version" field would make the replace ambiguous, so it fails.
export function stampVersion(text, version, file) {
  const fields = text.match(/"version"\s*:\s*"[^"]*"/g) ?? [];
  if (fields.length !== 1) {
    throw new Error(`${file}: expected exactly 1 "version" field, found ${fields.length}`);
  }
  return text.replace(/("version"\s*:\s*)"[^"]*"/, `$1"${version}"`);
}

// The lines outside fenced code blocks.
function outsideFences(lines) {
  let fence = null;
  return lines.filter((line) => {
    const [, mark, after] = line.match(/^ {0,3}(`{3,}|~{3,})(.*)/) ?? [];
    if (fence) {
      if (mark?.startsWith(fence) && !after.trim()) fence = null;
      return false;
    }
    if (mark) fence = mark;
    return !mark;
  });
}

// Plugin updates install by version number, so every release needs a VERSION
// bump and a CHANGES.md entry, newest first.
export function assertChangesHeading(changelog, version) {
  const lines = outsideFences(changelog.split("\n"));
  const current = lines.find((line) => line.startsWith(`## ${version} `));
  if (!current) throw new Error(`CHANGES.md has no "## ${version} - <title>" heading`);
  const leadsWithVersion = (line) => /(?:^|\D)\d+\.\d+\.\d/.test(line.match(/^#+\s*(\S*)/)?.[1] ?? "");
  const newest = lines.find(leadsWithVersion);
  if (newest !== current) throw new Error(`CHANGES.md's newest release heading is "${newest}", but VERSION is ${version}`);
  const headings = lines.filter((line) => /^## \d+\.\d+\.\d+/.test(line));
  const malformed = headings.filter((line) => !/^## \d+\.\d+\.\d+ - \S/.test(line));
  if (malformed.length) {
    throw new Error(`CHANGES.md release headings read "## <version> - <title>":\n${malformed.join("\n")}`);
  }
  const versions = headings.map((line) => line.split(" ")[1]);
  const repeated = headings.filter((_, i) => versions.indexOf(versions[i]) !== versions.lastIndexOf(versions[i]));
  if (repeated.length) throw new Error(`CHANGES.md heads two entries with one version:\n${repeated.join("\n")}`);
}

// Split a Markdown file into its YAML frontmatter and the text after it.
// `data` is null when the file does not open with a frontmatter block.
export function parseFrontmatter(text) {
  const block = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!block) return { data: null, body: text };
  return { data: Bun.YAML.parse(block[1]) ?? {}, body: text.slice(block[0].length) };
}

// Every skill needs a portable Agent Skills name and description. Claude Code
// tolerates frontmatter that strict YAML rejects; other readers do not.
export function agentSkills(skillsDir) {
  const skills = [];
  for (const entry of readdirSync(skillsDir).sort()) {
    const path = join(skillsDir, entry, "SKILL.md");
    if (!statSync(join(skillsDir, entry)).isDirectory() || !existsSync(path)) continue;
    let front;
    try {
      front = parseFrontmatter(readFileSync(path, "utf8")).data ?? {};
    } catch (err) {
      throw new Error(`${path}: frontmatter is not valid YAML: ${err.message}`);
    }
    const name = front.name;
    if (name !== entry) throw new Error(`${path}: frontmatter name "${name}" != directory "${entry}"`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || name.length > 64) {
      throw new Error(`${path}: frontmatter name "${name}" is not a portable Agent Skills name`);
    }
    const description = front.description;
    if (typeof description !== "string" || !description) {
      throw new Error(`${path}: skill has no description frontmatter`);
    }
    if (description.length > 1024) {
      throw new Error(`${path}: description exceeds the portable Agent Skills limit of 1024 characters`);
    }
    // The flag makes the Skill tool refuse a model-initiated invocation, which
    // breaks the SessionStart routing.
    if (front["disable-model-invocation"] === true) {
      throw new Error(`${path}: disable-model-invocation: true breaks model-initiated entry`);
    }
    skills.push({ name, description });
  }
  return skills;
}

// Every agent file the plugin ships. Claude Code registers the agents/
// directory by default, so plugin.json carries no "agents" list.
export function pluginAgentPaths(pluginRoot) {
  const dir = join(pluginRoot, "agents");
  return existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith(".md"))
        .sort()
        .map((f) => `./agents/${f}`)
    : [];
}

// Layout rules that live outside any one skill.
export function validatePluginLayout(pluginRoot) {
  // Claude Code lists a plugin's commands and its skills in the slash menu,
  // so a command beside a same-named skill shows twice.
  if (existsSync(join(pluginRoot, "commands"))) {
    throw new Error(`${PLUGIN}/commands/ exists; remove it, since each skill already serves its own slash command and Claude Code would list a command beside it`);
  }
  // Codex reads a root plugin.json ahead of .codex-plugin/plugin.json and
  // loads no hooks from it, so the SessionStart hook never runs.
  if (existsSync(join(pluginRoot, "plugin.json"))) {
    throw new Error(`${PLUGIN}/plugin.json exists; Codex then skips the hooks .codex-plugin/plugin.json names`);
  }
  // An "agents" list replaces Claude Code's default agents/ directory, so it
  // would drop every agent it fails to name.
  const manifest = join(pluginRoot, ".claude-plugin/plugin.json");
  if (existsSync(manifest) && Object.hasOwn(JSON.parse(readFileSync(manifest, "utf8")), "agents")) {
    throw new Error(`${PLUGIN}/.claude-plugin/plugin.json has an "agents" list; Claude Code registers agents/ by default`);
  }
  // A plugin's agents register under the plugin namespace, so a dispatch of
  // the bare name errors at runtime with "Agent type 'x' not found".
  const agents = pluginAgentPaths(pluginRoot).map((p) => basename(p, ".md"));
  const bareDispatches = [];
  for (const file of markdownFiles(join(pluginRoot, "skills"))) {
    readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      for (const [, name] of line.matchAll(/(?:^|\W|\\[a-z])subagent_type[\s\\"'`*]*[:=][\s\\"'`*]*([a-z0-9-]+)(?![\w-]|\.\w)/g)) {
        if (agents.includes(name)) {
          bareDispatches.push(`${repoRelative(pluginRoot, file)}:${i + 1}: subagent_type: "${name}" (use "pstack:${name}")`);
        }
      }
    });
  }
  if (bareDispatches.length) {
    throw new Error(`plugin agents are dispatched by their namespaced name:\n${bareDispatches.join("\n")}`);
  }
  const markers = [];
  for (const file of walk(pluginRoot)) {
    if (!lstatSync(file).isFile()) continue;
    const raw = readFileSync(file);
    if (raw.includes(0)) continue;
    raw.toString("utf8").split("\n").forEach((line, i) => {
      if (/^(<{7}|\|{7}|={7}|>{7})( |$)/.test(line)) markers.push(`${repoRelative(pluginRoot, file)}:${i + 1}: ${line}`);
    });
  }
  if (markers.length) {
    throw new Error(`unresolved merge conflict markers:\n${markers.join("\n")}`);
  }
}

// Claude Code's loader tolerates frontmatter that strict YAML rejects, so an
// agent file can load locally and still be unreadable to another parser.
export function validateAgentFrontmatter(pluginRoot) {
  const failures = pluginAgentPaths(pluginRoot).flatMap((path) => {
    try {
      const { data } = parseFrontmatter(readFileSync(join(pluginRoot, path), "utf8"));
      if (!data?.name || !data?.description) return [`${path}: frontmatter needs a name and a description`];
      const file = basename(path, ".md");
      return data.name === file ? [] : [`${path}: frontmatter name "${data.name}" != file name "${file}"`];
    } catch (err) {
      return [`${path}: ${err.message}`];
    }
  });
  if (failures.length) throw new Error(`agent frontmatter is not readable YAML:\n${failures.join("\n")}`);
}

// Every ${CLAUDE_PLUGIN_ROOT}/<path> a command hook names must exist in the
// plugin, and one the command executes directly must be executable, or the
// SessionStart hook fails silently for every user.
export function validateHooks(hooksJson, { statOf, file, checkExecutable = true }) {
  const raw = JSON.parse(hooksJson);
  if (typeof raw?.hooks !== "object" || !raw.hooks) throw new Error(`${file}: no "hooks" object`);
  const faults = [];
  for (const [event, groups] of Object.entries(raw.hooks)) {
    for (const hook of groups.flatMap((group) => group.hooks ?? [])) {
      if (hook.type !== "command") continue;
      for (const command of [hook.command, hook.commandWindows]) {
        if (command === undefined) continue;
        const refs = [...command.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([^"\s]+)/g)].map((m) => m[1]);
        if (!refs.length) {
          faults.push(`${event}: command does not reference \${CLAUDE_PLUGIN_ROOT}: ${command}`);
          continue;
        }
        const executed = command.replace(/^"/, "").startsWith("${CLAUDE_PLUGIN_ROOT}/");
        refs.forEach((rel, i) => {
          const st = statOf(rel);
          if (!st) faults.push(`${event}: ${rel} does not exist in the plugin`);
          else if (checkExecutable && i === 0 && executed && !(st.mode & 0o111)) faults.push(`${event}: ${rel} is not executable`);
        });
      }
    }
  }
  if (faults.length) throw new Error(`${file}:\n  ${faults.join("\n  ")}`);
}

// Each versioned manifest whose text differs from its stamped form, with that form.
export function staleManifests(root) {
  const version = readFileSync(join(root, "VERSION"), "utf8").trim();
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`VERSION must be MAJOR.MINOR.PATCH, got "${version}"`);
  return VERSIONED_MANIFESTS.flatMap((file) => {
    const text = readFileSync(join(root, file), "utf8");
    const stamped = stampVersion(text, version, file);
    return stamped === text ? [] : [{ file, text: stamped }];
  });
}

// Every rule the tree under `root` breaks, one message per failing check.
export function problems(root) {
  const failures = [];
  const attempt = (check) => {
    try {
      check();
    } catch (err) {
      failures.push(err.message);
    }
  };
  const pluginRoot = join(root, PLUGIN);
  const skillsDir = join(root, SKILLS);
  const statOf = (rel) => {
    const full = join(pluginRoot, rel);
    if (!existsSync(full) || !pathIsInside(realpathSync(pluginRoot), realpathSync(full))) return null;
    return statSync(full);
  };
  attempt(() => assertChangesHeading(readFileSync(join(root, "CHANGES.md"), "utf8"), readFileSync(join(root, "VERSION"), "utf8").trim()));
  attempt(() => agentSkills(skillsDir));
  attempt(() => validateSkillsTree(skillsDir));
  attempt(() => validateProsePaths(skillsDir));
  attempt(() => validatePluginLayout(pluginRoot));
  attempt(() => validateAgentFrontmatter(pluginRoot));
  // Windows stat modes cannot represent the POSIX execute bits.
  const checkExecutable = process.platform !== "win32";
  for (const file of HOOKS_FILES) {
    attempt(() => validateHooks(readFileSync(join(pluginRoot, file), "utf8"), { statOf, file, checkExecutable }));
  }
  return failures;
}

function main() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== "--check")) throw new Error("usage: bun tools/generate.mjs [--check]");
  const check = args.includes("--check");
  const failures = [];
  const stale = staleManifests(repo);
  if (check && stale.length) {
    failures.push(`manifest versions differ from VERSION; run bun tools/generate.mjs:\n${stale.map(({ file }) => `  ${file}`).join("\n")}`);
  } else {
    for (const { file, text } of stale) {
      writeFileSync(join(repo, file), text);
      console.log(`write: ${file}`);
    }
  }
  failures.push(...problems(repo));
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  if (failures.length) process.exit(1);
  console.log("ok: manifest versions, CHANGES.md, skill frontmatter, skill links, prose paths, plugin layout, agent frontmatter, and hooks pass their checks");
}

if (isMain(import.meta.url)) {
  try {
    main();
  } catch (err) {
    console.error(`FAIL: ${err.message}`);
    process.exit(1);
  }
}
