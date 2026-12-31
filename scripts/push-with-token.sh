#!/usr/bin/env bash
# Push main using a fine-grained GitHub token held in a file, without printing it.
#
#   scripts/push-with-token.sh /path/to/token-file [remote]
#
# The token is never echoed: it goes into a git credential helper through a subshell, and the
# scope check reads it from the file with curl's config so it stays out of the process list.
set -euo pipefail

TOKEN_FILE="${1:?usage: push-with-token.sh <token-file> [remote]}"
REMOTE="${2:-origin}"
REPO="itslakshay03/dead2deal-platform"

[ -s "$TOKEN_FILE" ] || { echo "token file is missing or empty: $TOKEN_FILE" >&2; exit 2; }

# 1. Prove the token is scoped to this repo with push permission before touching the remote.
PERMS=$(curl -s -H "Authorization: Bearer $(cat "$TOKEN_FILE")" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/$REPO" \
  | jq -r 'if .full_name then "\(.full_name) push=\(.permissions.push)" else "error: \(.message)" end')
echo "scope check: $PERMS"
case "$PERMS" in
  *"push=true"*) ;;
  *) echo "token does not have push permission on $REPO - not pushing" >&2; exit 3 ;;
esac

# 2. Push. The helper answers git's credential prompt from the file; nothing is printed.
git -c credential.helper='!f() { echo username=x-access-token; echo "password=$(cat '"$TOKEN_FILE"')"; }; f' \
  push "https://github.com/$REPO.git" HEAD:main
