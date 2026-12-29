#!/bin/sh
set -eu
repo=dzwerg/FYUB-ACID-303-WEB
remote=https://github.com/$repo.git
test "$(git remote get-url --push origin)" = "$remote"
test "$(git branch --show-current)" = main
test -z "$(git status --porcelain)"
node test.cjs
gh api "repos/$repo" --jq .full_name
git -c credential.helper='!gh auth git-credential' push -u origin main
api=repos/$repo/pages
if ! gh api "$api" >/dev/null; then
 gh api -X POST "$api" -f 'source[branch]=main' -f 'source[path]=/'
fi
url=$(gh api "$api" --jq .html_url)
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
for i in $(seq 1 36); do
 if curl -fsSL "$url?rev=$(git rev-parse HEAD)" -o "$tmp" && cmp -s index.html "$tmp"; then
  echo "$url"
  exit 0
 fi
 sleep 10
done
echo 'Pages-Inhalt weicht vom Build ab.' >&2
exit 1
