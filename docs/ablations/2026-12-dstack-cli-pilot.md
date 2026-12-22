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
