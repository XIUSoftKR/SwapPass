#!/bin/sh
# Static checks, run locally before every push: JavaScript syntax, generated locales, manifest and file references.
set -eu
cd "$(dirname "$0")/.."
for f in extension/*.js; do node --check "$f"; done
python3 scripts/build-locales.py --check
python3 scripts/build-docs.py --check
python3 scripts/check.py
node scripts/test-background.js
