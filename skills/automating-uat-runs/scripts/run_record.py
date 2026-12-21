#!/usr/bin/env python3
"""Build run-log.md and verdict.json for a scripted UAT run from its observation files.

Usage: run_record.py <run-dir> [--cases <file>]
Exit 0: the last attempt passed every frozen case and no fault was found.
Exit 1: a case failed or was blocked, or a fault was found. Exit 2: nothing to read.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

ID = re.compile(r"^\|?\s*`?([A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+)`?\s*(?:\||$)")
RETIRED = ("WITHDRAWN", "QUARANTINED")
# criteria, risks, gaps and scenarios sit in the same tables as the cases
NOT_A_CASE = re.compile(r"(AC|FR|NFR|R|G|S)-\d+$")


def main(argv):
    if not argv or argv[0].startswith("-"):
        print(__doc__, file=sys.stderr)
        return 2
    run = Path(argv[0])
    cases = Path(argv[argv.index("--cases") + 1]) if "--cases" in argv else run / "test-cases.md"
    files = sorted(run.glob("observations/attempt-*.json"), key=lambda p: int(p.stem.split("-")[1]))
    if not cases.is_file() or not files:
        print(f"{run}: needs {cases.name} and observations/attempt-<n>.json", file=sys.stderr)
        return 2

    raw = cases.read_bytes()
    text = raw.decode("utf-8")
    ids, retired = [], set()
    for line in text.splitlines():
        if (m := ID.match(line)) and not NOT_A_CASE.match(m.group(1)):
            ids.append(m.group(1))
            if any(w in line for w in RETIRED):
                retired.add(m.group(1))
    frozen = [c for c in dict.fromkeys(ids) if c not in retired]
    if not frozen:
        print(f"{cases}: no case id found in the first cell of any table row", file=sys.stderr)
        return 2
    cases_sha = hashlib.sha256(raw).hexdigest()
    notes = "".join((run / n).read_text(encoding="utf-8") for n in ("changes.md", "defects.md") if (run / n).is_file())
    attempts = [json.loads(f.read_text(encoding="utf-8")) for f in files]
    last = attempts[-1]
    problems, rows, failed_before = [], [], {}

    for i, a in enumerate(attempts):
        n = a["attempt"]
        if a.get("cases_sha256") != cases_sha:
            problems.append(f"attempt {n}: the case set is not the one it ran against")
        if i and a.get("script_sha256") != attempts[i - 1].get("script_sha256") \
                and not re.search(rf"attempt {n}\b", notes):
            problems.append(f"script changed before attempt {n}: no line in changes.md says what and why")
        seen = [r["id"] for r in a["results"]]
        for d in sorted({c for c in seen if seen.count(c) > 1}):
            problems.append(f"{d}: reported more than once in attempt {n}")
        for r in a["results"]:
            if r["id"] not in frozen:
                problems.append(f"{r['id']}: not in the frozen set (attempt {n})")
            for e in r.get("evidence", []):
                if Path(e).is_absolute() or ".." in Path(e).parts:
                    problems.append(f"{e}: outside the run folder (attempt {n}, {r['id']})")
                elif not (run / e).is_file():
                    problems.append(f"{e}: missing (attempt {n}, {r['id']})")
            if r["verdict"] == "PASS" and not r.get("evidence"):
                problems.append(f"{r['id']}: PASS with no evidence (attempt {n})")
            if a is not last and "FAIL" in (r["verdict"], r.get("control")):
                failed_before.setdefault(r["id"], n)
            rows.append(f"| {n} | {a['build']} | {r['id']} | {r['verdict']} | {r.get('control', 'n/a')} | "
                        f"{', '.join(r.get('evidence', [])) or '-'} |")

    by_id = {r["id"]: r for r in last["results"]}
    passed = [c for c in frozen if c in by_id and by_id[c]["verdict"] == "PASS" and by_id[c].get("control") == "PASS"]
    blocked = [c for c in frozen if c in by_id and by_id[c]["verdict"] == "BLOCKED"]
    for c in frozen:
        if c not in by_id:
            problems.append(f"{c}: no result in attempt {last['attempt']}")
        elif c in passed and c in failed_before and not re.search(rf"\b{re.escape(c)}\b", notes):
            problems.append(f"{c}: FAIL in attempt {failed_before[c]}, PASS now, "
                            "and neither changes.md nor defects.md names it")
    if last.get("run_error"):
        problems.append(f"attempt {last['attempt']}: the run ended in an error: {last['run_error']}")
    judge = run / "judge.json"
    if judge.is_file():
        j = json.loads(judge.read_text(encoding="utf-8"))
        if (j.get("attempt"), j.get("build")) != (last["attempt"], last["build"]):
            problems.append(f"judge read attempt {j.get('attempt')} on build {j.get('build')}, "
                            f"not attempt {last['attempt']} on {last['build']}")

    fail = len(frozen) - len(passed) - len(blocked)
    verdict = "FAIL" if problems or fail else "INCOMPLETE" if blocked else "PASS"
    (run / "verdict.json").write_text(json.dumps({
        "attempt": last["attempt"], "build": last["build"], "cases_sha256": cases_sha,
        "total": len(frozen), "pass": len(passed), "fail": fail, "blocked": len(blocked),
        "cases": {c: "PASS" if c in passed else "BLOCKED" if c in blocked else "FAIL" if c in by_id else "NOT RUN"
                  for c in frozen},
        "problems": problems, "verdict": verdict}, indent=2) + "\n", encoding="utf-8")
    (run / "run-log.md").write_text(
        "# Run log\n\nGenerated by run_record.py from observations/. Do not edit: fix the input and re-run.\n\n"
        "| Attempt | Build | Case | Verdict | Control | Evidence |\n|---|---|---|---|---|---|\n"
        + "\n".join(rows) + "\n", encoding="utf-8")
    for p in problems:
        print(p, file=sys.stderr)
    print(f"attempt {last['attempt']}: {len(passed)}/{len(frozen)} pass, {len(problems)} problem(s): {verdict}")
    return 0 if verdict == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
