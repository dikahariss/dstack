# Audit: 12 domain skills (2026-12-16)

Read-only. Paths are relative to `dstack/skills/`.

**How severity is used here.** P0 = the instructions, followed correctly, silently deliver a wrong result. P1 = reproduced wrong or lost output in a narrower case, or a documented command that fails loudly (a model can usually recover). P2 = stale, contradictory or wasteful. P3 = cosmetic.

## Verdicts

| Skill | Verdict | P0 | P1 |
|---|---|---|---|
| auditing-video | Small fix: `build_workbook.py` checklist sheet, validator enums, `python` to `python3` | 1 | 2 |
| reverse-engineering-video | Rewrite the top of `references/prompt-formats.md` (per-shot to per-clip); one-word fix in SKILL.md | 0 | 2 |
| generating-images | Small fix: refuse an existing `--out` | 0 | 1 |
| pdf-to-rag | Small fix: page-count check, gate output, digital-path snippets | 0 | 3 |
| literature-search | Small fix: the dedup key | 0 | 1 |
| literature-fulltext | Small fix: PDF check | 0 | 1 |
| literature-trends | Small fix: growth from a zero base; shares the dedup key fix | 0 | 2 |
| researching-facts | Small fix (P2 only) | 0 | 0 |
| diagramming-architecture | Small fix: `check_geometry.py`, script path | 0 | 3 |
| wireframing-interfaces | Same `check_geometry.py` fix, script path | 0 | 3 |
| modelling-business-processes | Small fix: edge routing in `layout_bpmn.py`, script path | 0 | 2 |
| modelling-system-behaviour | Small fix: `ref over` in `check_uml.py`, script path | 0 | 2 |

## Findings that apply to several skills

| id | Sev | Where | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| X1 (R1) | P1 | diagramming-architecture/SKILL.md:132, wireframing-interfaces/SKILL.md:140, modelling-business-processes/SKILL.md:122, modelling-system-behaviour/SKILL.md:139: `python3 scripts/<x>.py`. Also pdf-to-rag/references/workflows.md:126-162 (`../scripts/`) | Fails from the user's repo, where these skills work. The other script-calling skills use `"<skill_dir>/scripts/…"`; researching-facts 0.1.3 fixed the same fault | reproduced ("can't open file", exit 2) | Prefix `"<skill_dir>/…"`, also in formats.md:92, shapes.md:113, toolchain.md:20 |
| X2 (R8) | P2 | auditing-video, reverse-engineering-video, pdf-to-rag, literature-search, literature-fulltext, researching-facts | All read third-party text (web, PDF, on-screen text, captions). None says it is data, not instructions. pdf-to-rag matters most: it hands page content to N agents | verified in text (grep: no match) | One sentence per skill; in pdf-to-rag put it in the shared block of vision-prompts.md |
| X3 | P3 | 24 reference files over 100 lines, none with a contents list | A partial read can miss a section | verified in text | Add a short list to the largest: prompt-formats (335), schema (296), taxonomy (281), persona_checklist (261), engines (244) |

No R4 finding: every SKILL.md is about 1,300-3,100 tokens, inside the 5,000 that are re-attached after compaction. No R5 finding: no skill names a model as current.

## auditing-video

