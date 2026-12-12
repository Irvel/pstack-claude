param([string] $Runtime)
$ErrorActionPreference = 'Stop'

# codex-hooks.json passes its runtime name, as for session-start.sh.
if ($Runtime -cne 'codex') {
    [Console]::Error.WriteLine("session-start.ps1: unknown runtime '$Runtime' (expected codex)")
    exit 2
}

$sheetRoot = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE '.codex' }
$sheet = Join-Path $sheetRoot 'pstack-models.md'

# A missing, unreadable, or undecodable sheet leaves the hook on, as
# session-start.sh does. Lines are compared ordinally, as grep compares bytes.
if (Test-Path -LiteralPath $sheet -PathType Leaf) {
    try {
        $bytes = [System.IO.File]::ReadAllBytes($sheet)
        # Windows PowerShell 5.1's `>` writes UTF-16 LE with a byte-order mark.
        $encoding = if ($bytes.Length -ge 2 -and $bytes[0] -eq 0xFF -and $bytes[1] -eq 0xFE) { [System.Text.UnicodeEncoding]::new($false, $false, $true) } else { [System.Text.UTF8Encoding]::new($false) }
        $lines = ($encoding.GetString($bytes) -replace '^﻿', '') -split "`n" | ForEach-Object { $_ -replace "`r$", '' }
        if ([Array]::IndexOf([string[]] $lines, 'session hook: off') -ge 0) { exit 0 }
    } catch { }
}

[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::Write([System.IO.File]::ReadAllText((Join-Path $PSScriptRoot 'session-start-context.md'), [System.Text.Encoding]::UTF8))
