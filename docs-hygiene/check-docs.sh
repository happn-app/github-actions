#!/usr/bin/env bash
set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 1

BANNED="${DOCS_BANNED:-}"
ALLOWLIST="${DOCS_ALLOWLIST:-}"
ROOTS="${DOCS_ROOTS:-}"

if [ -n "$BANNED" ]; then
  grep -qE -- "$BANNED" < /dev/null
  [ "$?" -eq 2 ] && { echo "::error::Invalid banned pattern: $BANNED"; exit 1; }
fi
if [ -n "$ALLOWLIST" ]; then
  [[ "" =~ $ALLOWLIST ]]
  [ "$?" -eq 2 ] && { echo "::error::Invalid allowlist pattern: $ALLOWLIST"; exit 1; }
fi
if [ -n "$ROOTS" ]; then
  grep -qE -- "($ROOTS)/" < /dev/null
  [ "$?" -eq 2 ] && { echo "::error::Invalid roots pattern: $ROOTS"; exit 1; }
fi

FILES=()
if [ "$#" -gt 0 ]; then
  FILES=("$@")
else
  while IFS= read -r line; do FILES+=("$line"); done < <(git ls-files '*.md')
fi
[ "${#FILES[@]}" -eq 0 ] && { echo "No markdown files to check."; exit 0; }

fail=0
warn=0

for f in "${FILES[@]}"; do
  [ -f "$f" ] || continue
  case "$f" in */build/*|*/node_modules/*|*/Pods/*) continue ;; esac

  if [ -n "$BANNED" ] && ! { [ -n "$ALLOWLIST" ] && [[ "$f" =~ $ALLOWLIST ]]; }; then
    hits=$(grep -niE -- "$BANNED" "$f"); rc=$?
    [ "$rc" -eq 2 ] && { echo "::error file=$f::Could not search $f for banned tokens"; fail=1; }
    if [ "$rc" -eq 0 ]; then
      while IFS= read -r line; do
        echo "::error file=$f,line=${line%%:*}::Banned token: ${line#*:}"
        fail=1
      done <<< "$hits"
    fi
  fi

  dir=$(dirname "$f")
  while IFS= read -r target; do
    [ -n "$target" ] || continue
    case "$target" in http*|mailto:*|\#*|"") continue ;; esac
    target="${target%%#*}"
    [ -n "$target" ] || continue
    [ -e "$dir/$target" ] && continue
    echo "::warning file=$f::Link target does not exist: $target"
    warn=1
  done < <(grep -oE '\]\([^)]+\)' "$f" | sed -E 's/^\]\(//; s/\)$//')

  [ -n "$ROOTS" ] || continue
  while IFS= read -r target; do
    [ -n "$target" ] || continue
    [ -e "$target" ] && continue
    echo "::warning file=$f::Path does not exist: $target"
    warn=1
  done < <(grep -oE "\`($ROOTS)/[A-Za-z0-9._/-]+\`" "$f" | tr -d '`' | grep -vE '\*|<|>' | sort -u)
done

[ "$warn" -eq 1 ] && echo "Unresolved links above are warnings, not failures: fix or adjust the doc."
if [ "$fail" -eq 1 ]; then
  echo "Documentation check failed: see the errors above."
  exit 1
fi
echo "Documentation check passed."