| id | Sev | file:line, quote | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| AV1 (R1) | **P0** | scripts/build_workbook.py:213-219: `ws.append(list(r))`, formulas on `G{i}`, `F{i}`, `H{i}` | `run_id` and `coder_id`, which validate_audit.py requires, shift each row two columns. G then holds item text, so every row is "N/A", the health index and all persona indexes are blank, and the formulas overwrite `evidence_source` and `action`. The script prints "Saved" and exits 0 | reproduced: 36 items, validator PASS, cells read with openpyxl. Formula results derived, not computed (no LibreOffice) | Drop the two columns before the loop: `scores.drop(columns=["run_id","coder_id"], errors="ignore")`. Test that row 2 column G is boolean |
| AV2 (R1) | P1 | scripts/validate_audit.py:83-84: the `single` list omits `format_class`; `segment_type`, `drop_risk`, `text_role`, `position_band` are never checked | SKILL.md:162 says it "exits non-zero on an illegal enum value" | reproduced: `format_class=shortvertical` and `drop_risk=banana` give PASS, exit 0. The bundled "illegal format_class" test passes only through the gate rule | Add `format_class` to `single`; check the other four in their own files |
| AV3 (R1) | P1 | SKILL.md:81,159,175,208: `python "<skill_dir>/…` | No `python` on this machine in zsh or bash, so all four documented commands fail | reproduced | `python3` |
| AV4 (R10) | P2 | persona_checklist.md:3-5 "columns exactly: `video_id, item_id, …`" and schema.md:209-237 vs SKILL.md:168 "Stamp every analyst file with `run_id`" | Files written to the stated contract fail the validator. schema.md also lists `is_branded` (as does SKILL.md:106), replaced by `commercial_relationship` in taxonomy.md:62 | verified in text | Add `run_id, coder_id` (and `evidence_source` in the checklist) to the lists; swap `is_branded` |
| AV5 (R10) | P2 | extract_features.py:800 "Do NOT score GRW-02 / ACC-01" and requirements.txt:13 vs SKILL.md:130-134 "Score from it and set `evidence_source=vision`" | The last line printed contradicts the skill | reproduced (printed) | "…score them from onscreen_text.csv" |
| AV6 (R10) | P2 | SKILL.md:193-195 vs persona_checklist.md:230-250: mask kappa "or do not report the index", noise band, suppress personas below 3 items | Step 7 orders the index without its three reporting rules | verified in text | Point Step 7 item 7 to "Three rules for reporting the index" |
| AV7 (R1) | P2 | extract_features.py:320-326 | Ignores the rotation flag: a rotated clip is recorded 16:9 landscape while its frames are portrait, so safe-zone items are gated wrongly | reproduced | Swap width and height at ±90° |
| AV8 (R1) | P2 | extract_features.py:341 with `timestamp_s = i / sample_fps` | `fps=` returns the frame near the middle of the interval: labels run about 0.23 s early at 2 fps | reproduced (frame-numbered clip) | Label `(i + 0.5) / sample_fps` |
| AV9 (R1) | P2 | validate_audit.py:177, nested quotes in an f-string | SyntaxError before Python 3.12; no version stated | reproduced on 3.11 | Use single quotes inside |
| AV10 (R6) | P2 | benchmarks.md:65-66: Reels 3 min, TikTok 10 min | Third-party pages now give 20 min for Reels uploads (3 min as the recommendation limit) and 60 min for TikTok uploads. The Shorts 3 min figure is confirmed | sourced: buffer.com/resources/instagram-reels-length, metricool.com/tiktok-video-length, support.google.com/youtube/answer/15424877. **Needs live check** on platform pages | Split upload limit from recommendation limit |
| AV11 (R1) | P3 | validate_audit.py:245 | Header-only segments.csv gives an IndexError traceback | reproduced | Report it as an error |

**Keep:** contact sheets before any metric; format and rights gates; validate_audit.py; "view every image"; all 36 items; Scope; old ids in the description.

## reverse-engineering-video

