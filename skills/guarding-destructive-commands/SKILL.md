---
name: guarding-destructive-commands
description: |
  Safety guardrails for destructive commands. Asks for confirmation before
  rm -rf, DROP TABLE, force-push, git reset --hard, kubectl delete, and similar
  destructive operations. Use when touching prod, debugging live systems, or
  working in a shared environment. Use when asked to "be careful", "safety
  mode", "prod mode", or "careful mode".
allowed-tools: Bash Read AskUserQuestion
metadata:
  dstack:
    version: 0.5.3
    type: semantic
    context_budget_tokens: 1500
    side_effects: readonly
    agency: reactive
    calibration: deterministic-dominant
    triggers:
      - be careful
      - warn before destructive
      - safety mode
      - prod mode
---
# /guarding-destructive-commands

This is advisory text, not an interception: nothing stops the command but
you. Before running any of the patterns below, stop, restate what the
command will do, and confirm with the user. Where a hard guarantee is
needed (prod, shared systems), also configure the host's pre-tool hook to
block these patterns. A hook engine that intercepts them is deliberately
deferred (dstack DEFERRED D2) until a second skill needs one; until then this
advisory text is the whole guard.

## Patterns that require explicit confirmation

| Pattern | Example | Why pause |
|---|---|---|
| `rm -rf` / `rm -r` | `rm -rf /var/data` | Recursive delete, no undo |
| `DROP TABLE` / `DROP DATABASE` | `DROP TABLE users;` | Data loss, no undo |
| `TRUNCATE`, or `DELETE` without `WHERE` | `TRUNCATE orders;` | Data loss, no undo |
| `git push --force` / `-f` | `git push -f origin main` | Rewrites remote history |
| `git reset --hard` | `git reset --hard HEAD~3` | Uncommitted work lost |
| `git checkout .` / `git restore .` / `git clean -f` | `git clean -fd` | Uncommitted work lost |
| `git branch -D` / `git stash drop` | `git branch -D feat/x` | Unmerged work lost |
| `kubectl delete` | `kubectl delete pod` | Production impact |
| `docker rm -f` / `docker system prune` | `docker system prune -a` | Container/image loss |
| Visible to others — `git push` to a shared branch or a new remote, a PR or issue comment, a message, a change to shared infrastructure | `gh pr comment 42 --body …` | Others act on it; retraction is public |

## Safe exceptions (no confirmation needed)

In a local checkout only, when git does not track the path. On a running server
nothing rebuilds them: confirm there.

- `rm -rf node_modules` / `.next` / `dist` / `__pycache__` / `.cache` /
  `build` / `.turbo` / `coverage`

These are build-artifact directories. Removing them is reversible — the
next build recreates them. Treat them as cache, not data. This list is
**not exhaustive**: any directory the build fully recreates (`target/`,
`.gradle/`, `.venv/`) qualifies. Unsure whether a path is artifact or
data? Confirm.

## The table is a floor, not a whitelist

The table is **not exhaustive** and never will be. The only judgment here:
is a destructive command NOT in the table (e.g. `terraform destroy`,
`flyctl apps destroy`, `gh repo delete`, `bq rm`) still destructive? If it
is irreversible or hits shared/prod state, run the pause protocol as if it
were listed. Do not improvise a faster path. The call to pause is yours;
everything else follows the protocol.

## The pause protocol

If the user already named this exact action and target, that is the confirmation:
state the effect and proceed. Ask when the target, scope or environment was not
named, and always on production or before rewriting a shared branch.

When you see a pattern from the table, before sending the command:

1. **Restate the action.** "I'm about to run `git push -f origin main`. This
   will overwrite the remote `main` branch with my local one. Anyone who has
   pulled `main` will need to reset."
2. **Name the failure.** What can't be undone? Who else is affected?
3. **Ask.** `AskUserQuestion` with the action quoted verbatim. Do not
   paraphrase. Do not run before the answer. If you cannot ask, do not run it;
   report the command and why it is waiting.

This is slower than running the command. That is the point.

An obstacle is not a licence: never bypass a check (`--no-verify`, a forced
push after a refused one) or discard unfamiliar files to get past it — they
may be someone's in-progress work.
