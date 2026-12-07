#!/bin/sh
# Screenshot a local HTML page with headless Chrome.
# Usage: sh shot.sh <page.html> <out.png> [width=1720] [height=4000]
# Chrome elsewhere: CHROME=/path/to/chrome sh shot.sh ...
# Headless Chrome keeps the window at least 500px wide: for a phone check pass 500.
set -eu
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
page="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
prof="$(mktemp -d)"
trap 'rm -rf "$prof"' EXIT
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$prof" \
  --screenshot="$2" --window-size="${3:-1720},${4:-4000}" --virtual-time-budget=4000 \
  "file://$page" >/dev/null 2>&1
ls -l "$2"