| id | Sev | file:line, quote | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| RV1 (R10) | P1 | SKILL.md:139-151 "a **silent** motion prompt per clip" vs validate_package.py:135-138,158-162, which needs a `# <shot_id>` heading and an assembly row for every shot | A package grouped into clips as Stage 5 orders fails the gate that says "Do not deliver on a failing package" | reproduced: 3 shots in 1 clip, 5 problems, exit 1 | State in Stage 5: every shot keeps a heading naming its clip, and one assembly row |
| RV2 (R1) | P1 | SKILL.md:87 `--no-sheets --no-audio-map` | The second flag does not exist; the command exits with a usage error | reproduced | `Add --no-sheets` |
| RV3 (R10) | P2 | prompt-formats.md:8 "**Two** images per shot", :9 "One silent clip per shot", :36 "one detailed prompt per shot", :154 "two per shot" vs its own :94-117 "**Do not map one detected shot to one clip**" | The file gives the rejected mapping first. It also says "four stages" (:3) over a five-row table | verified in text | Rewrite lines 3-10, 36-37 and 154-165 to n+1 stills and one prompt per clip |
| RV4 (R10) | P2 | prompt-formats.md:281-289, "*Video (silent)*" example: "Audio: a single soft UI click…" | Breaks "Every motion prompt asks for silence". Nothing checks that clause | verified in text | Delete the first example; keep the corrected one |
| RV5 (R1) | P2 | shot-schema.md:64 "source/direction/quality observed; `colour_temp_est` **inferred**", but one `evidence_light` column | `evidence_light=observed` with `3200K` passes: the invented figure the gate exists to stop | reproduced | Always require a hedge on a figure in `colour_temp_est` |
| RV6 (R1) | P2 | survey_video.py:324,349: `(start + i) / survey_fps` | Sheet labels run about 2 s early at the default 0.25 fps. shots.csv times are not affected | reproduced | Add half an interval |
| RV7 (R1) | P2 | survey_video.py `probe()` | Rotated video recorded as `vertical: false` | reproduced | Same as AV7 |
| RV8 | P3 | survey_video.py:102 (KeyError on an unreadable file, reproduced); scripts/README.md "Drop executable helpers here." (leftover stub); prompt-formats engine table retrieved 2026-08-30 (**needs live check**) | | as marked | Check the ffprobe exit; delete the stub |

**Keep:** per-shot sampling, evidence tiers, rights gate and four questions, 400-frame cap, "view every one", merge checks, validate_package.py, the silence rule.

## generating-images

| id | Sev | file:line, quote | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| GI1 (R1) | P1 | scripts/generate_image.py:196 `shutil.copy2(origin, args.out)`, :208 `args.out.unlink(missing_ok=True)` | An existing file at `--out` is overwritten without notice; if the engine returns a non-image, the old file is deleted and nothing replaces it | reproduced both ways with stub engines | Refuse at the start if `args.out.exists()` |
| GI2 (R10) | P2 | generate_image.py:135 "it is the verified route for holding a subject across calls" vs SKILL.md:84 (`codex` for a matching shot) | `--help` recommends the engine that failed 6 of 9 reference calls | verified in text | "default agy: faster; use codex with --ref" |
| GI3 (R1) | P2 | generate_image.py:143-146 "is told the path in the prompt" | It is not: the prompt is passed unchanged. engines.md:126-131 says agy ignores a file the prompt does not name. A missing `--ref` file is also accepted | reproduced (captured arguments) | Append the reference paths in `run_agy`; error on a missing file |
| GI4 (R10) | P2 | SKILL.md:146 "Never run a generator in a directory holding earlier generations" vs :104-106 (`--ref assets/shot-01.png --out assets/shot-02.png`) | With agy, that layout adds all of `assets/` to its workspace | reproduced (`--add-dir …/assets`) | Copy references into the temporary directory for agy |
| GI5 | P2 | SKILL.md, no mention; generate_image.py:113 `--dangerously-skip-permissions` | The default engine runs with its permission checks off; only engines.md shows it | verified in text | One sentence in Stage 2 |
| GI6 (R6) | P2 | engines.md:4: codex 0.150.1, agy 1.1.22, gemini 0.57.0 | Installed now: 0.177.4, 1.5.31, 0.73.0. Sizes, times and failure rates are unverified for these | versions reproduced; **needs live check** (uses quota) | Re-measure before relying on the ceiling table |
| GI7 | P3 | SKILL.md:51 omits `/modelling-business-processes` for BPMN; eval case "only the reference-image engine has" contradicts codex `-i` | | verified in text | Add the route; fix the case |

