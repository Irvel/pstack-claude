import { expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const logScript = fileURLToPath(new URL("../plugins/pstack/skills/show-me-your-work/scripts/log.sh", import.meta.url));

// A spreadsheet runs a leading = + - @ as a formula.
test("cells a spreadsheet would run as a formula are written with a leading quote", () => {
  const dir = mkdtempSync(join(tmpdir(), "pstack-log-"));
  try {
    const log = join(dir, "log.tsv");
    const risky = ["=1+1", "+1", "-1", "@SUM(A1)"];
    for (const cell of [...risky, "plain"]) {
      execFileSync("bash", [logScript, log, "phase", cell, "why", "evidence", "result"]);
    }
    const rows = readFileSync(log, "utf8").trimEnd().split("\n").slice(1).map((line) => line.split("\t"));
    expect(rows.map((row) => row[2])).toEqual([...risky.map((cell) => `'${cell}`), "plain"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("cells holding % and backslash sequences are written as given", () => {
  const dir = mkdtempSync(join(tmpdir(), "pstack-log-"));
  try {
    const log = join(dir, "log.tsv");
    const cells = ["100%", "%s %d %n %%", "\\n \\t \\\\ \\0", "why", "result"];
    execFileSync("bash", [logScript, log, ...cells]);
    const rows = readFileSync(log, "utf8").trimEnd().split("\n").slice(1).map((line) => line.split("\t"));
    expect(rows.map((row) => row.slice(1))).toEqual([cells]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a 200 KB row is appended, though Linux caps one argument at 128 KiB", () => {
  const dir = mkdtempSync(join(tmpdir(), "pstack-log-"));
  try {
    const log = join(dir, "log.tsv");
    const underTheCap = "x".repeat(100_000);
    execFileSync("bash", [logScript, log, "phase", "decision", "why", underTheCap, underTheCap]);
    const rows = readFileSync(log, "utf8").trimEnd().split("\n").slice(1).map((line) => line.split("\t"));
    expect(rows.map((row) => row.slice(1))).toEqual([["phase", "decision", "why", underTheCap, underTheCap]]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
