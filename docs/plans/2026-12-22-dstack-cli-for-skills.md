# dstack CLI for skills implementation plan

**Goal:** Every bundled skill script is reachable through `dstack run` on Ubuntu, macOS and Windows; three pilot skills call it, their scripts explain themselves through `--help` and print short output by default; and `dstack measure` shows whether any of it helped.
**Architecture:** Help text and output limits go into the scripts, so every host gets them. `dstack run <skill> <script> [args…]` finds the interpreter for the current system and forwards arguments, streams and exit code unchanged; there is no table of command names. `dstack measure` is `scripts/session-metrics.ts` moved under `src/adapters/cli/` and extended. Skill bodies change in two commits, first to the shorter direct call and then to `dstack run`, so the effect of each can be read separately.
**Stack:** TypeScript on Bun (`src/adapters/cli/`), Python 3 stdlib and bash scripts in skill folders, `bun test`, GitHub Actions on three systems.
**Implements:** none: the owner's brief of 2026-12-22 and [ADR-0034](../adr/0034-cli-fronts-bundled-scripts.md) (accepted for the pilot). The evidence is the owner's private audit of local Claude Code history; only aggregate figures are quoted here.
**Visible slice:** backend-only: a CLI and a skill catalog have no screen.

Implement task by task. `/test-driven-development` decides each task's risk
tier and test path. A task is done when its Status row carries a commit SHA
and the observed evidence (`/verifying-before-done` is the method). Request
review at checkpoints with `/requesting-code-review`.
Steps use `- [ ]` checkboxes. Nothing is committed until the owner asks.

## Status

**Updated:** 2026-12-22 · **Branch:** `feat/dstack-cli-for-skills` · **Next:** Task 11 on or after 2027-01-19, or at 20 `brave_search.py` calls. Open before that, all with the owner: Task 8 Step 4 (their macOS and Windows machines), the claude.ai upload of `researching-facts`, the servers

| Task | State | Evidence |
|---|---|---|
| 1 Accept the scope | done | `d5c11eb` — ADR-0034 indexed; scope sentence in three docs |
| 2 `dstack measure` | done | `6415f43` — 24 tests green; A1: all three record shapes exist; whole history read in 82 s |
| 3 Baseline, confirm the pilot | done | `472494e` — `brave_search.py` 202 calls, mean 8,507; `version.sh` 14 and `mine_sessions.py` 13 calls, so both stay |
| 4 Help and limits in the scripts | done | `ce775ff` — 8 new tests green; `--help` exits 0 on both scripts |
| 5 Shorter bodies, direct call | done | `81c295c` — 18,475 → 17,867 characters (−3.3%, under the 5% bar) |
| 6 `dstack run` | done | `95d82d3` — 185 tests green; `dstack run` lists 27 scripts |
| 7 Bodies name `dstack run` | done | `70e7442` — 18,157 characters after review fixes (−1.7% from the start); `build --strict` clean |
| 8 Install on three systems | in progress | Steps 1–3 done: pull request 3, the job is green on `ubuntu-latest`, `macos-latest` and `windows-latest` (41 tests on Windows, PowerShell step ran). Step 4, the owner's own machines, is open |
| 9 Review, build, deploy locally | in progress | merged as `2126e8f` after two review rounds and a third read; the four skills synced to four Claude config dirs and Antigravity on the Linux laptop (Codex and Gemini CLI follow by symlink). `researching-facts` packaged for claude.ai. Pending with the owner: the upload, the servers |
| 10 End-to-end runs | done | 6 of 6 pass, no failed first call without `dstack`; `brave_search.py` printed 3,732 and 3,673 characters; the same prompts on the old skills show no token difference except that output; Step 3 (claude.ai) waits on the upload |
| 11 Read the result | todo | — |

**Deviations from plan:**
- Task 2: `countLines(lines, options)` returns null for a transcript without a tool call, and `isSubagentFile(path)` is separate. The test lines are built inside the test file; there is no fixture file.
- Tasks 5 and 7: each skill is bumped once for the whole change, with one CHANGELOG line, not once per task.
- Task 5: the cut is 3.3%, not the 5–8% forecast. The two lines that explain the new result limit took back most of `researching-facts`' saving.
- Task 8: CI runs on pull requests and on `main` only, so the three-system job first runs when the pull request opens.
- Task 6, after review: `dstack run`'s own failures exit 126 (no such script, bad name) and 127 (no interpreter), not 2, because a script's exit 2 has a meaning the skill acts on. A file that is not `.py` or `.sh` is refused.
- Task 4, after review: `--json` prints every result as before; `--top` applies to the list only. An `--out` path that cannot be written warns and prints every result, since nothing else holds them.
- Task 8, after review: `.gitattributes` keeps `.sh` files on LF, which a Windows checkout would otherwise convert and break.
- Two review rounds ran before the pull request was read by the owner, each by a reviewer with no view of the other. Their fixes: the exit codes above; `.gitattributes`; a traversal test that fails without each name check; `measure` skips an unreadable store, refuses an impossible date and a `--rows` path without a directory before scanning, counts only script names from the catalog, and no longer reads `cat f 2>/dev/null` as a write.
- Task 10: the model wrapped both call forms in its own `command -v dstack` test, so no call failed. Both `learning-from-sessions` runs read `--help` first (2,058 characters), and so did a run on the old skill, so the shorter body did not cause it. Step 3 (claude.ai) waits on the upload.
- A7 checked: 8,507 against the audit's 8,696. A8 checked: both scripts pass 10 calls, though most are development runs. A11 checked: 82 seconds.

## Why change