**Keep:** probe first, engine by intent, script and JSON contract, the six-row gate, prompt block, ceiling disclosure, engines.md.

## pdf-to-rag

| id | Sev | file:line, quote | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| PR1 (R1/R7) | P1 | workflows.md:40-42 (`.filter(Boolean)`; `grounded:g.grounded` with no null check) and splice.py:60-68 | A page whose agent fails disappears, and `assemble` still exits 0. The skill never compares pages with `total_pages` | Assembly reproduced: 2 of 3 pages, exit 0. The Workflow part is verified in text only | Make `assemble` list gaps against `total_pages` and exit 1; return `r` when `g` is null |
| PR2 (R10) | P1 | anti_drift_gate.py:49-50 (40 letters, 6%) vs SKILL.md:123 "revert any fix-chunk that added/lost letters" | "tidak boleh" to "boleh", Rp10.000.000 to Rp100.000.000 and 3 to 8 months in one chunk: "0 reverted". Only the AI fallback path uses this gate, but its subject is legal text | reproduced | Keep the thresholds; print every chunk with non-zero drift for review |
| PR3 (R1) | P1 | dewrap.py:49 with workflows.md:126 | A table page on the digital path becomes one line of prose ("No Jenis Kapal GT Tarif 1 Penumpang 500…"). The triage rule (≥45% short lines) targets scrambled pages and can miss wide table rows | reproduced for the collapse; the triage miss is inferred | Triage: a page with aligned columns in `-layout` goes to vision (matrix) |
| PR4 (R10) | P2 | workflows.md:106 "the digital draft already carries it" | The draft snippet writes no frontmatter, so doc.md has none | reproduced | Start the draft with `cat fm.txt > draft.md` |
| PR5 (R1) | P2 | workflows.md:82-84 | `pdftoppm` fails when `png/` is missing, and `cd png` leaves later relative paths broken | reproduced | `mkdir -p png` and a subshell `( cd png; … )` |
| PR6 (R1) | P2 | polish_tables.py:23 `s.split("\|")` vs "Cell *text* is never changed" | An escaped pipe splits a cell; pipe rows in code fences gain a separator row | reproduced | Split on unescaped pipes; skip fences |
| PR7 | P3 | SKILL.md:150 "`--help` each" (measure_rag.py crashes on it, reproduced); dewrap.py:25 misses "Bagian Kedua Belas" (reproduced); workflows.md:198 "Max plan = quota" left over from 0.7.0; description ends with a workflow summary | | as marked | Fix each in place |
| PR8 (R11) | P3 | Verify-before-fix appears at SKILL.md:72-78, 102-107, 164-165 and workflows.md:50-64 | Table rows 164-165 are plain duplicates (safe to cut). The first two are rails (ablation first) | verified in text | Cut rows 164-165 |

**Keep:** the scanned/digital fork, one vision agent per page with grounding in the same pass, source typos stay, blank cells stay blank, page markers, "never `splice.py splice` a flagged page". The September audit lists no keep line for this skill; this list is mine.

## literature-search

