#!/bin/sh
# Builds dist/SwapPass-<version>.zip, the package uploaded to the Chrome Web Store.
# The zip contains the contents of extension/ only.
set -eu
cd "$(dirname "$0")/.."
version=$(python3 -c "import json; print(json.load(open('extension/manifest.json'))['version'])")
out="dist/SwapPass-$version.zip"
mkdir -p dist
rm -f "$out"
(cd extension && zip -q -r -X "../$out" . -x '*.DS_Store')
echo "$out ($(wc -c < "$out" | tr -d ' ') bytes)"
