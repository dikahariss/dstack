# The run folder and the observation file

`run_record.py` reads these files and nothing else. A result written anywhere
else does not exist for the record.

```
<run>/test-cases.md                  the frozen copy of the case set
<run>/observations/attempt-<n>.json  written by the script, one per attempt
<run>/evidence/attempt-<n>/…         what the results cite
<run>/changes.md                     optional: why the script changed
<run>/defects.md                     optional: defect records
<run>/judge.json                     optional: what the judge read
<run>/run-log.md, verdict.json       generated; never edited
```

## Case ids

The checker takes a case id from the first cell of a table row in
`test-cases.md`: capital letters and digits, hyphen-separated, ending in a
number (`TC-12`, `PAY-S2-03`). Rows whose id is `AC-n`, `FR-n`, `NFR-n`, `R-n`,
`G-n` or `S-n` are criteria, risks, gaps and scenarios, not cases. A case whose row says
`WITHDRAWN` or `QUARANTINED` in any table is left out. When the case ids
cannot be read this way, pass `--cases <file>` with one id per line, each
starting a line.

## `observations/attempt-<n>.json`

```json
{
  "attempt": 2,
  "build": "a1b2c3d",
  "script_sha256": "…",
  "cases_sha256": "…",
  "run_error": null,
  "results": [
    {"id": "TC-1", "verdict": "PASS", "control": "PASS",
     "evidence": ["evidence/attempt-2/tc-1-dom.txt"]}
  ]
}
```

| Key | Meaning |
|---|---|
| `attempt` | the attempt number; also in the file name |
| `build` | the commit of the application under test; several repos are joined with `+` |
| `script_sha256` | SHA-256 of the script file, computed by the script when it starts |
| `cases_sha256` | SHA-256 of the bytes of `test-cases.md`, computed the same way |
| `run_error` | `null`, or the message the script stopped on |
| `results[].verdict` | `PASS`, `FAIL` or `BLOCKED`: what the case observed |
| `results[].control` | `PASS`, `FAIL` or `BLOCKED`: whether the control stayed as it was |
| `results[].evidence` | paths relative to the run folder and inside it; a `PASS` needs at least one |

A case passes only when both `verdict` and `control` are `PASS`, and it is
reported once per attempt: a retry is a new attempt. The script may
add keys of its own (console errors, video chapters); the checker ignores them.

## `changes.md`

One line per change to the script, naming the attempt it precedes and the
cases it touches:

```
- attempt 3: the save button was matched by text and matched twice; now by role and name; no assertion changed; TC-4, TC-7
```

## `defects.md`

Defect records in the shape `/running-uat` uses. A case that failed and later
passed must be named here or in `changes.md`.

## `judge.json`

```json
{"attempt": 2, "build": "a1b2c3d", "verdict": "PASS"}
```

Written after the judge has read that attempt. A later attempt needs a new
judgment, and the checker says so.

## `verdict.json`

One attempt, one build: `total`, `pass`, `fail`, `blocked`, `cases` (each frozen
id as `PASS`, `FAIL`, `BLOCKED` or `NOT RUN`), `problems`, and `verdict`
(`PASS`, `FAIL`, or `INCOMPLETE` when nothing failed and a case was blocked).

## Exit codes

| Code | Meaning |
|---|---|
| 0 | the last attempt passed every frozen case and no fault was found |
| 1 | a case failed or was blocked, or a fault was found; each fault is one line on stderr and in `verdict.json` |
| 2 | no case set, no case id, or no observation file |
