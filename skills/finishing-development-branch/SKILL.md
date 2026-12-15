---
name: finishing-development-branch
description: >
  Use when implementation on a branch is complete and tests pass, and the work
  must be integrated, handed off, or dropped — presents merge, PR, keep, or
  discard with the checks each needs. Triggers: "finish the branch", "wrap
  up", "merge or PR", "complete this work".
allowed-tools: Read Bash
metadata:
  dstack:
    version: 0.5.3
    type: semantic
    side_effects: external
    agency: deliberative
    calibration: deterministic-dominant
    context_budget_tokens: 3500
    triggers:
      - finish branch
      - finishing-development-branch
      - wrap up branch
      - merge or PR
      - complete this work
---
# /finishing-development-branch

## Overview

Guide completion of development work by presenting clear options and handling chosen workflow.

**Core principle:** Verify tests → Detect environment → Present options → Execute choice → Clean up → Replanning check.

**Announce at start:** "Using finishing-development-branch to complete this work."

## The process

### Step 1: Verify tests

**Before presenting options, verify tests pass:**

```bash
# Run project's test suite
npm test / cargo test / pytest / go test ./...
```

**If tests fail:**
```
Tests failing (<N> failures). Must fix before completing:

[Show failures]

Cannot proceed with merge/PR until tests pass.
```

Stop. Don't proceed to Step 2.

**If tests pass:** for user-visible work with acceptance criteria, also require
the `/running-uat` PASS evidence (the run log in `docs/tests/`, or artifact paths)
before offering options; without criteria, the changed flow opened on screen. A
green suite alone does not qualify the branch. Then continue to Step 2.

**Before offering any option, read the branch diff:**

```bash
git diff <base-branch>...HEAD
```

The branch is not offered for merge while that diff carries commented-out code,
leftover debug logging, or a comment it introduced that narrates the code or
addresses the reviewer instead of recording a *why* the code cannot show — the
recurring shapes, **not exhaustive**. Clean them first, then offer options.

If the plan names an `Implements:` spec whose status is `AGREED`, read its change
log too. The branch is not offered while the diff changes anything that spec
fixed — a decision, a contract or event shape, a schema row, a process step, an
acceptance criterion; not exhaustive — without a change-log row carrying the
sign-off the amend rule in `/writing-specs` requires. Get the amendment signed
off or fix the code first.

### Step 2: Detect environment

**Determine workspace state before presenting options:**

```bash
GIT_DIR=$(cd "$(git rev-parse --git-dir)" 2>/dev/null && pwd -P)
GIT_COMMON=$(cd "$(git rev-parse --git-common-dir)" 2>/dev/null && pwd -P)
WORKTREE_PATH=$(git rev-parse --show-toplevel)   # now: after the cd in Step 5 this is the main root
```

This determines which menu to show and how cleanup works:

| State | Menu | Cleanup |
|-------|------|---------|
| `GIT_DIR == GIT_COMMON` (normal repo) | Standard 4 options | No worktree to clean up |
| `GIT_DIR != GIT_COMMON`, named branch | Standard 4 options | Provenance-based (see Step 6) |
| `GIT_DIR != GIT_COMMON`, detached HEAD | Reduced 3 options (no merge) | No cleanup (externally managed) |

### Step 3: Determine the base branch

Take it from the pull request; else
`git symbolic-ref --short refs/remotes/origin/HEAD | sed 's|^origin/||'`; else ask: "This branch split
from main - is that correct?" `git merge-base` prints a commit; it does not
choose a branch. The base is a local branch name: checking out `origin/main` detaches
HEAD, and the merge would land on no branch.

Confirming the base branch when `merge-base` is ambiguous, reading the diff
against an `AGREED` spec in Step 1, and the Step 7 answers are the judgment
calls in this skill; everything else follows the protocol exactly.

### Step 4: Present options

**Normal repo and named-branch worktree — present exactly these 4 options:**

```
Implementation complete. What would you like to do?

1. Merge back to <base-branch> locally
2. Push and create a Pull Request
3. Keep the branch as-is (I'll handle it later)
4. Discard this work

Which option?
```

**Detached HEAD — present exactly these 3 options:**

```
Implementation complete. You're on a detached HEAD (externally managed workspace).

1. Push as new branch and create a Pull Request
2. Keep as-is (I'll handle it later)
3. Discard this work

Which option?
```

**Don't add explanation** - keep options concise.

### Step 5: Execute the choice

#### Option 1: Merge locally

```bash
# Get main repo root for CWD safety
MAIN_ROOT=$(git -C "$(git rev-parse --git-common-dir)/.." rev-parse --show-toplevel)
cd "$MAIN_ROOT"

# Merge first — verify success before removing anything
git checkout <base-branch>
git pull
git symbolic-ref -q HEAD && git merge <feature-branch>   # merges only when on a branch

# Verify tests on merged result
<test command>

# Only after merge succeeds: cleanup worktree (Step 6), then delete branch
```

Then: Cleanup worktree (Step 6), then delete branch:

```bash
git branch -d <feature-branch>
```

#### Option 2: Push and create a PR

```bash
# Push branch
git push -u origin <feature-branch>        # detached HEAD: git push -u origin HEAD:refs/heads/<new-branch>

# Create PR
gh pr create --title "<title>" --body "$(cat <<'EOF'
## Summary
<2-3 bullets of what changed>

## Test Plan
- [ ] <verification steps>
EOF
)"
```

**Do NOT clean up worktree** — user needs it alive to iterate on PR feedback.

#### Option 3: Keep as-is

Report: "Keeping branch <name>. Worktree preserved at <path>."

**Don't cleanup worktree.**

