# ADR-0034 — The CLI fronts bundled scripts

- **Status:** Accepted for the pilot; Task 11 of the
  [plan](../plans/2026-12-22-dstack-cli-for-skills.md) confirms or reverts it.
- **Date:** 2026-12-22
- **Replaces:** ADR-0028's "nothing else" for the two additions below; ADR-0017's
  "dstack itself does not orchestrate them" for forwarding only; ADR-0032 rule 9
  as the only permitted call form. Everything else stands.
- **Reversibility:** Cheap. The front is one function; a skill body that names
  it still carries the direct call.

## Context

Sixteen skills bundle 27 scripts. Five more sat in `scripts/`; one of them
becomes `dstack measure` here. A skill body
calls each one as `python3 "<skill_dir>/scripts/x.py"` and spends part of its
text on arguments and examples. Nine of those scripts have no `--help`, more
have a thin one, and only one can save a long result to a file.

The owner audited the local Claude Code history. Bash is already the main tool
there, and the savings that held up came from three things: several steps in one
call, output that is short at its source, and text that is not loaded before it
is needed. Cutting output after the fact did not hold up: 41% of the outputs the
host had already cut were opened again, most of them whole.

Three facts limit what a CLI front can do:

- `dstack` is on `PATH` only where someone ran `bun link`. Every other install
  target is a copy or a symlink of skill folders: the other Claude config
  directories, Codex, Gemini CLI, Antigravity, the remote servers and claude.ai.
- The owner works on Ubuntu, macOS and Windows. The Python interpreter is
  `python3` on the first two and usually `python` on the third, and bash on
  Windows comes with Git for Windows.
- The audit recorded calls by their first word, so it has no ranking of skill
  scripts by use. Only `brave_search.py` was measured.

## Decision

1. **Scope.** dstack is the renderer, its catalog, and a front door to what the
   catalog's skills run. It gains `dstack run` and `dstack measure`. It gains
   nothing else by this ADR.
2. **`dstack run <skill> <script> [args…]` adds no behaviour.** It finds the
   interpreter for the script's extension on the current system and passes the
   arguments, the standard streams, the working directory and the exit code
   through unchanged. It runs only files in `skills/<skill>/scripts/`. With no
   argument it lists them. There is no table of command names to maintain.
3. **Help and output limits live in the script.** A script that can print a long
   result gets a default limit that fits it and an option to write the full
   result to a file. Every host gets both, with or without `dstack`.
4. **A skill body may name `dstack run …` first and must also carry the direct
   call**, as plain text, for hosts without `dstack`. Because of rule 2 the two
   take the same arguments. The renderer rewrites neither (ADR-0003, ADR-0004).
5. **`dstack measure` replaces `scripts/session-metrics.ts`.** It reads local
   transcripts and prints counts: no prompt or response text, no network, no
   model call.
6. **The command installs the same way on Ubuntu, macOS and Windows:** Bun, a
   clone, `bun link`. CI runs it on all three.
7. **Three skills first.** A further skill body changes when its script is used
   often enough to measure, or when the owner asks.

## Trade-offs

- `+` Every bundled script is reachable from any directory by one command, and
  `dstack run` lists them.
- `+` One interpreter lookup replaces `python3` written into each call, which
  fails on a stock Windows.
- `+` Arguments move out of skill bodies into `--help`, which loads on demand.
- `+` Rule 3 improves every host, and survives if rules 1, 2 and 4 are reverted.
- `-` `dstack run researching-facts brave_search.py` is no shorter than the
  direct call, and the fallback line adds text. Shorter bodies come from rule 3.
- `-` `dstack run` executes the script in the checkout, not the installed copy.
  The two differ between an edit and the next build.
- `-` A model that reads `--help` on most runs pays for the help text each time.
  The body paid once per load.
- `-` On a host without `dstack`, the first call fails before the fallback runs.
- `-` One permission rule for `dstack run` also allows the scripts that bill:
  `brave_search.py`, `generate_image.py`. A rule per skill is narrower.
- `-` Each machine needs Bun and a clone. A copied skill folder needed neither.

## YAGNI guard

- No port for running a script until a second implementation or a use case in
  `src/application/` needs one (ADR-0001).
- The installer puts nothing on `PATH`, and there is no compiled binary. `bun
  link` stays the only way until a machine cannot run Bun.
- No short alias per script. Add one only when a name is typed often enough to
  be worth a line of code.
- `dstack run` does not reach `scripts/` at the repo root. `route-probe.ts`,
  `benchmark.sh` and `uat-proxy.sh` call a model and stay on demand.
- No hook that cuts Bash output, no wrapper around MCP servers, no replacement
  for the host's file, image or fetch tools.
- No frontmatter field for required commands until a second skill needs it. The
  fallback line in the body is enough for three.

## Reversibility

If the pilot shows no gain, remove `dstack run` and the lines that name it in
the three bodies. Rules 3 and 5 stay: they do not depend on the front.