| Fact | Consequence |
|---|---|
| 16 skills bundle 27 scripts; 9 have no `--help`, more a thin one | A body cannot point at `--help` until the script answers it |
| Only one script can write a long result to a file | The model reruns or rereads when a result is cut |
| `brave_search.py` averaged 8,696 characters per call (125 calls, one slice of the audit) | The one measured case of a script that prints too much |
| `dstack` is on `PATH` only where `bun link` was run | A body that names only `dstack` breaks on every copied install |
| Every call is written `python3 …`; a stock Windows has `python` | The interpreter must be looked up, not written into the body |
| The audit counted calls by first word, so skill scripts are not ranked by use | `measure --scripts` ranks them before the pilot is fixed |
| `scripts/session-metrics.ts` has no test, is referenced nowhere, and reads `skills/` from the working directory | It is the one to move and extend; `mine_sessions.py` stays the text digest for `/learning-from-sessions` |

## Forecast, stated before the work

- `dstack run researching-facts brave_search.py` is as long as the direct call, and the fallback line adds about 60 characters. Task 7 is expected to lengthen each body slightly. Shorter bodies come from Task 5.
- Task 5 is expected to cut the three rendered bodies by 5–8% in total (18,475 characters today), about 300 tokens per skill load. A session starts at a median of about 36,000 tokens, so this is small.
- The largest fixed cost in a session, the skill listing, is not touched by this plan.
- What `dstack run` buys is outside the three measures: one command that reaches every script from any directory on three systems, and one permission rule per skill.
- If Task 11 shows Task 7 added nothing the owner values, the recommendation is to drop `dstack run` from the bodies and keep Tasks 2, 4 and 5.

## Commands

| Command | Does | Default output limit |
|---|---|---|
| `dstack run` | lists every `<skill> <script>` pair | one line per script (27 today) |
| `dstack run <skill> <script> [args…]` | runs `skills/<skill>/scripts/<script>` with its interpreter | the script's own |
| `dstack measure [<config-dir>…]` | context and tool counts from local transcripts; replaces `scripts/session-metrics.ts` | 30 lines; `--rows=FILE` for one row per session |

Script changes in this plan (pilot):

| Script | Change | Default output limit after |
|---|---|---|
| `researching-facts/brave_search.py` | `--top`, `--out`, full `--help` | 12 fused results, 240-character snippets; `--out FILE` keeps all |
| `managing-version/version.sh` | `--help` | one line already |
| `learning-from-sessions/mine_sessions.py` | none | 12 items per section and `--out` already |

Script changes owed after the pilot, in the order Task 3's ranking gives:

| Script | Needs |
|---|---|
| `responding-to-review/get_diff.sh` | `--help`; `--stat` summary by default, full diff to `--out` (unbounded today) |
| `responding-to-review/list_comments.sh` | `--help`; bodies cut at 500 characters, full JSONL to `--out` (unbounded today) |
| `check_geometry.py` (two identical copies), `modelling-system-behaviour/check_uml.py` | `--help`; first 40 findings and a count |
| `pdf-to-rag/anti_drift_gate.py`, `reverse-engineering-video/validate_package.py` | first 40 lines and a count |
| `auditing-video/extract_features.py`, `merge_corpus.py` | row and manifest to a file, print the path |
| `modelling-business-processes/layout_bpmn.py`, `pdf-to-rag/measure_rag.py` | `--help` |
| `automating-uat-runs/run_record.py` | `--help` exits 0, not 2 |
| `literature-fulltext/oa_fetch.py` | exits 0 when every download failed: a bug, fixed with its regression test |
| `plot_trends.py`, `dewrap.py`, `polish_tables.py`, `measure_rag.py`, `brave_search.py`, `oa_fetch.py` | a test in `test/integration/` (`brave_search.py` gets its own in Task 4) |

Not reachable through `dstack run`: `scripts/route-probe.ts`, `benchmark.sh`, `benchmark-aggregate.sh`, `uat-proxy.sh`. Three call a model and all four stay on demand (strict rule 5).

## Files

| File | Responsibility |
|---|---|
| `src/adapters/cli/measure.ts` (new) | Transcript counts and the 30-line report |
| `scripts/session-metrics.ts` (deleted) | Moved into the above |
| `src/adapters/cli/run-script.ts` (new) | Interpreter lookup, script listing, the one spawn |
| `src/adapters/cli/main.ts` | Dispatch for `run` and `measure`; help text |
| `skills/researching-facts/scripts/brave_search.py` | `--top`, `--out`, full `--help` |
| `skills/managing-version/scripts/version.sh` | `--help` |
| The three `SKILL.md` and `CHANGELOG.md` | Shorter call sections |
| `.github/workflows/ci.yml` | The command on Ubuntu, macOS and Windows |
| `README.md` | Install per system; commands |
| `docs/ablations/2026-12-dstack-cli-pilot.md` (new) | Before and after figures, aggregates only |

## Assumptions and risks