| id | Sev | file:line, quote | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| LS1 (R1) | P1 | scripts/ris_merge_dedup.py:44 "bare DOI anywhere", :59-60 | Different records are merged and dropped: (a) two no-DOI records whose abstracts cite the same DOI; (b) same-year titles in non-Latin script, which normalise to empty; (c) records with no title, which fall back to the journal name. Reported as "duplicates_removed". ProQuest and Neliti records have no DOI. SKILL.md:50: "A relevant paper missed is lost permanently" | reproduced (a: 2 to 1; b and c: 5 to 3) | Take the fallback DOI from `UR` only; normalise with `[^\w]` (Unicode); never merge on an empty or journal-only title |
| LS2 (R1) | P2 | ris_merge_dedup.py:19-30, :67 | A record without `ER` is dropped without a count. A second run on a directory reads its own earlier output, so the PRISMA gross count rose from 9 to 14 | reproduced | Count unterminated records; skip the output file |
| LS3 (R2) | P2 | references/proquest.md:88 "`scripts/`-style converter in the project folder" | The adapter's RIS step points to a file that is not shipped | verified in text | Describe the RIS fields to write |
| LS4 | P2 | references/proquest.md:111-125: moves bulk text through `localStorage` and `get_page_text` because the browser tool returns `[BLOCKED: Cookie/query string data]` | It works around a tool filter as well as a size limit. No evidence that secrets pass through | verified in text; owner judgement | Say: extract only bibliographic fields; stop if the filter fires on them |
| LS5 (R6) | P3 | Vendor limits in all five adapters | Not checked (no browser session) | **needs live check** | none |

**Keep:** robots and 403 rule, adapter contract, sharding, per-year population counts.

## literature-fulltext

| id | Sev | file:line, quote | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| LF1 (R1) | P1 | scripts/oa_fetch.py:117 `if "pdf" not in ct and not body[:5]…` | An HTML login page sent as `application/pdf` is saved and logged "downloaded". SKILL.md:124 asks only for the Content-Type | reproduced (local server) | Require `%PDF` in the first 1,024 bytes; say the same on line 124 |
| LF2 (R10) | P2 | oa_fetch.py:34 takes any DOI in the file vs SKILL.md:55 "the RIS `DO` field" | Works cited in an abstract are resolved and fetched as if in the corpus; records without a DOI are not counted | reproduced | Read `DO`, then `UR`; print the no-DOI count |
| LF3 (R1) | P2 | oa_fetch.py:75 | Each run overwrites manifest.csv, so a dry run after a fetch erases the licence record | reproduced | Refuse, or write a dated file |
| LF4 | P3 | oa_fetch.py:110 | DOIs `a/b` and `a_b` get the same file name; the second replaces the first | reproduced | Add a short hash |

**Keep:** the whole legal gate, ask before a bulk fetch, both no-DOI paths, the PDF check.

## literature-trends

| id | Sev | file:line, quote | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| LT1 (R1) | P1 | scripts/plot_trends.py:87 `if a0 else 0.0` | A topic going from 0 to 50 is drawn "▲+0%" and ranked below one at +20%. New topics are what the positioning chart is meant to find | reproduced (figure viewed) | Label it "new" and leave it out of the growth ranking |
| LT2 (R1) | P1 | scripts/analyze_corpus.py:42-47,77-78 | Same dedup fault as LS1 | reproduced (9 to 5 records) | Same edit as LS1 |
| LT3 (R1) | P2 | plot_trends.py:75-88 | Year columns in descending order reverse the growth sign, with no warning | rendered without warning; sign verified in text | Sort the year columns |
| LT4 | P3 | plot_trends.py | One year with `--partial-year`, or "1,200", gives a traceback; an all-zero topic divides by zero | reproduced | Exit with a message |

**Keep:** population vs corpus (39-46), exclude the partial year, `/dataviz`, the double-counting row.

## researching-facts

| id | Sev | file:line, quote | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| RF1 (R1) | P2 | scripts/brave_search.py:151-154 | Two forms of one URL in a single query count twice: "4/2 queries". SKILL.md:81-83 uses that marker as the agreement signal | reproduced (mocked response) | Count each query once per URL |
| RF2 (R1) | P2 | brave_search.py:159-180 | Every query failing (422, 429) still exits 0 with "0 hits"; the degradation table (:125-129) covers only exit 3 | reproduced (mocked) | Exit 1 when all fail; add a table row |
| RF3 | P3 | brave_search.py:112-114 | HTML entities stay in titles and snippets (`AT&amp;T`) | reproduced | `html.unescape` |

