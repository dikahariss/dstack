#!/usr/bin/env bash
# list_comments.sh — fetch every review comment for a PR as JSONL.
#
# Each line is `{id, kind, author, file, line, body}` so the model can iterate in
# order without re-parsing the wire format. Requires `gh` and `jq`.
#
# Usage:
#   GH_PR_NUMBER=42 list_comments.sh
#   list_comments.sh 42

set -euo pipefail

pr="${1:-${GH_PR_NUMBER:-}}"
if [[ -z "$pr" ]]; then
  echo "usage: list_comments.sh <pr-number> (or set GH_PR_NUMBER)" >&2
  exit 1
fi

for cmd in gh jq; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "$cmd not installed; cannot fetch PR comments" >&2
    exit 1
  fi
done

emit() {  # emit <kind> <api path>
  gh api --paginate "repos/{owner}/{repo}/$2?per_page=100" --jq \
    '.[] | select((.body // "") != "") | {id, kind: "'"$1"'", author: .user.login, file: (.path // null), line: (.line // .original_line // null), body}'
}

emit conversation "issues/${pr}/comments"
emit review "pulls/${pr}/reviews"
emit inline "pulls/${pr}/comments"