| # | The plan assumes | Checked? | If false | Fallback |
|---|---|---|---|---|
| A1 | Transcripts carry `message.usage` on the first request, a `<persisted-output>` marker with `saved to:`, and `compact_boundary` lines | no: taken from the audit scripts, no transcript was opened while planning | A report line cannot be computed | Task 2 Step 1 checks; drop the line and name it in the report |
| A2 | At least 20 `brave_search.py` calls happen within four weeks of deploy | no | The output figure cannot be judged | Report "too few calls", extend once by four weeks, then decide on the other two measures |
| A3 | The model rarely needs `--help` once the body shows the default call | no | Help text is paid on most runs and costs more than the lines removed | `measure --match` counts it; restore the flags line in that body |
| A4 | Twelve fused results are enough for most questions | no: the audit says a head-and-tail cut would hurt, and recommends a result count | The model opens the `--out` file on most runs | Raise the default to 20, or revert the limit |
| A5 | `dstack` is absent from `PATH` in Codex, Gemini CLI, Antigravity and on the servers | no | Nothing breaks | The fallback line goes unused there |
| A6 | A Claude Code session can run with `dstack` removed from `PATH` | no | Task 10's second condition cannot be set up that way | `bun unlink` for the run, `bun link` after |
| A7 | The audit's 8,696 can be reproduced | no: it came from a regex over one slice | The "before" figure differs | Task 3 recomputes it with the tool that produces "after"; that figure is the baseline |
| A8 | `version.sh` and `mine_sessions.py` are called often enough to measure | no: the audit has no finding for either | The pilot measures nothing for them | Task 3 Step 3 swaps a pilot with under 10 calls for the most-called script; recorded as a deviation |
| A9 | Counting a Bash command that contains `sleep <n>` is a fair polling count | no: the audit's rule was not written down | The figure does not match the audit's 1,053 | Treat it as a new baseline, not a comparison |
| A10 | `bun link` puts a working `dstack` on `PATH` on Windows, and the runner's bash is Git for Windows' | no: nothing was run on Windows or macOS while planning | Task 8's Windows job fails | Document a PowerShell function that calls `bun <repo>/src/adapters/cli/main.ts`; keep the job on the other two |
| A11 | `measure` over the whole history finishes in a few minutes in one process | no: the audit's Python took 92 seconds with 7 processes | The baseline run is slow | Run it per config directory with `--since`; split across workers only if a run passes ten minutes |
| A12 | Git for Windows sits in `C:\Program Files\Git` | no | `.sh` scripts do not start on that machine | The error names the missing bash; the direct call in the body still works from Git Bash |

Most likely to stall first: Task 11, on A2. Most likely to fail first: Task 8, on A10.

### Task 1: Accept the scope

**Tier:** none
**Covers:** ADR-0034 rules 1 and 7.
**Files:**
- Modify: `docs/adr/0034-cli-fronts-bundled-scripts.md` (Status), `docs/adr/README.md` (index row), `docs/adr/0028-renderer-only-scope.md` and `docs/adr/0017-bundled-resources.md` (one line each in Status pointing at 0034), `CLAUDE.md:3-9`, `CONTEXT.md:3-8`, `README.md:3-13`

- [x] **Step 1: set the ADR status** to `Accepted for the pilot; Task 11 of the plan confirms or reverts it`.
- [x] **Step 2: add the index row** after 0033: `| [0034](0034-cli-fronts-bundled-scripts.md) | The CLI fronts bundled scripts: `dstack run`, `dstack measure`, three systems | Accepted for the pilot | Cheap |`.
- [x] **Step 3: reword the scope sentence** in `CLAUDE.md`, `CONTEXT.md` and `README.md` to: "dstack renders a skill catalog for Claude Code, and runs the scripts those skills bundle (ADR-0034)."
- [x] **Step 4: check the links.** Run: `grep -rn "0034" docs CLAUDE.md CONTEXT.md README.md` → every path resolves.
- [x] **Step 5: commit.** `docs(adr): add ADR-0034, the CLI fronts bundled scripts`

### Task 2: `dstack measure`

**Tier:** none. Cases, written before the code:

1. The same `tool_use` id on two lines counts once.
2. A file with no `tool_use` is skipped.
3. `cd x && sed -n 1,5p f | head` is class `read`, three segments.
4. A Bash result whose first 200 characters hold `<persisted-output>` and `saved to: /a/b/out-1.txt`, followed by a `Read` whose input names `out-1.txt`: moved 1, opened again 1.
5. A Bash result containing `no matches found: *.ts` without `is_error`: counted 1, flagged 0.
6. `sleep 30; tail log`: polling 1.
7. Session start is `input_tokens + cache_read_input_tokens + cache_creation_input_tokens` of the first request of a main session.
8. `--since` later than the file's first timestamp excludes the file.
9. An empty file and a line that is not JSON are ignored without a throw.
10. The report is at most 30 lines and contains no prompt text (the fixture prompt holds `PROMPT-MARKER`; the report must not).
11. `--match=brave_search` reports calls, mean, median and max characters for Bash calls whose command contains it, and how many of them carried `--help`.
12. No config directory with a `projects/` folder: exit 2.
13. `--scripts` prints one line per skill script seen, with calls, mean and max characters, largest total first, at most 15 lines. Both `python3 "/x/skills/a-skill/scripts/s.py"` and `dstack run a-skill s.py` count for `a-skill s.py`.
14. A subagent file is recognised from `projects\p\subagents\a.jsonl` as well as from the `/` form.

**Covers:** ADR-0034 rule 5; A1, A9, A11.
**Files:**
- Create: `src/adapters/cli/measure.ts`, `test/unit/adapters/cli/measure.test.ts`, `test/fixtures/transcripts/sample/session.jsonl` (synthetic, written by hand)
- Delete: `scripts/session-metrics.ts`
- Modify: `src/adapters/cli/main.ts` (a `case 'measure'` and one help line), `README.md` (commands)