Pricing (SKILL.md:116) is still correct: USD 5 per 1,000 requests and USD 5 monthly credit, read 2026-12-16 at api-dashboard.search.brave.com/documentation/pricing. The script does not print the key.

**Keep:** fan-out in one message and its reason, evidence bar, cost paragraph with the `USD 5` spelling, 12-request cap, degradation table.

## diagramming-architecture

| id | Sev | file:line, quote | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| DA1 (R1) | P1 | scripts/check_geometry.py:70-80,197 vs "**2 is not a pass**" | A compressed `.drawio`, an empty one and a bare `<svg/>` all report "clean — 4 checks, 0 findings", exit 0 | reproduced | Raise when no shape is found, so it exits 2 |
| DA2 (R1) | P1 | check_geometry.py:45-46 | Coordinates of shapes inside a container are relative to it, but are read as absolute. Correct swimlanes give false overlaps | reproduced | Add the parent offsets in `parse` |
| DA3 | P1 | X1, SKILL.md:132 | | reproduced | See X1 |
| DA4 (R1) | P2 | check_geometry.py:132, :139, :155 | Ignores waypoints, so a correctly rerouted edge still fails; compares shapes across pages; counts HTML tags as text; skips labels on `<object>` | reproduced (all four) | Test each waypoint segment; loop per `<diagram>`; strip tags; read the wrapper label |
| DA5 (R7) | P2 | formats.md:54-55 (`.drawio` ✓ with the program absent) vs :70, where the only command needs `drawio` | No guidance or example for writing the XML by hand, the case on this machine. "The source parses" (SKILL.md:103) names no way to check | verified in text; effect inferred | Add a minimal uncompressed mxGraph example |
| DA6 (R10) | P2 | artifact-set.md:100 "there, nothing was checked" vs SKILL.md:133-135 "no case where it cannot run" | | verified in text | Delete the artifact-set line |
| DA7 | P3 | formats.md:83 "three checks" over four rows; artifact-set.md:92 cites `OUT-6`, which is not shipped | | verified in text | Fix the words |

**Keep:** the probe and `no-render`, the measured tool facts, the geometry gate, Judgment.

## wireframing-interfaces

| id | Sev | file:line, quote | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| WF1 (R1) | P1 | scripts/check_geometry.py | Same as DA1 (identical file) | reproduced | Same as DA1 |
| WF2 (R1) | P1 | scripts/check_geometry.py:45-46 | Same as DA2. Controls placed inside a frame are the normal layout here | reproduced on lanes; effect on wireframes inferred | Same as DA2 |
| WF3 | P1 | X1, SKILL.md:140 | | reproduced | See X1 |
| WF4 (R10) | P2 | screen-set.md:119-120 "Nothing was checked there" vs SKILL.md:141-143 | | verified in text | Delete the line |
| WF5 | P3 | shapes.md:104 "three checks" over four rows; trigger "excalidraw wireframe", a format it does not produce | | verified in text | Fix the word; drop the trigger |

**Keep:** Stage 0 contract, "skipped and recorded", fidelity cap and its reason, the absence-scan warning, "fix the spec and regenerate".

## modelling-business-processes

| id | Sev | file:line, quote | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| BP1 (R1) | P1 | scripts/layout_bpmn.py:197 (boundary events get rank 0), :407-411 (straight or one dogleg) | (a) Escalation on a deadline, pattern 5 in notation.md:164, puts its target in the second column, far left of its host; the edge runs backwards through another shape. (b) A gateway that skips steps in one lane draws its edge straight through those tasks | reproduced both. That the lint gate misses it is inferred | Rank a boundary event as its host; send an edge that spans more than one column through the existing channel |
| BP2 | P1 | X1, SKILL.md:122 | | reproduced | See X1 |
| BP3 (R1) | P2 | SKILL.md:138 `printf … > .bpmnlintrc` | Replaces the project's own lint config and leaves a file in the repo | reproduced | `[ -f .bpmnlintrc ] \|\| printf …` |
| BP4 (R1) | P2 | layout_bpmn.py:214 | `zeebe:` is rewritten as `ns1:` and XML comments are lost. Still valid XML, but unreadable in a diff | reproduced; engine effect not tested | Register the input file's own prefixes |
| BP5 | P3 | layout_bpmn.py:217 | A missing input file gives a traceback | reproduced | Catch OSError |

