---
name: requesting-code-review
description: >
  Use before merging to main, at a checkpoint a plan names, when stuck, or
  after a subtle bug fix — a fresh reviewer with a crafted brief catches what
  the author cannot. Triggers: "request review", "get this reviewed", "review
  before merge".
allowed-tools: Bash Read Grep Glob Agent
metadata:
  dstack:
    version: 0.4.4
    type: semantic
    side_effects: readonly
    agency: deliberative
    context_budget_tokens: 2000
    triggers:
      - request code review
      - get this reviewed
      - review before merge
---
# /requesting-code-review

Dispatch a reviewer subagent to catch issues before they compound. Give
it precisely crafted context — the diff and what the work was meant to
do — never your session's history. This keeps the reviewer on the work
product and preserves your own context for continued work.

Core principle: review early, review often.

Your judgment is what context to craft: the description and requirements
you hand the reviewer set the review's ceiling — a vague brief yields a
vague review. The procedure fixes *how* to dispatch; deciding *what* the
reviewer needs to see is your call.

This is the *requesting* side. Handling the feedback you get back is
`/responding-to-review`. For a bug scan of a diff, use `/code-review`; use this
skill when the review must check a plan or requirements.

## When to request

Before merging to main, and at any checkpoint a plan or the user names. Also
worth it when stuck, before a refactor, or after a subtle bug fix. Never as a
re-run of your own verification — that check belongs in your own loop; a
reviewer earns its cost by independence from the author. The mandatory
checkpoints below are where that independent read happens, not a second
verification. One reviewer per request; if other independent agents are
being launched, send them in the same message.

Mandatory:

- At each checkpoint the plan names (`/subagent-driven-development` reviews its
  own tasks)
- After a major feature
- Before merge to main

Not exhaustive — a plan or the user can mandate more.

## How to request

1. **Get the SHAs:**

```bash
BASE_SHA=$(git merge-base origin/HEAD HEAD)   # or the SHA recorded before the work started
HEAD_SHA=$(git rev-parse HEAD)
```

   No remote, or `origin/HEAD` unset: name the base branch instead. The range holds
   committed work only: commit first, or give the reviewer `git diff HEAD`.

2. **Dispatch the reviewer** via the Agent tool, filling the template in
   `code-reviewer.md`. Placeholders:
   - `{DESCRIPTION}` — what you built, briefly
   - `{PLAN_OR_REQUIREMENTS}` — what it should do
   - `{BASE_SHA}` / `{HEAD_SHA}` — the commit range

3. **Act on the feedback:**
   - Check each finding against the code, then fix Critical first
   - Fix Important before proceeding
   - Note Minor for later
   - Push back, with reasoning, if the reviewer is wrong

## Example

```
[Finished Task 2, a checkpoint the plan names: add verification function]

BASE_SHA=$(git merge-base origin/HEAD HEAD)
HEAD_SHA=$(git rev-parse HEAD)

[Dispatch reviewer via Agent]
  DESCRIPTION: Added verifyIndex() and repairIndex(), 4 issue types
  PLAN_OR_REQUIREMENTS: Task 2 from docs/plans/2026-05-31-deploy.md
  BASE_SHA / HEAD_SHA: the range above

[Reviewer returns]
  Important: missing progress indicator
  Minor: magic number (100) for the report interval
  Assessment: ready to proceed after the Important fix

[Fix the indicator → continue to Task 3]
```

## Red flags

Never skip review because "it's simple", ignore a Critical issue,
proceed with an unfixed Important issue, or argue with valid technical
feedback. Those are the recurring ones and are **not exhaustive** — any
reason to avoid a review belongs here.

If the reviewer is wrong: push back with technical reasoning, show the
code or tests that prove it works, or ask for clarification.

See the dispatch template in `code-reviewer.md`.