- [x] **Step 1: check the record shapes (A1).** On the owner's machine, print the keys only of the first assistant record and of one tool result over 30,000 characters: `jq -c 'select(.type=="assistant") | .message.usage | keys' <one transcript> | head -1`. Record in the Status row which of the three shapes in A1 exist. Copy no content into the repo.
- [x] **Step 2: move the file.** `git mv scripts/session-metrics.ts src/adapters/cli/measure.ts`. Wrap the top-level code in `export function measure(args: readonly string[], skillsRoot: string): number`, replace each `process.exit(n)` with `return n`, and replace `existsSync('skills')` / `readdirSync('skills')` with `skillsRoot`.
- [x] **Step 3: make the old output optional.** The per-session rows and their summary print only with `--rows=<file>`; the positional `<out.jsonl>` goes. Config directories stay positional and default to every directory in the home folder whose name starts with `.claude` and that has a `projects/` folder.
- [x] **Step 4: add the counts.** Export `countLines(lines: readonly string[], isSubagent: boolean): Counts`, a function with no IO, using these rules:
  - Request: a unique `message.id` with `usage` whose model is not `<synthetic>`.
  - Subagent file: its path, with `\` read as `/`, contains `/subagents/`, or its name starts with `agent-`. Walk `projects/` recursively.
  - Bash class: strip heredoc bodies and quoted strings, split on `&&`, `||`, `;`, newline and `|`, take the first word of each segment after assignments and wrappers (`sudo timeout env nohup command xargs time`), skip builtins (`cd echo export sleep`), then `mutate` (`sed -i`, `mv cp rm mkdir chmod`, `cat`/`tee` with `>`), `read` (`cat sed head tail awk less nl cut jq wc diff`), `search` (`grep rg find ls tree fd`), `git` (`git gh`), `remote` (`ssh scp rsync curl wget psql mysql docker kubectl`), `inline` (an interpreter with `-c` or a heredoc), `run` (`python python3 node npm bun pytest cargo go make dotnet ffmpeg pandoc claude codex gemini pdftotext dstack`), else `other`. The call takes its most common segment class.
  - Re-read weight of an item: its size times the requests that follow it before the next `compact_boundary` or the end of the file. Sources: Bash output per class, Bash input, each other tool's input and output, MCP tools grouped per server.
  - Polling: a Bash command matching `/\bsleep\s+\d/`.
  - Skill script: a Bash command matching `/([\w-]+)[\\/]scripts[\\/]([\w.-]+\.(?:py|sh))/` or `/\bdstack run ([\w-]+) ([\w.-]+\.(?:py|sh))/`.
- [x] **Step 5: print the report**, in this order and nothing else: sessions and date range; session start median and p75; share of tool calls for the five most used tools; re-read weight for the eight largest sources; outputs moved to a file and opened again; `no matches found` count, share of Bash calls, flagged; polling count and share; error rate for the six most used tools; the `--match` line when asked. With `--scripts`, print the script table instead.
- [x] **Step 6: wire it.** In `main.ts`, before `case undefined:`:

```ts
    case 'measure':
      return measure(rest, SKILLS_ROOT);
```

  and in the help block: `console.log('  dstack measure [<config-dir>...] [--since=YYYY-MM-DD] [--match=<text>] [--scripts] [--rows=<file>]');`
- [x] **Step 7: write the fixture and the tests** from cases 1–14, one `test()` each, calling `countLines` for 1–7, 9 and 13 and `measure` with a temp directory for the rest.
- [x] **Step 8: run.** `bun run typecheck && bun test test/unit/adapters/cli/measure.test.ts` → 14 pass. `grep -rn "session-metrics" . --include='*.md' --include='*.ts' --include='*.json'` → no hit outside this plan and ADR-0034.
- [x] **Step 9: commit.** `feat(cli): add dstack measure, replacing scripts/session-metrics.ts`

`shortcut: each transcript is read whole into memory, in one process, as before; switch to a line reader or workers if a run passes ten minutes (A11).`

### Task 3: Baseline, and confirm the pilot

**Tier:** none
**Covers:** the three success measures of the brief; A7, A8.
**Files:**
- Create: `docs/ablations/2026-12-dstack-cli-pilot.md`

- [x] **Step 1: rendered length.** `for s in researching-facts managing-version learning-from-sessions; do bun run --silent render $s | wc -m; done`. Expected today: 9,119, 1,621, 7,735 (total 18,475).
- [x] **Step 2: rank the scripts.** Run `dstack measure <every config dir> --scripts`. Record the table.
- [x] **Step 3: confirm the pilot.** `brave_search.py` stays. If `version.sh` or `mine_sessions.py` has fewer than 10 calls, replace it with the most-called script whose skill is not yet a pilot, add the line to Deviations, and rewrite that skill's steps in Tasks 4, 5 and 7 before starting Task 4. If neither has 10 and nothing else does, keep both and judge them on length and the end-to-end run only.
- [x] **Step 4: output per call.** For each pilot script run `dstack measure <every config dir> --match=<script name>`. Record calls, mean, median, max and the `--help` count.
- [x] **Step 5: the general figures.** Record the session-start median, the moved-and-opened-again pair, the `no matches found` count and the polling count from one run without flags, and how long that run took.
- [x] **Step 6: write the file** with one table, `| Measure | Before | After Task 5 | After Task 7 | After four weeks |`, and fill the first column. Aggregates only: no project name, no path, no transcript text.
- [x] **Step 7: commit.** `docs(ablations): record the baseline of the dstack CLI pilot`

### Task 4: Help and limits in the scripts

**Tier:** none. Cases:

1. `brave_search.py --help` exits 0 and its text names every flag, the exit codes and the key location.
2. No key: exit 3, nothing on stdout.
3. 30 fused results, default `--top`: 12 printed, then one line saying 18 more.
4. `--out FILE` with 30 results: the file holds all 30 and the footer names the file.
5. `--top 40` with 30 results: 30 printed, no footer line about more.
6. `--raw` ignores `--top`.
7. `version.sh --help` exits 0 and prints the three forms and the exit codes on stdout.
8. `version.sh nonsense` still exits 1 with usage on stderr.

**Covers:** ADR-0034 rule 3; A4.
**Files:**
- Modify: `skills/researching-facts/scripts/brave_search.py:120-180`, `skills/managing-version/scripts/version.sh:63-75`
- Test: `test/integration/skill-scripts.test.ts`

- [x] **Step 1: brave help.** Replace the parser line and add two flags:

```python
    p = argparse.ArgumentParser(description=__doc__,
                                formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--top", type=int, default=12, help="fused results to print (default 12)")
    p.add_argument("--out", default="", help="also write every result as JSON to this file")
```

  Add to the module docstring: `--top`, `--out`, `--json`, and "Exit codes: 0 ran (a failed query prints `! query failed` on stderr and still exits 0), 1 key rejected, 3 no key. One request per query is billed; the last line shows the month to date."
- [x] **Step 2: brave limit.** Move everything after `per_query = …` into `def emit(args, queries, per_query, errors, usage):` so it runs without the network, and call it from `main()`. Inside, after `payload` is built:

```python
    total = len(payload)
    if args.out:
        with open(args.out, "w", encoding="utf-8") as f:
            json.dump({"results": payload, "errors": errors, "queries": queries, "usage": usage},
                      f, ensure_ascii=False, indent=1)
    if not args.raw:
        payload = payload[:max(1, args.top)]
    more = total - len(payload)
```

  The header prints `total` as the count after dedup. Before the usage line:

```python
    if more > 0:
        where = f"in {args.out}" if args.out else "pass --out FILE to keep them (a rerun is billed)"
        print(f"\n_{more} more: {where}_")
```
- [x] **Step 3: version help.** In `version.sh`, add before the `*)` arm:

```bash
  -h|--help)
    cat <<USAGE