**Keep:** pool and lane discipline, lint gate, the measured auto-layout quirk, the `.bpmn` is mandatory.

## modelling-system-behaviour

| id | Sev | file:line, quote | Why it matters | Evidence | Minimal edit |
|---|---|---|---|---|---|
| SB1 (R1/R10) | P1 | scripts/check_uml.py:31 lists `ref over` as a fragment needing `end`; sequence.md:16,38,98 recommend `ref over A, B : …` | Following the reference gives "unbalanced `ref` is never closed by `end`" on a correct model | reproduced (one-line and `end ref` forms) | Remove `ref over` from FRAGMENT_OPEN |
| SB2 | P1 | X1, SKILL.md:139 | | reproduced | See X1 |
| SB3 (R1) | P2 | check_uml.py:27 | Messages from or to the diagram edge (`[->`, `->]`) are reported as phantom lifelines | reproduced | Ignore `[` and `]` |
| SB4 | P3 | check_uml.py:30 (brace on the next line reads as no boundary), :323 (non-UTF-8 gives a traceback) | | reproduced | Accept both; exit 2 |

Both complete models in the references pass the checker, and a fake broken render ("A A") is caught.

**Keep:** include/extend traps, actor cross-check, the exit-0 quirk, the `.puml` contract.

## Shared code

| Functions | State | Is it a bug? |
|---|---|---|
| `check_geometry.py` in diagramming and wireframing (`parse`, `overlap_area`, `contains` and the rest) | Byte-identical | No drift. DA1, DA2 and DA4 are in both copies; fix both |
| Literature: `split_records`, `field`/`fld` | Same behaviour, different style | No |
| Literature: `norm_doi`/`doi` | The trends copy also extracts a DOI from inside a longer `DO` value | Small: unusual `DO` values can give different unique counts |
| Literature: `oa_fetch.dois_from` | A third, looser reader | Yes, LF2 |
| Video: `require_binaries`, `run` | Wording and style only | No |
| Video: probe and time labels | Same two faults in both | Yes, AV7/RV7 and AV8/RV6 |
| Video: `position_band` | `center` in auditing, `centre` in reverse | No; separate contracts |

## Evals, tests and caches shipped with an install

- **Live-instruction risk:** low. Each eval case pairs a prompt with an `anti_pattern`. Some prompts are bad requests ("grab it from Sci-Hub", "set a browser User-Agent"), but no SKILL.md points to the files.
- **Size:** evals are 1-4 KB per skill. Tests are 13 KB (auditing-video) and 27 KB (reverse-engineering-video).
- **Waste:** `__pycache__` adds 16 KB and 19 KB to the same two skills. Git ignores it, but the build copies it. Edit: delete both folders and skip `__pycache__` in the build.

## Not verified

- `bpmnlint`, `bpmn-to-image`, `node-plantuml`: not installed, and `npx` would download them. The "0 errors, 1 warning" claim and real PlantUML renders are unchecked.
- `drawio`: not installed. Geometry tests used hand-written files; how its Mermaid conversion nests shapes is unknown.
- Workbook formula results (no LibreOffice).
- The OCR path (no pytesseract).
- codex and agy image output: stubs only. Brave and Unpaywall: mocked or a local server.
- All vendor site adapters, the video-engine table, and the TikTok and Reels limits on official pages.

## Method notes

- All four bundled test files pass from the copy. pandas and OpenCV were borrowed read-only from existing virtual environments; nothing was installed.
- `git status --short --ignored` shows no tracked or new files changed in the repo.