#### Option 4: Discard

**Confirm first:**
```
This will permanently delete:
- Branch <name>
- All commits: <commit-list>
- Worktree at <path>
- Files never committed: <the lists from Step 6>

Type 'discard' to confirm.
```

Wait for exact confirmation.

If confirmed:
```bash
MAIN_ROOT=$(git -C "$(git rev-parse --git-common-dir)/.." rev-parse --show-toplevel)
cd "$MAIN_ROOT"
```

Then: Cleanup worktree (Step 6), then force-delete branch:
```bash
git branch -D <feature-branch>
```

### Step 6: Clean up the workspace

**Only runs for Options 1 and 4.** Options 2 and 3 always preserve the worktree.

Use the `WORKTREE_PATH`, `GIT_DIR` and `GIT_COMMON` recorded in Step 2; do not
compute them again here. Shell variables may not survive between calls: write the
recorded values in if they are empty.

**If `GIT_DIR == GIT_COMMON`:** Normal repo, no worktree to clean up. Done.

**If the worktree is under `.worktrees/` or `worktrees/`, a directory the user declared for worktrees, or a sibling `*worktrees*` one `/using-git-worktrees` used (unsure who made it: ask):** A managed worktree — we own cleanup. List what git never stored:

```bash
git -C "$WORKTREE_PATH" status --porcelain -uall
git -C "$WORKTREE_PATH" status --porcelain --ignored -unormal | grep '^!!'
git -C "$WORKTREE_PATH" ls-files -v | grep '^[a-zS]'      # edits git was told not to report
```

The last two matter: `git worktree remove` deletes those files, such as `.env`,
without a warning. Output a build recreates (`node_modules/`, `dist/`)
needs no question. Anything else has no other copy: show the list and ask. Until
the user answers, no `rm`, `clean`, `stash`, `checkout` or `--force`; no answer
means the worktree stays. A typed `discard` (Option 4) that named these files is
that answer, and licenses `--force`. Then, from the main root:

```bash
git worktree remove "$WORKTREE_PATH" && git worktree prune
```

**Otherwise:** The host environment (harness) owns this workspace. Do NOT remove it. If your platform provides a workspace-exit tool, use it. Otherwise, leave the workspace in place.

### Step 7: Replanning check — after a merge or a PR

A merge or a PR can leave three things stale — closed by design, because these
are the three records a finished branch can make wrong: the spec, the order of
what comes next, and the standing rules. Answer each in one line in the final
report. A yes names its follow-up, done as its own change after this wrap-up,
not inside it:

1. Did the build expose a gap or a wrong decision in the spec? → amend it
   under `/writing-specs`.
2. Is the next item on the plan or roadmap still the right one? → if not,
   `/prioritizing-work`.
3. Did this branch hit a problem that has now happened twice, or once at high
   cost? → `/learning-from-sessions`, which decides where the rule lives.

Three "no" answers are the common case and cost three lines.

## Quick reference

| Option | Merge | Push | Keep Worktree | Cleanup Branch |
|--------|-------|------|---------------|----------------|
| 1. Merge locally | yes | - | - | yes |
| 2. Create PR | - | yes | yes | - |
| 3. Keep as-is | - | - | yes | - |
| 4. Discard | - | - | - | yes (force) |

## Common mistakes

These are the recurring ones and are **not exhaustive**. The four options in
the process above, by contrast, are closed by design — they are the decision
the user is being asked to make.

**Skipping test verification**
- **Problem:** Merge broken code, create failing PR
- **Fix:** Always verify tests before offering options

**Open-ended questions**
- **Problem:** "What should I do next?" is ambiguous
- **Fix:** Present exactly 4 structured options (or 3 for detached HEAD)

**Cleaning up worktree for Option 2**
- **Problem:** Remove worktree user needs for PR iteration
- **Fix:** Only cleanup for Options 1 and 4

**Deleting branch before removing worktree**
- **Problem:** `git branch -d` fails because worktree still references the branch
- **Fix:** Merge first, remove worktree, then delete branch

**Running git worktree remove from inside the worktree**
- **Problem:** Command fails silently when CWD is inside the worktree being removed
- **Fix:** Always `cd` to main repo root before `git worktree remove`

**Cleaning up harness-owned worktrees**
- **Problem:** Removing a worktree the harness created causes phantom state
- **Fix:** Only clean up worktrees under `.worktrees/`, `worktrees/`, or another directory Step 6 names

**No confirmation for discard**
- **Problem:** Accidentally delete work
- **Fix:** Require typed "discard" confirmation

## Red flags

The Never list is a floor, **not exhaustive** — an unlisted action that
irreversibly loses work or breaks a workspace still qualifies.

**Never:**
- Proceed with failing tests
- Merge without verifying tests on result
- Delete work without confirmation
- Force-push without explicit request
- Remove a worktree before confirming merge success
- Delete, stash or force away a file that was never committed, unless the user said so
- Clean up worktrees you didn't create (provenance check)
- Run `git worktree remove` from inside the worktree

**Always:**
- Verify tests before offering options
- Detect environment before presenting menu
- Present exactly 4 options (or 3 for detached HEAD)
- Get typed confirmation for Option 4
- Clean up worktree for Options 1 & 4 only
- `cd` to main repo root before worktree removal
- Run `git worktree prune` after removal

## Cross-references

- `/verifying-before-done` — the quality gate (tests/typecheck/build) you run in
  Step 1 before offering any option. This skill is the wrap-up *decision*,
  not the gate.
- `/using-git-worktrees` — the counterpart that sets up the isolated
  workspace this skill tears down.
- `/requesting-code-review` — request a review before choosing merge or PR.