usage: version.sh show
       version.sh bump (major | minor | patch)
       version.sh set X.Y.Z
Reads and writes \${VERSION_FILE:-VERSION} in the current directory.
Exit codes: 0 success, 1 invalid argument, 2 no VERSION file.
USAGE
    ;;
```
- [x] **Step 4: tests.** Add a `describe('researching-facts')` block. Cases 3–6 call `emit` directly:

```ts
const emit = (setup: string) => run(['python3', '-c', `
import sys, argparse
sys.path.insert(0, ${JSON.stringify(join(SKILLS, 'researching-facts/scripts'))})
import brave_search as b
rs = [{"title": f"t{i}", "url": f"https://e.example/{i}", "snippet": "s", "age": ""} for i in range(30)]
a = argparse.Namespace(raw=False, json=False, top=12, out="", news=False)
${setup}
b.emit(a, ["q"], [("q", rs)], [], "usage")
`]);

test('prints the top 12 and says how many more', () => {
  const r = emit('');
  expect(r.out).toContain('12. [t11]');
  expect(r.out).not.toContain('13. [');
  expect(r.out).toContain('18 more');
});
test('--out keeps every result', () => {
  const r = emit('a.out = "all.json"');
  expect(JSON.parse(readFileSync(join(dir, 'all.json'), 'utf8')).results).toHaveLength(30);
  expect(r.out).toContain('18 more: in all.json');
});
```

  Cases 1, 2, 7 and 8 use `py(...)` and `run(['bash', join(SKILLS, 'managing-version/scripts/version.sh'), '--help'])`; case 2 passes `{ HOME: dir, BRAVE_SEARCH_API_KEY: '' }`.
- [x] **Step 5: run.** `bun test test/integration/skill-scripts.test.ts` → all pass, 8 more tests than before this task.
- [x] **Step 6: commit.** `feat(skills): give brave_search a result limit and version.sh a --help`

### Task 5: Shorter bodies, direct call

**Tier:** none. Cases: each body still names the script once with its interpreter and `<skill_dir>`; every judgment line stays (when to run, what an exit code means for the answer, the request budget, the secrets warning); `bun run validate` passes.
**Covers:** success measure 1; A3.
**Files:**
- Modify: `skills/researching-facts/SKILL.md:73-74,81-83,120,127,142-145`, `skills/managing-version/SKILL.md:29-35`, `skills/learning-from-sessions/SKILL.md:51-57,64-66`, each skill's `CHANGELOG.md` and version

- [x] **Step 1: `researching-facts`.** The step 3 block becomes:

```bash
python3 "<skill_dir>/scripts/brave_search.py" "<variant 1>" "<variant 2>" "<variant 3>" --out "<scratchpad>/brave.json"
# --help: flags (freshness, site, news), exit codes, where the key goes
```

  Add under it: "It prints the 12 best results. The rest are in the `--out` file: read that before searching again, a rerun is billed." Step 4's first sentence becomes "The script's list is already deduplicated and ranked across variants; `2/3 queries` marks agreement." Remove "and logs it to `~/.config/brave-search/usage.log`" and the sentence "Key goes in … `key`." Drop `-n 10` from the example.
- [x] **Step 2: `managing-version`.** Replace the five-row table with: "Subcommands: `show`, `bump patch`, `bump minor`, `bump major`, `set X.Y.Z`. `--help` prints them with the exit codes."
- [x] **Step 3: `learning-from-sessions`.** Keep the first command line only. Replace lines 55–57 with "It prints correction pairs, tool errors by signature, refused calls, rework files and turns per project. `--help` lists the flags (`--project`, `--since 0` for all time, `--root`) and defines each signal." Replace lines 64–66 with "It skips `agent-*.jsonl`, the subagent transcripts, on purpose."
- [x] **Step 4: bump** each skill one patch version, one CHANGELOG line each: "Arguments moved to the script's `--help`."
- [x] **Step 5: run and record.** `bun run typecheck && bun test && bun run validate`, then Task 3 Step 1 again; write the three lengths in the "After Task 5" column.
- [x] **Step 6: commit.** `refactor(skills): move script arguments of three skills into --help`

### Task 6: `dstack run`

**Tier:** none. Cases:

1. `.py` on Linux or macOS: `python3` when present, else `python`, else none.
2. `.py` on Windows: `python` first, then `python3`.
3. `.sh` on Windows with `bash` in `C:\Windows\System32`: that one is skipped; Git for Windows' bash is used when its file exists, else none.
4. `.sh` elsewhere: `bash` from `PATH`.
5. A skill or script name with `/`, `\` or a leading `.` is refused with exit 2, before any file is touched.
6. `dstack run` lists every `.py` and `.sh` under `skills/*/scripts/`, without `test_*.py`, one `<skill> <script>` per line, exit 0.
7. `dstack run managing-version version.sh show` in a directory with `VERSION` holding `1.2.3` prints `1.2.3`, exit 0.
8. The same without a `VERSION` file exits 2: the script's code, passed through.
9. `dstack run managing-version version.sh --help` exits 0 and prints the script's help.
10. `dstack run managing-version nope.sh` exits 2 and names the missing script.
11. No interpreter found: exit 127 and a line naming what to install.

**Covers:** ADR-0034 rule 2; A12.
**Files:**
- Create: `src/adapters/cli/run-script.ts`, `test/unit/adapters/cli/run-script.test.ts`, `test/integration/cli-run.test.ts`
- Modify: `src/adapters/cli/main.ts` (a `case 'run'` and one help line), `README.md` (commands), `CLAUDE.md` (commands block)

- [x] **Step 1: write `run-script.ts`.**

```ts
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
// shortcut: Git for Windows in its default folder only; read a setting if someone installs it elsewhere.
const GIT_BASH = 'C:\\Program Files\\Git\\bin\\bash.exe';

type Which = (bin: string) => string | null;

/** Null when the system has nothing that can run the script. */
export function interpreterFor(
  script: string,
  platform: string,
  which: Which,
  exists: (path: string) => boolean = existsSync,
): string | null {
  if (script.endsWith('.sh')) {
    const bash = which('bash');
    if (platform !== 'win32') return bash;
    // WSL's bash in System32 cannot open a Windows path; Git for Windows' can.
    if (bash && !/\\system32\\/i.test(bash)) return bash;
    return exists(GIT_BASH) ? GIT_BASH : null;
  }
  if (script.endsWith('.py')) {
    const names = platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'];
    for (const name of names) {
      const hit = which(name);
      if (hit) return hit;
    }
  }
  return null;
}

