#!/usr/bin/env python3
"""Checks that need no browser: the manifest, every file the pages reference, and message keys."""
import json
import pathlib
import re
import sys

EXT = pathlib.Path(__file__).resolve().parent.parent / "extension"
errors = []

manifest = json.loads((EXT / "manifest.json").read_text(encoding="utf-8"))
if manifest.get("manifest_version") != 3:
    errors.append("manifest_version must be 3")
if not re.fullmatch(r"\d+(\.\d+){0,3}", manifest.get("version", "")):
    errors.append(f"invalid version: {manifest.get('version')!r}")

# Files named by the manifest, the pages and the scripts must exist.
refs = [manifest["background"]["service_worker"], manifest["action"]["default_popup"], *manifest["icons"].values()]
for entry in manifest.get("content_scripts", []):
    refs += entry.get("js", []) + entry.get("css", [])
for entry in manifest.get("web_accessible_resources", []):
    refs += entry.get("resources", [])
pages = sorted(EXT.glob("*.html"))
scripts = sorted(EXT.glob("*.js"))
for page in pages:
    refs += re.findall(r'(?:src|href)="([^"#:]+)"', page.read_text(encoding="utf-8"))
for script in scripts:
    refs += re.findall(r'src="((?:art|flags|icons)/[^"$]+)"', script.read_text(encoding="utf-8"))
for css in sorted((EXT / "fonts").glob("*.css")):
    refs += ["fonts/" + u for u in re.findall(r"url\(([^)]+)\)", css.read_text(encoding="utf-8"))]
for ref in sorted(set(refs)):
    if not (EXT / ref).is_file():
        errors.append(f"missing file: extension/{ref}")

# Every locale has the same keys, and every key used in the code exists.
locales = {d.name: json.loads((d / "messages.json").read_text(encoding="utf-8")) for d in sorted((EXT / "_locales").iterdir())}
default = manifest.get("default_locale")
if default not in locales:
    errors.append(f"default_locale {default!r} has no messages.json")
keys = set(locales.get(default, {}))
for name, messages in locales.items():
    if set(messages) != keys:
        errors.append(f"_locales/{name}: keys differ from {default}")
source = "".join(p.read_text(encoding="utf-8") for p in pages + scripts)
used = set(re.findall(r'\bt\((?:[\w.]+ \? )?"(\w+)"(?: : "(\w+)")?', source))
used = {k for pair in used for k in pair if k} | set(re.findall(r'data-i18n(?:-\w+)?="(\w+)"', source))
used |= set(re.findall(r'\["((?:msg|progress)\w+)"', source)) | set(re.findall(r'\bk: "(\w+)"', source))
used |= set(re.findall(r'__MSG_(\w+)__', json.dumps(manifest)))
for key in sorted(used - keys):
    errors.append(f"message key used but not defined: {key}")

if errors:
    print("\n".join(errors))
    sys.exit(1)
print(f"ok: {len(set(refs))} referenced files, {len(locales)} locales, {len(keys)} messages")
