#!/usr/bin/env bash
# get_diff.sh — fetch the diff that needs review.
#
# Strategy:
#   * If GH_PR_NUMBER is set, use `gh pr diff $GH_PR_NUMBER`.
#   * Otherwise diff against the remote's default branch. Never against the
#     branch's own upstream: after a push that diff is empty or partial.
#
# Output goes to stdout. Errors go to stderr with a non-zero exit.

set -euo pipefail

if [[ -n "${GH_PR_NUMBER:-}" ]]; then
  if ! command -v gh >/dev/null 2>&1; then
    echo "gh CLI not available; cannot fetch diff for PR ${GH_PR_NUMBER}" >&2
    exit 1
  fi
  exec gh pr diff "${GH_PR_NUMBER}"
fi

default="$(git symbolic-ref -q --short refs/remotes/origin/HEAD || true)"
for fallback in $default origin/main origin/master; do
  if git rev-parse --verify "$fallback" >/dev/null 2>&1; then
    exec git diff "${fallback}...HEAD"
  fi
done

echo "no origin default branch to diff against; try: git remote set-head origin -a" >&2
exit 1