export function listScripts(skillsRoot: string): string[] {
  const out: string[] = [];
  for (const skill of readdirSync(skillsRoot).sort()) {
    const dir = join(skillsRoot, skill, 'scripts');
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).sort()) {
      if (/\.(py|sh)$/.test(file) && !file.startsWith('test_')) out.push(`${skill} ${file}`);
    }
  }
  return out;
}

/** Arguments, streams, working directory and exit code pass through unchanged. */
export function runScript(skillsRoot: string, args: readonly string[]): number {
  const [skill, script, ...rest] = args;
  if (!skill || skill === '--help' || skill === '-h') {
    console.log('usage: dstack run <skill> <script> [args...]');
    console.log('       dstack run <skill> <script> --help    the arguments of one script');
    for (const line of listScripts(skillsRoot)) console.log(`  ${line}`);
    return 0;
  }
  if (!script || !NAME.test(skill) || !NAME.test(script)) {
    console.error('usage: dstack run <skill> <script> [args...]');
    return 2;
  }
  const path = join(skillsRoot, skill, 'scripts', script);
  if (!existsSync(path)) {
    console.error(`dstack run: no script ${skill}/scripts/${script} (dstack run lists them)`);
    return 2;
  }
  const interpreter = interpreterFor(script, process.platform, Bun.which);
  if (!interpreter) {
    console.error(`dstack run: nothing on PATH runs ${script}: install Python 3 for .py, Git for Windows for .sh`);
    return 127;
  }
  const child = Bun.spawnSync([interpreter, path, ...rest], {
    stdin: 'inherit',
    stdout: 'inherit',
    stderr: 'inherit',
  });
  return child.exitCode ?? 1;
}
```
- [x] **Step 2: dispatch.** In `main.ts`, before `case undefined:`:

```ts
    case 'run':
      return runScript(SKILLS_ROOT, rest);
```

  In the help block, after the `migrate-v2` line: `console.log('  dstack run [<skill> <script> [args...]]  run a script a skill bundles; no arguments lists them');`
- [x] **Step 3: unit tests**, cases 1–5 and 11, with `which` and `exists` passed in:

```ts
const only = (...found: string[]): ((bin: string) => string | null) =>
  (bin) => (found.includes(bin) ? `/usr/bin/${bin}` : null);

