#!/usr/bin/env bash
# Guard for content that must not be in this repo.
#
#   scripts/check-clean.sh history [dir]   upstream accounts, keys, Pro URLs,
#                                          brand, blog and sponsor files; and,
#                                          in the spikes folder too,
#                                          addresses and machine paths
#   scripts/check-clean.sh brand [dir]     the upstream name outside the
#                                          licence and credit lines
#   scripts/check-clean.sh commits <range> the history check on every commit in
#                                          a git range, e.g. origin/master..HEAD
#
# Exits 0 when clean, 1 with one hit per line. Lockfiles are searched.
set -uo pipefail

mode="${1:-}"
dir="${2:-.}"
dir="${dir%/}"

# Build output and tool folders: never searched.
BUILD_DIRS=(node_modules .git dist .build .tanstack .wrangler)
# Spikes may name what was removed; they are searched for PRIVATE_LINES only.
SKIP_DIRS=("${BUILD_DIRS[@]}" spikes)

# Lines that name an upstream account, key or paid endpoint.
FORBIDDEN_LINES='pro\.beui\.dev|api\.beui\.dev|media\.beui\.dev|mcp\.beui\.dev/pro'
FORBIDDEN_LINES+='|tracwell|TRACWELL|tw_live_|googletagmanager'
FORBIDDEN_LINES+='|dodopayments|github\.com/sponsors/|SPONSOR_(EVM|SOL)_ADDRESS'
FORBIDDEN_LINES+='|pbs\.twimg\.com|@beui\.dev|@gmail\.com'
FORBIDDEN_LINES+='|u\.expo\.dev/[0-9a-f]{8}-|eas-update\?projectId=|"projectId"'
FORBIDDEN_LINES+='|kv_namespaces|custom_domain'

# Lines that are private wherever they are: someone's address, a key, a path on
# one person's machine.
PRIVATE_LINES='@beui\.dev|@gmail\.com|tw_live_[A-Za-z0-9]|/Users/[A-Za-z0-9._-]+/|/home/[A-Za-z0-9._-]+/'

# Paths, relative to the repo root, where the upstream name is the credit.
BRAND_ALLOWED=(
  apps/web/LICENSE
  README.md
  AGENTS.md
  apps/web/README.md
  apps/web/lib/credit.ts
  docs/adr/0003-origin-credit-and-pro-plumbing.md
)

grep_excludes=(--exclude=check-clean.sh)
find_prune=()
for name in "${SKIP_DIRS[@]}"; do
  grep_excludes+=("--exclude-dir=$name")
  find_prune+=(-name "$name" -o)
done
unset 'find_prune[${#find_prune[@]}-1]'

private_excludes=(--exclude=check-clean.sh)
for name in "${BUILD_DIRS[@]}"; do
  private_excludes+=("--exclude-dir=$name")
done

forbidden_paths() {
  find "$dir" \( "${find_prune[@]}" \) -prune -o \( \
    -name brand.md -o -name context7.json -o -name .env.example \
    -o -name FUNDING.yml -o -name beui-mark.png -o -name pulse-icon.png \
    -o -name 'readme-preview*.png' -o -name sponsors-config.ts \
    -o -path '*/assets/logo.svg' -o -path '*/public/demo.gif' \
    -o -path '*/og/component-gallery.png' -o -path '*/public/sponsors/*' \
    -o -path '*/content/blog/*' -o -path '*/lib/analytics.ts' \
    -o -path '*/lib/blog*.ts*' \
    -o \( -path '*/public/*.txt' ! -path '*/public/*/*' \) \
    \) -print
}

case "$mode" in
  history)
    hits="$(
      forbidden_paths | sed 's/$/: forbidden path/'
      grep -rnIE "${grep_excludes[@]}" -- "$FORBIDDEN_LINES" "$dir"
      grep -rnIE "${private_excludes[@]}" -- "$PRIVATE_LINES" "$dir"
    )"
    # A line both searches found is one hit.
    hits="$(printf '%s\n' "$hits" | awk 'NF && !seen[$0]++')"
    ;;
  brand)
    all="$(
      find "$dir" \( "${find_prune[@]}" \) -prune -o -iname '*beui*' -print | sed 's/$/: name contains the upstream brand/'
      grep -rnIi "${grep_excludes[@]}" -- 'beui' "$dir"
    )"
    hits=""
    while IFS= read -r line; do
      [ -n "$line" ] || continue
      # A lockfile integrity hash can spell the name by chance.
      printf '%s' "$line" | sed -E 's/sha512-[A-Za-z0-9+\/=]+//g' | grep -qi 'beui' || continue
      path="${line%%:*}"
      path="${path#"$dir"/}"
      allowed=0
      for ok in "${BRAND_ALLOWED[@]}"; do
        [ "$path" = "$ok" ] && allowed=1
      done
      if [ "$allowed" = 1 ]; then
        echo "credit: $line"
      else
        hits+="$line"$'\n'
      fi
    done <<<"$all"
    hits="${hits%$'\n'}"
    ;;
  commits)
    # Content removed by a later commit is still public, so each commit's tree is checked.
    range="${2:?usage: scripts/check-clean.sh commits <range>}"
    shas="$(git rev-list "$range")" || exit 2
    hits=""
    for sha in $shas; do
      tmp="$(mktemp -d)"
      git archive "$sha" | tar -x -C "$tmp" || exit 2
      out="$("$0" history "$tmp" 2>/dev/null | grep -v '^check-clean history: clean' | sed "s|^$tmp/|${sha:0:7}: |")"
      rm -rf "$tmp"
      [ -n "$out" ] && hits+="$out"$'\n'
    done
    hits="${hits%$'\n'}"
    dir="$range"
    ;;
  *)
    echo "usage: scripts/check-clean.sh history|brand [dir] | commits <range>" >&2
    exit 2
    ;;
esac

if [ -n "$hits" ]; then
  echo "$hits"
  echo "check-clean $mode: $(printf '%s\n' "$hits" | wc -l | tr -d ' ') hit(s) in $dir" >&2
  exit 1
fi
echo "check-clean $mode: clean ($dir)"
