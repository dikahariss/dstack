# Deferred — what dstack does not do, and why

A memory, not a gate ([ADR-0033](adr/0033-decisions-that-can-move.md)). Build an
item when the owner asks for it or a real workflow fails without it. "Worth a look
when" says what to watch for. Numbers are stable: code and ADRs cite them.

| # | Not built | Why | Worth a look when |
|---|---|---|---|
| D1, D12 | A renderer for a second host | Codex, Gemini CLI and Antigravity read the source skills directly ([ADR-0029](adr/0029-portable-source-consumption.md)). `HostRenderer` is the place to add one | A host needs a field, path or tool name the source cannot express |
| D2, D13 | Hooks declared by a skill | Only `guarding-destructive-commands` wants one, and it works as advice. Hooks are a Claude Code extension | A second skill needs one, or the advice fails in a real incident. Start by passing the field through |
| D3, D17, D20, D27, D28 | An automated LLM-judge harness, judge ensembles, judge calibration, a draft-and-score loop | `scripts/benchmark.sh`, `scripts/uat-proxy.sh` and `scripts/route-probe.ts` run on demand. One owner reviews every skill | A skill degrades unnoticed, or verdicts swing between runs |
| D4 | A browser package | `/running-uat` drives an existing browser. [ADR-0007](adr/0007-browse-separate-process.md) says where one would live | A skill needs a browser no existing tool can drive |
| D5 | Remote telemetry | Local only, for privacy ([ADR-0006](adr/0006-telemetry-opt-in.md)) | dstack has other users and a consent flow |
| D6 | A plugin system | Add the behaviour to dstack itself | Probably never |
| D7 | `dstack upgrade` | `git pull` and the README copy loop work | Copying to several machines by hand keeps going wrong |
| D8 | Sidebar or Chrome extension | A different product | Probably never |
| D9 | Worktree tooling for dstack's own development | The `using-git-worktrees` skill covers it | Two sessions collide here |
| D10 | Team-mode install | One user | A team adopts dstack |
| D11 | Exact token counts | Built once and removed: a key, a network call and a dependency for a small gain. The estimate is within about 10% | The estimate is wrong enough to mislead. Use a `claude -p` subcommand, never the build |
| D14, D21 | Schemas enforced at run time, or emitted as MCP tools | The schema is printed in the body; dstack never sees the reply | A schema-semantic skill returns invalid output more than once |
| D15 | Compiled binaries in a skill | Scripts run through an interpreter ([ADR-0005](adr/0005-bun-runtime.md)) | Start-up time breaks a real skill |
| D16 | Automatic skill splitting | Where to split is a judgment; a warning names the candidates | Many skills raise `comprehensive-skill` |
| D18 | Dropping `_shared/` includes | Works, and only test fixtures use it | It gets in the way: delete it |
| D19 | A skill dependency graph | Skills name each other in prose | Broken names become a recurring bug |
| D22 | A link checker for external URLs | Needs network access in a check | A dead link breaks a skill |
| D23 | A quality dashboard | `validate`, `list --json` and `doctor` cover it | The same summary is built by hand twice |
| D24 | Skill folders grouped in buckets | 36 skills in one flat folder still read well, and hosts expect flat | Finding a skill by name gets hard |
| D25 | Running only the tests a diff touches | The suite takes about two seconds | It takes more than 30 |
| D26 | Subagent dispatch as a renderer feature | Skills describe it in prose; the host does it | Probably never |
| D29 | Failing the build on a missing spine | `missing-spine` is a warning | Skills ship unreadable while the warning is ignored |

## Rejected

Not waiting for anything: template variables in a skill body
([ADR-0003](adr/0003-skill-as-data.md)), a plugin marketplace, a web editor, a
hot-reload daemon, a registry of `metadata.*` namespaces, a prompt-injection
classifier in the renderer, a glossary per skill.