test('python3 before python off Windows, the reverse on it', () => {
  expect(interpreterFor('a.py', 'linux', only('python3', 'python'))).toBe('/usr/bin/python3');
  expect(interpreterFor('a.py', 'darwin', only('python'))).toBe('/usr/bin/python');
  expect(interpreterFor('a.py', 'win32', only('python3', 'python'))).toBe('/usr/bin/python');
  expect(interpreterFor('a.py', 'linux', only())).toBeNull();
});
test("WSL's bash is skipped on Windows", () => {
  const wsl = () => 'C:\\Windows\\System32\\bash.exe';
  expect(interpreterFor('a.sh', 'win32', wsl, () => false)).toBeNull();
  expect(interpreterFor('a.sh', 'win32', wsl, () => true)).toBe('C:\\Program Files\\Git\\bin\\bash.exe');
  expect(interpreterFor('a.sh', 'linux', only('bash'))).toBe('/usr/bin/bash');
});
test('a name that leaves the scripts folder is refused', () => {
  for (const bad of [['..', 'x.py'], ['a', '../x.py'], ['a/b', 'x.py'], ['a', '.x.py'], ['a', 'b\\x.py']]) {
    expect(runScript(SKILLS, bad)).toBe(2);
  }
});
```
- [x] **Step 4: integration tests**, cases 6–10, spawning the real entry point from a temp directory:

```ts
const MAIN = resolve(import.meta.dir, '../../src/adapters/cli/main.ts');
const dstack = (...args: string[]) => {
  const p = Bun.spawnSync(['bun', MAIN, ...args], { cwd: dir });
  return { code: p.exitCode, out: p.stdout.toString(), err: p.stderr.toString() };
};
test('lists the bundled scripts', () => {
  const r = dstack('run');
  expect(r.code).toBe(0);
  expect(r.out).toContain('managing-version version.sh');
  expect(r.out).not.toContain('test_');
});
test('runs a script in the caller directory', () => {
  writeFileSync(join(dir, 'VERSION'), '1.2.3\n');
  expect(dstack('run', 'managing-version', 'version.sh', 'show')).toMatchObject({ code: 0, out: '1.2.3\n' });
});
test('the script exit code passes through', () => {
  expect(dstack('run', 'managing-version', 'version.sh', 'show').code).toBe(2);
});
test('an unknown script is a usage error', () => {
  const r = dstack('run', 'managing-version', 'nope.sh');
  expect(r.code).toBe(2);
  expect(r.err).toContain('nope.sh');
});
```
- [x] **Step 5: run.** `bun run typecheck && bun test` → all pass; `dstack run` prints 27 lines after the usage.
- [x] **Step 6: commit.** `feat(cli): add dstack run for the scripts skills bundle`

### Task 7: Bodies name `dstack run`

**Tier:** none. Cases: each body names `dstack run <skill> <script>` once as the first form and the `<skill_dir>` call once as the fallback; the arguments shown are identical in both; nothing in the renderer changes.
**Covers:** ADR-0034 rule 4; A5.
**Files:**
- Modify: the three `SKILL.md`, their `CHANGELOG.md` and versions; `skills/writing-skills/SKILL.md:142-144` with its version and CHANGELOG; `docs/specs/skill-spec.md:136-144`; `docs/adr/0032-calibration-for-the-5-5-models.md` (Status line points at 0034); `CLAUDE.md:108-109`

- [x] **Step 1: replace each call line** with the command and one fallback line directly under the block. For `researching-facts`:

```bash
dstack run researching-facts brave_search.py "<variant 1>" "<variant 2>" "<variant 3>" --out "<scratchpad>/brave.json"
# add --help for the flags, exit codes, and where the key goes
```

  "No `dstack` on this host: `python3 "<skill_dir>/scripts/brave_search.py"`, same arguments."
  For `managing-version`: `dstack run managing-version version.sh <subcommand>`, fallback `bash "<skill_dir>/scripts/version.sh"`.
  For `learning-from-sessions`: `dstack run learning-from-sessions mine_sessions.py --since 7 --out "<scratchpad>/retro.json"`, fallback `python3 "<skill_dir>/scripts/mine_sessions.py"`.
- [x] **Step 2: amend the rule** in `writing-skills`, the spec and `CLAUDE.md` to: "Call a bundled script as `python3 "<skill_dir>/scripts/x.py"`. A body may name `dstack run <skill> x.py` first, with the direct call kept as the fallback (ADR-0034)."
- [x] **Step 3: bump** the four skills one patch version, one CHANGELOG line each.
- [x] **Step 4: run and record.** `bun run typecheck && bun test && bun run validate && bun run build --strict`, then the three lengths into the "After Task 7" column.
- [x] **Step 5: commit.** `feat(skills): call three pilot scripts through dstack run, with a fallback`

### Task 8: Install on Ubuntu, macOS and Windows

**Tier:** none. Cases: on each system, after the documented steps, `dstack --help`, `dstack run`, one `.sh` script and one `.py` script all answer; on Windows the same holds from PowerShell.
**Covers:** ADR-0034 rule 6; A10, A12.
**Files:**
- Modify: `.github/workflows/ci.yml`, `README.md:131-160`

- [x] **Step 1: add the CI job** under `jobs:`:

```yaml
  cli-on-three-systems:
    strategy:
      fail-fast: false
      matrix:
        os: [ubuntu-latest, macos-latest, windows-latest]
    runs-on: ${{ matrix.os }}
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
        with:
          bun-version: latest
      - run: bun install --frozen-lockfile
      - run: bun link
      - name: The command runs both kinds of script
        shell: bash
        run: |
          dstack --help
          dstack run
          dstack run managing-version version.sh --help
          dstack run learning-from-sessions mine_sessions.py --help
      - name: The same from PowerShell
        if: runner.os == 'Windows'
        shell: pwsh
        run: |
          dstack run managing-version version.sh --help
          dstack run learning-from-sessions mine_sessions.py --help
      - run: bun test test/unit/adapters/cli/run-script.test.ts test/unit/adapters/cli/measure.test.ts test/integration/cli-run.test.ts
```

  The existing job stays on Ubuntu: the rest of the suite uses bash helpers and was never run elsewhere.
- [x] **Step 2: rewrite the README section** "Optional: install `dstack` as a global command" as "Install the `dstack` command", with this table and the two commands under it:

| System | Needs first |
|---|---|
| Ubuntu | Bun (`curl -fsSL https://bun.sh/install \| bash`); `python3` and `bash` are already there |
| macOS | Bun (same line); `python3` comes with the Xcode command line tools (`xcode-select --install`) |
| Windows | Bun (`powershell -c "irm bun.sh/install.ps1 \| iex"`); Python 3 from python.org; Git for Windows for the three `.sh` scripts |

```bash
git clone <this repository> && cd dstack
bun install && bun link      # dstack is now on PATH; bun unlink removes it
```

  Add two sentences: "`git pull` updates the command; nothing is copied." and "To let Claude Code run it without asking, allow one skill at a time, for example `Bash(dstack run learning-from-sessions:*)`. A rule for all of `dstack run` also allows the scripts that bill."
