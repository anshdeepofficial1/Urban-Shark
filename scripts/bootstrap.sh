#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
target="${1:-app}"
revision="c8727f2957bd1e3100b0f47dd7bf1e487c7e9c0c"
if [[ -e "$target" ]]; then
  echo "Refusing to overwrite existing path: $target" >&2
  exit 1
fi
git clone https://github.com/anshdeepofficial1/AniDash.git "$target"
git -C "$target" checkout --detach "$revision"
python3 scripts/assemble.py "$target"
printf '\nFull Flutter source assembled at %s\n' "$target"
