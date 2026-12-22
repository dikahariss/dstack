# dstack CLI pilot: before and after

Plan: [2026-12-22-dstack-cli-for-skills](../plans/2026-12-22-dstack-cli-for-skills.md).
Decision under test: [ADR-0034](../adr/0034-cli-fronts-bundled-scripts.md).

Every figure comes from `dstack measure` over the owner's local Claude Code
transcript stores, or from `bun run render`. Aggregates only.

## How to read the figures

- Sizes are characters, not billed tokens, and ignore caching.
- "Output per call" is the output of the whole Bash call that named the script.
  A call that chains the script with other commands counts all of it, which is
  why a one-line script such as `version.sh` shows thousands of characters.
- The corpus includes this repository's own development sessions, where the
  scripts are run by tests and by hand.
- Polling is counted by a new rule (a Bash command containing `sleep <n>`). It is
  a baseline, not a comparison with the owner's earlier audit.

## Baseline, 2026-12-22

Corpus: 598 main and 4,423 subagent transcripts, 151,602 requests, first seen
2026-08-15 to 2026-12-22. One run over all of it took 82 seconds in one process.

| Measure | Before | After Task 5 | After Task 7 | After four weeks |
|---|---|---|---|---|
| Rendered `researching-facts`, characters | 9,119 | 9,065 | 9,176 | |
| Rendered `managing-version`, characters | 1,621 | 1,354 | 1,435 | |
| Rendered `learning-from-sessions`, characters | 7,735 | 7,448 | 7,546 | |
| Total of the three | 18,475 | 17,867 (−3.3%) | 18,157 (−1.7%) | |
| `brave_search.py`: calls | 202 | | | |
| `brave_search.py`: mean / max output per call | 8,507 / 28,461 | | | |
| Bash calls naming `brave_search.py`: mean / median | 8,232 / 8,655 (265 calls) | | | |
| of which asked for `--help` | 14 | | | |
| `version.sh`: calls, mean output per call | 14, 5,769 | | | |
| `mine_sessions.py`: calls, mean output per call | 13, 7,620 | | | |
| Session start, tokens, median / p75 (main sessions) | 46,629 / 56,208 | | | |
| Bash outputs moved to a file, opened again | 1,622, 661 (40.8%) | | | |
| zsh `no matches found`, share of Bash calls, flagged as errors | 3,046, 2.3%, 242 | | | |
| Polling calls, share of Bash calls | 2,522, 1.9% | | | |

## Skill scripts by use

`dstack measure --scripts`, the fifteen with the most output in total:

| Script | Calls | Mean | Max |
|---|---|---|---|
| `researching-facts brave_search.py` | 202 | 8,507 | 28,461 |
| `modelling-business-processes layout_bpmn.py` | 20 | 7,188 | 26,355 |
| `learning-from-sessions mine_sessions.py` | 13 | 7,620 | 29,261 |
| `managing-version version.sh` | 14 | 5,769 | 23,910 |
| `diagramming-architecture check_geometry.py` | 51 | 1,427 | 19,065 |
| `generating-images generate_image.py` | 52 | 1,359 | 14,979 |
| `auditing-video extract_features.py` | 6 | 8,847 | 15,260 |
| `literature-trends plot_trends.py` | 6 | 7,491 | 13,412 |
| `responding-to-review list_comments.sh` | 7 | 5,844 | 12,615 |
| `literature-search ris_merge_dedup.py` | 9 | 4,034 | 10,416 |
| `automating-uat-runs run_record.py` | 5 | 7,230 | 26,509 |
| `auditing-video validate_audit.py` | 3 | 10,585 | 15,654 |
| `literature-fulltext oa_fetch.py` | 4 | 6,655 | 14,043 |
| `modelling-system-behaviour check_uml.py` | 9 | 2,925 | 18,223 |
| `pdf-to-rag dewrap.py` | 3 | 8,458 | 19,433 |

`brave_search.py` is the only script used often enough to judge an output limit.
The other two pilots pass the plan's bar of 10 calls and stay, but their figures
are too few and too mixed with development runs to show a change.

## Record shapes checked (A1)

`message.usage` with input, cache-read and cache-creation tokens is on every
assistant record. Compaction is a `system` record with `subtype:
compact_boundary`. An output moved to a file starts with `<persisted-output>`
and names the file after `saved to:`. All three report lines can be computed.

## Body length, read on 2026-12-22

- Moving arguments to `--help` (Task 5) cut 608 characters, 3.3%. The plan's bar
  was 5%. `researching-facts` gave back most of its cut to the two lines that
  explain the new result limit.
- Naming `dstack run` with a fallback line (Task 7) added 290 characters back.
  `researching-facts` is now 57 characters longer than before the plan.
- Net: 318 characters, 1.7%, about 80 tokens across three skills. By this measure
  alone the change is not worth making. What remains to be judged is the output
  per `brave_search.py` call and the end-to-end runs.

## End-to-end runs, 2026-12-22 (plan Task 10)

