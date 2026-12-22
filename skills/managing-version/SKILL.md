---
name: managing-version
description: Reads or bumps the project VERSION file deterministically. Use when the user asks to "show version", "bump version", "release X.Y.Z", or "what version are we on".
allowed-tools: Bash Read
metadata:
  dstack:
    type: deterministic
    version: 0.2.4
    context_budget_tokens: 1000
    side_effects: local
    agency: reactive
    triggers:
      - show version
      - bump version
      - release version
      - what version
---
# /managing-version

Show or bump the project's VERSION file. The script in `scripts/` does
the real work — your job is to pick which subcommand to run and pass
through the user's intent.

## Decide which script invocation fits

Run `dstack run managing-version version.sh <subcommand>` from the project root.
No `dstack` on this host: `bash "<skill_dir>/scripts/version.sh" <subcommand>`.
Do not invent a different procedure.

Subcommands: `show`, `bump patch`, `bump minor`, `bump major`, `set X.Y.Z`.
`--help` prints them with the exit codes.

Exit 2 means there is no `VERSION` file: say so, report the version in the
project's manifest (`package.json`, `pyproject.toml`, a `.csproj`), and do not
create a `VERSION` unasked. This sets the number only; it does not tag or publish.

Run the chosen command via the `Bash` tool, then print the resulting
version to the user. Do not edit `VERSION` directly with `Edit` — the
script is the single source of truth.