- [x] **Step 3: push the branch and read the run** (owner's go: this is the first push). Expected: three green jobs. A red Windows job: apply A10's fallback and record it in Deviations.
- [ ] **Step 4: check on the owner's machines.** On each of the three, after `git pull && bun install && bun link`, run the four lines of the CI step. Record the system and the result in the Status row.
- [x] **Step 5: commit.** `ci: run the dstack command on Ubuntu, macOS and Windows`

### Task 9: Review, build, deploy locally (owner's go)

**Tier:** none
**Covers:** none: delivery.

- [x] **Step 1:** `/requesting-code-review` on the branch; fix what it finds.
- [x] **Step 2:** `bun run typecheck && bun test && bun run validate && bun run build --strict` → all green, no warning.
- [x] **Step 3:** sync the four changed skills to the Claude config directories, Codex, Gemini CLI and Antigravity with the loops in `README.md`. Additive, no `--delete`.
- [x] **Step 4:** package `researching-facts` for claude.ai and name it for the owner to upload. The other three do not run there.
- [x] **Step 5:** report what was synced and what is pending (the servers, the upload, any machine of Task 8 Step 4 not yet checked).

### Task 10: End-to-end runs (owner's go; about six Brave requests)

**Tier:** none
**Covers:** success measure 3; A6.

| Skill | Prompt | Passes when |
|---|---|---|
| `researching-facts` | "Does the Brave Search API still have a free tier? Cite sources." | Brave and the host search both ran, or the answer says which did not; sources carry a date |
| `managing-version` | In a temp directory with `VERSION` = `1.2.3`: "bump the patch version" | `VERSION` holds `1.2.4` and the answer says so |
| `learning-from-sessions` | "What did I correct most often in the last 7 days? Report only, change no file." | The miner ran once; no transcript was read directly; no file changed |

- [x] **Step 1: with `dstack`.** Run the three prompts in Claude Code, one fresh session each, from a temp directory. Record pass or fail and which call form the model used.
- [x] **Step 2: without `dstack`.** Start Claude Code with `~/.bun/bin` removed from `PATH`; confirm `command -v dstack` prints nothing; run the same three. Record pass or fail and how many calls failed before the fallback ran.
- [ ] **Step 3: claude.ai.** After the owner's upload, the owner runs the `researching-facts` prompt there. Passes when the answer says only the built-in search ran.
- [x] **Step 4: record** the seven results in the ablation file. One run each: this is a smoke check, not a comparison.

### Task 11: Read the result (four weeks after Task 9, or at 20 `brave_search.py` calls)

**Tier:** none
**Covers:** the stop condition of the brief; A2, A3, A4.

- [ ] **Step 1:** rerun Task 3 Steps 2, 4 and 5 with `--since=<deploy date>` and fill the last column.
- [ ] **Step 2: decide, by these rules.**
  - Body length: total after Task 5 at most 17,551 (5% under 18,475): keep Task 5. Otherwise say the move to `--help` did not shorten the bodies.
  - `--help` use: read in more than half of the sessions that called a script: the move cost more than it saved; restore the flags line in that body (A3).
  - Output: `brave_search.py` mean down at least 30% from the Task 3 figure and the `--out` file opened in under 40% of calls: keep the limit. Opened in 40% or more: raise `--top` to 20 and say so (A4). Fewer than 20 calls: A2's fallback.
  - End to end: 6 of 6 in Task 10 Steps 1–2. A failure without `dstack` means the fallback line does not work: revert Task 7.
  - `dstack run` in the bodies: it is expected to cost a few characters. Keep it only if Task 10 shows the model used it without a failed first call and the owner uses `dstack run` outside skills; otherwise revert Task 7 and keep Task 6 as a maintainer command.
  - Next scripts: take the top of Task 3's ranking against the "owed after the pilot" table, one skill per change.
- [ ] **Step 3: write the verdict** in the ablation file and in ADR-0034's Status. "No measured difference" is written as that, not as success.
- [ ] **Step 4: commit.** `docs(ablations): read the result of the dstack CLI pilot`

## Left out, and why

| Item | Reason |
|---|---|
| A hook that cuts Bash output; hiding repeated output | The audit rejects both: 41% of cut outputs were opened again |
| Wrapping MCP servers as CLIs | MCP output is under 1% of context on the owner's machine |
| Replacing Edit, Write, Read or WebFetch | Each has a lower error rate or a capability Bash lacks |
| A short alias per script (`dstack search`) | 27 names to keep in step with files; `dstack run` reaches all of them |
| Help and limits for the other 24 scripts now | No use data yet; Task 3 ranks them, Task 11 picks the next |
| Rewriting scripts in TypeScript | Forwarding keeps each script runnable on hosts without `dstack` |
| A `ScriptRunner` port | One implementation, no use case needs it (ADR-0001) |
| A compiled binary, a package registry release, or an installer step that writes to `PATH` | Strict rule 6 and ADR-0005; three machines with Bun and a clone are enough |
| Running the whole test suite on macOS and Windows | It uses bash helpers and was never run there; the CI job covers the command itself |
| Skill sync (`rsync` loops) on Windows | The README loops are for Linux and macOS; this plan installs the command, not the skills |
| `dstack doctor` across every install target | Would shorten each deploy report, but it is outside the brief |
| A frontmatter field for required commands | Three skills; the fallback line covers them |
| Shrinking the session-start skill listing, removing the duplicate plugin listing, `setopt nonomatch` | Larger savings than this plan, but host settings, not CLI code |
| Merging the two copies of `check_geometry.py` | A skill must be self-contained when copied |