Six sessions of Claude Code 2.1.355 on Linux, one run each, started with
`claude -p` from an empty directory after the four changed skills were synced to
the local config directories. "Without" means `dstack` was removed from `PATH`
and `command -v dstack` printed nothing. This is a smoke check, not a comparison.

| Skill | `dstack` on `PATH` | Result | Call form the model used | Failed calls |
|---|---|---|---|---|
| `managing-version` | yes | pass: `VERSION` 1.2.3 → 1.2.4 | `if command -v dstack … then dstack run … else bash "<skill_dir>/…"` | 0 |
| `managing-version` | no | pass: 1.2.4 | the same guard, fell to the direct call | 0 |
| `learning-from-sessions` | yes | pass: report only, no file changed | `--help` through `dstack run`, then the miner by its direct path | 0 |
| `learning-from-sessions` | no | pass: report only, no file changed | `--help` and the miner by the direct path | 0 |
| `researching-facts` | yes | pass: both engines ran, sources dated | `dstack run` inside the same guard | 0 |
| `researching-facts` | no | pass: both engines ran, sources dated | guard, fell to the direct call | 0 |

What the runs show:

- **The fallback works.** No session made a failing first call: each one wrote
  its own `command -v dstack` test around the two forms.
- **`brave_search.py` output: 3,732 and 3,673 characters**, against a baseline
  mean of 8,507. Each printed 12 of 27 fused results. Neither session opened
  the `--out` file, and both answers cited the vendor's own pricing page. Two
  calls are not a result; the four-week read decides.
- **`--help` was read first in both `learning-from-sessions` runs**, 2,058
  characters each. The run on the old skill read it too (see below), so the
  shorter body did not cause it; it also means the lines the body lost were not
  saving that call before. Both sessions then asked for `--top 40`, and the
  miner printed about 18,000 characters.
- **One guard form reruns the script on failure:** `dstack run … || python3 …`
  runs the direct call when the first exits non-zero for any reason. With
  `brave_search.py` that would bill twice after a real failure. The `if … else`
  form does not.
- Cost of the six sessions: about USD 4.2, and 6 Brave requests.

Not run: claude.ai (the owner uploads `researching-facts` first), and any host
other than Claude Code.

## Tokens before and after, same prompts, 2026-12-22

The three prompts were run once more against the skills as they were before the
change (rendered from `a55b723` and installed for the run, then restored). Token
counts are the session totals Claude Code reports; "tool output" is the sum of
every tool result in characters. One run per cell.

| Session | Turns | Cache write | Cache read | Output | Cost, USD | Tool output | Script output |
|---|---|---|---|---|---|---|---|
| `managing-version`, before | 2 | 29,003 | 48,889 | 205 | 0.48 | 5 | 5 |
| `managing-version`, after | 2 | 28,938 | 48,801 | 262 | 0.48 | 5 | 5 |
| `managing-version`, after, no `dstack` | 2 | 29,012 | 48,841 | 296 | 0.49 | 12 | 12 |
| `learning-from-sessions`, before | 4 | 48,765 | 147,129 | 2,575 | 0.91 | 35,866 | 31,523 |
| `learning-from-sessions`, after | 4 | 46,032 | 154,853 | 3,044 | 0.89 | 30,043 | 18,395 + 9,590 |
| `learning-from-sessions`, after, no `dstack` | 3 | 40,931 | 99,811 | 2,996 | 0.79 | 20,325 | 18,267 |
| `researching-facts`, before | 7 | 45,760 | 195,595 | 3,809 | 0.96 | 203,811 | 7,961 |
| `researching-facts`, after | 6 | 39,113 | 142,506 | 2,646 | 0.78 | 68,216 | 3,732 |
| `researching-facts`, after, no `dstack` | 6 | 40,220 | 142,489 | 2,931 | 0.81 | 112,667 | 3,673 |

How to read it:

- **`managing-version`: no difference.** 65 tokens of 29,000. The session's fixed
  start, about 29,000 tokens before the skill does anything, is the whole cost.
- **`learning-from-sessions`: no difference that one run can show.** The spread
  between the two "after" runs (0.79 and 0.89) is as large as the gap to "before"
  (0.91). The miner's output depends on the `--top` the model picks, not on the
  change.
- **`researching-facts`: the one measured effect is the script's output, 7,961 →
  about 3,700 characters (−54%)**, roughly 1,000 tokens that are then re-read on
  each later turn. The session totals are lower too (cost −16 to −19%, cache read
  −27%), but the "before" run took one more turn and fetched larger pages (tool
  output 204,000 against 68,000 and 113,000 characters, nearly all `WebFetch`).
  That difference is page size and chance, not this change.
- **Nothing here shows `dstack run` itself saving tokens.** With and without it
  the sessions cost the same. What saved characters is the result limit inside
  `brave_search.py`, which works on every host.
- One run per cell cannot separate a small effect from noise. A claim about
  session cost needs several runs per cell, or the four-week read.

Cost of the three "before" sessions: about USD 2.35, and 3 Brave requests.
