# Contributing

This repo is a fork of [pstack](https://github.com/cursor/plugins/tree/main/pstack) that ships one plugin, `plugins/pstack/`, to Claude Code, Codex, and Antigravity. The skills tree is shared, and each runtime gets a tool mapping in `plugins/pstack/skills/poteto-mode/references/` (`claude-tools.md`, `codex-tools.md`, `agy-tools.md`). The fork no longer syncs from upstream.

## Before you open a PR

Run the checks:

```shell
bun tools/generate.mjs --check
bun test
```

Then check each harness's packaging:

```shell
claude plugin validate plugins/pstack
node tools/install-agy.mjs --dry-run
```

If you changed `plugins/pstack/skills/poteto-mode/scripts/`, run its own suite there:

```shell
cd plugins/pstack/skills/poteto-mode/scripts
bun install --frozen-lockfile
bun run typecheck
bun test watch-pr
```

## What the generator checks

`bun tools/generate.mjs` stamps the root `VERSION` into every manifest that carries a version. With `--check` it writes nothing and fails on a stale manifest. Both runs also fail on any of these:

- **No `CHANGES.md` entry for `VERSION`.** The newest `## <version> - <title>` heading must be the current version.
- **Skill frontmatter strict YAML cannot read.** Claude Code tolerates an unquoted colon followed by a space in a description; other readers reject the skill. Quote such a description.
- **A skill name that differs from its directory, or a missing or over-long description.**
- **`disable-model-invocation` on a skill.** It makes the Skill tool refuse the invocation, which breaks the SessionStart routing.
- **A `plugins/pstack/commands/` directory.** Claude Code would list each command beside its same-named skill.
- **A `plugins/pstack/plugin.json`.** Codex reads it ahead of `.codex-plugin/plugin.json` and then loads no hooks.
- **An `agents` list in `.claude-plugin/plugin.json`.** It replaces Claude Code's default `agents/` directory.
- **A plugin agent dispatched by its bare name.** Use `subagent_type: "pstack:<name>"`.
- **A merge conflict marker anywhere under `plugins/pstack/`.**
- **A broken local Markdown link, or prose naming a plugin file the install does not carry.**
- **A hook in `hooks/claude-hooks.json` or `hooks/codex-hooks.json` whose script is missing or not executable.**

## Releasing

Plugin updates install by version number, so a change merged without a version bump never reaches an installed copy. To release, edit `VERSION`, add a `## <version> - <title>` entry at the top of `CHANGES.md`, and run `bun tools/generate.mjs`. Then update each harness: `claude plugin update pstack@pstack-claude` for Claude Code, `codex plugin marketplace upgrade pstack-claude` followed by `codex plugin add pstack@pstack-claude` for Codex, and `node tools/install-agy.mjs` for Antigravity.

## Commit and PR style

- Explain what changed and why. The diff already shows how.
- One concern per PR.
- Claim only what you verified, and name the check: "101/101 bun tests pass" beats "tests pass".
